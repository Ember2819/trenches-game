// Pack three real-world surface scans in one repeatable detail texture.
// The green channel carries road grit because WebP preserves it best.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {cache} from './scenery-source.mjs'
const sharp=createRequire(join(cache,'package.json'))('sharp')
const width=1024,height=width,pixels=width*height
const out=new Uint8ClampedArray(pixels*3)
async function pack(id,channel,contrast){
  const [color,normal,arm]=await Promise.all(['Diffuse','nor_gl','arm'].map(kind=>
    sharp(join(cache,id,kind+'.jpg')).resize(width,height).toColourspace('srgb').raw().toBuffer()))
  const grain=i=>{
    const j=i*3
    // Use colour and the relief of the recesses without baking in a
    // colour cast. A steel-grey road or a stained board keeps its tint.
    return .33*color[j]+.52*color[j+1]+.15*color[j+2]+.22*(arm[j]-255)+
      .27*(normal[j]-128)-.33*(normal[j+1]-128)
  }
  let avg=0,variance=0
  for(let i=0;i<pixels;i++)avg+=grain(i)
  avg/=pixels
  for(let i=0;i<pixels;i++)variance+=(grain(i)-avg)**2
  const scale=contrast/Math.sqrt(variance/pixels)
  for(let i=0;i<pixels;i++)out[3*i+channel]=128+scale*(grain(i)-avg)
}
await pack('rough_wood',0,35)
await pack('worn_asphalt',1,32)
await pack('weathered_brown_planks',2,39)
const dest=fileURLToPath(new URL('../assets/scenery/finish.webp',import.meta.url))
const info=await sharp(out,{raw:{width,height,channels:3}}).webp({quality:88,smartSubsample:true,effort:5}).toFile(dest)
console.log('Packed grain, tarmac and battens in',info.size,'bytes')
