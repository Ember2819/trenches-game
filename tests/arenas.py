"""Test map switching and time full missions, including the convoy.

    python tests/arenas.py --pilot --perf
    python tests/arenas.py --height 1080 --combat
    python tests/arenas.py --map fields --combat --height 720
    python tests/arenas.py --height 810 --quality 1080 --out /tmp/trenches-views
"""
from argparse import ArgumentParser
from base64 import b64decode
import json
from pathlib import Path
from statistics import mean
from tempfile import TemporaryDirectory
from field import ROOT, sync_playwright, open_game, ev

art={
    'metro': {
        'cover': [False,-3.49,14.26,-.428,.092,0,4.4],
        'platform': [False,-3.3,10.5,-.17,.005,0,4.4],
        'ticket-hall': [True,-2.17,18.61,-.21,0,0,4.4],
        'carriage': [False,0,5,0,0,0,5.6],
        'crossover': [True,-1.8,-14,-.21,.073,0,5.7],
    },
    'rig': {
        'cover': [False,-15.74,35.67,-.32,-.056,11.32,8.87],
        'helipad': [False,-3.3,19.4,-.21,.026,0,3.4],
        'control': [False,4.4,-13.25,0,-.14,0,5],
        'tower': [False,-4.6,20.1,-.246,.117,0,2.5],
        'flare': [True,16.5,5.15,-.92,.054,0,8.8],
        'sea': [False,16.85,13.65,-1.01,-.211,0,3.7],
        'storm': [True,-5.3,19.35,-.39,.18,0,8.85],
        'pipes': [False,9,8.2,-.6,-.058,0,6.3],
    }
}

def timings(rows):
    assert len(rows)>90
    elapsed,calls,tris,size,_,_=map(sorted,zip(*rows))
    return dict(frames=len(rows),fps=round(1000/mean(elapsed),2),
                ms=[round(elapsed[int(q*len(elapsed))],2) for q in (.5,.95,.99)],
                over25=sum(t>25 for t in elapsed),calls=round(mean(calls)),triangles=round(mean(tris)),
                height=[min(size),round(mean(size)),max(size)])

def menu(page):
    assert ev(page,'state==="title"&&!$("deploy").disabled')
    for mode,site,expected in [(0,3,1),(1,4,1),(3,3,3),(2,4,2),(8,3,1),(5,4,1),(6,3,6),(7,4,7)]:
        page.click(f'[data-mode="{mode}"]')
        page.click(f'[data-site="{site}"]')
        assert ev(page,f'selection.mode==={expected}&&selection.site==={site}')
        assert page.locator('#theatre [aria-pressed=true]').count()==1
        assert page.locator('#mode-list [aria-pressed=true]').count()==1
        assert ev(page,'getComputedStyle($("title"),"::before").backgroundImage.length>10000')
        assert page.inner_text('#day').endswith('09:14' if site==3 else '14:26')
    page.click('[data-mode="1"]')
    page.click('#day')
    for site in range(5):
        page.click(f'[data-site="{site}"]')
        assert ev(page, """const panel=$('title'),card=panel.querySelector('#theatre [aria-pressed=true]');
          const photo=()=>getComputedStyle(panel,'::before').backgroundImage;
          const day=photo();
          if(day.length<10000||getComputedStyle(card).backgroundImage!==day)throw Error('day cover');
          $('night').click();
          const night=photo();
          if(night.length<10000||night===day||getComputedStyle(card).backgroundImage!==night)throw Error('night cover');
          $('day').click();
          photo()===day"""),site
    page.click('[data-site="5"]')
    assert ev(page, 'selection.mode===AMBUSH&&selection.site===PASS&&afterDark.value===1&&$("day").disabled')
    assert '01:26' in page.inner_text('#night')
    assert ev(page, 'getComputedStyle($("title"),"::before").backgroundImage.length>10000')
    page.click('[data-mode="5"]')
    assert ev(page, 'selection.site===ASHLINE&&afterDark.value===1&&$("day").disabled')
    page.click('[data-mode="1"]')
    assert ev(page, 'afterDark.value===0&&!$("day").disabled')
    page.click('[data-mode="9"]')
    for w,h in [(320,568),(640,360),(800,450),(1024,768),(1366,768),(1920,1080)]:
        page.set_viewport_size({'width':w,'height':h})
        assert ev(page,"""[...document.querySelectorAll('#theatre button')].every(b=>{
          const r=b.getBoundingClientRect(),s=b.querySelector('span');
          return r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5&&
            s.scrollWidth<=s.offsetWidth+1&&s.scrollHeight<=b.offsetHeight+1;
        })"""),[w,h]
    page.set_viewport_size({'width':round(args.height*16/9),'height':args.height})
    page.click('[data-mode="1"]')
    print('Map cards, times, mode switches and compact layouts OK',flush=True)

