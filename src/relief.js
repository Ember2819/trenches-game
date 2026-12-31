// What a gun has been through follows its shape. Corners rub down to bare
// metal, joints hold oil and dirt, and the light fades between parts that sit
// close together. Each gun is filled with small cubes once, solid or air, and
// blurred over two distances. One lookup then tells every pixel how sharp the
// edge under it is, and a second one how closely the rest crowds round it.
const RELIEF_CELL=2.5;
const relief={
  map:{value:null},              // R: solid within 4 mm. G: within 16 mm.
  reach:{value:new THREE.Vector3(1,1,1)}
};
relief.map.value=(()=>{
  const t=new THREE.Data3DTexture(new Uint8Array([128,26]),1,1,1);
  t.format=THREE.RGFormat;t.unpackAlignment=1;t.needsUpdate=true;return t;
})();
const reliefGLSL=`
  uniform highp sampler3D reliefMap;
  uniform vec3 reliefReach;
  centroid varying vec3 vRest,vRestN;
  // Sharpness of the edge, depth of the joint, and light left at the surface.
  vec3 reliefAt(){
    float body=texture(reliefMap,vRest).r;
    float crowd=texture(reliefMap,vRest+normalize(vRestN)*reliefReach*9.).g;
    return vec3(1.-smoothstep(.20,.43,body),smoothstep(.56,.80,body),1.-.88*smoothstep(.05,.62,crowd));
  }
`;
// Hand the attributes on. Materials that never pass through here keep to the
// flat fallback above, which reads as an open, even surface.
function shapeAware(shader){
  Object.assign(shader.uniforms,{reliefMap:relief.map,reliefReach:relief.reach});
  shader.vertexShader='attribute vec4 rest; attribute vec3 restNormal; centroid varying vec3 vRest,vRestN;\n'+
    shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest.xyz;vRestN=restNormal;');
  shader.fragmentShader=reliefGLSL+shader.fragmentShader;
  // The studio draws four samples a pixel. Keep normals on the triangle
  // there, or the last pixel of every edge glints.
  for(const [stage,chunk] of [['vertexShader','normal_pars_vertex'],['fragmentShader','normal_pars_fragment']])
    shader[stage]=shader[stage].replace(`#include <${chunk}>`,THREE.ShaderChunk[chunk].replace(/varying vec3/g,'centroid varying vec3'));
}
// The voxelizer only needs triangles and grid sizes. Let one worker run
// it while the main thread builds the maps. Keep the same routine for
// late loadout changes and runtimes without local workers.
function fillRelief({blocks,nx,ny,nz,cell}){
  const data=new Uint8Array(nx*ny*nz*2);
  for(const block of blocks)fillBlock(block,data,nx,ny,cell);
  return data;
}
const reliefQueue=(()=>{
  let worker,id=0;
  const pending=new Map();
  function process({data:{id,job}}){
    const data=fillRelief(job);
    self.postMessage({id,data},[data.buffer]);
  }
  function complete(id,data){
    // A result already in the event queue can arrive after the fallback.
    if(!pending.has(id))return;
    const {map,resolve}=pending.get(id);
    map.image.data=data;map.needsUpdate=true;
    pending.delete(id);resolve();
  }
  function stop(){
    worker?.terminate();worker=null;
    for(const [id,{job}] of pending)complete(id,fillRelief(job));
  }
  function start(){
    if(typeof Worker==='undefined'||navigator.hardwareConcurrency<2)return;
    const code=[boxBlur,fillBlock,fillRelief,'self.onmessage='+process].join('\n');
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    try{
      worker=new Worker(url,{name:'Model lighting'});
      worker.onmessage=({data})=>complete(data.id,data.data);
      worker.onerror=e=>{e.preventDefault();stop()};
      worker.onmessageerror=stop;
    }catch{stop()}
    finally{URL.revokeObjectURL(url)}
  }
  function submit(map,used,nx,ny,nz,cell){
    if(!worker){
      map.image.data=fillRelief({blocks:used,nx,ny,nz,cell});map.needsUpdate=true;
      return;
    }
    const blocks=used.map(({parts,dim,origin,from,axes})=>({
      dim,origin,from,axes,parts:parts.map(({pos,index})=>({pos,index}))
    }));
    const job={blocks,nx,ny,nz,cell};
    let resolve;
    const done=new Promise(f=>resolve=f);
    pending.set(++id,{job,resolve,done,map});
    try{worker.postMessage({id,job})}catch{stop()}
  }
  async function finish(){
    const timer=setTimeout(stop,10000);
    try{
      while(pending.size)await Promise.all(Array.from(pending.values(),v=>v.done));
    }finally{clearTimeout(timer);stop()}
  }
  return {start,submit,finish,get active(){return !!worker}};
})();
function carveRelief(root,loose=[],cell=RELIEF_CELL){
  root.updateMatrixWorld(true);
  const home=new THREE.Matrix4().copy(root.matrixWorld).invert(),at=new THREE.Matrix4(),turn=new THREE.Matrix3();
  const p=new THREE.Vector3(),n=new THREE.Vector3();
  // A magazine leaves the gun, so it is measured alone. Everything else is
  // judged where it sits at rest.
  const blocks=[null,...loose].map(owner=>({owner,parts:[],min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}));
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material.isMeshPhongMaterial||mesh.material.transparent)return;
    let block=blocks[0];
    for(let o=mesh;o&&o!==root;o=o.parent)for(const b of blocks)if(b.owner===o)block=b;
    at.multiplyMatrices(home,mesh.matrixWorld);turn.getNormalMatrix(at);
    const g=mesh.geometry,src=g.attributes.position,nrm=g.attributes.normal,count=src.count;
    const pos=new Float32Array(count*3),dir=new Int8Array(count*4);
    for(let i=0;i<count;i++){
      p.fromBufferAttribute(src,i).applyMatrix4(at);
      n.fromBufferAttribute(nrm,i).applyMatrix3(turn).normalize();
      pos[3*i]=p.x;pos[3*i+1]=p.y;pos[3*i+2]=p.z;
      dir[4*i]=127*n.x;dir[4*i+1]=127*n.y;dir[4*i+2]=127*n.z;
      for(let k=0;k<3;k++){
        block.min[k]=Math.min(block.min[k],pos[3*i+k]);block.max[k]=Math.max(block.max[k],pos[3*i+k]);
      }
    }
    block.parts.push({g,pos,dir,index:g.index?.array});
  });
  const used=blocks.filter(b=>b.parts.length),pad=9;
  const size=[0,0,0];
  for(const b of used){
    b.dim=b.min.map((v,k)=>Math.ceil((b.max[k]-v)/cell)+2*pad);
    b.origin=b.min.map(v=>v-pad*cell);
    // Fit the arrow along the height of the bow, and the slimmer
    // magazines across the receiver. Swap axes only in the texture,
    // keeping the original scan direction through every triangle.
    const shape=b.dim;
    let depth=2;
    for(let k=0;k<2;k++)if(shape[k]<shape[depth]&&shape[2]<=size[k])depth=k;
    b.axes=depth===0?[2,1,0]:depth===1?[0,2,1]:[0,1,2];
    b.from=size[2];size[2]+=shape[depth];
    for(let k=0;k<2;k++)size[k]=Math.max(size[k],shape[b.axes[k]]);
  }
  const [nx,ny,nz]=size;
  const map=new THREE.Data3DTexture(null,nx,ny,nz);
  map.format=THREE.RGFormat;map.minFilter=map.magFilter=THREE.LinearFilter;map.unpackAlignment=1;
  reliefQueue.submit(map,used,nx,ny,nz,cell);
  for(const b of used){
    const [x,y,z]=b.axes;
    for(const {g,pos,dir} of b.parts){
      const rest=new Uint16Array(pos.length/3*4);
      for(let i=0,j=0;i<pos.length;i+=3,j+=4){
        rest[j]=65535*(pos[i+x]-b.origin[x])/cell/nx;
        rest[j+1]=65535*(pos[i+y]-b.origin[y])/cell/ny;
        rest[j+2]=65535*((pos[i+z]-b.origin[z])/cell+b.from)/nz;
        if(z!==2){
          const n=dir[j+z];dir[j+z]=dir[j+2];dir[j+2]=n;
        }
      }
      g.setAttribute('rest',new THREE.BufferAttribute(rest,4,true));
      g.setAttribute('restNormal',new THREE.BufferAttribute(dir,4,true));
    }
  }
  return {map,reach:new THREE.Vector3(1/(nx*cell),1/(ny*cell),1/(nz*cell)).multiplyScalar(cell/RELIEF_CELL)};
}
// Look along X through every column. A face turned away from the eye enters
// something solid and one turned towards it leaves. Closed parts may overlap.
function fillBlock({parts,dim,origin,from,axes},data,nx,ny,cell){
  const [w,h,d]=dim,solid=new Float32Array(w*h*d),hit=new Uint8Array(h*d),two=2/cell;
  // Empty rows need neither a prefix sum nor a first blur pass. Later
  // axes can spread light onto them, so the mask is only used once.
  for(const {pos,index} of parts){
    const count=index?index.length:pos.length/3;
    for(let t=0;t<count;t+=3){
      const a=3*(index?index[t]:t),b=3*(index?index[t+1]:t+1),c=3*(index?index[t+2]:t+2);
      const ax=(pos[a]-origin[0])/cell,ay=(pos[a+1]-origin[1])*two-.5,az=(pos[a+2]-origin[2])*two-.5;
      const bx=(pos[b]-origin[0])/cell,by=(pos[b+1]-origin[1])*two-.5,bz=(pos[b+2]-origin[2])*two-.5;
      const cx=(pos[c]-origin[0])/cell,cy=(pos[c+1]-origin[1])*two-.5,cz=(pos[c+2]-origin[2])*two-.5;
      const area=(by-ay)*(cz-az)-(cy-ay)*(bz-az);
      if(Math.abs(area)<1e-9)continue;
      // Area is the X component of the outward normal.
      const sign=area>0?-.25:.25;
      const gy=((bx-ax)*(cz-az)-(cx-ax)*(bz-az))/area,gz=((by-ay)*(cx-ax)-(cy-ay)*(bx-ax))/area;
      const Z0=Math.ceil(Math.min(az,bz,cz)),Z1=Math.max(az,bz,cz);
      for(let z=Z0;z<Z1;z++){
        let lo=Infinity,hi=-Infinity;
        for(let e=0;e<3;e++){
          let y1=e===0?ay:e===1?by:cy,z1=e===0?az:e===1?bz:cz,y2=e===0?by:e===1?cy:ay,z2=e===0?bz:e===1?cz:az;
          // Both owners of an edge must cut it at exactly the same height.
          if(z1>z2){const y=y1,q=z1;y1=y2;z1=z2;y2=y;z2=q}
          if(z<z1||z>=z2)continue;
          const y=y1+(z-z1)*(y2-y1)/(z2-z1);
          if(y<lo)lo=y;if(y>hi)hi=y;
        }
        for(let y=Math.ceil(lo);y<hi;y++){
          const x=ax+(y-ay)*gy+(z-az)*gz,i=Math.floor(x),f=x-i,row=(z>>1)*h+(y>>1),k=row*w+i;
          hit[row]=1;
          solid[k]+=sign*(1-f);solid[k+1]+=sign*f;
        }
      }
    }
  }
  for(let row=0,index=0;row<solid.length;row+=w,index++){
    if(!hit[index])continue;
    let sum=0;
    for(let i=0;i<w;i++){sum+=solid[row+i];solid[row+i]=sum<0?0:sum>1?1:sum}
    // Open geometry can leave this column unbounded. Borrow the previous one.
    if(Math.abs(sum)>.1&&row>=w)solid.copyWithin(row,row-w,row);
  }
  const near=boxBlur(solid,[w,h,d],[1],hit);
  const stride=[2,2*nx,2*nx*ny],offset=from*stride[2];
  const [dx,dy,dz]=axes.map(i=>stride[i]);
  // Write the tight shadow and downsample the volume for the wider one
  // while the same row is in cache.
  const W=w+1>>1,H=h+1>>1,D=d+1>>1,half=new Float32Array(W*H*D);
  for(let k=0;k<d;k++)for(let j=0;j<h;j++){
    const row=(k*h+j)*w,coarse=((k>>1)*H+(j>>1))*W;
    let to=offset+k*dz+j*dy;
    for(let i=0;i<w;i++,to+=dx){
      const value=near[row+i];
      data[to]=255*value+.5;
      half[coarse+(i>>1)]+=value*.125;
    }
  }
  const far=boxBlur(half,[W,H,D],[1,2]),line=new Float32Array(W+2);
  for(let k=0;k<d;k++)for(let j=0;j<h;j++){
    const v=Math.max(0,k*.5-.25),u=Math.max(0,j*.5-.25),k0=v|0,j0=u|0,fk=v-k0,fj=u-j0;
    const a=(k0*H+j0)*W,b=j0+1<H?a+W:a,c=k0+1<D?W*H:0;
    for(let i=0;i<W;i++)line[i]=(far[a+i]*(1-fj)+far[b+i]*fj)*(1-fk)+(far[a+c+i]*(1-fj)+far[b+c+i]*fj)*fk;
    line[W]=line[W-1];
    let to=offset+k*dz+j*dy+1;
    for(let i=0;i<W;i++,to+=2*dx){
      const centre=line[i]*.75;
      data[to]=255*(centre+line[i?i-1:0]*.25)+.5;
      if(2*i+1<w)data[to+dx]=255*(centre+line[i+1]*.25)+.5;
    }
  }
}
// The short axis has unit stride. Keep its running total in a register.
// Round each update like the Float32 arrays on the other two axes, so
// changes to the scan order cannot shift a value across a byte boundary.
function boxBlur(src,[w,h,d],radii,hit){
  let out=new Float32Array(src.length);
  const sums=new Float32Array(w*h),round=Math.fround;
  for(const r of radii){
    const k=1/(2*r+1);
    for(let start=0,index=0;start<src.length;start+=w,index++){
      if(hit&&!hit[index])continue;
      const end=start+w;
      let sum=0;
      for(let i=start;i<=start+r;i++)sum+=src[i];
      sum=round(sum);
      for(let i=start;i<end;i++){
        out[i]=sum*k;
        if(i+r+1<end)sum=round(sum+src[i+r+1]);
        if(i-r>=start)sum=round(sum-src[i-r]);
      }
    }
    [src,out]=[out,src];
    for(const [run,len] of [[w,h],[w*h,d]]){
      const block=run*len;
      for(let base=0;base<src.length;base+=block){
        for(let i=0;i<run;i++){
          let sum=0;
          for(let q=0;q<=r;q++)sum+=src[base+q*run+i];
          sums[i]=sum;
        }
        for(let q=0;q<len;q++){
          const row=base+q*run,on=row+(r+1)*run,off=row-r*run;
          if(q<r){
            for(let i=0;i<run;i++){out[row+i]=sums[i]*k;sums[i]+=src[on+i]}
          }else if(q+r+1>=len){
            for(let i=0;i<run;i++){out[row+i]=sums[i]*k;sums[i]-=src[off+i]}
          }else{
            for(let i=0;i<run;i++){
              const a=sums[i];
              out[row+i]=a*k;
              sums[i]=round(a+src[on+i])-src[off+i];
            }
          }
        }
      }
      [src,out]=[out,src];
    }
  }
  return src;
}
