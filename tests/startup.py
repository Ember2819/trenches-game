"""Check offline warmup, first shots and WebGL recovery without running a live mission."""
import argparse
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

# Insert into a private copy. Step only the frames we need so a slower GPU
# cannot change the mission state while the test is examining the renderer.
SITES = ('district','ashline','coast','metro','rig','pass')
PROBE = """
const gl=renderer.getContext();
window.lose=()=>{
  const ext=gl.getExtension('WEBGL_lose_context');
  window.restore=()=>ext.restoreContext();
  ext.loseContext();
};
window.snapshot=()=>({
  state,score,level,shots,hp:player.hp,mag:player.mag,seed:_seed,
  site:locations[theatre].id,night:afterDark.value,
  terrain:inArena()?arenas.active.root.visible&&map.floors[0]===arenas.active.floor&&sky.visible===onPass():true,
  programs:renderer.info.programs.length,meshes:renderer.info.memory.geometries,
  textures:renderer.info.memory.textures
});
window.testFrame=frame;
window.advance=()=>{if(theatre===DISTRICT)enter(2);score=93.5;player.hp=72;draw(1/60,1);renderLayers()};
window.fireShots=()=>{
  if(battle.convoy.riding()){
    _held.set('KeyW','w');
    while(score<6.97)update(STEP);
    _held.clear();
  }
  for(let i=0;i<2;i++){
    if(i)stow(player);
    shoot();draw(1/60,1);renderLayers();
  }
  return gl.getError();
};
window.startup=performance.now();
"""

def check(page, target, interrupt, site, night, choose):
    night=night or site=='pass'
    if choose:
        # Submit menu actions from a browser frame between loading stages.
        # A single synchronous build would defer the frame until after reset.
        page.add_init_script("""
            window.phases=[];
            const watch=new MutationObserver(()=>{
              const button=document.getElementById('deploy'),name=button?.dataset.phase;
              if(!name||phases.at(-1)===name)return;
              phases.push(name);
              if(phases.length===2)requestAnimationFrame(()=>{
                window.changedWhileLoading=button.disabled&&!!button.dataset.phase;
                document.querySelector('[data-site="SITE"]').click();
                document.getElementById('TIME').click();
                watch.disconnect();
              });
            });
            watch.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-phase']});
        """.replace('SITE',str(SITES.index(site))).replace('TIME','night' if night else 'day'))
    params=f'#seed=1&map={site}&night={int(night)}' if not choose else f'#seed=1&night={int(not night)}'
    page.goto(target.as_uri()+params)
    if interrupt:
        page.wait_for_function('window.interrupted')
        assert page.is_disabled('#deploy')
        page.evaluate('restore()')
    page.wait_for_function('window.startup')
    if choose:
        assert page.evaluate('!!window.changedWhileLoading'),page.evaluate('window.phases')
        assert not page.locator('#deploy').get_attribute('data-phase')
    ready = page.evaluate('snapshot()')
    print('Ready after %.0f ms' % page.evaluate('startup'), ready)
    assert ready['programs'] and ready['meshes'] and ready['textures']
    assert ready['site']==site and ready['terrain'] and ready['night']==night
    page.click('#deploy')
    assert page.evaluate('fireShots()') == 0
    page.evaluate('advance()')
    live = page.evaluate('snapshot()')
    assert live['programs'] == ready['programs'] and live['shots'] == 2

    page.evaluate('lose()')
    page.wait_for_function("snapshot().state==='paused'")
    assert page.is_disabled('#resume')
    page.keyboard.press('p')
    page.evaluate('testFrame()')
    assert page.evaluate('snapshot().state') == 'paused'
    page.evaluate('restore()')
    page.wait_for_function("!document.getElementById('resume').disabled")
    recovered = page.evaluate('snapshot()')
    print('Restored', recovered)
    for key in ('score','level','shots','hp','mag','seed','programs','site','terrain','night'):
        assert live[key] == recovered[key], key
    assert recovered['state'] == 'paused' and recovered['textures'] == ready['textures']
    page.click('#resume')
    assert page.evaluate('fireShots()') == 0
    resumed = page.evaluate('snapshot()')
    assert resumed['programs'] == ready['programs'] and resumed['shots'] == 4

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
    parser.add_argument('--angle', default='gl-egl')
    parser.add_argument('--map', choices=SITES, default='district')
    parser.add_argument('--night', action='store_true')
    parser.add_argument('--choose', action='store_true', help='select the location and lighting during loading')
    parser.add_argument('--interrupt', action='store_true', help='also force context loss during shader compilation')
    args = parser.parse_args()
    html = args.source.read_text()
    marker = 'renderer.setAnimationLoop(frame);'
    assert html.count(marker) == 1
    html = html.replace(marker, PROBE)
    if args.interrupt:
        marker = 'await Promise.all(compiling);'
        assert html.count(marker) == 1
        html = html.replace(marker, """
          if(!window.interrupted){
            const ext=gl.getExtension('WEBGL_lose_context');
            canvas.addEventListener('webglcontextlost',()=>window.interrupted=true,{once:true});
            window.restore=()=>ext.restoreContext();
            ext.loseContext();
          }
        """ + marker)
    flags = ['--no-first-run','--mute-audio']
    if args.angle != 'default':
        flags.append('--use-angle='+args.angle)
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        target = Path(temp)/'trenches'/'index.html'
        target.parent.mkdir()
        if '<script src="../three.min.js">' in html:
            shutil.copyfile(args.source.parent.parent/'three.min.js',target.parent.parent/'three.min.js')
        target.write_text(html)
        del html
        exe = shutil.which('google-chrome-stable') or shutil.which('chromium')
        browser = pw.chromium.launch(headless=True,executable_path=exe,args=flags)
        try:
            page = browser.new_page(viewport={'width':800,'height':450})
            errors = []
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
            check(page,target,args.interrupt,args.map,args.night,args.choose)
            assert not errors, errors
        finally:
            browser.close()

if __name__ == '__main__':
    main()
