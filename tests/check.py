"""Smoke-test the offline release or benchmark one continuously rendered rescue."""
import argparse
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from time import monotonic
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--benchmark", action="store_true", help="run the full mission in real time")
parser.add_argument("--night", action="store_true", help="start with the 23:07 deployment")
parser.add_argument("--height", type=int, default=1080)
parser.add_argument("--quality", choices=["auto","540","720","1080"],default="auto")
parser.add_argument("--angle", default="gl-egl",help="Chrome ANGLE backend, 'default' for no override")
parser.add_argument("--source", type=Path, default=HERE.parent/"index.html")
parser.add_argument("--seed", type=int, default=1)
parser.add_argument("--only", nargs="+", help="run just these drills, or 'controls' or 'routes', and report every failure")
args = parser.parse_args()

# Each of these exercises lives beside the pilot and makes its own fresh round.
DRILLS = {
    "handling": "Sight, ejection and magazine",
    "arsenal": "Weapon variants and sights",
    "drone": "FPV launch, controls, blast cover and recovery",
    "actorMotion": "Third-person movement and weapon handling",
    "input": "Timestamped input and high-refresh look",
    "reflections": "Lens transitions and coating",
    "ejection": "Case trajectory and magazine contact",
    "gestures": "Hand poses and dressings",
    "handwork": "Inspections and reloads of every gun",
    "continuity": "First-person motion continuity",
    "path": "Sight lines and collision",
    "landing": "Landing cover",
    "doors": "Door motion, panes and impact attachment",
    "mechanics": "Movement, cover and recoil",
    "climb": "Angled climbs with either weapon",
    "traversal": "Jumps, low clearances and stair landings",
    "night": "Lighting, intensifier, white light and detection",
    "squad": "Squad orders and lanes",
    "defenders": "Defender reactions",
    "practice": "After-action review and practice",
    "posts": "Defender starts and room clearance",
    "hearing": "Steps, landings and door noise",
    "breakables": "Breakable props",
    "strikes": "Material strikes",
    "cover": "Projectile and sight paths against rendered geometry",
    "openings": "Shots past door frames, sills and corners",
    "wallbang": "Rounds through thin walls, doors, computers and lamps",
    "duel": "1v1 sections, rounds and guns",
    "difficulty": "Solo 1v1 bot levels, pause changes and matched encounters",
    "bow": "Compound bow, sights, ammunition, mixed kits and rivals",
    "ballisticFX": "Muzzles, tracers and brass",
    "hitzones": "Posed hit detection",
    "feedback": "Confirmed shots, kills and breathing recovery",
    "newguns": "Jackal and Breaker actions, spread and accuracy",
    "instinct": "What bots notice, and what they do about it",
    "blade": "Butterfly knife, cuts and flips",
    "grips": "Fitted grips and feeding",
    "falls": "Falls and dropped weapons",
    "footsteps": "Planted footsteps",
    "sprint": "Sprinting, breath and what ends a run",
    "trench": "Trench pace, rifle butt, blood on the lens and a night alone",
    "under": "Galleries, blankets, the ladder, the dead and the walls",
    "operator": "Operator boots, vest and silhouette",
    "weather": "Debris and wind",
    "rescue": "Rescue reach and interruption",
    "escort": "Civilian escort",
    "extraction": "Boarding and extraction",
    "evacRoom": "Rescue flight through both co-op seats",
    "collapse": "Rescue smoke coverage and visible sparks",
    "coast": "Helicopter, skiffs and the ship rescue",
}

def timings(data):
    dt=sorted(r[0] for r in data)
    pct=lambda q: round(dt[int((len(dt)-1)*q)],2)
    return dict(frames=len(dt),fps=round(len(dt)*1000/sum(dt),2),p50=pct(.50),p95=pct(.95),
                p99=pct(.99),peak=pct(1),over25=sum(t>25 for t in dt),
                minHeight=min(r[2] for r in data),maxHeight=max(r[2] for r in data),
                maxDraws=max(r[3] for r in data),maxTriangles=max(r[4] for r in data))

