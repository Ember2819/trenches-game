// Clip runs inside the three arena builders' spatial batches. Their collision
// triangles, deck reflections and shadow maps still use the full geometry.
function buildArenaVisibility({floor,slices}){
  const cuts=mapCuts(),hidden=[],tmp=new THREE.Box3(),screens=floor.occlusion;
  let moving=false;
  for(const m of slices){
    const g=m.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    if(g.attributes.gust){
      // Wind displaces the tips by up to 17 cm in either horizontal axis.
      g.boundingBox.expandByScalar(.2);
      cuts.prepare(m,32,.2);
    }else cuts.prepare(m,64);
  }
  function clear(b){
    return moving||screens.clear(b);
  }
  function visible(b,m){
    if(moving)b=tmp.copy(b).translate(m.position);
    return viewVolume.intersectsBox(b)&&clear(b);
  }
  function begin(cam){
    // On the approach the carrier, escort and road each have a different
    // translation. Do not project walls at their future stopping places.
    moving=onPass()&&score+evacuation<convoyRun.stop;
    if(!moving)screens.project(cam.position);
    for(const m of slices)if(m.visible&&(!visible(m.geometry.boundingBox,m)||!cuts.select(m,visible))){
      m.visible=false;hidden.push(m);
    }
  }
  function end(){
    cuts.restore();
    for(const m of hidden)m.visible=true;
    hidden.length=0;
  }
  return {begin,clear,end};
}
