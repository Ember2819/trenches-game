"""Use the real menu, countdown and Pause on a packaged build with no test hooks."""
import argparse
import json
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--online',action='store_true',help='load the online page and its three packs from disk')
parser.add_argument('--source',type=Path,default=root/'index.html')
parser.add_argument('--out',type=Path,help='save deployment and pause screenshots')
args=parser.parse_args()

def exercise(page):
    def saved_level():
        data=page.evaluate("localStorage.getItem('omarchy-game:trenches:deployment')")
        return json.loads(data)['difficulty']
    def snap(name):
        if args.out:
            args.out.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(args.out/(name+'.jpg')),type='jpeg',quality=95)

    url=args.source.resolve().as_uri()
    if args.online:
        # Preserve the bundle's origin and relative URLs without a server.
        url='https://trenches.test/'
        files=root/'online'/'public'
        routes={'/':files/'index.html','/icon.svg':files/'icon.svg'}
        routes.update(('/packs/'+p.name,p) for p in (files/'packs').glob('*.bin'))
        def local(route):
            path=routes.get(urlsplit(route.request.url).path)
            if path:route.fulfill(path=path)
            else:route.abort()
        page.route('**/*',local)
    page.goto(url+'#mode=duel&map=metro',wait_until='domcontentloaded')
    level=page.get_by_role('combobox',name='Bot difficulty',exact=True)
    page.wait_for_selector('#deploy:enabled')
    page.set_default_timeout(65000)
    if args.online:
        assert page.inner_text('#deploy').strip()=='SOLO'
        assert page.inner_text('#join-lan').strip()=='MULTIPLAYER'
    assert level.input_value()=='normal' and page.is_hidden('#kit-open')
    level.press('ArrowDown')
    assert level.input_value()=='hard'
    level.press('Home')
    assert level.input_value()=='easy' and saved_level()==0
    # The P in this native search must not back out of the menu.
    page.keyboard.type('super hard',delay=30)
    assert level.input_value()=='super-hard' and saved_level()==3
    snap('solo-ready')
    page.click('#deploy')
    page.wait_for_selector('body.live')
    page.wait_for_function("document.querySelector('#bout-end').textContent.includes('SUPER HARD BOT')")
    print('Super Hard appeared in the round countdown',flush=True)
    page.wait_for_function("document.querySelector('#bout').hidden")
    page.keyboard.press('p')
    page.wait_for_selector('#pause-difficulty:visible')
    assert level.input_value()=='super-hard'
    clock=page.inner_text('#pausebrief')
    level.select_option('easy')
    assert saved_level()==0 and clock==page.inner_text('#pausebrief')
    assert 'Slower' in page.inner_text('#difficulty-note')
    snap('solo-paused')
    page.click('#resume')
    page.wait_for_selector('body.live')
    page.keyboard.press('p')
    page.wait_for_selector('#pause-difficulty:visible')
    assert level.input_value()=='easy'
    page.click('#endrun')
    page.wait_for_selector('#duel-difficulty:visible')
    assert level.input_value()=='easy'
    page.click('[data-mode="3"]')
    assert page.is_visible('#kit-open') and page.is_hidden('#duel-difficulty')
    page.click('[data-mode="6"]')
    assert level.input_value()=='easy' and saved_level()==0
    print('Changed to Easy after GO, resumed, paused and returned through Crossfire',flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,timeout=165000,
        executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--no-first-run','--mute-audio','--use-angle=gl-egl'])
    try:
        page=browser.new_page(viewport={'width':1280,'height':720})
        page.set_default_timeout(360000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e.stack or e)[:420]))
        exercise(page)
        assert not errors,errors
    finally:
        browser.close()
