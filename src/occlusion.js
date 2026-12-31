// At load time, rasterise visible gun and hand surfaces to a 3 mm grid.
// Sample the outward hemisphere for contact shading. Only RGB vertex
// multipliers survive the bake, keeping the moving rig out of shadow passes.
function bakeOcclusion(rig){
  // One bit per cell. A 256-cell row lets the inner loop shift y
  // directly. Pad the muzzle end by 16 slices for outward rays.
  const layer=256*192,depth=352;
  const grid=new Uint32Array(layer*depth/32),meshes=[];
  const cell=(x,y,z)=>(x|0)+(y<<8)+((z|0)+16)*layer;

  function raster(local,indices){
    const size=indices?.length??local.length/3;
    for(let i=0;i<size;i+=3){
      const a=3*(indices?indices[i]:i),b=3*(indices?indices[i+1]:i+1),c=3*(indices?indices[i+2]:i+2);
      const ax=local[a],ay=local[a+1],az=local[a+2];
      const bx=local[b]-ax,by=local[b+1]-ay,bz=local[b+2]-az;
      const cx=local[c]-ax,cy=local[c+1]-ay,cz=local[c+2]-az;
      const steps=Math.ceil(Math.sqrt(Math.max(bx*bx+by*by+bz*bz,cx*cx+cy*cy+cz*cz)))||1;
      for(let j=0;j<=steps;j++){
        const t=j/steps;
        const x=ax+t*bx,y=ay+t*by,z=az+t*bz;
        for(let k=0;k<=steps-j;k++){
          const v=k/steps;
          const index=cell(x+cx*v,y+cy*v,z+cz*v);
          grid[index>>>5]|=1<<(index&31);
        }
      }
    }
  }

  rig.updateMatrixWorld(true);
  rig.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.color||mesh.material.transparent)return;
    const g=mesh.geometry,p=g.attributes.position.array,color=g.attributes.color.array;
    const local=new Float32Array(p.length),m=mesh.matrixWorld.elements;
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2];
      local[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*310+128;
      local[i+1]=(m[1]*x+m[5]*y+m[9]*z+m[13])*310+164;
      local[i+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])*310+273;
    }
    raster(local,g.index?.array);
    // The frozen glove surfaces cast shadows but have no tint to shade.
    if(!color.some(Boolean))return;
    const n=g.attributes.normal.array,normal=new Float32Array(n.length);
    const a=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld).elements;
    for(let i=0;i<n.length;i+=3){
      const x=n[i],y=n[i+1],z=n[i+2];
      const X=a[0]*x+a[3]*y+a[6]*z,Y=a[1]*x+a[4]*y+a[7]*z,Z=a[2]*x+a[5]*y+a[8]*z;
      const inv=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1);
      normal[i]=X*inv;normal[i+1]=Y*inv;normal[i+2]=Z*inv;
    }
    meshes.push({local,normal,color});
  });

  const rays=new Float64Array(26*3);
  for(let i=0;i<26;i++){
    const z=(i+.5)/13-1,r=Math.sqrt(1-z*z);
    rays[3*i]=Math.cos(i*2.39996)*r;
    rays[3*i+1]=Math.sin(i*2.39996)*r;
    rays[3*i+2]=z;
  }
  const distances=[];
  for(let t=1.55;t<18;t=t*1.41+.32)distances.push(t);
  function shade({local,normal,color}){
    for(let i=0;i<local.length;i+=3){
      let obstruction=0;
      const nx=normal[i],ny=normal[i+1],nz=normal[i+2];
      const x=local[i]+nx*.93,y=local[i+1]+ny*.93,z=local[i+2]+nz*.93;
      for(let j=0;j<rays.length;j+=3){
        const dx=rays[j],dy=rays[j+1],dz=rays[j+2];
        const dot=nx*dx+ny*dy+nz*dz;
        if(dot<.12)continue;
        for(let s=0;s<distances.length;s++){
          const t=distances[s];
          const index=cell(x+dx*t,y+dy*t,z+dz*t);
          if(grid[index>>>5]&(1<<(index&31))){
            obstruction+=dot*(1-t*.042);break;
          }
        }
      }
      const k=Math.max(.22,1-.135*obstruction);
      color[i]*=k;color[i+1]*=k;color[i+2]*=k;
    }
  }
  for(const mesh of meshes)shade(mesh);
}
