"""One disposable page, no background game loop or performance benchmark."""
import argparse
import base64
import os
from pathlib import Path
import shutil
import tempfile
from time import monotonic

from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=TESTS.parent / 'index.html')
parser.add_argument('--out', type=Path)
parser.add_argument('--motion', action='store_true')
parser.add_argument('--logic-only', action='store_true', help='Skip shader warmup, texture uploads and camera captures')
parser.add_argument('--matches', action='store_true')
parser.add_argument('--arenas-only', action='store_true', help='Load just Metro and Oil Rig')
parser.add_argument('--restore', action='store_true', help='Exercise WebGL restoration after a map switch')
parser.add_argument('--seeds', type=int, nargs='+', default=[761])
parser.add_argument('--no-bots', action='store_true')
args = parser.parse_args()
if args.out:
    args.out.mkdir(parents=True, exist_ok=True)
drills = ['sprint', 'climb', 'actorMotion', 'continuity', 'handling'] if args.motion else []
marker = 'renderer.setAnimationLoop(frame);'
source = args.source.read_text()
assert source.count(marker) == 1
if args.logic_only:
    if args.motion or args.restore:
        parser.error('--motion and --restore require a renderer')
    # Keep the simulation, mesh hit tests, controllers and network handlers.
    # Leave GPU programs and uploads to the separate visual run.
    assert source.count('await build();') == source.count('await warm();') == 1
    source = source.replace('await build();', """
      renderer.render=renderer.initRenderTarget=renderer.initTexture=renderer.setRenderTarget=()=>{};
      renderer.compile=()=>new Set();
      renderer.compileAsync=async()=>new Set();
      reliefQueue.start=reliefQueue.submit=()=>{};
      await build();""").replace('await warm();', """
      deploymentPanel.init();
      $('deploy').disabled=$('join-lan').disabled=$('next-map').disabled=false;""")
harness = '\n'.join((TESTS / (name + '.js')).read_text() for name in ['deadDrop'] + drills)
errors = []
start = monotonic()


def log(*msg):
    print(round(monotonic() - start, 1), *msg, flush=True)


