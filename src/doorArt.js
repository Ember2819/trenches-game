// Scuffed enamel, dark rubber around the observation cut-out, and bright
// fasteners on the steel trolley guard. One texture and one instance batch.
function surface(){
  const canvas=document.createElement('canvas');
  const W=canvas.width=384,H=canvas.height=864;
  const ctx=canvas.getContext('2d');
  let seed=0xc07241;
  function rnd(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  ctx.fillStyle='#ededed';ctx.fillRect(0,0,W,H);
  function wash(x,y,r,t){
    const color=ctx.createRadialGradient(x,y,0,x,y,r);
    color.addColorStop(0,t);color.addColorStop(1,'#5b4a3000');
    ctx.fillStyle=color;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<119;i++){
    const x=W*rnd(),y=H*rnd();
    wash(x,y,13+rnd()*87,'#51483d13');
  }
  for(let i=0;i<44;i++)wash(W*rnd(),H-rnd()*90,10+55*rnd(),'#40332c30');
  // Hand grime by the push plate spreads above the worn metal.
  for(let i=0;i<27;i++)wash(W*(.81+.13*rnd()),H*(.45+.23*rnd()),6+54*rnd(),'#30261722');
  const edges=ctx.createLinearGradient(0,0,W,0);
  for(const [t,c] of [[0,'#21170eab'],[.03,'#50443226'],[.15,'#74513100'],[.93,'#68564400'],[1,'#23191479']])edges.addColorStop(t,c);
  ctx.fillStyle=edges;ctx.fillRect(0,0,W,H);
  const pane=ctx.createLinearGradient(0,H*.827,0,H);
  pane.addColorStop(0,'#dadfe2');pane.addColorStop(.5,'#a8a6a3');pane.addColorStop(1,'#504936');
  ctx.fillStyle=pane;ctx.fillRect(W*.027,H*.823,.946*W,.175*H);
  for(let i=0;i<2300;i++){
    const bright=rnd()>.55,y=H*(.825+.165*rnd());
    ctx.fillStyle=bright?'#fbfbff23':'#37312a21';
    ctx.fillRect(W*(.03+rnd()*.86),y,W*rnd()*.08,.3+rnd());
  }
  // The push edge and the height of a trolley take the hardest wear.
  for(let i=0;i<1340;i++){
    const zone=rnd(),x=W*rnd(),y=H*(zone<.32?.525+.19*rnd():rnd());
    const len=rnd()**4*18;
    const tall=zone>.59,u=tall?(rnd()<.5?0:W*.95)+W*.05*rnd():x;
    const dx=tall?(rnd()-.5)*len*.43:len+1,dy=tall?len*.82:len*(rnd()-.5)*.34;
    ctx.lineWidth=.29+rnd()*.88;
    ctx.strokeStyle=rnd()<.68?'#51351e8e':'#ffffe28c';
    ctx.beginPath();ctx.moveTo(u,y);ctx.lineTo(u+dx*.62,y+dy*.62+rnd()-.5);
    ctx.lineTo(u+dx,y+dy);ctx.stroke();
  }
  const image=ctx.getImageData(0,0,W,H),pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
    const noise=(rnd()-.5)*24;
    for(let c=0;c<3;c++)pixels[i+c]+=noise;
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=2;
  return map;
}
function leafModel(){
  const pos=[],uv=[],colors=[],normal=[],idx=[],color=new T.Color(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
  const shell=0x67918d,iron=0x4d4c46,rubber=0x383430,bright=0xc9cecd,cap=0x95948e;
  function quad(a,b,c,e,t,shade=1){
    const k=pos.length/3;
    C.fromArray(a);A.fromArray(b).sub(C);B.fromArray(c).sub(C);
    A.cross(B).normalize();
    color.setHex(t);
    for(const p of [a,b,c,e]){
      pos.push(...p);normal.push(A.x,A.y,A.z);
      // The other leaf faces the opposite way. Vary the paint across
      // the two skins while retaining the same scuffed metal plate.
      const h=p[1]/TOP;
      const lift=p[2]<0?.08*Math.min(1,Math.max(0,(h-.18)*4),(1-h)*3):0;
      uv.push(.006+p[0]*.988,clamp(h+lift,.012,.99));
      const f=shade*(.74+.26*Math.min(1,p[1]*2.25));
      colors.push(color.r*f,color.g*f,color.b*f);
    }
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  function slab(x,y,X,Y,Z,depth,c){
    const a=[x,y,Z+depth],b=[X,y,Z+depth],q=[X,Y,Z+depth],e=[x,Y,Z+depth];
    const A=[x,y,Z-depth],B=[X,y,Z-depth],Q=[X,Y,Z-depth],E=[x,Y,Z-depth];
    quad(a,b,q,e,c);quad(B,A,E,Q,c);
    quad(e,q,Q,E,c,1.19);quad(A,B,b,a,c,.65);
    quad(b,B,Q,q,c,.73);quad(A,a,e,E,c,.73);
  }
  // The hole through the geometry has the same rounded profile as the trace.
  const x=.54,y=1.567,corner=[];
  for(let j=0;j<4;j++){
    for(let s=0;s<=3;s++)corner.push([Math.cos((j+s/3)*Math.PI/2),Math.sin((j+s/3)*Math.PI/2),j===0||j===3?1:-1,j<2?1:-1]);
  }
  const lip=(i,r,z)=>{const [a,b,s,t]=corner[i];return [x+.154*s+r*a,y+.237*t+r*b,z]};
  // Subdivided faces keep room lighting attached when an edge swings out.
  for(const side of [-1,1]){
    function wall(a,b,c,d,t,lum){side===1?quad(a,b,c,d,t,lum):quad(b,a,d,c,t,lum)}
    const z=HALF*side;
    const X=[.007,.185,.302,.54,.778,.928,.986],Y=[BOTTOM,.43,.87,1.23,1.904,2.17,TOP];
    for(let i=1;i<X.length;i++)for(let j=1;j<Y.length;j++){
      if((i===3||i===4)&&j===4)continue;
      wall([X[i-1],Y[j-1],z],[X[i],Y[j-1],z],[X[i],Y[j],z],[X[i-1],Y[j],z],
        j===1?bright:shell,j===1?1.04:j===2?.83:.96);
    }
    const far=i=>[x+.238*corner[i][2],y+.337*corner[i][3],z];
    for(let i=0;i<16;i++){
      const n=(i+1)%16;
      const a=lip(i,.039,z),b=lip(n,.039,z),c=lip(n,.069,z+.012*side),d=lip(i,.069,z+.012*side);
      wall(a,b,[b[0],b[1],0],[a[0],a[1],0],rubber,.5);
      wall(b,a,d,c,rubber,1.32);
      wall(c,d,lip(i,.081,z),lip(n,.081,z),iron);
      wall(lip(n,.081,z),lip(i,.081,z),far(i),far(n),shell,.83);
    }
    slab(.803,.922,.925,1.284,z+side*.003,.0034,bright);
    slab(.035,.736,.953,.861,z+side*.007,.0079,cap);
    slab(.038,.752,.949,.839,z+side*.017,.006,iron);
    for(const u of [.054,.94])for(const v of [.08,.39]){
      slab(u-.008,v-.008,u+.008,v+.008,z+side*.002,.003,iron);
    }
  }
  slab(.986,BOTTOM,1,TOP,0,.027,rubber);
  slab(-.013,BOTTOM,.007,TOP,0,.025,iron);
  for(const v of [.12,1.23,2.255])slab(-.039,v,.021,v+.139,0,.033,cap);
  quad([.007,TOP,HALF],[.986,TOP,HALF],[.986,TOP,-HALF],[.007,TOP,-HALF],cap);
  quad([.007,BOTTOM,-HALF],[.986,BOTTOM,-HALF],[.986,BOTTOM,HALF],[.007,BOTTOM,HALF],iron);
  const geo=new T.BufferGeometry();
  for(const [key,arr,n] of [['position',pos,3],['normal',normal,3],['color',colors,3],['uv',uv,2]])
    geo.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  geo.setIndex(idx);return geo;
}
const mat=new T.MeshLambertMaterial({map:surface(),vertexColors:true});
const panels=new T.InstancedMesh(leafModel(),mat,Math.max(...groups.map(a=>a.length)));
panels.name='Swing doors';panels.receiveShadow=true;panels.layers.enable(1);
panels.frustumCulled=false;panels.matrixAutoUpdate=false;
const transform=new T.Matrix4(),dye=new T.Color();
scene.add(panels);
// A pane on each face of the opening would double both the glints and
// apparent dirt. Put one sheet in the gasket. The soft bottom shadow can
// ride in the same instance batch, even after the pane shatters.
function glazing(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    .347,1.291,0, .733,1.291,0, .733,1.843,0, .347,1.843,0,
    -.145,.003,-.17, 1.145,.003,-.17, 1.145,.003,.17, -.145,.003,.17],3));
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const pane=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{afterDark,wear:{value:mat.map},lampAxis:lamp.axis,lampOrigin:lamp.origin,lampPower:lamp.power,burstLight},
    vertexShader:`
      varying vec3 shade,at;
      varying vec2 place;
      varying float broken;
      void main(){
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        at=eye.xyz;
        broken=1.-instanceColor.r;
        if(position.y<.05){
          place=position.xz;shade=vec3(0.);
        }else{
          place=position.xy;
          vec3 n=normalMatrix*instanceMatrix[2].xyz;
          shade=normalize(n);
        }
      }`,
    fragmentShader:lamp.shader+`
      uniform sampler2D wear;
      uniform vec4 burstLight;
      uniform float afterDark;
      varying vec3 shade,at;
      varying vec2 place;
      varying float broken;
      void main(){
        if(place.y<.5){
          vec2 rim=vec2(max(0.,abs(place.x-.5)-.465)*5.56,place.y*5.88);
          float gap=max(0.,1.-length(rim));
          gl_FragColor=vec4(.006,.004,.003,.56*gap*gap);
        }else{
          vec2 q=(place-vec2(.54,1.567))/vec2(.193,.276);
          // A few fragments stay pinched into the rubber. Form the
          // chipped edge in panel space so it travels with the leaf.
          if(broken>.5){
            vec2 a=abs(q),span=a.x>a.y?vec2(q.y,q.x):q;
            float k=span.x*17.+step(0.,span.y)*47.;
            float t=fract(floor(k)*.618)*.127;
            float border=.977-t*abs(2.*fract(k)-1.)-t*t*2.8;
            if(max(a.x,a.y)<border)discard;
            float glint=.12+.69*fract(k*4.272)*fract(k*.23);
            glint*=1.-.68*afterDark;
            gl_FragColor=vec4(vec3(.74,.93,1.)*glint,.54);
            return;
          }
          vec3 v=normalize(at);
          vec3 r=reflect(v,shade);
          float edge=pow(1.-abs(dot(v,shade)),3.);
          float haze=1.-texture2D(wear,place*vec2(1.2,.51)-vec2(.17,.34)).g;
          float top=smoothstep(.18,.48,r.y);
          float stripe=1.-smoothstep(.005,.026,abs(dot(r,vec3(.11,1.,.099))-.26));
          float bright=(.13+.44*top+.64*stripe)*mix(1.,.076,afterDark);
          bright+=beam(at-lampOrigin.xyz,1./length(at-lampOrigin.xyz))*.29;
          bright+=.45*burstLight.w/(.8+dot(burstLight.xyz-at,burstLight.xyz-at));
          float rim=smoothstep(.73,1.,max(abs(q.x),abs(q.y)));
          float alpha=min(.58,.055+edge*.37+rim*.115+haze*.11);
          gl_FragColor=vec4(vec3(.66,.91,1.)*bright,alpha);
        }
      }`
  });
  const mesh=new T.InstancedMesh(g,pane,panels.instanceMatrix.count);
  mesh.matrixAutoUpdate=mesh.frustumCulled=false;
  mesh.name='Door glazing';mesh.instanceMatrix=panels.instanceMatrix;
  scene.add(mesh);
  return mesh;
}
const windows=glazing();
// Compile once with instanced colour, even before the first floor is active.
panels.setColorAt(0,dye);windows.setColorAt(0,dye);

