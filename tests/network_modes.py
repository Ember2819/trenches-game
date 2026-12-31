"""Online rules exercised by two browser contexts over the real LAN protocol."""
def check_modes(browser,join,run,expect,errors):
    h=join('Lead')
    g=join('Scout')
    pages=(h,g)
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Scout')")
    for k in ('mode','site','bots'):
        assert g.is_disabled('#lan-'+k)
    def settings(m,site,fill=True):
        h.select_option('#lan-mode',str(m))
        expect(g,f"+$('lan-mode').value==={m}")
        if m>=3:
            h.select_option('#lan-bots',str(int(fill)))
            expect(g,f"+$('lan-bots').value==={int(fill)}")
        h.select_option('#lan-site',str(site))
        expect(g,f"+$('lan-site').value==={site}")
    def start(m,site):
        h.click('#lan-go')
        for p in pages:
            expect(p,f"state==='playing'&&lan.live&&mode==={m}&&theatre==={site}&&score>.18&&player.hp")
        assert abs(run(h,'allies[0].z')-run(g,'player.z'))<.1
    def leave():
        for p in pages:
            expect(p,"!lan.live&&['won','over'].includes(state)")
            p.click('#restart')
        expect(h,"state==='lobby'&&!$('lan-go').disabled")
    settings(1,1)
    for p,pick,name in [(h,1,'VIPER'),(g,2,'KESTREL')]:
        p.click('#room-kit')
        p.click(f'#kit-cards [data-primary="{pick}"]')
        if p is g:
            p.click('[data-slot="1"]')
            p.click('[data-secondary="1"]')
        p.click('#kit-use')
        for page in pages:
            expect(page,f"$('roster').innerText.includes('{name}')")
    start(1,1)
    for page,me,them in [(h,1,2),(g,2,1)]:
        expect(page,f"player.primary==={me}&&player.secondary==={int(me==2)}&&allies[0].primary==={them}&&allies[0].secondary==={int(them==2)}&&remaining===3")
    # Both clients play the same flush. A near miss on the guest routes the
    # side to that seat and leaves the lead's camera alone.
    run(g,"window.passTrace=[];const fn=passingShot;passingShot=(...args)=>{passTrace.push(args);fn(...args)}")
    run(h,"player.shotAt=score;const p=allies[0];launch(player,p.x-.43,1.5,p.z-.86,0,0,1,180,15).life=1.15")
    for page in pages:
        expect(page,"scene.getObjectByName('Rooks 0').geometry.attributes.position.version>0")
    expect(g,"passTrace.some(([side,v])=>side<-.9&&v>.55)&&player.hp===100")
    assert run(h,'player.shock===0&&allies[0].passAfter>0')
    print('Shared disturbance and directional guest flyby passed')
    # A guest who runs is heard as a runner on the lead's machine.
    run(h,"window.steps=[];const f=fieldTactics.hear;fieldTactics.hear=(a,r,...x)=>{if(a===allies[0])steps.push(r);return f(a,r,...x)}")
    if not run(g,'locked'):g.mouse.click(200,200)
    run(g,"player.x=0;player.z=17.4;player.yaw=0")
    g.keyboard.down('Shift');g.keyboard.down('w')
    expect(g,"player.sprint>.9&&player.wind<.95")
    expect(h,"allies[0].sprint>.4&&Math.max(...steps)>6")
    g.keyboard.up('Shift');g.keyboard.up('w')
    expect(g,"player.sprint<.1")
    print('A guest ran, and the lead heard it')
    run(h,"for(const a of foes){a.hp=0;a.active=false}remaining=0;player.mag=6;player.reserve=5;player.mags=[5];wound(player,140,allies[0])")
    expect(h,"lan.watching&&weapons.visible&&lan.spectate(.016).primary===2")
    if not run(g,'locked'):g.mouse.click(200,200)
    g.keyboard.press('2')
    expect(g,"player.weapon===1&&!player.swap&&player.mag===7&&player.secondary===1&&player.cooldown<=0")
    expect(h,"lan.spectate(.016).weapon===1&&lan.spectate(.016).secondary===1&&lan.spectate(.016).mag===7")
    run(g,"player.pitch=.91")
    g.mouse.click(200,200)
    expect(g,"player.mag===6")
    expect(h,"lan.spectate(.016).mag===6&&allies[0].shotAt>0")
    g.keyboard.press('r')
    expect(h,"lan.spectate(.016).reload>.15")
    expect(h,"lan.spectate(.016).mag===7&&lan.spectate(.016).reload<0")
    g.keyboard.press('1')
    expect(g,"player.weapon===0&&!player.swap")
    # The first wave can leave three actors without any previous location
    # on a fresh guest. Force the next one to come in cold, for every seed.
    expect(g,"foes.every(a=>!a.active)")
    run(g,"for(const a of foes){a.x=a.z=a.yaw=undefined} Object.assign(player,battle.goal);rememberPose(player)")
    expect(h,"battle.phase>.09",6000)
    expect(g,"battle.phase>.09&&player.primary===2")
    expect(g,"battle.stage===1&&allies[0].hp===80",9500)
    expect(h,"downTime===-1&&weapons.visible&&player.hp===80&&player.primary===1")
    expect(g,"foes.filter(a=>a.active).length>=3")
    run(h,"Object.assign(player,{x:-2,z:4.7,yaw:1.4});rememberPose(player)")
    for p in pages:expect(p,"outdoors.counterfire.site>=0")
    assert run(h,"outdoors.counterfire.site")==run(g,"outdoors.counterfire.site")
    assert abs(run(h,"outdoors.counterfire.time")-run(g,"outdoors.counterfire.time")) < .005
    print('Both cameras received the same crest impact')
    for p in pages:
        assert run(p,"actors.every(a=>!a.active||Number.isFinite(a.x+a.z+a.yaw+a.previousX+a.previousZ+a.pitch))")
    print('Guest captured post, watched Kestrel, lead revived with Viper and fresh defenders placed')
    run(h,"finish(false,'Trial')")
    leave()
    settings(2,0)
    start(2,0)
    run(h,"score=battle.rest+.1")
    for page in pages:expect(page,"battle.stage===1&&remaining===4")
    run(h,"for(const a of foes)if(a.hp)wound(a,200,player)")
    for page in pages:expect(page,"battle.rest>score&&remaining===0&&battle.stage===1")
    run(h,"finish(false,'Trial')")
    leave()
    print('Holdout start, wave clear and shared regroup passed')
    settings(3,1,False)
    import sys
    if '--stress' in sys.argv:
        for j in range(34):
            start(3,1)
            print('Round',j,*run(h,"[deploymentSeed,player.x,player.z,allies[0].x,allies[0].z]"))
            for k in range(3):
                target,other=(g,h) if k%2==0 else (h,g)
                run(h,"wound(allies[0],200,player)" if k%2==0 else "wound(player,200,allies[0])")
                expect(target,'downTime>0&&player.hp===0')
                run(h,"score+=3.05")
                expect(target,"player.hp===100&&downTime<0")
                run(h,"score+=1.3")
            run(h,"score=missionTime()+2")
            leave()
            if errors:raise AssertionError(errors[:2])
        return
    start(3,1)
    for p in pages:
        expect(p,"battle.ranking().length===2&&squad.filter(a=>a.hp).length===2&&isVersus()")
        assert not p.locator('#friend-tags span:visible').count()
    run(h,"wound(allies[0],200,player)")
    expect(g,"downTime>.82&&!lan.watching&&!$('respawn').hidden")
    expect(g,"downTime<0&&player.hp===100&&player.primary===2&&player.lifeId===1")
    expect(h,"allies[0].lifeId===1&&allies[0].safeUntil>score&&battle.ranking()[0].kills===1")
    run(g,'player.pitch=.4;shoot()')
    expect(h,'allies[0].rounds===19&&!allies[0].safeUntil')
    run(h,"score=missionTime()+1")
    expect(h,"state==='won'")
    expect(g,"state==='over'&&battle.winner===0")
    leave()
    print('Humans-only Crossfire, kill, respawn protection, post-revive shot and ranking passed')
    for page,pick,label in ((h,3,'JACKAL'),(g,4,'BREAKER')):
        page.click('#room-kit')
        page.click(f'[data-primary="{pick}"]')
        page.click('#kit-use')
        for p in pages:expect(p,f"$('roster').innerText.includes('{label}')")
    start(3,1)
    # Resolve a real client trigger pull at the lead. Sending one
    # projectile per pellet would trip the normal fire-rate check.
    for p,z,yaw in ((h,15.45,'Math.PI'),(g,18,'0')):
        run(p,f"Object.assign(player,{{x:0,z:{z},y:0,yaw:{yaw},pitch:-.11,vx:0,vz:0,ground:true,safeUntil:0}});rememberPose(player)")
    expect(h,'player.primary===3&&allies[0].primary===4&&Math.abs(allies[0].z-18)<.035')
    expect(g,'player.primary===4&&allies[0].primary===3&&Math.abs(allies[0].z-15.45)<.035')
    run(g,'player.ads=1;player.pitch=-.105;shoot()')
    expect(g,"player.mag===7&&hits===1&&kills===1&&!$('strike-result').hidden")
    expect(h,'!player.hp&&allies[0].rounds===7')
    run(h,'score=missionTime()+1')
    leave()
    print('Guest shell, host damage, one accuracy credit and guest confirmation passed')
    # A knife at arm's length. The lead decides what it does, and both see it.
    start(3,1)
    for p,z,yaw in ((h,16.6,'Math.PI'),(g,18,'0')):
        run(p,f"Object.assign(player,{{x:0,z:{z},y:0,yaw:{yaw},pitch:0,vx:0,vz:0,ground:true,safeUntil:0}});rememberPose(player)")
    if not run(g,'locked'):g.mouse.click(200,200)
    g.keyboard.press('3')
    expect(g,'player.knife===1&&!player.swap')
    expect(h,"allies[0].knife===1&&!!allies[0].model.root.getObjectByName('Butterfly knife')")
    g.mouse.click(200,200)
    expect(h,'player.hp===45&&allies[0].cutAt>0&&allies[0].gore===1')
    expect(g,'allies[0].hp===45&&player.gore>.5&&player.mag===activeSpec({...player,knife:0}).capacity')
    g.keyboard.press('1')
    expect(h,'!allies[0].knife')
    run(h,"finish(false,'Trial')")
    leave()
    print('Guest drew the knife, cut the lead and put it away')
    settings(4,1,False)
    assert h.is_disabled('#room-kit') and g.is_disabled('#room-kit')
    start(4,1)
    for p in pages:expect(p,'player.primary===0&&player.weapon===0')
    guns,last=run(h,'[primaries.length,ladder.length*2]')
    for kill in range(1,last+1):
        run(h,'wound(player,155,allies[0]);')
        if kill==last:break
        expect(g,f'kills==={kill}')
        expected=kill//2
        for p,who in ((g,'player'),(h,'allies[0]')):
            expect(p,f'{who}.primary==={expected if expected<guns else 0}&&{who}.weapon==={int(expected>=guns)}&&{who}.secondary==={max(0,expected-guns)}')
        run(h,'score+=3.2')
        expect(h,"player.hp===100")
        expect(g,f'allies[0].hp===100&&allies[0].lifeId==={kill}')
        run(h,'score+=1.3')
    expect(g,f"state==='won'&&battle.winner===1&&kills==={last}")
    expect(h,"state==='over'&&battle.winner===1&&kills===0")
    leave()
    print('Gun Run guest progressed through every weapon, both final boards and lobby passed')
    settings(3,0,False)
    start(3,0)
    g.close()
    expect(h,"state==='won'&&!lan.live")
    print('Duel forfeit passed')
    assert not errors,errors[:3]
