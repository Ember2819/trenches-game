"""Boarding over the real relay. Exercise moving seats, guest commands and victory."""
from network_spectator import check_feed


def check_coast(browser,join,run,expect,errors):
    h=join('Lead',True)
    g=join('Scout')
    pages=(h,g)
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Scout')")
    h.select_option('#lan-mode','8')
    for p in pages:
        expect(p,"+$('lan-site').value===2&&$('lan-site').disabled")
    h.click('#lan-go')
    for i,p in enumerate(pages):
        expect(p,f"lan.live&&state==='playing'&&mode===BOARDING&&atSea()&&afterDark.value&&score>.2&&player.station==={i}",15000)
        expect(p,"coast.flying()&&Math.abs(player.z-allies[0].z)>.7&&Math.abs(player.z-allies[0].z)<.85")
        assert run(p,"Math.abs(foes[6].z-coast.run(coast.skiffs[0],coast.track).z)<.3")
    run(g,"player.pitch=-1;shoot()")
    expect(h,"allies[0].shotAt>0")
    print('Door positions, moving skiff and guest rifle passed')
    run(h,'wound(allies[0],200,foes[0])')
    expect(g,"!player.hp&&lan.watching&&!$('takeover').hidden",11000)
    check_feed(g,run,'helicopter')
    g.keyboard.press('Space')
    for p,seat in [(h,'allies[0]'),(g,'player')]:
        expect(p,f"coast.flying()&&{seat}.hp>0&&{seat}.station===2&&!allies[1].active")
    print('Guest assumed a live bot in flight')
    # Skip the middle of each pass, without skipping the stage changes.
    run(h,"score=Math.max(score,10.2)")
    for p in pages:expect(p,"coast.stage===1&&foes[0].z===165")
    run(h,"score=18.96;true")
    for p in pages:expect(p,"coast.stage===2&&remaining===10&&civilians.every(a=>a.active&&a.bound)")
    run(h,"for(const a of foes)a.cooldown=60;score=23.45")
    for p in pages:expect(p,"coast.flying()&&player.y>0&&player.y<8")
    for p in pages:
        expect(p,"!coast.flying()&&player.y===0&&player.z>22&&player.z<23",11000)
        assert run(p,"Math.abs(player.x-allies[0].x)>.72&&Math.abs(player.x-allies[0].x)<.86")
    assert abs(run(h,'allies[0].x')-run(g,'player.x'))<.06
    print('Second wave, ship and rope landing passed')
    run(h,"for(const a of foes)wound(a,200,player);true")
    for p in pages:expect(p,"remaining===2&&foes.slice(-2).every(a=>a.active&&a.y<0)")
    run(h,"for(const a of foes)wound(a,200,player);true")
    for p in pages:expect(p,"!remaining&&state==='playing'&&foes.every(a=>!a.hp)")
    for i,p in enumerate((g,h)):
        run(p,f"""(()=>{{const a=civilians[{i}];spawnMovement(player);
          Object.assign(player,{{x:a.x+Math.sin(a.yaw)*.73,z:a.z+Math.cos(a.yaw)*.73,vx:0,vz:0}});
          player.yaw=angle(player,a);rememberPose(player)}})()""")
        expect(p,"!!task?.bound")
        p.keyboard.down('e')
        for other in pages:expect(other,f"rescued==={i+1}&&!civilians[{i}].bound",12000)
        p.keyboard.up('e')
    run(h,"for(const a of civilians)if(a.bound)freeHostage(a);true")
    for p in pages:expect(p,"coast.secure&&state==='playing'&&rescued===6")
    run(h,"for(let i=0;i<3900;i++)update(STEP);true")
    for p in pages:
        expect(p,"coast.air.docked===0&&civilians.every(a=>a.onboard)")
        run(p,"spawnMovement(player);Object.assign(player,{x:-2.3,z:23.45,vx:0,vz:0});rememberPose(player);true")
    expect(h,"dist(allies[0],coast.air.location)<4")
    for p in pages:
        p.keyboard.press('e')
        expect(p,"player.onboard&&coast.flying()&&!fpv.request()")
    g.keyboard.press('x')
    for p in pages:expect(p,"coast.air.pilot===2")
    h.keyboard.press('x')
    assert run(h,"coast.air.pilot===2")
    g.keyboard.down('Space')
    for p in pages:expect(p,"coast.air.docked<0&&player.y>4",12000)
    g.keyboard.up('Space')
    before=run(g,"allies[0].shotAt")
    run(h,"player.pitch=-.52;shoot();true")
    expect(g,f"allies[0].shotAt>{before}")
    g.keyboard.press('x')
    for p in pages:expect(p,"coast.air.pilot===-1")
    run(h,"for(let i=0;i<5200;i++)update(STEP);true")
    for p in pages:expect(p,"coast.air.docked===1&&player.y<0",11000)
    h.keyboard.down('j')
    for p in pages:expect(p,"!lan.live&&state==='won'&&!remaining&&rescued===6",13000)
    assert not errors,errors[:2]
    print('Guest release, six crew, boarding, pilot lock, passenger rifle, automatic landing and chosen win passed')

    # Repeat with a downed lead. Regroup at the secured objective, then
    # disconnect the human pilot and finish from the pause screen.
    h.keyboard.up('j')
    for p in pages:p.click('#restart')
    expect(h,"state==='lobby'&&!$('lan-go').disabled")
    h.click('#lan-go')
    for p in pages:expect(p,"lan.live&&coast.inbound()&&state==='playing'&&score>.2",13000)
    run(h,"""score=25.09;update(STEP);update(STEP);
      for(let j=0;j<2;j++){for(const a of foes)if(a.hp)wound(a,200,player);update(STEP)}
      wound(player,200,foes[0]);
      for(const a of civilians)if(a.bound)freeHostage(a);
      for(let j=0;j<4100;j++)update(STEP);true""")
    for p in pages:
        expect(p,"coast.secure&&player.hp&&coast.air.docked===0")
        run(p,"spawnMovement(player);Object.assign(player,{x:-2.3,z:23.45,vx:0,vz:0});rememberPose(player);true")
    expect(h,"dist(allies[0],coast.air.location)<4")
    for p in pages:
        p.keyboard.press('e')
        expect(p,"player.onboard")
    g.keyboard.press('x')
    expect(g,"coast.air.driving(player)")
    g.keyboard.down('Space')
    expect(h,"coast.air.docked<0&&coast.air.pilot===1&&player.y>5",12000)
    g.close()
    expect(h,"coast.air.pilot<0&&!allies[0].human")
    run(h,"for(let i=0;i<5200;i++)update(STEP);true")
    expect(h,"coast.air.docked===1&&player.onboard&&state==='playing'")
    h.keyboard.press('p')
    expect(h,"state==='paused'&&!$('endmission').hidden&&$('endrun').hidden")
    h.click('#endmission')
    expect(h,"state==='won'&&!lan.live")
    assert not errors,errors[:2]
    print('Regroup, pilot disconnect, relief pilot and pause-menu win passed')
