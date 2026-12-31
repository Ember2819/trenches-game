"""Run the two new maps back-to-back in one pair of connected games."""
from network_glazing import check_glazing

def check_arenas(browser, join, run, expect, errors):
    host, guest = join('Lead'), join('Pilot')
    pages = (host, guest)
    expect(host, "!$('lan-go').disabled&&$('roster').textContent.includes('Pilot')")
    assert guest.is_disabled('#lan-mode') and guest.is_disabled('#lan-site')
    assert guest.is_disabled('#lan-time') and guest.is_disabled('#lan-area')
    def everyone(check, timeout=9000):
        for p in pages:
            expect(p, check, timeout)
    def begin(mode, site, night=False, area=0):
        host.select_option('#lan-mode', str(mode))
        everyone(f"+$('lan-mode').value==={mode}")
        if mode!=0:
            host.select_option('#lan-site', str(site))
            everyone(f"+$('lan-site').value==={site}")
        if mode==3:
            host.select_option('#lan-bots', '0')
            everyone("+$('lan-bots').value===0")
        if mode==6:
            everyone(f"$('lan-area').options.length==={4 if site==3 else 3}")
            host.select_option('#lan-area', str(area))
            everyone(f"+$('lan-area').value==={area}")
        if ('NIGHT' in host.inner_text('#lan-time')) != night:
            host.click('#lan-time')
        everyone("$('lan-time').innerText.includes('"+('NIGHT' if night else 'DAY')+"')")
        host.click('#lan-go')
        everyone(f"state==='playing'&&lan.live&&mode==={mode}&&theatre==={site}&&score>.32&&afterDark.value==={int(night)}",17000)
        if site in (3,4):
            everyone("arenas.active.root.visible&&arenas.active.floor===map.floors[0]&&!sky.visible&&!!map.floors[0].cover")
            everyone("Number.isFinite(player.x+player.z)&&plan.pass(player.x,player.z,.23)")
        if area:
            everyone(f'section===pickSection({site},{area},deploymentSeed)&&section.boards.visible')
            assert run(host, 'section.name')==run(guest, 'section.name')
            everyone('battle.bout.round===0&&squad.filter(a=>a.hp).length===2')
        for axis in ('x','z'):
            assert abs(run(host,'allies[0].'+axis)-run(guest,'player.'+axis))<.15
        print('Agreed on',run(host,"[locations[theatre].name,modes[mode].label,section?.name||null,afterDark.value?'night':'day']"),flush=True)
    def lobby():
        run(host,"finish(false,'Trial')")
        for page in pages:
            expect(page,"!lan.live&&['won','over'].includes(state)")
            page.click('#restart')
        everyone("state==='lobby'")
        expect(host,"!$('lan-go').disabled")
    for site in (3,4):
        begin(1,site,site==4)
        everyone("dist(battle.goal,point(map.floors[0].sites[0]))<.06&&!!remaining")
        run(host,"for(const a of foes){a.hp=0;a.active=false}remaining=0;true")
        run(guest,"Object.assign(player,battle.goal);rememberPose(player);true")
        everyone('battle.phase>.05')
        everyone("battle.stage===1&&remaining>0&&dist(battle.goal,point(map.floors[0].sites[1]))<.06")
        print('Guest secured first post and both sides advanced',flush=True)
        lobby()
        begin(6,site,site==3,2)
        run(host,"score=battle.bout.opens+.1;true")
        everyone('!battle.held')
        run(host,"wound(allies[0],200,player);true")
        everyone('battle.bout.verdict===0')
        lobby()
        begin(3,site,site==3)
        everyone('!section&&squad.filter(a=>a.hp).length===2')
        check_glazing(host, run, everyone, 12 if site==3 else 8)
        # Stand beneath the car roof or the catwalk. A climb command must
        # stop the camera in the same place on the guest and the host.
        x,z=(0,4.5) if site==3 else (0,7.26)
        if not run(guest,'locked'):
            guest.mouse.click(400,225)
        run(guest,f'Object.assign(player,{{x:{x},y:0,z:{z},yaw:0,pitch:0}});rememberPose(player);mountCamera(player);true')
        # One platform spawn is already at the test Z. Wait for the full
        # pose to reach the host so that the launch is never requested
        # from across the track while the guest is still interpolating.
        ready=f'p=>p.ground&&!p.swap&&p.reload<0&&fpv.ready(p)&&Math.hypot(p.x-{x},p.z-{z},wrap(p.yaw))<.035'
        expect(guest,f'({ready})(player)')
        expect(host,f'({ready})(allies[0])')
        guest.keyboard.press('4')
        expect(host,'!!allies[0].drone')
        expect(guest,'fpv.active&&!!player.drone',14500)
        expect(host,'fpv.flying(allies[0].drone)',14500)
        guest.keyboard.down('Space')
        expect(host,'allies[0].drone.y>1.86')
        host.wait_for_timeout(1050)
        guest.keyboard.up('Space')
        flight='p=>[p.drone.y,p.drone.y+plan.shot(p.drone.x,p.drone.y,p.drone.z,0,1,0,5)]'
        check=[run(p,'('+flight+')('+key+')') for p,key in zip(pages,['allies[0]','player'])]
        for y,roof in check:
            assert .08<roof-y<.37 and y<4.1, check
        assert abs(check[0][0]-check[1][0])<.15, check
        print('Drone stopped at the same overhead structure on both clients',check,flush=True)
        lobby()
    begin(0,0)
    everyone("!arenas.active&&sky.visible&&theatre===DISTRICT&&map.floors[0]===outdoors.street")
    assert not errors,errors[:3]
    print('Returned to Rescue with both clients still connected')
