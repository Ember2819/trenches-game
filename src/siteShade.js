/*@@include(siteKey.js)*/
// Static contact light. The three sites share one filtered R8 texture.
// Coordinates are views of one immutable, prepacked array. The first
// texel is neutral, including for meshes added between lighting bakes.
function siteShading(bytes){
  const size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
  const table=JSON.parse(new TextDecoder().decode(bytes.subarray(4,size+4)));
  const base=bytes.byteOffset+4+size+(size%2);
  return slices=>{
    for(const mesh of slices){
      if(!siteReceiver(mesh))continue;
      const g=mesh.geometry,row=table[siteKey(mesh)],n=g.attributes.position.count;
      const found=row&&row[1]===n;
      if(!found)console.warn('Rebuild contact light for',mesh.name);
      const uv=found?new Uint16Array(bytes.buffer,base+row[0]*4,n*2):new Uint16Array(n*2);
      g.setAttribute('siteUV',new THREE.BufferAttribute(uv,2,true));
    }
  };
}
