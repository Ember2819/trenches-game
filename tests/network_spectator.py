"""Look through the real game camera, including a remote pilot and a blast."""
import math
import os
from pathlib import Path


def check_feed(page, run, name):
    # Sample the scene before the browser composites HUD, text and overlays.
    # A working weapon counter or an opaque sight can hide a blank scene.
    feed = run(page, """(()=>{
      draw(1/60,1);renderLayers(1/60);
      const gl=renderer.getContext(),px=new Uint8Array(128*64*4);
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      gl.readPixels(w/2-64,h*.62-32,128,64,gl.RGBA,gl.UNSIGNED_BYTE,px);
      const values=[];
      for(let i=0;i<px.length;i+=4)values.push(px[i]+px[i+1]+px[i+2]);
      values.sort((a,b)=>a-b);
      return {
        watching:lan.watching,fade:+$('fade').style.opacity,drone:fpv.active,
        station:squad.findIndex(a=>lan.observing(a)),
        fov:camera.fov,focus:lens.nearFocus.value,night:lens.night.value,exposure:lens.exposure.value,
        matrices:[camera,weaponCam].every(c=>[c.matrixWorld,c.projectionMatrix,c.matrixWorldInverse].every(m=>m.elements.every(Number.isFinite))),
        levels:[values[80],values[4096],values[8110]],error:gl.getError()
      };
    })()""")
    print(name,feed,flush=True)
    if directory := os.environ.get('TRENCHES_FEEDS'):
        path = Path(directory)
        path.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=path/(name+'.jpg'), quality=87)
    assert feed['watching'] and feed['fade'] < .1 and feed['matrices'], feed
    assert 25 < feed['fov'] < 140 and math.isfinite(feed['focus']) and math.isfinite(feed['night']), feed
    assert .4 < feed['exposure'] < 2.2, feed
    lo,_,hi = feed['levels']
    assert hi > 12 and hi-lo > 5 and not feed['error'], feed
    return feed


def check_spectator(h, g, run, expect, errors):
    expect(h, "!$('lan-go').disabled&&$('roster').textContent.includes('Pilot')")
    h.select_option('#lan-mode','1')
    h.select_option('#lan-site','0')
    expect(g,"+$('lan-site').value===0&&+$('lan-mode').value===1")
    g.click('#room-kit')
    g.click('[data-slot="1"]')
    g.click('[data-secondary="5"]')
    g.click('#kit-use')
    expect(h, "$('roster').innerText.includes('FPV ×4')")
    h.click('#lan-go')
    for p in (h,g):
        expect(p,"state==='playing'&&lan.live&&score>.32&&theatre===DISTRICT&&mode===BREAKTHROUGH",15000)
    run(h,"""for(const a of actors){a.cooldown=a.think=900}
      player.safeUntil=0;wound(player,200,foes[0]);true""")
    expect(h,"!player.hp&&lan.watching&&lan.observing(allies[0])",10000)
    check_feed(h,run,'ground')
    if not run(g,'locked'):
        g.mouse.click(400,225)
    run(g,"Object.assign(player,{x:0,z:22,yaw:0,pitch:0});rememberPose(player);mountCamera(player);true")
    expect(h,"Math.abs(allies[0].z-22)<.06")
    def launch():
        expect(g,"!player.swap&&fpv.ready(player)")
        g.keyboard.press('4')
        expect(h,"allies[0].drone?.t>.44")
        expect(h,"fpv.active&&lan.observing(allies[0])&&!weapons.visible",15000)

    def detonate(target):
        # Put the test quad at chest height in front of the hospital.
        # The real host command handles the explosion, hit and end of feed.
        assert run(h,"""(()=>{
          const a=allies[0],b=""" + target + """,d=a.drone;
          Object.assign(b,{x:0,z:16.4,y:0,safeUntil:0});
          Object.assign(d,{x:0,z:16.4,y:1.15});
          fpv.command(a,[],[[7]],null,1);
          return !a.drone&&!b.hp&&a.hp>0;
        })()""")
        expect(g,"!player.drone&&!fpv.active")
        expect(h,"lan.observing(allies[0])&&!fpv.active&&weapons.visible&&!fpv.blast")
    launch()
    check_feed(h,run,'flying')
    h.keyboard.press('d')
    expect(h,"lan.observing(allies[1])&&!fpv.active&&weapons.visible")
    check_feed(h,run,'bot')
    h.keyboard.press('a')
    expect(h,"lan.observing(allies[0])&&fpv.active&&!weapons.visible")
    detonate('foes[0]')
    check_feed(h,run,'after-detonation')
    launch()
    h.keyboard.press('d')
    expect(h,"lan.observing(allies[1])&&!fpv.active")
    detonate('allies[1]')
    check_feed(h,run,'after-bot-death')
    assert not errors,errors
    print("Host watched a pilot, switched to a bot and recovered from both explosions")
    # Reverse the roles on the station platform. The meter's forward ray
    # used to sample below the floor, poisoning every subsequent exposure.
    run(h,"finish(false,'Trial');true")
    for page in (h,g):
        expect(page,"!lan.live&&['won','over'].includes(state)")
        page.click('#restart')
    expect(h,"state==='lobby'&&!$('lan-go').disabled")
    h.select_option('#lan-site','3')
    expect(g,"+$('lan-site').value===3")
    h.click('#lan-go')
    for page in (h,g):
        expect(page,"state==='playing'&&lan.live&&inMetro()&&score>.25",18000)
    run(h,"""for(const a of actors){a.cooldown=a.think=900}
      Object.assign(player,{x:-2.15,z:18.65,yaw:0,pitch:-1});
      rememberPose(player);mountCamera(player);
      allies[0].safeUntil=0;wound(allies[0],200,foes[0]);true""")
    expect(g,"lan.watching&&lan.observing(allies[0])&&allies[0].pitch<-.9",12000)
    check_feed(g,run,'metro-down')
    h.keyboard.press('4')
    expect(g,"lan.watching&&fpv.active&&!weapons.visible",16000)
    run(h,"player.drone.pitch=-1.12;true")
    expect(g,"allies[0].drone?.pitch<-1")
    check_feed(g,run,'metro-drone')
    assert run(h,"""(()=>{
      const a=player,b=foes[0],d=a.drone;
      Object.assign(b,{x:-3.55,z:12.4,y:0,safeUntil:0});
      Object.assign(d,{x:b.x,z:b.z,y:1.15});
      fpv.command(a,[],[[7]],null,1);
      return !b.hp&&a.hp>0&&!a.drone;
    })()""")
    expect(g,"lan.watching&&!fpv.active&&weapons.visible&&!fpv.blast")
    check_feed(g,run,'metro-return')
    run(h,"player.pitch=.12;true")
    expect(g,"allies[0].pitch>.08")
    check_feed(g,run,'metro-forward')
    assert not errors,errors
    print("Guest watched the lead look down, pilot, detonate and return to the platform")
