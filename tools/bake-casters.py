"""Export small depth-only index buffers. Install meshoptimizer 1.3 in
tools/node_modules or set MESHOPT_PATH to the package's index.js first.
Build with node build.mjs before running this script."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import json,shutil,subprocess,sys
root=Path(__file__).resolve().parents[1]
doc=Path(sys.argv[1] if len(sys.argv)>1 else root/'index.html').read_text()
key='renderer.setAnimationLoop(frame);'
assert doc.count(key)==1
inject=(root/'tools/casters.js').read_text()
if 'function casterKey(g)' not in doc:
    inject=(root/'src/casterKey.js').read_text()+inject
with TemporaryDirectory() as tmp,sync_playwright() as pw:
    page=Path(tmp)/'capture.html'
    page.write_text(doc.replace(key,inject))
    b=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--mute-audio','--use-angle=gl-egl'])
    p=b.new_page(viewport={'width':800,'height':450})
    p.on('pageerror',lambda e:print(str(e.stack or e)[:480]))
    p.goto(page.as_uri()+'#seed=7',timeout=45000)
    p.wait_for_function('!!window.exportShadows',timeout=35000)
    shapes=p.evaluate('exportShadows()')
    b.close()
    print(len(shapes),'distinct topologies')
    subprocess.run(['node','tools/bake-casters.mjs'],cwd=root,input=json.dumps(shapes).encode(),check=True)
