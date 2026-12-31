"""A three-player 1v1 through the public page, using only what a player sees."""
import re, shutil, sys
from playwright.sync_api import sync_playwright

site=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8976').rstrip('/')
shot=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--mute-audio','--use-angle=gl-egl','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
    errors=[]
    def load(url):
        page=browser.new_page(viewport={'width':800,'height':450})
        page.on('pageerror',lambda e:errors.append(str(e.stack or e)[:270]))
        page.set_default_timeout(45000)
        assert page.goto(url).status==200
        return page
    says=lambda page,sel,text:page.wait_for_function("([s,t])=>document.querySelector(s).textContent.includes(t)",arg=[sel,text])
    try:
        lead=load(site)
        lead.get_by_role('button',name='MULTIPLAYER').click()
        lead.click('#host')
        lead.wait_for_selector('#callsign:enabled')
        code=lead.inner_text('#room-code')
        lead.select_option('#lan-mode','6')
        lead.select_option('#lan-site','0')
        lead.select_option('#lan-area','3')
        guest=load(site+'/#'+code);guest.wait_for_selector('#callsign:enabled')
        third=load(site+'/#'+code);third.wait_for_selector('#callsign:enabled')
        for page in (guest,third):
            page.wait_for_function("+document.querySelector('#lan-mode').value===6&&+document.querySelector('#lan-area').value===3")
        # A fourth asks for a seat and is told why there is none.
        refusal=guest.evaluate("""code=>new Promise(done=>{
            const s=new WebSocket(location.origin.replace(/^http/,'ws')+'/squad/'+code+'?as=join&v='+document.documentElement.dataset.online,'trenches-v1');
            s.onclose=e=>done([e.code,e.reason]);setTimeout(()=>done(null),8000)})""",code)
        assert refusal and refusal[0]==4003 and 'Three can play' in refusal[1],refusal
        print('Three in the lobby, a fourth refused')
        lead.click('#lan-go')
        pages=(lead,guest,third)
        for page in pages:
            page.wait_for_selector('body.live')
            says(page,'#zone-text','ROUND 1  /  ')
            says(page,'#objective','FIRST TO 5')
        guns={re.sub(r'.*/\s*','',page.text_content('#zone-text')) for page in pages}
        assert len(guns)==1,guns
        for page in pages:page.wait_for_function("document.querySelector('#bout').hidden")
        if shot:lead.screenshot(path=shot,type='jpeg',quality=88)
        print('The round opened on all three with the same gun:',guns.pop())
        third.close()
        lead.wait_for_timeout(1500)
        assert lead.locator('body.live').count() and guest.locator('body.live').count()
        guest.close()
        lead.wait_for_selector('#over-title:visible')
        assert not errors,errors[:2]
        print('One left and it went on, two left and it was over')
    finally:
        browser.close()
