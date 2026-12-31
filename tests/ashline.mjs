// Standalone CPU test. Exercise the game's actual wall queries, support
// and navigation grid without needing a renderer or decoded art.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const source=name=>read(name).replace(/^.*@@include\((\w+\.js)\).*$/gm,(_,f)=>source('src/'+f))
globalThis.window={}
await import("../assets/three.min.js")
const scope={THREE:window.THREE}
runInNewContext(source('src/path.js')+'\n'+read('src/ashPlan.js'),scope)
const {floor,logs,sacks}=scope.ashPlan()
const plan=scope.floorPlan(floor),at=([x,z])=>({x,z})
assert.equal(floor.starts.length,5)
assert.equal(floor.sites.length,3)
assert.ok(floor.spawns.length>=12)
const points=[...floor.starts,...floor.sites,...floor.spawns,floor.exit]
// Check the whole .4 m navigation lattice too. A respawn snapped near
// a tree or collapsed lip must not end up in an isolated pocket.
const [west,east,north,south]=floor.bounds,step=.4
const columns=1+Math.floor((east-west)/step),rows=1+Math.floor((south-north)/step)
const free=new Set()
for(let z=0;z<rows;z++)for(let x=0;x<columns;x++)
  if(plan.pass(west+x*step,north+z*step,.32))free.add(x+columns*z)
const start=Math.round((floor.spawn[0]-west)/step)+columns*Math.round((floor.spawn[1]-north)/step)
const queue=[start]
assert.ok(free.delete(start))
for(const i of queue)for(const d of [1,-1,columns,-columns])if(free.delete(i+d))queue.push(i+d)
assert.equal(free.size,0,'disconnected walkable cells')
for(const p of points){
  const [x,z]=p
  assert.ok(plan.pass(x,z,.34)&&plan.fits(x,z,0,.32,1.78),'clearance at '+p)
  for(const q of floor.sites){
    const route=plan.route(at(p),at(q))
    assert.ok(route.length,'no route between '+p+' and '+q)
    let previous=at(p)
    for(const next of route){
      assert.ok(plan.clear(previous,next,.26),'blocked waypoint on '+p+' to '+q)
      previous=next
    }
    assert.ok(Math.hypot(previous.x-q[0],previous.z-q[1])<.01)
  }
}
for(const [x,z,r,h] of floor.trees){
  assert.ok(!plan.pass(x,z,0),'trunk missing at '+[x,z])
  assert.ok(plan.support(x,z,h,.01)===h,'wrong trunk height at '+[x,z])
}
for(const [x,z] of sacks)assert.ok(!plan.pass(x,z))
for(const [x,z,X,Z] of logs)assert.ok(!plan.pass((x+X)/2,(z+Z)/2))
assert.ok(!plan.sees(at(floor.spawn),at(floor.sites[1])),'opening line reaches the bunker')
// This is a place for two. Nobody standing in it can look over a bank, and
// no line of sight along a trench runs longer than a few paces.
let longest=0,total=0,rays=0
for(const p of [...floor.sites,...floor.spawns])for(let i=0;i<72;i++){
  const a=i*Math.PI/36,d=plan.trace(p[0],1.6,p[1],Math.sin(a),0,Math.cos(a),60)
  assert.ok(d<30,'open field from '+p+' towards '+a.toFixed(2))
  longest=Math.max(longest,d);total+=d;rays++
}
assert.ok(longest<14&&total/rays<2.6,'sight lines '+longest.toFixed(1)+' / '+(total/rays).toFixed(2))
const [bx,bz]=floor.sites[1]
assert.ok(plan.trace(bx,1.6,bz,0,1,0,5)<1.2,'bunker has no roof')
assert.ok(plan.trace(bx,0,bz,0,1,0,5)>2,'bunker headroom')
// Neither a bank nor a traverse may be climbed out of.
Object.assign(scope,{plan,section:null,isAshline:()=>true,isVersus:()=>false,map:{floors:[floor]}})
runInNewContext(source('src/movement.js'),scope)
let faces=0
for(const [x,z] of floor.spawns)for(let i=0;i<8;i++){
  const yaw=i*Math.PI/4
  const ledge=scope.findLedge({x,z,y:0,yaw,crouch:0})
  assert.ok(!ledge||ledge.h<1.35,'way out of the trench at '+[x,z,yaw.toFixed(2),ledge?.h]);faces++
}
console.log(queue.length+' connected cells, '+points.length+' clear positions, '+points.length*floor.sites.length+' routes, '+floor.trees.length+' trunks, longest view '+longest.toFixed(1)+' m, mean '+(total/rays).toFixed(1)+' m')

// Open each blanket from the free edge, walk through, then leave the
// gallery. Keep an exact copy of the top row to catch sliding nails.
const noop=()=>{},brush=new Proxy({},{get:()=>noop})
const root=new scope.THREE.Group(),eye=new scope.THREE.Vector3(),walker={y:0}
Object.assign(scope,{document:{createElement:()=>({getContext:()=>brush})},camera:{position:eye},
  player:walker,actors:[],play:noop,downTime:-1})
runInNewContext(read('src/ashVeils.js'),scope)
scope.createVeils(root,floor)
assert.equal(root.children.length,floor.veils.length)
for(const [i,{x,z,axis}] of floor.veils.entries()){
  floor.resetVeils()
  const {position,normal}=root.children[i].geometry.attributes
  const rest=position.array.slice(),width=position.count/2
  const span=axis==='z'?2:0
  const checkTop=()=>{
    for(let j=0;j<position.count;j++){
      if(rest[3*j+1]<2.04)continue
      for(let k=0;k<3;k++)assert.equal(position.array[3*j+k],rest[3*j+k],'blanket anchor '+i)
    }
  }
  eye.set(x,1.49,z)
  Object.assign(walker,{x,z,previousX:x-.044,previousZ:z-.044})
  for(let j=0;j<24;j++)floor.updateVeils(1/60)
  checkTop()
  assert.ok(normal.array.every(Number.isFinite))
  assert.ok(rest[(width-1)*3+span]-position.array[(width-1)*3+span]>.36,'free edge moved')
  walker.x=x+2
  for(let j=0;j<210;j++)floor.updateVeils(1/60)
  checkTop()
  const before=position.version
  for(let j=0;j<120;j++)floor.updateVeils(1/120)
  assert.ok(position.version-before<=16&&position.version>before,'idle cloth cadence')
  eye.set(55,1.49,55)
  floor.updateVeils(1/60)
  const far=position.version
  for(let j=0;j<60;j++)floor.updateVeils(1/60)
  assert.equal(position.version,far,'distant cloth upload')
}
console.log(floor.veils.length+' curtains anchor, open, settle and stop uploading at distance')
