"""Play complete offline rescues at several input speeds, one at a time.

    python tests/pace.py
    python tests/pace.py --profiles learning regular steady observer --seeds 1 4 17 43 --json
    python tests/pace.py --profiles regular --seeds 17 --poses --repeat 2

Like pilot.js, fast runs use the game's unposed hit proxies. --poses also
advances the game's draw step at 12 Hz for posed hits, without GPU rendering.
The optional observer follows the route but never fires. These are repeatable
gameplay probes with route assistance. Use --late-look to model a player
who waits to leave the stairs before responding to the next floor.
"""
import argparse
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
# Delays in seconds, turn rate and angular error in radians/s and radians.
PROFILES = {
    "learning": dict(ticks=16, react=.87, turn=2.5, error=.043, burst=.48, pause=.74, cover=.23),
    "regular": dict(ticks=12, react=.64, turn=3.4, error=.026, burst=.32, pause=.48, cover=.48),
    "steady": dict(ticks=10, react=.48, turn=4.5, error=.015, burst=.23, pause=.35, cover=.68),
    "observer": dict(ticks=12, react=.64, turn=3.4, error=.026, burst=0, pause=.48, cover=.48),
}

DRIVER = r"""
window.runPaced=({seed,profile,skill,poses,lateLook})=>{
  // Keep input noise independent of random draws by the mission.
  let noise=seed^0x59a7c3;
  const rand=()=>((noise=Math.imul(noise,1664525)+1013904223>>>0)/4294967296);
  const vary=n=>n*(.8+rand()*.4),miss=()=>skill.error*(rand()*2-1);
  const round=x=>Math.round(x*10)/10, pos=a=>[round(a.x),round(a.z)];
  const key=k=>_held.set(k,k),press=k=>_stepPressed.add(k);
  releaseButtons();_stepPressed.clear();_inStep=_muted=true;
  _seed=seed;nextRound=0;reset();state='playing';
  const p=player,dt=skill.ticks*STEP,floors=[],stalls=[];
  let floor,focus,seenAt,readyAt,duck,lean,errX,errY,aim,burstEnd=0,nextBurst=0;
  let waypoint,nextTurn=0,bearing=0,prompt,interactAt=0,emptyAt=0,rest=0;
  let anchor,still=0,blocked=0,bursts=0,reloads=0,leans=0,crouches=0;
  let retreat=0,lastHP=p.hp,damageWindow=[],door;
  function drive(){
    _held.clear();leftDown=rightDown=false;
    if(evacuation||downTime>=0)return;
    cameraPose(p);
    const eye=camera.position;
    const enemies=foes.filter(a=>a.active&&a.hp).sort((a,b)=>dist(p,a)-dist(p,b));
    const half=(68-(p.weapon?13:20)*p.ads)*Math.PI/360;
    function visible(a){
      return Math.abs(wrap(angle(eye,a)-camera.rotation.y))<Math.atan(camera.aspect*Math.tan(half))
        &&Math.abs(Math.atan2(chest(a)-eye.y,dist(eye,a))-camera.rotation.x)<half
        &&plan.sees(eye,a,eye.y,chest(a));
    }
    // Keep following through on an existing burst if someone crosses the view.
    function obscured(a){
      const d=dist(eye,a),yaw=angle(eye,a);
      return [...allies,...civilians].some(b=>b.active&&b.hp&&b.queue==null&&!b.bound&&
        !overlapsCamera(b)&&dist(eye,b)<d&&Math.abs(wrap(angle(eye,b)-yaw))*dist(eye,b)<.22);
    }
    const seen=a=>visible(a)&&!obscured(a);
    const target=!(lateLook&&p.stair)&&(enemies.includes(focus)&&seen(focus)?focus:enemies.find(seen));
    if(target){
      if(target!==focus){
        focus=target;seenAt=score;readyAt=score+vary(skill.react);
        errX=miss();errY=miss();lean=0;duck=false;
        if(rand()<skill.cover){
          // Try a lean at a nearby edge, otherwise toggle crouch.
          const side=rand()<.5?-1:1;
          const edge={x:p.x+side*Math.cos(p.yaw),z:p.z-side*Math.sin(p.yaw)};
          if(!plan.pass(edge.x,edge.z)||rand()<.36)lean=-side;
          else duck=true;
        }
      }
      aim={x:target.x,z:target.z,y:chest(target)+.035,time:score};
    }else if(focus&&score-aim.time>.32)focus=null;
    const engaged=focus&&score>seenAt+.37*skill.react;
    if(p.hp<lastHP&&score>retreat&&!p.stair)retreat=score+skill.react*.5+.4;
    lastHP=p.hp;
    if(task!==prompt){prompt=task;interactAt=score+vary(skill.react)}
    const help=prompt&&!remaining;
    if(!p.mag&&!emptyAt)emptyAt=score+vary(skill.react);
    if(p.mag)emptyAt=0;
    if(!help&&!p.heal&&p.reload<0&&!p.swap){
      if(!p.mag&&!p.reserve&&p.stowed.mag)press(p.weapon?'Digit1':'Digit2');
      else if(p.reserve&&p.mag<p.mags[0]&&(!p.mag?score>=emptyAt:!focus&&p.mag<10)){
        press('r');reloads++;
      }
    }
    const heal=!help&&p.med&&p.hp<55&&p.reload<0&&!p.swap&&!engaged;
    const crouch=!!(engaged&&duck||heal);
    if(p.duck!==crouch){press('c');if(crouch)crouches++}
    if(help){
      if(score>=interactAt)key('e');
    }else if(heal){
      key('h');
    }else if(engaged){
      rightDown=true;
      if(lean&&!task){key(lean<0?'q':'e');leans++}
      const dx=wrap(angle(eye,aim)+errX-p.yaw);
      look(dx,Math.atan2(aim.y-eye.y,dist(eye,aim))+errY-p.pitch);
      if(skill.burst&&target&&score>=readyAt&&score>=nextBurst&&Math.abs(dx)<.12&&
         p.mag&&p.reload<0&&!p.swap){
        burstEnd=score+vary(skill.burst);nextBurst=burstEnd+vary(skill.pause);
        bursts++;
      }
      if(score>=burstEnd&&score-dt<burstEnd){errX=miss();errY=miss()}
      // Step back after taking damage, shift when leaning, then try to close a gap.
      if(score<retreat&&score>retreat-.4)key('s');
      else if(lean&&score>readyAt+.6&&score<readyAt+.95)key(lean<0?'a':'d');
      else if(score>readyAt+1.7&&dist(p,aim)>1.7)key('w');
    }else{
      // Same destination as Tab. Commit to a turn between glances at the route.
      const goal=enemies[0]||civilians.find(a=>a.active&&a.bound)||exit;
      const well=map.floors[level].up;
      const climb=stairGuide(p)||(goal===exit&&well&&dist(p,exit)<.51?{x:well.x,z:well.dir*12}:null);
      if(goal===exit&&level===4&&!door)door={x:exit.x+(p.x<exit.x?-2.6:2.6),z:exit.z};
      const wait=door&&dist(p,door)<.55;
      if(climb||score>=nextTurn||!waypoint||dist(p,waypoint)<.35){
        waypoint=climb||plan.route(p,door||goal).find(w=>dist(p,w)>.28)||door||goal;
        nextTurn=score+vary(.46);
        bearing=climb?0:miss()*2;
        if(!climb&&!wait&&Math.abs(wrap(angle(p,waypoint)-p.yaw))>1)rest=score+vary(.22);
      }
      const dx=wrap(angle(p,waypoint)+bearing-p.yaw);
      if(!wait){
        look(dx,-.065-p.pitch);
        if(Math.abs(dx)<.51&&score>=rest)key('w');
      }
    }
    leftDown=score<burstEnd;
    if(leftDown&&p.weapon)_stepClicks.add(0);
    // Record failed forward movement separately from standing still to fire or interact.
    if(!anchor||dist(p,anchor)>.48){
      anchor={x:p.x,z:p.z};still=blocked=0;
    }
    still+=dt;
    if(isHeld('up')&&blocked<4&&(blocked+=dt)>=4){
      stalls.push({floor:level+1,at:round(score),pos:pos(p),way:waypoint&&pos(waypoint),remaining});
    }
  }
  function look(dx,dy){
    const scale=.00204*prefs.sensitivity*(1-.4*p.ads),cap=dt*skill.turn;
    lookX=-Math.round(clamp(.8*dx,-cap,cap)/scale);
    lookY=-Math.round(clamp(.7*dy,-cap,cap)/scale);
  }
  for(let tick=0;state==='playing'&&tick<(LIMIT+30)/STEP;tick++){
    if(!floor||floor.number!==level+1){
      damageWindow=[];
      floor={number:level+1,start:round(score),hp:p.hp,damage:0,firstHit:null,worstSecond:0,
        shots:0,kills:0,clear:null};
      floors.push(floor);focus=waypoint=anchor=null;
    }
    if(tick%skill.ticks===0)drive();
    const hp=p.hp,priorShots=shots,priorKills=kills;
    update(STEP);_stepPressed.clear();_stepClicks.clear();
    if(poses&&tick%10===9)draw(10*STEP);
    if(hp>p.hp){
      floor.damage+=hp-p.hp;
      floor.firstHit??={after:round(elapsed),pos:pos(p),stairs:p.stair};
      damageWindow.push({at:score,hp:hp-p.hp});
      while(score-damageWindow[0].at>=1)damageWindow.shift();
      const loss=damageWindow.reduce((n,hit)=>n+hit.hp,0);
      if(loss>floor.worstSecond){
        floor.worstSecond=loss;floor.peakAt={after:round(elapsed),pos:pos(p),reload:p.reload>=0};
      }
    }
    if(level===floor.number-1&&!p.stair)floor.offStairs??=round(elapsed);
    if(evacuation&&!floor.boarded)floor.boarded={at:round(score),pos:pos(p),escort:civilians.map(pos)};
    floor.shots+=shots-priorShots;floor.kills+=kills-priorKills;
    if(!remaining&&floor.clear===null)floor.clear=round(score);
  }
  releaseButtons();_inStep=false;
  return {seed,profile,poses,lateLook,state,seconds:round(score),hp:p.hp,med:p.med,shots,hits,kills,rescued,
    allies:allies.filter(a=>a.hp).length,bursts,reloads,crouches,leanSeconds:round(leans*dt),
    floors,stalls,detail:$('over-detail').textContent,remaining,pos:pos(p),still:round(still),
    escort:civilians.filter(a=>a.active).map(a=>pos(a))};
};
"""


