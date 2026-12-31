// Keep entire dormant levels out of the warm draw. They stay in the
// scene graph for fast travel. In particular, context recovery after a
// tour should not upload every map the player visited in the session.
function primeDeployment(){
  const hidden=[],culled=[],view=new THREE.Group();
  function reveal(m){
    if(!m.visible){hidden.push(m);m.visible=true}
    if(m.frustumCulled){culled.push(m);m.frustumCulled=false}
  }
  for(const item of scene.children){
    if(!item.visible&&(item.userData.locationRoot||
        mode!==RESCUE&&(item===map.district||map.storeys.includes(item))))continue;
    // This is a non-owning view for compileAsync. The actual draw uses
    // the original scene with its lights, fog, parents and transforms.
    view.children.push(item);
    item.traverse(reveal);
  }
  weapons.traverse(reveal);
  function restore(){
    for(const m of hidden)m.visible=false;
    for(const m of culled)m.frustumCulled=true;
  }
  return {view,restore};
}
