"""What happens under Ashline has to happen on both screens."""
def check_under(browser,join,run,expect,errors):
    h=join('Lead')
    g=join('Scout')
    pages=(h,g)
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Scout')")
    h.select_option('#lan-mode','5')
    expect(g,"+$('lan-mode').value===5")
    h.click('#lan-go')
    for p in pages:
        expect(p,"state==='playing'&&lan.live&&mode===ALONE&&isAshline()&&score>.2&&player.hp")
    # Nobody else interferes, and neither player's own nerves do.
    clear="for(const a of foes){a.active=a.model.root.visible=false;a.hp=0;a.death=1;a.stalk=null}remaining=12;true"
    for p in pages: run(p,"frights.hush(9999);true")
    run(h,clear)
    # One of the dead, seen from both ends, and then on his feet.
    assert run(h,"""(()=>{for(let i=0;i<20;i++){"""+clear.replace(';true',';')+"""
        if(stalkers.stage(foes[0],'feign',{x:0,z:12.6},0))return true}return false})()""")
    expect(g,"foes[0].active&&foes[0].hp>0&&foes[0].death===1&&foes[0].model.settled")
    run(g,"window.risen=0;const met=frights.met;frights.met=(a,k)=>{(window.cues??=[]).push(k);met(a,k)};true")
    run(h,"foes[0].hit=1;true")
    expect(g,"foes[0].death===0&&foes[0].hp>0&&(window.cues||[]).includes('rise')")
    run(h,clear)
    print('A body got up on both screens')
    # Over the edge behind one of them.
    run(h,"foes[0].active=false;stalkers.above()")
    expect(g,"foes.some(a=>a.active&&a.hp>0&&a.y>.4)")
    expect(g,"['edge','land'].every(k=>window.cues.includes(k))")
    run(h,clear)
    print('Somebody came over the edge on both screens')
    # The sniper, a lantern and a lamp.
    run(g,"window.heard=[];const fn=overlook.receive;overlook.receive=(...a)=>{heard.push([a[0]===player,a[1],a[2]]);fn(...a)};true")
    run(h,"lan.sniped(allies[0],2,true);lan.oil(3,0);frights.gutter(3,0);true")
    expect(g,"window.heard.some(([me,k,hit])=>me&&k===2&&hit)&&map.floors[0].lamps[3].want===0&&map.floors[0].lamps[3].level<.3")
    run(h,"lan.oil(3,1);frights.gutter(3,1);true")
    expect(g,"map.floors[0].lamps[3].want===1&&map.floors[0].lamps[3].level>.6")
    print('Rifle and lantern shared')
    # The guest climbs out. The lead sees it, and the rifle finds the guest.
    run(g,"Object.assign(player,{x:18.55,z:16.9,y:0,yaw:-Math.PI/2,pitch:0,vx:0,vz:0});rememberPose(player);true")
    if not run(g,'locked'):g.mouse.click(200,200)
    run(h,"Object.assign(allies[0],{x:18.55,z:16.9});true")
    g.keyboard.down('w')
    expect(g,"player.y>2.6&&!hanging(player)",9000)
    g.keyboard.up('w')
    expect(h,"allies[0].y>2.5")
    for p in pages: assert run(p,"player.hp>0")
    expect(g,"player.hp<100",30000)
    print('Climbed out, seen and shot at')
    assert not errors,errors[:3]
