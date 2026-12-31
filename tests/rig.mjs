import assert from 'node:assert/strict'
import {testArena} from './arenaHarness.mjs'
const {root,plan,floor,areas,face,walk,summary}=testArena('rig')
assert.equal(areas.length,2)
for(const s of [-1,1])walk(plan,[16.6*s,18],[16.6*s,-19.5])
// Metal hit on the deck, open to the sky above the pad, and a solid
// canopy or control-room roof in the sheltered parts of the rig.
assert.ok(plan.shot(-3,1,15,0,-1,0,2,false,face)<1.01)
assert.equal(face.kind,'bodywork')
assert.equal(plan.shot(-3,1,15,0,1,0,19),19)
for(const [x,z] of [[0,6.73],[0,-7.17],[10,13],[0,-13],[-2.24,4.5],[-10,0]])
  assert.ok(plan.shot(x,1.78,z,0,1,0,4)<4,'drone passed through platform '+[x,z])
assert.equal(floor.open(-3,1.6,15),1)
assert.equal(floor.open(11,1.6,13),0)
assert.equal(floor.open(1,1.6,-13),0)
assert.equal(floor.open(1,9,-13),1)
// Upper cabin walls, its roof, a ventilation bank and the radar tower
// are within drone range even though an operator cannot walk there.
for(const ray of [[0,5,-8.85,0,0,-1],[9,5,-14,-1,0,0],[-9,5,-14,1,0,0],
  [0,6.42,-21.2,0,0,1],[0,9.1,-14,0,-1,0],[3.78,9.55,-15,0,-1,0],[6.4,9.41,-14,0,0,-1]])
  assert.ok(plan.shot(...ray,3)<2.2,'drone passed through upper deck '+ray)
assert.ok(floor.exposure(1,1.6,-13)<floor.exposure(11,1.6,13))
// Trace the baked rain field along the wind to deck level. The catwalks
// cast narrower shadows than either building. The helipad stays exposed.
const {data,width}=root.getObjectByName('Wind-driven rain').material.uniforms.shelter.value.image
const cell=x=>Math.floor((x/48+.5)*width)
const roof=(x,z)=>data[cell(x)+cell(z)*width]/8
assert.equal(roof(-3,15),0)
assert.ok(roof(1,-13)>6.8&&roof(10,13)>3)
assert.ok(roof(1.5,6.25)>4&&roof(1.5,-7.56)>4)
// An operator can walk beside the flare pipe, but not through its base.
assert.ok(plan.pass(15.6,-.39,.34))
assert.ok(!plan.pass(16.81,-.39,.34))
assert.ok(plan.shot(14.85,1.2,-.39,1,0,0,2)<1.5)
summary()
