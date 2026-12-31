// Contact light on buildings, vehicles and fixtures. Cast against the actual
// render triangles, including the placed glTFs, only when rebuilding the art.
// Requires Embree 4, g++ and the same Sharp install as bake-scenery.mjs.
import {readFileSync as read,writeFileSync as write,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {deflateSync} from 'node:zlib'
import {buildArena} from './arena-models.mjs'
import {cache} from './scenery-source.mjs'
const sharp=createRequire(join(cache,'package.json'))('sharp')
const {siteKey,siteReceiver}=new Function(read('src/siteKey.js','utf8')+';return {siteKey,siteReceiver}')()
const id={metro:1,rig:2,blackpine:4},width=3072
const atlas=[],flat=[],geometry=[],locations={},keys=[]
let verts=0
function mesh(p,tri,mask){
  geometry.push(new Uint32Array([p.length/3,tri.length/3,mask]),p,Uint32Array.from(tri))
}
for(const name of ['metro','rig','blackpine']){
  const {world:{slices,floor}}=buildArena(name)
  for(const o of slices){
    if(!siteReceiver(o))continue
    const g=o.geometry,{position:p,finish:f}=g.attributes,idx=g.index.array,key=siteKey(o)
    if(locations[key])throw Error('Duplicate '+key)
    const mask=o.name.includes('carrier')?8:o.name.includes('escort')?16:id[name]
    mesh(p.array,idx,mask)
    locations[key]=[verts,p.count];keys.push(key)
    const point=i=>[p.getX(i),p.getY(i),p.getZ(i)]
    const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
    // The assemblers all emit one unshared set of vertices per panel or
    // end cap. The station sorts indices by material after emission.
    const used=new Uint8Array(p.count)
    for(let i=0;i<idx.length;i+=3){
      const j=idx[i],tri=idx[i+3]!==j+2||idx[i+4]!==j+3||idx[i+5]!==j
      if(idx[i+1]!==j+1||idx[i+2]!==j+2||used[j])throw Error('Panel layout '+key)
      if(!tri)i+=3
      const n=tri?3:4
      used.fill(1,j,j+n)
      const mat=f?.getW(j),a=point(j),b=point(j+1),c=point(j+2),d=tri?c:point(j+3)
      if(name==='blackpine'&&[3,4,9,10,13,14].includes(mat))continue
      // The inside of the canvas faces the player. Most of the other
      // shells are closed by a second, oppositely wound surface.
      const reverse=mask===8&&mat===12
      const job={at:verts+j,n,mask,reverse,points:[a,b,c,d]}
      if(name==='rig'&&(a[1]<-1.1||a[1]>10)||name==='blackpine'&&(Math.abs(a[0])>22||Math.abs(a[2])>28))continue
      const w=length(a,b),h=length(a,d)
      if(!tri&&Math.min(w,h)>.03&&w*h>(mask>4?.021:.094)){
        // Denser in the bed of the truck, lower on high steel and long
        // perimeter walls. Reserve a gutter even with linear filtering.
        const density=mask>4?35:name==='metro'?13:name==='rig'?15:11
        const cap=mask>4?222:156
        job.w=Math.max(3,Math.min(cap,Math.ceil(w*density)+1))
        job.h=Math.max(3,Math.min(cap,Math.ceil(h*density)+1))
        atlas.push(job)
      }else flat.push(job)
    }
    if(!used.every(Boolean))throw Error('Unused vertices '+key)
    verts+=p.count
  }
  for(const [i,{mesh:o,items}] of floor.scenery.batches.entries()){
    const ids=items.flatMap(item=>Array.from(item.high))
    mesh(o.geometry.attributes.position.array,ids,name==='blackpine'&&i===0?8:id[name])
  }
}
// The moving trucks and their local equipment see a ground plane. Leave
// the road's moving shadows to the analytic falloff in passLight.js.
mesh(new Float32Array([-9,0,-3,4,0,-3,4,0,29,-9,0,29]),[0,1,2,2,3,0],8|16)
let x=0,y=8,band=0
for(const tile of atlas.sort((a,b)=>b.h-a.h||b.w-a.w)){
  const w=tile.w+2,h=tile.h+2
  if(x+w>width){x=0;y+=band;band=0}
  tile.x=x+1;tile.y=y+1
  x+=w;band=Math.max(h,band)
}
const height=Math.ceil((y+band)/8)*8
console.log(verts,'vertices,',keys.length,'meshes,',atlas.length,'panels,',flat.length,'small faces,',width,'x',height)
if(height>4096)throw Error('Atlas too large')
if(process.argv.includes('--layout'))process.exit(0)
const jobs=[...atlas,...flat]
const tasks=new Float32Array(20*jobs.length)
jobs.forEach(({at,n,x=0,y=0,w=0,h=0,mask,reverse,points},i)=>{
  tasks.set([at,n,x,y,w,h,mask,+reverse,...points.flat()],20*i)
})
const dir=mkdtempSync(join(tmpdir(),'site-shade-'))
try{
  const header=new Uint32Array([width,height,geometry.length/3,jobs.length,verts])
  const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  write(dir+'/scene',Buffer.concat([header,...geometry,tasks].map(bytes)))
  execFileSync('g++',['-std=c++17','-O3','-fopenmp','tools/site-light.cpp','-lembree4','-o',dir+'/bake'],{stdio:'inherit'})
  execFileSync(dir+'/bake',[dir+'/scene',dir+'/raw',process.argv.includes('--quick')?'12':'96'],{
    stdio:'inherit',env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'5'}
  })
  const raw=read(dir+'/raw')
  const pixels=raw.subarray(0,width*height),color=raw.subarray(pixels.length)
  if(color.length!==verts)throw Error('Contact buffer truncated')
  const uv=new Uint16Array(verts*2)
  const set=(i,x,y)=>{
    uv[i*2]=Math.round((x+.5)*65535/width)
    uv[i*2+1]=Math.round((y+.5)*65535/height)
  }
  // One continuous ramp doubles as a vertex colour for small fittings.
  // It interpolates correctly across faces without a second shader.
  for(let i=0;i<verts;i++)set(i,8+color[i],3)
  for(const {at,x,y,w,h} of atlas){
    set(at,x,y);set(at+1,x+w-1,y);set(at+2,x+w-1,y+h-1);set(at+3,x,y+h-1)
  }
  const records=Buffer.from(JSON.stringify(locations)),start=Buffer.alloc(4)
  start.writeUInt32LE(records.length)
  const packed=Buffer.concat([start,records,Buffer.alloc(records.length%2),bytes(uv)])
  const img=await sharp(pixels,{raw:{width,height,channels:1}}).webp({quality:87,effort:5}).toBuffer()
  write('assets/scenery/site-shade.webp',img)
  write('assets/scenery/site-uv.bin',packed)
  console.log('WebP',img.length,'packed UVs',deflateSync(packed).length)
}finally{rmSync(dir,{recursive:true,force:true})}
