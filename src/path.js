// Metre-scale bounds drive navigation and movement. Shot paths use the
// actual rendered cover when the level's surface index is available.
const clamp=THREE.MathUtils.clamp, damp=THREE.MathUtils.damp, mix=THREE.MathUtils.lerp;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const point=([x,z])=>({x,z});
function floorPlan(data) {
  let signalBox=null;
  const [x0,x1,z0,z1]=data.bounds;
  const bounds=w=>({navOnly:w.navOnly,swing:w.swing,l:w.x-w.w/2,r:w.x+w.w/2,
    f:w.z-w.d/2,b:w.z+w.d/2,y:w.y||0,h:(w.y||0)+w.h,gate:w.gate});
  const all=data.walls.map(bounds);
  const boxes=all.filter(b=>!b.navOnly),gates=boxes.filter(b=>b.gate);
  const solids=all.filter(b=>b.h>.23&&b.y<1.78);
  const step=.4,nx=1+Math.floor((x1-x0)/step),nz=1+Math.floor((z1-z0)/step),n=nx*nz;
  const free=new Uint8Array(n),links=new Uint8Array(n);
  const worldX=i=>x0+(i%nx)*step,worldZ=i=>z0+Math.floor(i/nx)*step;
  const cell=(x,z)=>clamp(Math.round((x-x0)/step),0,nx-1)+nx*clamp(Math.round((z-z0)/step),0,nz-1);

  // Index static walls in metre-scale tiles, padded for the query radius
  // and a little round-off. Larger queries still scan the full list.
  // Clamp both walls and queries so the edge tiles extend past the map.
  const tile=2,cols=1+Math.floor((x1-x0)/tile),rows=1+Math.floor((z1-z0)/tile);
  const column=x=>clamp(Math.floor((x-x0)/tile),0,cols-1);
  const row=z=>clamp(Math.floor((z-z0)/tile),0,rows-1);
  function index(list,range){
    const pad=range+.01,bins=Array.from({length:cols*rows},()=>[]);
    for(const b of list){
      const left=column(b.l-pad),right=column(b.r+pad),front=row(b.f-pad),back=row(b.b+pad);
      for(let j=front;j<=back;j++)for(let i=left;i<=right;i++)bins[j*cols+i].push(b);
    }
    return (x,z,r)=>{
      if(r>range)return list;
      return bins[row(z)*cols+column(x)]??list;
    };
  }
  const nearby=index(boxes,.5),obstacles=index(solids,.5);

  // Stair treads can stop a round or a sight line without blocking a step.
  const blockers=data.rayOnly?.length?boxes.concat(data.rayOnly.map(bounds)):boxes;
  const rays=index(blockers,4),sweeps=index(solids,4);

  function pass(x,z,r=.3) {
    if (x<x0+r||z<z0+r||x>x1-r||z>z1-r) return false;
    for(const b of obstacles(x,z,r)){
      if (x>b.l-r&&x<b.r+r&&z>b.f-r&&z<b.b+r) return false;
    }
    return true;
  }
  // The navigation grid stays planar. For the player, separate headroom
  // from support so low obstacles and open space above them are traversable.
  function fits(x,z,y,r,h){
    if(x<x0+r||z<z0+r||x>x1-r||z>z1-r)return false;
    for(const b of nearby(x,z,r))if(x>b.l-r&&x<b.r+r&&z>b.f-r&&z<b.b+r&&y<b.h-.002&&y+h>b.y+.002)return false;
    return true;
  }
  function peekLimit(x,y,z,dx,dz){
    const ix=1/(dx||1e-12),iz=1/(dz||1e-12);
    // Hold the same margin at the open edge of the street and roof as
    // on a wall. Leave room for breathing and stride after the lean.
    let limit=Math.min(1,((dx<0?x0+.149:x1-.149)-x)*ix,((dz<0?z0+.149:z1-.149)-z)*iz);
    for(const b of boxes){
      if(y>b.h||y+.53<b.y)continue;
      const x1=(b.l-x-.149)*ix,x2=(b.r-x+.149)*ix,z1=(b.f-z-.149)*iz,z2=(b.b-z+.149)*iz;
      const enter=Math.max(0,Math.min(x1,x2),Math.min(z1,z2));
      if(enter<Math.min(limit,Math.max(x1,x2),Math.max(z1,z2)))limit=enter;
    }
    return data.doors?data.doors.trace(x,y,z,dx,0,dz,limit,.149):limit;
  }
  function support(x,z,limit,r){
    let y=0;
    const box=signalBox;
    if(box&&box.h<=limit&&x>box.l-r&&x<box.r+r&&z>box.f-r&&z<box.b+r)y=box.h;
    for(const b of nearby(x,z,r))if(b.h>y&&b.h<=limit&&x>b.l-r&&x<b.r+r&&z>b.f-r&&z<b.b+r)y=b.h;
    return y;
  }
  function slide(a,dx,dz,r=.28){
    if(pass(a.x+dx,a.z,r)&&(!data.doors||data.doors.push(a,a.x+dx,a.z,r)))a.x+=dx;
    if(pass(a.x,a.z+dz,r)&&(!data.doors||data.doors.push(a,a.x,a.z+dz,r)))a.z+=dz;
  }
  // Slab intersection in parametric ray units. Returns the first blocking distance.
  // Body sweeps use planar navigation solids. A carried weapon has width
  // too, but can pass above low cover and meets the actual swinging leaf.
  function trace(x,y,z,dx,dy,dz,max=80,rad=0,heightAware=!rad,anyHit=false,movingOnly=false){
    const sx=dx||1e-12,sz=dz||1e-12;
    const ix=1/sx,iy=1/(dy||1e-12),iz=1/sz;
    // A short segment, expanded by the sweep radius, fits around its midpoint.
    const hx=sx*max*.5,hz=sz*max*.5;
    const radius=Math.max(Math.abs(hx),Math.abs(hz))+Math.abs(rad);
    const list=movingOnly?gates:(heightAware?rays:sweeps)(x+hx,z+hz,radius);
    // The field radio travels with the active post. It sits below step
    // height, so only low shots and ground-level sweeps need to test it.
    const check=signalBox&&heightAware&&Math.min(y,y+dy*max)<signalBox.h+rad;
    for(let i=check?-1:0;i<list.length;i++){
      const b=i<0?signalBox:list[i];
      let a=(b.l-rad-x)*ix,c=(b.r+rad-x)*ix;
      let near=Math.max(0,Math.min(a,c)),far=Math.min(max,Math.max(a,c));
      if(near>=far)continue;
      a=(b.f-rad-z)*iz;c=(b.b+rad-z)*iz;
      near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
      if(near>=far)continue;
      if(heightAware) {
        a=(b.y-rad-y)*iy;c=(b.h+rad-y)*iy;
        near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
      }
      if(near<far){
        // Sight and clearance only need to know whether the segment is blocked.
        if(anyHit)return near;
        max=near;
      }
    }
    return heightAware&&data.doors?data.doors.trace(x,y,z,dx,dy,dz,max,rad):max;
  }
  // A moving door and the portable relay are separate from the permanent
  // mesh. Clip to them first, then keep the nearer triangle if there is one.
  function boarded(x,y,z,out){
    const b=gates.find(b=>x>b.l-.001&&x<b.r+.001&&y<b.h+.001&&z>b.f-.001&&z<b.b+.001);
    if(!b)return;
    out.kind='timber';
    const thin=b.r-b.l<b.b-b.f;
    out.normal.set(thin?Math.sign(x-(b.l+b.r)/2):0,0,thin?0:Math.sign(z-(b.f+b.b)/2));
  }
  function shot(x,y,z,dx,dy,dz,max=80,any=false,out=null){
    if(out){out.kind=null;out.prop=null}
    if(!data.cover)return trace(x,y,z,dx,dy,dz,max,0,true,any);
    if(gates.length){
      const near=trace(x,y,z,dx,dy,dz,max,0,true,false,true);
      if(near<max&&out)boarded(x+dx*near,y+dy*near,z+dz*near,out);
      max=near;
    }else if(signalBox||data.doors)max=trace(x,y,z,dx,dy,dz,max,0,true,false,true);
    return data.cover.cast(x,y,z,dx,dy,dz,max,any,out);
  }
  /*@@include(pierce.js)*/
  const openSegment=(x,y,z,dx,dy,dz,r=0)=>trace(x,y,z,dx,dy,dz,1,r,!r,true)===1;
  const clear=(a,b,r=.28)=>openSegment(a.x,1,a.z,b.x-a.x,0,b.z-a.z,r);
  // A blanket stops a look, not a round. At arm's length it hides nobody.
  function veiled(x,y,z,dx,dy,dz){
    for(const v of data.veils){
      const along=v.axis==='z',t=along?(v.x-x)/(dx||1e-12):(v.z-z)/(dz||1e-12);
      if(t<=0||t>=1||y+dy*t>v.h)continue;
      if(Math.abs(along?z+dz*t-v.z:x+dx*t-v.x)<v.w/2)return true;
    }
    return false;
  }
  function sees(a,b,from=1.47,to=1.23){
    const x=a.x+(a.peekX||0),z=a.z+(a.peekZ||0);
    const dx=b.x+(b.peekX||0)-x,dz=b.z+(b.peekZ||0)-z;
    if(data.veils&&dx*dx+dz*dz>3.2&&veiled(x,from,z,dx,to-from,dz))return false;
    return shot(x,from,z,dx,to-from,dz,1,true)===1;
  }
  const dirs=[1,-1,nx,-nx,1+nx,1-nx,nx-1,-nx-1];
  for(let i=0;i<n;i++)free[i]=+pass(worldX(i),worldZ(i),.32);
  for(let i=0;i<n;i++)if(free[i]){
    for(let j=0;j<8;j++){
      if(!free[i+dirs[j]])continue;
      if(j>=4&&(!free[i+(j<6?1:-1)]||!free[i+(j%2?-nx:nx)]))continue;
      links[i]|=1<<j;
    }
  }
  // Boarded off, only the part on this side of the boards counts.
  if(data.within){
    const seen=new Uint8Array(n),list=[nearest(point(data.within))];
    seen[list[0]]=1;
    for(const i of list)for(let j=0;j<8;j++){
      const k=i+dirs[j];
      if(links[i]&1<<j&&!seen[k]){seen[k]=1;list.push(k)}
    }
    for(let i=0;i<n;i++)if(!seen[i])free[i]=links[i]=0;
  }
  // Points spread over the open ground, at least `gap` apart.
  function scatter(gap){
    const out=[];
    for(let i=0;i<n;i++){
      const p={x:worldX(i),z:worldZ(i)};
      if(free[i]&&pass(p.x,p.z,.45)&&out.every(q=>dist(p,q)>gap))out.push(p);
    }
    return out;
  }
  function nearest(a){
    const {x,z}=a,start=cell(x,z);
    if(free[start])return start;
    let best=-1,d=1e6;
    for(let i=0;i<n;i++)if(free[i]){
      const delta=(worldX(i)-x)**2+(worldZ(i)-z)**2;
      if(delta<d){best=i;d=delta}
    }
    return best;
  }
  function snap(a){
    if(!pass(a.x,a.z,.32)){
      const i=nearest(a); a.x=worldX(i);a.z=worldZ(i);
    }
    return a;
  }
  // Staggered, fixed-space BFS. Smooth corners only where an entire actor fits.
  const queue=new Int32Array(n),prev=new Int32Array(n);
  function route(a,b){
    if (clear(a,b))return [{x:b.x,z:b.z}];
    const start=nearest(a),goal=nearest(b);
    prev.fill(-1);prev[start]=start;queue[0]=start;
    let tail=1;
    for(let h=0;h<tail&&prev[goal]<0;h++){
      const i=queue[h];
      for(let mask=links[i];mask;mask&=mask-1){
        const j=i+dirs[31-Math.clz32(mask&-mask)];
        if(prev[j]!==-1)continue;
        prev[j]=i;queue[tail++]=j;
      }
    }
    if(prev[goal]<0)return [];
    const path=[];
    for(let i=goal;i!==start;i=prev[i])path.push(i);
    const smooth=[];
    let pos=a;
    for(let i=path.length-1;i>=0;){
      let j=i;
      for(;j>0&&clear(pos,{x:worldX(path[j-1]),z:worldZ(path[j-1])});j--);
      pos={x:worldX(path[j]),z:worldZ(path[j])};
      smooth.push(pos);i=j-1;
    }
    if(pass(b.x,b.z)&&clear(pos,b))smooth.push({x:b.x,z:b.z});
    return smooth;
  }
  // A conservative silhouette test against unbroken floor-to-ceiling walls.
  // All four corners of the actor footprint must project inside the same wall.
  const partitions=boxes.filter(b=>b.y<=.04&&b.h>2.3).map(b=>({box:b,x:(b.l+b.r)/2,z:(b.f+b.b)/2}));
  function hidden(eye,a){
    const dx=a.x-eye.x,dz=a.z-eye.z,r=a.hp?1:1.55;
    for(const {box,x,z} of partitions){
      const u=(z-eye.z)/dz;
      if(u>0&&u<1-r/Math.abs(dz)){
        const m=eye.x+dx*u,e=u*r*(Math.abs(dx)+Math.abs(dz))/(Math.abs(dz)-r);
        if(m-e>box.l&&m+e<box.r)return true;
      }
      const v=(x-eye.x)/dx;
      if(v>0&&v<1-r/Math.abs(dx)){
        const m=eye.z+dz*v,e=v*r*(Math.abs(dx)+Math.abs(dz))/(Math.abs(dx)-r);
        if(m-e>box.f&&m+e<box.b)return true;
      }
    }
    return false;
  }
  return {setRelay(box){signalBox=box},fits,peekLimit,support,pass,slide,trace,shot,pierce,yields,clear,scatter,sees,route,snap,boxes,hidden};
}
