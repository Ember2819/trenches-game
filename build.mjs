import { readFileSync as read,writeFileSync as write,copyFileSync as copy,mkdirSync,readdirSync,unlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { receiver } from './tools/receiver.mjs'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const txt=f=>read(f,'utf8')
const notices=['CREDITS.md','assets/three-LICENSE.txt','assets/anton-LICENSE.txt','assets/ibm-plex-mono-LICENSE.txt'].map(txt).join('\n\n')
// Nested source fragments keep access to their enclosing function's helpers.
const code=file=>file.endsWith('.js')?txt('src/'+file)
  .replace(/^[ \t]*\/\/.*\n/gm,'').replace(/^[ \t]{4,}/gm,'  '):txt('src/'+file)
const source=file=>code(file).replace(/\/\*@@include\((.*?)\)\*\//g,(_,child)=>source(child))
// Record the binary once. Offline offsets use base64 characters, hosted
// offsets use bytes. Each .slice() owns a buffer for audio and mesh decoders.
const blocks=[]
function embed(bytes,file=''){
  const block=blocks.length
  const group=file.startsWith('scenery/')?'scenery':file.endsWith('.ogg')?'audio':'core'
  blocks.push({bytes,group})
  return `@@block(${block})`
}
const streams=[]
const rawPacks=new Set(['character-lod.bin','armory.bin','ash-light.bin','scenery/models.bin','scenery/site-uv.bin',
  'hands/glove.bin','hands/sleeve.bin','outfits/shade.bin','outfits/civilian.bin','outfits/grips.bin'])
function asset(file){
  const bytes=read('assets/'+file)
  if(!file.endsWith('.rig')&&!rawPacks.has(file))return embed(bytes,file)
  const index=streams.length
  streams.push(embed(deflateSync(bytes),file))
  return `modelPacks[${index}]`
}
const frame=source('frame.html').replace(/@@include\((.*?)\)/g,(_,file)=>source(file))
  .replace('@@icon',()=>read('icon.svg').toString('base64'))
  .replace("'@@receiver'",()=>embed(receiver(read('assets/kit/parts.bin'))))
  .replace(/'@@asset\((.*?)\)'/g,(_,file)=>asset(file))
  .replace('@@streams',()=>streams.join(','))
  .replace(/@@asset\((.*?)\)/g,(_,file)=>read('assets/'+file).toString('base64'))
  .replace('@@credits',()=>notices)
const script='<script src="../three.min.js"></script>'
const standalone=html=>html.replace(script,()=>'<script>'+txt('assets/three.min.js')+'</script>')
function assemble(dir){
  const groups=[],slices=[],files=[],preload=[]
  for(const {bytes,group} of blocks){
    const name=dir?group:'inline'
    let pack=groups.find(item=>item.name===name)
    if(!pack){
      pack={name,index:groups.length,parts:[],end:0}
      groups.push(pack)
    }
    const piece=dir?bytes:bytes.toString('base64'),start=pack.end
    pack.end+=piece.length
    pack.parts.push(piece)
    slices.push(`packedAssets${dir?'['+pack.index+']':''}.slice(${start},${pack.end})`)
  }
  if(dir){
    for(const {name,parts,end} of groups){
      const bytes=Buffer.concat(parts)
      if(end>25*1024**2)throw Error(name+' pack exceeds the static file limit')
      const id=createHash('sha256').update(bytes).digest('hex').slice(0,16)
      const url=`/packs/${name}-${id}.bin`
      write(dir+url,bytes)
      files.push(url+':'+end)
      preload.push(`<link rel="preload" as="fetch" crossorigin href="${url}">`)
    }
    for(const name of readdirSync(dir+'/packs')){
      if(/^(audio|core|scenery)-[a-f0-9]{16}\.bin$/.test(name)&&!files.some(f=>f.startsWith('/packs/'+name+':')))
        unlinkSync(dir+'/packs/'+name)
    }
  }
  return frame.replace(/@@block\((\d+)\)/g,(_,i)=>slices[i]).replace('@@preload',()=>preload.join('\n'))
    .replace('@@packed',()=>dir?'data-files="'+files.join(' ')+'"':'data-packed="'+groups[0].parts.join('')+'"')
}
const template=assemble()
const output=process.argv.find(arg=>arg.startsWith('--output='))?.slice(9)
write(output||'index.html',standalone(template))
if(process.argv.includes('--online')){
  const dir='online/public'
  mkdirSync(dir+'/packs',{recursive:true})
  const build=Math.floor(Date.now()/1000)
  write(dir+'/index.html',standalone(assemble(dir)).replace('<html lang="en">',`<html lang="en" data-online="${build}">`)
    .replaceAll('LAN CO-OP','MULTIPLAYER'))
  copy('icon.svg',dir+'/icon.svg')
  copy('online/_headers',dir+'/_headers')
}
if(process.argv.includes('--install')) {
  const dir=homedir()+'/Games/vibes/trenches'
  mkdirSync(dir,{recursive:true})
  write(dir+'/index.html',template)
  copy('assets/three.min.js',dir+'/../three.min.js')
  copy('icon.svg',dir+'/icon.svg')
}
