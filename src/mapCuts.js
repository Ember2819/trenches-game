// Small props are already consecutive in the map builders. Cull short runs
// of faces inside large meshes without turning each prop into a draw call.
// The original index is also the raycaster's copy, so never write into it.
function mapCuts(){
  const changed=[];
  function prepare(m,triangles=96,pad=.04){
    const g=m.geometry,index=g.index,p=g.attributes.position,step=triangles*3;
    if(!index||!g.drawRange.count||index.count<step*5)return;
    const stride=p.data?.stride||3,offset=p.offset||0,coords=p.array,src=index.array;
    const ranges=[];
    // A few Ashline meshes have a second range for the distant LOD.
    for(let from=0;from<src.length;){
      const end=from?src.length:Math.min(g.drawRange.count,src.length);
      const runs=[];
      for(let i=from;i<end;i+=step){
        const until=Math.min(end,i+step);
        let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
        for(let j=i;j<until;j++){
          const k=offset+src[j]*stride,a=coords[k],b=coords[k+1],c=coords[k+2];
          if(a<x)x=a;if(a>X)X=a;
          if(b<y)y=b;if(b>Y)Y=b;
          if(c<z)z=c;if(c>Z)Z=c;
        }
        const box=new THREE.Box3();
        box.min.set(x-pad,y-pad,z-pad);box.max.set(X+pad,Y+pad,Z+pad);
        runs.push({i,until,box,keep:true,part:src.subarray(i,until)});
      }
      ranges.push(runs);from=end;
    }
    m.userData.cut={g,index,ranges,stream:null,last:null,start:0,count:0};
  }
  function select(m,visible){
    const c=m.userData.cut;
    if(!c)return true;
    const {g,index,ranges}=c,{start,count}=g.drawRange,runs=ranges[start?1:0];
    let size=0,first=-1,last=0,dirty=runs!==c.last;
    for(let j=0;j<runs.length;j++){
      const r=runs[j],keep=visible(r.box,m);
      if(keep!==r.keep){dirty=true;r.keep=keep}
      if(!keep)continue;
      if(first<0)first=r.i;
      last=r.until;size+=last-r.i;
    }
    if(dirty)c.last=null;
    if(!size)return false;
    if(size===Math.min(count,index.count))return true;
    changed.push(c);c.start=start;c.count=count;
    // If the holes are small, trimming the two ends is cheaper than an
    // upload. Otherwise reuse the same stream until the visible set changes.
    if(last-first-size<Math.max(1200,size*.15)){
      g.setDrawRange(first,last-first);
      return true;
    }
    const src=index.array;
    const out=c.stream??=new THREE.BufferAttribute(new src.constructor(src.length),1).setUsage(THREE.DynamicDrawUsage);
    if(!c.last||c.version!==index.version){
      let n=0;
      for(const run of runs)if(run.keep){
        out.array.set(run.part,n);n+=run.part.length;
      }
      out.clearUpdateRanges();out.addUpdateRange(0,n);out.needsUpdate=true;
      c.last=runs;c.version=index.version;
    }
    g.setIndex(out);g.setDrawRange(0,size);
    return true;
  }
  function restore(){
    for(const c of changed){c.g.setIndex(c.index);c.g.setDrawRange(c.start,c.count)}
    changed.length=0;
  }
  return {prepare,select,restore};
}

// A wall hides an object only if all eight corners project strictly inside
// the rectangle. Use the actual solid spans, never a doorway or railing.
// For a sloping face intersect the projections at its near and far edges.
function mapScreens(){
  const all=[],near=[];
  let x,y,z;
  function add(X,Z,w,d,h,base=0,front=0,lean=0){
    x=undefined;
    const axis=w>d,half=Math.max(w,d)*.5-.055;
    if(half<.35)return;
    const mid=axis?X:Z;
    all.push({axis,at:axis?Z:X,left:mid-half,right:mid+half,base:base+.04,top:h-.04,front,lean,
      weight:0,positive:false,depth:0,l:0,r:0,up:0,down:0});
  }
  const order=(a,b)=>b.weight-a.weight;
  function project(eye){
    if(x===eye.x&&y===eye.y&&z===eye.z)return;
    x=eye.x;y=eye.y;z=eye.z;near.length=0;
    for(const s of all){
      const delta=s.at-(s.axis?z:x),d=Math.abs(delta),u=s.axis?x:z;
      const l=s.left-u,r=s.right-u,up=s.top-y,down=s.base-y;
      if(d<.26||d>12||delta*s.front>0||l>2*d||r< -2*d)continue;
      const a=d-s.lean,b=d+s.lean;
      s.positive=delta>0;s.depth=b;
      s.l=l/(l>0?a:b);s.r=r/(r<0?a:b);
      s.up=up/(up<0?a:b);s.down=down/(down>0?a:b);
      s.weight=(Math.atan(s.r)-Math.atan(s.l))/(1+d);
      near.push(s);
    }
    if(near.length>8){near.sort(order);near.length=8}
  }
  function clear(box){
    const lo=box.min,hi=box.max;
    for(let i=0;i<near.length;i++){
      const s=near[i],axis=s.axis;
      const a=s.positive?(axis?lo.z-z:lo.x-x):(axis?z-hi.z:x-hi.x);
      if(a<=s.depth)continue;
      const b=s.positive?(axis?hi.z-z:hi.x-x):(axis?z-lo.z:x-lo.x);
      if(hi.y-y>=s.up*(s.up<0?b:a)||lo.y-y<=s.down*(s.down>0?b:a))continue;
      if((axis?lo.x-x:lo.z-z)<=s.l*(s.l>0?b:a))continue;
      if((axis?hi.x-x:hi.z-z)>=s.r*(s.r<0?b:a))continue;
      return false;
    }
    return true;
  }
  return {add,project,clear};
}