function sync(){
  if(!dirty)return;
  dirty=false;
  const tint=[0xeef2ea,0xe4fcff,0xc1dae9,0xffd1af][level];
  for(const d of leaves){
    const {dx,dz,w,x,z}=d;
    transform.set(dx*w,0,-dz,x,0,1,0,0,dz*w,0,dx,z,0,0,0,1);
    panels.setMatrixAt(d.slot,transform);
    windows.setColorAt(d.slot,dye.setScalar(d.pane.broken?0:1));
    panels.setColorAt(d.slot,dye.setHex(tint).multiplyScalar(.87+(d.slot*83%7)*.035));
  }
  windows.instanceColor.needsUpdate=true;
  panels.instanceMatrix.needsUpdate=true;panels.instanceColor.needsUpdate=true;
}
// Attach the hole in leaf coordinates. The existing strike atlas can then
// carry it with the door in the same draw as the other impact marks.
function strike(x,y,z,dx,dy,dz,normal){
  if(y<BOTTOM-.0001||y>TOP+.0001)return;
  for(const d of leaves){
    const X=x-d.x,Z=z-d.z,u=X*d.dx+Z*d.dz,q=X*d.fx+Z*d.fz;
    if(u<-.0001||u>d.w+.00021||Math.abs(q)>HALF+.00021)continue;
    const approach=dx*d.fx+dz*d.fz,sign=q<0?-1:1;
    if(Math.abs(q)<HALF-.0001&&through(u/d.w,y))continue;
    if(Math.abs(q)>HALF-.0001&&approach*sign>0)continue;
    normal.set(sign*d.fx,0,sign*d.fz);
    const f=u/d.w,lip=Math.max(0,Math.abs(f-.54)-.154)*d.w;
    const top=Math.max(0,Math.abs(y-1.567)-.237);
    const rim=Math.hypot(lip,top)-.085;
    const steel=y<=.43||y>=.736&&y<=.861||f>.803&&f<.925&&y>.922&&y<1.284||rim<.01;
    const offset=y>.752&&y<.839?.023:y>.736&&y<.861?.015:
      f>.803&&f<.925&&y>.922&&y<1.284?.007:0;
    // A grazing round puts less angular impulse into the door.
    d.omega=clamp(d.omega+approach*u*.7,-6.3,6.3);
    return {door:d,u,y,sign,depth:sign*(HALF+offset+.001),
      size:Math.min(.058,u,d.w-u,y-BOTTOM,TOP-y,rim),steel};
  }
}
