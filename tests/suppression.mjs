// Cheap headless regression for fog placement, ownership, sky shader
// inputs and perception. No network or animation loop.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../tools/scenery-source.mjs'
import {buildArena} from '../tools/arena-models.mjs'
const source=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  .replace(/\/\*@@include\((.*?)\)\*\//g,(_,child)=>source(child))
const canvas=new Proxy({},{get:()=>()=>{}})
const create=new Function('THREE','document','floor','theatre',`
  ${source('path.js')}
  const DISTRICT=0,ASHLINE=1,METRO=3,RIG=4,fieldSites=[0,1,3,4],DUEL=6,RESCUE=0,ALONE=5;
  const scene=new THREE.Scene(),sky={material:{uniforms:{stratus:{value:null}}}},afterDark={},burstLight={};
  const chest=()=>1.33,fieldEffects={purge(){jets++}},dischargeSound=()=>{},sampleSeed=i=>0;
  const smoothStep=THREE.MathUtils.smoothstep;
  const plan=floorPlan(floor),map={floors:[floor]},level=0;
  let score=11,mode=10,jets=0;
  const events=[],lan={live:true,guest:false,doAction(...e){events.push(e)}};
  ${source('fixtures.js')}
  ${source('suppression.js')}
  return {scene,plan,lan,events,fx:suppression,get jets(){return jets},
    time(t){score=t},setMode(id){mode=id;suppression.reset()}};
`)
const ash=new Function('THREE',source('path.js')+source('ashPlan.js')+';return ashPlan().floor;')(T)
for(const [id,site] of [[1,'ashline'],[3,'metro'],[4,'rig']]){
  const floor=id===1?ash:buildArena(site).world.floor
  const m=create(T,{createElement:()=>({getContext:()=>canvas})},floor,id)
  const {fx,plan,lan}=m
  fx.reset()
  assert.equal(fx.units.length,4,site+' four suppression sites')
  const bottles=m.scene.getObjectByName('Wall suppression units'),cloud=m.scene.getObjectByName('Fire suppression fog')
  assert.equal(bottles.count,4)
  assert.equal(cloud.visible,false)
  for(const attr of Object.values(bottles.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  const hit=(o,len=3)=>{
    const a={x:o.cx,y:o.y,z:o.cz,dx:-o.nx,dy:0,dz:-o.nz}
    fx.hit(a,len)
  }
  const u=fx.units[0]
  const a={x:u.cx+2*u.nz,z:u.cz-2*u.nx},b={x:u.cx-2*u.nz,z:u.cz+2*u.nx}
  assert.ok(!fx.obscures(a,b))
  hit(u,.25)
  fx.hit({x:u.cx,y:1.59,z:u.cz,dx:-u.nx,dy:0,dz:-u.nz},3)
  lan.guest=true;hit(u);lan.guest=false
  assert.equal(m.jets,0)
  hit(u);hit(u);fx.release(0,11)
  assert.deepEqual(m.events,[[12,0,1100]])
  assert.equal(m.jets,1)
  m.time(11.8);fx.draw()
  assert.ok(fx.obscures(a,b));assert.ok(cloud.visible)
  assert.ok(!fx.obscures(a,{x:a.x+.2,z:a.z}))
  assert.ok(!fx.obscures({...a,x:a.x+u.nx*4,z:a.z+u.nz*4},{...b,x:b.x+u.nx*4,z:b.z+u.nz*4}))
  for(let i=1;i<4;i++){
    const q=fx.units[i]
    assert.ok(plan.pass(q.cx,q.cz,.46))
    assert.ok(plan.sees({x:q.cx,z:q.cz},q,1.31,1.03))
    hit(q)
  }
  m.time(12.6);fx.draw()
  assert.equal(m.jets,4)
  assert.equal(cloud.geometry.instanceCount,20)
  m.time(18.4);fx.draw()
  assert.ok(!fx.obscures(a,b)&&!cloud.visible)
  hit(u);assert.equal(m.jets,4)
  m.setMode(6);assert.equal(bottles.visible,false)
  m.setMode(3);assert.ok(bottles.visible&&fx.units.every(b=>b.at===-1))
  lan.guest=true
  fx.release(0,18);fx.release(0,18)
  assert.equal(m.jets,5);assert.equal(m.events.length,4)
  console.log(site,'four mounts, cover, trigger, timed loss of sight, replication and reset passed')
}
