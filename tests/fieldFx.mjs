// Node-only integration test against the actual Ashline geometry. The
// skyline canvas can skip painting pixels because no GPU is involved.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.window={}
await import('../assets/three.min.js')
const T=window.THREE
const source=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  .replace(/\/\*@@include\((.*?)\)\*\//g,(_,child)=>source(child))
const canvas=new Proxy({},{get:()=>()=>canvas})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),afterDark={value:0}
let active=true
const build=new Function('THREE','document','decodeWebp','scene','camera','afterDark','isAshline',
  ['path.js','illuminator.js','ashline.js','burnForest.js','fieldEffects.js'].map(source).join('\n')+`
  let map,plan;
  const burstLight={value:new THREE.Vector4(0,0,0,0)};
  return Promise.all([ashlineReady,burnForestReady]).then(()=>{
    const earth=createAshline();
    createBurnForest(earth.root,earth.floor);
    scene.add(earth.root);
    map={floors:[earth.floor]};plan=floorPlan(earth.floor);
    return {fx:createFieldEffects(scene),floor:earth.floor};
  });
  `)
const {fx,floor}=await build(T,{createElement:()=>canvas},async()=>({}),scene,camera,afterDark,()=>active)
const water=scene.getObjectByName('Standing water'),tracks=scene.getObjectByName('Ashline tracks')
const spray=scene.getObjectByName('Ashline spray')
const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'}
water.material.onBeforeCompile(shader)
assert.match(shader.fragmentShader,/crests\[i\]/)
const {crests,wakeCount}=shader.uniforms
const marks=tracks.geometry,air=spray.geometry
const stream=air.attributes.place.data.array,imprints=marks.attributes.position.data.array
const particles=()=>stream.slice(0,air.instanceCount*16)
const tiles=()=>Array.from({length:air.instanceCount},(_,i)=>air.attributes.form.getZ(i))
const heights=()=>Array.from({length:marks.drawRange.count},(_,i)=>marks.attributes.position.getY(i))
const empty=()=>{
  assert.equal(wakeCount.value,0)
  assert.equal(air.instanceCount,0)
  assert.equal(marks.drawRange.count,0)
  assert.ok(!tracks.visible&&!spray.visible)
}
// A flooded corner next to firm ground, both in the northern crossing.
const [wx,wz]=[3,9.7],[mx,mz]=[1.5,9.5],near=()=>camera.position.set(2.2,1.5,10)
near()
assert.equal(floor.surface(wx,wz),'water')
assert.equal(floor.surface(mx,mz),'mud')
fx.reset()
empty()
// Pack and weapon water displacement are independent of boot tracks.
fx.land(wx,wz,false,1)
fx.step(.03)
assert.equal(wakeCount.value,1)
assert.ok(tiles().includes(1)&&tiles().includes(0)&&!tracks.visible,'fall into water')
const heavy=air.instanceCount
fx.reset()
fx.land(wx,wz,true,1)
fx.step(.03)
assert.ok(air.instanceCount>0&&air.instanceCount<heavy&&!tracks.visible,'lighter weapon contact')
fx.reset()
fx.land(mx,mz,false,1)
fx.step(.03)
assert.ok(wakeCount.value===0&&tiles().includes(2)&&!tracks.visible,'mud clods')
fx.reset()
fx.erupt(3.97,1.44,-7.19,1)
fx.step(.04)
const plume=particles()
assert.ok(air.instanceCount>125&&plume.every(Number.isFinite)&&!tracks.visible,'debris on the crest')
fx.step(4)
empty()
fx.reset()
fx.foot(mx,mz)
fx.step(1.8)
fx.erupt(3.97,1.44,-7.19,1)
fx.step(.04)
// Pools can wrap to a different index. The sorted values must still
// agree, independent of footsteps preceding the shot on that client.
assert.deepEqual(particles().sort(),plume.sort())
fx.reset()
empty()
fx.foot(wx,wz,Math.PI,1,1)
fx.step(.03)
assert.ok(tiles().includes(1)&&tiles().includes(0),'drops and fine mist')
assert.ok(!tracks.visible&&spray.visible)
assert.equal(wakeCount.value,1)
const radius=crests.value[2],strength=crests.value[3]
fx.step(.28)
assert.ok(crests.value[2]>radius&&crests.value[3]<strength,'propagating wake')
fx.foot(mx,mz,Math.PI,-1,1)
fx.step(.02)
const wet=marks.attributes.style.getZ(0)
assert.ok(wet>.1&&tracks.visible,'tracked water')
assert.ok(Math.max(...heights())-Math.min(...heights())>.002,'follows relief')
fx.step(19)
empty()
fx.reset()
fx.foot(mx,mz,Math.PI,-1,1)
fx.step(.02)
assert.ok(marks.attributes.style.getZ(0)<wet,'dry after reset')
assert.ok(tiles().includes(2)&&!tiles().includes(1),'mud displaces clods')
let gravel
for(let z=9;z<11&&!gravel;z+=.2)for(let x=-2;x<2;x+=.2){
  if(floor.surface(x,z)==='gravel'){gravel=[x,z];break}
}
assert.ok(gravel)
fx.reset()
fx.foot(...gravel,0,0,1)
fx.step(.02)
assert.ok(tiles().includes(2)&&tiles().includes(0)&&!wakeCount.value,'gravel kicks up dust')
fx.reset()
camera.position.set(1,1.5,1)
assert.equal(floor.surface(1,0),'timber')
fx.foot(1,0,0,1,1)
fx.step(.02)
assert.ok(tracks.visible&&!spray.visible&&Math.min(...heights())>.06,'mark on raised planks')

