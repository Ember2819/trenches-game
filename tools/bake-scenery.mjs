// Offline only. node tools/bake-scenery.mjs after tools/scenery-fetch.py.
// A single material covers every prop. The two detail levels use the same
// vertices and UVs, so a batch can change its index range without uploading.
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { deflateSync } from 'node:zlib'
import { cache, source, T } from './scenery-source.mjs'
const require=createRequire(join(cache,'package.json'))
const sharp=require('sharp')
const {MeshoptSimplifier:S,MeshoptTangents:Tan,MeshoptEncoder:Enc}=require('meshoptimizer')
await Promise.all([S.ready,Tan.ready,Enc.ready])
sharp.cache(false)
const assets=new URL('../assets/scenery/',import.meta.url)
mkdirSync(assets,{recursive:true})
const spec=JSON.parse(read(new URL('scenery.json',import.meta.url)))
const models=[],tiles=new Map(),header={},chunks=[]
const round=x=>+x.toFixed(6),unit=x=>Math.max(0,Math.min(1,x))
// Error in position, surface orientation and UV must all stay small. On the
// second pass reduce seam costs so thin tubes can still lose radial segments.
function reduce(idx,pos,attr,goal,far=false){
  if(idx.length<=goal*3)return idx
  const weight=far?[.016,.016,.016,.036,.036]:[.062,.062,.062,.136,.136]
  return S.simplifyWithAttributes(idx,pos,3,attr,5,weight,null,goal*3,far?.21:.066,
      ['Permissive','Prune','RegularizeLight'])[0]
}
function simplify(part,budget){
  const {positions:pos,idx,normals:norm,uv}=part,N=pos.length/3
  const attr=new Float32Array(N*5)
  for(let i=0;i<N;i++){
    attr[i*5]=norm[3*i];attr[i*5+1]=norm[3*i+1];attr[i*5+2]=norm[3*i+2]
    attr[i*5+3]=uv[i*2];attr[i*5+4]=uv[i*2+1]
  }
  const near=reduce(idx,pos,attr,budget)
  if(near.length===0)return
  const far=reduce(near,pos,attr,Math.max(8,Math.round(budget*.186)),true).slice()
  const [remap,count]=Enc.reorderMesh(near,true,false)
  for(let i=0;i<far.length;i++)far[i]=remap[far[i]]
  const p=new Float32Array(count*3),n=new Float32Array(count*3),t=new Float32Array(count*2)
  for(let i=0;i<remap.length;i++){
    const j=remap[i]
    if(j>=count)continue
    for(let a=0;a<3;a++){p[3*j+a]=pos[3*i+a];n[3*j+a]=norm[3*i+a]}
    t[2*j]=uv[2*i];t[2*j+1]=uv[2*i+1]
  }
  const corners=Tan.generateTangents(near,p,3,n,3,t,2)
  const tangent=new Float32Array(count*4)
  for(let i=0;i<near.length;i++)for(let a=0;a<4;a++)tangent[4*near[i]+a]=corners[i*4+a]
  if(far.some(i=>i>=count))throw Error('Inconsistent reduction')
  return {p,n,t,tangent,near,far:far.length?far:near,count}
}
for(const [id,cfg] of Object.entries(spec)){
  const {parts,size,count,bounds}=source(id,cfg.select,cfg.skip)
  const m={name:cfg.name,size:size.map(round),origin:bounds.min.toArray(),parts:[],nv:0,nf:0,lf:0}
  for(const part of parts){
    // A few exports place whole UV islands in the next 0..1 repeat.
    // Bring these back before computing tangents and simplifying seams.
    if(cfg.wrap)for(let i=0;i<part.uv.length;i++)part.uv[i]-=Math.floor(part.uv[i])
    const geo=simplify(part,Math.max(22,Math.round(cfg.faces*part.idx.length/3/count)))
    if(!geo)continue
    if(!tiles.has(part.base)){
      const {base,normal,arm,metal,factor,strength}=part
      tiles.set(base,{base,normal,arm,metal,factor,strength,edge:cfg.tile})
    }
    geo.tile=tiles.get(part.base)
    m.parts.push(geo);m.nv+=geo.count;m.nf+=geo.near.length;m.lf+=geo.far.length
  }
  console.log(m.name,count,'→',m.nf/3,'/',m.lf/3,'triangles,',m.nv,'vertices')
  if(!m.nv||m.nv>65535||!m.size.every(s=>s>0))throw Error(id)
  models.push(m)
}
// Pack square material tiles on a 64-pixel grid. Include guard pixels on
// every edge for bilinear filtering and the first three mip levels.
// Fill the lowest valley with the largest tile that fits. Trying nearby
// widths keeps the two atlases small without shrinking any source tile.
function fit(cols){
  const pending=[...tiles.values()].sort((a,b)=>b.edge-a.edge)
  if(pending[0].edge>cols*64)return null
  const tops=new Int32Array(cols),layout=[]
  while(pending.length){
    const y=Math.min(...tops),l=tops.indexOf(y)
    let r=l+1
    while(r<cols&&tops[r]===y)r++
    const j=pending.findIndex(t=>t.edge<=(r-l)*64)
    if(j<0){tops.fill(Math.min(tops[l-1]??Infinity,tops[r]??Infinity),l,r);continue}
    const t=pending.splice(j,1)[0],w=t.edge/64
    tops.fill(y+w,l,l+w)
    layout.push({t,x:l,y})
  }
  const rows=Math.max(...tops)
  return {cols,rows,layout,area:cols*rows}
}
const pad=8
for(const {edge} of tiles.values())if(!edge||edge%64)throw Error('Tile size must use 64-pixel units')
const best=Array.from({length:32},(_,i)=>fit(i+33)).filter(v=>v&&v.rows<=64)
  .sort((a,b)=>a.area-b.area||Math.abs(a.cols-a.rows)-Math.abs(b.cols-b.rows))[0]
