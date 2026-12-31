"""A bow round between two browsers: the draw, the arrow and who it kills."""
def check_bows(browser,join,run,expect,errors):
    h=join('Lead')
    g=join('Scout')
    pages=(h,g)
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Scout')")
    h.select_option('#lan-mode','7')
    h.select_option('#lan-bots','0')
    h.select_option('#lan-site','1')
    for p in pages:
        expect(p,"+$('lan-mode').value===7&&+$('lan-bots').value===0&&+$('lan-site').value===1")
    # Bows. The lead sees the string come back, and resolves the arrow that the
    # guest let go. Both see it arrive.
    for p in pages:
        assert p.is_disabled('#room-kit')
        expect(p,"$('roster').innerText.split('COMPOUND').length===3")
    h.click('#lan-go')
    for p in pages:
        expect(p,"state==='playing'&&lan.live&&mode===7&&theatre===1&&score>.18&&player.hp")
    for p in pages:run(p,"window.loosed=[];const fn=arrows.loose;arrows.loose=(...a)=>{loosed.push([a[0]===player,Math.round(a[7])]);return fn(...a)}")
    for p,z,yaw in ((h,14.9,'Math.PI'),(g,18,'0')):
        run(p,f"Object.assign(player,{{x:0,z:{z},y:0,yaw:{yaw},pitch:-.05,vx:0,vz:0,ground:true,safeUntil:0}});rememberPose(player)")
    expect(h,'Math.abs(allies[0].z-18)<.035')
    if not run(g,'locked'):g.mouse.click(200,200)
    # The lead has to accept the guest's knife, and then the bow again.
    g.keyboard.press('3')
    expect(g,'player.knife===1&&!player.swap')
    expect(h,'allies[0].knife===1')
    g.keyboard.press('1')
    expect(g,'bearingBow(player)&&!player.swap')
    expect(h,'!allies[0].knife')
    g.mouse.down()
    expect(g,'player.draw===1&&!player.knife&&!player.weapon')
    # Getting the pointer there turned the head.
    run(g,'Object.assign(player,{yaw:0,pitch:-.05})')
    expect(h,'allies[0].draw>.95&&player.hp===100')
    g.mouse.up()
    expect(h,'!player.hp&&allies[0].shotAt>0&&!allies[0].draw')
    expect(g,'hits===1&&kills===1&&player.cooldown>=0')
    assert run(h,'loosed')==[[False,94]] and run(g,'loosed')==[[True,94]],(run(h,'loosed'),run(g,'loosed'))
    expect(g,'arrows.all.some(a=>a.state===arrows.states.BODY&&a.body===allies[0])')
    run(h,'score+=3.1')
    expect(h,'player.hp===100&&downTime<0')
    run(h,"finish(false,'Trial')")
    for p in pages:
        expect(p,"!lan.live&&['won','over'].includes(state)")
    assert not errors,errors[:3]
    print('Guest drew, held and loosed an arrow that killed the lead')
    # Mixed kit, a spectator changing weapons with the guest, and one
    # round in each direction with both players alive in Crossfire.
    for m in (1,3):
        for p in pages:p.click('#restart')
        expect(h,"state==='lobby'&&!$('lan-go').disabled")
        h.select_option('#lan-mode',str(m))
        h.select_option('#lan-site','1')
        if m==3:h.select_option('#lan-bots','0')
        expect(g,f"+$('lan-mode').value==={m}&&+$('lan-site').value===1")
        g.click('#room-kit')
        g.click('#kit-cards [data-primary="8"]')
        g.click('#kit-use')
        for p in pages:expect(p,"$('roster').innerText.includes('COMPOUND')")
        h.click('#lan-go')
        for p,first,second in [(g,8,0),(h,0,8)]:
            expect(p,f"state==='playing'&&lan.live&&mode==={m}&&score>.5&&player.primary==={first}&&allies[0].primary==={second}")
            run(p,'loosed.length=0')
        if m==1:
            run(h,'for(const a of foes){a.hp=0;a.active=false}remaining=0;wound(player,140,allies[0])')
            expect(h,'lan.watching&&lan.spectate(.016).primary===BOW_SLOT')
        else:
            if not run(h,'locked'):h.mouse.click(200,200)
            run(h,'player.pitch=1')
            h.mouse.click(200,200)
            expect(g,'allies[0].shotAt>0&&!allies[0].draw')
        if not run(g,'locked'):g.mouse.click(200,200)
        # Crossfire also spawns under the low dugout roofs. Use the same
        # clear lane as the opening shot, pointed up over the other seat.
        run(g,'Object.assign(player,{x:0,z:18,y:0,yaw:0,pitch:.45,vx:0,vz:0,ground:true});rememberPose(player)')
        expect(g,'bowRoom(player)&&!player.draw&&!leftDown')
        expect(h,'Math.abs(allies[0].z-18)<.035')
        g.mouse.down()
        try:
            expect(g,'player.draw===1&&player.mag===16')
        except Exception:
            print('Draw',run(g,'[player.draw,player.mag,player.bowBlocked,leftDown,player.triggerGuard,player.cooldown,player.pitch]'))
            raise
        expect(h,'allies[0].draw>.95')
        if m==1:expect(h,'lan.spectate(.016).draw>.95')
        g.mouse.up()
        expect(g,'!player.draw&&player.mag===15')
        expect(h,'!allies[0].draw&&allies[0].rounds===15&&loosed.length===1')
        g.keyboard.press('2')
        expect(g,'player.weapon===1&&!player.swap&&player.cooldown<=0')
        expect(h,'allies[0].weapon===1&&!allies[0].draw')
        if m==1:expect(h,'lan.spectate(.016).weapon===1')
        g.mouse.click(200,200)
        expect(h,'allies[0].rounds===16')
        g.keyboard.press('1')
        expect(g,'!player.weapon&&!player.swap&&player.mag===15')
        expect(h,'!allies[0].weapon&&allies[0].rounds===15&&!allies[0].draw')
        if m==1:expect(h,'lan.spectate(.016).mag===15')
        for p in pages:assert run(p,'loosed.length')==1
        run(h,"finish(false,'Trial')")
        for p in pages:expect(p,"!lan.live&&['won','over'].includes(state)")
        assert not errors,errors[:3]
        print('Mixed rifle and bow with a pistol switch in mode',m)
