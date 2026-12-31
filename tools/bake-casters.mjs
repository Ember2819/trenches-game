import {readFileSync,writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
const {MeshoptSimplifier:s}=await import(process.env.MESHOPT_PATH||'meshoptimizer')
await s.ready
const inputs=JSON.parse(readFileSync(0,'utf8')),blocks=[]
let before=0,reduced=0
for(const {v,idx,close,name,skin,id} of inputs){
  const xyz=new Float32Array(Uint8Array.from(Buffer.from(v,'base64')).buffer)
  const indices=new Uint32Array(Uint8Array.from(Buffer.from(idx,'base64')).buffer)
  const welded=s.generatePositionRemap(xyz,3)
  const source=indices.map(i=>welded[i])
  const ratio=close?(skin?.265:.21):(skin?.094:.11)
  const target=Math.max(216,3*Math.floor(source.length*ratio/3))
  const error=close?(skin?.006:.004):.023
  let [low,err]=s.simplify(source,xyz,3,target,error,['Permissive','Prune'])
  if(low.length>target*1.6&&!close){
    const [fast,bound]=s.simplifySloppy(source,xyz,3,null,target,.041)
    if(fast.length>120&&fast.length<low.length&&bound<.04){low=fast;err=bound}
  }
  if(low.length>indices.length*.83||low.length<72)continue
  const small=Uint16Array.from(low)
  const header=new Uint32Array([id,indices.length,low.length])
  blocks.push(Buffer.from(header.buffer),Buffer.from(small.buffer))
  console.log(close?'kit':'body',name||'part',indices.length/3,low.length/3,+err.toFixed(5))
  before+=indices.length/3;reduced+=low.length/3
}
const compressed=deflateSync(Buffer.concat(blocks),{level:9})
writeFileSync('assets/casters.bin',compressed)
console.log('Depth only',before,'to',reduced,'triangles across all unique models.',compressed.length,'bytes.')
