"""Bake the uniform maps, webbing and per-vertex kit shadows with one browser."""
from pathlib import Path
from base64 import b64encode, b64decode
from tempfile import TemporaryDirectory
import re
import shutil
import struct
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
assets = base/'assets'
models = (base/'src/modelData.js').read_text().split('const combatCloth=')[0]
actors = (base/'src/actors.js').read_text()
# Access the production accessory builders without loading the level or weapons.
actors = actors.replace('/*@@include(actorHands.js)*/', (base/'src/actorHands.js').read_text())
anchor = '  return {person,helicopter};'
assert actors.count(anchor) == 1
actors = actors.replace(anchor, '''
  return {
    maps:()=>[...bakeOutfits(characterModels[1],gearAtlas,looks,smooth,gloveLine,vestMask,eyeSlot),webbing(gearAtlas)],
    shade(index){
      const i=index%4,ally=index<4,mesh=makeCharacter(ally?'ally':'enemy',i),joints={};
      holding=grips[ally?0:i+1];
      addFingers(mesh,holding);
      mesh.rotation.y=pi;mesh.updateMatrixWorld(true);
      boneOrder=mesh.skeleton.bones.map(b=>b.name);
      for(const bone of mesh.skeleton.bones)joints[bone.name]={bone,pos:bone.getWorldPosition(new V())};
      if(ally)prepareGloves(mesh,joints);
      const pelvis=joints.Hips.pos.clone();
      for(const j of Object.values(joints)){j.abs=j.pos.clone();j.pos.sub(pelvis)}
      const {geometry,gear}=ally?{geometry:mesh.geometry,gear:squadKit(i,joints)}:dress(i,mesh,joints);
      return outfitShade(geometry,gear.near);
    }
  };
''')
page = '''<!doctype html><script>''' + (assets/'three.min.js').read_text() + '''</script>
<script type="module">
''' + models + actors + (base/'tools/outfits.js').read_text() + (base/'tools/outfit-shade.js').read_text() + '''
const gearAtlas = new Image(),combatCloth=Array(5).fill(gearAtlas);
const garmentShade=()=>null;
gearAtlas.src = 'data:image/webp;base64,@@asset(gear.webp)';
await Promise.all([characterReady,gearAtlas.decode()]);
window.bake = createActors();
</script>'''
page = re.sub(r'@@asset\((.*?)\)', lambda m: b64encode((assets/m[1]).read_bytes()).decode(), page)
dest = assets/'outfits'
dest.mkdir(exist_ok=True)
with TemporaryDirectory() as d, sync_playwright() as pw:
    path = Path(d)/'bake.html'
    path.write_text(page)
    exe = shutil.which('google-chrome-stable') or shutil.which('chromium')
    browser = pw.chromium.launch(headless=True, executable_path=exe, args=['--disable-gpu'])
    tab = browser.new_page()
    tab.on('pageerror', lambda e: print(e.stack[:500]))
    tab.goto(path.as_uri())
    tab.wait_for_function("!!window.bake", timeout=12000)
    cloth = tab.evaluate("bake.maps()")
    assert len(cloth) == 5
    for name, data in zip(['0','1','2','3','webbing'],cloth):
        raw = b64decode(data)
        assert raw[8:12] == b'WEBP'
        (dest/f'{name}.webp').write_bytes(raw)
        print(name, len(raw), flush=True)
    shadow = bytearray()
    for i in range(8):
        body, gear, values = tab.evaluate('i=>bake.shade(i)',i)
        assert body+gear==len(values)
        print('shade',i,body,gear,flush=True)
        shadow.extend(struct.pack('<HH',body,gear))
        shadow.extend(values)
    (dest/'shade.bin').write_bytes(shadow)
    browser.close()
