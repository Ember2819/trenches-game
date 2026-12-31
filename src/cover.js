// Body movement uses a few broad, forgiving shapes. Projectiles and sight
// lines instead walk a sparse list of actual faces along a 3-D ray. Keep
// the original index and vertex buffers, including interleaved city meshes.
// All of these static batches are authored directly in floor coordinates.
function buildCover(floor,groups,forest=false){
  const stride=.74,inv=1/stride;
  const [left,right,front,back]=floor.bounds;
  const x0=left-1,z0=front-1,y0=forest?-1:-4.4;
  const nx=Math.ceil((right-x0+1)*inv),nz=Math.ceil((back-z0+1)*inv);
  const ny=Math.ceil(((forest?19.5:10.5)-y0)*inv);
  const row=nx*nz,size=row*ny;
  const meshes=[],offsets=new Uint32Array(size+1);
  let faces;
  const solid=forest?new Set(['mud','earth','sack','timber','Pines']):
    new Set(['wall','solid','tile','bodywork','road','street']);
  if(floor.scenery){
    groups=[...groups,floor.scenery.cover];
    solid.add('bodywork');
  }
  for(const group of groups)for(const mesh of group.children){
    const k=mesh.name.split(' ')[0];
    if(!mesh.isMesh||mesh.material.transparent||!solid.has(k))continue;
    const g=mesh.geometry,p=g.attributes.position,indices=g.index.array;
    // Breakable glass and pottery are tested separately, and a bag has
    // both close and distant triangles in the same index buffer.
    const end=Math.min(indices.length,mesh.userData.fixedCount??Infinity,forest?g.drawRange.count:Infinity);
    if(meshes.length>=512||end>8388608)throw Error('Cover batch too large');
    meshes.push({p:p.array,step:p.data?.stride??3,first:p.offset||0,indices,end,kind:k,
      propAt:mesh.userData.propAt,ladder:mesh.userData.ladder,paper:mesh.userData.paper,both:mesh.material.side===THREE.DoubleSide});
  }
  // Count, prefix sum, then fill. A cell only costs one integer when empty
  // and each face reference is four bytes. Build once during shader linking.
  function fill(write){
    for(let j=0;j<meshes.length;j++){
      const {p,step,first,indices,end,paper}=meshes[j];
      let range=0;
      for(let i=0;i<end;i+=3){
        if(paper&&i===paper[range]){i=paper[range+1]-3;range+=2;continue}
        const a=first+indices[i]*step,b=first+indices[i+1]*step,c=first+indices[i+2]*step;
        const l=Math.max(0,Math.floor((Math.min(p[a],p[b],p[c])-x0)*inv-1e-5));
        const r=Math.min(nx-1,Math.floor((Math.max(p[a],p[b],p[c])-x0)*inv+1e-5));
        const f=Math.max(0,Math.floor((Math.min(p[a+2],p[b+2],p[c+2])-z0)*inv-1e-5));
        const h=Math.min(nz-1,Math.floor((Math.max(p[a+2],p[b+2],p[c+2])-z0)*inv+1e-5));
        const d=Math.max(0,Math.floor((Math.min(p[a+1],p[b+1],p[c+1])-y0)*inv-1e-5));
        const u=Math.min(ny-1,Math.floor((Math.max(p[a+1],p[b+1],p[c+1])-y0)*inv+1e-5));
        const key=j<<23|i;
        if(r<l||h<f||u<d)continue;
        for(let y=d;y<=u;y++)for(let z=f;z<=h;z++){
          const base=y*row+z*nx;
          if(write)for(let v=base+l;v<=base+r;v++)faces[--offsets[v]]=key;
          else for(let v=base+l;v<=base+r;v++)offsets[v]++;
        }
      }
    }
  }
  fill(false);
  for(let i=1;i<=size;i++)offsets[i]+=offsets[i-1];
  faces=new Uint32Array(offsets[size]);
  fill(true);

  // Distances use the caller's units. A sight line is [0,1], a swept
  // projectile is [0,metres]. A face may cross several cells, so only
  // retire the traversal after stepping past the closest actual hit.
  function cast(x,y,z,dx,dy,dz,limit,any=false,out=null){
    if(!(limit>0)||!(dx||dy||dz))return limit;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,sz=dz<0?-1:1;
    const ix=dx?1/dx:1e25,iy=dy?1/dy:1e25,iz=dz?1/dz:1e25;
    const rx=x-x0,ry=y-y0,rz=z-z0;
    const start=Math.max(0,((sx<0?nx*stride:0)-rx)*ix,
      ((sy<0?ny*stride:0)-ry)*iy,((sz<0?nz*stride:0)-rz)*iz);
    const end=Math.min(limit,((sx>0?nx*stride:0)-rx)*ix,
      ((sy>0?ny*stride:0)-ry)*iy,((sz>0?nz*stride:0)-rz)*iz);
    if(start>=end)return limit;
    let u=clamp(Math.floor((rx+dx*start)*inv),0,nx-1);
    let v=clamp(Math.floor((ry+dy*start)*inv),0,ny-1);
    let w=clamp(Math.floor((rz+dz*start)*inv),0,nz-1);
    let tx=dx?((u+(sx>0))*stride-rx)*ix:Infinity;
    let ty=dy?((v+(sy>0))*stride-ry)*iy:Infinity;
    let tz=dz?((w+(sz>0))*stride-rz)*iz:Infinity;
    const ax=Math.abs(stride*ix),ay=Math.abs(stride*iy),az=Math.abs(stride*iz);
    for(;;){
      const cell=u+w*nx+v*row,stop=offsets[cell+1];
      for(let n=offsets[cell];n<stop;n++){
        const key=faces[n],s=meshes[key>>>23],i=key&8388607;
        if(s.ladder&&isVersus())continue;
        const p=s.p,idx=s.indices,step=s.step;
        const a=s.first+idx[i]*step,b=s.first+idx[i+1]*step,c=s.first+idx[i+2]*step;
        const x1=p[a],y1=p[a+1],z1=p[a+2];
        const ex=p[b]-x1,ey=p[b+1]-y1,ez=p[b+2]-z1;
        const fx=p[c]-x1,fy=p[c+1]-y1,fz=p[c+2]-z1;
        const px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx;
        const det=ex*px+ey*py+ez*pz;
        // The back of a one-sided face is never drawn. Nothing you can see
        // through may stop a round.
        if(det<1e-12&&(!s.both||det>-1e-12))continue;
        const mx=x-x1,my=y-y1,mz=z-z1;
        const l=(mx*px+my*py+mz*pz)/det;
        if(l< -1e-8||l>1.00000001)continue;
        const qx=my*ez-mz*ey,qy=mz*ex-mx*ez,qz=mx*ey-my*ex;
        const k=(dx*qx+dy*qy+dz*qz)/det;
        if(k< -1e-8||k+l>1.00000001)continue;
        const t=(fx*qx+fy*qy+fz*qz)/det;
        if(t<0||t>=limit)continue;
        if(any)return t;
        limit=t;
        if(out){
          out.kind=s.kind;out.prop=s.propAt?.(idx[i]);
          if(out.prop)out.offset=i-out.prop.start;
          out.normal.set(ey*fz-ez*fy,ez*fx-ex*fz,ex*fy-ey*fx).normalize();
          if(det<0)out.normal.negate();
        }
      }
      if(Math.min(tx,ty,tz)>=Math.min(limit,end))break;
      if(tx<=ty&&tx<=tz){
        u+=sx;if(u<0||u>=nx)break;
        tx+=ax;
      }else if(ty<=tz){
        v+=sy;if(v<0||v>=ny)break;
        ty+=ay;
      }else{
        w+=sz;if(w<0||w>=nz)break;
        tz+=az;
      }
    }
    return limit;
  }
  floor.cover={cast,bytes:faces.byteLength+offsets.byteLength};
  return floor.cover;
}
