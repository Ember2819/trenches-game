// Run through tests/field.py --cmd "$(cat tests/airframe.js)" on a local build.
// Use real coast setup including the second installation of the shadow hooks.
(()=>{
  renderer.setAnimationLoop(null);_muted=_inStep=true;
  chooseOperation(BOARDING,COAST);reset();state='playing';draw(.016,1);
  const T=THREE,b=bird.root,world=new T.Scene(),normal=new T.MeshNormalMaterial();
  const meshes=['Airframe','Landing gear'].map(n=>b.getObjectByName(n));
  const w=256,h=144,target=new T.WebGLRenderTarget(w,h),cam=new T.PerspectiveCamera(68,w/h,.024,150);
  const full=new Uint8Array(4*w*h),trimmed=full.slice();
  let count=0,culled=0,total=0;
  function assert(ok,message){if(!ok)throw Error(message)}
  const before=renderer.getRenderTarget(),poses=[];
  for(const m of meshes){
    assert(!m.layers.isEnabled(1),'Duplicate aircraft shadow');
    const probe=new T.Mesh(m.geometry,normal);
    probe.matrixAutoUpdate=probe.frustumCulled=false;world.add(probe);poses.push(probe);
  }
  const render=bytes=>{
    renderer.setRenderTarget(target);renderer.clear();renderer.render(world,cam);
    renderer.readRenderTargetPixels(target,0,0,w,h,bytes);
  };
  function check(x,y,z,yaw,pitch){
    cam.position.set(x,y,z).applyMatrix4(b.matrixWorld);
    cam.rotation.set(pitch,yaw,0,'YXZ');cam.quaternion.premultiply(b.quaternion);cam.updateMatrixWorld();
    for(const [i,m] of meshes.entries()){
      const g=m.geometry;
      poses[i].matrix.copy(m.matrixWorld);poses[i].matrixWorldNeedsUpdate=true;
      m.onBeforeRender(renderer,world,cam,g);
      culled+=g.index.count-g.drawRange.count;total+=g.index.count;
      assert(g.drawRange.count%3===0&&g.drawRange.start+g.drawRange.count<=g.index.count,'Bad index span');
    }
    render(trimmed);
    for(const m of meshes)m.geometry.setDrawRange(0,Infinity);
    render(full);
    for(let i=0;i<full.length;i++)if(trimmed[i]!==full[i])
      throw Error('Culling changed a pixel at '+[x,y,z,yaw,pitch,i>>2]);
    count++;
  }
  try{
    for(const bank of [0,.31]){
      b.rotation.set(-bank*.5,bank*6,bank,'YXZ');b.updateMatrixWorld(true);
      for(const [x,y,z] of [[.627,2.123,-2.544],[-1.48,2.09,0],[1.48,1.82,.05],[.42,1.85,.08]]){
        for(const yaw of [0,1.21,1.571,2.5,3.14,-1.49,-.73])check(x,y,z,yaw,yaw===0?-.28:yaw>0?-.39:.25);
      }
    }
    assert(culled>total*.15,'Expected cropped airframe with live shadow hooks');
    // A launch and a second pilot must never steal each other's prop phase.
    const kit=rifle.droneKit,a=kit.copy(),c=kit.copy();
    kit.animate(a,{t:4,lift:1});
    const phase=a.discs.material.map.rotation;
    kit.animate(c,{t:5,lift:1});
    assert(a.discs.material.map.rotation===phase&&c.discs.material.map.rotation!==phase,'Shared prop phase');
    assert(a.discs.visible&&a.hubs.every(h=>!h.visible),'Blur and blades drawn together');
    kit.animate(a,{t:2.54,lift:1});
    assert(!a.discs.visible&&a.hubs.every(h=>h.visible),'Solid blades lost on relaunch');
    a.root.updateMatrixWorld(true);
    for(const pivot of [a.base,a.lid]){
      const lod=pivot.children.find(m=>m.isLOD);
      for(const [distance,level] of [[8,1],[5.8,1],[2,0],[5.8,0]]){
        lod.getWorldPosition(cam.position);cam.position.z+=distance;cam.updateMatrixWorld();
        lod.update(cam);
        assert(lod.getCurrentLevel()===level,'Case detail or hysteresis lost');
      }
    }
    return {views:count,pixels:w*h*count,culledFraction:culled/total};
  }finally{
    renderer.setRenderTarget(before);normal.dispose();target.dispose();
  }
})()
