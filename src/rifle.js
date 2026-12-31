/*@@include(hands.js)*/
// The view model is built in millimetres and batched by moving part.
// The barrel points along -Z. The charging handle sits just aft of the origin.
function createRifle(scene,camera,setup={defer:fn=>fn()}) {
  const T=THREE, V=T.Vector3, PI=Math.PI, {sin,cos}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,p)=>a+(b-a)*p;
  const ease=(a,b,t)=>{const k=clamp((t-a)/(b-a)); return k*k*(3-2*k)};
  const group=(parent,x=0,y=0,z=0)=>{
    const a=new T.Group(); a.position.set(x,y,z); parent.add(a); return a;
  };
  const rig=group(scene), gun=group(rig);
  rig.scale.setScalar(.001);
  gun.name='Service carbine';
  // Adding an edge or wearing a cap must not change the next recoil impulse.
  const sequence=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=sequence(28591),shotVariation=sequence(2625697657);
  function tex(w,h,paint) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=2; return t;
  }
  // One opaque readback for both scans. Keep the finished 512 px tiles
  // separate so wrapping and mip generation never cross a material edge.
  function swatches(){
    const w=512,s=gearAtlas.width/2;
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=2*w;
    const ctx=sheet.getContext('2d',{alpha:false});
    for(let k=0;k<2;k++)ctx.drawImage(gearAtlas,k*s+2,2,s-4,s-4,0,k*w,w,w);
    const px=ctx.getImageData(0,0,w,2*w),data=px.data,row=new Float32Array(w);
    // A hard anodised coat has an even, blasted tooth. Take the long
    // machine lines out of the metal scan along each row. Its chips, hairline
    // scratches and fine grain are shorter than the window and survive.
    function swatch(y,contrast,lines){
      for(let j=y;j<y+w;j++){
        const at=j*w*4;let sum=0;
        for(let i=0;i<w;i++){const k=at+4*i;row[i]=data[k]*.26+data[k+1]*.6+data[k+2]*.14}
        for(let i=-24;i<=24;i++)sum+=row[i&w-1];
        for(let i=0;i<w;i++){
          const k=at+4*i,l=row[i],r=data[k],b=data[k+2];
          const c=202+(l-64-lines*(sum/49-64))*contrast;
          data[k]=c+(r-l)*2;data[k+1]=c;data[k+2]=c+(b-l)*2;
          sum+=row[i+25&w-1]-row[i-24&w-1];
        }
      }
      return tex(w,w,c=>c.putImageData(px,0,-y,0,y,w,w));
    }
    return [swatch(0,1.55,.94),swatch(w,1.25,0)];
  }
  const [metal,plastic]=swatches();
  const finish=(map,specular,shininess,polish,kind,tooth,cut)=>kitFinish(new T.MeshPhongMaterial({
    vertexColors:true,map,specular,shininess,bumpMap:map,bumpScale:tooth}),polish,kind,cut);
  const steel=finish(metal,0x767d81,34,.50,STEEL_PART,.09),poly=finish(plastic,0x37393a,15,.24,MOULDED,.22);
  const world=new T.HemisphereLight(0xf1f8ff,0xb0a192,1.7);
  const light=new T.DirectionalLight(0xfff5e9,2.45);
  light.position.set(-4,6,2);
  light.castShadow=!softwareRenderer;
  const rim=new T.DirectionalLight(0xd8eaff,1.4);
  rim.position.set(2,3,-4);
  const flare=new T.PointLight(0xff9e46,0,.9,1.5);
  scene.add(light,rim,world,flare);

  const black=0x252627,carbon=0x323232,gunmetal=0x444645,burnish=0x676962,
        recess=0x111112,rubber=0x22211f,tan=0x77705d,khaki=0x645f51,olive=0x4d4a41,sand=0x8b8571;
  const pos=new V(),normal=new V(),color=new T.Color(),q=new T.Quaternion(),e=new T.Euler();
  // Emit one mesh for each material of a rigid assembly.
  let parts=new Map();
  function add(g,col,x,y,z,rx=0,ry=0,rz=0,mat=steel) {
    const m=parts.get(mat)||{p:[],n:[],c:[],u:[],i:[]}; parts.set(mat,m);
    const attr=g.attributes, base=m.p.length/3;
    q.setFromEuler(e.set(rx,ry,rz)); color.set(col);
    // Lay the grain flat on each face before it is turned into place, and
    // unroll it around a cylinder. A single projection shears into streaks.
    const size=131,round=g.type==='CylinderGeometry',U=(x*.67+z)/size,W=(y+z*.31)/size;
    for(let i=0;i<attr.position.count;i++){
      pos.fromBufferAttribute(attr.position,i);
      normal.fromBufferAttribute(attr.normal,i);
      const nx=Math.abs(normal.x),ny=Math.abs(normal.y),nz=Math.abs(normal.z);
      let u=nx>ny&&nx>nz?pos.z:pos.x,v=ny>=nx&&ny>=nz?pos.z:pos.y;
      if(round&&ny<.8)u=attr.uv.getX(i)*2*PI*Math.hypot(attr.position.getX(0),attr.position.getZ(0));
      m.u.push(U+u/size,W+v/size);
      pos.applyQuaternion(q);normal.applyQuaternion(q);
      const X=x+pos.x,Y=y+pos.y,Z=z+pos.z;
      m.p.push(X,Y,Z);m.n.push(normal.x,normal.y,normal.z);
      const k=(attr.wear?.getX(i)??0)*(.022+rand()*.064);
      m.c.push(color.r+k,color.g+k,color.b+k*.92);
    }
    if(g.index) for(const i of g.index.array) m.i.push(base+i);
    else for(let i=0;i<attr.position.count;i++) m.i.push(base+i);
    g.dispose();
  }
  function finishPart(parent){
    for(const [material,m] of parts){
      const g=new T.BufferGeometry(); g.setIndex(m.i);
      for(const [name,key,size] of [['position','p',3],['normal','n',3],['color','c',3],['uv','u',2]])
        g.setAttribute(name,new T.Float32BufferAttribute(m[key],size));
      if(m.caster&&m.caster.count<m.i.length){
        // The shallow applied details share the housing's baked shadow.
        g.shadowGeometry={attributes:g.attributes,casterVertices:m.caster.vertices,
          index:new T.BufferAttribute(g.index.array.subarray(0,m.caster.count),1)};
      }
      parent.add(new T.Mesh(g,material));
    }
    parts=new Map();
  }
  // Shared bevel topology. Each corner contributes three face vertices
  // and three for the abraded trim. Only the dimensions vary between parts.
  const bevel=new T.BufferGeometry(),flat=new T.BoxGeometry(),signs=[],normals=[],faces=[];
  const unit=flat.attributes.position.array.slice();
  for(let i=0;i<48;i++)for(let j=0;j<3;j++){
    const sign=((i/3|0)&(1<<j))?1:-1;
    signs.push(sign);
    normals.push(i%3===j?sign:0);
  }
  function polygon(a,b,c,d){
    const point=i=>new V().fromArray(signs,3*i).addScaledVector(new V().fromArray(normals,3*i),.2);
    const A=point(a),B=point(b),C=point(c);
    const flip=B.sub(A).cross(C.sub(A)).dot(A)<0;
    if(flip)faces.push(a,c,b);else faces.push(a,b,c);
    if(d!==undefined)faces.push(a,flip?d:c,flip?c:d);
  }
  for(let i=0;i<8;i++){
    polygon(i*3+24,i*3+25,i*3+26);
    for(let j=0;j<3;j++){
      const a=(j+1)%3,b=(j+2)%3;
      if(!(i&(1<<j))){
        const p=24+i*3,r=24+(i|1<<j)*3;
        polygon(p+a,p+b,r+b,r+a);
      }
      if(i===0||i===(1<<j))polygon(i*3+j,(i|1<<a)*3+j,(i|1<<a|1<<b)*3+j,(i|1<<b)*3+j);
    }
  }
  bevel.setIndex(faces);
  bevel.setAttribute('position',new T.Float32BufferAttribute(signs,3));
  bevel.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  bevel.setAttribute('wear',new T.Float32BufferAttribute(new Float32Array(48),1));
  function box(c,x,y,z,w,h,d,b=0,rx=0,ry=0,rz=0,m=steel){
    const g=b?bevel:flat, data=g.attributes.position.array;
    if(b){
      b=Math.min(w*.465,h*.465,d*.465,b);
      for(let i=0;i<data.length;i+=3){
        data[i]=signs[i]*(w*.5-b)+normals[i]*b;
        data[i+1]=signs[i+1]*(h*.5-b)+normals[i+1]*b;
        data[i+2]=signs[i+2]*(d*.5-b)+normals[i+2]*b;
      }
      g.attributes.wear.array.fill(m===steel&&Math.min(w,h,d)>3 ? .56 : 0,24);
    }else{
      for(let i=0;i<data.length;i+=3){
        data[i]=unit[i]*w;data[i+1]=unit[i+1]*h;data[i+2]=unit[i+2]*d;
      }
    }
    add(g,c,x,y,z,rx,ry,rz,m);
  }
  // Straight-sided pins and caps share the same normals and indices.
  // Keep the ring in double precision until each radius has been applied.
  const cylinders=new Map();
  function cylinder(r,h,n,r2){
    if(r!==r2)return new T.CylinderGeometry(r,r2,h,n);
    let profile=cylinders.get(n);
    if(!profile){
      const g=new T.CylinderGeometry(1,1,1,n);
      const p=Float64Array.from(g.attributes.position.array);
      // Two side rings, then n centre vertices and a rim per cap.
      const ring=n+1,top=2*ring+n,bottom=top+ring+n;
      for(let i=0;i<=n;i++){
        const a=i/n*(2*PI),x=sin(a),z=cos(a);
        for(const j of [i,ring+i,top+i,bottom+i]){
          p[3*j]=x;p[3*j+2]=z;
        }
      }
      profile={g,p};cylinders.set(n,profile);
    }
    const {g,p}=profile,data=g.attributes.position.array;
    for(let i=0;i<p.length;i+=3){
      data[i]=p[i]*r;data[i+1]=p[i+1]*h;data[i+2]=p[i+2]*r;
    }
    return g;
  }
  const cyl=(c,x,y,z,r,h,axis='z',n=16,r2=r,m=steel,twist=0)=>
    add(cylinder(r,h,n,r2),c,x,y,z,axis==='z'?PI/2:0,twist,axis==='x'?-PI/2:0,m);
  const ball=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=poly,n=10)=>
    add(new T.SphereGeometry(.5,n,7).scale(w,h,d),c,x,y,z,rx,ry,rz,m);
  const cable=(c,r,p,m=poly,n=p.length*2)=>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new V(...a))),n,r,7,false),c,0,0,0,0,0,0,m);
  const screw=(x,y,z,r=3,axis='x',side=Math.sign(x))=>{
    cyl(burnish,x,y,z,r,1.5,axis,12);
    cyl(recess,x+(axis==='x'?side*.9:0),y+(axis==='y'?.9:0),z+(axis==='z'?.9:0),r*.53,.55,axis,6);
  };
  function plate(parent,x,y,z,w,h,angle,labels,bg=null) {
    const t=tex(512,256,(c,W,H)=>{
      if(bg){ c.fillStyle=bg; c.fillRect(0,0,W,H) }
      for(const [text,size,X,Y,ink='#ddd7c9'] of labels){
        c.fillStyle=ink;c.font='bold '+size+'px monospace';c.fillText(text,X,Y);
      }
    });
    const g=new T.PlaneGeometry(w,h),mat=new T.MeshPhongMaterial({map:t,transparent:true,depthWrite:false,shininess:4});
    const mesh=new T.Mesh(g,mat); mesh.position.set(x,y,z);mesh.rotation.y=angle; parent.add(mesh);return mesh;
  }

  // Independent bolt, selector, magazine, cartridge stack and sight.
  const mag=group(gun),cartridge=group(mag),bolt=group(gun);
  mag.name='Rifle magazine';cartridge.name='Feed stack';bolt.name='Rifle action';
  const trigger=fitCarbine(gun,mag,bolt,cartridge,metal,setup);
  cartridge.visible=true;
  const selector=group(gun,0,-36,-39);
  selector.name='Fire selector';
  // The scalloped tail faces away from the engraved pointer.
  cyl(0x393b3c,-15,0,0,5.86,2.8,'x',24,5.66);
  box(0x202222,-16.25,0,7.18,3.88,5.85,16.5,1.29);
  cyl(0x303233,-16,0,13.43,2.93,3.9,'x',14,2.68);
  for(let i=0;i<6;i++)box(0x4a4b4a,-18.15,0,5.2+1.68*i,.95,4.92,.91,.35);
  box(0x928e7f,-16.52,0,-3.3,.35,.82,2.85,.15);
  // The shallow pointer on the opposite end of the shaft moves with it.
  cyl(0x3b3e3e,10.49,0,0,4.85,1,'x',18,4.6);
  box(0x1a1c1c,11.01,0,-2.1,.18,1.47,4,.16);
  box(0x888575,11.13,0,-2.2,.08,.62,3.2);
  finishPart(selector);
  const phosphate=0x47494a, anodized=0x383c3e;
  // Folded low-profile backup sight on the exposed rear receiver rail.
  box(anodized,0,26,-21,28,7.6,35,1.25);
  box(black,0,30,-20,24,4,36,1.05);
  for(const s of [-1,1]){
    box(carbon,s*11,31,-29,5.7,14,16,1.4);
    box(phosphate,s*8,33,-17,4,5.6,24,1,.06);
  }
  cyl(black,0,34,-30,5,32,'x',16);
  cyl(phosphate,-16,34,-30,6.4,6.7,'x',24);
  cyl(black,-19.3,34,-30,5.2,1,'x',20);
  for(let i=0;i<14;i++){
    const a=PI*2*i/14;
    box(carbon,-16,34+6*cos(a),-30+6*sin(a),6,1.67,1.4,.4,a);
  }
  screw(15,33.8,-30,3.5,'x',1);
  box(gunmetal,0,33,-12,15,4,16,1);
  cyl(black,0,34.8,-8,6.3,3.2,'y',20);
  cyl(phosphate,0,36.6,-8,4.75,1.14,'y',18);
  cyl(recess,0,37.44,-8,2.6,1.1,'y',16);
  box(black,0,29,-3,18,5,3,.6);
  box(carbon,0,30.6,-2,13,3,2,.4);
  for(const s of [-1,1]){
    box(black,6*s,33.3,-15,2.1,3.3,14,.55);
    box(0x8c8c80,6.2*s,35.14,-12,.67,.44,3.7,.13);
    box(black,s*10.2,34,-23,2.9,6,7,1.3);
    cyl(carbon,s*14.4,34,-30,3.9,1.8,'x',18);
  }
  for(let j=0;j<5;j++)box(0x918f80,-11+j*1.6,37.3,-26,1.05,.7,2,.17);
  screw(-14.7,26.3,-12,3.1,'x',-1);
  const slot=plate(gun,0,32.95,-20.8,10.7,7,0,[
    ['R   →',132,46,168,'#b3ada0']
  ]);
  slot.rotation.x=-PI/2;
  const folded=group(gun,0,3,0);
  slot.position.y+=3;
  finishPart(folded);
  // Ribbed dual laser housing and slotted selector. The remote lead leaves the
  // rear cap low on the left, curls around a rail and terminates in the switch.

  box(black,0,27,-400,31,9,84,2.4);
  box(khaki,1.3,39,-404,56,24,86,4.6,0,0,0,poly);
  box(black,1.3,44,-405,57,3,84,1.1);
  box(tan,1.3,48,-405,58,8.6,85,3,0,0,0,poly);
  cyl(olive,-16,41,-402,14.5,89,'z',20);
  cyl(tan,-16,41,-405,14.6,68,'z',20,14.6,poly);
  for(const s of [-1,1]){
    const x=s<0?-16:17;
    cyl(khaki,x,41,-449,12,18,'z',20);
    cyl(rubber,x,41,-459,12.5,7,'z',20);
    cyl(black,x,41,-464,10.9,3,'z',20);
    screw(s*22+2,51.8,-434,2.2,'y');
    screw(s*22+2,51.8,-369,2.2,'y');
    cyl(black,x,41,-358,11.7,9,'z',20);
    cyl(olive,x,41,-352,10.9,8,'z',20);
    cyl(rubber,x,41,-347,9.5,4,'z',20);
    cyl(gunmetal,x,41,-344,7.7,2.2,'z',20);
    cyl(black,x,41,-342.3,6.4,2,'z',20);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      box(black,x+cos(a)*11.2,41+sin(a)*11.2,-355,1.6,2.1,11,.45,0,0,a);
    }
    for(let j=0;j<5;j++)box(khaki,1+s*28,38,-384-j*8,4,12,3,1,0,0,0,poly);
  }
  box(0x322d21,-11,53,-411,22,3,37,1);
  cyl(rubber,-10,55,-407,9,5,'y',20);
  cyl(carbon,-10,57.3,-407,7.2,1.3,'y',20);
  cyl(black,12,53,-381,10,4,'y',18);
  cyl(0x524f40,12,55.5,-381,8,3,'y',18);
  box(gunmetal,12,58.1,-381,5,4,17,1.3,0,.51);
  box(0xd5b138,14.8,60.3,-375.8,2.5,.7,3,.23,0,.51);
  box(black,13,52.4,-416,17,1,32,.3);
  box(0xdba93b,13,53.15,-424,14,.63,11);
  for(let j=0;j<6;j++)box(0xbeb39b,12.7,53.03,-405-2*j,j===2?6:13,.8,.74);
  for(let j=0;j<2;j++){
    cyl(black,-9,53,-376-j*10,4.6,3.7,'y',16);
    cyl(gunmetal,-9,55,-376-j*10,3.45,1,'y',16);
    box(recess,-9,55.76,-376-j*10,6.1,.72,1.25,0,0,.53);
  }
  box(black,-6,33,-342,7,9,17,1);
  for(let j=0;j<5;j++)cyl(rubber,-6,33,-338-j*2.5,4.5,1.6);
  // Offset the IR unit on the right side of the handguard so the fixed
  // front post remains clear in the lower third of the optic.
  // Leave a full grip on the rear of the handguard. The cable exits
  // at the back of the housing and hugs the open side of the top rail.
  const irMount=group(gun,1,0,12);
  irMount.scale.z=.84;
  irMount.rotation.z=-PI/2;
  finishPart(irMount);
  box(rubber,0,28,-265,18,6,69,2);
  for(let i=0;i<10;i++)box(carbon,0,32,-241-i*5,16,1.5,2);
  cyl(rubber,42,16,-273.5,5.7,7);
  for(let i=0;i<4;i++)cyl(black,42,16,-271.5+i*1.4,4-i*.22,1);
  cable(black,1.92,[[42,16,-271],[42,16,-264],[39,20,-260],[34,24,-260],
    [29,26,-261],[19,29,-268],[11,29,-275],[7,29,-279]]);
  finishPart(gun);
  /*@@include(optic.js)*/
  const {eye}=makeReflex(),opticCenter=new V();
  // Two coated elements close the tube. Head on they all but vanish. Turned
  // away they mirror the sky, the dark street line and the pavement, tinted
  // by the coating, and leave the black bore in shadow.
  // A collimated dot exists only on glass. Use the eye ray so the zero
  // stays aligned with the shot while the housing moves under recoil.
  const optic={
    ...opticalField,
    film:{value:tex(256,256,(c,w,h)=>{
      c.fillStyle='#000';c.fillRect(0,0,w,h);
      for(let i=0;i<210;i++){
        const x=rand()*w,y=rand()*h,r=.2+rand()*.8;
        c.fillStyle='rgba(241,235,211,'+(.08+rand()*.34)+')';
        c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
      }
      for(let i=0;i<30;i++){
        c.strokeStyle='rgba(206,213,227,'+(.03+rand()*.08)+')';
        c.lineWidth=.5+rand()*.6;
        c.beginPath();c.arc(217,46,36+i*2.4,1.91+rand(),2.96+rand()*.65);c.stroke();
      }
    })},
    brightness:{value:0},ambient:{value:1},reflection:{value:new T.Vector2()},night:{value:0},
    kind:{value:0},transmission:{value:0}
  };
  const glassMaterial=new T.ShaderMaterial({
    uniforms:optic,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 pane; varying vec3 ray,facing,across,above,centerRay;
      void main(){
        pane=uv*2.-1.;
        centerRay=modelViewMatrix[3].xyz;
        vec4 view=modelViewMatrix*vec4(position,1.);
        ray=view.xyz;
        across=modelViewMatrix[0].xyz*1000.;above=modelViewMatrix[1].xyz*1000.;facing=modelViewMatrix[2].xyz*1000.;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 pane; varying vec3 ray,facing,across,above,centerRay;
      uniform float brightness,ambient,night,kind,transmission;
      uniform vec2 reflection; uniform sampler2D film;
      ${mirroredLight}
      // Light mirrored by one curved surface. The eye sees itself, in the
      // dark, along the axis.
      vec3 mirrored(vec3 eye,float curve,float w){
        vec3 n=normalize(facing+curve*(pane.x*across+pane.y*above));
        vec3 r=reflect(eye,n*sign(-dot(eye,n)));
        float side=smoothstep(.14,.67,length(r.xy));
        float sky=smoothstep(.06,.06+w,r.y+.22*r.x),street=smoothstep(.2,.9,-r.y);
        vec3 veil=sky*vec3(.72,.90,1.10)+street*vec3(.12,.11,.09)+.018;
        vec3 room=sampleMirror(r,.05+w);
        // A blue-green anti-reflection coating. Incidence varies across
        // the curve, brightest where an opening slides over the edge.
        vec3 coat=mix(vec3(.37,.73,.97),vec3(.90,1.09,1.18),1.-smoothstep(.25,.90,abs(dot(n,eye))));
        room*=coat;
        return side*(veil*.48+room*(1.02*inversesqrt(max(.075,ambient))));
      }
      // Coverage of a fine etched stroke at the current dynamic resolution.
      float line(float distanceToLine,float width,float px){
        return 1.-smoothstep(width-.5*px,width+.5*px,distanceToLine);
      }
      void main(){
        vec2 sight=ray.xy/max(.001,-ray.z);
        float pixel=max(.0004,length(dFdx(sight)));
        if(kind>1.5){
          vec2 p=pane*7.;
          float r=length(p);
          if(r>1.001){
            if(transmission<.01)discard;
            gl_FragColor=vec4(.001,.001,.002,transmission*(.54+.42*smoothstep(1.,2.7,r)));
            #include <colorspace_fragment>
            return;
          }
          // A short eye relief. Looking obliquely into the ocular leaves
          // only the sky reflection and the dark exit pupil visible.
          vec3 normal=normalize(facing+.15*(across*p.x+above*p.y));
          vec3 view=normalize(ray);
          vec3 reflectionRay=reflect(view,normal);
          vec3 reflected=sampleMirror(reflectionRay,.32)*vec3(.027,.061,.094);
          vec2 shift=vec2(dot(centerRay,across),dot(centerRay,above))/max(.001,length(centerRay));
          float pupil=length(p+shift*3.)+length(shift)*3.;
          float haze=texture2D(film,p*.5+.5).r;
          float alpha=max(smoothstep(.66,1.05,pupil),1.-transmission);
          vec3 color=(reflected*(.83-.77*transmission)+.002+vec3(.04,.106,.18)*haze)*ambient;
          color+=vec3(.02,.042,.063)*smoothstep(.83,1.,r)*ambient*(1.-.9*transmission);
          // The engraved scale turns with the weapon. Its zero stays on
          // the sight ray as the scope moves in the operator's hands.
          vec2 u=vec2(dot(sight,normalize(across.xy)),dot(sight,normalize(above.xy)));
          vec2 a=abs(u);
          float span=max(a.x,a.y),dist=length(u);
          vec2 tick=abs(mod(u+.011,.022)-.011);
          float crossbar=line(min(a.x,a.y),.00084,pixel)*smoothstep(.009,.013,span);
          float post=line(min(a.x,a.y),.0027,pixel)*smoothstep(.151,.157,span);
          float dash=max(line(tick.x,.0007,pixel)*line(a.y,.006,pixel),
                         line(tick.y,.0007,pixel)*line(a.x,.006,pixel));
          dash*=smoothstep(.018,.021,span)*(1.-smoothstep(.138,.143,span));
          float ladder=line(tick.y,.0007,pixel)*line(a.x,.32*a.y,pixel)*
            smoothstep(.036,.042,-u.y)*(1.-smoothstep(.138,.143,-u.y));
          float mask=brightness*max(max(crossbar,post),max(dash,ladder));
          color=mix(color,vec3(.001),mask);alpha=max(alpha,mask);
          float center=line(dist,max(.0015,1.19*pixel),pixel);
          float mark=line(abs(dist-.019),.0017,pixel)*smoothstep(-.014,-.011,u.y);
          float lit=brightness*(max(center,mark)+.12*exp2(-dist*290.));
          color=mix(color,mix(vec3(1.37,.157,.019),vec3(.91,1.4,.84),night),clamp(lit,0.,1.));
          gl_FragColor=vec4(color,max(alpha,lit));
          #include <colorspace_fragment>
          return;
        }
        if(kind>.5 && pane.y>.52 && length(max(abs(pane)-vec2(.68,.46),vec2(0.)))>.48)discard;
        float lensRadius=length(pane);
        if(kind>.5)lensRadius=max(abs(pane.x),abs(pane.y));
        float edge=smoothstep(.90,1.,lensRadius);
        float dust=texture2D(film,pane*.5+.5).r;
        vec3 eye=normalize(ray);
        float slant=1.-abs(dot(eye,normalize(facing)));
        // The coated rear face throws a faint, cool reflection over a dark
        // bore. The objective sends back the amber it does not transmit,
        // as a thin crescent around the edge of the well.
        vec3 color=mirrored(eye,.34,.24)*vec3(.35,.68,.94)*(.004+.54*slant);
        vec3 back=mirrored(eye,-.85,.10);
        color+=vec3(.95,.46,.13)*(.045+back.r)*(1.-smoothstep(.90,.99,lensRadius))*smoothstep(.45,.92,lensRadius)*(.002+.68*slant);
        float band=pane.y+pane.x*.37+reflection.y;
        color+=vec3(.20,.29,.30)*(dust*(.035+.5*slant)+(.012+.35*slant)*reflection.x*exp2(-16.*band*band));
        // With the eye behind the tube the head shades the glass, so a
        // kicking housing never washes out the sight picture.
        color*=ambient*(1.-brightness);
        // The coating passes most of the scene. What little it holds back
        // grows with the angle, where the bore blocks the view anyway.
        float alpha=clamp(.035+.10*edge+.08*dust+1.1*slant,0.,.62);
        color/=max(alpha,.035);
        if(brightness>.0){
          float r=length(sight);
          float radius=max(pixel*1.25,.00191);
          float point=1.-smoothstep(radius-.54*pixel,radius+.54*pixel,r);
          float halo=.36*exp2(-r*367.)+.055*exp2(-r*151.);
          if(kind>.5){
            // Open arcs leave the target visible during a burst.
            float ring=line(abs(r-.0205),max(.00094,.57*pixel),pixel);
            point=max(point,.8*ring*smoothstep(.003,.007,min(abs(sight.x),abs(sight.y))));
          }
          float power=clamp((point+halo*(1.-.92*night))*brightness,0.,1.);
          vec3 phosphor=mix(vec3(1.55,.008,.001),vec3(1.72,.084,.018),point);
          if(kind>.5)phosphor=vec3(.094,1.69,.56);
          phosphor=mix(phosphor,vec3(.94,1.72,.82),night);
          color=mix(color,phosphor,power/max(.001,mix(alpha,1.,power)));
          alpha=mix(alpha,1.,power);
        }
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`
  });
  const glass=new T.Mesh(new T.CircleGeometry(16.6,64),glassMaterial);
  glass.name='Coated lens';glass.position.set(0,eye,-51.6);glass.renderOrder=6;gun.add(glass);

  const arms=makeArms(rig,{group,box,cyl,add,finishPart,tex,steel,poly});

  // Muzzle effects are pooled. The room owns loose brass and magazines.
  // Left half: the star thrown out through the slots. Right: the gas tongue.
  const flashMap=tex(512,256,(c,w,h)=>{
    c.globalCompositeOperation='lighter';
    const glow=(x,y,r,stops)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      stops.forEach(([at,ink])=>g.addColorStop(at,ink));return g;
    };
    c.save();c.beginPath();c.rect(0,0,256,256);c.clip();
    c.fillStyle=glow(128,128,124,[[0,'#fff6dcff'],[.1,'#ffdf8ee0'],[.27,'#ff942f6b'],[.58,'#f2591420'],[1,'#e63b0000']]);
    c.fillRect(0,0,256,256);
    c.translate(128,128);
    for(let j=0;j<17;j++){
      const long=j<6,a=long?j*PI/3+rand()*.2:rand()*2*PI,l=long?78+rand()*40:32+rand()*42,b=long?13:6;
      c.save();c.rotate(a);
      c.fillStyle=glow(0,0,l,[[0,'#fff3cddd'],[.38,'#ffb84fa8'],[.8,'#fb6a1a3b'],[1,'#e6420000']]);
      c.beginPath();c.moveTo(0,-b*.55);c.quadraticCurveTo(l*.42,-b,l,(rand()-.5)*7);
      c.quadraticCurveTo(l*.42,b,0,b*.55);c.fill();c.restore();
    }
    c.restore();
    for(let j=0;j<34;j++){
      const t=j/33,x=268+t*214,r=(11+31*sin(Math.pow(t,.7)*PI))*(.75+rand()*.5);
      c.fillStyle=glow(x,128+(rand()-.5)*21*t,r,[[0,t<.35?'#ffeab870':'#ffb85048'],[.5,'#ff8a2a26'],[1,'#e0400000']]);
      c.fillRect(258,0,w-258,h);
    }
  });
  const flash=group(gun,0,-1.8,-540);
  const flashMaterial=new T.MeshBasicMaterial({map:flashMap,transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  {
    const p=[],uv=[],f=[];
    const quad=(corners,U)=>{
      const i=p.length/3;corners.forEach(c=>p.push(...c));
      uv.push(U,0,U+.5,0,U+.5,1,U,1);f.push(i,i+1,i+2,i,i+2,i+3);
    };
    quad([[-1,-1,-.05],[1,-1,-.05],[1,1,-.05],[-1,1,-.05]],0);
    for(let j=0;j<3;j++){
      const a=j*PI/3,x=cos(a)*.55,y=sin(a)*.55;
      quad([[-x,-y,.12],[-x,-y,-2.5],[x,y,-2.5],[x,y,.12]],.5);
    }
    const g=new T.BufferGeometry();g.setIndex(f);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const burst=new T.Mesh(g,flashMaterial);burst.renderOrder=7;flash.add(burst);
  }
  flash.visible=false;
  const ejectPort=new V(14.6,2.1,-131),magCenter=new V(0,-55,-7);
  ejected.prepare(mag,magCenter,.089);
  /*@@include(arsenal.js)*/
  const variants=[
    {root:gun,mag,cartridge,bolt,selector,glass,magCenter,port:ejectPort,
      well:new V(0,-47,-125),muzzle:flash.position.clone()},
    ...primaries.slice(1,BOW_SLOT).map((_,i)=>assemblePrimary(i+1))
  ];
  cylinders.clear();
  // The assemblies that need lighting during startup go to the worker
  // first. The remaining sidearms can wait for idle time on the title.
  const reliefs=[],whole=i=>variants[i]||handguns[i-primaries.length].pistol;
  const carved=i=>reliefs[i]||=carveRelief(whole(i).root,[whole(i).mag],variants[i]?RELIEF_CELL:1.25);
  const later=self.requestIdleCallback?.bind(self)||(f=>setTimeout(f,60));
  (function next(i){if(i<ladder.length)later(()=>{if(state!=='playing'&&worn(i))carved(i);next(i+1)})})(0);
  // The armory turns one gun over while another is in hand.
  // The service pistol and the Eagle carry theirs in the mesh.
  const worn=i=>i<BOW_SLOT||i>primaries.length+1;
  const showRelief=i=>{if(i===BOW_SLOT){relief.map.value=bow.shape.map;relief.reach.value=bow.shape.reach;return}if(i>=ladder.length){const {map,reach}=blade.model(i-ladder.length).shape;relief.map.value=map;relief.reach.value=reach;return}if(!worn(i))return;const {map,reach}=carved(i);relief.map.value=map;relief.reach.value=reach};
  let primary=0;
  let pendingCase=false,shots=0,flashAge=100,swayX=0,swayY=0,dropTime=-1,lastReload=-1,shed=false;
  let cancel=0,lowReady=0,lastTime=0,look=0,lastLook=0,showing=-1;
  // The shot drives five damped springs: travel, climb, cant, swing and heave.
  // p.kick adds the first hard millisecond, the springs carry the follow-through.
  /*@@include(shoulder.js)*/
  const spring=[[34,.52],[29,.5],[24,.4],[26,.46],[31,.5]].map(([w,damping])=>({w,damping,x:0,v:0}));
  // Flash size and its spread, then the shove against the five springs.
  const bursts=[[82,42],[15,7],[113,45],[125,44],[163,57],[76,40],[172,62],[158,54]];
  const pushes=[[2300,6.2,3.3,2.1,420],[1120,3.2,2.4,1.8,229],[2760,9.4,4.5,2.45,570],[2410,8.4,4.7,3.1,501],
    [3250,12.6,5.2,2.7,710],[1390,3.9,2.8,1.9,268],[3760,15.8,5.8,2.9,850],[3900,14.6,5.2,2.5,810]];
  // The same two for each sidearm. The machine pistol is light and never
  // gets to settle, so its small shoves add up.
  const kicks=[[[51,35],[1320,11,4.15,1.51,285]],[[137,53],[2240,17.4,5.6,2.24,440]],[[68,40],[1680,12.8,4.7,1.7,345]],
    [[62,38],[980,6.8,3.9,2.1,232]],[[132,62],[2160,19.6,6.3,2.3,452]]];
  function fire(pistol=0,which=primary,secondary=0){
    const held=pistol?kicks[secondary]||kicks[0]:null;
    flashAge=0;shots++;pendingCase=pistol?2:1;
    flash.rotation.z=shotVariation()*PI*2;
    const [least,most]=held?held[0]:bursts[which]||bursts[0],size=least+shotVariation()*most;
    flash.scale.set(size,size*(.86+shotVariation()*.28),size*1.09);
    flash.children[0].geometry.setDrawRange(0,shots%4?24:6);
    // Units per second of immediate velocity. Successive shots wander.
    const hand=shots%2?1:-1,wander=[1,1,hand*(.6+.7*shotVariation()),shotVariation()*1.7-.85+.22,.7+.5*shotVariation()];
    (held?held[1]:pushes[which]||pushes[0]).forEach((push,i)=>{
      const s=spring[i];s.v=Math.max(-push*1.7,Math.min(push*1.7,s.v*.35+push*wander[i]));
    });
  }
    /*@@include(showcase.js)*/
  /*@@include(reloads.js)*/
  /*@@include(pistolView.js)*/
  const handguns=sidearms.map((_,i)=>makePistolRig(i));
  /*@@include(blade.js)*/
  const blade=makeKnife();
  /*@@include(bow.js)*/
  const bow=makeBow();
  /*@@include(droneKit.js)*/
  const showBlade=()=>{const {map,reach}=blade.shape;relief.map.value=map;relief.reach.value=reach};
  const spin=new T.Quaternion(),c=new V(),tilted=new T.Quaternion(),SHOW_ARM={},HANDLE=new V(43,0,-135);
  function resetPose(){
    droneKit.root.visible=false;pendingCase=flash.visible=false;for(const h of handguns)h.reset();blade.reset();bow.reset();
    lastTime=shots=flare.intensity=0;selector.rotation.x=PI;
    for(const a of variants){
      const u=a.glass.material.uniforms;
      u.transmission.value=u.brightness.value=0;
    }
    flashAge=100;lastReload=dropTime=-1;shed=false;
    cancel=look=lastLook=lowReady=swayX=swayY=0;showing=-1;
    for(const a of spring)a.x=a.v=0;
    shoulder.reset();
  }
  function update(dt,s){
    const {time:t,ads,walk,phase,kick}=s;
    if(t<lastTime)resetPose();
    primary=Number.isInteger(s.primary)&&variants[s.primary]?s.primary:0;
    const {root:gun,mag,bolt,selector,glass,muzzle,port,well,cartridge,magCenter,shoe,charge}=variants[primary];
    // The Hornet handles like the Viper but has no can on the muzzle. The
    // Longbow is held like the Kestrel and cycled by hand.
    const short=s.weapon===1,suppressed=!short&&primary===1,hornet=!short&&primary===5,compact=suppressed||hornet;
    const pump=!short&&primary===6,turning=!short&&primary===7,long=!short&&primary===2||turning;
    const ak=!short&&primary===3,breaker=!short&&primary===4;
    lastTime=t;
    const localSeconds=localTimes()[afterDark.value].seconds+t;
    arms.clock(localSeconds);
    const day=s.light??1;
    incident.apply(world,light,rim,day);
    const theta=(s.yaw||0)-.879;
    const hip=1-ads, breath=sin(s.breathPhase??t*2.3)*(1.7+.85*(s.effort||0))+sin(t*3.5)*.7;
    const smooth=1-Math.exp(-(compact?18:long?10:14)*dt);
    swayX+=(Math.max(-4,Math.min(4,s.swayX||0))-swayX)*smooth;
    swayY+=(Math.max(-4,Math.min(4,s.swayY||0))-swayY)*smooth;
    const side=sin(phase)*walk, up=cos(phase*2+.48)*walk;
    const a=s.inspect,r=s.reload,d=short?(s.fumble?4.4:2.65):reloadSpan(s);
    // A tube has no magazine to follow. Its shells keep their own beat.
    const feeding=pump&&r>=0,rt=r<0||feeding?-1:r*d;
    const quit=feeding&&r>=.8?(r-.8)/.2:0,share=s.empty?(s.feedStop?.375:.46):1;
    // An interrupted inspection freezes its pose and blends straight home.
    if(a>=0){
      showing=a;look=lastLook=ease(0,short?.16:.125,a)*(1-ease(short?.86:.88,1,a));cancel=CHECK_RETURN;
    }else{
      // Rolling from the port to an open well takes a wider arc.
      const rate=rt>=0&&!short?.8:1;
      cancel=Math.max(0,cancel-dt*rate);
      look=lastLook*ease(0,CHECK_RETURN,cancel);
      if(!look)showing=-1;
    }
    // The routine runs in seconds. Its parts let go in the first half of the
    // way home, before the hand does.
    const routine=short?null:routines[primary],shot=Math.max(0,showing)*(short?1:SHOWS[primary].length);
    const pose=routine?.gun(shot),kept=a>=0?1:ease(0,CHECK_RETURN,cancel),intact=ease(.35,.95,kept);
    const drawn=routine?.act?routine.act(shot):null,draw0=drawn&&look?drawn[0]*intact:0,turned=drawn&&look?drawn[1]*intact:0;
    lowReady+=((s.heal>0||s.time<s.dressUntil||rescue.progress||rescue.focus>.42?1:0)-lowReady)*(1-Math.exp(-dt*14));
    const load=feeding?ease(0,.13,r)-ease(0,share,quit):ease(0,.3,rt)-(turning&&s.empty?ease(d-1.68,d-1.08,rt):ease(d-.72,d,rt));
    const slip=s.fumble?(ease(1.32,1.55,rt)-ease(1.56,1.95,rt)):0;
    // Rejoin the normal curve at the bottom of the reach, with zero
    // velocity on either side of the spare changing hands.
    const retryAt=1.75+.88,miss=s.fumble&&rt<retryAt;
    const ct=s.fumble&&!miss?rt-1.75:rt;
    // How the magazine is changed. The pose waits at the belt through a miss.
    const change=rt>=0&&!short?reloads[primary]:null,way=change?spentWay(s):'hand';
    const at=change?change.gun[way](miss&&rt>.84?.84+.04*ease(.84,retryAt,rt):ct):null;
    const ready=(1-load)*(1-look),run=ease(0,1,s.sprint||0),carry=ready*run*(1-ads*ads);
    const raise=ready*(1-ease(0,1,ads));
    const idle=hip+.13*ads;
    const bobX=(8+4*run)*side+sin(t*1.9)*1.85;
    const bobY=(5+3*run)*up+breath;
    // The short receiver settles more quickly between rounds. The heavier
    // stock takes longer to follow the shoulder through a change of aim.
    const response=compact?1.16:long?.91:1;
    for(let left=Math.min(dt,.1)*response;left>0;left-=.004){
      const h=Math.min(.004,left);
      for(const a of spring){a.v-=(a.w*a.w*a.x+2*a.damping*a.w*a.v)*h;a.x+=a.v*h}
    }
    const [shove,climb,cant,drift,heave]=spring.map(a=>a.x);
    const handgun=handguns[s.secondary]||handguns[0];
    const weapon=short?handgun.root:gun;
    const actionAge=flashAge+dt,sling=s.sling||0,heavy=short&&s.secondary===1;
    // Hand-worked actions. The fore-end runs back and home after the shot,
    // and once more to end an empty reload. The bolt is lifted, drawn,
    // returned and turned down, by the same clock once a magazine is home.
    const stroke=(u,peak=88)=>peak*(ease(.13,.27,u)-ease(.35,.5,u));
    const pumped=pump?Math.max(stroke(actionAge),feeding&&s.empty&&quit>share?stroke((quit-share)/(1-share)*TUBE.rack+.05):0):0;
    const turnAt=!turning?9:s.empty&&rt>=0&&!miss&&ct>1.72?ct-1.72:rt<0||actionAge<1.3?actionAge:9;
    const heft=ease(.08,.34,turnAt)-ease(.97,1.27,turnAt);
    const keen=!!s.knife,strung=bearingBow(s);
    shoulder.step(s,dt,keen?.72:short?.82:long?1.16:compact?.92:1,ready);
    for(const a of variants)a.root.visible=!strung&&!keen&&!short&&a.root===gun;
    if(strung){relief.map.value=bow.shape.map;relief.reach.value=bow.shape.reach}
    else if(keen)showBlade();
    else showRelief(short?primaries.length+handguns.indexOf(handgun):primary);
    for(const h of handguns)h.root.visible=!strung&&!keen&&short&&h===handgun;
    if(!keen||strung)blade.hide();
    if(!strung)bow.hide();
    droneKit.root.visible=s.drone?.t>.29;
    if(droneKit.root.visible){
      weapon.visible=false;blade.hide();bow.hide();lamp.off();pendingCase=false;
      droneKit.move(s.drone);return;
    }
    if(flash.parent!==weapon){
      weapon.add(flash);
      if(short)flash.position.copy(handgun.pistol.muzzle);
      else flash.position.copy(muzzle);
    }
    let held=weapon;
    if(strung){
      pendingCase=false;
      held=bow.move(dt,s,shove,climb,cant,drift,heave).root;
      lamp.pose(s,held,raise,lowReady);
    }else if(keen){
      lamp.off();pendingCase=false;
      held=blade.move(dt,s,shove,climb,cant,drift,heave).root;
    }else if(short){
      lamp.off();
      handgun.move(dt,s,actionAge,shove,climb,cant,drift,heave);
      if(pendingCase===2&&actionAge>=handgun.releaseAt){
        pendingCase=false;
        // A revolver keeps its brass. Gas still jumps out of the gap.
        if(handgun.pistol.wheeled)ejected.gas(weapon,handgun.port,true);
        else ejected.eject(weapon,handgun.port,1,actionAge-handgun.releaseAt,s.secondary||0);
      }
    }else{
      // Shouldered, the butt soaks up most of the climb. Travel stays readable.
      const braced=1-.62*ads,recoil=kick*(1-.6*ads);
      // The hip hold sits out and low, so the receiver, the grip hand and
      // the support arm all read. Sighted, everything returns to the bore line.
      const loading=load*(1-look);
      let x=118*raise+pose[0]*look+slip*8;
      let y=-75*(1-look)-33*raise+pose[1]*look-slip*7;
      let z=-73*(1-look)-187*raise-49*ease(.24,1,ads)*(1-look)+pose[2]*look;
      let pitch=.054*raise+pose[3]*look;
      let yaw=.33*raise+pose[4]*look;
      let roll=-.183*raise+pose[5]*look-.083*slip;
      if(at){
        x+=at[0]*loading;y+=(at[1]+75)*loading;z+=(at[2]+73)*loading;
        pitch+=at[3]*loading;yaw+=at[4]*loading;roll+=at[5]*loading;
      }
      // Bring the long rail back towards the support elbow at rest.
      if(compact){
        x-=14*raise;y+=10*raise;z+=29*raise;
        roll+=.093*raise;pitch+=.01*raise;yaw+=.065*raise;
      }else if(long){
        x-=25*raise;y-=7*raise;z+=40*raise+9*ads*ready;
        yaw-=.082*raise;pitch+=.039*raise;
      }else if(pump){
        // Belly towards the support hand, with the port in clear view.
        x+=106*loading-11*raise;y+=56*loading+5*raise;z+=16*raise-186*loading;
        pitch+=.021*raise+.4*loading;yaw+=.28*loading-.03*raise;roll-=.78*loading;
        if(feeding){
          // It sags while the hand is at the belt, turns its belly up to the
          // shell and is shoved forward as the shell goes past the catch.
          const beat=clamp((r-.15)/.65),sag=(.5+.5*cos(2*PI*(beat-.06)))*loading,thrust=(ease(.5,.63,beat)-ease(.66,.92,beat))*loading;
          const u=Math.max(0,beat-TUBE.seat)*TUBE.shell,j=beat>TUBE.seat?loading*Math.exp(-20*u)*sin(42*u):0;
          x+=9*sag-6*thrust;y-=13*sag-9*thrust-15*j;z+=8*sag-19*thrust;
          pitch+=.05*thrust-.045*sag+.055*j;yaw-=.07*sag-.03*thrust;roll+=.09*sag-.09*thrust+.05*j;
        }
      }else if(breaker){
        x-=9*raise;y+=3*raise;z+=8*raise;
        pitch+=.024*raise;yaw-=.02*raise;
      }else if(ak){
        x-=13*raise;z+=14*raise;pitch+=.023*raise;yaw-=.048*raise;
      }
      if(miss){
        // The well comes up to be missed, then round to the eye, and the
        // muzzle drops back on the second reach to the belt.
        const meet=ease(.94,1.38,rt)-ease(1.94,2.56,rt),recover=ease(1.55,1.92,rt)-ease(2.02,2.56,rt);
        x-=16*meet+12*recover;y+=14*meet+6*recover;z-=12*meet+8*recover;
        pitch+=.07*meet+.105*recover;yaw+=.17*meet-.078*recover;roll-=.22*meet+.14*recover;
      }
      if(pumped){
        // The whole gun is hauled against the shoulder and shoved back out.
        const haul=pumped/88*(1-.7*ads);
        x-=5*haul;y+=6*haul;z+=13*haul;pitch+=.05*haul;roll+=.13*haul;yaw-=.03*haul;
      }
      if(heft){
        // Roll the handle up into view and drop the butt off the shoulder.
        const pull=ease(.52,.66,turnAt)-ease(.71,.86,turnAt),free=1-.35*load;
        x-=58*heft*free;y+=26*heft*free-6*pull;z-=150*heft*free-16*pull;
        roll+=.62*heft*free+.06*pull;pitch+=(.06*heft+.05*pull)*free;yaw+=(.2*heft-.03*pull)*free;
      }
      if(hornet&&s.empty&&!miss){
        // Bring the cocking tube level so the hand can come down on it.
        const level=ease(1.86,2.16,ct)-ease(2.46,2.8,ct),blow=ease(2.31,2.35,ct)-ease(2.35,2.52,ct);
        roll+=.66*level+.09*blow;pitch-=.1*level+.05*blow;yaw-=.1*level;y-=26*level+13*blow;x-=8*level;
      }
      x+=bobX*idle+swayX*(3.3*hip+.22)+recoil*2+drift*46*braced;
      y+=bobY*idle-swayY*(3.4*hip+.28)+recoil*4+s.crouch*4*hip+heave*(.35+.65*braced);
      const relief=long?1-.81*ads:compact?.72:1;
      z+=(kick*(9+hip*9)+shove*(.52+.48*hip))*relief+up*4*idle;
      pitch+=recoil*.034+climb*braced+idle*(.002*breath+up*.01)-swayY*.009*idle;
      yaw+=drift*braced+idle*(.002*breath+.013*side)-swayX*.009*idle;
      roll+=idle*(side*.034+sin(t*1.7)*.007+swayX*.026)+cant*(.42+.58*hip);
      // Each contact goes through the whole gun and settles in a swing or two.
      if(look)for(const [at,,,,nod=0] of SHOWS[primary].cues)if(nod&&shot>at&&shot<at+.4){
        const u=shot-at,j=look*nod*Math.exp(-15*u)*sin(38*u);
        y+=17*j;z+=9*j;pitch+=.075*j;roll+=.05*j;
      }
      if(at)for(const [when,nod,tip] of contactsOf(s))if(rt>when&&rt<when+.4){
        const u=rt-when,j=load*Math.exp(-14*u)*sin(38*u);
        y+=26*j*nod;z+=12*j*nod;pitch+=.12*j*nod;roll+=.1*j*tip;
      }
      pitch+=load*.012*sin(rt*5.3);
      roll+=load*.016*sin(rt*4.2+.72);
      const fixed=!primaries[primary].auto,thumb=fixed?0:s.selectReach||0;
      const dial=thumb?ease(0,1,s.selectArc):fixed||s.auto===false?1:0;
      selector.rotation.x=PI*(1-.5*dial);
      const flick=ease(.14,1,thumb)*raise;
      roll+=.033*flick;y+=2.1*flick;x+=2.8*flick;
      // Lower the butt and roll the fore-end inward as the sling takes the weight.
      x+=69*sling;y-=315*sling;z+=87*sling;
      pitch-=.58*sling;yaw+=.55*sling;roll-=.85*sling;
      // Shift the receiver before either hand is solved.
      x+=shoulder.delta.x;y+=shoulder.delta.y;z+=shoulder.delta.z;
      pitch+=shoulder.angles.x;yaw+=shoulder.angles.y;roll+=shoulder.angles.z;
      // Running, the muzzle drops across the body.
      x+=8*carry;y-=38*carry;z-=4*carry;pitch-=.259*carry;yaw+=.446*carry;roll-=.297*carry;
      y-=lowReady*205;
      roll-=lowReady*.78;
      pitch-=lowReady*.43;
      yaw+=lowReady*.36;
      // Stay folded across the chest until the sling takes the weight.
      const close=(s.friendlyTuck||0)*(1-ease(0,1,ads))*(1-lowReady**3);
      const tuck=Math.max((s.near||0)*hip*(1-lowReady),close)*ready*(1-sling);
      const turn=tuck*tuck;
      x+=tuck*16;
      z+=tuck*112;
      y-=tuck*46;
      pitch-=tuck*.165+turn*.19;
      yaw+=turn*.51;
      roll-=tuck*.37;
      const plant=s.mantle?.hand?s.climb:0;
      x+=112*plant;y-=48*plant;z+=38*plant;
      pitch-=.195*plant;roll-=.56*plant;yaw-=.19*plant;
      // A straight-armed jab with the muzzle. Load, drive through, and let
      // the weight of it swing back into the shoulder.
      const jab=t-(s.strikeAt??-9);
      if(jab<.56){
        const load=ease(0,.06,jab)-ease(.06,.115,jab),drive=ease(.05,.12,jab)-ease(.17,.5,jab);
        z+=66*load-262*drive;x-=74*drive-12*load;y+=36*drive-16*load;
        pitch+=.12*drive-.05*load;yaw+=.17*drive+.1*load;roll+=.44*drive-.1*load;
      }
      // Rotate about the optic rather than the stock once the eye is in
      // position. Camera recoil carries the sight and the actual shot ray
      // together. Retain the rearward travel, roll and small pitch response.
      const align=ease(.62,.91,ads)*ready*(1-lowReady)*(1-sling);
      gun.rotation.set(pitch*(1-.67*align),yaw*(1-.5*align),roll,'YXZ');
      opticCenter.copy(glass.position).applyQuaternion(gun.quaternion);
      // The reticle is collimated. The housing may jump around the aiming
      // axis with the shot, by less than the clear margin of the window.
      gun.position.set(mix(x,-opticCenter.x+drift*9,align),mix(y,-opticCenter.y-heave*.22,align),z-(kick*3+(ak?46:0))*align);
      lamp.pose(s,gun,raise,lowReady);

      // A first try coasts up to the well and is stopped dead by its lip.
      const near=clamp((ct-.96)/.47),last=clamp((ct-1.43)/.12);
      const down=ct<1.43?1-.825*near*near*(3-2*near)+.423*near*near*(1-near):.175*(1-last*last*(3-2*last));
      const lost=miss?ease(1.55,retryAt,rt):0;
      const loose=miss?ease(1.55,1.68,rt)-ease(1.94,2.34,rt):0;
      const offset=miss?ease(1.22,1.54,ct)*(1-ease(1.85,2.32,ct)):0;
      const pull=clamp(down+lost);
      const fetch=clamp((rt-.05)/.38);
      const grasp=!miss&&ct>=1.57?0:fetch;
      // The magazine stays axial until its feed lips clear the well.
      // A miss catches the outer lip. The Kestrel well ends higher,
      // so the feed lips travel farther before making contact.
      const travel=486*pull+(long||breaker||ak?65:76)*offset*(1-pull);
      const swing=ease(72,486,travel),wobble=sin(swing*PI);
      const mx=-152*swing-23*offset-21*wobble;
      const my=well.y-travel;
      const mz=well.z+143*swing+21*wobble;
      let hold=mag;
      if(!pump){
        mag.position.set(mx,my,mz);mag.rotation.set(.29*swing,.41*swing,-.36*swing-.25*offset);
        mag.visible=!miss||rt<1.55;
        if(!change||!miss||rt<.84){
          const m=change?change.carry[s.fumble&&way==='flick'?'slipped':way](ct):null;
          mag.position.copy(well);mag.rotation.set(0,0,0);
          if(m){mag.position.add(c.set(m[0],m[1],m[2]));mag.rotation.set(m[3],m[4],m[5])}
        }
        // It stays in the well until it is thrown. The hand is elsewhere.
        if(way==='flick'&&rt<.72){mag.position.copy(well);mag.rotation.set(0,0,0)}
        if(rt<lastReload)shed=false;
        if(ak){
          // Two magazines until the fresh one has done its work.
          const both=way==='knock'&&rt<1.035;
          spare.visible=both&&rt>.6;
          if(both){
            hold=spare;spare.position.copy(mag.position);spare.quaternion.copy(mag.quaternion);
            mag.position.copy(well);mag.rotation.set(0,0,0);
          }
        }
        if(way!=='hand'){
          const off=way==='flick'?.3:way==='toss'?.655:1.035,again=way==='knock'?1.05:.74;
          if(rt>=off&&!shed){
            shed=true;
            if(rt<again){
              c.copy(mag.position);tilted.copy(mag.quaternion);
              if(way==='knock'){mag.position.copy(well);mag.rotation.set(.3,0,0)}
              ejected.lose(mag,magCenter,...(way==='flick'?[[-1.5,-.35,-.75],[3,6,11]]:way==='toss'?[[-1.7,.25,-.6],[7,4,9]]:[[-.55,-.35,-2.1],[-15,3,4]]));
              mag.position.copy(c);mag.quaternion.copy(tilted);
            }
          }
          if(way!=='knock'&&rt>=off&&rt<again)mag.visible=false;
        }
        if(look&&routine.mag){
          const m=routine.mag(shot);
          mag.position.x+=m[0]*intact;mag.position.y+=m[1]*intact;mag.position.z+=m[2]*intact;
          mag.rotation.x+=m[3]*intact;mag.rotation.y+=m[4]*intact;mag.rotation.z+=m[5]*intact;
        }
      }
      const empty=rt<0?s.mag===0:s.empty;
      const visibleRounds=(rt>.82?s.mags?.[miss?0:+s.fumble]:s.mag)??30;
      // The stack is only exposed at the feed lips while the magazine is out.
      cartridge.visible=(rt>=0||look>0&&!!routine.mag)&&visibleRounds>0;
      // Let the bolt open before the brass leaves the moving receiver.
      // Pass the time since release so a slow frame cannot delay ejection.
      const speed=compact?.74:long?1.28:breaker||pump?1.84:ak?1.16:1,age=actionAge/speed;
      const releaseAt=pump?.27:turning?.63:breaker?.028:ak?.018:.015*speed;
      const cycle=ease(.002,.016,age)*(1-ease(.030,.068,age));
      const slapped=hornet?2.33:2.048;
      // The Jackal shuts on an empty chamber. The Breaker stays open until
      // the handle is pulled off its catch.
      const pulled=racking(s),drag=pulled&&rt>=0&&!miss?ease(pulled[0],pulled[1],ct)-ease(pulled[2],pulled[2]+.03,ct):0;
      const freed=breaker?RACKS[4][2]:slapped,latch=empty&&age>=.016&&!ak?(miss?1:1-ease(freed,freed+(breaker?.03:.042),ct)):0;
      let slide=0,work=null;
      if(pump){
        // The hand leads the fore-end by a few hundredths. An empty reload
        // ends on one full stroke, an inspection on a short press check.
        slide=Math.max(pumped,draw0);
        bolt.position.z=slide;
      }else if(turning){
        const u=turnAt;
        const angle=Math.max(turned,1.13*(ease(.4,.52,u)-ease(.86,.97,u)));
        slide=Math.max(draw0,94*(ease(.52,.66,u)-ease(.71,.86,u)));
        bolt.rotation.z=angle;bolt.position.z=slide;
        work={take:Math.max(look?routine.take(shot)*kept:0,ease(.17,.39,u)-ease(.96,1.21,u)),angle,slide,shown:look*kept};
      }else bolt.position.z=Math.max(Math.max(latch,cycle)*(compact?46:long?86:ak?74:breaker?84:62),hornet?46/84*draw0:Math.max(draw0,drag*(ak?74:88)));
      if(breaker)work={take:Math.max(look?routine.take(shot)*kept:0,rt>=0&&s.empty&&!miss?ease(2.06,2.35,ct)-ease(2.49,2.78,ct):0),angle:0,slide:bolt.position.z,at:HANDLE,shown:look*kept};
      if(charge){
        // Held in the notch while empty, then slapped out of it.
        const held=Math.min(latch,ease(.02,.06,actionAge)),drop=ease(slapped-.02,slapped+.01,ct)*held;
        charge.position.z=-258+Math.max(84*held,draw0);
        charge.rotation.z=Math.min(turned,-.36*held*(1-drop));
      }
      if(pendingCase===1&&actionAge>=releaseAt){
        pendingCase=false;
        ejected.eject(gun,port,compact?1:0,actionAge-releaseAt,long,primary);
      }
      if(rt<lastReload||!s.fumble)dropTime=-1;
      if(miss&&rt>=1.55&&dropTime<0){
        dropTime=rt;
        ejected.lose(mag,magCenter);
      }
      lastReload=rt;
      // Attach through a local grip point. The hand and magazine share the
      // same pivot through insertion and gain independent motion at release.
      const clear=.39;
      const safe=clamp(Math.max(Math.max(look,load,run,lowReady,sling*2,plant)*1.5,thumb/clear));
      const jolt=shove*.55+kick*7;
      // The guard, the finger and the shoe share one travel curve.
      const squeeze=(1-ease(.041,.094,flashAge/speed))*(1-ease(0,.33,safe));
      const angle=-.184*squeeze;
      if(shoe)shoe.rotation.x=angle;
      else trigger.set(Math.cos(angle),Math.sin(angle));
      // Let the elbow follow the grip to the magazine. Settle it before
      // rolling the ejection port into view.
      const check=0;
      const own=!change||way==='hand'||way==='toss'?null:rt<change.until&&change.reach?{path:change.reach,t:rt,turn:way==='flick'?load*ease(.04,.2,rt)*(change.gun.hand(rt)[5]-at[5]):0,bow:ease(.03,.3,rt)*(1-ease(.4,change.until,rt))}:null;
      const top=change&&s.empty&&!miss&&change.top&&ct>=1.57&&ct<2.72?{path:change.top,t:ct,bow:ease(1.7,1.95,ct)*(1-ease(2.3,2.7,ct))}:null;
      const parting=way==='toss'&&!short?ease(.625,.67,rt)*(1-ease(.76,.86,rt)):0;
      arms.carbine({weapon:gun,mag:hold,lead:own||top,primary,loose,safe,jolt,dial,check:pump?0:check,parting,select:ease(clear,1,thumb),
        slide:pump?slide:0,work,feed:feeding?r:-1,share,quit,
        grasp,seat:miss?0:ct,empty:s.empty,show:look?{path:routine.hand,t:shot,w:ease(0,.7,kept),ride:routine.mag?well:null,slide:pump?slide:0,arm:SHOW_ARM}:null,
        press:squeeze,sprint:carry,tuck:raise*(1-run)*(long?.76:1)});

      const aiming=(s.aiming??rightDown)&&r<0&&a<0&&run<.05;
      glass.material.uniforms.brightness.value=aiming?ease(long?.83:.91,.965,ads)*(1-ease(.02,.105,Math.max(look,lowReady))):0;
      glass.material.uniforms.transmission.value=ease(.72,.93,ads)*(1-look)*(1-load);
      optic.ambient.value=day*(afterDark.value?.32:1);
      optic.reflection.value.set((.22+.32*hip)*(.6+.4*cos(theta)),.32*sin(theta)+.39*roll-1.84*pitch);
      optic.night.value=+!!s.nv;
    }
    arms.treat(s,dt);
    if(s.heal>.29&&s.heal<1.96||!s.heal&&s.time<s.dressUntil||rescue.focus>.46){held.visible=false;if(strung)bow.hide()}
    if(flashAge===0)ejected.gas(weapon,flash.position,short&&!heavy||suppressed);
    flashAge=actionAge;
    flash.visible=flashAge<.05;
    const burn=clamp(1.3-flashAge*25);
    // Sighted, the housing screens the gas and the glass must stay readable.
    flashMaterial.opacity=burn*(1-.62*ads)*(suppressed?.14:1);
    flash.children[0].scale.set(1-.35*ads,1-.35*ads,1-.75*ads);
    flashMaterial.color.setRGB(1.5,1.15+.35*burn,.8+.7*burn);
    flare.intensity=clamp(1.4-flashAge*20)*(suppressed?.019:breaker||pump?1.87:long||heavy||ak?1.45:.9);
    if(flare.intensity>0)flare.position.set(0,short?26:61,short?handgun.pistol.muzzle.z+24:muzzle.z+41).applyQuaternion(weapon.quaternion).add(weapon.position).multiplyScalar(.001);
  }
  const rest={time:0,ads:0,walk:0,phase:0,kick:0,crouch:0,inspect:-1,reload:-1};
  update(.016,rest);
  setup.defer(()=>{
    // Isolate each assembly and its fitted hands. A hidden receiver must
    // never cast its baked contact shadow onto another weapon.
    for(let primary=variants.length-1;primary>=0;primary--){
      update(.016,{...rest,primary,auto:primaries[primary].auto});
      const thaw=arms.freeze();
      bakeOcclusion(rig);
      for(const done of thaw)done();
    }
  });
  // A small shadow map travels with the weapon. At this range one texel
  // covers just over a millimetre, enough to seat a thumb on the guard.
  if(light.castShadow){
    light.target.position.set(0,-.138,-.37);scene.add(light.target);
    const key=light.shadow;
    key.mapSize.setScalar(768);bindModelShadow(key);
    Object.assign(key.camera,{left:-.48,right:.48,top:.45,bottom:-.45,near:1.2,far:3.2});
    key.camera.updateProjectionMatrix();
    key.bias=-.00028;key.normalBias=.0011;key.intensity=.79;
    rig.traverse(m=>{
      if(m.isMesh&&m.material.isMeshPhongMaterial&&!m.material.transparent)m.castShadow=m.receiveShadow=true;
    });
    // Only firearms have rigid geometry. The bow limbs, gloves and watch
    // hands can change vertex positions while the eye stays still.
    for(const model of [...variants,...handguns]){
      const {root,mag,well}=model.pistol||model;
      root.traverse(m=>{
        if(m.isMesh&&m.castShadow)fitKitFaces(m,!!model.pistol,m.parent===mag&&well);
      });
    }
    incident.apply(world,light,rim,1);
  }
  // The armory shows a copy at rest, whatever the one in the hand is doing.
  function previewHandgun(k){
    if(k<2)return (k?makeEagle():makeSidearm()).root;
    const {pistol}=handguns[k],{mag}=pistol;
    pistol.update(0,0);mag.visible=!pistol.wheeled;mag.position.copy(mag.userData.rest);mag.quaternion.identity();
    const model=pistol.root.clone();
    model.visible=true;model.position.setScalar(0);model.quaternion.identity();
    return model;
  }
  // The knife keeps its hinges, so the armory can go on playing with it.
  function previewKnife(k){
    const source=blade.model(k);source.pose(1,1);
    const model=source.root.clone(),part=n=>model.getObjectByName(n);
    model.visible=true;model.position.setScalar(0);model.quaternion.identity();
    part('Blood on the blade').removeFromParent();
    const [steel,bite,latch]=['Blade','Bite handle','Latch'].map(part);
    model.userData.pose=(a,b,tail)=>{steel.rotation.x=PI*(1-a);bite.rotation.x=PI*(1-b);latch.rotation.x=tail};
    return model;
  }
  const previewGlass=new T.MeshPhongMaterial({color:0x111b22,specular:0x42546d,shininess:26,side:T.DoubleSide});
  function preview(index=0){
    if(index===BOW_SLOT){
      bow.model.pose(0);
      const model=bow.root.clone(),arrow=bow.arrow.clone();
      model.position.setScalar(0);model.quaternion.identity();model.visible=true;
      arrow.position.set(0,bowForm.NOCK,bowForm.BRACE);arrow.quaternion.identity();arrow.visible=true;model.add(arrow);
      const harness=model.getObjectByName('Split limbs and harness');
      harness.geometry=harness.geometry.clone();
      for(const part of model.children)part.visible=true;
      return model;
    }
    const a=variants[index]||variants[0],model=a.root.clone();
    model.visible=true;model.position.setScalar(0);model.quaternion.identity();
    const magazine=model.getObjectByName('Rifle magazine');
    magazine.visible=true;magazine.position.copy(a.well);magazine.quaternion.identity();
    model.getObjectByName('Feed stack').visible=false;
    model.getObjectByName('Rifle action').position.z=0;
    model.getObjectByName('Fire selector').rotation.x=primaries[index].auto?PI:PI/2;
    const trigger=model.getObjectByName('Trigger');
    if(trigger)trigger.rotation.x=0;
    if(flash.parent===a.root)model.children[a.root.children.indexOf(flash)].removeFromParent();
    model.getObjectByName('Exit pupil')?.removeFromParent();
    model.getObjectByName('Spare magazine')?.removeFromParent();
    const lens=model.getObjectByName('Coated lens');
    if(primaries[index].scope)lens.scale.setScalar(1/7);
    lens.material=previewGlass;
    return model;
  }
  return {update,fire,resetPose,assist:arms.assist,preview,previewHandgun,previewKnife,wearKnife:i=>blade.wear(i),knife:blade,bow,droneKit,showRelief,handgunPort:k=>handguns[k].pistol.port};
}
