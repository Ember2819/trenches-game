"""Cut the bow, its string and its arrows out of the original recordings.

python3 -I tools/bake-bow.py SOURCES

SOURCES holds the CC0 files listed in CREDITS.md as <freesound id>.ogg. Every
take is lifted from its onset, levelled and laid end to end on one track.
Writes assets/bow.ogg and prints the table for src/audioBow.js.
"""
import subprocess,sys,json
from pathlib import Path
import numpy as np

HZ=24000;GAP=.05
src=Path(sys.argv[1]);game=Path(__file__).resolve().parents[1]
# name, recording, start, length, loudest 50 ms in dB, attack, release, low cut
TAKES=[
    ('draw0',490556,.02,.98,-17,.03,.25,90),('draw1',490556,.28,.92,-18,.05,.25,90),('strain',490556,1.42,1.06,-22,.03,.2,120),
    ('loose0',542517,.655,.72,-8,.002,.4,40),('loose1',384917,.292,.5,-8,.002,.3,40),
    ('nock0',734609,.27,.3,-18,.004,.08,120),('nock1',734609,3.02,.3,-18,.004,.08,120),('nock2',734609,4.42,.34,-18,.004,.08,120),
    ('plank0',534956,.08,.5,-8,.002,.25,40),
    ('butt0',521242,.285,.42,-8,.002,.25,40),('butt1',521242,2.875,.48,-8,.002,.25,40),('butt2',521242,6.18,.42,-8,.002,.25,40),
    ('sheet',802473,0,.5,-10,.001,.25,60),
    ('whiz0',675821,.3,.48,-13,.06,.16,200),('whiz1',675821,1.36,.46,-13,.06,.16,200),('whiz2',675821,2.46,.44,-13,.06,.16,200),
]
def load(i,start,length):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(src/f'{i}.ogg'),'-ac','1','-ar',str(HZ),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(raw,np.float32).astype(np.float64);a=int(start*HZ)
    return np.pad(x[a:a+int(length*HZ)],(0,max(0,a+int(length*HZ)-len(x))))
def highpass(x,f):
    n=len(x);S=np.fft.rfft(x,2*n);k=np.fft.rfftfreq(2*n,1/HZ);return np.fft.irfft(S*(k**4/(k**4+f**4))**.5,2*n)[:n]
track=[];table={};at=0
for name,i,start,length,db,attack,release,low in TAKES:
    x=highpass(load(i,start,length),low);t=np.arange(len(x))/HZ
    n=int(.05*HZ);c=np.cumsum(np.concatenate([[0],x*x]));loud=10*np.log10((c[n:]-c[:-n]).max()/n+1e-12)
    x*=10**((db-loud)/20);x*=np.clip(t/attack,0,1)*np.clip((length-t)/release,0,1)**1.4
    x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.28*np.tanh((np.abs(x)-.7)/.28)),x)
    e=np.abs(x);first=int(np.argmax(e>.2*e.max()))/HZ
    print(f'{name:7} raw {loud:6.1f} dB  peak {e.max():.2f}  onset {first*1000:4.0f} ms')
    table[name]=[round(at,3),length];track+=[x,np.zeros(int(GAP*HZ))];at=sum(map(len,track))/HZ
mix=np.concatenate(track).astype(np.float32)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-map_metadata','-1','-c:a','libvorbis','-q:a','2.2',str(game/'assets/bow.ogg')],input=mix.tobytes(),check=True)
print(json.dumps(table).replace('"',''));print(len(mix)/HZ,'s',(game/'assets/bow.ogg').stat().st_size,'bytes')
