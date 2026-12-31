"""Test the deployment UI and actual map switches in a disposable release.
Use --out DIR to save in-engine views. The shipped HTML never exposes eval.
"""
import argparse
import base64
import io
import json
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
def open_game(pw,folder,height=720,source=ROOT/'index.html',params='seed=1',online=False):
    html=source.read_text()
    key='renderer.setAnimationLoop(frame);'
    assert html.count(key)==1
    if online:html=html.replace('<html lang="en">','<html lang="en" data-online>')
    driver=Path(__file__).with_name('field.js')
    page=Path(folder)/'play.html'
    page.write_text(html.replace(key,(driver.read_text() if driver.exists() else '')+
        "\nwindow.ev=s=>eval(s);\n"+key))
    flags=['--no-first-run','--mute-audio','--use-angle=gl-egl','--disable-renderer-backgrounding',
           '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']
    browser=pw.chromium.launch(headless=True,executable_path=shutil.which('google-chrome-stable') or shutil.which('chromium'),args=flags)
    p=browser.new_page(viewport={'width':round(height*16/9),'height':height})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e.stack or e)[:450]) or print('ERROR',errors[-1][:340]))
    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
    p.set_default_timeout(15000)
    start=monotonic()
    p.goto(page.as_uri()+'#'+params,timeout=50000)
    p.wait_for_function('!!window.ev',timeout=34000)
    print('Ready',round(monotonic()-start,2))
    return browser,p,errors
def ev(p,code):
    return p.evaluate('s=>ev(s)',code)
def snap(p,out,name):
    if out is not None:
        out.mkdir(exist_ok=True,parents=True)
        p.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=94)
def screens(p,out):
    assert ev(p,'state==="title"&&!$("deploy").disabled')
    snap(p,out,'title')
    p.click('[data-site="1"]')
    assert ev(p,'selection.mode===BREAKTHROUGH&&selection.site===ASHLINE')
    assert p.inner_text('#day').strip().endswith('08:16')
    snap(p,out,'forest')
    p.click('#kit-open')
    p.wait_for_timeout(300)
    for i in (0,1,3,4,5,6,7,2):
        p.click(f'#kit-cards button[data-primary="{i}"]')
        p.wait_for_timeout(230)
        print('Loadout',p.inner_text('#kit-title'),ev(p,'renderer.info.render.triangles'))
        snap(p,out,f'armory{i}')
    p.click('[data-slot="1"]')
    for i in range(2):
        p.click(f'#kit-cards button[data-secondary="{i}"]')
        p.wait_for_timeout(230)
        print('Sidearm',p.inner_text('#kit-title'),ev(p,'renderer.info.render.triangles'))
        snap(p,out,f'armory{i+8}')
    p.keyboard.press('1')
    p.wait_for_timeout(90)
    assert p.inner_text('#kit-title')=='KESTREL 7.62'
    p.keyboard.press('2')
    p.wait_for_timeout(90)
    assert p.inner_text('#kit-title')=='DESERT EAGLE'
    p.click('#kit-use')
    assert ev(p,'selection.primary===2&&selection.secondary===1&&state==="title"')
    snap(p,out,'armed')
    p.click('#deploy')
    p.wait_for_timeout(1100)
    assert ev(p,'state==="playing"&&isAshline()&&mode===BREAKTHROUGH&&player.primary===2&&player.secondary===1&&player.stowed.mag===7')
    print('Spawn',ev(p,'[player.x,player.z,player.yaw,player.hp,remaining,battle.goal,$("zone").innerText]'))
    snap(p,out,'entry')
    p.mouse.down(button='right')
    p.wait_for_timeout(600)
    snap(p,out,'ads')
    p.mouse.up(button='right')
    p.keyboard.press('p')
    p.click('#endrun')
    p.click('[data-mode="4"]')
    assert p.is_disabled('#kit-open')
    p.click('#night')
    p.click('#deploy')
    p.wait_for_timeout(1300)
    assert ev(p,'state==="playing"&&isAshline()&&mode===GUN_RUN&&player.primary===0&&player.hp&&afterDark.value')
    snap(p,out,'gun-night')
    p.keyboard.down('Tab');p.wait_for_timeout(340)
    snap(p,out,'scores')
    p.keyboard.up('Tab')
    p.keyboard.press('p');p.click('#endrun')
    p.click('[data-mode="0"]')
    assert ev(p,'selection.site===DISTRICT')
    p.click('#day')
    p.click('#deploy');p.wait_for_timeout(700)
    assert ev(p,'mode===RESCUE&&!isAshline()&&player.primary===2&&afterDark.value===0')
    snap(p,out,'clinic')
    p.keyboard.press('p');p.click('#endrun')
    print('Map switches, day/night, scores, loadout limits and persisted kit passed.')
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--height',type=int,default=720)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--source',type=Path,default=ROOT/'index.html')
    parser.add_argument('--only',choices=['screens','checks','bench','pilot','art'])
    parser.add_argument('--views',nargs='+')
    parser.add_argument('--weapon',type=int,default=2)
    parser.add_argument('--secondary',type=int,default=0)
    parser.add_argument('--cmd')
    args=parser.parse_args()
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        browser,p,errors=open_game(pw,folder,args.height,args.source)
        try:
            if args.views:
                args.out.mkdir(parents=True,exist_ok=True)
                data=ev(p,'fieldFrames('+json.dumps(args.views)+','+str(args.weapon)+','+str(args.secondary)+')')
                for name,item in data.items():
                    print(name,*item['stats'])
                    (args.out/(name+'.jpg')).write_bytes(base64.b64decode(item['frame'].split(',')[1]))
                assert not errors,errors[:3]
                return
            if args.cmd:
                print(ev(p,args.cmd))
                snap(p,args.out,'command')
                return
            if args.only in (None,'screens'):screens(p,args.out)
            if args.only in (None,'checks') and ev(p,"typeof checkField==='function'"):
                print('Field tests',ev(p,'checkField()'))
                print('Pressure',ev(p,Path(__file__).with_name('pressure.js').read_text()+'\ncheckPressure()'))
            if args.only=='bench':print('Benchmark',ev(p,'benchField()'))
            if args.only=='pilot':print('Pilot',ev(p,Path(__file__).with_name('fieldPilot.js').read_text()+'\npilotField()'))
            if args.only=='art':
                args.out.mkdir(exist_ok=True,parents=True)
                for name,shot in ev(p,'artField()').items():
                    # Half the bytes of what the browser writes, at the size the title needs.
                    picture=Image.open(io.BytesIO(base64.b64decode(shot.split(',')[1]))).convert('RGB')
                    dims=(1440,810) if name.startswith('coast-') else (1680,945)
                    picture.resize(dims,Image.LANCZOS).save(args.out/(name+'.webp'),quality=82,method=6)
            assert not errors,errors[:3]
        finally:
            if errors:print(errors[:3])
            browser.close()
if __name__=='__main__':main()
