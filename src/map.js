// Authored floor plans in metres. Each storey is built around its local origin so
// collision queries, shadow texel density and depth precision stay the same.
function createMap(scene,defer=fn=>fn()) {
  const T = THREE, pi = Math.PI, tau = 2*pi, H = 3.58;
  let seed = 7856;
  function rng() {
    seed = Math.imul(1664525,seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const rand = (a,b) => a + rng()*(b-a), pick = arr => arr[rng()*arr.length|0];
  const plaster = 0xf2ead6, rock = 0xb9ac95, iron = 0x51483c, rust = 0x8f5839;
  const green = 0x4a625b, glass = 0x283539, shadow = 0x232423, faded = 0xfff4d8, white = 0xffffff;
  const cement = [rock,0xb29e85,0x948878,0xdbcab0,0xa99780,0x817d73,0xe0d7c8];
  const trim = [0x557367,0x478693,0x95724b,0x66554a];
  const colors = new Map();
  function rgb(c) {
    if (!colors.has(c)) colors.set(c, new T.Color(c).toArray());
    return colors.get(c);
  }
  // Image surfaces are packed into a single embedded four-quadrant atlas.
  function painted(width,height,paint,repeat=false) {
    const canvas = document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    paint(canvas.getContext('2d'),width,height);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    if (repeat) {
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=2;
    }
    return tex;
  }
  const materials = {};
  function material(name,texture=null,opts={},unlit=false,cast=true) {
    const Mat = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    const mat = new Mat({ vertexColors:true, map:texture, ...opts });
    mat.userData.cast=cast;
    materials[name]=mat;
    return name;
  }
  const image = typeof mapAtlas !== 'undefined' && mapAtlas;
  for (const [i,key] of ['wall','road','city','tile'].entries()) {
    const size = image ? Math.floor(image.width/2) : 256;
    material(key,painted(size,size,(ctx,w,h)=>{
      if (image) {
        const dx=image.width/2,dy=image.height/2;
        ctx.drawImage(image, (i%2)*dx+2, (i>>1)*dy+2, dx-4,dy-4, 0,0,w,h);
      } else {
        ctx.fillStyle=['#eee9db','#b0a18c','#dfcbb2','#dcd5be'][i];
        ctx.fillRect(0,0,w,h);
        for (let j=0;j<20000;j++) {
          ctx.fillStyle=rng()<.5?'#23180424':'#fff8';
          ctx.fillRect(rng()*w,rng()*h,1,2);
        }
        if (i>=2) for (let j=0;j<4;j++) for (let k=0;k<4;k++) {
          ctx.strokeStyle='#5a5448';ctx.strokeRect(j*64,k*64,64,64);
          if (i===2) {ctx.fillStyle='#393734';ctx.fillRect(j*64+12,k*64+15,37,32);}
        }
      }
    },true),{},false,i!==2 && i!==1 && i!==3);
  }
  // Trilinear sampling keeps plaster crisp at normal incidence. Reserve
  // extra anisotropic taps for the ground and tiled floors seen edge-on.
  materials.wall.map.anisotropy=1;
  material('solid');
  material('sleeve',materials.wall.map,{},false,false);
  material('unlit',null,{},true,false);
  material('far',materials.wall.map,{},false,false);
  const overlay = {transparent:true,depthWrite:false};
  function radial(k,fuzzy,smoke=false) {
    material(k,painted(128,128,(ctx,w,h)=>{
      const c = ctx.createRadialGradient(64,64,0,64,64,64);
      c.addColorStop(0,'#fff'); c.addColorStop(fuzzy,'#ffffff75'); c.addColorStop(1,'#ffffff00');
      ctx.fillStyle=c;ctx.fillRect(0,0,w,h);
      if (smoke) {
        ctx.globalCompositeOperation='destination-out';
        for (let i=0;i<200;i++) {
          const x=rng()*128,y=rng()*128,gr=ctx.createRadialGradient(x,y,0,x,y,rand(3,15));
          gr.addColorStop(0,'#0007');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;
          ctx.fillRect(x-15,y-15,30,30);
        }
      }
    }),{...overlay,opacity:smoke?.61:.81},true,false);
  }
  radial('ao',.47);radial('smoke',.56,true);
  material('edge',painted(64,64,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,h,0,0);
    g.addColorStop(0,'#fffd');g.addColorStop(.17,'#fff6');g.addColorStop(1,'#fff0');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }),{...overlay,opacity:.57},true,false);
  material('stain',painted(512,512,(ctx,w,h)=>{
    // branching stress fractures, spalled edges and embedded shrapnel
    function split(x,y,a,length,thick) {
      for (let j=0;j<length;j++) {
        ctx.beginPath();ctx.moveTo(x,y);
        const t=a+rand(-.75,.75);x+=Math.cos(t)*rand(4,10);y+=Math.sin(t)*rand(4,10);
        ctx.lineTo(x,y);
        ctx.lineWidth=thick*(1-j/length)+.5;ctx.strokeStyle='#322d26c7';ctx.stroke();
        if (rng()<.16 && thick>1.4) split(x,y,a+rand(-1.3,1.3),length*.33,thick*.6);
      }
    }
    for (let j=0;j<7;j++)split(231,268,j*tau/7,rand(9,38),rand(1.7,5));
    for (let j=0;j<2400;j++) {
      const a=rng()*tau,r=170*rng()**3;
      const x=231+Math.cos(a)*r,y=268+Math.sin(a)*r;
      ctx.fillStyle=pick(['#452f1ad5','#28241cb4','#fff2ceaf','#34241255']);
      ctx.fillRect(x,y,rand(1,8),rand(1,5));
    }
    for (let j=0;j<12;j++){
      const x=rand(150,330),y=rand(166,336),r=rand(4,11);
      for (const [d,c,s] of [[3,'#ffefc5aa',1.6],[0,'#583f2db4',1.55],[0,'#241b15f6',1]]) {
        ctx.beginPath();ctx.arc(x,y+d,r*s,0,tau);ctx.fillStyle=c;ctx.fill();
      }
    }
  }),overlay,false,false);
  /*@@include(signs.js)*/
  // One inexpensive prop texture for posted schedules and loose paperwork.
  material('notice',painted(640,384,(ctx,w,h)=>{
    const old=seed;
    ctx.fillStyle='#594435';ctx.fillRect(0,0,w,h);
    for(let i=0;i<19;i++) {
      ctx.save();ctx.translate(rand(86,w-86),rand(91,h-90));ctx.rotate(rand(-.21,.21));
      ctx.fillStyle='#1c1714a1';ctx.fillRect(-55,-78,128,170);
      ctx.fillStyle=pick(['#cdb694','#c8c8ba','#eee7c7','#d7dbca']);ctx.fillRect(-60,-83,120,166);
      ctx.fillStyle=pick(['#415c4e','#6a594a','#8c3f32']);ctx.fillRect(-51,-68,102,13);
      for(let k=0;k<13;k++){
        ctx.fillRect(50,-47+k*9,-rand(40,101),rand(1,3));
        if(k%2===0)ctx.fillRect(38,-47+k*9,-rand(32,77),1.5);
      }
      ctx.fillStyle=pick(['#752a16','#40625b']);ctx.beginPath();ctx.arc(0,-75,5,0,tau);ctx.fill();
      ctx.restore();
    }
    seed=old;
  }));
  // Only the large opaque batches need spatial partitions. Small props, signage
  // and translucent effects stay grouped by material, preserving blend order.
  let group, batches, walls, level, tint;
  const stride=11; // position, linear colour, normal, UV
  // The offline light baker consumes the original eleven-float vertices.
  const compact=typeof renderer!=='undefined'&&typeof Float16Array!=='undefined';
  // A storey needs many similarly sized opaque batches. Reuse their staging
  // buffers across floors and keep only exact-length copies on the meshes.
  const spare=[];
  const pooledBatch=mat=>mat==='wall'||mat==='solid'||mat==='far';
  function newBatch(mat) {
    const large=pooledBatch(mat);
    if(large&&spare.length)return spare.pop();
    // Reserve enough for a typical region. Larger street batches can grow.
    const size=large?12288:(mat==='tile'||mat==='ao'||mat==='road')?4096:512;
    return {data:new Float32Array(size*stride),idx:new Uint16Array(size*1.5),verts:0,count:0};
  }
  function growBatch(b) {
    // Triangles and quads use at most six indices per four vertices.
    const data=new Float32Array(b.data.length*2),idx=new Uint16Array(b.idx.length*2);
    data.set(b.data);idx.set(b.idx);
    b.data=data;b.idx=idx;
  }
  function region(mat,x,y,z) {
    if(level===undefined) {
      if(mat==='far')return (x>0?1:0)+(z>0?2:0)+(Math.abs(x)>Math.abs(z)?4:0);
      if(mat==='wall'||mat==='solid')return x>0?1:0;
    } else if(mat==='wall'&&level<4){
      if(level===0 && y>3.61)return 12;
      return (x<-4.5?0:x>4.5?2:1)+(z<-4?0:z<4?3:level===0&&z>=12.2?9:6);
    } else if(mat==='solid'||mat==='wall')return (x>0?1:0)+(z>0?2:0);
    return 0;
  }
  let ox=0,oz=0,co=1,si=0;
  function basis(x,z,a,fn) {
    const X=ox,Z=oz,C=co,S=si;
    ox=x;oz=z;co=Math.cos(a);si=Math.sin(a);
    fn();
    ox=X;oz=Z;co=C;si=S;
  }
  function begin(label) {
    group=new T.Group(); group.name=label;scene.add(group);batches={};
    group.matrixAutoUpdate=false;
  }
  const cuts=mapCuts(),screens=[];
  function finish() {
    for (const [mat,regions] of Object.entries(batches)) for(const b of regions) {
      if(!b)continue;
      const g = new T.BufferGeometry();
      // Keep exact positions and UV repeat counts. Half floats preserve
      // colours above white and cut six floats per vertex to twelve bytes.
      let base,shade;
      if(compact){
        const src=b.data,p=new Float32Array(b.verts*5),c=new Float16Array(b.verts*6);
        for(let i=0,j=0,k=0;i<b.verts*stride;i+=stride){
          p[j++]=src[i];p[j++]=src[i+1];p[j++]=src[i+2];
          p[j++]=src[i+9];p[j++]=src[i+10];
          for(let q=3;q<9;q++)c[k++]=src[i+q];
        }
        base=new T.InterleavedBuffer(p,5);shade=new T.InterleavedBuffer(c,6);
      }else base=shade=new T.InterleavedBuffer(b.data.slice(0,b.verts*stride),stride);
      g.setAttribute('position',new T.InterleavedBufferAttribute(base,3,0));
      g.setAttribute('color',new T.InterleavedBufferAttribute(shade,3,compact?0:3));
      g.setAttribute('normal',new T.InterleavedBufferAttribute(shade,3,compact?3:6));
      g.setAttribute('uv',new T.InterleavedBufferAttribute(base,2,compact?3:9));
      g.setIndex(new T.BufferAttribute(b.idx.slice(0,b.count),1));
      const m=new T.Mesh(g,materials[mat]);
      if(mat!=='sleeve'&&!m.material.transparent)cuts.prepare(m,64);
      g.computeBoundingBox();
      if(mat==='sleeve')g.boundingBox.expandByScalar(1.76);
      g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
      m.name=mat;
      if(b.paper){m.userData.paper=b.paper;b.paper=null}
      m.castShadow=materials[mat].userData.cast;
      m.receiveShadow=!materials[mat].isMeshBasicMaterial && mat!=='city' && mat!=='far';
      m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;
      m.userData.bounds=g.boundingBox.clone();
      if(level===undefined && !materials[mat].transparent)m.renderOrder=mat==='far'?4:3;
      else if(mat==='bodywork')m.renderOrder=-3;
      else if(mat==='wall')m.renderOrder=-2;
      else if(mat==='tile'||mat==='road')m.renderOrder=-1;
      if (mat==='ao' || mat==='edge') m.renderOrder=1;
      group.add(m);
      if(level===0)for(const span of frontage)if(span.b===b){span.mesh=m;delete span.b}
      if(pooledBatch(mat)){
        b.verts=b.count=0;
        spare.push(b);
      }
    }
    if(level===floors.length-1)spare.length=0;
    batches={};return group;
  }
  // The flyers use the same paint and draw calls as furniture. Preserve
  // their ranges so a round passes through paper to the surface behind it.
  function paperLayer(draw){
    const old=(batches.solid||[]).map(b=>b?.count||0);
    draw();
    (batches.solid||[]).forEach((b,i)=>{
      if(b&&b.count>(old[i]||0))(b.paper??=[]).push(old[i]||0,b.count);
    });
  }
  const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5];
  // Quad winding is counterclockwise. Point order starts at lower left.
  function quad(mat,c,p,q,r,s,du=1,dv=1,u=0,v=0,shade=1,top=shade) {
    // Subdivide only long uninterrupted plaster faces, preserving texture scale.
    if(level<4 && mat==='wall' && p[1]<3.62 && p[2]<14.7){
      if(Math.abs(p[0]-q[0])+Math.abs(p[2]-q[2])>2.18){
        const P=mid(p,q),S=mid(s,r);
        quad(mat,c,p,P,S,s,du/2,dv,u,v,shade,top);
        quad(mat,c,P,q,r,S,du/2,dv,u+du/2,v,shade,top);
        return;
      }
      if(Math.abs(p[1]-s[1])+Math.abs(p[2]-s[2])>2.18){
        const P=mid(p,s),Q=mid(q,r),l=(shade+top)/2;
        quad(mat,c,p,q,Q,P,du,dv/2,u,v,shade,l);
        quad(mat,c,P,Q,r,s,du,dv/2,u,v+dv/2,l,top);
        return;
      }
    }
    const mx=(p[0]+r[0])*.5,mz=(p[2]+r[2])*.5;
    const key=region(mat,ox+mx*co+mz*si,(p[1]+r[1])*.5,oz+mz*co-mx*si);
    const b=(batches[mat]??=[])[key]??=newBatch(mat);
    const j=b.verts, corners=r===s?3:4;
    b.verts+=corners;
    if(b.verts*stride>b.data.length)growBatch(b);
    if(b.verts>65535)throw new Error('Map batch exceeds 16-bit index capacity');
    let a=q[0]-p[0],e=q[1]-p[1],f=q[2]-p[2],g=s[0]-p[0],h=s[1]-p[1],i=s[2]-p[2];
    let nx=e*i-f*h,ny=f*g-a*i,nz=a*h-e*g;
    const n=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const tx=(nx*co+nz*si)*n,tz=(nz*co-nx*si)*n;
    const color=rgb(c),d=b.data,idx=b.idx,ty=ny*n,U=u+du,V=v+dv;
    let k=j*stride;
    for (let t=0;t<corners;t++) {
      const pt=t===0?p:t===1?q:t===2?r:s,l=t<2?shade:top;
      d[k++]=ox+pt[0]*co+pt[2]*si;d[k++]=pt[1];d[k++]=oz+pt[2]*co-pt[0]*si;
      d[k++]=color[0]*l;d[k++]=color[1]*l;d[k++]=color[2]*l;
      d[k++]=tx;d[k++]=ty;d[k++]=tz;
      d[k++]=t===1||t===2?U:u;d[k++]=t<2?v:V;
    }
    let at=b.count;
    idx[at++]=j;idx[at++]=j+1;idx[at++]=j+2;
    if(corners===4){idx[at++]=j+2;idx[at++]=j+3;idx[at++]=j;}
    b.count=at;
  }
  // Boxes and flat decals can share these corners because quad consumes
  // all its points synchronously, including any plaster subdivisions.
  const boxPoints=Array.from({length:8},()=>[0,0,0]);
  function box(x,y,z,w,h,d,c=plaster,m='wall',angle=0,tilt=0,l=1) {
    const X=w/2,Y=h/2,Z=d/2,cs=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
    function pair(front,back,a,b) {
      const dx=a*ct-b*st;
      front[0]=x+dx*cs+Z*sn;back[0]=x+dx*cs-Z*sn;
      front[1]=back[1]=y+b*ct+a*st;
      front[2]=z+Z*cs-dx*sn;back[2]=z-Z*cs-dx*sn;
    }
    const a=boxPoints[0],b=boxPoints[1],u=boxPoints[2],v=boxPoints[3];
    const e=boxPoints[4],f=boxPoints[5],p=boxPoints[6],q=boxPoints[7];
    pair(a,e,-X,-Y);pair(b,f,X,-Y);pair(u,p,X,Y);pair(v,q,-X,Y);
    const s=m==='city'?14:3.85+.56*Math.sin(ox+x*.78+oz+z*2),A=w/s,B=h/s,D=d/s;
    const t=m==='city'?0:(ox+x+z)*.387, off=m==='city'?0:y/s-B/2+.39*Math.sin(x+oz*7+z);
    const base = h>1.45 && y-Y<.15 && m!=='city' ? .62*l : l;
    quad(m,c,a,b,u,v,A,B,t,off,base,l);quad(m,c,f,e,q,p,A,B,t,off,base,l);
    quad(m,c,b,f,p,u,D,B,t,off,base,l);quad(m,c,e,a,v,q,D,B,t,off,base,l);
    quad(m,c,v,u,p,q,A,D,t,off,l);
    if (y-Y>.01 || angle || tilt) quad(m,c,e,f,b,a,A,D,t,off,l*.7);
  }
  // Keep only the previous and current pair of points on the two rims.
  const tubeDir=new T.Vector3(),tubeU=new T.Vector3(),tubeV=new T.Vector3();
  const tubePoints=Array.from({length:4},()=>[0,0,0]);
  const tubeRings=[];
  function tube(from,to,r,c=iron,m='solid',sides=6,r2=r) {
    const dir=tubeDir.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
    const len=dir.length(),w=tau*r/sides*.28;
    dir.multiplyScalar(1/(len||1));
    const u=(Math.abs(dir.y)<.93?tubeU.set(0,1,0):tubeU.set(0,0,1)).cross(dir).normalize();
    const v=tubeV.crossVectors(dir,u);
    const ring=tubeRings[sides]??=Array.from({length:sides+1},(_,i)=>[Math.cos(i*tau/sides),Math.sin(i*tau/sides)]);
    for(let i=0;i<=sides;i++){
      const cc=ring[i][0],ss=ring[i][1],k=(i&1)*2;
      const x=u.x*cc+v.x*ss,y=u.y*cc+v.y*ss,z=u.z*cc+v.z*ss;
      const a=tubePoints[k],b=tubePoints[k+1];
      a[0]=from[0]+x*r;a[1]=from[1]+y*r;a[2]=from[2]+z*r;
      b[0]=to[0]+x*r2;b[1]=to[1]+y*r2;b[2]=to[2]+z*r2;
      if(!i)continue;
      const p=tubePoints[2-k],q=tubePoints[3-k];
      quad(m,c,p,a,b,q,w,len*.28,i*w,0,.8,1);
      if(r>.08)quad(m,c,q,b,to,to);
      if(r>.08&&dir.y<.9)quad(m,c,a,p,from,from);
    }
  }
  function cable(a,b,sag,r=.014,c=shadow,m='solid') {
    let p=a;
    for(let i=1;i<=9;i++){
      const t=i/9,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t];
      tube(p,q,r,c,m,3);p=q;
    }
  }
  function flat(m,c,x,z,w,d,y=.011,a=0,u=1,v=1) {
    const cs=Math.cos(a),sn=Math.sin(a);
    for(let i=0;i<4;i++){
      const p=boxPoints[i],dx=i===1||i===2?w/2:-w/2,dz=i<2?d/2:-d/2;
      p[0]=x+dx*cs+dz*sn;p[1]=y;p[2]=z+dz*cs-dx*sn;
    }
    quad(m,c,boxPoints[0],boxPoints[1],boxPoints[2],boxPoints[3],u,v);
  }
  function panel(m,c,x,y,z,w,h,face=1,k=-1) {
    const a=x-w/2*face,b=x+w/2*face,lo=y-h/2,hi=y+h/2;
    const uv=k<0?(m==='wall'||m==='far'?[w/3.53,h/3.53,x/3.53,y/3.53]:[]):signUV[k];
    quad(m,c,[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z],...uv);
  }
  function sign(k,x,y,z,w,face=1) {
    box(x,y,z,w+.035,w/2+.035,.05,iron,'solid');
    panel('signs',white,x,y,z+face*.028,w,w*.5,face,k);
  }
  function facadeSign(s){
    // Stand clear of the torn valance. The upper brackets bite into the
    // awning fascia and a pair of diagonal stays supports the bottom rail.
    const x=s*6.49,y=s<0?2.91:2.83,z=14.61,w=3.16,h=1.24;
    const tilt=s<0?0:.05,cs=Math.cos(tilt),sn=Math.sin(tilt);
    const corner=(u,v)=>[x+u*cs-v*sn,y+u*sn+v*cs,z+.047];
    for(const t of [-1,1]){
      const u=x+t*1.43,anchor=s>0&&t<0?2.91:3.15;
      box(u,anchor,14.45,.084,.13,.31,iron,'solid');
      tube([u,anchor-.07,13.88],[u,y+t*1.43*sn-.51,z-.02],.029,iron,'solid',4);
      const v=t*(h/2+.013);
      box(x-v*sn,y+v*cs,z+.012,w+.068,.034,.124,t>0?0x847760:iron,'solid',0,tilt);
    }
    box(x,y,z,w+.05,h+.05,.088,iron,'solid',0,tilt);
    quad('signs',white,corner(-w/2,-h/2),corner(w/2,-h/2),
      corner(w/2,h/2),corner(-w/2,h/2),...signUV[s<0?1:14]);
  }
  function solid(x,z,w,d,h,y=0) {
    walls.push({ x:ox+x*co+z*si, z:oz+z*co-x*si,
      w:Math.abs(co)*w+Math.abs(si)*d,d:Math.abs(co)*d+Math.abs(si)*w,h,y });
  }
  function mass(x,z,w,d,h,y=0,c=plaster,m='wall') {
    solid(x,z,w,d,h,y);box(x,y+h/2,z,w,h,d,c,m);
    if (!y) {
      flat('ao',0x181208,x,z,w*1.65+1.35,d*1.65+1.35);
      for (const s of [-1,1]) {
        panel('edge',0x170d07,x,.31,z+s*(d*.5+.006),w,.62,s);
        const a=x-s*w/2,b=x+s*w/2,F=z+s*d*.5,G=F+s*.6;
        quad('edge',0x1f1810,[b,.009,F],[a,.009,F],[a,.009,G],[b,.009,G]);
      }
    }
  }
  // Exterior skyline. Its y offset changes with the player's elevation.
  function tank(x,y,z,r,m='far') {
    const c=pick([shadow,iron,0xc5bb9f,0x655a48]);
    tube([x,y,z],[x,y+r*2,z],r,c,m,10);
    for(const h of [.17,.95,1.85])tube([x,y+h*r,z],[x,y+(h+.07)*r,z],r*1.04,0x928874,m,10);
    tube([x,y+r*2,z],[x,y+r*2.2,z],r*.43,iron,m,8);
  }
  function city() {
    begin('District | Al Noor');
    // Reserve the original 413 apartment and 195 smoke draws. All new
    // skyline work has a private stream, so it cannot reshuffle the floors.
    for(let i=0;i<608;i++)rng();
    const saved=seed;
    seed=0x76c10;
    /*@@include(city.js)*/
    seed=saved;
    // A run of low shops and tangled overhead utility lines along the street.
    for(const s of [-1,1])basis(-s*18,14,s*pi/2,()=>{
      box(0,2.71,-2,31,5.78,4,0xd7c4a5);
      for(let j=-2;j<=2;j++) {
        const x=j*6.1;
        box(x,1.54,.13,5.2,3.08,.28,iron,'solid');
        // A single angled strip per shutter slat. The backing shows in the gaps.
        for(let t=0;t<18;t++){
          const y=.05+t*.165,l=rand(.8,1.1),a=x-2.525,b=x+2.525;
          quad('wall',0x827663,[a,y,.33],[b,y,.33],[b,y+.157,.38],[a,y+.157,.38],
            1.23,.038,a,y*.24,l*.49,l);
        }
        sign([12,6,7,15,6][j+2],x,4.46,.024,3.72);
        box(x,3.35,.6,5.62,.17,1.55,pick([green,rust,rock]),'solid');
        tube([x-2.7,-.18,.12],[x-2.7,3.1,.12],.13,iron);
      }
      box(0,5.7,0,31,.28,.8,rock);
      // Centre stays also pick up the two leads from the clinic at z=15.53.
      const poles=[-12.25,-s*1.53,11.75];
      for(let j=0;j<3;j++) {
        const x=poles[j];
        tube([x+.25,-.18,1.6],[x,8,1.6],.17,iron,'solid',7,.095);
        for (let i=0;i<2;i++) box(x,7.1+i*.65,1.58,.13,.12,2.65,iron,'solid');
        if(j===1){
          box(x-s*1.13,7.7,1.65,2.45,.14,.14,iron,'solid');
          tube([x,6.52,1.6],[x-s*1.74,7.7,1.65],.055,iron,'solid',4);
        }
        if(j<2)for (let i=0;i<5;i++)
          cable([x,7.75,.53+i*.52],[poles[j+1],7.75,.53+i*.52],rand(.37,1.4));
      }
    });
    for(let j=0;j<5;j++) {
      const z=rand(15.5,16.7);
      cable([-16.35,7.7,z],[16.35,7.7,z+rand(0,1)],rand(1.3,2.8),rand(.013,.028));
    }
    return finish();
  }
  // Jagged holes are built from actual fractured surfaces. Each strip has a
  // lit front, dark rear and exposed concrete return following the same seam.
  function broken(left,right,base,depth,profile,flip=false,z=0) {
    const f=z+depth/2,b=z-depth/2;
    let x=left,y=profile[0];
    for (let j=1;j<profile.length;j++){
      const u=left+(right-left)*j/(profile.length-1),v=profile[j];
      const a=[x,base,f],c=[u,base,f],d=[u,v,f],e=[x,y,f];
      const A=[x,base,b],C=[u,base,b],D=[u,v,b],E=[x,y,b];
      const pigment=pick([plaster,plaster,0xe2d5bf,0xf1e6d5]);
      const uv=[(u-x)/3.5,Math.abs(y+v-2*base)/7,x/3.5,0];
      const core=pick(cement);
      if(flip) {
        quad('wall',pigment,c,a,e,d,...uv);quad('wall',rock,A,C,D,E,...uv);
      } else {
        quad('wall',pigment,a,c,d,e,...uv);quad('wall',rock,C,A,E,D,...uv);
      }
      const [l,r,L,R]=flip?[d,e,D,E]:[e,d,E,D];
      quad('wall',core,l,r,R,L);
      if (rng()<.41) {
        const p=[u,v,z+rand(-.08,.08)],q=[u+rand(-.2,.2),v+(flip?-1:1)*rand(.15,.68),z+rand(-.18,.18)];
        tube(p,q,.017,rust,'solid',4);
      }
      x=u;y=v;
    }
  }
  function rubbleFrame(x,y,z,a,yaw,pitch) {
    const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const cy=Math.cos(yaw),sy=Math.sin(yaw);
    return (u,v,d,p=[])=>{
      const b=v*cp-d*sp,k=d*cp+v*sp,l=u*ca-b*sa;
      p[0]=x+l*cy+k*sy;p[1]=y+u*sa+b*ca;p[2]=z+k*cy-l*sy;
      return p;
    };
  }
  // A fracture runs through the whole section. Keep the cast faces planar,
  // but let the plaster lip, exposed stones and torn soffit break separately.
  function wreckedSlab(x,y,z,w,a,yaw=0,pitch=0,depth=1.74,thick=.29) {
    const pt=rubbleFrame(x,y,z,a,yaw,pitch);
    const h=thick/2,D=depth/2;
    // Seven larger breaks with finer chips along each. Keep detail draws
    // local so changing the chips does not reshuffle the rest of the map.
    const breaks=Array.from({length:7},()=>({
      setback:rand(.02,.29)*depth,core:pick(cement),
      chips:Array.from({length:3},()=>[rand(-.068,.084),rand(.05,.96)])
    }));
    const saved=seed;
    const n=breaks.length*3,step=w/n;
    let prev;
    const bars=[],cracks=[];
    for(let i=0;i<=n;i++){
      const section=breaks[Math.min(6,Math.floor(i/3))];
      const [jag,cut]=section.chips[i%3],end=i===0?-1:i===n?1:0;
      const u=i*step-w*.5+(end?0:rand(-.24,.24)*step);
      const f=D-section.setback+jag,loss=thick*(.08+.54*cut);
      const back=u-end*step*.74;
      const A=pt(back,h,-D),B=pt(u,h,f-loss),C=pt(u,h-loss*.74,f);
      const E=pt(u,-h+thick*rand(.07,.35),f+rand(-.11,.075)),F=pt(u,-h,f-.09);
      const G=pt(back,-h,-D);
      if(prev){
        const [p,q,r,s,t,v,U,front]=prev;
        const du=(u-U)*.36,off=U*.36+x;
        quad('wall',0xd7cbba,q,B,A,p,du,depth*.34,off,z,1,.81);
        quad('wall',0x9c9489,v,G,A,p,du,.12,off,z,.42,.64);
        quad('wall',rock,v,G,F,t,du,depth*.34,off,z,.34,.56);
        quad('wall',0xd4c6ac,r,C,B,q,du*2,.094,off,.77,.68,1.07);
        // The coarse aggregate is sampled from exposed concrete in the atlas.
        const shade=rand(.54,.91);
        const apex=pt((u+U)*.5,rand(-.26,.15)*h,(f+front)*.5+rand(-.057,.091));
        quad('wall',section.core,s,E,apex,apex,.048,.033,.735,.821,.36,shade*.72);
        quad('wall',section.core,E,C,apex,apex,.041,.031,.753,.835,.53,shade);
        quad('wall',0xd0c4b2,C,r,apex,apex,.044,.041,.736,.843,.84,shade);
        quad('wall',section.core,r,s,apex,apex,.039,.038,.739,.823,.56,shade);
        quad('wall',0xb6ac9e,t,F,E,s,du,.078,off,.84,.31,.53);
      }
      if(end){
        const rim=end<0?[A,G,F,E,C,B]:[A,B,C,E,F,G];
        for(let j=1;j<5;j++)
          quad('wall',section.core,rim[0],rim[j],rim[j+1],rim[j+1],.23,.11,.61,.78,.39,.76);
      }
      prev=[A,B,C,E,F,G,u,f];
      if(i%3===1 || (i>10 && i<14))bars.push([u,f]);
      if(i===5 || i===13)cracks.push([u,f-loss]);
    }
    // Bars leave the same reinforcement layer in small groups. A few stay
    // tied together up to the first kink, then splay under the fallen load.
    let last;
    for(const [u,f] of bars){
      const c=pick([0x5c4b40,0x574b42,0x664b3c,0x483e36]);
      const lifted=y<2 && x<0 && u<-.17;
      const len=rand(.22,.81),drift=rand(-.29,.23),drop=lifted?rand(-.73,-.46):rand(.09,.54);
      const root=pt(u,-h*.24,f-.19),bend=pt(u+drift*.17,-h*.29,f+len*.37);
      const knee=pt(u+drift*.57,-drop*.46,f+len*.86);
      const tip=pt(u+drift,-drop,f+len);
      tube(root,bend,.012,c,'solid',4);
      tube(bend,knee,.012,c,'solid',4);
      tube(knee,tip,.012,c,'solid',4,.01);
      if(lifted){
        const curl=pt(u+drift+.18,-drop+.067,f+len-.11);
        tube(tip,curl,.01,c,'solid',3);
        tube(curl,pt(u+drift+.41,-drop-.11,f+len-.37),.01,c,'solid',3);
      }
      if(last && u>-.15 && u<w*.31)tube(last,bend,.009,iron,'solid',3);
      last=bend;
    }
    if(y<2)for(let i=0;i<39;i++){
      const size=rand(.024,.14);
      rubbleChip(rand(-.41,.41)*w,h,rand(-.38,.09)*depth,size,size*.78,size*.53,rng()*tau,pick(cement),false,pt);
    }
    // Taper the split away from the torn edge across the cast skin.
    if(y<2)for(let [u,d] of cracks){
      const dir=u<0?1:-1;
      let left=pt(u-.012,h+.003,d-.03),right=pt(u+.012,h+.003,d-.03);
      for(let i=0;i<9 && d>-.78*D;i++){
        u+=dir*rand(-.062,.147);d-=rand(.06,.16);
        const p=pt(u,h+.003,d),q=pt(u+.002*(10-i),h+.003,d);
        quad('wall',0x605547,left,right,q,p,.018,.09,u,d,.67,.81);
        left=p;right=q;
      }
    }
    seed=saved;
  }
  function outdoorAC(x,y,z) {
    floors[0].compressors.push([x,y,z]);
    for(const s of [-1,1])box(x+s*.311,y-.365,z-.051,.052,.064,.53,iron,'solid');
    cable([x+.45,y-.34,z],[x+.74,y+.04,z-.22],.64,.025);
  }
  // Remember only contiguous exterior spans. The flyaway can draw the
  // actual street and tilt each upper floor with no copy of the vertex data.
  const frontage=[],edgeOfBatch=new Map();
  function endElevation(floor){
    for(const key in batches)for(const b of batches[key])if(b){
      const start=edgeOfBatch.get(b)||0;
      if(floor>=0&&start<b.count)frontage.push({floor,b,start,length:b.count-start});
      edgeOfBatch.set(b,b.count);
    }
  }
  function upperFacade() {
    // Street-facing cutaway. A collapsed centre reveals successive floor slabs.
    for(let k=1;k<=3;k++) {
      const y=k*3.82;
      deck(y-.24,11.8);
      box(0,y+1.68,-6.55,27.7,3.57,.45,0x716552);
      box(0,y+1.6,7.54,24,3.34,.38,0x584d42);
      for (const s of [-1,1]) {
        const x=s*9.64,open=k===1&&s>0;
        box(x,y-.14,12.62,8.68,.36,2.2,rock);
        box(open?10.99:x,y+.45,13.03,open?5.9:8.6,.92,.44,plaster);
        box(x,y+3.14,13.03,8.6,.92,.44,plaster);
        panel('edge',shadow,open?10.99:x,y+2.73,13.255,open?5.89:8.59,.62);
        for(let j=-1;j<2;j++){
          const a=x+j*2.72,glazed=rng()<.58,scarred=rng()<.42;
          if(open && j===-1){
            // The ambulance-side bay has lost its infill. A folded screen
            // survives behind the hanging cage of the corner column.
            box(7.2,y+1.6,11.47,3.6,3.21,.18,0x645645);
            box(8.28,y+1.6,12.18,.23,3.21,1.34,0x877661);
            curtain(7.06,y+2.62,11.96,.93,2.17,0xac8067);
            box(5.64,y+2.54,12.98,.52,.48,.56,rock,'wall',0,.18);
            for(let n=0;n<4;n++){
              const u=5.44+n*.132,v=12.89+.093*(n%3);
              const elbow=[u-.04*n,y+1.58+.06*n,v+.05*n];
              tube([u,y+2.42,v],elbow,.018,steel[0],'solid',4);
              tube(elbow,[u-.29+n*.15,y+.79+.28*Math.sin(n*4),v+.24],.017,steel[2],'solid',4);
            }
            tube([5.31,y+1.59,13.05],[5.94,y+1.76,13.27],.019,iron,'solid',4);
            continue;
          }
          box(a-1.2,y+1.72,13,.55,1.85,.44,plaster);
          quad('wall',0x635d54,[a-1.14,y+.9,12.79],[a+1.14,y+.9,12.79],
            [a+1.14,y+2.7,12.79],[a-1.14,y+2.7,12.79],.68,.5,a*.31,k,.51,.13);
          box(a,y+.91,13.05,2.32,.13,.67,rock);
          for(let t=-1;t<=1;t++)box(a+t*1.07,y+1.78,13,.065,1.77,.12,iron,'solid');
          box(a,y+2.25,13,2.15,.06,.12,iron,'solid');
          if(glazed)panel('solid',0x34454a,a+.49,y+1.56,13,1,1.16);
          if(scarred)panel('stain',white,a+.58,y+.51,13.258,2.7,2.45);
          if(k===1 && s<0 && j===1)shutter(a-1.08,a+1.08,y+2.72,13.21,1.04,.4,8,0x849184);
          if(k===2 && s>0 && j===0)shutter(a-1.08,a+1.08,y+2.72,13.21,.67,.79,6,0xb2a089);
        }
        box(s*13.73,y+1.75,12.9,.51,3.5,.64,rock);
        if(!open)box(s*5.66,y+1.75,12.98,.53,3.5,.56,rock);
        if(k<3 || s===1)outdoorAC(x+s*1.24,y+.58,13.52);
        if(k===1 || k===2&&s===-1) {
          const cut=open?1.25:0;
          box(x+cut/2,y-.08,14,6.72-cut,.22,1.64,rock);
          box(x+cut/2,y+.91,14.8,6.64-cut,.079,.08,iron,'solid');
          for(let j=open?-8:-13;j<=13;j++)box(x+j*.25,y+.48,14.8,.042,.95,.042,iron,'solid');
          if(open){
            box(6.89,y+.58,14.84,1.54,.081,.08,iron,'solid',.09,.45);
            for(let j=0;j<4;j++)box(6.4+.26*j,y+.015+.126*j,14.88-.026*j,.042,.69,.042,iron,'solid',0,.32);
          }
          panel('wall',s===-1?0x9d523a:green,x+.54,y+.34,14.86,1.56,1.3);
        }
        for(let i=0;i<15;i++)rng();
        lost(14);
      }
      clinicStorey(k,y);exposedRooms(k,y);
      for(let j=0;j<56;j++)rng();
      const sag=rand(1,2.53);
      if(k===1){
        const anchor=[-3.96,y+1.21,13.19];
        tube([-3.89,y+.38,12.96],anchor,.024,steel[2],'solid',4);
        cable([-5.51,y+2.84,13.26],anchor,1.31,.026);
        cable(anchor,[5.58,y+2.36,13.25],sag*.57,.02);
        // Staggered wall returns behind the breach catch light from the street.
        box(-2.52,y+H/2,10.43,2.31,H,.23,0x887860);
        box(-1.46,y+H/2,9.19,.18,H,2.32,0x594f42);
        box(-2.52,y+.62,10.56,2.31,1.24,.052,0x455b51);
        box(-1.39,y+1.25,10.61,.11,2.5,.13,iron);
        box(-.74,y+2.31,10.61,1.48,.11,.13,iron,'wall',0,-.23);
      }else cable([-5.4,y+3,13.26],[5.6,y+2,13.24],sag,.032);
      for(let j=0;j<3;j++)box(-3.9+j*2.8,y+1.74,9,.42,3.54,.42,rock);
      if(k===1)tornWard();
      if(k<3)endElevation(k);
    }
    for(const j of [-1,1]){
      box(j*9.75,15.21,12.6,8.44,.62,1.11,rock);
      box(j*10,15.62,12.6,7.9,.28,1.36,plaster);
      for(let i=0;i<2;i++)tube([j*13.4-i*.23,0,13.38],[j*13.4-i*.23,15.38,13.38],.087,iron);
    }
    cable([-10,14.6,13.44],[-16,7.7,15.53],2.65,.02);
    cable([7,11.31,13.44],[16,7.7,15.53],1.66,.026);
    cable([-9,8.54,14.75],[7.65,4.73,14.8],1.26,.021);
    // From above, use only the actual cisterns and stairwell. The
    // silhouette on the street needs its own distant tanks.
    endElevation(3);
    for(const j of [-1,1])tank(j*8,15.15,10,1.11);
  }
  // Reusable masonry, doors and perimeter windows.
  function wall(a,b,z=0,depth=.31,paint=true) {
    const w=b-a,x=(a+b)*.5;
    if(w<.03)return;
    mass(x,z,w,depth,H);
    const slab=walls.at(-1);
    screens[level].add(slab.x,slab.z,slab.w,slab.d,H);
    if (paint) {
      box(x,.57,z,w+.005,1.13,depth+.018,tint);
      box(x,1.2,z,w+.01,.065,depth+.02,tint);
      box(x,.084,z,w+.016,.168,depth+.039,iron);
    }
    const s=rng()>.5?1:-1;
    if(w>1.4 && rng()<.5)panel('stain',white,x+rand(-.17,.17)*w,rand(1.36,2.37),z+s*(depth/2+.016),Math.min(w,rand(.95,2.51)),rand(1,2.28),s);
    if(w>4) {
      box(x,H-.08,z,w,.13,depth+.067,rock);
      const dx=a+.33;
      box(dx,2.46,z,.04,2.25,depth+.067,iron,'solid');
      box(dx,1.39,z,.22,.3,depth+.11,rock);
      box(dx,1.4,z,.088,.16,depth+.126,iron,'solid');
    }
  }
  function door(x,w,z=0,k=-1) {
    const d=.32;
    mass(x,z,w,d,H-2.51,2.51);
    for(const s of [-1,1])solid(x+s*w/2,z,.11,d+.07,2.58);
    for(const s of [-1,1])box(x+s*w/2,1.29,z,.11,2.58,d+.07,iron);
    box(x,2.54,z,w+.09,.13,d+.07,iron);
    if(k>=0)for(const s of [-1,1])sign(k,x,3,z+s*.184,1.37,s);
  }
  function partition(x,z,a,w,openings) {
    basis(x,z,a,()=>{
      let left=-w/2;
      for (const [center,width,key] of openings){
        wall(left,center-width/2);door(center,width,0,key);left=center+width/2;
      }
      wall(left,w/2);
    });
  }
  function pier(x,z) {
    mass(x,z,.57,.57,H,0,0xd8cbb2);
    box(x,.53,z,.585,1.06,.585,tint);box(x,.1,z,.63,.2,.63,iron);
    box(x,H-.13,z,.91,.26,.91,rock);
  }
  function shellSide(x,z,a,w,brokenIndex) {
    basis(x,z,a,()=>{
      const cell=w/5;
      for (let j=-2;j<=2;j++){
        const u=j*cell,blast=j===brokenIndex,half=blast?cell*.43:1.53;
        wall(u-cell/2,u-half,0,.43);wall(u+half,u+cell/2,0,.43);
        if (blast) {
          const p=Array.from({length:19},(_,k)=>Math.max(.215,(Math.abs(9-k)-5)*.26)+rng()*.32);
          broken(u-half,u+half,0,.43,p);broken(u-half,u+half,H,.43,p.map(v=>H-v*.9),true);
          solid(u,0,half*2,.4,.4);
          debris(u,.67,1.74,52,.27,.36);
        } else {
          mass(u,0,half*2,.43,.91);
          box(u,.94,.032,half*2+.12,.093,.56,rock);
          mass(u,0,half*2,.43,H-2.85,2.85);
          box(u,2.65,0,half*2,.057,.097,iron,'solid');
          for(let n=-2;n<=2;n++){
            if(rng()<.21)continue;
            box(u+n*half/2,1.9,0,.058,1.91,.1,iron,'solid');
          }
          if (rng()<.31) {
            const dz=.207;
            for (let t=0;t<9;t++)box(u,2.84-.061*t,dz,2.93,.035,.073,0xa98d6e,'wall',0,t*.0037);
            cable([u+1.31,2.74,dz],[u+.82,2.51,dz],.92,.01);
          }
        }
      }
      if (level) {
        box(0,-.21,-.55,w,.34,1.65,rock);
        box(0,H+.15,-.57,w,.29,1.49,rock);
      }
      tube([-w/2,3.16,.39],[w/2,3.16,.39],.057,iron);
      cable([-w*.41,3.28,.45],[w*.34,3.4,.38],rand(.16,1.4));
    });
  }
  function ceiling(y,x,z,w,d) {
    const well=floors[level]?.up;
    const piece=(a,b,c,e)=>{if(b>a&&e>c)box((a+b)/2,y+.119,(c+e)/2,b-a,.24,e-c,0xd5c9b4)};
    const l=x-w/2,r=l+w,f=z-d/2,b=f+d;
    if(!well||y>4||well.x<l||well.x>r)return piece(l,r,f,b);
    const m=well.x+.86*well.side,i=m-1.76,j=m+1.76;
    piece(l,i,f,b);piece(j,r,f,b);
    if(well.dir<0)piece(i,j,-8.74,b);else piece(i,j,f,8.74);

  }
  function deck(y,front=13) {
    // Offset rectangular hole in the roof plate, with snapped beams and bars.
    ceiling(y,-8.6,0,10.8,26);
    ceiling(y,9.3,0,9.4,26);
    ceiling(y,.7,-8.5,7.8,9);
    ceiling(y,.7,(4+front)/2,7.8,front-4);
    for(const s of [-1,1]){
      const x=s===1?4.59:-3.19;
      for(let i=-6;i<=6;i++){
        box(x,y+.08,i*.62,rand(.12,.83),rand(.16,.38),.64,pick(cement),'wall',.085,rand(-.17,.17));
        if (rng()<.64)tube([x,y+.1,i*.62],[x-s*rand(.3,1.25),y+rand(-.63,.06),i*.62+.16],.02,iron,'solid',4);
      }
    }
    cable([-3.26,y+.1,2.73],[4.71,y+.1,1.23],.81,.021);
  }
  /*@@include(practicals.js)*/
  function ceilingDetails() {
    for(const x of [-9,8.5]) {
      for (let i=-1;i<=1;i++) {
        const z=i*7.83;
        const drop=rand(.09,.34);
        box(x,H-drop,z,1.81,.105,.52,iron,'solid');
        const lit=rng()<.67;
        box(x,H-drop-.056,z,1.69,.027,.42,lit?0xd0e9e9:rock,lit?'unlit':'wall');
        for(const s of [-1,1])box(x+s*.64,H-drop*.5,z,.011,drop,.013,iron,'solid');
      }
      for(let i=0;i<=2;i++)tube([x+2+i*.19,H-.19,-12.94],[x+2+i*.19,H-.19,12.94],i===0?.09:.056,i===1?rust:iron);
    }
    for(const z of [-8,-4.3,4.3,8])box(0,H-.118,z,27.7,.24,.38,rock);
    // Haze catches light inside the broken skylight.
    for(let i=0;i<2;i++) {
      const a=(-2.84+i*4.3),b=a+2.15;
      quad('shafts',0xfaf4cc,[a-2.1,.01,-.6],[b-2.1,.01,-.6],[b,H,.9],[a,H,.9]);
    }
  }
  material('shafts',painted(256,128,(ctx,w,h)=>{
    for(let j=0;j<w;j++){
      const k=Math.sin(pi*j/w)**2 * rand(.42,1);
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'rgba(255,255,255,'+k*.35+')');
      g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(j,0,1,h);
    }
  }),{...overlay,opacity:.47,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending},true,false);
  // The same switchback is present in both adjacent storeys. The closed
  // spine of the stairwell hides the handoff between their render batches.
  function stairwell(w,upper) {
    const base=upper?-3.82:0, X=u=>w.x+w.side*u, Z=t=>w.dir*t;
    const mid=X(.86),back=Z(12.63);
    const slab=(u,t,y,a,b,h,c=plaster,m='wall')=>box(X(u),base+y,Z(t),a,h,b,c,m);
    function wallPiece(u,t,y,a,b,h,c){
      solid(X(u),Z(t),a,b,h,base+y-h/2);
      slab(u,t,y,a,b,h,c);
    }
    // AI navigation reserves the well for the queue of following actors.
    solid(mid,Z(10.67),3.72,3.96,2.75);walls.at(-1).navOnly=true;
    for(const u of [-.90,2.62])wallPiece(u,10.69,3.31,.20,4.08,6.84);
    wallPiece(.86,9.95,3.31,.20,2.62,6.84);
    wallPiece(.86,12.64,3.31,3.72,.18,6.84);
    // Behind the first flight the upper storey has a full-height fire wall.
    wallPiece(0,8.74,4.81,1.54,.19,4.47);
    wallPiece(1.72,8.74,1.71,1.54,.19,3.64);
    wallPiece(1.72,8.74,6.56,1.54,.19,.29);
    slab(.86,10.67,6.77,3.72,4.17,.22);
    if(upper){
      // The fire door at the foot closes once the squad has passed.
      wallPiece(0,8.78,1.29,1.54,.11,2.6,0x485454);
      slab(0,8.86,1.1,1.27,.085,.10,iron,'solid');
      slab(0,8.86,1.77,.96,.05,.46,shadow,'solid');
    }
    // Walking uses a smooth ramp. Projectiles and vision see the actual
    // risers and landing instead, including the underside of the deck.
    const barriers=floors[level].rayOnly;
    slab(.86,11.98,.945,3.43,1.43,1.93,rock);
    barriers.push({x:mid,y:base-.02,z:Z(11.98),w:3.43,d:1.43,h:1.93});
    // Start on the aisle side of the pipe. More facets on the crown
    // give the worn enamel a narrow highlight above a dark underside.
    const rim=[[0,.72],[44,1.14],[63,2.7],[79,1],[129,.62],[180,.4],[241,.23],[305,.29]]
      .map(([a,l])=>[.039*Math.cos(a*pi/180),.039*Math.sin(a*pi/180),l]);
    const jamb=8.735,treadT=n=>8.70+(n+.5)*2.57/11;
    for(let f=0;f<2;f++){
      const u=f*1.72,treadY=n=>(f?21-n:n+1)*1.91/11;
      for(let n=0;n<11;n++){
        const t=treadT(n),rise=treadY(n);
        slab(u,t,rise/2-.02,1.6,.236,rise+.04,0xa29a89);
        slab(u,t,rise-.007,1.606,.237,.024,0xd8cfb8);
        barriers.push({x:X(u),y:base-.04,z:Z(t),w:1.606,d:.237,h:rise+.045});
        slab(u,t+(f?1:-1)*.086,rise+.007,1.555,.045,.01,n%10===0?0xd7aa47:0x544e46,'solid');
      }
      const slope=(f?-1.84:1.91)/2.57, railY=t=>base+2.82+Math.min(0,t-11.27)*slope;
      const run=1/Math.hypot(1,slope),rise=run*slope;
      for(const side of [-1,1]){
        const x=X(u+side*.675),out=side*w.side,inner=side===(f?-1:1);
        const gap=inner?.085:.125,wall=x+out*gap;
        let last,offset;
        // Sweep in the slope plane at the door and horizontally around
        // the landing. The two inside rails share their final ring.
        function section(t,d,turn,k){
          const c=Math.cos(turn),s=Math.sin(turn),a=t<11.27?run:1,b=t<11.27?rise:0;
          const y=railY(t);
          const ring=rim.map(([l,v])=>[x+out*(d-l*c),y+v*a+l*s*b,Z(t+l*s*a-v*b)]);
          // Keep the same strip of fine grain on both copies of the well.
          const uv=w.from*.21+(inner?.23:-.23)+(f?k:-k);
          if(last){
            const [A,B,lo,hi]=out*w.dir>0?[last,ring,offset,uv]:[ring,last,uv,offset];
            for(let i=0;i<rim.length;i++){
              const j=(i+1)%rim.length,paint=i===1||i===2?0xb2c4bf:0x86a6a1;
              quad('wall',paint,A[i],B[i],B[j],A[j],hi-lo,.011,lo,.432+i*.011,rim[i][2],rim[j][2]);
            }
          }
          last=ring;offset=uv;
        }
        for(let i=0;i<=2;i++){
          const angle=(i-2)*pi/4;
          section(jamb+gap*run*(1+Math.sin(angle)),gap*(1-Math.cos(angle)),angle,1-i*.022);
        }
        section(10,0,0,.51);
        section(11.236,0,0,.074);
        section(11.314,.013,pi/6,.05);
        section(11.365,.063,pi/3,.025);
        section(11.38,inner?.185:gap,pi/2,0);

        // Seat the uprights on the treads and brace the last one against
        // the wall just before the end of the spine. The upper deck
        // overlaps tread zero on the return flight.
        for(const n of [f?1:0,5,10]){
          const t=treadT(n),z=Z(t),y=base+treadY(n)+.005;
          flat('ao',0x251912,x,z,.21,.194,y+.002);
          flat('solid',0x725f50,x,z,.078,.095,y+.003);
          tube([x,y,z],[x,railY(t),z],.022,0x526762,'solid',4);
        }
        function wallPad(mat,c,t,d,y,r,h){
          const face=wall-out*d,a=Z(t)-out*r,b=Z(t)+out*r;
          quad(mat,c,[face,y-h,a],[face,y-h,b],[face,y+h,b],[face,y+h,a],1,1,0,0,.46,1);
        }
        const t=treadT(10),z=Z(t),y=railY(t)-.153;
        wallPad('ao',0x29190e,t,.003,y-.028,.105,.194);
        wallPad('solid',0x42352e,t,.004,y,.046,.08);
        wallPad('solid',0x826a55,t,.008,y,.041,.075);
        tube([wall,y,z],[x,y,z],.015,0x63736c,'solid',4);
        for(const s of [-1,1])wallPad('solid',0xd0c8b8,t,.011,y+.051*s,.009,.009);
        wallPad('ao',0x29190e,jamb,.003,railY(jamb),.057,.132);
        wallPad('solid',0x614d41,jamb,.005,railY(jamb),.052,.062);
      }
    }
    slab(.86,12.53,2.4,3.36,.035,1.01,trim[w.from]);
    slab(.86,12.51,2.99,3.36,.028,.052,trim[w.from]);
    // Measure back from the five glare samples on the glass. The shallow
    // version under the lintel tilts out a little towards the approach.
    function emergency(x,y,z,down=false){
      stripLight(x,y,z);
      basis(x,z,w.dir>0?pi:0,()=>{
        const paint=0x9eadab,end=.622;
        const point=(u,[h,d])=>down?[-u,y+d*.31-h*.18,-h*.84]:[u,y+h,-d];
        function band(m,c,a,b,p,q,l=1,t=l){
          quad(m,c,point(a,p),point(b,p),point(b,q),point(a,q),1,1,0,0,l,t);
        }

        // A folded rim leads back to the narrower foot against the plaster.
        const ring=(r,lo,hi,d)=>[point(-r,[lo,d]),point(r,[lo,d]),point(r,[hi,d]),point(-r,[hi,d])];
        const bezel=ring(.68,-.069,.069,.081),lip=ring(.682,-.075,.075,.099);
        const foot=down?ring(.62,.15,.23,.46):ring(.621,-.042,.042,.229);
        if(!down)panel('ao',0x29180f,0,y-.018,-.223,1.98,.374);
        quad('solid',paint,...bezel);
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          quad('solid',paint,lip[i],lip[j],bezel[j],bezel[i],1,1,0,0,.48,2.1);
          quad('solid',paint,foot[i],foot[j],lip[j],lip[i],1,1,0,0,.17,1.32);
        }

        // Leave a broad central pane for the light baker between the flutes.
        const profile=[[-.062,.081],[-.058,.035],[-.041,0],[.041,0],[.063,.081]];
        const glass=(p,q,a,b)=>band('unlit',0xffc47e,-end,end,p,q,a,b);
        glass(profile[0],profile[1],.11,.56);
        glass(profile[1],profile[2],1.1,.43);
        glass(profile[2],[-.025,0],.78,.54);
        glass([-.025,0],[.025,0],1.08,1.51);
        glass([.025,0],profile[3],.54,.87);
        glass(profile[3],profile[4],.84,.12);

        // Wrap the clips and caps around the same profile. A slice through
        // the contact texture softens their shadows on the diffuser.
        const wrap=([h,d])=>[h*1.052,d*1.04-.003];
        const tint=(u,[h,d])=>point(u,[h*1.014,d-.001]);
        function shade(a,b,p,q,u,du){
          quad('ao',0x521f09,tint(a,p),tint(b,p),tint(b,q),tint(a,q),du,.02,u,.49);
        }
        for(const s of [-1,1]){
          const stud=s*.651,clip=s*.412,socket=s*.562;
          for(let i=0;i<profile.length-1;i++){
            const p=profile[i],q=profile[i+1];
            band('solid',paint,stud-.029,stud+.029,p,q,.52,1.74);
            band('solid',0xdcb88d,clip-.008,clip+.008,wrap(p),wrap(q),.21,2.21);
            shade(socket-.063,socket+.063,p,q,s>0?0:.5,.5);
            if(i===1||i===2)shade(clip-.034,clip+.034,p,q,0,1);
          }
          const edge=profile.map(p=>point(.68*s,p));
          if(s>0)edge.reverse();
          quad('solid',paint,edge[0],edge[1],edge[3],edge[4],1,1,0,0,.48,.92);
          quad('solid',paint,edge[1],edge[2],edge[3],edge[3]);
          band('solid',iron,stud-.012,stud+.012,[-.011,-.002],[.011,-.002]);
          band('solid',0xe6d3ab,stud-.008,stud+.008,[-.007,-.003],[.007,-.003],.36,2.14);
        }
      });
    }
    emergency(mid,base+4.13,Z(12.324));
    // Looking up the first flight, the return flight can be on either side.
    sign(w.side===w.dir?18:19,X(0),base+3.39,Z(12.526),1.17,-w.dir);
    sign(w.from===3?5:9+w.from,X(1.72),base+3.39,Z(12.526),.91,-w.dir);
    for(const u of [-.73,2.46]){
      tube([X(u),base+1.92,Z(12.46)],[X(u),base+6.66,Z(12.46)],.045,rust);
    }
    if(!upper){
      sign(w.from===3?21:20,X(0),2.94,Z(8.621),1.52,-w.dir);
      sign(8+w.from,X(1.72),1.62,Z(8.621),.86,-w.dir);
      emergency(X(0),2.478,Z(8.526),true);
      flat('wall',0xf8ce74,X(0),Z(7.14),.17,1.17,.015);
      for(const s of [-1,1])flat('wall',0xf8ce74,X(.192*s),Z(7.58),.62,.14,.016,s*w.side*w.dir*.82);
    }
  }
  // A continuous bed of crushed mortar holds up the larger pieces. Sample its
  // actual triangles for the scatter, including where the bank tails off.
  function rubbleBed(x,z,r,h,profile) {
    const n=profile.length,grid=[];
    for(let i=0;i<n;i++){
      const a=i*tau/n,width=r*profile[i],dx=Math.cos(a)*width,dz=Math.sin(a)*width*.84;
      const lobe=profile[(i+4)%n],rise=profile[(i+9)%n];
      const peak=x+(x<0?-.13:.07)*r;
      grid.push([[peak,h*.88,z-r*.08],
        [peak+dx*.31,h*.71*rise,z+dz*.28-r*.061],
        [x+dx*.52*lobe,h*.43*profile[i],z+dz*.55],
        [x+dx*.74,h*.19*lobe,z+dz*.76],
        [x+dx,-.012,z+dz]]);
    }
    for(let i=0;i<n;i++){
      const p=grid[i],q=grid[(i+1)%n];
      for(let j=0;j<4;j++){
        const c=pick([0xbdb19f,0xada08c,0xa49b8f,0xb8afa3]);
        // The gaps are in deep shade beneath overhanging fragments.
        const shade=j===3 ? .58 : .34;
        quad('wall',c,q[j+1],p[j+1],p[j],j?q[j]:p[j],.135,.11,i*.123,j*.164,shade,.29);
      }
    }
    return (a,t)=>{
      const k=a*n/tau,i=Math.floor(k),u=k-i,j=Math.min(3,Math.floor(t*4)),v=t*4-j;
      const p=grid[i],q=grid[(i+1)%n],d=Math.min(u,v);
      return p[j].map((value,l)=>value*(1-Math.max(u,v))+p[j+1][l]*(v-d)+q[j][l]*(u-d)+q[j+1][l]*d);
    };
  }
  // Chips have at most five corners per ring. Refill these scratch rings for
  // each stone so large debris banks don't allocate a new array per corner.
  const chipRing=()=>Array.from({length:5},()=>[0,0,0]);
  const chipBottom=chipRing(),chipTop=chipRing();
  // A sheared fracture with a sloping cast face. Sink the lower ring into
  // the ground and bake a dark contact rim into its facets.
  function rubbleChip(x,y,z,w,d,h,angle,c,block,frame) {
    if(!frame && level===0 && w>.46 && y>.015 && z>12 && Math.abs(x)<5.4)return castChunk(x,y,z,w,d,h,angle,c);
    const n=w<.094?3:w<.30?4:5;
    const ca=Math.cos(angle),sa=Math.sin(angle),bottom=chipBottom,top=chipTop;
    const lean=rand(-.19,.19),cut=rand(-.48,.48),shift=rand(-.14,.14);
    const point=(p,u,v,k)=>{
      const X=x+w*u*ca+d*k*sa,Y=y+h*v,Z=z+d*k*ca-w*u*sa;
      if(frame)frame(X,Y,Z,p);
      else {p[0]=X;p[1]=Y;p[2]=Z}
    };
    for(let i=0;i<n;i++){
      const a=(i+rand(-.19,.19))*tau/n,scale=rand(.45,.65);
      const u=Math.sin(a)*scale,k=Math.cos(a)*scale;
      const bevel=block?rand(.64,1.01):rand(.31,.89);
      point(bottom[i],u,y>.015?-.42:-.11,k);
      const height=.84+cut*u+rand(-.14,.13);
      point(top[i],u*bevel+lean,height,k*bevel+shift);
    }
    const U=rand(0,1),V=rand(0,1);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      quad('wall',c,bottom[i],bottom[j],top[j],top[i],w*.42,h*.73,U+i*w*.42,V,.23,rand(.65,1));
    }
    const face=block && rng()<.34?0xdcd2bd:c;
    if(n===4)quad('wall',face,top[0],top[1],top[2],top[3],w*.58,d*.69,U,V,1.06,.82);
    else for(let i=1;i<n-1;i++)
      quad('wall',face,top[0],top[i],top[i+1],top[i+1],w*.37,d*.51,U,V,.99,.87);
    if(y>.015 && !frame)for(let i=1;i<n-1;i++)
      quad('wall',c,bottom[0],bottom[i+1],bottom[i],bottom[i],w*.41,d*.43,U,V,.23);
  }
  /*@@include(breach.js)*/
  // The cavities in a few broken breeze blocks give the loose rubble scale.
  function hollowBlock(x,y,z,a,yaw,pitch) {
    const pt=rubbleFrame(x,y,z,a,yaw,pitch);
    for(const side of [-1,1]){
      const u=side*.115;
      const ring=(w,h,d)=>[pt(u-w,-h,d),pt(u+w,-h,d),
        pt(u+w,h-(side>0 && w>.1 ? .023 : 0),d),pt(u-w,h,d)];
      const rim=ring(.115,.114,.11),back=ring(.115,.114,-.11);
      const mouth=ring(.076,.075,.11),inside=ring(.069,.068,-.096);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad('wall',0xd5cdc0,rim[i],rim[j],mouth[j],mouth[i],.17,.04,i,.64,1,.76);
        quad('wall',0x978f83,mouth[i],mouth[j],inside[j],inside[i],.11,.12,i,.54,.56,.09);
        if(i!==(side>0?3:1))quad('wall',0xbeb4a4,rim[j],rim[i],back[i],back[j],.16,.18,i,.71,.85,.52);
      }
      quad('wall',shadow,...inside,.1,.1,0,0,.31);
      quad('wall',rock,...back.reverse(),.16,.16,.31,.72,.5);
    }
    if(y<.2)flat('ao',0x241a11,x,z,.97,.66,.01,yaw);
  }
  // Four facets per fleck of gravel, with contact painted into the base.
  function grit(x,y,z,size) {
    const a=rng()*tau,dx=Math.sin(a)*size,dz=Math.cos(a)*size;
    const c=pick(cement),base=y-size*.21;
    const p=[x-dx,base,z-dz],q=[x-dz*.7,base,z+dx*.7];
    const r=[x+dx*.8,base,z+dz*.8],s=[x+dz*.49,base,z-dx*.49];
    const tip=[x+dx*.47,y+size*rand(.38,.94),z+dz*.22];
    quad('wall',c,p,q,tip,tip,.036,.027,x,z,.26,1.12);
    quad('wall',c,q,r,tip,tip,.036,.027,x,z,.26,1.12);
    quad('wall',c,r,s,tip,tip,.036,.027,x,z,.26,1.12);
    quad('wall',c,s,p,tip,tip,.036,.027,x,z,.26,1.12);
  }
  function debris(x,z,r,count,size=.17,mound=0,profile=null) {
    const saved=seed,streetScatter=level===0 && z>12;
    let bed;
    if(mound>.05){
      if(!profile)flat('ao',0x2e2118,x,z,r*1.92,r*1.77);
      bed=rubbleBed(x,z,r*(profile ? .85 : .68),mound,profile||Array.from({length:9},()=>rand(.77,1.09)));
    }
    seed=saved;
    for(let j=0;j<count;j++){
      const a=rng()*tau,t=rng(),s=size*rand(.21,1.26)*(1.22-t*.63);
      const h=rand(.41,.93)*s,shape=rng(),dx=rand(.49,1.27)*s,dz=rand(.49,1.27)*s;
      const col=rng()<.09?(profile?0xb69b85:streetScatter?0x996f54:rust):pick(cement);
      const block=s>.09 && rng()<.4;
      const angle=block?rng()*pi:a*5,tilt=block?rand(-.82,.82):shape;
      // Give the fine detail its own sequence, independent of later placements.
      const detailSeed=seed;
      seed^=0x1caf19d3;
      const p=bed&&bed(a,t**.66);
      const X=p?p[0]:x+Math.cos(a)*t*r,Y=p?p[1]:0,Z=p?p[2]:z+Math.sin(a)*t*r;
      const width=Math.min(.89,dx*(block?1.27:1.04)),depth=Math.min(.77,dz*(.64+.4*shape));
      const height=Math.min(.56*Math.max(width,depth),h*(block ? .49+Math.abs(tilt)*.44 : .32+.52*shape));
      rubbleChip(X,Y,Z,width,depth,height,angle,col,block);
      if(Y<.045 && s>.066)flat('ao',0x211b15,X,Z,width*2.54,depth*2.54,.009,angle);
      if(streetScatter && Math.abs(x)<5){
        if(bed){
          const t2=rand(.49,1);
          grit(...bed(a,t2),rand(.034,.14));
          if(profile && j%2===0)grit(...bed((a+.04)%tau,t2*.96),rand(.023,.082));
        }else if(s>.091){
          grit(X+rand(-.24,.24),0,Z+rand(-.18,.18),rand(.018,.055));
        }
      }
      seed=detailSeed;
    }
  }
  function debrisBank(x,z,r,h) {
    solid(x,z,r*1.14,r,h*.89);
    flat('ao',0x1b120c,x,z,r*2.94,r*2.65);
    const profile=Array.from({length:15},()=>rand(.76,1.13));
    debris(x,z,r*1.38,160,.62,h,profile);
  }
  // Each roll has slipped out of one guide. Fold the slats along a shared
  // crease and turn out the lower lip so its underside catches the light.
  function shutter(a,b,y,z,leftDrop,rightDrop,count,c) {
    function row(t,lip=0) {
      const bend=Math.sin(t*pi),d=z+.09*bend+.065*t+lip;
      return [[a+.06*t,y-leftDrop*t,d],
        [a+(b-a)*(.39+.07*t),y-(leftDrop*.61+rightDrop*.39)*t-.096*bend,d+.15*bend],
        [b-.16*t*t,y-rightDrop*t,d-.12*t]];
    }
    for(let j=0;j<count;j++) {
      const p=row(j/count),q=row((j+.82)/count,.016),r=row((j+1)/count);
      for(let i=0;i<2;i++){
        quad('wall',c,q[i],q[i+1],p[i+1],p[i],.44,.035,i,j*.035,1.05,.43);
        quad('solid',j===count-1?rock:iron,r[i],r[i+1],q[i+1],q[i]);
      }
    }
  }
  function curtain(x,y,z,w,h,c) {
    box(x+w/2,y,z,w+.38,.038,.052,iron,'solid');
    function fold(i) {
      const u=x+w*i/14,d=z+(i%2?.065:-.043);
      return [[u+.12*Math.sin(i*.19),y-h-.055*Math.cos(i*4),d+.04],[u,y,d]];
    }
    let p=fold(0);
    for(let i=1;i<=14;i++){
      const q=fold(i),l=i%2?.42:.93;
      quad('wall',c,p[0],q[0],q[1],p[1],.04,.55,i*.04,0,l*.54,l);
      p=q;
    }
  }
  function displayBay(x,s) {
    // The sill projects much farther than the wall, under the window.
    solid(x,13,9.97,.51,H);
    solid(x,13.405,8.38,1.22,1.08);
    box(x,H/2,12.77,9.97,H,.05);
    panel('edge',0x170d07,x,.31,12.739,9.97,.62,-1);
    flat('ao',0x181208,x,13,17.8,3.2);
    for(const side of [-1,1]){
      box(x+side*4.3675,H/2,13.025,1.235,H,.46);
      box(x+side*3.84,1.96,13.37,.18,1.91,.23,rock);
    }
    box(x,3.21,13.14,7.5,.74,.69,rock);
    box(x,.49,13.395,8.13,.98,1.2,rock);
    box(x,1.01,13.405,8.38,.14,1.22,plaster);
    const l=x-3.75,r=x+3.75;
    quad('wall',0x978979,[l,1.08,12.8],[r,1.08,12.8],[r,2.85,12.8],[l,2.85,12.8],2.3,.52,x,0,.67,.11);
    panel('wall',0x475749,x,1.26,12.82,7.5,.36);
    box(x,1.45,12.84,7.5,.036,.055,iron,'solid');
    if(s<0){
      // Dusty dispensary shelves, gaps where the stock has fallen.
      for(const u of [-8.13,-6.82,-5.64])box(u,1.81,12.94,.049,1.5,.25,0x736555);
      for(let i=0;i<3;i++){
        const y=1.29+.43*i;
        box(-6.87,y,12.99,2.54,.052,.34,0x96836d);
        for(let j=0;j<9;j++){
          if(rng()<.39)continue;
          const u=-7.93+.254*j,h=rand(.1,.28),w=rand(.12,.24);
          box(u,y+.026+h/2,13,w,h,.17,pick([0xbab192,0x867969,0x577979,0xb9b6a7]),'wall',0,0,.65);
          panel('solid',j%2?0x734739:0x425659,u,y+h*.72,13.087,w,.032);
        }
      }
    }else{
      panel('notice',0x968775,6.21,2.02,12.84,.85,.61);
      curtain(6.82,2.68,13.06,1.29,1.59,0x73938c);
      box(6.13,1.29,13.07,1.41,.42,.37,0x665c52);
      box(6.13,1.51,13.07,1.47,.05,.41,0xb1a38f);
      box(5.81,1.69,13.1,.39,.31,.2,0x918979,'wall',-.21);
    }
  }
  function storefront(x,s) {
    const saved=seed;
    displayBay(x,s);
    // Fan each surviving corner out to a jagged cut. Narrow bevels glint
    // along the fracture without a transparent pane or another draw pass.
    for(let i=0;i<6;i++)for(let row=0;row<2;row++){
      const a=x-3.75+i*1.25,b=a+1.25,y=row?1.76:1.08,h=row?1.08:.68;
      const near=s>0?i:5-i;
      const c=pick([0x587277,0x698281,0x4d6369,0x738883]);
      const corners=[[a,y,13.416],[b,y,13.416],[b,y+h,13.416],[a,y+h,13.416]];
      if(near>=2 && (near<5 || row===0)){
        quad('wall',c,...corners,.41,h*.33,a*.33,y*.33,.45,1.16);
        continue;
      }
      for(let j=0;j<4;j++){
        const A=corners[j],B=corners[(j+1)%4],D=corners[(j+3)%4];
        if(near<2 && (A[0]===x-s*2.5 || (near===0 && (row?j<2:j>=2))))continue;
        const w=near===0?(row&&s>0?.96:.65):rand(.19,.56);
        const d=near===0?(row&&s<0?.88:.68):rand(.19,.48);
        const pt=(u,v)=>[A[0]+(B[0]-A[0])*u*w+(D[0]-A[0])*v*d,
          A[1]+(B[1]-A[1])*u*w+(D[1]-A[1])*v*d,13.416+.043*u*v];
        const bevel=v=>[v[0]+(A[0]-v[0])*.06,v[1]+(A[1]-v[1])*.06,v[2]+.011];
        let p=pt(1,0);
        for(const q of [pt(.56,.18),pt(.33,rand(.32,.74)),pt(.17,.62),pt(0,1)]) {
          quad('wall',c,A,p,q,q,.13,.12,a,j,.78,1.6);
          quad('solid',0xc0dacf,p,q,bevel(q),bevel(p));
          p=q;
        }
      }
    }
    for(let i=-3;i<=3;i++){
      const u=x+i*1.25;
      if(i===-2*s){
        box(u,1.27,13.43,.061,.42,.1,iron);
        if(s<0)box(u-.21,2.28,13.41,.064,1.21,.1,rock,'wall',0,-.36);
        else box(u-.28,2.6,13.43,.058,.78,.1,rock,'wall',0,-.82);
      }else box(u,1.96,13.43,.072,1.85,.11,rock);
    }
    box(x,2.84,13.43,7.72,.082,.11,rock);
    box(x+s*1.25,1.76,13.43,5.06,.072,.11,rock);
    box(x-s*2.01,1.76+s*.12,13.42,1.01,.068,.1,rock,'wall',0,-.24);
    if(s>0)shutter(5.2,7.8,2.94,13.53,.67,.27,6,0xb1a696);
    else shutter(-12.81,-10.21,2.93,13.53,.61,1.08,9,0x8d9284);
    seed=saved;
  }
  function entry() {
    for(const s of [-1,1]){
      // Intact plaster around the blast with two breached lintels.
      const x=s*9;
      storefront(x,s);
      for(let j=0;j<2;j++)panel('stain',white,x+s*(j*1.51+rand(-.29,.29)),rand(1.61,2.15),13.42,1.52,1.34);
      if(s<0){
        box(x,3.15,13.63,8.32,.31,1.47,tint);
        solid(x,13.63,8.32,1.47,.31,2.995);
      }else {
        box(9.94,3.15,13.63,6.44,.31,1.47,tint);
        box(5.8,3.02,13.63,1.92,.21,1.47,green,'wall',0,.15);
        solid(9.94,13.63,6.44,1.47,.31,2.995);
        solid(5.8,13.63,1.92,1.47,.21,2.915);
        tube([4.94,3.51,13.2],[5,2.83,14.34],.034,steel[2],'solid',4);
      }
      for(let j=0;j<13;j++)rng();
      lost(24);
      clinicBreach(s);
      const a=s===1?2.02:-4.01,b=s===1?4.01:-2.02;
      basis(0,13,0,()=>solid((a+b)*.5,0,b-a,.51,.92));
      box(4.1*s,.55,13.55,.62,1.1,.69,tint);
      facadeSign(s);
      if(s<0)sign(8,-4.11,1.96,13.749,.385);
      else {
        // A conduit pulled away from the cracked return above the ambulance bay.
        panel('stain',white,4.65,2.28,13.26,1.16,1.46);
        box(4.12,2.16,13.77,.37,.49,.19,0x7a8272);
        box(4.12,2.18,13.87,.29,.37,.03,iron,'solid');
        tube([4.12,2.4,13.78],[4.12,3.52,13.78],.044,iron);
        cable([4.13,1.96,13.76],[4.71,2.93,14.11],.99,.021);
      }
      debrisBank(3.81*s,14.32,1.91,s<0?1.46:1.02);
      debris(2.97*s,12.2,1.72,82,.36,.3);
      // One slab is caught against the wall. The other slid over the curb,
      // exposing the crushed masonry behind it.
      if(s<0){
        wreckedSlab(-4.19,1.18,14.34,3.12,-.26,-.03,.23,1.82,.27);
        hollowBlock(-3.78,.157,15.75,-.24,.34,-.51);
        hollowBlock(-3.2,.102,15.84,.15,-.79,-.34);
      }else{
        wreckedSlab(3.86,.41,15.41,2.91,.05,-.09,.35,1.41,.22);
        hollowBlock(2.58,.12,15.72,-.37,-.54,-.35);
      }
      breachDebris(s);
    }
    const debrisSeed=seed;
    debris(-3.44,15.93,1.49,53,.17);
    debris(-2.61,15.49,.84,33,.19,.16);
    debris(2.63,15.93,1.01,39,.176);
    debris(4.26,15.99,.82,22,.21,.15);
    seed=debrisSeed;
    // The torn valance and the cloth caught in these cables are
    // carried by the same wind as the litter under the awning.
    cable([10.87,3.42,14.08],[12.89,3.29,13.56],1.6,.024);
    cable([11.1,3.42,14.08],[12.73,3.29,13.56],1.17,.014);
    for(let j=0;j<21;j++)rng();
    lost(20);
    cable([-5.13,3.28,14.27],[-2.68,3.23,13.46],.73,.023);
    cable([-2.68,3.23,13.46],[4.12,3.48,13.78],.57,.018);
    cable([2.87,3.22,13.13],[4.1,3.42,13.73],1.35,.027);
    debris(0,13.76,2.36,92,.2);
  }
  /*@@include(vehicles.js)*/
  function barrier(x,z,w,damaged=false) {
    solid(x,z,w,.6,.32);
    solid(x,z,w,.35,.64,.32);
    flat('ao',0x181208,x,z,w*1.65+1.35,2.34);
    // A single cast section with sloping shoulders, a chamfered crown and
    // faded paint on its two faces. Keep the original collision envelope.
    const section=[[0,.3,.45],[.24,.3,.81],[.42,.175,.91],[.91,.175,1],[.96,.13,1.02]];
    const saved=seed;
    for(const s of [-1,1]){
      const a=x-w*.5*s,b=x+w*.5*s;
      for(let j=1;j<section.length;j++){
        const [y,d,lo]=section[j-1],[Y,D,hi]=section[j];
        quad('wall',rock,[a,y,z+s*d],[b,y,z+s*d],[b,Y,z+s*D],[a,Y,z+s*D],
          w*.37,(Y-y)*.43,x+z,y*.43,lo,hi);
        quad('wall',rock,[b,y,z+s*d],[b,y,z-s*d],[b,Y,z-s*D],[b,Y,z+s*D],
          d*.76,(Y-y)*.43,x-z,y*.43,lo,hi);
      }
      for(let j=0;j<Math.floor(w/.58);j++){
        const u=a+s*(.068+j*.58),v=u+s*.275,f=z+s*.179;
        const l=rand(.425,.48),h=rand(.86,.906);
        quad('wall',j%2?iron:0xe0b24e,[u,l,f],[v,.43,f],[v+s*.18,h,f],[u+s*.18,.9,f],
          .21,.41,u,z,.59,1);
      }
    }
    flat('wall',rock,x,z,w,.26,.96,0,w*.37,.097);
    if(damaged){
      for(const u of [x-w*.5+.36,x+w*.5-.36]){
        tube([u,.951,z-.067],[u,1.026,z-.05],.014,rust,'solid',4);
        tube([u,1.026,z-.05],[u,1.026,z+.05],.014,iron,'solid',4);
        tube([u,1.026,z+.05],[u,.951,z+.067],.014,rust,'solid',4);
      }
      panel('stain',white,x-1.03,.67,z+.185,1.06,.51);
    }
    seed=saved;
    debris(x,z,1.9,40,.17);
  }
  function asphalt(){
    /*@@include(streetSurface.js)*/
  }
  // Later scenery draws from the same sequence as the scatter this replaced.
  function skipScatter(count,size){
    for(let j=0;j<count;j++){
      rng();const t=rng(),s=size*rand(.21,1.26)*(1.22-t*.63);
      rng();rng();rng();rng();
      if(rng()>=.09)rng();
      if(s>.09&&rng()<.4){rng();rng();}
    }
  }
  function street() {
    asphalt();
    for(const s of [-1,1]) {
      for(let j=-7;j<=7;j++)box(j*1.84,0,s===1?25.73:15.06,1.77,.13,.26,j%2?iron:faded);
      basis(-s*14.2,17,s*pi/2,()=>{barrier(0,0,5.2);barrier(5.68,0,5.2);barrier(-3.62,0,2.23);});
    }
    vehicle(-5.83,18.45,0x6d6252);vehicle(10.78,16.97,0xc8b18f);
    barrier(3.9,18.3,3.19,true);barrier(-9.75,22.17,3.7);
    barrier(8.14,24.74,4.42);
    for(let j=-2;j<=2;j++)barrier(j*5.01,26.2,4.82);
    debrisBank(-10.44,14.34,2.24,1.72);debrisBank(10.86,22.3,2.43,1.58);
    skipScatter(230,.21);skipScatter(174,.15);
    cable([-14,3.34,14.77],[-8,.02,17.41],.91,.04);
  }
  function desk(x,z,w=2.8,monitor=true) {
    mass(x,z,w,.88,.89,0,0x96856d);walls.at(-1).h=.99;
    box(x,.929,z,w+.19,.12,1.06,0x51483a);
    const L=x-w/2-.095,R=x+w/2+.095,F=z+.53,B=z-.53;
    paperFace(stationery.wood,[L,.991,F],[R,.991,F],[R,.991,B],[L,.991,B],0x695440);
    veneer(x,z,w,.88,.87,0x927c62);
    for(const s of [-1,1]) {
      box(x,.14,z+s*.46,w,.17,.036,iron,'solid');
      for(let j=-1;j<=1;j++)box(x+j*w*.319,.56,z+s*.454,.022,.53,.033,iron,'solid');
    }
    if (monitor) {
      solid(x-.31,z,.83,.101,.49,1.095);
      box(x-.31,1.1,z,.105,.24,.09,iron,'solid');
      box(x-.31,1.34,z,.83,.49,.094,shadow,'solid');
      box(x-.31,1.34,z+.0475,.74,.41,.006,glass,'solid');
      box(x-.31,1,z+.29,.62,.043,.196,shadow,'solid');
      const a=x-.31,b=z-.049;
      paperFace(stationery.vents,[a+.405,1.104,b],[a-.405,1.104,b],[a-.405,1.577,b],[a+.405,1.577,b]);
      for(let j=0;j<4;j++)panel('solid',j?0x57544e:0x7b9475,x+.045-j*.025,1.113,z+.049,.017,.006);
      paperFace(stationery.keys,[x-.62,1.022,z+.388],[x,1.022,z+.388],[x,1.022,z+.192],[x-.62,1.022,z+.192]);
      // Fan the loose sheets in front of the folders. Keep four samples
      // per item so all later walls, debris and furnishings stay put.
      flat('ao',0x1d140d,x+.52,z-.128,.48,.57,.993);
      for(let j=0;j<8;j++){
        const dx=rand(-.026,.026),dz=rand(-.023,.023),k=rng()*3|0,tilt=rand(-.15,.15);
        if(j<4)folio(x+.52+dx,.992+j*.009,z-.128+dz,tilt,.009,[0xbd9762,0x72877f,0xcfb382][k],j%3);
        else if(j<6)laidPage(x+.52+dx,1.029+(j-4)*.001,z-.128+dz,tilt,plaster,level===3?3:k);
        else laidPage(x+.58+dx,.994+(j-6)*.001,z+.242+dz,tilt*1.8,faded,level===3?3:k,.203,.268,j===7?.009:0);
      }
      cable([x-.29,1.22,z-.06],[x-.94,1,z-.42],.16);
    }
  }
  function gurney(x,z) {
    solid(x,z,2.24,1.01,.88);
    flat('ao',0x130d08,x,z,4.85,2.41);
    for(const s of [-1,1]){
      for(const t of [-1,1]) {
        const X=x+s*.98,Z=z+.44*t;
        tube([X,.255,Z],[X,1,Z],.033,0x829089);
        tube([X,.68,Z],[X,.73,Z],.052,green);
      }
      tube([x+s*.98,1,z-.44],[x+s*.98,1,z+.44],.035,iron);
      tube([x-.97,.91,z+s*.485],[x+.97,.91,z+s*.485],.026,iron);
      tube([x-.97,.31,z+s*.485],[x+.97,.64,z+s*.485],.038,iron);
      tube([x-.97,.64,z+s*.485],[x+.97,.31,z+s*.485],.038,iron);
    }
    box(x,.64,z,2.2,.11,1.08,iron,'solid');
    box(x,.79,z,2.09,.19,.98,0xadb9ad);
    box(x-.78,.92,z,.53,.132,.72,plaster,'wall',.11);
    box(x+.3,.93,z,.81,.099,1.03,green);
    box(x+.3,.72,z+.54,.81,.51,.043,green,'wall',0,.046);
  }
  function locker(x,z,n=3) {
    mass(x,z,n*.55,.63,2.11,0,0x6c7164);
    for(let i=0;i<n;i++) {
      const X=x+(i-(n-1)/2)*.55;
      box(X,1.06,z+.32,.518,1.98,.043,pick([0x7d8378,0x949383,0x678075]));
      for (let j=0;j<4;j++)box(X,1.66+j*.058,z+.349,.32,.022,.02,shadow,'solid');
      box(X+.16,1.1,z+.38,.052,.2,.054,iron,'solid');
    }
  }
  function supply(x,z,w=1.22,h=1.14,d=1.08) {
    mass(x,z,w,d,h,0,0x8b805a);
    const a=x-w/2,b=x+w/2,F=z+d/2,B=z-d/2,Y=h+.0007;
    paperFace(stationery.wood,[a,Y,F],[b,Y,F],[b,Y,B],[a,Y,B],0xa69772);
    veneer(x,z,w,d,h,0xb9ab83);
    for(const s of [-1,1]) {
      box(x+w*s*.354,h*.5,z,.094,h+.021,d+.025,iron,'solid');
      box(x,h*.5,z+s*d*.5,w*.78,.066,.028,iron,'solid');
      box(x,h*.65,z+s*(d*.5+.03),.39,.18,.019,iron,'solid');
      // Two ward crates already have their own hand-addressed manifests.
      if(level===1 && x*s<0)continue;
      const l=x-s*.18,r=x+s*.18,y=h*.65-.078,t=z+s*(d*.5+.041);
      paperFace(stationery.label,[l,y,t],[r,y,t],[r,y+.156,t],[l,y+.156,t]);
    }
    box(x,h-.08,z,w+.047,.081,d+.061,iron,'solid');
  }
  function couch(x,z) {
    mass(x,z,2.82,.96,.57,0,0x4f3d30);walls.at(-1).h=.68;
    mass(x,z-.46,2.82,.18,.62,.46,0x664b33);
    for(const s of [-1,1]) box(x+s*1.31,.54,z,.24,.56,1.05,0x594530);
    for (let i=-1;i<=1;i++) {
      box(x+.78*i,.604,z+.069,.759,.16,.86,0x83654b);
      box(x+.78*i,.846,z-.24,.77,.45,.26,0x755438,'wall',rng()*.06);
    }
  }
  function rugs(x,z,w,d) {
    flat('rug',0xe9d7bf,x,z,w,d,.012);
  }
  function notice(x,z,a) {
    basis(x,z,a,()=>{
      box(0,1.87,0,1.97,1.21,.072,iron);
      panel('notice',white,0,1.87,.04,1.89,1.135);
      // Wall-mounted extinguisher, pressure cylinder, hose and inspection label.
      const u=1.26;
      box(u,1.21,0,.204,.41,.072,iron);
      tube([u,.68,.13],[u,1.37,.13],.113,0xb73f2a,'wall',9);
      tube([u,1.35,.13],[u,1.45,.13],.116,0x8b372c,'solid',9,.048);
      tube([u,1.45,.13],[u,1.54,.13],.038,iron,'solid',7);
      box(u-.06,1.55,.13,.194,.04,.052,shadow,'solid');
      box(u,1.11,.24,.123,.21,.01,faded);
      cable([u+.014,1.49,.13],[u+.141,.93,.135],-.27,.017);
    });
  }
  function paper(x,z,count) {
    for(let j=0;j<count;j++) {
      const X=x+rand(-1.85,1.85),Z=z+rand(-1.85,1.85);
      const c=pick([rock,plaster,faded,0x9e9877]),w=rand(.15,.218),d=rand(.208,.308),a=rng()*tau;
      laidPage(X,.017+j*.00025,Z,a,c,level===3?3:j%4,w,d,j%4===0?.019:0);
    }
  }
  /*@@include(clinicDetails.js)*/
  function airHandler(x,z) {
    mass(x,z,2.9,1.57,1.52,0,0xb6ae95);walls.at(-1).h=1.598;
    box(x,1.53,z,3.03,.13,1.66,iron);
    rooftopUnit(x,z);
  }
  /*@@include(roofPlant.js)*/
  function roof() {
    for(const s of [-1,1]) {
      basis(0,s*13,0,()=>mass(0,0,28,.37,.91,0,rock));
      basis(s*14,0,pi*.5,()=>mass(0,0,26,.37,.91,0,rock));
      for(const t of [-1,1]){
        const x=s*13.7,z=t*12.73;
        tube([x,.8,z],[x,1.61,z],.057,iron);
        tube([x,1.61,z],[x,1.83,z],.096,0xc53820,'unlit');
      }
    }
    const X=-3,Z=-1;
    flat('wall',0x968975,X,Z,12.61,12.61,.012,0,2.68,2.68);
    for(let j=0;j<56;j++) {
      const a=tau*j/56,b=tau*(j+1)/56;
      function pt(t,r){return [X+Math.sin(t)*r,.021,Z+Math.cos(t)*r];}
      quad('wall',0xf6d385,pt(a,5.94),pt(b,5.94),pt(b,5.62),pt(a,5.62));
    }
    for(const s of [-1,1])flat('wall',faded,X+s*1.17,Z,.56,4.35,.022);
    flat('wall',faded,X,Z,2.03,.57,.022);
    padDetails(X,Z);
    roofHatch(floors[4].down);
    for(const z of [-9.7,-6.83,-3.96]) {
      solid(11.5,z,2.5,2.51,2.71);
      roofTank(11.5,z);
    }
    for(let j=0;j<2;j++) {
      const x=-12+j*2.15;
      tube([x,0,-10.83],[x+(j===0?.55:-.55),9.81,-10.83],.069,iron);
      for(let i=0;i<9;i++)tube([x,i,-10.83],[-10.9,i+1,-10.83],.043,iron);
    }
    for(let i=0;i<7;i++)box(-10.92,9.67+i*.49,-10.83,3.09-i*.31,.085,.084,iron,'solid');
    tube([-10.92,0,-10.83],[-10.92,13.16,-10.83],.071,iron);
    cable([-10.92,9.32,-10.83],[-13.44,1,-4.68],.57,.026);
    for (const point of [[6,1.6],[6,-5],[-1,8],[-10,-8.01],[-3,-10.22],[9.5,5.32],[4.49,9.46]])airHandler(...point);
    for (const point of [[-10.9,4],[-10.8,5.2],[-9.51,5.16],[2.92,-8],[3.5,7.82],[11.2,3.49]])supply(...point);
    for(let j=0;j<2;j++)tube([9+j*.29,.25,-11.92],[9+j*.29,.25,-2.66],.127,iron);
    debris(-11,-3,2.6,80,.25);debris(11,5,2,72,.22);
    debris(1,0,8,160,.096);debris(4,9,2,55,.19);
  }
  // One assignment per defender. Each set gives three positions that
  // cover the same room, with space for the doors to swing open.
  const floors = [
    {spawn:[0,22,0],exit:[9,-8.21],
      posts:[
        [[-8,7],[-7.1,9.9],[-10.3,5.8]],
        [[9,3],[7.43,5.67],[10.7,6.32]],
        [[-2.8,.4],[3.58,2.71],[.85,3.39]],
        [[.6,-7.2],[-3.52,-8.26],[2.83,-10.44]],
        [[11,-5.8],[6.96,-6.08],[12.45,-9.68]]
      ]},
    {spawn:[9,-9,pi],exit:[-9,8.21],
      posts:[
        [[11,2],[6.6,.01],[12.22,4.06]],
        [[6.3,10],[11.23,10.1],[7.8,8.29]],
        [[-.5,3.8],[-2.92,4.82],[2.21,.12]],
        [[-6,-7.65],[-9.83,-11.65],[-11.88,-6.53]],
        [[-11,-2.54],[-5.29,-.96],[-9.13,3.12]],
        [[-5.53,7.61],[-12.43,6.23],[-5.55,10.4]]
      ]},
    {spawn:[-9,9,0],exit:[-9,-8.21],
      posts:[
        [[-5.5,3.27],[-8.75,1.99],[-11.87,3.42]],
        [[2.72,10.17],[.53,7.78],[4.14,6.36]],
        [[11.19,10.55],[9.99,7.41],[6.7,10.92]],
        [[7,-2.36],[10.49,-1.19],[1.54,.16]],
        [[11,-8.52],[6.52,-7.61],[11.13,-11.61]],
        [[-5.5,-10.56],[-.82,-9.12],[-1.75,-5.95]],
        [[-11.33,-4.01],[-6.38,-3.15],[-9.11,-1.69]]
      ]},
    {spawn:[-9,-9,pi],exit:[9,8.21],
      posts:[
        [[-11.18,1.26],[-9.55,-.92],[-8.55,3.06]],
        [[-4.17,-.57],[-4.54,2.75],[-1.64,-.4]],
        [[2.36,-9.58],[1.04,-8.05],[1.81,-11.6]],
        [[7.1,-10.16],[11.87,-10.56],[7.21,-5.17]],
        [[1,3.56],[-1.26,4.24],[2.36,-.26]],
        [[11.65,7.21],[11.79,10.8],[5.28,7.81]],
        [[-7.39,7.78],[-11.16,6.29],[-9.68,8.11]],
        [[5.91,1.26],[8.52,3.62],[11.76,.36]]
      ],
      hostages:[[-11.2,9.11],[-9.42,10.21]]},
    {spawn:[9,9,.66],exit:[-3,-1],
      posts:[
        [[9.1,-5.5],[9.42,-9.15],[6.04,-7.81]],
        [[-10.37,-6.13],[-7.85,-7.98],[-12.31,2.67]],
        [[-5.77,9.52],[-8.42,5.33],[-1.66,10.67]],
        [[1.57,-8.53],[.41,-11.59],[2.31,-6.18]]
      ]}
  ];
  for(let i=0;i<4;i++){
    const [x,z]=floors[i].exit;
    const well={from:i,x,dir:Math.sign(z),side:-Math.sign(x)};
    floors[i].up=floors[i+1].down=well;
    floors[i+1].spawn=[x+1.72*well.side,7.98*well.dir,well.dir>0?0:pi];
  }
  /*@@include(furnish.js)*/
  function reception() {
    endElevation(-1);
    upperFacade();endElevation(-1);
    entry();street();endElevation(0);
    stairsBlade(1.77,3.6);
    notice(-4.83,3.79,pi/2);notice(4.83,9.24,-pi/2);
    partition(-5,5.5,pi/2,15,[[-2,2.45,6],[4.92,2.26]]);
    partition(5,5.5,pi/2,15,[[.5,2.61,0]]);
    partition(0,-2,0,28,[[-9.3,2.27],[-2.65,2.2],[2.15,2.37],[8.38,2.49,4]]);
    partition(-3.9,-7.5,pi/2,11,[[.53,2.27]]);
    desk(.95,4.99,4.1);desk(-9.18,3.5);
    supply(3.82,9.83,1.5,1.4);supply(-3.41,3.35,1.48,.86);
    gurney(8.61,7.08);
    locker(9,-1.48,5);locker(-10.33,-12.38,4);
    pier(-2,8.52);pier(2.45,8.52);pier(.53,-4.76);
    debrisBank(-11.07,10.61,1.81,1.22);debrisBank(11.4,10.73,1.74,1.63);
    debrisBank(4.49,-8.22,1.62,1.08);
    supply(-1,-8.86);supply(-2.36,-8.86,1.2,1.55);
    sign(16,0,2.92,-1.816,1.82);sign(8,2.45,1.78,8.829,.5);
    paper(.61,6.13,26);paper(9.71,3.5,12);
  }
  /*@@include(rooms.js)*/
  /*@@include(graffiti.js)*/
  function ward() {
    notice(8.52,-3.389,pi);notice(-4.17,-3.11,-pi/2);
    partition(4,0,pi/2,26,[[-7.8,2.36],[.51,2.39,17],[8.05,2.53]]);
    partition(-4,0,pi/2,26,[[-8,2.42,4],[.31,2.42],[9.13,2.56]]);
    partition(9,-3.22,0,10,[[1.83,2.18]]);
    partition(9,5.61,0,10,[[-2.5,2.35]]);
    partition(-9,-4.85,0,10,[[.68,2.55]]);
    partition(-9,4.53,0,10,[[-1.29,2.73,4]]);
    partition(0,-5.87,0,8,[[1.76,2.38]]);
    gurney(6.77,-5.36);gurney(8.5,1.02);gurney(10,8.9);
    gurney(-7.35,-2.06);gurney(-9.55,-8.15);
    basis(1.14,-.63,pi/2,()=>gurney(0,0));
    desk(-1.57,5.77,3.18);locker(-.87,-12.31,6);
    locker(11.71,6.16,4);locker(-12.04,-4.25,4);
    debrisBank(11.54,-.8,1.48,1.11);debrisBank(-5.44,2.65,1.36,1.58);
    supply(1.56,9.52);supply(-1.94,-4.5,1.7,1.52);
    paper(-2,5.63,31);paper(11,-7.1,17);
    wardDetails();
  }
  function offices() {
    notice(-9.88,1.06,0);notice(7.6,4.1,0);
    partition(-4.01,0,pi/2,26,[[-6.51,2.37,2],[.66,2.23],[7.52,2.43]]);
    partition(-9,.89,0,10,[]);
    partition(5,3.93,0,18,[[-3.53,2.21,2],[5.65,2.33]]);
    partition(5,-4.61,0,18,[[-4.9,2.46],[3.49,2.16]]);
    partition(4.96,-8.77,pi/2,8.4,[[.51,2.52]]);
    partition(5,8.5,pi/2,9,[[-.4,2.54]]);
    pier(3.47,.31);pier(-.67,-.46);pier(10.21,.25);
    desk(-10.21,4.69);desk(-8.93,-3.47,3.5);desk(.03,6.15);
    desk(8.41,9.98);desk(8,.85);desk(1.26,-9.43);
    locker(-6.43,1.42,5);locker(5.63,-4.05,5);
    locker(-1.42,-12.43,5);locker(10.62,-12.43,6);
    supply(6.24,6.02,1.62,1.75);supply(6.16,7.37);
    debrisBank(11.17,-2.74,1.52,1.2);debrisBank(-1.64,10.47,1.62,1.47);
    paper(-9.51,4.6,28);paper(8.73,6.3,24);paper(-1.71,-8.1,39);
    archiveDetails();
  }
  function suites() {
    partition(-6.12,-6,pi/2,14,[[1.7,2.26,3]]);
    partition(-10,-4.23,0,7.9,[[-1.07,2.46]]);
    partition(0,5.37,0,28,[[-8.77,2.49,13],[.92,2.44],[9.98,2.18,5]]);
    partition(-4.32,9.22,pi/2,7.61,[]);
    partition(3.65,9.22,pi/2,7.61,[[-.58,2.17]]);
    partition(4.46,-5.68,pi/2,14.64,[[-4.28,2.17],[2.67,2.49]]);
    partition(-.86,-4.14,0,10.57,[[1.45,2.42]]);
    partition(9.31,-3.47,0,9.37,[[-1.64,2.25]]);
    pier(-6.12,1.44);pier(4.46,1.77);
    couch(-9.47,-2.7);couch(-2.59,-2.41);couch(10.43,-9.56);couch(-6.32,6.51);
    basis(12.78,1.66,-pi/2,()=>couch(0,0));
    rugs(-8.93,9.16,6.91,6.53);rugs(0,.64,7.12,8.65);
    rugs(8.95,-8.1,6,7.41);
    desk(-2.39,-7.34);desk(7,2.44);
    supply(2.21,1.9,1.52,1.18);supply(-6.74,3.49,1.24,1.52);
    supply(-1.8,7.18);supply(-.48,7.18,1.24,1.72);
    locker(2.03,-12.36,4);
    debrisBank(11.65,-5.52,1.44,1.37);debrisBank(-1.32,11.53,1.16,1.25);
    paper(7.97,3.11,21);paper(-7.95,8.51,12);
    suiteDetails();
  }
  // A single draw for dust motes. Drift, settling and distance fades are
  // evaluated per point on the GPU, with no frame-by-frame geometry updates.
  const motes={value:1};
  function dust() {
    const g=new T.BufferGeometry(),p=[];
    for(let i=0;i<2650;i++)p.push(rand(-14,14),rand(.01,3.64),rand(-13,25));
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    const clock={value:0};
    const m=new T.ShaderMaterial({
      uniforms:{tick:clock,motes},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float tick,motes;
        varying float alpha;
        void main(){
          vec3 p=position;
          float k=fract(p.x*31.53+p.z*5.57);
          p.x+=sin(tick*.49+p.z)*.44;
          p.z+=cos(tick*.32+p.y)*.67;
          p.y=mod(p.y-tick*(.023+.063*k),3.65);
          vec4 v=modelViewMatrix*vec4(p,1.);
          float depth=max(.01,-v.z);
          alpha=(.06+.24*k)*(1.-smoothstep(2.,10.,depth))*smoothstep(.12,.76,depth)*motes;
          gl_PointSize=clamp((2.5+4.*k)/depth,1.,5.);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying float alpha;
        void main(){
          vec2 q=gl_PointCoord*2.-1.;
          gl_FragColor=vec4(1.,.89,.73,alpha*max(0.,1.-dot(q,q)));
        }`
    });
    // A passing beam picks out a few grains in front of the lens. The
    // offline room baker builds this map without any player equipment.
    if(typeof lamp!=='undefined'){
      lamp.bind(m);
      m.vertexShader=lamp.shader+m.vertexShader.replace('gl_PointSize=',`
        if(lampAxis.w>.001){
          vec3 d=v.xyz-lampOrigin.xyz;
          float inv=inversesqrt(max(.001,dot(d,d)));
          alpha+=.2*beam(d,inv)*smoothstep(.42,1.,depth)*(1.-smoothstep(1.4,5.,depth));
        }
        gl_PointSize=`);
    }
    const points=new T.Points(g,m);
    points.onBeforeRender=()=>{clock.value=performance.now()*.001;};
    scene.add(points);
    return points;
  }
  const dustMotes=dust();
  const district=city();
  const storeys=floors.map((plan,i)=>{
    begin('Storey '+(i+1));screens[i]=plan.occlusion=mapScreens();
    if(!i)plan.compressors=[];
    walls=plan.walls=[];plan.rayOnly=[];level=i;tint=trim[i]??rock;
    plan.bounds=[-14,14,-13,i===0?25.5:13];plan.hostages??=[];
    // Leave a true opening in the slab for the stairs from below.
    const w=plan.down;
    for(let x=-14;x<14;x++)for(let z=-13;z<13;z++){
      if(w && Math.abs(x+.5-(w.x+.86*w.side))<2.04 && (z+.5)*w.dir>8.7)continue;
      const roofTile=i===4,du=roofTile?.15:1/3;
      quad(roofTile?'road':'tile',roofTile?0xeee8da:white,[x,0,z+1],[x+1,0,z+1],[x+1,0,z],[x,0,z],du,du,x*du,-(z+1)*du);
    }
    if(w){
      // Close the thin strip between whole-metre tiles and the top step.
      const m=w.x+.86*w.side,centre=Math.round(m);
      // The cutout starts at the edge of a whole tile. Preserve the
      // opening between the side pieces and both runs of stair treads.
      const deck=(x,z,width,depth,h=.15,top=0)=>plan.rayOnly.push({x,z,w:width,d:depth,y:top-h,h});
      deck(0,-2*w.dir,28,22);
      for(const side of [-1,1]){
        const edge=centre+side*2;
        deck((edge+14*side)/2,w.dir*11,14-side*edge,4);
        deck(m+side*1.894,w.dir*11.02,.48,4.1,.15,-.001);
      }
      deck(m,w.dir*8.835,3.89,.33,.145,-.0035);
      box(m,-.076,w.dir*8.835,3.89,.145,.33,rock);
      for(const side of [-1,1])box(m+side*1.894,-.076,w.dir*11.02,.48,.15,4.1,rock);
      stairwell(w,true);
    }
    if(i!==4) {
      shellSide(0,-13,0,28,-2+i);
      shellSide(-14,0,pi/2,26,2-i);
      shellSide(14,0,-pi/2,26,i-2);
      if(i!==0){shellSide(0,13,pi,28,1-i);deck(H);}
      ceilingDetails();
      stairwell(plan.up,false);
      debris(0,0,5.68,189,.23);debris(-1.37,1.52,2.1,74,.28);
      for(let j=0;j<9;j++)debris(rand(-12,12),rand(-12,12),2.43,41,.14);
    }
    [reception,ward,offices,suites,roof][i]();
    if(i<4)furnish(i);
    clinicFittings(i);
    practicals(i);
    return finish();
  });
  edgeOfBatch.clear();
  let active,screen;
  function show(index) {
    district.visible=dustMotes.visible=index>=0;
    if(index<0){
      for(const g of storeys)g.visible=false;
      active=null;
      return;
    }
    district.position.y=-3.82*index;
    district.updateMatrix();
    for(const m of district.children) {
      m.matrixWorld.copy(district.matrix);
      m.userData.bounds.copy(m.geometry.boundingBox).translate(district.position);
    }
    active=storeys[index];screen=screens[index];
    storeys.forEach((g,i)=>g.visible=index===i);
  }
  // Three has updated the camera at this point but has yet to gather the
  // render list. Use the actual extents, including every overhanging face.
  // The sun uses a different frustum, so its bake gets the complete floor.
  const view=new T.Frustum(),projection=new T.Matrix4();
  const previous=scene.onBeforeRender;
  const translated=new T.Box3();
  let shift;
  function visible(b){
    if(shift){
      b=translated.copy(b);
      b.min.y+=shift;b.max.y+=shift;
    }
    return view.intersectsBox(b)&&(!active.visible||screen.clear(b));
  }
  function cull(group,bake){
    shift=group.position.y;
    for(const m of group.children){
      m.visible=bake||view.intersectsBox(m.userData.bounds)&&(!m.frustumCulled||cuts.select(m,visible));
    }
  }
  const after=scene.onAfterRender;
  scene.onAfterRender=function(...args){
    cuts.restore();
    after.apply(this,args);
  };
  scene.onBeforeRender=function(renderer,world,camera,target) {
    previous.call(this,renderer,world,camera,target);
    if(!active)return;
    const shadows=renderer.shadowMap;
    const bake=shadows.needsUpdate||shadows.autoUpdate;
    // The moving shadow camera sees only actors and the helicopter.
    if(!bake&&!camera.layers.test(active.layers))return;
    if(!bake){
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(active.visible)screen.project(camera.position);
    }
    // Once the roof falls, its old walls no longer block the district.
    // Leave its index buffer whole for the moving copy of the roof.
    if(active.visible)cull(active,bake);
    cull(district,bake);
  };
  function lighting(night){
    materials.shafts.color.setHex(night?0x80b3ff:0xffffff);
    materials.shafts.opacity=night?.087:.47;
    materials.smoke.color.setHex(night?0x45596f:0xffffff);
    materials.ao.color.setScalar(night?.11:1);
    materials.edge.color.setScalar(night?.09:1);
    motes.value=night?.13:1;
  }
  show(0);
  return {floors,show,lighting,storeys,district,frontage,sleeveShader,draft};
}
/*@@include(mapCuts.js)*/
