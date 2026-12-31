"""Exercise all Vesper deployments on a disposable copy of the release.

    node build.mjs
    flock /tmp/trenches-webgl.lock nice -n 10 python tests/metro.py --out /tmp/vesper
    flock /tmp/trenches-webgl.lock nice -n 10 python tests/metro.py --pilot

The pilot uses normal simulation input and weapons, with assisted aim and
pathfinding. Its outcomes are observations, not a difficulty target.
"""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from field import ROOT, ev, open_game, sync_playwright

views = {
    'entry': None,
    'platform': [-3.3, 10.5, -.17, .005],
    'car': [0, 5, 0, 0],
    'dispatch': [11, 3.7, 0, .07],
    'crossover': [-1.8, -14, -.21, .073],
    'entry-night': None,
    'hall-night': [3.2, 12.5, .47, .035],
    'car-night': [0, 5, 0, 0],
    'platform-lamp-night': [-3.3, 10.5, -.17, .005],
    'dispatch-nv-night': [11, 3.7, 0, .07],
}
checks = """
renderer.setAnimationLoop(null);
_muted=true;
window.visitMetro=(modeId,night,area=0)=>{
  releaseButtons();
  _seed=1;
  chooseOperation(modeId,METRO);selection.area=area;
  setDeployment(night);reset();state='playing';changeScreen('playing');
  $('title').classList.remove('show');
  if(mode!==modeId||theatre!==METRO||level!==0||afterDark.value!==+night)throw Error('wrong operation');
  const floor=map.floors[0];
  if(!floor.cover||!floor.incident||!floor.receivers)throw Error('missing mesh collision or lighting');
  if(!plan.pass(player.x,player.z,.28))throw Error('invalid start');
  for(const a of actors)if(a.active&&a.hp&&!plan.pass(a.x,a.z,.24))throw Error('blocked actor');
  if(mode===HOLDOUT||mode===BREAKTHROUGH){
    const goal=point(floor.sites[+(mode===HOLDOUT)]);
    if(!battle.goal||dist(battle.goal,goal)>.1||!plan.route(player,goal).length)throw Error('wrong post');
  }
  if(mode===DUEL&&section!==metroSections[area-1])throw Error('wrong section');
  _inStep=true;
  try{for(let i=0;i<38;i++)update(STEP)}finally{_inStep=false}
  draw(1/60,1);
};
for(const night of [false,true]){
  for(const rule of [BREAKTHROUGH,HOLDOUT,CROSSFIRE,GUN_RUN,BOWS])visitMetro(rule,night);
  for(let i=1;i<=metroSections.length;i++)visitMetro(DUEL,night,i);
}
chooseOperation(RESCUE,DISTRICT);reset();
if(map.floors[0].incident||section)throw Error('metro leaked into rescue');
window.metroFrame=([name,pose])=>{
  visitMetro(BREAKTHROUGH,name.endsWith('night'));
  if(pose){
    const [x,z,yaw,pitch]=pose;
    if(!plan.pass(x,z,.245))throw Error('blocked viewpoint '+name);
    Object.assign(player,{x,z,yaw,pitch});
  }
  player.lamp=name.includes('lamp');player.nv=name.includes('nv');
  elapsed=1;noteTime=uiTime=0;
  rememberPose(player);
  for(let i=0;i<10;i++)draw(.088,1);
  for(let i=0;i<3;i++)renderLayers(.25);
  return [renderer.info.render.calls,renderer.info.render.triangles];
};
'OK'
"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--source', type=Path, default=ROOT/'index.html')
    parser.add_argument('--height', type=int, default=720)
    parser.add_argument('--pilot', action='store_true')
    args = parser.parse_args()
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        browser, page, errors = open_game(pw, folder, args.height, args.source)
        try:
            print('Day and night deployments', ev(page, checks))
            if args.out:
                args.out.mkdir(parents=True, exist_ok=True)
                for key, pose in views.items():
                    print(key, ev(page, 'metroFrame('+json.dumps([key, pose])+')'))
                    page.screenshot(path=args.out/(key+'.png'))
            if args.pilot:
                pilot = Path(__file__).with_name('fieldPilot.js').read_text()
                print(ev(page, pilot+'\npilotField([1],[BREAKTHROUGH,HOLDOUT,CROSSFIRE,GUN_RUN,BOWS],[METRO],130)'))
            assert not errors, errors[:3]
        finally:
            browser.close()

if __name__=='__main__':
    main()
