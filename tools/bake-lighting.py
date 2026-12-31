"""Precompute static room lighting for all authored floors.

Run python tools/bake-lighting.py after changing architecture or light sources.
This uses the real map builder without rendering a full WebGL frame. Each texel
stores hemispherical irradiance for one of the six face directions of a cell.
Three's hardware sRGB decoding restores linear values before trilinear filtering.
"""
from pathlib import Path
from base64 import b64decode, b64encode
from tempfile import TemporaryDirectory
import argparse
import re
import shutil
import zlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
assets = base/'assets'
script = base/'src'
names = ['reception', 'ward', 'offices', 'suites', 'roof']
dest = assets/'light'


def source(file):
    text = (script/file).read_text()
    text = re.sub(r'/\*@@include\((.*?)\)\*/', lambda m: source(m[1]), text)
    return re.sub(r'@@asset\((.*?)\)', lambda m: b64encode((assets/m[1]).read_bytes()).decode(), text)


def bake(night=False):
    frame = (script/'frame.html').read_text()
    lights = frame[frame.index("const hemi ="):frame.index("sun.castShadow")]
    if night:
        palette = source('conditions.js')
        lights += palette[palette.index('const lightTimes='):palette.index('function setDeployment')]
        lights += '''
        const t=lightTimes[1];
        sun.color.setHex(t.key);sun.intensity=t.power;
        hemi.color.setHex(t.upper);hemi.intensity=t.fill;
        '''
    atlases = [b64encode((assets/f'{name}.webp').read_bytes()).decode()
               for name in ('atlas', 'rooms', 'street')]
    html = '''<!doctype html><script>''' + (assets/'three.min.js').read_text() + '''</script>
    <script type="module">
    const scene=new THREE.Scene();
    const [mapAtlas,roomArt,streetPlate]=await Promise.all((''' + repr(atlases) + ''').map(async data=>{
      const image=new Image();
      image.src='data:image/webp;base64,'+data;
      await image.decode();return image;
    }));
    ''' + lights + source('map.js') + (base/'tools/room-light.js').read_text() + '''
    const map=createMap(scene);
    function encode(bytes) {
      if (!bytes) return null;
      const raw=new Uint8Array(bytes.buffer);
      if (raw.toBase64) return raw.toBase64();
      let data='';
      for (let k=0;k<raw.length;k+=16384) data+=String.fromCharCode(...raw.subarray(k,k+16384));
      return btoa(data);
    }
    window.lightFloor=([i,night])=>{
      const job=lightJob(scene.getObjectByName('Storey '+(i+1)),i);
      if(night)Object.assign(job,{night,lift:2.45,slope:.66});
      const {shelter,room,size}=solveStorey(job);
      return {shelter:encode(shelter),rgb:encode(room),size};
    };
    </script>'''
    with TemporaryDirectory() as d, sync_playwright() as pw:
        doc = Path(d)/'bake.html'
        doc.write_text(html)
        browser = pw.chromium.launch(
            executable_path=shutil.which('chromium') or shutil.which('google-chrome-stable'),
            args=['--disable-gpu'])
        try:
            page = browser.new_page()
            page.on('pageerror', lambda e: print(e.stack))
            page.goto(doc.as_uri())
            page.wait_for_function('!!window.lightFloor', timeout=15000)
            for i in range(len(names)-int(night)):
                print('Baking', names[i], flush=True)
                yield page.evaluate('input=>lightFloor(input)', [i,night])
        finally:
            browser.close()


def irradiance(sample):
    w,h,d = sample['size']
    assert d == 84
    packed = np.frombuffer(b64decode(sample['rgb']), '<u4')
    # RGB9_E5 has three positive 9-bit mantissas and a shared 5-bit exponent.
    exp = (packed >> 27).astype(np.int16)-24
    mantissas = (packed[:,None] >> np.array([0,9,18], dtype=np.uint32)) & 511
    linear = np.minimum(1., np.ldexp(mantissas.astype(np.float32), exp[:,None])/3.2)
    encoded = np.where(linear<.0031308, linear*12.92, 1.055*linear**(1/2.4)-.055)
    values = np.rint(encoded*255).astype('u1').reshape(6,14*h,w,3)
    return Image.fromarray(values.transpose(1,0,2,3).reshape(14*h,w*6,3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', choices=['day','night'])
    args = parser.parse_args()
    dest.mkdir(exist_ok=True)
    if args.only!='day':
        for name,sample in zip(names,bake(True)):
            irradiance(sample).save(dest/f'night-{name}.webp',quality=93,method=5)
    if args.only=='night':
        raise SystemExit
    samples = list(bake())
    for name,sample in zip(names,samples):
        if sample['rgb']:
            irradiance(sample).save(dest/f'{name}.webp',quality=91,method=5)
    # Keep the boundary between sunlight and deep shadow lossless. Separate the
    # binary mask from the continuous occlusion values for better compression.
    rg = np.frombuffer(b''.join(b64decode(r['shelter']) for r in samples),'u1').reshape(-1,2)
    assert rg.shape == (len(names)*160*210*24,2)
    (dest/'contact.bin').write_bytes(zlib.compress(rg.T.tobytes(),9))
    print(sum(f.stat().st_size for f in dest.iterdir()), 'bytes')