const [x,z,r]=floor.trees.toSorted((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]))[0]
camera.position.set(x,1.5,z+3)
function bark(hz){
  fx.reset()
  fx.strike(x,1.42,z+.87*r,0,0,-1)
  for(let i=0;i<hz/10;i++)fx.step(1/hz)
  assert.ok(tiles().includes(3)&&tracks.visible,'bark chips and split')
  return particles()
}
const a=bark(60),b=bark(20)
assert.equal(a.length,b.length)
assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.00001),'ballistics and drift across frame rates')
assert.deepEqual(a,bark(60),'replay after reset')
afterDark.value=1
assert.equal(spray.material.uniforms.afterDark.value,1)
assert.equal(tracks.material.uniforms.afterDark.value,1)
fx.reset()
near()
fx.strike(wx,0,wz,0,-.6,-.8)
fx.step(.02)
assert.ok(tiles().includes(1)&&tiles().includes(0)&&wakeCount.value===1)
const travel=Array.from({length:air.instanceCount},(_,i)=>air.attributes.motion.getZ(i))
assert.ok(travel.reduce((a,b)=>a+b,0)<0,'shallow impact carries downrange')
fx.reset()
for(let i=0;i<180;i++){
  fx.foot(wx,wz,0,1,1.5)
  fx.strike(wx,0,wz,0,-1,0)
  fx.foot(mx+.17,mz,0,-1,.95)
  fx.step(.005)
}
assert.ok(wakeCount.value*4<=crests.value.length&&wakeCount.value>1)
assert.ok(air.instanceCount>0&&air.instanceCount*16<=stream.length)
assert.ok(marks.drawRange.count>0&&marks.drawRange.count*8<=imprints.length)
assert.ok(stream.every(Number.isFinite)&&imprints.every(Number.isFinite))
assert.equal(air.attributes.place.data.array,stream)
assert.equal(marks.attributes.position.data.array,imprints)
active=false
fx.reset()
fx.strike(wx,0,wz,0,-1,0)
fx.foot(wx,wz,0,1,1)
fx.step(.01)
empty()
console.log('Ashline contact effects passed')
