"""Bake Ashline's seamless pine bark and distant, backlit tree profiles.
Run with Python, NumPy, SciPy and Pillow. No source images are required.
"""
from pathlib import Path
import math
import random

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

assets = Path(__file__).resolve().parents[1] / 'assets'


def bark():
    rng = np.random.default_rng(212359)
    h, w = 1024, 768
    y, x = np.indices((h, w), dtype='f')

    def field(spacing, length=None):
        n, m = round(h/(length or spacing)), round(w/spacing)
        src = rng.standard_normal((n, m), dtype='f')
        return map_coordinates(src, [y*(n/h), x*(m/w)], order=1, mode='grid-wrap')*1.5

    # Long grain wraps around knots and breaks up into shorter layers of scales.
    u = x + 9*field(77, 115) + 3.5*field(41, 48) + 1.4*field(12, 21) + .6*field(4)
    v = y + 13*field(51, 96) + 4*field(17) + 1.3*field(6) + .55*field(2)

    def plates(m, n):
        a, b = u*(m/w), v*(n/h)
        ii, jj = np.floor(a).astype('i'), np.floor(b).astype('i')
        a, b = a-ii, b-jj
        p, q, s = rng.random((3, n, m), dtype='f')
        d = e = np.full_like(x, 4)
        soil = np.zeros_like(x)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                cell = ((jj+j) % n, (ii+i) % m)
                r = (a-i-p[cell])**2 + (b-j-q[cell])**2
                soil = np.where(r < d, s[cell], soil)
                e = np.minimum(e, np.maximum(r, d))
                d = np.minimum(r, d)
        return np.sqrt(e)-np.sqrt(d), soil

    clamp = lambda a: np.clip(a, 0, 1)
    coarse, age = plates(21, 9)
    fine, flake = plates(47, 30)
    ridge, ash = plates(115, 84)
    char = field(68, 149)*.44 + field(19, 58)*.22 + field(10, 18)*.15
    dark = clamp(.26 + char)
    peat = field(11, 71)*.12 + field(3, 36)*.085 + field(1.8, 6)*.055
    split = clamp(1-coarse*(5+7*age)+peat-.16)
    chips = clamp(1-fine*6+peat)
    micro = clamp(1-ridge*4) * (.2+.8*ash)
    grain = field(1.2, 20)*.55 + field(2, 10)*.49 + field(4, 33)*.23
    fibre = map_coordinates(grain, [v, u], order=1, mode='grid-wrap')
    pith = clamp((-char-.58+fibre*.08)*4) * clamp((age-.22)*3) * (1-split)
    height = 1.5*age + .78*flake + .4*ash - 6*split - 2.9*chips - 1.4*micro
    height += peat*2 + .95*fibre + .8*field(3) + .45*field(1.4)
    # Char penetrates vertically along the deeper grain. Curl back one lip of
    # each long split and interrupt it where the bark gives way to raw wood.
    core, _ = plates(28, 4)
    cut = clamp(1-core*11 + peat*.55 + char*.31)*(1-pith)
    cut *= clamp(.71+field(24, 105)*.38)
    height -= cut*7
    # Bake cavity occlusion, crumbling edges and an oblique skylight into albedo.
    low = gaussian_filter(height, 3.3, mode='wrap')
    blur = gaussian_filter(height, .86, mode='wrap')
    dx = np.roll(blur, 1, 1)-np.roll(blur, -1, 1)
    dy = np.roll(blur, 1, 0)-np.roll(blur, -1, 0)
    light = 107 + 29*age + 39*flake + 24*ash - 65*dark + 10*fibre + 5*field(7)
    light += 28*pith + 17*(height-low) + 15*dx - 24*dy + 7*field(1)
    light *= (1-.56*split-.22*chips-.2*micro)*(1-.73*cut)
    warm = 2 + age*5 + pith*20 - dark*7
    col = np.stack([light+warm, light, light-warm*1.17], axis=-1)
    Image.fromarray(np.uint8(np.clip(col, 13, 252))).save(assets/'burn-bark.webp', quality=79, method=6)


def silhouettes():
    # One quarter as wide as tall. Black gutters protect the tips during mipmapping.
    w, h, scale = 160, 640, 3
    mask = Image.new('L', (w*6, h*2))
    for index in range(12):
        rng = random.Random(51315+index)
        pick = rng.uniform
        image = Image.new('L', (w*scale, h*scale))
        draw = ImageDraw.Draw(image)

        def taper(a, b, r, end=0, shade=255):
            x, y = a
            u, v = b
            d = math.hypot(x-u, y-v) or 1
            i, j = (y-v)/d, (u-x)/d
            points = [(x-i*r, y-j*r), (x+i*r, y+j*r), (u+i*end, v+j*end), (u-i*end, v-j*end)]
            draw.polygon([(round(i*scale), round(j*scale)) for i, j in points], shade)

        def stem(a, angle, length, r, depth):
            x, y = a
            count = 6 if depth else 3
            for k in range(count):
                angle += pick(-.24, .24) + (.056 if depth else 0)
                b = x+length*math.cos(angle)/count, y+length*math.sin(angle)/count
                tip = 1-(k+1)/count
                taper((x, y), b, r*(tip+1/count), r*tip, 255 if depth else 162)
                if depth and k and pick(0, 1) < .66:
                    stem(b, angle+rng.choice([-1, 1])*pick(.32, 1.09),
                         length*pick(.09, .42), r*.41, depth-1)
                x, y = b

        snapped = index >= 9
        radius = pick(4.3, 6.7) * (1.54 if snapped else 1)
        gap = .66 if snapped else pick(.08, .43)
        bend = pick(-11, 11)
        x, y = w/2, h-8
        axis = [(x, y, radius*1.42)]
        for k in range(1, 45):
            t = k/44
            x += (bend+math.sin(t*7)*pick(2, 18))/44 + pick(-.48, .48)
            y = h-8-(h-29)*t
            r = radius*(1-t*(.33 if snapped else .978))*pick(.93, 1.09)
            axis.append((x, y, r))
        density = pick(.4, 1.03)
        for k, (x, y, r) in enumerate(axis[2:]):
            t = k/43
            for sign in [-1, 1]:
                if pick(0, 1) > density:
                    continue
                length = pick(8, 58) * (.26 if t < gap else 1) * min(1, (1-t)*4+.16)
                angle = pick(-.49, .49) + .5 - .86*t
                if sign < 0:
                    angle = math.pi-angle
                stem((x, y+pick(-5, 5)), angle, length, pick(.45, 1.55), int(length > 15)+int(length > 38))
        for (x, y, r), (u, v, q) in zip(axis, axis[1:]):
            taper((x, y+1), (u, v-1), r, q)
        if snapped:
            for _ in range(8):
                at = u+pick(-.8, .8)*q
                taper((at, v+5), (at+pick(-1, 1), v-pick(1, 14)), q*.34)
        mask.paste(image.resize((w, h), Image.Resampling.LANCZOS), (index % 6*w, index//6*h))
    mask.save(assets/'burn-pines.webp', quality=86, method=6)


if __name__ == '__main__':
    bark()
    silhouettes()
