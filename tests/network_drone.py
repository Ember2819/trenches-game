"""A real guest pilot, including a bursty ordered WebSocket in both directions."""
def check_drone(browser,join,run,expect,errors):
    h,g=join('Lead'),join('Pilot')
    expect(h,"!$('lan-go').disabled&&$('roster').textContent.includes('Pilot')")
    h.select_option('#lan-mode','3')
    h.select_option('#lan-bots','0')
    h.select_option('#lan-site','1')
    expect(g,"+$('lan-site').value===1&&+$('lan-mode').value===3")
    g.click('#room-kit')
    g.click('[data-slot="1"]')
    g.click('[data-secondary="5"]')
    g.click('#kit-use')
    for p in (h,g):
        expect(p,"$('roster').innerText.includes('FPV ×4')")
    h.click('#lan-go')
    for p in (h,g):
        expect(p,"state==='playing'&&lan.live&&score>.32&&theatre===ASHLINE&&mode===CROSSFIRE")
    assert run(g,"player.secondary===CASES&&!player.stowed.mag&&fpv.left(player)===4")
    assert run(h,"allies[0].secondary===CASES&&fpv.left(allies[0])===4")
    if not run(g,'locked'):g.mouse.click(400,225)
    # Clear line from the boards down the centre of the southern sap.
    for p,z in ((h,11.86),(g,17)):
        run(p,f"Object.assign(player,{{x:0,z:{z},yaw:0,pitch:0}});rememberPose(player);mountCamera(player);void 0")
    expect(h,'Math.abs(allies[0].z-17)<.03')
    def launch(key='4'):
        expect(g,'!player.swap&&fpv.ready(player)')
        g.keyboard.press(key)
        expect(h,'allies[0].drone?.t>.45&&!!allies[0].drone.controller')
        expect(g,"fpv.active&&!weapons.visible&&!$('fpv').hidden",14500)
        expect(h,"fpv.flying(allies[0].drone)&&allies[0].drone.controller.visible")
    launch('2')
    # A pilot can't teleport, double launch, inject velocity or fire his rifle.
    assert run(h,"""(()=>{
      const a=allies[0],d=a.drone,old=a.shotAt;
      fpv.command(a,[8,0,9,0],[[0],[5],[7,1]],[NaN,1,1,1,1,0],1);
      if(a.drone!==d||Math.abs(a.z-17)>.005||a.shotAt!==old||d.forward||!Number.isFinite(d.yaw))return false;
      fpv.command(a,[],[],[.1,100,-4,3,4,0],1);
      const ok=d.pitch<=1.08&&d.forward===-1&&d.up===1&&d.side===1;
      fpv.command(a,[],[],[0,-.12,0,0,0,0],1);
      return ok;
    })()""")
    g.keyboard.down('w')
    expect(h,'allies[0].drone?.z<15.85')
    assert run(g,'Math.abs(player.z-17)<.005&&fpv.active')
    assert abs(run(h,'allies[0].drone.z')-run(g,'player.drone.z'))<1.3
    expect(g,"!player.drone&&kills===1&&fpv.left(player)===3&&weapons.visible")
    g.keyboard.up('w')
    assert run(h,'!player.hp&&downTime>=0&&!allies[0].drone&&allies[0].hp>0')
    for p in (h,g):
        assert run(p,'!scene.getObjectByName("FPV kit")?.visible')
    print('Guest launch, authoritative controls, predicted motion and direct hit passed')
    # Sample the real fixed step, including frames that catch up several
    # ticks. Never let a snapshot move the pilot through a bank in one tick.
    run(g,"""window.longest=0;const step=fpv.step;
      fpv.step=dt=>{
        const d=player.drone,live=fpv.flying(d),x=d?.x,y=d?.y,z=d?.z;
        step(dt);
        if(live&&d===player.drone)longest=Math.max(longest,Math.hypot(d.x-x,d.y-y,d.z-z));
      };void 0""")
    expect(h,"player.hp>0&&player.lifeId===1")
    run(h,"Object.assign(player,{x:0,z:9.75,yaw:Math.PI});rememberPose(player);void 0")
    for delayed in (False,True):
        if delayed:
            for p in (h,g):
                run(p,"""const post=WebSocket.prototype.send;let due=0,i=0;
                  WebSocket.prototype.send=function(data){
                    const now=performance.now();
                    due=Math.max(due+1,now+[45,95,53,135,64,105,48][i++%7]);
                    setTimeout(()=>post.call(this,data),due-now);
                  };void 0""")
        launch()
        assert run(g,'fpv.chase')
        g.keyboard.down('w')
        expect(g,'player.drone?.z<13.98')
        g.keyboard.up('w')
        g.keyboard.down('d')
        expect(h,'allies[0].drone?.tap>3.82')
        expect(g,'player.drone?.tap>3.82')
        g.keyboard.up('d')
        g.keyboard.press('x')
        expect(g,'!fpv.chase&&lens.radio.value>0')
        expect(g,'Math.abs(player.drone.vx)<.05&&Math.abs(player.drone.vz)<.05')
        g.wait_for_timeout(550)
        x,y,z=run(g,'[player.drone.x,player.drone.y,player.drone.z]')
        assert run(h,f'Math.hypot(allies[0].drone.x-({x}),allies[0].drone.y-({y}),allies[0].drone.z-({z}))<.18')
        g.keyboard.press('x')
        expect(g,'fpv.chase&&!lens.radio.value')
        g.mouse.click(400,225)
        remaining=2-int(delayed)
        expect(g,f'!player.drone&&weapons.visible&&fpv.left(player)==={remaining}')
        expect(h,f'!allies[0].drone&&fpv.left(allies[0])==={remaining}')
        assert run(g,'player.hp>0&&!fpv.active')
        print('Bump, views, convergence and remote detonation', 'with jitter' if delayed else 'on LAN')
    launch()
    g.keyboard.press('4')
    expect(g,'!player.drone&&fpv.left(player)===1&&fpv.ready(player)')
    expect(h,'!allies[0].drone&&fpv.left(allies[0])===1')
    longest=run(g,'longest')
    assert longest<.1,longest
    assert not errors,errors[:3]
    print('Next case recovered, max predicted displacement in one tick',round(longest,4))
