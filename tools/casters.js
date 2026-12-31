// Render-model geometry only. Diffuse colour, skin influences, normals and
// UVs continue to come from the exact same buffers at both resolutions.
window.exportShadows=()=>{
  const records=new Map();
  function encode(data){
    const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
    let out='';
    for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(out);
  }
  function gather(root,close=false){
    root.traverse(m=>{
      if(!m.isMesh||!(close?m.castShadow:m.layers.isEnabled(1)))return;
      const g=m.geometry.shadowGeometry||m.geometry,id=casterKey(g);if(!id||records.has(id))return;
      const p=g.attributes.position,xyz=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){xyz[i*3]=p.getX(i);xyz[i*3+1]=p.getY(i);xyz[i*3+2]=p.getZ(i)}
      records.set(id,{id,close,name:m.name,skin:m.isSkinnedMesh===true,v:encode(xyz),idx:encode(Uint32Array.from(g.index.array))});
    });
  }
  gather(weapons,true);
  chooseOperation(RESCUE,DISTRICT);reset();state='playing';enter(3);
  for(const a of actors){
    if(a.kind==='hostage'){gather(a.model.root);continue}
    Object.assign(a,{hp:100,time:1,yaw:0,x:0,y:0,z:0,previousX:0,previousZ:0});
    for(let j=0;j<(a===allies[0]?ladder.length:1);j++){
      Object.assign(a,{weapon:+(j>=primaries.length),primary:j<primaries.length?j:0,secondary:Math.max(0,j-primaries.length)});
      for(const dist of [1,60]){
        camera.position.set(dist,1.4,0);
        a.model.root.position.set(0,0,0);a.model.update(.016,a);
        gather(a.model.root);
      }
    }
  }
  gather(scene.getObjectByName('Operator'));
  return Array.from(records.values());
};
