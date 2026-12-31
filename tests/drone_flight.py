"""Repeat the same late stick corrections in two standalone builds.
Usage: python tests/drone_flight.py [--source index.html] [--perf]
"""
import argparse
from statistics import mean, median
from field import ROOT, Path, TemporaryDirectory, sync_playwright, open_game, ev

setup="""renderer.setAnimationLoop(null);_inStep=_muted=true;
window.launchPilot=(site,seed,quiet=true)=>{
  releaseButtons();_seed=seed;chooseOperation(site===DISTRICT?RESCUE:site===COAST?BOARDING:site===PASS?AMBUSH:BREAKTHROUGH,site);
  reset();state='playing';score=atSea()?Math.max(0,coast.landAt-5.1):onPass()?10:2;
  if(atSea()){
    while(coast.flying()&&score<coast.landAt+1){for(const a of squad)a.hp=100;update(STEP)}
  }
  if(quiet)for(const a of actors){a.active=false;a.hp=0;a.model.root.visible=false}
  const [x,z]=[[0,22],[0,17.7],[0,22.5],[-3.1,13],[0,18.8],[11.25,-4]][site];
  if(!plan.pass(x,z,.24))throw Error('Blocked launch on '+locations[site].name);
  Object.assign(player,{x,y:0,z,yaw:0,pitch:-.09,hp:100,ground:true});
  rememberPose(player);mountCamera(player);
};
window.sendPilot=()=>{
  if(!fpv.request())throw Error($('hint').innerText);
  for(let i=0;i<475;i++){score+=STEP;fpv.step(STEP)}
  return player.drone;
};
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
[ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),prefs.quality]"""

flight="""([site,seed,dive])=>{
  launchPilot(site,seed);
  const d=sendPilot(),start=d.t;
  let n=0;
  const rand=()=>sampleSeed(seed*101+(++n)*997);
  const tick=()=>{score+=STEP;fpv.step(STEP)};
  if(dive){
    // Approach a target above head height, steer for a point by his feet.
    const b=foes[0],x=d.x+.28*(rand()-.5),z=d.z-3.56;
    Object.assign(b,agentDefaults(),{hp:100,x,y:0,z,active:true});
    Object.assign(d,{y:3.01,pitch:-.73+.15*(rand()-.5),yaw:.085*(rand()-.5),forward:1});
    for(let i=0;i<200&&player.drone;i++)tick();
    return +(!b.hp&&!!fpv.blast);
  }
  // Fly through the clinic entrance, the turn in the sap, the open
  // container, a train vestibule, the rig catwalk or across Blackpine's pad.
  // The pilot evaluates once per reaction
  // interval, holds W through turns, and tends to overcorrect for height.
  const route=[[[0,15],[0,8]],[[0,10],[3.8,9.8]],[[-2.27,11],[-2.27,3]],
               [[-3.1,5],[0,5],[3.1,5]],[[0,10],[0,4.5]],[[11.25,-9],[11.25,-14]]][site];
  for(let i=0;i<40&&player.drone;i++){
    const [x,z]=route[0];
    d.yaw=angle(d,{x,z})+.42*(rand()-.5);
    d.forward=1;d.pitch=-.14+.28*(rand()-.5);
    d.up=d.y<.9?1:d.y>1.85?-1:rand()<.24?-1:0;
    const hold=Math.round(37+24*rand());
    for(let j=0;j<hold&&player.drone;j++){
      tick();
      if(player.drone&&Math.hypot(x-d.x,z-d.z)<.78){
        if(route.length===1)return 1;
        route.shift();break;
      }
    }
  }
  return [d.x,d.y,d.z,d.t-start,!!fpv.blast].map(v=>+Number(v).toFixed(2));
}"""
perf="""(async ([site,chase])=>{
  launchPilot(site,5,false);
  const height=[2.75,6.4,5,2.4,3.2,4][site];
  if(chase)Object.assign(sendPilot(),{y:height,pitch:-.45});
  // Walk the first five metres, then back the same way. Keep the drone
  // over this route to include the additional terrain visible from above.
  const from=player.z;
  let forward=true;
  _inStep=false;
  const samples=[];
  let last;
  for(let i=-40;i<150;i++){
    const now=await new Promise(requestAnimationFrame);
    if(i===-40)_frameStamp=now-16.67;
    const start=performance.now();
    const subject=chase?player.drone:player;
    if(subject.z<from-5)forward=false;
    if(subject.z>from-.7)forward=true;
    _held.set('KeyW',forward?'w':'s');
    subject.yaw=.025*Math.sin(i*.04);
    if(chase){
      if(subject.y<height)_held.set('Space','Space');
      else _held.delete('Space');
    }
    for(const a of actors)a.cooldown=10;
    frame(now);
    if(i>=0)samples.push([start-last,renderer.info.render.calls,renderer.info.render.triangles,target.viewport.w]);
    last=start;
    if(state!=='playing'||chase&&!player.drone)throw Error(state+' / '+score);
  }
  _inStep=true;
  return samples;
})"""
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source',type=Path,default=ROOT/'index.html')
    ap.add_argument('--perf',action='store_true')
    args=ap.parse_args()
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        browser,p,errors=open_game(pw,folder,720 if args.perf else 540,args.source)
        try:
            print(ev(p,setup))
            for site,name in enumerate(ev(p,'locations.map(l=>l.name)')):
                if args.perf:
                    for chase in range(2):
                        samples=ev(p,f'{perf}([{site},{chase}])')
                        dt,calls,tris,res=map(sorted,zip(*samples))
                        print(name,'chase' if chase else 'walk','ms avg / p50 / p95',*(round(t,2) for t in [mean(dt),median(dt),dt[int(.95*len(dt))]]),
                              'calls',round(mean(calls)),'triangles',round(mean(tris)),'height',min(res),max(res),flush=True)
                for dive in range(2):
                    results=ev(p,f'Array.from({{length:12}},(_,i)=>({flight})([{site},i+1,{dive}]))')
                    print(name,'dive' if dive else 'route',results.count(1),'of',len(results),results,flush=True)
            assert not errors,errors[:2]
        finally:
            browser.close()
