"""Start a public game in one browser, find it on the list in another and join it."""
import json, shutil, sys
from playwright.sync_api import sync_playwright

site=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8976').rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
        args=['--mute-audio','--use-angle=gl-egl','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
    errors=[]
    def load():
        page=browser.new_page(viewport={'width':800,'height':450})
        page.on('pageerror',lambda e:errors.append(str(e.stack or e)[:270]))
        page.set_default_timeout(30000)
        page.goto(site)
        page.wait_for_selector('#join-lan:enabled')
        return page
    says=lambda page,where,text:page.wait_for_function("([s,t])=>document.querySelector(s).textContent.includes(t)",arg=[where,text])
    try:
        lead=load()
        lead.click('#join-lan')
        lead.click('#host-public')
        lead.wait_for_selector('#callsign:enabled')
        lead.fill('#callsign','Listed')
        lead.locator('#callsign').press('Enter')
        says(lead,'#lan-news','on the public list')
        code=lead.inner_text('#room-code')
        row=f'#public-games [data-code="{code}"]'
        guest=load()
        guest.click('#join-lan')
        guest.wait_for_selector(row)
        says(guest,row,'Listed')
        assert '1 / 5' in guest.inner_text(row) and 'JOIN' in guest.inner_text(row)
        # A public listing updates in place when its host changes the map.
        lead.select_option('#lan-mode','1')
        lead.wait_for_selector('#lan-site:enabled')
        for value,name in [('3','Vesper Metro'),('4','Oil Rig 07')]:
            lead.select_option('#lan-site',value)
            says(guest,row,name)
            assert 'Breakthrough' in guest.text_content(row)
        lead.select_option('#lan-mode','9')
        says(guest,row,'Blackpine Pass')
        assert 'Convoy Ambush' in guest.text_content(row) and 'Night' in guest.text_content(row)
        guest.click(row)
        guest.wait_for_selector('#callsign:enabled')
        assert guest.inner_text('#room-code')==code
        assert guest.input_value('#lan-site')=='5' and guest.input_value('#lan-mode')=='9'
        assert guest.inner_text('#lan-time')=='NIGHT' and guest.locator('#lan-time').is_disabled()
        assert guest.input_value('#lan-open')=='1' and guest.locator('#lan-open').is_disabled()
        print('A public game was found and joined from the list')
        lead.select_option('#lan-open','0')
        guest.wait_for_function("document.querySelector('#lan-open').value==='0'")
        guest.click('#lan-leave')
        guest.click('#join-lan')
        guest.wait_for_selector(row,state='detached')
        # Refreshing must not put a private game on the list, or take a public one off.
        lead.reload()
        lead.wait_for_selector('#callsign:enabled')
        assert lead.inner_text('#room-code')==code and lead.input_value('#lan-open')=='0'
        lead.select_option('#lan-open','1')
        guest.wait_for_selector(row)
        lead.reload()
        lead.wait_for_function("document.querySelector('#lan-open').value==='1'&&!document.querySelector('#callsign').disabled")
        assert lead.inner_text('#room-code')==code
        print('Private and public both survive a refresh')
        # The site was updated while the guest's page was open: one reload takes
        # it to the new version, and if that is still the old one it says so.
        guest.add_init_script("""if(sessionStorage.getItem('aged')!=='no')new MutationObserver((_,o)=>{
            if(document.documentElement?.dataset.online){document.documentElement.dataset.online='1';o.disconnect()}
        }).observe(document,{childList:true,subtree:true,attributes:true})""")
        guest.reload()
        guest.wait_for_selector('#join-lan:enabled')
        guest.click('#join-lan')
        guest.wait_for_function("document.querySelector('#public-news').textContent.includes('Nobody')")
        assert not guest.locator(row).count()
        guest.fill('#code',code)
        guest.wait_for_function("performance.getEntriesByType('navigation')[0].type==='reload'&&document.querySelector('#meet-news')?.textContent.includes('Refresh this page')",timeout=90000)
        guest.evaluate("sessionStorage.setItem('aged','no')")
        guest.reload()
        guest.wait_for_selector('#callsign:enabled')
        assert guest.inner_text('#room-code')==code and lead.locator('#roster .empty').count()==3
        guest.click('#lan-leave')
        guest.click('#join-lan')
        print('An old page is reloaded once, told why, and let in when it is new')
        lead.click('#lan-leave')
        guest.wait_for_selector(row,state='detached')
        # A list that is out of date, and a name that tries to be markup.
        stale={'rooms':[{'code':'ZZZZ2','lead':'<b id=bad>x','mode':3,'site':1,'area':0,'night':True,'active':False,'count':1,'room':5},
            {'code':'ZZZZ3','lead':'Full','mode':6,'site':0,'area':0,'night':False,'active':True,'count':3,'room':3},
            {'code':'nonsense','lead':'x','mode':3,'site':0,'count':1,'room':5}]}
        build=guest.evaluate('document.documentElement.dataset.online')
        for r in stale['rooms']:r['v']=build
        guest.route('**/rooms',lambda r:r.fulfill(body=json.dumps(stale),content_type='application/json'))
        says(guest,'#public-games','<b id=bad>x')
        assert not guest.locator('#bad').count() and guest.locator('#public-games button').count()==2
        assert guest.locator('[data-code="ZZZZ3"]').is_disabled()
        guest.click('[data-code="ZZZZ2"]')
        says(guest,'#meet-news','just closed')
        guest.unroute('**/rooms')
        guest.route('**/rooms',lambda r:r.abort())
        says(guest,'#public-news','Trying again')
        assert not errors,errors[:2]
        print('Closed games, full games and a missing list are handled')
    finally:
        browser.close()
