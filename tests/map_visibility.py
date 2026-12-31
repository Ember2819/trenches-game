"""Compare static map geometry before the lens pass, in both lighting conditions.

Run after building, e.g. python tests/map_visibility.py dust
"""
import argparse
from pathlib import Path
from field import ROOT, TemporaryDirectory, ev, open_game, sync_playwright

DRIVER = """
renderer.setAnimationLoop(null);_muted=_inStep=true;
// The motes otherwise move on wall time, even when the game clock is stopped.
for(const m of scene.children)if(m.isPoints&&m.material.uniforms?.motes)m.onBeforeRender=()=>{};
window.compareScene=(aboard,dark)=>{
  releaseButtons();_seed=5;
  chooseOperation(aboard?BOARDING:RESCUE,aboard?COAST:DISTRICT);
  setDeployment(dark);reset();state='playing';
  if(aboard){
    while(score<26&&state==='playing'){
      for(const a of squad)if(a.active!==false)a.hp=100;
      update(STEP);
    }
    if(coast.flying())throw Error('Boarding failed');
  }else for(let i=0;i<98;i++)update(STEP);
  for(const a of actors)a.active=a.model.root.visible=false;
  const {width:w,height:h}=target,A=new Uint8Array(w*h*4),B=new Uint8Array(A.length);
  const shots=aboard?[
    [0,25],[6,20],[-8.28,10],[0,2],[2.4,-1.5],[.13,-6.2],[-1.22,-8.5],[4.59,-10.48],[.2,-14.7],
    [-4.4,-13.2],[-4,-18],[3.1,-13.7],[4.2,-18.66],[.5,-20.4],[-8.42,-20.3],[8.23,-20.2],[-3.15,-23.4],
    [.1,-26.1],[4.55,-24.9],[-8,-27.42],[0,-27.5],[5.31,-8.9],[0,-11.6],[3,-2,0,8],[0,25,0,7]
  ]:[
    [0,22],[1,16],[0,9],[-2.99,5.62],[8,7],[-7,3.2],[1.67,-1],[-8.2,-6],[1.2,-7.26],
    ...[1,2,3,4].flatMap(l=>[[1.24,.6,l],[.7,9.56,l],[-7,4.72,l],[8.67,-1.5,l],[-1.4,-9.73,l]])
  ];
  // The ship's full colour pass varies by a few pixels even on back-to-back
  // identical frames. Isolate the static faces and compare their normals.
  const ship=scene.getObjectByName('Sunbird'),surface=new THREE.MeshNormalMaterial();
  function render(pixels){
    if(aboard){
      const cape=ship.parent,prev=scene.overrideMaterial,bg=scene.background;
      const hidden=[...scene.children.filter(m=>m!==cape&&m.visible),...cape.children.filter(m=>m!==ship&&m.visible)];
      for(const m of hidden)m.visible=false;
      scene.overrideMaterial=surface;scene.background=null;
      renderer.info.reset();renderer.setRenderTarget(target);renderer.clear();
      renderer.render(scene,camera);renderer.setRenderTarget(null);
      scene.overrideMaterial=prev;scene.background=bg;
      for(const m of hidden)m.visible=true;
    }else renderLayers();
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    return renderer.info.render.triangles;
  }
  let pre=0,post=0,probes=0,peak=0;
  for(const [X,Z,floor=0,Y=0] of shots){
    if(floor!==level)enter(floor);
    const {x,z}=Y?{x:X,z:Z}:plan.snap({x:X,z:Z});
    const meshes=aboard?ship.children:[...map.storeys[level].children,...map.district.children];
    const rows=meshes.filter(m=>m.userData.cut).map(m=>[m,m.userData.cut]);
    for(let i=0;i<3;i++){
      const yaw=6.283*i/3+((probes*17)%7)*.124,pitch=Y?-.44:i?.14:-.28;
      Object.assign(player,{x,z,yaw,pitch,y:Y,ads:0,crouch:0});rememberPose(player);
      draw(.023,1);weapons.visible=false;
      if(renderer.shadowMap.needsUpdate){renderLayers();draw(.023,1);weapons.visible=false}
      post+=render(A);
      for(const [m,c] of rows){
        // Dust Veil restores at the end of each render. Cape Sira normally
        // restores on the next game tick, so do that here without advancing.
        if(aboard){m.visible=true;m.geometry.setIndex(c.index);m.geometry.setDrawRange(0,Infinity)}
        else if(m.geometry.index!==c.index||m.geometry.drawRange.count!==Infinity)throw Error('Leaked range '+m.name);
        m.userData.cut=null;
      }
      pre+=render(B);
      for(const [m,c] of rows)m.userData.cut=c;
      for(let j=0;j<A.length;j+=4){
        const d=Math.max(Math.abs(A[j]-B[j]),Math.abs(A[j+1]-B[j+1]),Math.abs(A[j+2]-B[j+2]));
        if(d>2)throw Error('Changed pixel '+JSON.stringify({x,z,level,yaw,pitch,d,pixel:j>>2}));
        peak=Math.max(peak,d);
      }
      probes++;
    }
  }
  surface.dispose();
  if(!(post>0&&post<.98*pre))throw Error('Expected a visible map with fewer triangles');
  return {probes,pixels:w*h*probes,peak,saved:+(1-post/pre).toFixed(3)};
};
true
"""

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('site', choices=['dust','ash','coast','metro','rig','pass'])
parser.add_argument('--source', type=Path, default=ROOT/'index.html')
args = parser.parse_args()
site = args.site
with TemporaryDirectory() as folder, sync_playwright() as pw:
    browser, page, errors = open_game(pw, folder, 360, args.source)
    try:
        if site == 'ash':
            print(ev(page, (ROOT/'tests/visibility.js').read_text() + '\ncheckFieldVisibility()'))
        elif site in ('metro','rig','pass'):
            ev(page, (ROOT/'tests/arenaVisibility.js').read_text() + '\nwindow.compareArena=compareArena;true')
            for dark in ([1] if site=='pass' else [0,1]):
                print(site, dark, ev(page, f'compareArena({site.upper()},{dark})'))
        else:
            ev(page, DRIVER)
            for dark in (0, 1):
                print(site, dark, ev(page, f'compareScene({int(site=="coast")},{dark})'))
        assert not errors, errors[:3]
    finally:
        browser.close()
