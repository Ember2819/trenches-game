import assert from 'node:assert/strict'
import {testArena} from './arenaHarness.mjs'
const {plan,point,floor,areas,face,walk,summary}=testArena('metro')
assert.ok(!plan.sees(point(floor.spawn),point(floor.sites[1])))
for(const s of [-1,1]){
  // The eight reinforced panes remain solid. Aim clear of the wipers and
  // posts to catch a missing windshield or a hole in the quarter light.
  for(const [x,z,dx,dz,range] of [[.38*s,11,0,-1,1.757],[s*2.41,7.526,-s,0,.922],
                                 [.389*s,-14.32,0,1,1.437],[s*2.41,-12.326,-s,0,.922]]){
    assert.ok(Math.abs(plan.shot(x,1.538,z,dx,0,dz,3,false,face)-range)<.002)
    assert.equal(face.kind,'bodywork')
  }
  // Both platforms and the utility passages offer independent approaches.
  for(const x of [3.3,11.55])walk(plan,[x*s,11],[x*s,-10])
  // All four vestibules are level with the platform and navigable.
  for(const z of [-10,-5,0,5]){
    assert.ok(plan.clear({x:0,z},{x:s*2.7,z},.34))
    assert.ok(plan.sees({x:0,z},{x:s*2.7,z}))
  }
  // Glazing openings, solid side panels and cab bulkheads use mesh
  // intersection, independent of the movement proxy for the whole sill.
  assert.ok(plan.shot(0,1.35,-1.83,s,0,0,3)===3)
  assert.ok(plan.shot(0,.33,-1.83,s,0,0,3,false,face)<1.55)
  assert.equal(face.kind,'bodywork')
  assert.ok(plan.shot(0,1.4,0,0,0,s,16)<12)
}
for(const y of [-5.1,-1.06,-.39,-.1,0,.2,1.48,6.2])
  assert.ok(floor.incident(-6.067,y,-4)>.01,'Non-finite station light at height '+y)
assert.equal(areas.length,3)
summary()
