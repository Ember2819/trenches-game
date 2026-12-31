"""Two independent clients on the actual LAN relay. Only test copies expose the driver."""
from pathlib import Path
import sys, shutil, socket, subprocess, tempfile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
with socket.socket() as s:
    s.bind(("127.0.0.1",0))
    port=s.getsockname()[1]
url=f"http://127.0.0.1:{port}/"
errors=[]

def run(page,code):
    return page.evaluate('src=>window.inspectGame(src)',code)

def expect(page,code,timeout=6000):
    try:
        page.wait_for_function('src=>window.inspectGame(src)',arg=code,timeout=timeout,polling=40)
    except Exception:
        print("Failed",code,run(page,"[state,lan.live,lan.seat,level,score,player.x,player.z,player.hp,downTime,remaining,rescued,evacuation,$('lan-news').textContent]"),errors[:2])
        raise

def test(browser):
    def join(name,night=False,site=None):
        page=browser.new_page(viewport={"width":800,"height":450})
        page.on("pageerror", lambda e:errors.append(str(e.stack or e)[:400]))
        page.on("pageerror",lambda e: print(name,str(e.stack or e)[:1300]) if len(errors)<3 else None)
        page.on("console",lambda m: print(name,m.text[:500]) if m.type=='error' and len(errors)<3 else None)
        page.goto(url,timeout=45000)
        page.wait_for_function("!!window.inspectGame",timeout=36000)
        if site is not None:page.click(f'[data-site="{site}"]')
        if night:page.click('#night')
        page.click('#join-lan')

        page.wait_for_selector('#callsign:enabled',timeout=5000)
        page.fill('#callsign',name)
        page.locator('#callsign').press("Enter")
        page.wait_for_function('name=>document.querySelector("#roster").innerText.includes(name)',arg=name)
        return page
    if '--spectator' in sys.argv:
        from network_spectator import check_spectator
        return check_spectator(join('Lead'),join('Pilot'),run,expect,errors)
    if '--loadout' in sys.argv:
        from crossfire import network
        return network(join('Lead'),join('Pilot'),run,expect,errors)
    if '--convoy' in sys.argv:
        from network_convoy import check_convoy
        return check_convoy(join,run,expect,errors)
    if '--arenas' in sys.argv:
        from network_arenas import check_arenas
        return check_arenas(browser,join,run,expect,errors)
    if '--drone' in sys.argv:
        from network_drone import check_drone
        return check_drone(browser,join,run,expect,errors)
    if '--coast' in sys.argv:
        from network_coast import check_coast
        return check_coast(browser,join,run,expect,errors)
    if '--modes' in sys.argv:
        from network_modes import check_modes
        return check_modes(browser,join,run,expect,errors)
    if '--bows' in sys.argv:
        from network_bows import check_bows
        return check_bows(browser,join,run,expect,errors)
    if '--duel' in sys.argv:
        from network_duel import check_duel
        return check_duel(browser,join,run,expect,errors)
    if '--under' in sys.argv:
        from network_under import check_under
        return check_under(browser,join,run,expect,errors)
    h=join("Lead",True)
    assert h.locator('#lan-go').is_disabled()
    g=join("Scout")
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Scout')")
    print("Lobby joined")
    h.click('#lan-go')
    for a in (h,g):expect(a,"state==='playing'&&lan.live&&score>.2&&afterDark.value===1")
    assert run(h,"allies.filter(a=>a.human).length===1&&lan.seat===0")
    assert run(g,"lan.seat===1")
    # Keep guard AI out of the way of deterministic player-vs-player tests.
    def clear():
        run(h,"for(const a of [...foes,...allies.slice(1)]){a.active=a.model.root.visible=false;a.hp=0} remaining=0;true")
    clear()
    visible_tags="""Array.from(document.querySelectorAll('#friend-tags span')).filter(t=>t.getClientRects().length).map(t=>t.textContent).join(',')"""
    expect(h,f"!statusOpen&&({visible_tags})==='Scout'")
    run(h,"player.yaw+=Math.PI")
    expect(h,f"({visible_tags})===''")
    run(h,"player.yaw-=Math.PI")
    expect(h,f"({visible_tags})==='Scout'")
    run(g,"player.yaw=angle(player,allies[0])")
    expect(g,f"!statusOpen&&({visible_tags})==='Lead'")
    run(g,"player.yaw=0")
    print("Visible teammates identified with Tab closed, hidden off camera")
    pz=run(g,"player.z")
    g.keyboard.down('w')
    expect(h,f"allies[0].z<{pz}-.31")
    g.keyboard.up('w')
    # Shoot the other human using the deployed weapon logic, actual ballistics
    # and cover. Client and host use independent inventory and recoil state.
    def fire(page):
        run(page,"""(()=>{
           const p=player,b=allies[0];p.yaw=angle(p,b);p.pitch=Math.atan2(b.y+1.15-p.y-1.48,dist(b,p));
           p.ads=1;p.recoil=p.recoilSpeed=p.drift=p.driftSpeed=0;shoot()
        })()""")
    fire(g)
    expect(h,"player.hp===44")
    expect(g,"allies[0].hp===44")
    fire(h)
    expect(g,"player.hp===44")
    expect(h,"allies[0].hp===44")
    assert run(g,"player.mag===29&&hits===0&&kills===0")
    print("Movement and bidirectional rifle damage replicated")
    g.keyboard.down("h")
    expect(h,"allies[0].hp===100&&allies[0].med===1",9000)
    g.keyboard.up("h")
    expect(g,"player.hp===100&&player.med===1")
    h.keyboard.press("p")
    expect(h,"state==='paused'&&$('pausebrief').textContent.includes('take damage')")
    before=run(h,"score")
    expect(g,f"score>{before}+.25&&state==='playing'")
    fire(g)
    expect(h,"state==='paused'&&!player.hp&&lan.watching")
    h.click('#resume')
    expect(h,"state==='playing'&&!player.hp&&lan.watching")
    expect(g,"!allies[0].hp")
    rifle="weapons.getObjectByName('Service carbine')"
    pistol="weapons.getObjectByName('sidearm')"
    expect(h,f"weapons.visible&&{rifle}.visible&&!{pistol}.visible&&!allies[0].model.root.visible&&({visible_tags})===''")
    expect(g,f"({visible_tags})===''")
    assert 'SCOUT' in h.locator('#net-message').text_content()
    run(g,"rightDown=true")
    expect(h,"camera.fov<widenFov(49)&&weapons.getObjectByName('Coated lens').material.uniforms.brightness.value>.9")
    run(g,"rightDown=false")
    g.keyboard.press("2")
    expect(g,"player.weapon===1&&!player.swap")
    expect(h,f"weapons.visible&&!{rifle}.visible&&{pistol}.visible&&camera.fov>67")
    # Exercise the normal shot event, then check that a spectator only plays
    # the visual effect and cannot spend ammo or fire a second shot.
    run(h,"window.seenShots=[];window.notifyShot=rifle.fire;rifle.fire=n=>{seenShots.push(n);notifyShot(n)}")
    run(g,"player.pitch=.6;shoot()")
    expect(h,"seenShots.join(',')==='1'")
    run(h,"rifle.fire=window.notifyShot")
    g.keyboard.press('r')
    expect(h,"allies[0].reload>.2&&allies[0].reload<1")
    expect(g,"player.reload<0&&player.mag===17")
    assert run(h,"player.weapon===0&&player.mag===29&&shots===1&&!player.hp")
    print("Bandage, pause, first-person spectator rifle, sight, sidearm, shot and reload passed")
    def stairs(page,i):
        run(page,"""(()=>{const w=map.floors[level].up;spawnMovement(player);
          Object.assign(player,{x:w.x+1.31*w.side,z:w.dir*11.94,stair:true,y:1.91,vx:0,vz:0});
          rememberPose(player)})()""")
        for p in (h,g):expect(p,f'level==={i}&&player.hp>0')
        clear()
        expect(g,"!remaining")
    stairs(g,1)
    expect(h,f"player.hp===60&&downTime<0&&weapons.visible&&{rifle}.visible&&!{pistol}.visible&&player.mag===29")
    stairs(h,2)
    stairs(g,3)
    print("Guest and lead stair handoffs passed")
    # Use the game's E guide and restraint animation on both seats.
    for i,page in enumerate((g,h)):
        run(page,f"""(()=>{{const a=civilians[{i}];spawnMovement(player);
          Object.assign(player,{{x:a.x+Math.sin(a.yaw)*.73,z:a.z+Math.cos(a.yaw)*.73,vx:0,vz:0}});
          player.yaw=angle(player,a);rememberPose(player)}})()""")
        expect(page,"!!task?.bound")
        page.keyboard.down("e")
        for other in (h,g):expect(other,f"rescued==={i+1}",9000)
        page.keyboard.up("e")
    stairs(h,4)
    print("Both hostages released")
    # Stage the LZ without waiting for a second full mission playthrough.
    for page in (h,g):
        run(page,"spawnMovement(player);player.x=exit.x+3.6;player.z=exit.z+.8;rememberPose(player)")
    run(h,"landing=1;for(const c of civilians)Object.assign(c,{queue:null,x:exit.x+3,z:exit.z+c.i,y:0});true")
    expect(g,"task===exit")
    g.keyboard.down("e")
    expect(h,"evacuation>0")
    g.keyboard.up("e")
    expect(g,"evacuation>0")
    for page in (h,g):
        expect(page,"state==='won'&&!lan.live",32000)
        page.click('#restart')
    print("Shared extraction and debrief passed")
    # Keep all three AI seats, with distinct health and loaded rounds. The
    # two browsers use ordinary keyboard input for the actual transfers.
    h.click('#lan-go')
    for page in (h,g):expect(page,"lan.live&&level===0&&score>.1")
    run(h,"""for(const a of foes){a.active=false;a.hp=0}remaining=0;
        for(const a of allies.slice(1)){a.hp=80+a.i;a.rounds=10+a.i}
        wound(allies[0],150,player)""")
    expect(g,"lan.watching&&!$('takeover').hidden&&$('take-name').textContent==='BOT 03'")
    assert g.locator('#take-clock').is_hidden()
    g.keyboard.press("d")
    expect(g,"$('net-message').textContent.includes('BOT 03')")
    g.keyboard.press("d")
    expect(g,"$('take-name').textContent==='BOT 04'&&$('take-stats').textContent.includes('82 HP')")
    g.keyboard.press("a")
    expect(g,"$('take-name').textContent==='BOT 03'&&Number.isFinite(camera.position.y)")
    g.keyboard.press("Space")
    expect(g,"!lan.watching&&player.hp===81&&player.mag===11&&player.ground&&$('takeover').hidden")
    expect(h,"allies[0].human&&allies[0].hp===81&&allies[0].rounds===11&&!allies[1].active&&!allies[1].hp")
    run(g,"player.pitch=.7;shoot()")
    expect(h,"allies[0].rounds===10")
    run(h,"wound(player,150,allies[0])")
    expect(h,"lan.watching&&$('take-name').textContent==='BOT 04'")
    h.keyboard.press("Space")
    expect(h,"downTime<0&&player.hp===82&&player.mag===12&&!allies[2].active")
    expect(g,"allies[0].hp===82&&allies[0].rounds===12&&!allies[2].active")
    print("Guest and lead can preview and take over separate squad bots")
    run(h,"wound(player,150,allies[0]);wound(allies[0],150,player)")
    for page in (h,g):
        expect(page,"lan.watching&&!$('take-clock').hidden&&$('take-name').textContent==='BOT 05'")
    h.keyboard.press("Space")
    g.keyboard.press("Space")
    for page in (h,g):
        expect(page,"!allies[3].active&&squad.filter(a=>a.hp>0).length===1&&$('takeover').hidden")
    winner,other=(h,g) if run(h,"!!player.hp") else (g,h)
    assert run(winner,"player.hp===83&&player.mag===13")
    expect(other,"lan.watching&&allies[0].hp===83")
    stairs(winner,1)
    expect(other,"player.hp===60&&downTime<0&&$('takeover').hidden")
    expect(winner,"player.hp===83&&player.mag===13")
    print("Last bot granted only once, both humans regrouped on next floor")
    run(h,"finish(false,'End of takeover test')")
    for page in (h,g):
        expect(page,"state==='over'&&!lan.live")
        page.click('#restart')
    h.click('#lan-go')
    expect(h,"lan.live&&level===0&&score>.1")
    expect(g,"lan.live&&level===0&&score>.1")
    clear()
    run(h,"wound(allies[0],100,player)")
    expect(g,f"!player.hp&&lan.watching&&weapons.visible&&{rifle}.visible")
    h.keyboard.press("p")
    expect(h,"state==='paused'")
    before=run(h,"score")
    expect(g,f"score>{before}+.25&&$('net-message').textContent.includes('WATCHING  /  LEAD')")
    h.click('#resume')
    expect(h,"state==='playing'")
    h.keyboard.press("n")
    expect(g,"lens.night.value>.95")
    h.keyboard.press("2")
    expect(h,"player.weapon===1&&!player.swap")
    expect(g,f"{pistol}.visible&&!{rifle}.visible&&{pistol}.position.y>-200")
    print("Guest also sees the lead switch weapons while spectating")
    stairs(h,1)
    expect(g,f"!lan.watching&&weapons.visible&&{rifle}.visible&&player.weapon===0&&lens.night.value<.1")
    g.close()
    expect(h,"!allies[0].human&&allies[0].active&&!!allies[0].post")
    run(h,"show('paused')")
    h.click('#endrun')
    expect(h,"state==='title'&&!lan.live")
    h.click('#deploy')
    expect(h,"state==='playing'&&!lan.live&&allies.every(a=>!a.human)")
    assert not errors, errors[:3]
    print("Redeploy, disconnect replacement and solo fallback passed")

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'game.html'
    source=Path(sys.argv[sys.argv.index('--source')+1]) if '--source' in sys.argv else ROOT/'index.html'
    doc=source.read_text()
    marker='renderer.setAnimationLoop(frame);'
    assert doc.count(marker)==1
    path.write_text(doc.replace(marker,"window.inspectGame=src=>eval(src);_muted=true;"+marker))
    del doc
    # Serve the test-only driver on loopback. Loading the real HTTP response
    # gives the WebSocket handshake the same network origin as the page.
    start="""import {serve} from './lan/server.mjs'
import {readFileSync} from 'node:fs'
serve({html:readFileSync(process.argv[1]),port:Number(process.argv[2])})"""
    proc=subprocess.Popen(['node','--input-type=module','-e',start,str(path),str(port)],cwd=ROOT,stdout=subprocess.PIPE)
    try:
        assert proc.stdout.readline().startswith(b'Trenches on')
        browser=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),
            args=['--mute-audio','--use-angle=gl-egl','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
        try:test(browser)
        finally:browser.close()
    finally:
        proc.terminate();proc.wait(timeout=5)
