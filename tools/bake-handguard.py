"""Rebake both gloves against the current in-game carbine.

Run from the project root with python tools/bake-handguard.py. The offline
build is only needed to export the meshes. Build again to package the result.
"""
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
capture = """
ejected=createEjected(scene,camera,weaponCam);
rifle=createRifle(weapons,weaponCam);
weapons.updateMatrixWorld(true);
const carbine=weapons.getObjectByName('Service carbine');
const inv=carbine.matrixWorld.clone().invert();
const positions=[],faces=[];
carbine.traverseVisible(m=>{
  if(!m.isMesh||m.material.transparent)return;
  const offset=positions.length/3;
  const p=m.geometry.attributes.position.clone().applyMatrix4(
    new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));
  for(const v of p.array)positions.push(v);
  const idx=m.geometry.index;
  if(idx)for(const i of idx.array)faces.push(offset+i);
  else for(let i=0;i<p.count;i++)faces.push(offset+i);
});
window.mesh={positions,faces};
</script>
"""


def export(folder):
    marker = '\nbuild();\n'
    html = (root/'index.html').read_text()
    page = folder/'export.html'
    page.write_text(html[:html.index(marker)]+capture)
    with sync_playwright() as pw:
        exe = shutil.which('google-chrome-stable') or shutil.which('chromium')
        browser = pw.chromium.launch(executable_path=exe, args=['--mute-audio'])
        tab = browser.new_page()
        tab.on('pageerror', lambda error: print(error))
        tab.goto(page.as_uri())
        tab.wait_for_function('!!window.mesh')
        data = tab.evaluate('window.mesh')
        browser.close()
    return {key: np.asarray(a).reshape(-1,3) for key,a in data.items()}


if __name__ == '__main__':
    subprocess.run(['node','build.mjs'], cwd=root, check=True)
    with TemporaryDirectory() as path:
        mesh = export(Path(path))
        assert len(mesh['faces']) and mesh['faces'].max() < len(mesh['positions'])
        source = Path(path)/'carbine.npz'
        np.savez(source, **mesh)
        subprocess.run(['blender','-b','-t','2','--python-exit-code','1',
                        '-P',root/'tools/bake-glove-shadows.py','--',source], check=True)
