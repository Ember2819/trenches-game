"""Bake the seamless high cloud layer for src/sky.js with NumPy, SciPy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

rng = np.random.default_rng(29)
h, w = 768, 512
v, u = np.mgrid[:h, :w]
fx = np.fft.rfftfreq(w)[None, :] * w
fy = np.fft.fftfreq(h)[:, None] * h


# Shape each layer's spectrum along and across the wind.
def field(x, y):
    white = np.fft.rfft2(rng.standard_normal((h, w)))
    power = (fx/x)**2 + (fy/y)**2
    out = np.fft.irfft2(white * np.exp(-power/2) * np.sqrt(power))
    return out / out.std()


# Vary the shear across each bank so fine strands bend together.
bend = .009*field(2, 4) + .002*field(8, 13) + .00065*field(23, 46) + .00028*field(64, 88)
bend *= .84 + .27*field(4, 6)
banks = .71*field(1.8, 4) + .38*field(6, 10)
strands = .47*field(3, 22) + .39*field(6, 58) + .39*field(14, 156) + .23*field(32, 260)
strands = map_coordinates(strands, [v + h*bend, u], order=1, mode='grid-wrap')
motes = .25*field(18, 41) + .17*field(58, 94) + .08*field(129, 180)
density = np.clip((banks + strands + motes - .26)*.37, 0, 1)**1.52
out = Path(__file__).resolve().parents[1]/'assets/cirrus.webp'
Image.fromarray(np.uint8(255*density)).save(out, quality=74, method=6)
