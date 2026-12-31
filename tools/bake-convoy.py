"""Build the Blackpine callouts from two dry 48 kHz voice takes.

    python tools/bake-convoy.py squad.wav raven.wav

Emit cue offsets in seconds for src/audioConvoy.js. Silence between the takes
is removed here, never by a timer during gameplay.
"""
import argparse
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy import signal

RATE = 48000
ROOT = Path(__file__).resolve().parents[1]

# Join the two parts of some lines a little closer together. Keep the breaths.
SQUAD = {
    'rolling': ((.23, 2.74),),
    'hit': ((3.38, 5.59),),
    'smoke': ((6.48, 7.56), (7.91, 9.03)),
    'tunnel': ((9.86, 11.83),),
    'motor': ((12.85, 14.60),),
    'station': ((15.26, 17.86),),
}
RAVEN = {
    'signal': ((.16, 3.73),),
    'return': ((4.57, 7.41),),
    'half': ((8.35, 10.98),),
    'final': ((12.09, 14.98),),
    'down': ((16.04, 16.88), (17.30, 18.05)),
    'clear': ((19.27, 20.32), (20.59, 21.75)),
}


def slice_take(file, lines, radio=False):
    with wave.open(str(file)) as take:
        assert take.getframerate() == RATE and take.getsampwidth() == 2
        data = np.frombuffer(take.readframes(take.getnframes()), dtype='<i2')
        data = data.reshape(-1, take.getnchannels()).mean(axis=1) / 32768
    band = [345, 3480] if radio else [95, 10500]
    sos = signal.butter(3, band, btype='bandpass', fs=RATE, output='sos')
    samples = signal.sosfilt(sos, data)
    for name, regions in lines.items():
        pieces = []
        for a, b in regions:
            clip = samples[round(a * RATE):round(b * RATE)].copy()
            assert len(clip) == round((b - a) * RATE)
            fade = np.linspace(0, 1, round(.035 * RATE))
            clip[:len(fade)] *= fade
            clip[-len(fade):] *= fade[::-1]
            pieces.append(clip)
        voice = np.concatenate(pieces)
        # Limit peaks and match speech levels without lifting room noise
        # between syllables. Give the pilot a narrower, denser sound.
        voice = np.tanh((.27 if radio else .17) * voice / np.std(voice))
        voice *= min(.73 / np.max(abs(voice)), .077 / np.std(voice))
        yield name, voice


def bake(squad, raven):
    takes = [*slice_take(squad, SQUAD), *slice_take(raven, RAVEN, True)]
    samples, pos = [], 0
    for name, voice in takes:
        print(f'{name}:[{pos/RATE:.2f},{len(voice)/RATE:.2f}],')
        samples += [voice, np.zeros(round(.05 * RATE))]
        pos += len(voice) + len(samples[-1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                    '-ac', '1', '-i', 'pipe:0', '-c:a', 'libopus', '-b:a', '36k',
                    '-application', 'voip', '-vbr', 'on', str(ROOT / 'assets/convoy.ogg')],
                   input=np.concatenate(samples).astype('<f4').tobytes(), check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('squad', type=Path)
    parser.add_argument('raven', type=Path)
    args = parser.parse_args()
    bake(args.squad, args.raven)
