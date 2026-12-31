"""Capture baked reflection probes from a freshly built index.html."""
from base64 import b64decode
from pathlib import Path
from tempfile import TemporaryDirectory
from argparse import ArgumentParser
import shutil
from playwright.sync_api import sync_playwright

options=ArgumentParser(description=__doc__)
options.add_argument('--forest',action='store_true',help='capture Ashline instead of Dust Veil')
options.add_argument('--sites',action='store_true',help='capture Metro, Rig, Pass and Coast')
options.add_argument('--source',type=Path,help='standalone HTML to render')
args=options.parse_args()
base = Path(__file__).resolve().parents[1]
hook = (base/'tools/reflections.js').read_text()
html = (args.source or base/'index.html').read_text()
marker = 'renderer.setAnimationLoop(frame);'
if html.count(marker) != 1:
    raise RuntimeError('Build index.html first with node build.mjs')
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    page = Path(tmp)/'capture.html'
    page.write_text(html.replace(marker, hook))
    browser = pw.chromium.launch(headless=True,
        executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--use-angle=gl-egl'])
    tab = browser.new_page(viewport={'width': 640, 'height': 360})
    errors = []
    tab.on('pageerror', lambda error: errors.append(error.stack[:1000]))
    tab.on('console', lambda msg: errors.append(msg.text[:1000]) if msg.type == 'error'
           else print(msg.text[:500]) if msg.type == 'warning' else None)
    tab.goto(page.as_uri()+'#seed=1')
    tab.wait_for_function("!!window.bakeReflections", timeout=45000)
    result = tab.evaluate('flags=>bakeReflections(...flags)',[args.forest,args.sites])
    browser.close()
    if errors:
        raise RuntimeError('\n'.join(errors))
    assert result.startswith('data:image/webp;base64,')
    data = b64decode(result.split(',')[1])
    (base/'assets'/('scenery/mirrors.webp' if args.sites else 'ash-reflections.webp' if args.forest else 'reflections.webp')).write_bytes(data)
    print('32 probes,', len(data), 'bytes')