def check(p):
    def ev(s):
        return p.evaluate("s=>inspectGame(s)",s)
    def expect(s):
        p.wait_for_function("()=>inspectGame("+json.dumps(s)+")", timeout=18000)
    print("GPU",ev("""(()=>{const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()"""))
    ev("prefs.quality="+json.dumps(args.quality)+";resized()")
    if args.benchmark:
        p.evaluate("window.pilot=true")
        p.click("#deploy")
        p.wait_for_function("()=>inspectGame('state===\"won\"||state===\"over\"')",timeout=355000,polling=1000)
        data=p.evaluate("samples")
        print("Mission",timings(data))
        refresh=sorted(r[6] for r in data if len(r)>6)
        if refresh:
            print("Animation timestamps",dict(p95=round(refresh[int(len(refresh)*.95)],2),
                 p99=round(refresh[int(len(refresh)*.99)],2),peak=round(refresh[-1],2),
                 over25=sum(t>25 for t in refresh)))
        for level in sorted(set(r[1] for r in data)):
            print("Floor",level+1,timings([r for r in data if r[1]==level]))
        print("Slowest frames",[(round(r[5],2),round(r[0],2),r[2]) for r in sorted(data,key=lambda r:-r[0])[:6]])
        print("Outcome",ev("[state,score,kills,rescued,shots,player.hp]"))
        assert ev("state==='won' && rescued===2")
        return
    if args.only:
        # Controls exercise the initial title screen. Some drills leave
        # their last score panel visible, just as in a full playthrough.
        if 'controls' in args.only:controls(p,ev,expect)
        failed=[]
        for name in args.only:
            if name in ('controls','routes'):continue
            began=monotonic()
            try:
                result=p.evaluate(f"check{name[0].upper()}{name[1:]}()")
                print('PASS',name,round(monotonic()-began,1),str(result)[:260],flush=True)
            except Exception as error:
                failed.append(name)
                print('FAIL',name,str(error).split('Call log')[0][:420],flush=True)
        if 'routes' in args.only:routes(p)
        assert not failed,failed
        return
    controls(p,ev,expect)
    for name, label in DRILLS.items():
        print(label, p.evaluate(f"check{name[0].upper()}{name[1:]}()"))
    routes(p)
    print("Controls, ammunition, failure, restart and extraction passed")

def controls(p,ev,expect):
    p.click('#day')
    expect("!afterDark.value && bestKey()==='best'")
    p.click('#night')
    expect("afterDark.value && bestKey()==='best-night' && $('night').ariaPressed==='true'")
    if not args.night:
        p.keyboard.press("ArrowLeft")
        expect("!afterDark.value && $('day').ariaPressed==='true'")
    p.click("#deploy")
    expect("state==='playing'&&elapsed>.4&&Object.keys(clips).every(k=>bank[k])")
    p.keyboard.press('l')
    expect('player.lamp && lamp.axis.value.w>.99')
    p.keyboard.press('l')
    expect('!player.lamp && !lamp.axis.value.w')
    p.keyboard.press("Space")
    expect("!player.ground&&player.y>.36")
    expect("player.ground&&player.y===0")
    for key,direction in [('q',-1),('e',1)]:
        p.keyboard.down(key)
        expect(f"player.lean*{direction}>.85")
        p.keyboard.up(key)
    expect("Math.abs(player.lean)<.05")
    p.keyboard.press("v")
    expect("order")
    p.keyboard.press("v")
    expect("!order")
    p.mouse.down(button='right')
    expect("player.ads>.985")
    p.mouse.down()
    expect("player.mag<=28")
    p.mouse.up()
    # Releases are consumed at the next physics tick. Keep the other
    # mouse button depressed through that tick and check both states.
    p.wait_for_function("()=>inspectGame('!inputCount')", timeout=1000)
    assert ev("rightDown&&!leftDown&&player.mag<30")
    p.mouse.up(button='right')
    p.wait_for_function("()=>inspectGame('!rightDown')", timeout=1000)
    ev("reload();player.fumble=true")
    expect("player.reload<0")
    assert ev("player.mag===30&&player.mag+player.reserve===180-shots")
    p.keyboard.press("f")
    expect("player.inspect>.15")
    p.keyboard.press("n")
    expect("player.nv")
    p.keyboard.press("p")
    expect("state==='paused'")
    p.click("#resume")
    expect("state==='playing'")
    ev("score=359.98")
    expect("state==='over'")
    assert 'Reinforcements' in p.inner_text("#over-detail")
    p.click("#restart")
    expect("state==='playing'&&player.mag===30&&player.reserve===180&&!player.nv&&lens.night.value===0")
    ev("wound(player,120,foes[0])")
    expect("downTime>.70&&state==='playing'&&camera.position.y<.35&&!weapons.visible")
    expect("state==='playing'&&+$('fade').style.opacity>.85")
    expect("lan.watching&&weapons.visible&&!$('takeover').hidden&&!$('take-clock').hidden")
    p.keyboard.press("Space")
    expect("player.hp>0&&downTime<0&&player.ground&&weapons.visible&&$('takeover').hidden&&allies.filter(a=>a.hp).length===3")
    ev("for(const a of allies)a.hp=0;wound(player,160,foes[0])")
    expect("state==='over'")
    p.click("#restart")
    expect("downTime<0&&state==='playing'&&weapons.visible")
    ev("enter(3);wound(civilians[0],200,player)")
    expect("state==='over'")
    p.click('#practice')
    expect("practice&&state==='playing'&&level===3&&player.stair&&civilians.every(c=>c.bound)")
    ev("finish(false,'Stopped')")
    p.click('#restart')
    expect("!practice&&state==='playing'&&level===0")
    ev("finish(false,'Review')")