if(!best)throw Error('Scenery requires more than one atlas')
for(const {t,x,y} of best.layout){t.x=x*64;t.y=y*64;t.res=t.edge-pad*2}
const width=64*best.cols,height=64*best.rows
console.log(tiles.size,'tiles in',width,'x',height)
function image(w,h,channels=3){return {width:w,height:h,channels}}
const color=Buffer.alloc(3*width*height),relief=Buffer.alloc(color.length)
async function rgb(file,n){
  return sharp(file).resize(n,n,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
}
for(const t of tiles.values()){
  const n=t.res
  const [a,r,m]=await Promise.all([rgb(t.base,n),rgb(t.normal,n),rgb(t.arm,n)])
  for(let j=-pad;j<n+pad;j++)for(let i=-pad;i<n+pad;i++){
    const k=3*(Math.min(n-1,Math.max(0,i))+n*Math.min(n-1,Math.max(0,j)))
    const q=3*(t.x+pad+i+width*(t.y+pad+j))
    // Keep authored cavity occlusion, but leave the occluded parts readable
    // under a flashlight. The blue channel stores smoothness and metal response.
    const ao=Math.sqrt(.18+.82*m[k]/255)
    for(let c=0;c<3;c++)color[q+c]=Math.round(a[k+c]*ao*Math.sqrt(t.factor[c]))
    for(let c=0;c<2;c++)relief[q+c]=Math.round(255*unit(.5+(r[k+c]/255-.5)*t.strength))
    relief[q+2]=Math.round(255*unit((1-m[k+1]/255)*.79+.33*t.metal*m[k+2]/255))
  }
}
const encode=(pixels,w,h,quality,channels=3)=>sharp(pixels,{raw:image(w,h,channels)})
  .webp({quality,effort:5,smartSubsample:true}).toBuffer()
const diffuse=encode(color,width,height,86),surface=encode(relief,width,height,80)
const tileSize=128,shadeWidth=tileSize*8,shadeHeight=tileSize*Math.ceil(models.length/4)
const shade=Buffer.alloc(shadeWidth*shadeHeight)
// Project the underside onto the floor. A tight penumbra at feet and wheels
// and a broader patch below a raised chassis survive independently at runtime.
async function footprint(m,i,back=false){
  const ay=back?2:1,az=3-ay,w=m.size[0],h=m.size[ay],d=m.size[az]
  const N=tileSize*2,border=Math.max(w,d)*.29,W=w+2*border,D=d+2*border
  const ground=new Float32Array(N*N).fill(Infinity),min=m.origin
  for(const {near,p,count} of m.parts){
    const x=[],y=[],z=[]
    for(let k=0;k<count;k++){
      x.push((p[k*3]-min[0]+border)*N/W-.5)
      y.push((p[k*3+ay]-min[ay])/Math.min(h,.92*Math.max(w,d)))
      z.push((p[k*3+az]-min[az]+border)*N/D-.5)
    }
    for(let k=0;k<near.length;k+=3){
      const a=near[k],b=near[k+1],c=near[k+2],x0=x[a],z0=z[a]
      const bx=x[b]-x0,bz=z[b]-z0,cx=x[c]-x0,cz=z[c]-z0,det=bx*cz-cx*bz
      if(Math.abs(det)<1e-8)continue
      const l=Math.ceil(Math.min(x0,x[b],x[c])),r=Math.floor(Math.max(x0,x[b],x[c]))
      const t=Math.ceil(Math.min(z0,z[b],z[c])),u=Math.floor(Math.max(z0,z[b],z[c]))
      for(let j=t;j<=u;j++)for(let f=l;f<=r;f++){
        const s=((f-x0)*cz-(j-z0)*cx)/det,v=(bx*(j-z0)-bz*(f-x0))/det
        if(s<0||v<0||s+v>1)continue
        const at=f+j*N
        ground[at]=Math.min(ground[at],y[a]*(1-s-v)+y[b]*s+y[c]*v)
      }
    }
  }
  const sx=i%8*tileSize,sy=Math.floor(i/8)*tileSize
  // Convolve the thin contact and the wider occlusion separately. A set
  // of grazing samples keeps light from leaking out beneath thin frames.
  for(const [sigma,power,falloff] of [[.87,95,12],[3.4,80,2.74],[8,92,.54],[11,42,.73]]){
    const v=Buffer.alloc(N*N)
    for(let j=0;j<v.length;j++){
      const height=ground[j]
      if(!Number.isFinite(height))continue
      const opacity=Math.round(power*Math.exp(-height*falloff))
      const extent=Math.min(31,Math.round(height*sigma*5))
      if(!extent){v[j]=Math.max(v[j],opacity);continue}
      for(const offset of [-extent,0,extent]){
        const center=j+offset*N
        for(let q=center-extent;q<=center+extent;q++)v[q]=Math.max(v[q],opacity)
      }
    }
    const plane=await sharp(v,{raw:image(N,N,1)}).resize(tileSize,tileSize).greyscale().blur(sigma).raw().toBuffer()
    for(let j=0;j<tileSize;j++)for(let k=0;k<tileSize;k++){
      const e=sx+k+shadeWidth*(sy+j)
      const fade=Math.min(1,Math.min(j,k,tileSize-1-j,tileSize-1-k)*.167)
      shade[e]=Math.min(255,shade[e]+Math.round(fade*plane[k+j*tileSize]))
    }
  }
  return [round(W),round(D),sx/shadeWidth,round(sy/shadeHeight),tileSize/shadeWidth,round(tileSize/shadeHeight)]
}
for(const [i,m] of models.entries()){
  const {nv,nf,lf,size,origin}=m
  const bytes=Buffer.alloc(nv*18+2*(nf+lf))
  const idx=new Uint16Array(bytes.buffer,bytes.byteOffset+nv*18,nf+lf)
  let base=0,k=0,j=nf
  const tint=[0,0,0]
  for(const {p,n,t,tangent,near,far,count,tile} of m.parts){
    for(let v=0;v<count;v++){
      const off=(v+base)*18
      for(let a=0;a<3;a++){
        const h=(p[v*3+a]-origin[a])/size[a]
        bytes.writeUInt16LE(Math.round(unit(h)*65535),off+2*a)
        bytes.writeInt8(Math.round(n[v*3+a]*127),off+10+a)
        bytes.writeInt8(Math.round(tangent[v*4+a]*127),off+13+a)
      }
      const u=tile.x+pad+.5+unit(t[2*v])*(tile.res-1)
      const w=tile.y+pad+.5+unit(t[2*v+1])*(tile.res-1)
      const texel=3*(Math.floor(u)+width*Math.floor(w))
      for(let c=0;c<3;c++)tint[c]+=(color[texel+c]/255)**2
      bytes.writeUInt16LE(Math.round(u*65535/width),off+6)
      bytes.writeUInt16LE(Math.round(w*65535/height),off+8)
      bytes.writeInt8(tangent[v*4+3]<0?-127:127,off+16)
    }
    for(const v of near)idx[k++]=base+v
    for(const v of far)idx[j++]=base+v
    base+=count
  }
  if(idx.some(index=>index>=nv)||base!==nv||k!==nf||j!==nf+lf)throw Error(m.name)
  header[m.name]={size,nv,nf,lf,tint:tint.map(v=>round(v/nv)),
    shadow:await footprint(m,2*i),back:await footprint(m,2*i+1,true)}
  chunks.push(bytes)
}
const json=Buffer.from(JSON.stringify(header)),prefix=Buffer.alloc(4+json.length+(json.length%2))
prefix.writeUInt32LE(json.length)
json.copy(prefix,4)
const mesh=Buffer.concat([prefix,...chunks])
const baked={'models.bin':mesh,'color.webp':await diffuse,'surface.webp':await surface,
  'shadow.webp':await encode(shade,shadeWidth,shadeHeight,90,1)}
for(const [file,buf] of Object.entries(baked)){
  console.log(file,buf.length,'bytes',buf===mesh?deflateSync(buf).length+' compressed':'')
  write(new URL(file,assets),buf)
}