def error(e):
    errors.append(str(e)[:700])
    log('ERROR', errors[-1])


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    page_path = Path(tmp) / 'play.html'
    page_path.write_text(source.replace(marker, harness + '\nwindow.ev=code=>eval(code);_muted=true;'))
    del source
    browser = pw.chromium.launch(
        headless=True, executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--no-first-run', '--mute-audio', '--use-angle=gl-egl', '--disable-renderer-backgrounding',
              '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'],
        # Keep the disposable browser in its launching cgroup on Linux.
        env={**os.environ, 'DBUS_SESSION_BUS_ADDRESS': 'disabled:'},
        timeout=165000)
    try:
        p = browser.new_page(viewport={'width': 1024, 'height': 576})
        if os.environ.get('TRENCHES_CHECK_QUOTA'):
            session = browser.new_browser_cdp_session()
            for proc in session.send('SystemInfo.getProcessInfo')['processInfo']:
                group = Path('/proc', str(proc['id']), 'cgroup')
                if group.exists():
                    path = group.read_text().strip().split('::')[-1]
                    quota = (Path('/sys/fs/cgroup' + path) / 'cpu.max').read_text().strip()
                    log(proc['type'], quota)
                    limit, period = quota.split()
                    if limit == 'max' or int(limit) > int(period) * .15:
                        raise RuntimeError('Browser CPU limit not inherited')
            session.detach()
        p.set_default_timeout(480000)
        p.on('pageerror', lambda e: error(e.stack or str(e)))
        p.on('console', lambda m: error(m.text) if m.type == 'error' else None)
        p.add_init_script("""addEventListener('error',()=>window.bootFailed=true);
          addEventListener('unhandledrejection',()=>window.bootFailed=true);""")
        p.goto(page_path.as_uri() + '#mode=dead-drop&map=metro&seed=1', wait_until='domcontentloaded')
        p.wait_for_function('!!window.ev || !!window.bootFailed', polling=400)
        selection = p.evaluate("ev('[selection.mode,selection.site]')")
        log('ready', selection)
        if selection != [10, 3]:
            error('Dead Drop link did not select Metro')

        def run(label, code):
            try:
                result = p.evaluate('code => ev(code)', code)
                log(label, str(result)[:340])
            except Exception as e:
                error(label + ' ' + str(e))
                return None
            return result

        if args.out and not args.logic_only:
            p.screenshot(path=args.out / 'menu.jpg', type='jpeg', quality=88)
        sites = [3, 4] if args.arenas_only else [3, 4, 1, 0]
        for site in sites:
            run(f'site {site}', f'dropTest.test({site})')
        if args.out and not args.logic_only:
            p.screenshot(path=args.out / 'standings.jpg', type='jpeg', quality=91)
            for what, site in [('case', 3), ('grab', 3), ('carry', 3), ('deliver', 3), ('train', 3),
                               ('bottle', 4), ('fog', 4), ('bottle', 1), ('bottle', 0), ('case', 4),
                               ('bottle', 3), ('departures', 3), ('dial', 3), ('night-dial', 3),
                               ('night-case', 3), ('night-fog', 4)]:
                if site not in sites:
                    continue
                try:
                    data = p.evaluate('([key,site]) => dropTest.shot(key,site)', [what, site])
                    (args.out / f'{site}-{what}.jpg').write_bytes(base64.b64decode(data))
                    log('render', site, what)
                    if what == 'deliver':
                        p.screenshot(path=args.out / 'upload-hud.jpg', type='jpeg', quality=89)
                except Exception as e:
                    error(f'{what} {site} ' + str(e))
            views = ['storm'] if args.arenas_only else ['convoy', 'clinic', 'ashline', 'storm', 'freighter']
            for view in views:
                try:
                    data = p.evaluate('key => dropTest.view(key)', view)
                    (args.out / f'{view}.jpg').write_bytes(base64.b64decode(data))
                    log('render', view)
                except Exception as e:
                    error(f'{view} ' + str(e))
        if not args.arenas_only:
            run('tour', 'dropTest.tour()')
        run('room', 'dropTest.room()')
        if not args.no_bots:
            for site in sites:
                run('courier', f'dropTest.chase({site},true)')
                run('battle', f'dropTest.chase({site},false)')
        for test in drills:
            p.evaluate("ev('releaseButtons();chooseOperation(RESCUE,DISTRICT);afterDark.value=0;reset();state=\"playing\";_inStep=true')")
            name = 'check' + test[0].upper() + test[1:]
            run(name, name + '()')
        if args.matches:
            for seed in args.seeds:
                for site in sites:
                    run('match', f'dropTest.full({site},{seed})')
        if args.restore:
            # Restore with one active level and another one loaded but hidden.
            # The renderer must come back, keep the scene and allow a rematch.
            version = p.evaluate("""() => ev(`(() => {
              dropTest.start(METRO);
              const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context'),v=contextVersion;
              if(!ext)throw Error('Context loss extension missing');
              canvas.addEventListener('webglcontextlost',()=>{
                setTimeout(()=>ext.restoreContext(),110);
              },{once:true});
              ext.loseContext();return v;
            })()`)""")
            p.wait_for_function("""v=>ev('contextVersion')>v && !ev('renderer.getContext().isContextLost()') &&
                !document.getElementById('deploy').disabled""", arg=version, polling=400)
            for site in sites[:2]:
                result = p.evaluate("i=>dropTest.shot('case',i)", site)
                if args.out:
                    (args.out / f'{site}-restored.jpg').write_bytes(base64.b64decode(result))
                log('restored', site)
    finally:
        browser.close()
if errors:
    raise SystemExit(f'{len(errors)} checks failed')
log('passed')
