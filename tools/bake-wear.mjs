// Material masks from the photographic plates. Store correlated information
// from several scans in one repeatable sample per shaded fragment.
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cache} from './scenery-source.mjs'
const sharp=createRequire(join(cache,'package.json'))('sharp')
const width=1024,height=width
const read=(id,map='Diffuse')=>sharp(join(cache,id,map+'.jpg')).resize(width,height).toColourspace('srgb').raw().toBuffer()
const [blue,paint,scrape,dust,oxide,stripe]=await Promise.all([
  read('blue_metal_plate'),read('blue_metal_plate','arm'),read('green_metal_rust'),
  read('dirty_concrete'),read('rusty_metal_04'),read('rusty_painted_metal')
])
const out=new Uint8ClampedArray(width*height*3)
for(let i=0;i<out.length;i+=3){
  // The edges of the plate and the fine scratches polish differently.
  out[i]=126+2.45*(blue[i]-41)+.94*(paint[i+1]-73)+.78*(scrape[i]-63)
  out[i+1]=149+(dust[i+1]-131)*1.88
  const rust=(oxide[i]-oxide[i+2]-34)*1.59
  out[i+2]=84+rust+1.04*(109-stripe[i])
}
const dest=fileURLToPath(new URL('../assets/scenery/wear.webp',import.meta.url))
const info=await sharp(out,{raw:{width,height,channels:3}}).webp({quality:88,smartSubsample:true,effort:5}).toFile(dest)
console.log(info.size,'bytes')
