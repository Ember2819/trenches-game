"""Two real clients. A guest dismounts first, calls the pilot and holds alone."""
from network_glazing import check_glazing

def check_convoy(join, run, expect, errors):
    host, guest = join('Lead'), join('Four',site=5)
    pages = host, guest

    def both(condition, timeout=10000):
        for p in pages:
            expect(p, condition, timeout)

    expect(host, "!$('lan-go').disabled&&$('roster').textContent.includes('Four')")
    host.select_option('#lan-mode', '9')
    both("+$('lan-site').value===PASS&&$('lan-site').disabled&&$('lan-time').disabled&&$('lan-time').textContent==='NIGHT'")
    host.select_option('#lan-mode', '1')
    both("+$('lan-mode').value===BREAKTHROUGH&&$('lan-time').textContent.includes('DAY')")
    host.select_option('#lan-mode', '9')
    both("+$('lan-mode').value===AMBUSH")
    host.click('#lan-go')
    both("state==='playing'&&lan.live&&afterDark.value===1&&onPass()&&score>.32&&battle.convoy.riding()", 17000)
    # Distinct seats, same truck, no input before the dismount.
    both("player.y===convoyRun.bed&&allies[2].seated===1&&allies[2].board===1")
    assert abs(run(host, 'allies[0].x')-run(guest, 'player.x')) < .1
    assert run(host, 'player.z')-run(guest, 'player.z') > 2
    if not run(guest, 'locked'):
        guest.mouse.click(400, 225)
    guest.keyboard.down('w')
    both('score>3.76&&battle.stage===0&&player.shock>0&&player.z>convoyRun.rear')
    run(host, 'for(const a of squad)a.safeUntil=350;true')
    both('battle.stage===2&&remaining>0')
    expect(guest,'player.z<15.79')
    guest.keyboard.up('w')
    expect(host, 'allies[0].z<convoyRun.rear&&player.z>convoyRun.rear&&allies[0].board===0')
    expect(guest, 'player.y<.12')
    print('Two seats, synchronized impact and guest dismount passed', flush=True)
    check_glazing(host, run, both, 2)

    def place(page, x, z):
        run(page, 'Object.assign(player,{x:'+str(x)+',z:'+str(z)+',y:0,ground:true,vx:0,vy:0,vz:0});rememberPose(player);mountCamera(player);true')

    place(guest, 4.86, -9)
    both('battle.stage===3&&battle.phase>.006&&!battle.convoy.waiting')
    place(guest, .13, 13.4)
    both("battle.convoy.waiting")
    both("$('zone-state').textContent.includes('HOLDING')")
    last = run(host, 'battle.phase')
    host.wait_for_timeout(410)
    assert all(abs(last-run(p, 'battle.phase')) < .00002 for p in pages)
    place(guest, 4.86, -9)
    both('!battle.convoy.waiting')
    # The lead stays behind. A remote operator can hold alone, and the
    # lead should get a cut to the apron instead of seeing through walls.
    # Skip quiet intervals on the lead only. Both clients must see the
    # waves, hear the same pilot and fly out with identical outcomes.
    for i, dt in enumerate([5, 13, 14, 11], 1):
        run(host, f'battle.step({dt});true')
        both(f'battle.convoy.wave==={i}')
    both('battle.stage===4&&landing>0&&bird.root.visible')
    print('Guest signal, empty perimeter, resumption, all waves and approach passed', flush=True)
    run(host, 'battle.step(15);true')
    both('evacuation>0&&landing===1&&battle.phase===1')
    assert abs(run(host, 'flight.boarding')-run(guest, 'flight.boarding')) < .001
    both('evacuation>.8&&dist(camera.position,exit)<6')
    expect(guest,'dist(allies[0],exit)<6&&allies[0].y<.1')
    both("state==='won'&&!lan.live", 35000)
    both("$('over-best').textContent.includes('Raven 2')")
    for p in pages:
        p.click('#restart')
    both("state==='lobby'")
    host.select_option('#lan-mode', '0')
    both("+$('lan-site').value===DISTRICT&&$('lan-time').textContent.includes('DAY')")
    host.click('#lan-go')
    both("state==='playing'&&lan.live&&!onPass()&&!arenas.active&&!evacuation&&afterDark.value===0")
    run(guest,'lan.disconnect();true')
    expect(guest,"state==='title'&&selection.mode===AMBUSH&&afterDark.value===1&&$('night').ariaPressed==='true'")
    guest.click('[data-mode="0"]')
    expect(guest,"afterDark.value===0&&$('day').ariaPressed==='true'")
    assert not errors, errors[:2]
    print('Shared evacuation, debrief and daylight redeployment passed', flush=True)