def run(page,name):
    site=name.upper()
    dark=json.dumps(args.night or name=='pass')
    if args.profile:
        script=Path(__file__).with_name('profile.js').read_text()
        result=ev(page,script+f'\nprofilePasses(180,{site},{args.height})')
        print(name,'GPU ms, CPU ms, triangles (median and p95)',result,flush=True)
        ev(page,'prefs.quality='+json.dumps(args.quality)+';resized();true')
    if args.pilot:
        for mode in (['AMBUSH'] if name=='pass' else ['BREAKTHROUGH','HOLDOUT','CROSSFIRE','GUN_RUN','BOWS']):
            result=ev(page,f'pilotField([{args.seed}],[{mode}],[{site}],430,{dark})[0]')
            print(name,mode,result,flush=True)
            assert result['state'] in ['won','over'],result
    if args.out and name in art:
        for label,(night,*pose) in art[name].items():
            armed=label!='cover'
            night=night or (args.night and armed)
            ext='jpg' if armed else 'webp'
            data=ev(page,f'captureSite({site},{json.dumps(night)},{json.dumps([*pose,armed])})')
            (args.out/f'{name}-{label}.{ext}').write_bytes(b64decode(data))
            if not armed:
                data=ev(page,f'captureSite({site},true,{json.dumps([*pose,False])})')
                (args.out/f'{name}-{label}-night.webp').write_bytes(b64decode(data))
    views=(['entry','turn','walk'] if args.perf else [])+(['combat'] if args.combat else [])
    for view in views:
        print('Measuring',name,view,flush=True)
        seed=args.seed if view=='combat' else 23
        data=ev(page,f'measureDeployment({site},{dark},{seed},"{view}")')
        rows=data['rows']
        print(name,view,timings(rows),'initial ms',round(data['built']),round(data['first']),flush=True)
        if view=='combat':
            print('Audio',data['audio'],'Battle',data['outcome'],flush=True)
            assert data['audio']=='running'
            assert data['outcome']['state'] in ['won','over']
            for stage in sorted(set(r[-1] for r in rows)):
                part=[r for r in rows if r[-1]==stage]
                if len(part)>90:print(name,stage,timings(part),flush=True)
            print('Slowest frames (second, ms)',[(round(r[4],2),round(r[0],2)) for r in sorted(rows,reverse=True)[:6]])
        else:
            assert data['outcome']['state']=='playing'
        if args.out:(args.out/f'{name}-{view}.json').write_text(json.dumps(data))

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=ROOT/'index.html')
    parser.add_argument('--height',type=int,default=720)
    parser.add_argument('--quality',choices=['auto','540','720','1080'],default='auto')
    parser.add_argument('--map',choices=['metro','rig','pass','both','district','ashline','fields'],default='both',
                        help='both selects Metro and the rig, fields plays all four Breakthrough maps')
    parser.add_argument('--seed',type=int,default=1)
    for option in ['perf','pilot','combat','night','menu','profile','cycles','prepare']:
        parser.add_argument('--'+option,action='store_true')
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    if args.seed<1:parser.error('use a seed of 1 or higher')
    names={'both':list(art),'fields':['district','ashline',*art]}.get(args.map,[args.map])
    if args.out:args.out.mkdir(exist_ok=True,parents=True)
    with TemporaryDirectory() as temp,sync_playwright() as pw:
        browser,page,errors=open_game(pw,temp,args.height,args.source)
        try:
            print(ev(page,"""const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
              renderer.setAnimationLoop(null);_muted=true;
              info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)"""))
            ev(page,'prefs.quality='+json.dumps(args.quality)+';resized();true')
            for file in ['fieldPilot.js','arenaFrames.js']:
                ev(page,Path(__file__).with_name(file).read_text()+'\ntrue')
            if args.prepare:
                print(ev(page,'prepareDeployments()'),flush=True)
            if args.menu or not (args.out or args.combat or args.pilot or args.perf or args.profile or args.cycles or args.prepare):
                menu(page)
            if args.cycles:
                counts=ev(page,'cycleDeployments()')
                print('Renderer resources after each twelve deployments',counts,flush=True)
                assert counts[-1]==counts[-2],counts
            for name in names:
                run(page,name)
                assert not errors,errors[:3]
        finally:
            browser.close()