def routes(p):
    for seed in range(1,5):
        report=p.evaluate("seed=>runFast(seed)",seed)
        print("Route",report)
        assert report["route"]==list(range(5)) and report["rescued"]==2 and report["state"]=="won"
        if seed==1:first=report
    # Give up partway through a floor. Nothing about how the bots stood or
    # leaned then may carry over to the next deployment.
    for seed,ticks in ((3,1200),(1,1200)):
        p.evaluate("([seed,ticks])=>runFast(seed,ticks)",[seed,ticks])
        assert p.evaluate("runFast(1)")==first,"A restart changed the mission"
    print("Restarted missions replay exactly")

def main():
    html=args.source.read_text()
    marker='renderer.setAnimationLoop(frame);'
    assert html.count(marker)==1 and 'update(STEP);' in html
    html=html.replace('update(STEP);','if(window.pilot)drive();update(STEP);')
    html=html.replace(marker,'\n'.join((HERE/f'{name}.js').read_text() for name in (*DRILLS, 'coastTrace', 'pilot')))
    flags=['--no-first-run','--mute-audio']
    if args.angle!='default':flags.append('--use-angle='+args.angle)
    exe=shutil.which('google-chrome-stable') or shutil.which('chromium')
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        page=Path(temp)/'game.html'
        page.write_text(html)
        # Keep Linux's disposable browser in the invoking CPU budget. Large
        # texture uploads and shader warmup can take longer on a capped run.
        browser=pw.chromium.launch(headless=True,executable_path=exe,args=flags,timeout=165000,
            env={**os.environ,'DBUS_SESSION_BUS_ADDRESS':'disabled:'})
        p=browser.new_page(viewport={'width':round(args.height*16/9),'height':args.height})
        errors=[]
        p.on("pageerror",lambda error:errors.append(str(error)) or print(error.stack[:600]))
        p.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
        start=monotonic()
        try:
            p.goto(page.as_uri()+"#seed="+str(args.seed)+("&night=1" if args.night else ""),
                   wait_until='domcontentloaded',timeout=165000)
            p.wait_for_function('!!window.inspectGame',timeout=360000,polling=200)
            print("Ready in %.2f seconds"%(monotonic()-start))
            check(p)
        finally:
            browser.close()
            for e in errors:print('Error',e[:1200])
        assert not errors

if __name__=='__main__':main()
