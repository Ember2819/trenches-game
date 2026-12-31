// Exercise the geometry warmup independently of the expensive first draw.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../tools/scenery-source.mjs'
const source=readFileSync(new URL('../src/preload.js',import.meta.url),'utf8')
const prime=new Function('THREE','scene','weapons','map','mode',
  'const RESCUE=0;'+source+';return primeDeployment()')
const scene=new T.Scene(),gear=new T.Scene()
function tree(name,where,hot,world=false){
  const group=new T.Group()
  group.name=name
  group.userData.locationRoot=world
  group.visible=hot
  const part=new T.Group()
  part.visible=false
  group.add(part)
  where.add(group)
  return group
}
const levels=Array.from({length:5},(_,i)=>tree('district-'+i,scene,false))
const district=tree('district',scene,false)
const maps=['Metro','Rig','Cape','Pass','Ashline'].map((n,i)=>tree(n,scene,!i,true))
const effects=tree('effects',scene,false),gun=tree('rifle',gear,false)
const initial=scene.children.slice()
for(const mode of [10,0,4,8,3]){
  for(const [i,group] of maps.entries())group.visible=mode===10&&!i||mode===8&&i===2
  levels[0].visible=district.visible=mode===0||mode===4
  const before=[]
  for(const s of [scene,gear])s.traverse(n=>before.push([n,n.visible,n.frustumCulled,n.parent]))
  const {view,restore}=prime(T,scene,gear,{district,storeys:levels},mode)
  assert.equal(view.children.filter(t=>t.userData.locationRoot).length,+(mode===10||mode===8))
  assert.equal(view.children.filter(t=>levels.includes(t)).length,mode===0?5:+(mode===4))
  assert.equal(view.children.includes(district),mode===0||mode===4)
  for(const group of maps)assert.equal(group.visible,view.children.includes(group))
  for(const n of [...view.children,gun]){
    assert(n.visible&&n.children[0].visible)
    assert(!n.frustumCulled&&!n.children[0].frustumCulled)
  }
  assert(view.children.includes(effects))
  restore()
  for(const [node,visible,frustum,parent] of before){
    assert.equal(node.visible,visible)
    assert.equal(node.frustumCulled,frustum)
    assert.equal(node.parent,parent)
  }
  assert(scene.children.every((n,i)=>n===initial[i]))
}
console.log('5 warmup selections passed. Hidden locations skipped and visibility, culling, order and parents preserved.')
