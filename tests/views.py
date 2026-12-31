"""Capture repeatable views using a temporary copy of a standalone release."""
from pathlib import Path
import argparse, shutil, tempfile
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("out", type=Path)
parser.add_argument("--source", type=Path,default=Path(__file__).resolve().parents[1]/"index.html")
parser.add_argument("--height",type=int,default=720)
parser.add_argument("--only",nargs="+")
parser.add_argument("--night",action="store_true")
parser.add_argument("--nv",action="store_true")
parser.add_argument("--lamp",action="store_true")
args=parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
pose=Path(__file__).with_name("extraction.js").read_text()+"""
window.pose=(key)=>{
  _muted=true;state='playing';changeScreen('playing');$('title').classList.remove('show');
  _seed=1;reset();_inStep=true;
  for(let i=0;i<95;i++)update(STEP);
  _inStep=false;
  if(key.startsWith('evac')||key.startsWith('board')||key.startsWith('leftDoor')){
    const west=key.startsWith('leftDoor');
    evacSetup(west?-1:1);draw(1/60,1);flight.begin();
    const stop=+key.replace(/^[a-zA-Z]+/,'')+(key.startsWith('evac')?0:flight.boarding);
    for(let i=0;i<stop*120;i++){
      update(STEP);
      if(i%5===0)draw(5*STEP,1);
    }
    draw(STEP,1);renderLayers();
    return [renderer.info.render.calls,renderer.info.render.triangles,flight.boarding];
  }
  if(key.startsWith('pistol')||key.startsWith('swap')){
    const p=player;
    if(key.startsWith('swap')){
      _inStep=true;
      const t=+key.slice(4);
      _stepPressed.add('Digit2');
      for(let i=0;i<t*120;i++){
        updatePlayer(STEP);_stepPressed.clear();
        score+=STEP;rememberPose(p);draw(STEP,1);
      }
      _inStep=false;
    }else{
      stow(p);p.returning=false;p.time=1;rightDown=key.includes('ADS');
      p.ads=+rightDown;rememberPose(p);
      for(let i=0;i<8;i++)draw(.07,1);
      if(key.includes('Look'))p.inspect=+key.split('Look')[1];
      if(key.includes('Empty'))p.mag=0;
      if(key.includes('Mag')){
        if(p.mag)p.mag=9;
        p.empty=!p.mag;p.fumble=key.includes('Miss');p.loading=+key.split('Mag')[1];
        p.reload=p.loading/reloadLength(p);
      }
      if(key.includes('Kick')){
        shoot();
        for(let i=0;i<+key.split('Kick')[1];i++){
          recoilStep(p,STEP);p.time+=STEP;
          rememberPose(p);draw(STEP,1);
        }
      }else for(let i=0;i<3;i++)draw(.03,1);
    }
    renderLayers();
    return [renderer.info.render.calls,renderer.info.render.triangles];
  }
  if(key.startsWith('med')){
    const t=+key.slice(3);
    player.heal=Math.max(0,t);player.hp=t<0?78:40;player.med=t<0?1:2;
    if(t>0)for(let i=0;i<11;i++)moveMount(player,.02);
  }
  if(key==='mate'){
    const ally=allies[1];
    Object.assign(player,{x:ally.x-.79,z:ally.z+.99,yaw:-.61,pitch:-.11});
  }
  if(key==='inspection')player.inspect=.18;
  if(key.startsWith('look'))player.inspect=+key.slice(4);
  if(key.startsWith('peek')){
    const side=key==='peekLeft'?'q':key==='peekRight'?'e':'';
    Object.assign(player,{x:side==='q'?2.3:1.93,z:9.4,yaw:0,pitch:-.069});
    if(side)_held.set('peek',side);
    for(let i=0;i<38;i++)moveMount(player,STEP);
    _held.clear();
  }
  if(key==='kick'||key==='burst'){
    if(key==='burst'){rightDown=true;player.ads=1}
    player.time=1;
    rifle.update(.12,player);
    shoot();recoilStep(player,STEP);rememberPose(player);
    draw(.018,1);renderLayers();
    return [renderer.info.render.calls,renderer.info.render.triangles];
  }
  if(key.startsWith('enemy')||key.startsWith('killed')){
    const dead=key.startsWith('killed'),foe=foes[dead?0:+key.slice(5)];
    Object.assign(player,{x:1.3,z:10,yaw:.46,pitch:-.19});
    Object.assign(foe,{x:0,z:7.45,yaw:Math.PI+.18,walk:0,aim:.81,crouch:0});
    if(dead)Object.assign(foe,{hp:0,death:+key.slice(6),impactX:-.41,impactZ:-.91});
    rememberPose(foe);
  }
  if(key.startsWith('reaction')){
    const foe=foes[0];
    Object.assign(player,{x:.2,z:10,yaw:.061,pitch:-.149});
    Object.assign(foe,{x:0,z:7.94,yaw:Math.PI-.2,walk:0,aim:.82,crouch:0});
    rememberPose(foe);rememberPose(player);elapsed=1;noteTime=0;uiTime=0;
    for(let i=0;i<6;i++)draw(.066,1);
    renderLayers();
    const n=+key.slice(8),fatal=n>=24;
    if(n){
      Object.assign(foe,{strikeX:-.10,strikeY:1.255,strikeZ:8.15});
      wound(foe,fatal?130:42,player);
    }
    for(let i=0;i<n;i++){
      foe.hit*=.84;foe.time+=1/60;
      if(fatal)foe.death=Math.min(1,foe.death+1/68);
      draw(1/60,1);
    }
    renderLayers();return [renderer.info.render.calls,renderer.info.render.triangles];
  }
  if(key.startsWith('fall')){
    cameraPose(player);wound(player,120,foes[0]);downTime=+key.slice(4);
  }
  if(key.startsWith('stairs')){
    const i=+key.slice(6);
    if(i>=3)enter(1);
    const [x,z,yaw,pitch]=[[9,-6.02,0,.08],[9,-9.65,0,.27],[9,-11.89,1.54,-.08],[7.34,-11.97,3.14,.14],[7.31,-10.2,3.14,.16],[7.28,-6.13,0,-.02]][i];
    Object.assign(player,{x,z,yaw,pitch,y:floorY(x,z)});
    for(const a of allies)a.active=a.model.root.visible=false;
  }
  if(key==='reload'){player.mag=9;player.reload=1.52/2.65;player.loading=1.52;}
  if(key.startsWith('mag')||key.startsWith('drop')){player.fumble=key.startsWith('drop');player.mag=8;player.loading=parseFloat(key.replace(/^[a-z]+/,''));player.reload=player.loading/(player.fumble?4.4:2.65)}
  if(key==='sight'){rightDown=true;player.ads=1}
  if(key==='rubble') Object.assign(player,{x:1.35,z:18.7,yaw:-.61,pitch:-.28});
  if(key==='interior')Object.assign(player,{x:0,z:10,yaw:.29,pitch:-.082});
  if(key==='office'){enter(2);Object.assign(player,{x:-6,z:5.6,yaw:-.23,pitch:-.096})}
  if(key==='window')Object.assign(player,{x:4,z:16.7,yaw:-.9,pitch:.12});
  if(key==='roof'){enter(4);Object.assign(player,{yaw:.8,pitch:-.095});landing=.97}
  if(key==='ward'){enter(1);Object.assign(player,{x:1,z:4,yaw:-.95,pitch:-.12})}
  elapsed=1;noteTime=0;uiTime=0;rememberPose(player);
  for(let i=0;i<10;i++)draw(.09,1);
  renderLayers();
  return [renderer.info.render.calls,renderer.info.render.triangles];
}
"""
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
    target=Path(d)/"view.html"
    if args.nv:
        pose=pose.replace("_seed=1;reset();","_seed=1;reset();player.nv=true;")
    if args.lamp:
        pose=pose.replace("_seed=1;reset();","_seed=1;reset();player.lamp=true;")
    target.write_text(args.source.read_text().replace("renderer.setAnimationLoop(frame);",pose))
    b=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),args=['--use-angle=gl-egl','--mute-audio'])
    p=b.new_page(viewport={'width':round(args.height*16/9),'height':args.height})
    p.on('pageerror',lambda e: print(e.stack[:800]))
    p.on('console',lambda m:print(m.text[:850]) if m.type in ('warning','error') else None)
    p.goto(target.as_uri()+"#seed=1"+("&night=1" if args.night else ""))
    p.wait_for_function("!!window.pose",timeout=14000)
    for key in args.only or ['mate','street','inspection','sight','interior','rubble','window','office','ward','roof']:
        print(key,p.evaluate("key=>pose(key)",key))
        p.wait_for_timeout(90)
        p.screenshot(path=args.out/(key+".png"),timeout=8000)
    b.close()
