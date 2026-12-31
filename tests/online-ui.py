"""Connect two browsers with a room code or link, using the unmodified online build."""
import argparse, re, shutil
from playwright.sync_api import sync_playwright

fields={'district':('0','FORECOURT'),'ashline':('1','FIRE TRENCH'),
        'metro':('3','TICKET HALL'),'rig':('4','MUSTER POINT'),'pass':('5','CONVOY 04')}
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('origin',nargs='?',default='http://127.0.0.1:8976')
parser.add_argument('--field',nargs='?',const='ashline',choices=fields)
parser.add_argument('--crossfire',action='store_true',help='check mid-match kits and independent clocks in a private room')
args=parser.parse_args()
if args.crossfire and args.field=='pass':parser.error('Crossfire is unavailable at Blackpine Pass')
field=args.field or ('district' if args.crossfire else None)
mission='crossfire' if args.crossfire else 'ambush' if field=='pass' else 'breakthrough'
site=args.origin.rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--mute-audio','--use-angle=gl-egl','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
    errors=[]
    def load(url):
        page=browser.new_page(viewport={'width':800,'height':450},permissions=['clipboard-write','clipboard-read'])
        page.on('pageerror',lambda e:errors.append(str(e.stack or e)[:270]))
        page.set_default_timeout(45000)
        assert page.goto(url).status==200
        return page
    try:
        lead=load(site+(f'/#mode={mission}&map={field}&primary=3&secondary=1' if field else '/'))
        if field:
            lead.wait_for_selector('#deploy:enabled')
            assert all(name in lead.inner_text('#primary-name') for name in ('JACKAL','EAGLE'))
        lead.get_by_role('button',name='MULTIPLAYER').click()
        lead.click('#host')
        lead.wait_for_selector('#callsign:enabled')
        code=lead.inner_text('#room-code')
        assert re.fullmatch('[BCDFGHJKMNPQRSTVWXYZ2-9]{5}',code),code
        for button,text in (('#copy-code',code),('#copy-invite',site+'/#'+code)):
            lead.click(button)
            lead.wait_for_function("s=>document.querySelector(s).textContent==='COPIED'",arg=button)
            assert lead.evaluate('navigator.clipboard.readText()')==text
        assert lead.url==site+'/#'+code
        print('Online build, code and link verified')
        if field:guest=load(lead.url)
        else:
            guest=load(site)
            guest.get_by_role('button',name='MULTIPLAYER').click()
            says=lambda text:guest.wait_for_function("s=>document.querySelector('#meet-news').textContent.includes(s)",arg=text,timeout=9000)
            wrong=code[:4]+('2' if code[4]!='2' else '3')
            guest.locator('#code').press_sequentially(wrong)
            says('No game has the code '+wrong)
            guest.fill('#code','QUEUE')
            says('Codes never use')
            guest.fill('#code','')
            # Lower case, and the fifth character is enough.
            guest.locator('#code').press_sequentially(code.lower())
        guest.wait_for_selector('#callsign:enabled')
        assert guest.inner_text('#room-code')==code
        guest.fill('#callsign','Scout')
        guest.locator('#callsign').press('Enter')
        lead.wait_for_function("document.querySelector('#roster').textContent.includes('Scout')")
        assert guest.locator('#lan-go').is_hidden()
        print('Second browser auto-joined the right lobby')
        if field:
            assert guest.input_value('#lan-site')==fields[field][0]
            assert guest.input_value('#lan-mode')==('3' if args.crossfire else '9' if field=='pass' else '1')
            if args.crossfire:
                lead.select_option('#lan-bots','0')
                guest.wait_for_function("document.querySelector('#lan-bots').value==='0'")
            if field=='pass':
                assert all(page.inner_text('#lan-time')=='NIGHT' and page.locator('#lan-time').is_disabled()
                           for page in (lead,guest))
            guest.click('#room-kit')
            guest.click('[data-primary="4"]')
            guest.click('[data-slot="1"]')
            guest.click('[data-secondary="1"]')
            assert 'DESERT EAGLE' in guest.inner_text('#kit-title')
            guest.click('#kit-use')
            lead.wait_for_function("document.querySelector('#roster').textContent.includes('BREAKER / EAGLE')")
            print('Guest loadout replicated for',mission,'on',field)
        lead.click('#lan-go')
        if not field:
            tag=lead.locator('#friend-tags span:visible')
            tag.wait_for(state='visible')
            assert tag.inner_text()=='Scout' and not lead.locator('#hud.details').count()
            print('Guest callsign visible to the lead without Tab')
        else:
            guest.wait_for_selector('body.live')
            guest.keyboard.press('2')
            post='RANK' if args.crossfire else fields[field][1]
            guest.wait_for_function("post=>document.querySelector('#zone').innerText.includes(post)",arg=post)
        for page in (lead,guest):
            page.wait_for_selector('body.live')
            page.keyboard.down('Tab')
            if args.crossfire:
                page.wait_for_function("document.querySelector('#route').textContent.toLowerCase().includes('scout')",timeout=7000)
                assert 'HEALTH' in page.inner_text('#team-health')
            else:
                page.wait_for_function("document.querySelector('#team-health').textContent.includes('Scout')",timeout=7000)
                assert 'FRIENDLY FIRE ON' in page.locator('#team-health').text_content()
            page.keyboard.up('Tab')
        if not field:
            # Somebody who types the code mid-match waits, then gets in.
            third=load(site+'/#'+code)
            third.wait_for_function("document.querySelector('#meet-news').textContent.includes('middle of a match')")
        lead.keyboard.press('p')
        lead.wait_for_selector('#paused.show')
        assert 'MATCH LIVE' in lead.inner_text('#paused')
        if args.crossfire:
            lead.click('#match-kit')
            lead.wait_for_selector('#locker.show')
            assert lead.inner_text('#kit-use')=='QUEUE KIT'
            lead.click('[data-primary="2"]')
        stamp=guest.inner_text('#score')
        guest.wait_for_function("t=>document.querySelector('#score').textContent!==t",arg=stamp,timeout=7000)
        assert not guest.is_visible('#paused') and 'PAUSED BY' not in guest.inner_text('#net-message')
        if args.crossfire:
            lead.click('#kit-use')
            lead.wait_for_selector('#paused.show')
        lead.click('#resume')
        if args.crossfire:
            guest.keyboard.press('k')
            guest.wait_for_selector('#locker.show')
            guest.click('[data-primary="8"]')
            guest.click('[data-slot="1"]')
            guest.click('[data-secondary="5"]')
            guest.click('#kit-use')
            guest.wait_for_selector('body.live')
        guest.keyboard.press('p')
        guest.wait_for_selector('#paused.show')
        stamp=lead.inner_text('#score')
        lead.wait_for_function("t=>document.querySelector('#score').textContent!==t",arg=stamp,timeout=7000)
        guest.click('#resume')
        if args.crossfire:
            for page,n in ((lead,2),(guest,8)):
                page.keyboard.press('k')
                page.wait_for_selector(f'#locker.show [data-primary="{n}"][aria-pressed=true]')
                if page is guest:
                    page.click('[data-slot="1"]')
                    page.wait_for_selector('[data-secondary="5"][aria-pressed=true]')
                page.click('#kit-back')
                page.wait_for_selector('body.live')
            print('Host and guest retained separate Crossfire kits and live clocks')
        if not field:
            lead.keyboard.press('p')
            lead.click('#endrun')
            third.wait_for_selector('#callsign:enabled')
            guest.wait_for_function("document.querySelector('#roster').textContent.includes('LEAD')&&document.querySelectorAll('#roster li:not(.empty)').length===2")
            # A dropped connection and a refresh both return to the lobby.
            guest.reload()
            guest.wait_for_selector('#callsign:enabled')
            assert guest.inner_text('#room-code')==code
            print('Late arrival joined after the match, refresh kept the room')
        assert not errors,errors[:2]
        print('Two live game views, scoreboard and independent menus passed')
    finally:
        browser.close()
