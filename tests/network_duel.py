"""1v1 between two browsers, then three, over the real LAN protocol."""
import sys
from pathlib import Path

def check_duel(browser,join,run,expect,errors):
    out=Path(sys.argv[sys.argv.index('--out')+1]) if '--out' in sys.argv else None
    def snap(page,name):
        if out:
            out.mkdir(parents=True,exist_ok=True)
            page.set_viewport_size({'width':1280,'height':720});page.wait_for_timeout(260)
            page.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=90)
            page.set_viewport_size({'width':800,'height':450})
    h=join('Lead');g=join('Scout')
    h.select_option('#lan-mode','6')
    expect(g,"+$('lan-mode').value===6&&!$('area-row').hidden&&$('fill-row').hidden&&$('lan-area').disabled")
    h.select_option('#lan-site','0');expect(h,"$('lan-area').options.length===6")
    h.select_option('#lan-area','3');expect(g,"+$('lan-area').value===3")
    assert run(h,"$('roster').children.length===3&&$('roster').textContent.includes('OPEN')")
    assert h.is_disabled('#room-kit')
    snap(h,'lobby')
    def everyone(pages,code,timeout=6000):
        for p in pages:expect(p,code,timeout)
    def begun(pages,n):
        everyone(pages,f"state==='playing'&&lan.live&&mode===DUEL&&battle.bout.round==={n}&&battle.held&&player.hp===100&&downTime<0&&score>.18",18000 if n==0 else 6000)
        guns=[run(p,"battle.held&&activeSpec(player).name+' '+squad.filter(a=>a.hp).map(a=>activeSpec(a).name)") for p in pages]
        assert len(set(guns[0].replace(',',' ').split()))==1 and len(set(guns))==1,guns
        return guns[0].split()[0]
    go="score=battle.bout.opens+.05"
    h.click('#lan-go')
    pages=(h,g)
    used=[begun(pages,0)]
    everyone(pages,"section.name==='Medical Wing'&&level===1&&section.boards.visible&&battle.bout.need===7&&squad.filter(a=>a.hp).length===2")
    assert run(h,"dist(player,allies[0])>10") and abs(run(h,'allies[0].z')-run(g,'player.z'))<.1
    first=[run(p,'[player.x,player.z]') for p in pages]
    snap(g,'countdown')
    # Both pages agree on when it opens, who won it and what comes next.
    # The Desert Eagle is next, so that the guest has to fire a sidearm.
    for p in pages:run(p,"(()=>{const o=battle.bout.order,i=o.indexOf(primaries.length+1);if(i!==1)[o[1],o[i]]=[o[i],o[1]]})()")
    run(h,go);expect(g,'!battle.held')
    run(h,"wardDoors.receive(wardDoors.leaves[1],wardDoors.leaves[1].a+.5,0);wound(allies[0],200,player)")
    expect(h,"$('bout-main').textContent==='Round won'&&battle.ranking()[0].id===0")
    expect(g,"$('bout-main').textContent==='Round lost'&&battle.bout.verdict===0&&downTime>.3&&!lan.watching")
    snap(g,'lost')
    used.append(begun(pages,1));assert used[1]=='EAGLE',used
    for p,was in zip(pages,reversed(first)):
        at=run(p,'[player.x,player.z]');assert abs(at[0]-was[0])+abs(at[1]-was[1])<.3,(at,was)
    everyone(pages,"battle.ranking()[0].wins===1&&wardDoors.leaves.every(d=>Math.abs(d.a-d.start)<.02)")
    run(h,go);expect(g,'!battle.held')
    # A real shot from the guest, settled by the lead.
    where=run(h,"(()=>{const a=player,b=allies[0];b.x=a.x+(a.x<0?2.4:-2.4);b.z=a.z;return [a.x,a.z,b.x,b.z]})()")
    run(g,f"Object.assign(player,{{x:{where[2]},z:{where[3]},yaw:angle({{x:{where[2]},z:{where[3]}}},{{x:{where[0]},z:{where[1]}}}),pitch:-.1,vx:0,vz:0,ads:1}});rememberPose(player)")
    expect(h,f"Math.abs(allies[0].x-({where[2]}))<.05")
    run(h,"player.hp=20;player.safeUntil=0")
    run(g,"player.swap=null;shoot()")
    expect(h,"!player.hp&&battle.bout.verdict===1")
    everyone(pages,"battle.ranking().every(s=>s.wins===1)")
    # Dealt first, the Desert Eagle has just been brought round again above.
    used.append(begun(pages,2));assert len(set(used))==3 or used[0]=='EAGLE'!=used[2],used
    print('Same section, same gun, a new one each round, corners swapped and a guest shot counted',used)
    run(h,"battle.ranking().find(s=>s.id===0).wins=6;"+go)
    run(h,"wound(allies[0],200,player)")
    expect(h,"state==='won'&&!$('again').hidden&&!$('again').disabled")
    expect(g,"state==='over'&&$('again').hidden&&battle.winner===0&&$('rank-rows').textContent.includes(' 7 ')")
    snap(h,'won')
    h.click('#again')
    begun(pages,0)
    run(h,"finish(false,'Trial')")
    for p in pages:
        expect(p,"!lan.live&&['won','over'].includes(state)");p.click('#restart')
    expect(h,"state==='lobby'")
    print('Seven rounds won it, and the lead ran it back from the final board')
    k=join('Fox');pages=(h,g,k)
    everyone(pages,"$('roster').children.length===3&&!$('roster').textContent.includes('OPEN')")
    h.select_option('#lan-site','1');h.select_option('#lan-area','1')
    expect(k,"+$('lan-area').value===1&&+$('lan-site').value===1")
    h.click('#lan-go')
    begun(pages,0)
    everyone(pages,"section.name==='Bunker'&&battle.bout.need===5&&squad.filter(a=>a.hp).length===3")
    assert run(h,"(()=>{const a=squad.filter(a=>a.hp);return a.every(p=>a.every(q=>p===q||dist(p,q)>6&&!plan.sees(p,q,1.6,1.3)))})()")
    run(h,go);expect(k,'!battle.held')
    run(h,"wound(allies[1],200,allies[0])")
    expect(k,"lan.watching&&weapons.visible&&$('net-message').textContent.includes('WATCHING')")
    from network_spectator import check_feed
    check_feed(k,run,'duel')
    snap(k,'watching')
    seen=run(k,"$('net-message').textContent")
    k.keyboard.press('d')
    expect(k,"!$('net-message').textContent.startsWith("+repr(seen[:17])+")")
    check_feed(k,run,'duel-next')
    assert run(h,"battle.bout.verdict===-1&&player.hp&&allies[0].hp")
    # Two of the three trade inside a third of a second.
    run(h,"wound(player,200,allies[0]);wound(allies[0],200,player)")
    everyone(pages,"battle.bout.verdict===9&&$('bout-main').textContent==='No point'")
    begun(pages,1)
    assert run(k,"!lan.watching&&battle.ranking().every(s=>!s.wins)")
    print('Three players, the first one down watched the rest, and a trade scored nothing')
    run(h,go);expect(k,'!battle.held')
    k.close()
    expect(h,"battle.ranking().length===2&&!battle.winner!==true&&state==='playing'")
    run(h,"wound(allies[0],200,player)")
    begun((h,g),2);everyone((h,g),"battle.ranking()[0].wins===1")
    g.close()
    expect(h,"state==='won'&&!lan.live")
    print('One left and it went on. Two left and it was over')
    assert not errors,errors[:3]
