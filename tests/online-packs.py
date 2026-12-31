"""Drop an asset request and truncate a second one, then resume without reloading."""
from collections import Counter
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

site = (sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8976').rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True,
        executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--mute-audio','--use-angle=gl-egl'])
    try:
        page = browser.new_page(viewport={'width':800,'height':450})
        errors, count = [], Counter()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(42000)
        def serve(route):
            kind = Path(route.request.url).name.split('-')[0]
            count[kind] += 1
            if kind=='scenery' and count[kind]==1:
                route.fulfill(body=b'partial',content_type='application/octet-stream')
            elif kind=='audio' and count[kind]<3:
                route.abort()
            else:
                route.continue_()
        page.route('**/packs/*.bin', serve)
        page.goto(site+'/#map=rig&mode=breakthrough')
        retry = page.get_by_role('button', name='RETRY DOWNLOAD')
        retry.wait_for()
        assert page.is_disabled('#join-lan') and count==dict(core=1,scenery=1,audio=1), count
        page.evaluate('window.keepPage=true')
        retry.click()
        retry.wait_for()
        assert count==dict(core=1,scenery=2,audio=2), count
        retry.click()
        page.wait_for_selector('#join-lan:enabled')
        assert count==dict(core=1,scenery=2,audio=3), count
        assert page.evaluate('window.keepPage') and page.is_enabled('#deploy')
        assert page.get_attribute('[data-site="4"]','aria-pressed')=='true'
        assert not errors, errors[:2]
        print('Preserved selection and successful packs across two retries',dict(count))
    finally:
        browser.close()
