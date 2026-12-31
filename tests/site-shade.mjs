// Rebuild every receiver without WebGL. A stale batch would use neutral
// lighting in game, but must be caught here before releasing art.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {buildArena} from '../tools/arena-models.mjs'
import {T} from '../tools/scenery-source.mjs'
const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const source=name=>read('src/'+name).toString().replace(/\/\*@@include\((.*?)\)\*\//g,(_,file)=>source(file))
const warnings=[]
const {siteKey,siteShading,siteReceiver}=new Function('THREE','console',source('siteShade.js')+
  ';return {siteKey,siteShading,siteReceiver}')(T,{warn:(...args)=>warnings.push(args)})
const bytes=read('assets/scenery/site-uv.bin')
const size=bytes.readUInt32LE(0),table=JSON.parse(bytes.subarray(4,size+4))
const attach=siteShading(bytes)
let count=0,example
for(const site of ['metro','rig','blackpine']){
  const {world:{slices}}=buildArena(site)
  attach(slices)
  assert.deepEqual(warnings,[],'Baked data out of date. Run node tools/bake-site-light.mjs')
  for(const m of slices.filter(siteReceiver)){
    const g=m.geometry,uv=g.attributes.siteUV,key=siteKey(m)
    const record=table[key]
    assert.equal(record[0],count,key)
    assert.equal(record[1],g.attributes.position.count,key)
    assert.equal(uv.count,record[1])
    assert.ok(uv.normalized&&uv.array.buffer===bytes.buffer,key)
    assert.ok(uv.array.every(x=>x!==0),key)
    count+=uv.count;delete table[key];example=m
  }
}
assert.equal(4+size+size%2+count*4,bytes.length)
assert.deepEqual(table,{})
// Renaming or replacing a batch cannot accidentally bind a neighbour's UVs.
example.name+=' changed'
attach([example])
assert.equal(warnings.length,1)
assert.ok(example.geometry.attributes.siteUV.array.every(x=>x===0))
console.log(count,'vertices use the current contact bake and its neutral fallback works')
