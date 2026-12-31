// Pack three tileable relief masks from albedo, occlusion and tangent
// normals. Sunlight in the world still shades terrain at the mesh scale.
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cache} from './scenery-source.mjs'

const sharp=createRequire(join(cache,'package.json'))('sharp')
const width=1024,height=width
const data=new Uint8ClampedArray(width*height*3)
const read=(id,name)=>sharp(join(cache,id,name+'.jpg')).resize(width,height).toColourspace('srgb').raw().toBuffer()
for(const [channel,id,base,ao,lift,gain] of [
  [0,'cliff_side',82.5,245,118,1.45],
  [1,'damp_beach_sand_02',85,239,127,2.83],
  [2,'concrete_debris',134,163,130,1.47]
]){
  const [albedo,mask,normals]=await Promise.all(['Diffuse','arm','nor_gl'].map(x=>read(id,x)))
  for(let i=0;i<data.length;i+=3){
    data[i+channel]=130+(albedo[i+1]-base)*gain+.5*(mask[i]-ao)
      +.53*(normals[i+1]-lift)-.28*(normals[i]-128)
  }
}
const dest=fileURLToPath(new URL('../assets/scenery/terrain.webp',import.meta.url))
const info=await sharp(data,{raw:{width,height,channels:3}}).webp({quality:89,smartSubsample:true,effort:5}).toFile(dest)
console.log(info.size,'bytes')
