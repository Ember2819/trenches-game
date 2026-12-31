// A single deployable radio. Dimensions below are millimetres, with +Z
// facing the carry handle. Only the whip and its fabric extend above the lid.
function createSignalGear(root){
  const T=THREE,{sin,cos,PI}=Math,tau=PI*2;
  let seed=0x729b1;
  function roll(){
    seed=Math.imul(seed,1664525)+1013904223|0;
    return (seed>>>0)/4294967296;
  }
  /*@@include(relayArt.js)*/
  const map=relayAtlas(),color=new T.Color(),markings=[];
  function batch(){return {pos:[],rgb:[],uv:[],idx:[],letters:[]}}
  const body=batch(),light=batch(),cloth=batch();
  const trim=[];
  let part=body;
  // Tiny fittings use the same vertices and material as the case, with
  // their indices at the end so a single range change drops them at range.
  function detail(fn){
    const main=body.idx;
    body.idx=trim;fn();body.idx=main;
  }
  function vertex([x,y,z],c,k,u,v){
    const i=part.pos.length/3;
    color.setHex(c);
    part.pos.push(.001*x,.001*y,.001*z);
    part.rgb.push(color.r*k,color.g*k,color.b*k);
    part.uv.push(u/1024,1-v/1024);
    if(u>512)part.letters.push([i,1-v/1024]);
    return i;
  }
  function face(a,b,c,d,paint,patch,shade=1){
    // Vary the crop and texel density with the size of the face. Edge
    // returns pick up different scratches from the outer panels.
    if(!patch){
      const w=Math.min(488,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*1.4);
      const h=Math.min(284,Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2])*1.4);
      patch=[8+roll()*(494-w),8+roll()*(290-h),w,h];
    }
    const [x,y,w,h]=patch;
    const i=vertex(a,paint,shade,x,y+h);
    vertex(b,paint,shade,x+w,y+h);vertex(c,paint,1,x+w,y);vertex(d,paint,1,x,y);
    part.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Hard edges between moulding faces, soft variations along each bevel.
  function slab(x,y,z,w,h,d,c,cut=0,bevel=0,patch){
    const ring=(Y,b)=>{
      const l=x-w/2+b,r=x+w/2-b,f=z+d/2-b,t=z-d/2+b,k=Math.max(0,cut-.56*b);
      return cut?[[l+k,Y,f],[r-k,Y,f],[r,Y,f-k],[r,Y,t+k],[r-k,Y,t],[l+k,Y,t],[l,Y,t+k],[l,Y,f-k]]:
        [[l,Y,f],[r,Y,f],[r,Y,t],[l,Y,t]];
    };
    const bottom=ring(y,0),rim=ring(y+h-bevel,0),top=bevel?ring(y+h,bevel):rim;
    const n=top.length;
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      face(bottom[i],bottom[j],rim[j],rim[i],c,undefined,.52+roll()*.24);
      if(bevel)face(rim[i],rim[j],top[j],top[i],c,undefined,1.15+roll()*.35);
    }
    if(!cut)face(...top,c,patch);
    else{
      const start=part.pos.length/3;
      for(const p of top)vertex(p,c,.9+roll()*.14,256+474*(p[0]-x)/w,153+275*(p[2]-z)/d);
      for(let i=2;i<n;i++)part.idx.push(start,start+i-1,start+i);
    }
    // Most pieces sit flush on a larger surface. Only the base and the
    // overhanging plates need an underside.
    if(y<=18||y>228||d>440){
      const start=part.pos.length/3;
      for(const p of bottom)vertex(p,c,.44,14,32);
      for(let i=2;i<n;i++)part.idx.push(start,start+i,start+i-1);
    }
  }
  function cylinder(x,y,z,r,h,c,n=10,top=r){
    const start=part.pos.length/3,lens=part===light;
    for(let i=0;i<n;i++){
      const a=tau*i/n,u=sin(a),v=cos(a);
      vertex([x+r*u,y,z+r*v],c,.72,256+101*u,lens?1016:180+52*v);
      vertex([x+top*u,y+h,z+top*v],c,1,256+101*u,lens?908:89+52*v);
      const j=start+2*i,k=start+2*((i+1)%n);
      part.idx.push(j,k,k+1,j,k+1,j+1);
    }
    const cap=part.pos.length/3;
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      vertex([x+top*sin(a),y+h,z+top*cos(a)],c,1,256+80*sin(a),lens?912:136+80*cos(a));
      if(i>1)part.idx.push(cap,cap+i-1,cap+i);
    }
  }
  function wire(path,r,c,steps=path.length*2){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    curve.arcLengthDivisions=Math.max(steps*2,16);
    const tube=new T.TubeGeometry(curve,steps,r,5,false),p=tube.attributes.position;
    const start=part.pos.length/3;
    for(let i=0;i<p.count;i++){
      vertex([p.getX(i),p.getY(i),p.getZ(i)],c,1,31+i%6*67,35+230*i/p.count);
    }
    for(const i of tube.index.array)part.idx.push(start+i);
    tube.dispose();
  }
  function assemble(b,material,name){
    const g=new T.BufferGeometry();
    for(const [key,arr,size] of [['position',b.pos,3],['uv',b.uv,2],['color',b.rgb,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
    g.setIndex(b.idx);g.computeVertexNormals();
    if(b.letters.length)markings.push([g.attributes.uv,b.letters]);
    b.idx=b.rgb=b.uv=b.pos=null;
    const mesh=new T.Mesh(g,material);
    mesh.name=name;mesh.receiveShadow=true;root.add(mesh);
    return mesh;
  }
  const rubber=0x282b29,iron=0x51544e,alloy=0xb4af9c,plastic=0x393e3a;
  const olive=0x797a5d,rib=0x8b8867,brass=0xc3a15f,orange=0xf36422,creamTape=0xe9dcbc;
  const flag=[518,10,500,320],label=[624,26,288,288],lens=[8,908,496,108];
  const poleX=-304,poleZ=-151;
  /*@@include(relayArtCase.js)*/

  // The whip is clamped into a spring base and sleeved at the joints.
  function mast(y,r,h,c,end=r){cylinder(poleX,y,poleZ,r,h,c,8,end)}
  mast(171,39,17,rubber,35);mast(188,30,17,alloy,25);mast(205,24,24,iron);
  mast(227,15,98,rubber,12);
  detail(()=>{
    for(let i=0;i<8;i++)mast(232+i*10,19-i*.4,5,i%3?iron:0x777871);
  });
  mast(315,17,25,iron,14);mast(340,12,476,plastic,10);
  mast(810,14,42,rubber,12);mast(843,13,9,alloy);
  mast(852,9,1000,iron,7);
  for(const y of [360,1258]){
    const r=y>900?10:13;
    mast(y,r,13,creamTape);mast(y+22,r,13,orange);
  }
  for(const y of [1366,1786]){
    mast(y-12,14,24,rubber);mast(y-4,15,9,alloy);
    slab(poleX+16,y-8,poleZ,32,16,11,iron,3);
  }
  mast(1814,11,16,plastic,23);mast(1830,24,8,rubber);
  mast(1859,23,3,iron);mast(1883,24,10,plastic,19);
  const shellCount=body.idx.length;
  body.idx=body.idx.concat(trim);
  const caseMesh=assemble(body,new T.MeshPhongMaterial({
    map,vertexColors:true,specular:0x191a16,shininess:17
  }),'Field set and whip');
  caseMesh.castShadow=true;
  caseMesh.onBeforeRender=(_renderer,_scene,view)=>{
    const a=view.matrixWorld.elements,b=caseMesh.matrixWorld.elements;
    const d2=(a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2;
    const g=caseMesh.geometry;
    g.setDrawRange(0,d2>49?shellCount:g.index.count);
  };

  // A pair of stacked lenses sits just above the hoist. The pilot lights
  // and all ten meter segments share their material and index buffer.
  part=light;
  mast(1838,21,21,0x828580);mast(1862,21,21,0x828580);
  cylinder(57,201,-4,13,6,0x999993,12,11);
  for(const x of [-143,143])for(const z of [-248,248])slab(x,122,z,31,12,6,0x999993,0,0,lens);
  const fixed=light.idx.length;
  for(let i=0;i<10;i++){
    const x=-168+i*16;
    face([x,202,11],[x+12,202,11],[x+12,202,1],[x,202,1],0x9a9786,lens);
  }
  const lamps=assemble(light,new T.MeshLambertMaterial({
    color:0x373737,emissiveMap:map
  }),'Link indicators');

  // Duplicate the sheet with reversed winding and U coordinates. Both
  // approaches see upright type, and each face gathers its own room light.
  part=cloth;
  const nx=18,ny=6,stride=nx+1,count=stride*(ny+1);
  for(let side=0;side<2;side++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny;
    const k=vertex([0,0,0],0xffffff,.81+.14*sin(u*14+v*3)+roll()*.075,
      flag[0]+flag[2]*(side?1-u:u),flag[1]+flag[3]*v);
    if(i&&j){
      const a=k-stride-1,b=k-1,d=k-stride;
      if(side)cloth.idx.push(a,d,k,a,k,b);
      else cloth.idx.push(a,b,k,a,k,d);
    }
  }
  const pennant=assemble(cloth,new T.MeshLambertMaterial({
    map,vertexColors:true,emissiveMap:map,emissive:0x524d44
  }),'Signal pennant');
  const fabric=pennant.geometry,points=fabric.attributes.position;
  points.setUsage(T.DynamicDrawUsage);fabric.attributes.normal.setUsage(T.DynamicDrawUsage);
  let lastWave=-Infinity;
  function flutter(t){
    if(Math.abs(t-lastWave)<1/30)return;
    lastWave=t;
    // The ends of the hoist stay bound. A shallow scallop between them,
    // and a deeper cut in the free end, give this a distinct silhouette.
    for(let j=0,k=0;j<=ny;j++)for(let i=0;i<=nx;i++,k++){
      const u=i/nx,v=j/ny,m=1-Math.abs(2*v-1),a=u*11+v*1.6-t*2.7;
      const x=poleX+18+650*u-94*m*u**6;
      const y=1806-460*v-u*(52-42*v+17*sin(a*.68))-37*u*(1-u);
      const z=poleZ+u*207+u*42*sin(a)+17*sin(u*17-v*3)*sin(PI*u);
      points.setXYZ(k,x*.001,y*.001,z*.001);
      points.setXYZ(k+count,x*.001,y*.001,z*.001);
    }
    points.needsUpdate=true;fabric.computeVertexNormals();
  }

  // A soft footprint under the feet closes the contact gap in the clinic,
  // where the roof can occlude all the directional light.
  const shadow=new T.PlaneGeometry(.84,.56,8,6);
  shadow.rotateX(-PI/2);shadow.translate(0,.003,0);
  const rgba=[],p=shadow.attributes.position;
  for(let i=0;i<p.count;i++){
    const edge=Math.max(Math.abs(p.getX(i))/.42,Math.abs(p.getZ(i))/.28);
    rgba.push(0,0,0,Math.min(.76,Math.max(0,1-edge)*3.5));
  }
  shadow.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const contact=new T.Mesh(shadow,new T.MeshLambertMaterial({
    vertexColors:true,transparent:true,depthWrite:false
  }));
  contact.name='Relay contact';contact.receiveShadow=true;root.add(contact);

  let site=0;
  function setSite(i){
    if(site===i)return;
    site=i;
    for(const [uv,letters] of markings){
      for(const [k,v] of letters)uv.setY(k,v-i*340/1024);
      uv.needsUpdate=true;
    }
  }
  function update(t,progress,threat,controlled){
    flutter(t);
    const phase=t*(threat?.96:controlled?.56:.73)+site*.29;
    const beat=phase-Math.floor(phase);
    const gap=threat?Math.min(beat,Math.abs(beat-.29),1-beat):Math.min(beat,1-beat);
    const pulse=Math.max(0,1-gap*7)**2;
    const lamp=lamps.material;
    lamp.emissive.setHex(threat?0xff3418:controlled?0x27f6cc:0xffa013);
    lamp.emissiveIntensity=controlled&&!threat?.82+.38*pulse:.51+1.15*pulse;
    lamps.geometry.setDrawRange(0,fixed+6*Math.round(progress*10));
  }
  update(0,0,false,false);
  /*@@include(recorder.js)*/
  return {setSite,update,createRecorder};
}
