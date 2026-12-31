import assert from 'node:assert/strict'
import {testArena} from './arenaHarness.mjs'

const {root,plan,floor,face,walk,summary}=testArena('blackpine')
const [x,z]=floor.seats[0],[hx,hz]=floor.exit
assert.equal(floor.seats.length,5)
assert.ok(plan.fits(x,z,1.12,.31,1.71),'no headroom for the player')
assert.equal(floor.open(x,2.2,z),0)
assert.equal(floor.open(hx,2.2,hz),1)
for(const [x,z] of floor.seats){
  const aisle=x-Math.sign(x-floor.spawn[0])*.34
  for(let at=z;at>16.6;at-=.1)assert.ok(plan.fits(aisle,at,1.12,.245,1.72),'passenger trapped at '+[x,z])
  assert.ok(plan.shot(x,2.51,z,0,1,0,3)<1,'missing canvas')
  assert.ok(plan.shot(x,2.51,z,0,-1,0,3,false,face)<1.5,'no truck bed')
  assert.equal(face.kind,'bodywork')
}
for(const dir of [-1,1]){
  const length=plan.shot(x,2.57,z,dir,0,0,3)
  assert.ok(length>1&&length<1.42,'missing side of truck')
}
const tail=floor.sites[0]
assert.equal(plan.shot(x,2.39,z,0,0,-1,z-tail[1]),z-tail[1],'blocked tailgate')
for(const target of floor.spawns)walk(plan,target,floor.exit)
for(const p of floor.guardPosts){
  assert.ok(plan.pass(p.x,p.z,.34),'blocked defensive position')
  walk(plan,[p.x,p.z],floor.sites[2])
}
for(let i=0;i<16;i++){
  const angle=i*Math.PI/8
  const X=hx+4.25*Math.cos(angle),Z=hz+4.25*Math.sin(angle)
  assert.equal(plan.shot(X,1.4,Z,0,1,0,21),21,'obstruction on the pad')
}
assert.ok(root.getObjectByName('Blackpine fire')&&root.getObjectByName('Blackpine smoke'))
summary()
