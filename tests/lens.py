"""Compare lens shaders on the same rendered frames, at fixed 1280 x 720.

    python tests/lens.py /tmp/lens.json --record --source before.html
    python tests/lens.py /tmp/lens.json

Use builds with compatible lens uniforms. Run alone on the GPU. Only the
second run is timed. The first browser just exports the reference shader.
"""
import argparse
import json
from pathlib import Path
from statistics import median
from field import ROOT,TemporaryDirectory,sync_playwright,open_game,ev

COMPARE=r"""
async reference=>{
  renderer.setAnimationLoop(null);_muted=_inStep=true;releaseButtons();
  prefs.quality='720';resized();
  const gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!timer)throw Error('GPU timing unavailable');
  const mesh=display.children[0],current=mesh.material;
  const prior=new THREE.ShaderMaterial({...reference,uniforms:lens,depthTest:false,depthWrite:false});
  const drawPass=renderer.render,frame=()=>new Promise(requestAnimationFrame);
  const queue=[],results={};
  let samples;
  renderer.render=function(world,cam){
    if(world!==display)return drawPass.call(this,world,cam);
    const q=gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
    drawPass.call(this,world,cam);
    gl.endQuery(timer.TIME_ELAPSED_EXT);
    queue.push([q,samples]);
  };
  function poll(){
    if(gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('Disjoint GPU timer');
    while(queue.length&&gl.getQueryParameter(queue[0][0],gl.QUERY_RESULT_AVAILABLE)){
      const [q,list]=queue.shift();
      if(list)list.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
      gl.deleteQuery(q);
    }
  }
  // The same colour, depth and iris textures feed both readbacks.
  function pixels(material){
    mesh.material=material;drawPass.call(renderer,display,screenCam);
    const rgba=new Uint8Array(target.width*target.height*4);
    gl.readPixels(0,0,target.width,target.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    return rgba;
  }
  try{
    for(const [name,site,night,ads,nv,turn,gun] of [
      ['deck',RIG,false,0,0,0,0],['scope',RIG,false,1,0,0,2],
      ['turn',METRO,true,0,0,2.5,0],['phosphor',METRO,true,1,1,.34,0],
      ['switch',ASHLINE,true,.5,.52,-.7,0]
    ]){
      _seed=923;setDeployment(night);chooseOperation(BREAKTHROUGH,site);
      selection.primary=gun;reset();state='playing';
      score=elapsed=player.time=2.4;player.pitch=-.06;player.ads=ads;
      player.nv=!!nv;rememberPose(player);
      for(let i=0;i<14;i++)draw(.04,1);
      lens.night.value=nv;lens.shutter.value.setX(turn);
      if(name==='switch'){lens.flash.value=.4;lens.blood.value=.68;lens.wound.value.set(.24,.5,.8)}
      const before=[],after=[];
      // Draw only one lens per real frame. Reverse order on alternate pairs.
      for(let i=-8;i<64;i++){
        const old=(i&3)===0||(i&3)===3;
        mesh.material=old?prior:current;
        samples=i<0?null:old?before:after;
        renderLayers();poll();await frame();
      }
      const a=pixels(prior),b=pixels(current);
      let max=0,total=0,bright=0;
      for(let i=0;i<a.length;i++)if((i&3)!==3){
        const d=Math.abs(a[i]-b[i]);
        total+=d;max=Math.max(max,d);bright=Math.max(bright,b[i]);
      }
      if(bright<16)throw Error('Blank frame');
      results[name]={before,after,max,mean:total/(target.width*target.height*3)};
    }
    for(let i=0;queue.length&&i<60;i++){await frame();poll()}
    if(queue.length)throw Error('Missing timing results');
    return results;
  }finally{
    renderer.render=drawPass;mesh.material=current;prior.dispose();
  }
}
"""

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference',type=Path)
    parser.add_argument('--record',action='store_true')
    parser.add_argument('--source',type=Path,default=ROOT/'index.html')
    args=parser.parse_args()
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        browser,p,errors=open_game(pw,folder,720,args.source)
        try:
            if args.record:
                material=ev(p,"(({vertexShader,fragmentShader,defines})=>({vertexShader,fragmentShader,defines}))(display.children[0].material)")
                args.reference.write_text(json.dumps(material))
            else:
                ref=json.loads(args.reference.read_text())
                data=ev(p,'('+COMPARE+')('+json.dumps(ref)+')')
                for name,r in data.items():
                    a,b=r['before'],r['after']
                    gain=median(100*(1-y/x) for x,y in zip(a,b))
                    print(f"{name} median GPU ms {median(a):.3f} -> {median(b):.3f}, paired gain {gain:.1f}%, "
                          f"RGB mean absolute error {r['mean']:.6f}, peak {r['max']}")
                    assert r['mean']<.01 and r['max']<=3,name
            assert not errors,errors[:2]
        finally:
            browser.close()
