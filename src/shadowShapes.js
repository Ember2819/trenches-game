/*@@include(casterKey.js)*/
// Switch only the index buffer during a depth pass. The skinned positions,
// reload motions and lit silhouettes are shared with the full model.
const casterShapes=new Map(),casterIndex=new WeakMap();
const casterReady=(async()=>{
  const compressed=unpackCharacterBytes('@@asset(casters.bin)');
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'));
  const raw=await new Response(stream).arrayBuffer(),view=new DataView(raw);
  let i=0;
  while(i<raw.byteLength){
    const id=view.getUint32(i,true),before=view.getUint32(i+4,true),n=view.getUint32(i+8,true);
    i+=12;
    casterShapes.set(id,{before,low:new THREE.BufferAttribute(new Uint16Array(raw,i,n),1)});
    i+=n*2;
  }
})();
function reduceShadow(g){
  const full=g.index;
  if(!full||full.count<900||g.groups.length)return;
  const shape=g.shadowGeometry||g,source=shape.index;
  let low=casterIndex.get(source);
  if(low===undefined){
    const item=casterShapes.get(casterKey(shape));
    low=item?.before===source.count?item.low:source;
    casterIndex.set(source,low);
  }
  if(low!==full){g.depthOriginal=full;g.index=low}
}
function restoreShadow(g){
  if(g.depthOriginal){g.index=g.depthOriginal;g.depthOriginal=null}
}
function fitShadowShapes(){
  const before=(_renderer,_object,_camera,_light,g)=>reduceShadow(g);
  const after=(_renderer,_object,_camera,_light,g)=>restoreShadow(g);
  weapons.traverse(m=>{
    if(!m.isMesh||!m.castShadow)return;
    m.onBeforeShadow=before;m.onAfterShadow=after;
  });
  const cast=(_renderer,world,camera,g)=>{
    if(world.overrideMaterial&&camera.layers.mask===2)reduceShadow(g);
  };
  const done=(_renderer,world,_camera,g)=>restoreShadow(g);
  scene.traverse(m=>{
    if(!m.isMesh||!m.layers.isEnabled(1))return;
    m.onBeforeRender=cast;m.onAfterRender=done;
  });
}
