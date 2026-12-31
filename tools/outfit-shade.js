// Trace the dressed figures in their neutral pose. A short cosine-weighted
// hemisphere catches recesses between layers, including the kit on the body.
// This runs in the asset builder only. All units are metres.
function outfitShade(body,kit){
  const positions=[],normals=[],faces=[];
  for(const mesh of [body,kit]){
    const offset=positions.length/3,{position,normal}=mesh.attributes;
    for(let k=0;k<position.count;k++){
      positions.push(position.getX(k),position.getY(k),position.getZ(k));
      normals.push(normal.getX(k),normal.getY(k),normal.getZ(k));
    }
    for(const j of mesh.index.array)faces.push((offset+j)*3);
  }
  const p=Float32Array.from(positions),count=faces.length/3;
  const triangles=new Float32Array(count*9),center=new Float32Array(count*3);
  for(let t=0;t<count;t++){
    const a=faces[t*3],b=faces[t*3+1],c=faces[t*3+2];
    for(let j=0;j<3;j++){
      const k=t*9+j;
      triangles[k]=p[a+j];
      triangles[k+3]=p[b+j]-p[a+j];triangles[k+6]=p[c+j]-p[a+j];
      center[3*t+j]=(p[a+j]+p[b+j]+p[c+j])/3;
    }
  }
  function build(ids){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const i of ids)for(let j=0;j<3;j++)for(let k=0;k<3;k++){
      const v=p[faces[3*i+k]+j];lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v);
    }
    if(ids.length<=8)return {lo,hi,ids};
    let axis=0;
    for(let j=1;j<3;j++)if(hi[j]-lo[j]>hi[axis]-lo[axis])axis=j;
    ids.sort((a,b)=>center[3*a+axis]-center[3*b+axis]);
    const mid=ids.length>>1;
    return {lo,hi,left:build(ids.slice(0,mid)),right:build(ids.slice(mid))};
  }
  const root=build(Array.from({length:count},(_,k)=>k));
  const start=[0,0,0],dir=[0,0,0],inv=[0,0,0];
  let nearest;
  function cast(node){
    let near=0,far=nearest;
    for(let j=0;j<3;j++){
      const a=(node.lo[j]-start[j])*inv[j],b=(node.hi[j]-start[j])*inv[j];
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
      if(near>far)return;
    }
    if(!node.ids){cast(node.left);cast(node.right);return}
    const x=dir[0],y=dir[1],z=dir[2],v=triangles;
    for(const t of node.ids){
      const k=t*9,px=y*v[k+8]-z*v[k+7],py=z*v[k+6]-x*v[k+8],pz=x*v[k+7]-y*v[k+6];
      const a=px*v[k+3]+py*v[k+4]+pz*v[k+5];
      if(Math.abs(a)<1e-11)continue;
      const dx=start[0]-v[k],dy=start[1]-v[k+1],dz=start[2]-v[k+2];
      const u=(dx*px+dy*py+dz*pz)/a;
      if(u<0||u>1)continue;
      const qx=dy*v[k+5]-dz*v[k+4],qy=dz*v[k+3]-dx*v[k+5],qz=dx*v[k+4]-dy*v[k+3];
      const w=(x*qx+y*qy+z*qz)/a;
      if(w<0||u+w>1)continue;
      const d=(v[k+6]*qx+v[k+7]*qy+v[k+8]*qz)/a;
      if(d>0&&d<nearest)nearest=d;
    }
  }
  const n=new THREE.Vector3(),u=n.clone(),v=n.clone(),samples=48,shade=[];
  for(let k=0;k<p.length;k+=3){
    n.fromArray(normals,k).normalize();
    u.set(0,Math.abs(n.y)<.9?1:0,Math.abs(n.y)<.9?0:1).cross(n).normalize();
    v.crossVectors(n,u);
    for(let j=0;j<3;j++)start[j]=p[k+j]+.0016*n.getComponent(j);
    let total=0;
    for(let r=0;r<samples;r++){
      const h=(r+.5)/samples,theta=r*2.39996323;
      const a=Math.sqrt(h)*Math.cos(theta),b=Math.sqrt(h)*Math.sin(theta),c=Math.sqrt(1-h);
      for(let j=0;j<3;j++){
        dir[j]=u.getComponent(j)*a+v.getComponent(j)*b+n.getComponent(j)*c;
        inv[j]=1/(dir[j]||1e-9);
      }
      nearest=.106;cast(root);
      total+=Math.max(0,1-nearest/.106);
    }
    shade.push(Math.round(255*total/samples));
  }
  return [body.attributes.position.count,kit.attributes.position.count,shade];
}
