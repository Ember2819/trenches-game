"""Render fixed sightlines through the game lens and record renderer work.

python tests/scenery.py --source index.html --out screenshots/scenery
python tests/scenery.py --sites metro pass --night --height 720 --out screenshots/night
"""
import argparse
from base64 import b64decode
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from field import ROOT, sync_playwright, open_game, ev

# x, z, yaw, pitch, floor, second, elevation.
VIEWS = {
    'district': {
        'street': [0,17.5,.05,.16], 'approach': [0,14.2,0,-.094],
        'reception': [0,10,.24,-.08], 'ward': [1,4,-.95,-.12,1],
        'office': [-6,5.6,-.23,-.096,2], 'roof': [0,6,.14,-.07,4],
    },
    'ashline': {
        'start': [0,17.8,0,-.115], 'sap': [.15,14.95,-.11,-.143],
        'corner': [.22,10,.95,-.168], 'bunker': [-1.52,3.53,-.49,-.145],
        'medic': [5.4,16.25,-1.24,-.21], 'gallery': [16.5,11.36,0,-.128],
    },
    'coast': {
        'beach': [10,202,.1,-.18,0,30,-3.815], 'deck': [2,26.9,.05,-.14],
        'cargo': [.6,18.25,.27,-.2], 'bridge': [.5,13.18,.036,.465,0,34,4.16],
        'port': [-8.71,10.36,-.15,-.1], 'mess': [-4.68,-12.36,0,-.18],
        'engine': [-2.25,-22.83,1.39,-.1], 'stern': [-7.45,-27.35,1.98,-.15],
    },
    'metro': {
        'platform': [-3.3,10.5,-.17,.005], 'ticket': [-2.17,18.61,-.21,0],
        'train': [0,5,0,0], 'crossover': [-1.8,-14,-.21,.073],
    },
    'rig': {
        'helipad': [-3.3,19.4,-.21,.026], 'control': [4.4,-13.25,0,-.14],
        'flare': [16.5,5.15,-.92,.054,0,8.8], 'pipes': [9,8.2,-.6,-.058],
    },
    'pass': {
        'wreck': [-.35,15.53,.182,.106,0,8.8,.21], 'carrier': [-6,12,3.71,.027,0,11],
        'signal': [5.8,-2.4,.11,.04,0,23], 'yard': [4.85,-9,1.72,-.02,0,31],
    },
}
SETUP = """
renderer.setAnimationLoop(null);
_muted=true;_inStep=true;
window.composeSite=(name,night)=>{
    const site=locations.findIndex(m=>m.id===name);
    const rule=site===COAST?BOARDING:site===PASS?AMBUSH:site===DISTRICT?RESCUE:BREAKTHROUGH;
    releaseButtons();_seed=47;chooseOperation(rule,site);selection.bots=false;
    setDeployment(night||site===PASS);reset();state='playing';elapsed=2;
    if(site===COAST){
      while(score<25.3&&state==='playing'){
          for(const a of squad)if(a.active!==false)a.hp=100;
          update(STEP);
      }
    }
    if(theatre!==site)throw Error('wrong scene');
    return map.floors.map(f=>f.walls.map(b=>[b.x,b.z,b.w,b.d,b.h,b.y||0]));
};
window.checkGlass=()=>{
    const assert=(yes,why)=>{if(!yes)throw Error('Window: '+why)};
    const floor=map.floors[0],windows=floor.glazing.items;
    assert(windows.length===(isRig()?8:onPass()?2:12)&&windows.every(w=>!w.broken),'intact at deployment');
    const clear=w=>{
      const r=w.ranges[0],a=r.index.array;
      return a[r.start]===a[r.start+1]&&a[r.start]===a[r.start+2];
    };
    for(const pane of windows){
      const {p,n}=pane;
      const side=inMetro()?-1:1;
      const r={x:p.x+side*n.x*1.41,y:p.y,z:p.z+side*n.z*1.41,dx:-side*n.x,dy:0,dz:-side*n.z};
      assert(plan.shot(r.x,r.y,r.z,r.dx,0,r.dz,1.91)===1.91,'sight through '+p.z);
      breakables.hit(r,1.25);
      assert(!pane.broken,'stopped round');
      breakables.hit(r,1.9);
      assert(pane.broken&&clear(pane),'shot at '+p.z);
      for(let i=0;i<15;i++)breakables.update(STEP);
    }
    for(let i=0;i<420;i++)breakables.update(STEP);
    assert(windows.every(clear),'all panels open');
    reset();state='playing';
    assert(windows.every(w=>!clear(w)&&!w.broken),'reset');
    const hit=onPass()?1:5;
    breakables.receive(hit,...windows[hit].p.toArray(),...windows[hit].n.toArray());
    assert(windows.filter(clear).length===1&&clear(windows[hit]),'replicated hit');
    reset();state='playing';
    assert(windows.every(w=>!clear(w)&&!w.broken),'second reset');
    return windows.length;
};
window.composeView=([x,z,yaw,pitch,floor=0,t=25.3,y=0],armed)=>{
    if(floor!==level)enter(floor);
    for(const a of actors)a.active=a.model.root.visible=false;
    Object.assign(player,{x,y,z,yaw,pitch,walk:0,crouch:0,time:t,hp:100});
    score=t;rememberPose(player);mountCamera(player);rifle.resetPose();
    for(let i=0;i<12;i++){
      draw(.06,1);weapons.visible=armed;renderLayers(.06);
    }
    if(renderer.getContext().getError()!==0)throw Error('WebGL error');
    if(!Number.isFinite(lens.exposure.value+camera.fov+lens.nearFocus.value))throw Error('Invalid lens at '+[x,y,z,yaw,pitch]);
    const {calls,triangles}=renderer.info.render;
    return [calls,triangles,renderer.domElement.toDataURL('image/jpeg',.934).split(',')[1]];
};
true
"""

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source',type=Path,default=ROOT/'index.html')
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--height',type=int,default=540)
    ap.add_argument('--night',action='store_true')
    ap.add_argument('--verify',action='store_true')
    ap.add_argument('--sites',nargs='+',choices=VIEWS,default=list(VIEWS))
    ap.add_argument('--weapon',action='store_true')
    ap.add_argument('--views',type=Path,help='JSON file with locations and camera coordinates')
    args=ap.parse_args()
    out=args.out
    out.mkdir(parents=True,exist_ok=True)
    coords=json.loads(args.views.read_text()) if args.views else VIEWS
    stats={}
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        b,p,errors=open_game(pw,folder,args.height,args.source)
        try:
            ev(p,SETUP)
            if args.verify:
                for check in ('propStrikes.js','wetContacts.js'):
                    ev(p,Path(__file__).with_name(check).read_text())
            ev(p,"prefs.quality='1080';resized();true")
            for name in args.sites:
                if name not in coords:continue
                walls=ev(p,f'composeSite("{name}",{json.dumps(args.night)})')
                (out/(name+'-walls.json')).write_text(json.dumps(walls))
                if args.verify and name in ('metro','rig','pass'):
                    print('Shattered and reset',ev(p,'checkGlass()'),'windows')
                if args.verify and name in ('metro','rig'):
                    for i,data in enumerate(ev(p,'checkFilm()')):
                        (out/(name+'-water'+str(i)+'.jpg')).write_bytes(b64decode(data))
                    print('Wet footprints, dry cover, bullet splash, expiry and reset passed',flush=True)
                if args.verify:print('Material hits',ev(p,'checkEquipment()'),flush=True)
                for key,pose in coords[name].items():
                    calls,tris,data=ev(p,f'composeView({json.dumps(pose)},{json.dumps(args.weapon)})')
                    stem=name+'-'+key
                    (out/(stem+'.jpg')).write_bytes(b64decode(data))
                    stats[stem]=[calls,tris]
                print(name,len(coords[name]),'views',flush=True)
                assert not errors,errors[:2]
        finally:b.close()
    (out/'work.json').write_text(json.dumps(stats,indent=2)+'\n')


if __name__=='__main__':
    main()
