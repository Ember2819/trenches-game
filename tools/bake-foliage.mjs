// Rasterize the actual foliage meshes from two directions. The first
// pass builds a sun-depth map, the second preserves the glTF cutouts,
// self-shadow and leaf color. No large tree meshes are shipped.
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cache,source} from './scenery-source.mjs'

const sharp=createRequire(join(cache,'package.json'))('sharp')
const {plants}=JSON.parse(readFileSync(new URL('scenery-nature.json',import.meta.url)))
const width=2048,height=1536,atlas=new Uint8ClampedArray(width*height*4)
const min=Math.min,max=Math.max,floor=Math.floor,ceil=Math.ceil
const read=(path,mono=false)=>{
  const t=sharp(path).resize(1024,1024)
  return (mono?t.greyscale():t.toColourspace('srgb')).removeAlpha().raw().toBuffer()
}
const sun=1024
async function card(id,variant,angle,X,Y,W,H){
  const {parts,bounds,count,size}=source(id,variant)
  const cos=Math.cos(angle),sin=Math.sin(angle),mask=plants[id]
  const alpha=mask&&await read(join(cache,id,'alpha.png'),true)
  const samples=3,w=W*samples,h=H*samples,center=bounds.getCenter(bounds.min.clone())
  let r=0
  for(const p of parts){
    const name=basename(p.base)
    p.mask=mask&&(mask==='Alpha'||name.includes('_'+mask.split('_')[0]+'_diff'))?alpha:null
    p.color=await read(p.base)
    p.ao=p.arm&&await read(p.arm)
    const a=p.positions,n=p.normals
    for(let i=0;i<a.length;i+=3){
      const x=a[i]-center.x,y=a[i+1]-bounds.min.y,z=a[i+2]-center.z
      a[i]=cos*x+sin*z;a[i+1]=y;a[i+2]=cos*z-sin*x
      r=max(r,Math.abs(a[i]))
      const light=-.29*(n[i]*cos+n[i+2]*sin)+.84*n[i+1]+.454*(n[i+2]*cos-n[i]*sin)
      n[i]=p.mask?.12+.88*Math.abs(light):max(0,light)
    }
  }
  const sx=(w-18)/(r*2),sy=(h-18)/size[1]
  const scale=(sun-6)/(Math.hypot(size[0],size[2])+size[1]*.56)
  const mid=sun*.5,dy=size[1]*.5,bias=Math.max(...size)*.004
  const shadow=new Float32Array(sun*sun).fill(-Infinity)
  const depths=new Float32Array(w*h).fill(-Infinity),pixels=new Uint8ClampedArray(w*h*4)
  function raster(p,light){
    const {positions:a,normals:n,uv,idx,mask:alpha,color,ao,factor}=p
    const stride=light?sun:w,B=light?sun:h
    const depth=light?shadow:depths
    const coords=new Float32Array(a.length)
    for(let i=0;i<a.length;i+=3){
      coords[i]=light?mid+scale*(a[i]+.345*(a[i+1]-dy)):w*.5+sx*a[i]
      coords[i+1]=light?mid+scale*(a[i+2]-.54*(a[i+1]-dy)):h-9-sy*a[i+1]
      coords[i+2]=light?a[i+1]:a[i+2]
    }
    for(let f=0;f<idx.length;f+=3){
      const A=idx[f],B1=idx[f+1],C=idx[f+2],i=3*A,j=3*B1,k=3*C
      const x=coords[i],y=coords[i+1],x1=coords[j],y1=coords[j+1],x2=coords[k],y2=coords[k+1]
      const x0=max(0,ceil(min(x,x1,x2)-.5)),xe=min(stride-1,floor(max(x,x1,x2)-.5))
      if(x0>xe)continue
      const y0=max(0,ceil(min(y,y1,y2)-.5)),ye=min(B-1,floor(max(y,y1,y2)-.5))
      if(y0>ye)continue
      const bx=x1-x,cx=x2-x,by=y1-y,cy=y2-y,det=bx*cy-by*cx
      if(Math.abs(det)<.00001)continue
      const inv=1/det
      for(let Y=y0;Y<=ye;Y++)for(let X=x0;X<=xe;X++){
        const u=X+.5-x,v=Y+.5-y,b=(u*cy-v*cx)*inv,c=(v*bx-u*by)*inv,d=1-b-c
        if(b<0||c<0||d<0)continue
        const s=X+Y*stride,z=d*coords[i+2]+b*coords[j+2]+c*coords[k+2]
        if(z<depth[s])continue
        const tx=floor(1024*(uv[2*A]*d+uv[2*B1]*b+uv[2*C]*c))&1023
        const ty=floor(1024*(uv[2*A+1]*d+uv[2*B1+1]*b+uv[2*C+1]*c))&1023
        const tex=ty*1024+tx
        if(alpha&&alpha[tex]<91)continue
        depth[s]=z
        if(light)continue
        const worldX=(X+.5-w*.5)/sx,worldY=(h-9-Y-.5)/sy
        const l=floor(mid+scale*(worldX+.345*(worldY-dy)))+sun*floor(mid+scale*(z-.54*(worldY-dy)))
        const direct=worldY+bias>=shadow[l]?1:.19
        const normal=d*n[i]+b*n[j]+c*n[k]
        const occ=ao?.69+.31*ao[3*tex]/255:1
        const brightness=occ*(.63+.19*worldY/size[1]+.65*normal*direct)
        for(let k=0;k<3;k++)pixels[4*s+k]=brightness*color[3*tex+k]*Math.sqrt(factor[k])
        pixels[4*s+3]=255
      }
    }
  }
  for(const p of parts)raster(p,true)
  for(const p of parts)raster(p,false)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let red=0,green=0,blue=0,total=0
    for(let v=0;v<samples;v++)for(let u=0;u<samples;u++){
      const at=4*((y*samples+v)*w+x*samples+u)
      if(!pixels[at+3])continue
      red+=pixels[at];green+=pixels[at+1];blue+=pixels[at+2];total++
    }
    if(!total)continue
    const i=4*((y+Y)*width+x+X)
    atlas[i]=red/total;atlas[i+1]=green/total;atlas[i+2]=blue/total
    // Preserve the thinnest twigs as the hardware generates smaller mips.
    atlas[i+3]=255*(total/(samples*samples))**.64
  }
  console.log(id,variant,count,'triangles, aspect',(2*r/size[1]).toFixed(3))
}
const species=[
  ['fir_tree_01','_a_',-.6,0,0,512,1024],
  ['pine_tree_01','_b_',1.2,512,0,512,1024],
  ['fir_tree_01','_b_',.98,1024,0,512,1024],
  ['pine_tree_01','_a_',-.2,1536,0,512,1024],
  ['island_tree_03','',.9,0,1024,512,512],
  ['wild_rooibos_bush','_a$',-.3,512,1024,512,512],
  ['grass_medium_02','_d$',.8,1024,1024,256,256],
  ['grass_medium_02','_e$',-.7,1280,1024,256,256],
  ['weed_plant_02','_a_',.92,1024,1280,256,256],
  ['dry_branches_medium_01','_a$',1.14,1280,1280,256,256],
  ['island_tree_03','',-1.17,1536,1024,512,512]
]
for(const args of species){
  await card(...args)
  global.gc?.()
}
const dest=fileURLToPath(new URL('../assets/scenery/foliage.webp',import.meta.url))
const info=await sharp(atlas,{raw:{width,height,channels:4}}).webp({quality:86,alphaQuality:75,effort:5,smartSubsample:true}).toFile(dest)
console.log(info.size,'bytes')
