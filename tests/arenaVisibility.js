// Freeze particles and camera, then compare both paths through the actual
// site materials. A run removed for one view must be back for the next.
function compareArena(site,dark){
  renderer.setAnimationLoop(null);_muted=_inStep=true;
  releaseButtons();_seed=47;chooseOperation(site===PASS?AMBUSH:BREAKTHROUGH,site);
  setDeployment(dark);reset();state='playing';elapsed=2;
  for(const a of actors)a.active=a.model.root.visible=false;
  const {width:w,height:h}=target,A=new Uint8Array(w*h*4),B=new Uint8Array(A.length);
  const {root,slices,floor,visibility}=arenas.active;
  const poses=[...floor.starts,...floor.spawns,...floor.sites,
    ...(site===PASS?[[convoyRun.truck,19,convoyRun.bed,.2],[convoyRun.truck,20,convoyRun.bed,3.9],
      [-3,14,0,4.8],[-12,-4],[12,13],[5,-11],[11,-9,7],[0,5,12]]:
      site===RIG?[[-3,19],[0,1.45],[6,-11],[0,-18],[-10,-2],[-4,7,8],[13,10,8]]:
      [[-.5,2],[0,-7],[0,5],[-1.74,7.5],[2,-3],[5.73,3],[8.24,0],[.12,8,3.2]])];
  const show=new Set(slices);
  for(const m of root.children)if(!show.has(m))m.visible=false;
  for(const m of scene.children)if(m!==root&&m!==floor.scenery.root&&!m.isLight)m.visible=false;
  function render(data,clip){
    renderer.setRenderTarget(target);renderer.clear();renderer.info.reset();
    if(clip)visibility.begin(camera);
    try{
      scenery.update(viewVolume,clip?visibility.clear:null);
      renderer.render(scene,camera);
    }finally{if(clip)visibility.end()}
    renderer.readRenderTargetPixels(target,0,0,w,h,data);
    renderer.setRenderTarget(null);
    return renderer.info.render.triangles;
  }
  let pre=0,post=0,peak=0,probes=0;
  for(const [X,Z,Y=0,t=21.37] of poses){
    const {x,z}=Y||t<5?{x:X,z:Z}:plan.snap({x:X,z:Z});
    score=t;
    for(let i=0;i<3;i++){
      const yaw=Math.PI*2*i/3+(probes%9)*.39,pitch=Y>2?-.6:i?.13:-.23;
      Object.assign(player,{x,z,yaw,pitch,y:Y,ads:0,crouch:0});rememberPose(player);
      draw(.023,1);weapons.visible=false;
      // A shot inside a moving truck is normally constrained by the ride.
      // Look in every direction here, including past the tailgate.
      camera.position.set(x,Y+1.55,z);camera.rotation.set(pitch,yaw,0,'YXZ');
      camera.updateMatrixWorld();
      viewVolume.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(renderer.shadowMap.needsUpdate)render(B,false);
      post+=render(A,true);
      for(const m of slices){
        const c=m.userData.cut;
        if(!m.visible||c&&(m.geometry.index!==c.index||m.geometry.drawRange.count!==Infinity))
          throw Error('Leaked visibility or range '+m.name);
      }
      pre+=render(B,false);
      for(let j=0;j<A.length;j+=4){
        const d=Math.max(Math.abs(A[j]-B[j]),Math.abs(A[j+1]-B[j+1]),Math.abs(A[j+2]-B[j+2]));
        if(d>2)throw Error('Changed pixel '+JSON.stringify({x,z,Y,t,yaw,pitch,d,pixel:j>>2,probes}));
        peak=Math.max(peak,d);
      }
      probes++;
    }
  }
  for(const m of root.children)m.visible=true;
  if(!(post>0&&post<.98*pre))throw Error('Expected a visible map with fewer triangles');
  return {probes,pixels:w*h*probes,peak,saved:+(1-post/pre).toFixed(3)};
}