def play(args):
    html = args.source.read_text()
    marker = 'renderer.setAnimationLoop(frame);'
    assert html.count(marker) == 1

    # Use the real map, collision boxes, character poses and first person
    # rig. Skip only the actual GL calls and the one-off renderer warmup.
    first = html.index('let renderer;')
    html = html[:first] + """
        const softwareRenderer=true, sharedGraphics=false, renderer={
          domElement:document.createElement('canvas'), shadowMap:{}, info:{},
          setSize(w,h){this.domElement.width=w;this.domElement.height=h},
          getContext(){return {isContextLost:()=>false,flush(){}}},
          setRenderTarget(){}, setOpaqueSort(){}, compileAsync(){}, compile(){},
          initTexture(){}, initRenderTarget(){}
        };
    """ + html[html.index('const scene = new THREE.Scene();', first):]
    html = html.replace('  bakeSunlight();', '').replace('await ready();', '').replace(marker, DRIVER)
    exe = shutil.which('google-chrome-stable') or shutil.which('chromium')
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        path = Path(temp) / 'game.html'
        path.write_text(html)
        del html
        browser = pw.chromium.launch(headless=True, executable_path=exe, args=[
            '--no-first-run', '--mute-audio', '--num-raster-threads=1', '--disable-gpu',
            '--js-flags=--max-old-space-size=120 --max-semi-space-size=4'])
        try:
            page = None
            errors = []

            def run(case):
                nonlocal page
                # Rebuild animation rigs between posed samples. Close the old
                # page first so two scenes never need to reside in memory.
                if args.poses and page:
                    page.close()
                    page = None
                if not page:
                    page = browser.new_page(viewport={'width': 640, 'height': 360})
                    page.on('pageerror', lambda e: errors.append(e.stack or str(e)))
                    page.goto(path.as_uri() + '#seed=1' + ('&night=1' if args.night else ''))
                    try:
                        page.wait_for_function('!!window.runPaced', timeout=30000)
                    except Exception:
                        if errors:
                            raise RuntimeError(errors[0]) from None
                        raise
                return page.evaluate('args=>runPaced(args)', case)

            for profile in args.profiles:
                for seed in args.seeds:
                    case = dict(seed=seed, profile=profile, skill=PROFILES[profile],
                                poses=args.poses, lateLook=args.late_look)
                    report = run(case)
                    for _ in range(1, args.repeat):
                        assert run(case) == report, (profile, seed)
                    assert report['state'] in ('won', 'over'), report
                    path_taken = [f['number'] for f in report['floors']]
                    assert path_taken == list(range(1, len(path_taken) + 1)), report
                    if report['state'] == 'won':
                        assert len(path_taken) == 5 and report['rescued'] == 2, report
                        assert report['remaining'] == 0 and report['floors'][-1].get('boarded'), report
                    if args.json:
                        print(json.dumps(report), flush=True)
                    else:
                        damage = [f['damage'] for f in report['floors']]
                        print(f"{profile:9} {seed:5} {report['seconds']:5.1f}s  HP {report['hp']:3}  "
                              f"kills {report['kills']:2}  shots {report['shots']:3}  "
                              f"damage {damage}  {report['detail']}", flush=True)
                        if report['stalls']:
                            print('  Blocked movement', report['stalls'])
            assert not errors, errors
        finally:
            browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--source', type=Path, default=HERE.parent / 'index.html')
    parser.add_argument('--seeds', type=int, nargs='+', default=[1, 7, 23, 91])
    parser.add_argument('--profiles', choices=PROFILES, nargs='+', default=['learning', 'regular', 'steady'])
    parser.add_argument('--repeat', type=int, default=1, help='verify identical reports for each replay')
    parser.add_argument('--poses', action='store_true')
    parser.add_argument('--night', action='store_true')
    parser.add_argument('--late-look', action='store_true')
    parser.add_argument('--json', action='store_true', help='one full report per line')
    args = parser.parse_args()
    if args.repeat < 1:
        parser.error('--repeat must be positive')
    play(args)
