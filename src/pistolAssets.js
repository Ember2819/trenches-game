// The meshes are baked offline by tools/bake-sidearm.py and tools/bake-eagle.py.
// Inflate both alongside the finish maps and share the microdetail textures.
const pistolData={},eagleData={};
const pistolReady=(async()=>{
  function unpack(encoded){
    const packed=unpackCharacterBytes(encoded);
    return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  }
  const [buffer,eagle,marks,channels,labels]=await Promise.all([
    unpack('@@asset(sidearm.bin)'),unpack('@@asset(eagle.bin)'),decodeWebp('@@asset(eagle-marks.webp)'),
    decodeWebp('@@asset(pistol-metal.webp)'),decodeWebp('@@asset(pistol-marks.webp)',true)]);
  const T=THREE,side=channels.width/2;
  const sheet=document.createElement('canvas');sheet.width=sheet.height=channels.width;
  const ctx=sheet.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(channels,0,0);
  channels.close();
  const src=ctx.getImageData(0,0,side*2,side*2).data;
  const surface=new Uint8Array(side*side*4),gradient=new Uint8ClampedArray(surface.length);
  // Keep the channels independent when rebuilding the surface derivatives.
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(y*side+x),j=4*(y*side*2+x),row=side*4;
    surface[i]=src[j];surface[i+1]=src[j+row];
    surface[i+2]=src[j+row*side*2];surface[i+3]=src[j+row*side*2+row];
  }
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(y*side+x),r=4*(y*side+(x+1)%side),u=4*((y+1)%side*side+x);
    gradient[i]=127.5+2.6*(surface[r+2]-surface[i+2]);
    gradient[i+1]=127.5+2.6*(surface[u+2]-surface[i+2]);
    gradient[i+2]=127.5+1.498*(surface[r+1]-surface[i+1]);
    gradient[i+3]=127.5+1.498*(surface[u+1]-surface[i+1]);
  }
  const texture=data=>{
    const t=new T.DataTexture(data,side,side);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
    return t;
  };
  pistolData.detail=texture(surface);pistolData.slopes=texture(new Uint8Array(gradient.buffer));
  pistolData.letters=new T.Texture(labels);pistolData.letters.needsUpdate=true;
  pistolData.letters.colorSpace=T.SRGBColorSpace;pistolData.letters.anisotropy=4;
  eagleData.stamp=new T.Texture(marks);
  eagleData.stamp.needsUpdate=true;eagleData.stamp.anisotropy=4;
  decodePistol(pistolData,buffer);
  decodePistol(eagleData,eagle);
})();
function decodePistol(data,buffer){
  const T=THREE;
  let offset=0;
  function take(Type,n){
    const view=new Type(buffer,offset,n);offset+=n*Type.BYTES_PER_ELEMENT;return view;
  }
  const length=take(Uint16Array,1)[0];
  const {groups,anchors,parts}=JSON.parse(new TextDecoder().decode(take(Uint8Array,length)));
  data.nodes=groups.map(([name,at])=>{
    const group=new T.Group();group.name=name;group.position.fromArray(at);return group;
  });
  data.anchors={};
  for(const [name,xyz] of Object.entries(anchors))data.anchors[name]=new T.Vector3(...xyz);
  function floats(n,denom){
    const input=take(Int16Array,n),out=new Float32Array(n);
    for(let i=0;i<n;i++)out[i]=input[i]/denom;
    return out;
  }
  data.parts=parts.map(([parent,name,kind,n,indices])=>{
    const g=new T.BufferGeometry(),attr=(key,data,size,norm=false)=>g.setAttribute(key,new T.BufferAttribute(data,size,norm));
    attr('position',floats(n*3,128),3);
    attr('normal',take(Int16Array,n*3),3,true);
    if(kind!==2)attr('uv',floats(n*2,kind===1?32767:128),2);
    g.setIndex(new T.BufferAttribute(take(Uint16Array,indices),1));
    if(kind!==1){
      const color=take(Uint8Array,n*3),out=new Float32Array(n*3);
      for(let i=0;i<out.length;i++)out[i]=color[i]*color[i]/65025;
      attr('color',out,3);
    }
    if(kind===0)attr('coat',take(Uint8Array,n*4),4,true);
    offset+=(offset&1);
    return {parent,name,kind,g};
  });
}
function makeSidearm(){
  const T=THREE,{detail,slopes,letters,parts,anchors}=pistolData;
  // The armory and the equipped weapon need independent pose nodes.
  const nodes=pistolData.nodes.map(o=>o.clone(false));
  const [root,slide,mag,trigger,barrel]=nodes;
  const {axis,well}=anchors;
  /*@@include(pistolFinish.js)*/
  const materials=[material,new T.MeshPhongMaterial({map:letters,transparent:true,depthWrite:false,
    specular:0x222222,shininess:12,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    new T.MeshBasicMaterial({vertexColors:true})];
  root.add(slide,mag,trigger,barrel);
  for(const {parent,name,g,kind} of parts){
    const mesh=new T.Mesh(g,materials[kind]);mesh.name=name;nodes[parent].add(mesh);
  }
  mag.userData={rest:well.clone(),axis:axis.clone()};
  const stroke=46;
  function update(travel,press){
    // A brief locked stroke and then the barrel tilts while the slide
    // travels the remaining distance. The frame stays in the firing grasp.
    const angle=.026*THREE.MathUtils.smoothstep(travel,.02,.16);
    slide.position.z=stroke*travel;
    barrel.position.set(0,-.3*angle/.026-178*Math.sin(angle),Math.min(3.2,stroke*travel));
    barrel.rotation.x=angle;
    trigger.rotation.x=-.24*press;
  }
  return {root,slide,mag,trigger,update,stroke,...anchors};
}
/*@@include(eagle.js)*/
