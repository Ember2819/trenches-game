// Exercise the actual AI routes, hit tests, relay placement and recorder
// model without launching a renderer. All fixtures use the production units.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../tools/scenery-source.mjs'
import {buildArena} from '../tools/arena-models.mjs'
const src=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  .replace(/\/\*@@include\((.*?)\)\*\//g,(_,child)=>src(child))
const seed=readFileSync(new URL('../src/frame.html',import.meta.url),'utf8').match(/function sampleSeed\(seed\) \{[^}]+\}/)[0]
const field=src('fieldAI.js')
const nop=()=>{}
const pen=new Proxy({createRadialGradient:()=>({addColorStop:nop}),createLinearGradient:()=>({addColorStop:nop})},
  {get:(p,k)=>p[k]??nop})
const doc={createElement:()=>({getContext:()=>pen})}
const match=new Function('THREE','document','floor','plan','deploymentSeed','seat',`
  class Path2D {}
  const scene=new THREE.Scene(),weapons=new THREE.Scene(),renderer={shadowMap:{}},ashSurface=()=>'metal';
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=([x,z])=>plan.snap({x,z});
  const wellAt=()=>false,clamp=THREE.MathUtils.clamp,smoothStep=THREE.MathUtils.smoothstep;
  const target=()=>3,here=()=>'Relay',local=()=>seat,_muted=true,chest=()=>1.4;
  const squad=floor.starts.map((s,i)=>({...point(s),hp:100,i:i-1,model:{root:new THREE.Group()}}));
  const stats=squad.map((_,id)=>({id,uploads:0,active:true,name:'P'+id})),alive=a=>a.hp>0;
  const allies=squad.slice(1),player=squad[seat],lan={participant:i=>squad[i]};
  const sites=floor.sites.map(point),spawns=floor.spawns.map(point).concat(point(floor.spawn));
  const showNote=msg=>notes.push(msg),notes=[];
  let stage=0,score=0,progress=0,lastPath=null,uiTime=0,winner=-1,goal;
  ${seed}
  ${src('relay.js')}
  const relay=createRelay();
  const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z),random=()=>.5;
  ${field.slice(field.indexOf('  function pathTo('),field.indexOf('  function sidestep('))}
  ${src('deadDrop.js')}
  function stride(a,frame){
    const dt=1/30;
    if(frame%6===0)drop.tactics(a,null,pathTo,hold,2.9);
    if(!a.guard&&a.path.length){
      const w=a.path[0],d=dist(a,w);
      if(d<.12)a.path.shift();
      else plan.slide(a,(w.x-a.x)*a.pace*dt/d,(w.z-a.z)*a.pace*dt/d,.268);
    }
    a.moveTime-=dt;
    score+=dt;drop.step(dt);
  }
  return {scene,drop,stats,squad,notes,stride,init(){drop.clear();plan.setRelay(null);drop.begin()},
    tick(dt){score+=dt;drop.step(dt)},set(t){score=t},get goal(){return goal},
    get winner(){return winner},get upload(){return progress}};
`)
// Isolate route selection from combat. Follow each path through actual
// collision, including the radio box, using the same toe clearance as bots.
function relayRuns(name,floor,floorPlan){
  const m=match(T,doc,floor,floorPlan(floor),211,0)
  const a=m.squad[1]
  for(const s of m.squad)if(s!==a)s.hp=0
  a.path=[];a.walk=0;a.y=0
  m.init()
  for(let run=0;run<floor.spawns.length;run++){
    const [x,z]=floor.spawns[run]
    Object.assign(a,{x,z,guard:false,moveTime:0})
    a.path.length=0
    const from={...m.drop.site},post=m.goal
    for(let f=0;f<30*72&&!m.drop.transfer;f++)m.stride(a,f)
    const info=JSON.stringify({name,run,x,z,from,post,owner:m.drop.carrier,stuck:[a.x,a.z]})
    assert.ok(m.drop.transfer,info)
    assert.equal(m.stats[1].uploads,run+1,info)
    m.tick(2.62)
  }
  console.log(name,floor.spawns.length,'unopposed pickups and deliveries')
}
const ash=new Function('THREE',src('path.js')+src('ashPlan.js')+';return {floor:ashPlan().floor,floorPlan};')(T)
relayRuns('ashline',ash.floor,ash.floorPlan)
for(const name of ['metro','rig']){
  const {world:{floor},floorPlan,dist}=buildArena(name)
  relayRuns(name,floor,floorPlan)
  const plan=floorPlan(floor)
  const m=match(T,doc,floor,plan,136,0),{squad,stats,drop,tick}=m
  const allCases=new Set(),posts=new Set()
  // Test repeated abandonment as well as the first objective. A relocated
  // case must be reachable from every entrance and lead to a real uplink.
  m.init()
  for(let i=0;i<32;i++){
    const {site}=drop
    assert.ok(plan.pass(site.x,site.z,.33))
    assert.ok(dist(m.goal,site)>6,'radio too close')
    const key=[site.x,site.z].join('/')
    allCases.add(key);posts.add(drop.pack()[3])
    for(const a of squad)assert.ok(plan.route(a,site).length,'unreachable recorder')
    assert.ok(plan.route(site,m.goal).length,'unreachable radio')
    tick(26.01)
    assert.equal(drop.carrier,-1)
    assert.notEqual([drop.site.x,drop.site.z].join('/'),key)
  }
  assert.ok(allCases.size>4);assert.equal(posts.size,3)
  const peer=match(T,doc,floor,floorPlan(floor),93,1)
  peer.init()
  const take=(a,p)=>Object.assign(a,{x:p.x,z:p.z})
  const [first,other]=squad
  take(first,drop.site)
  tick(.21);assert.equal(drop.carrier,-1)
  first.drone={};tick(.41);assert.equal(drop.carrier,-1)
  first.drone=null;first.mantle={};tick(.016);assert.equal(drop.carrier,-1)
  first.mantle=null;first.safeUntil=1e4;tick(.016)
  assert.equal(drop.carrier,0);assert.equal(first.safeUntil,0)
  const packet=drop.pack()
  peer.drop.receive(packet);peer.drop.receive(packet)
  assert.deepEqual(peer.drop.pack(),packet)
  assert.equal(peer.notes.length,2)
  const old={...drop.site}
  take(first,m.goal);tick(.6)
  assert.ok(m.upload>.4);assert.deepEqual(drop.site,old)
  take(first,old);tick(.1)
  assert.equal(m.upload,0)
  take(first,m.goal);tick(.27)
  first.hp=0;tick(.01)
  assert.equal(drop.carrier,-1);assert.equal(m.upload,0)
  assert.match(m.notes.at(-1),/UPLOAD STOPPED/)
  assert.equal(drop.recap(),'1 carry')
  peer.drop.receive(drop.pack())
  assert.ok(plan.pass(drop.site.x,drop.site.z,.3))
  take(other,drop.site);tick(.27);assert.equal(drop.carrier,-1)
  tick(.26);assert.equal(drop.carrier,1)
  peer.drop.receive(drop.pack())
  assert.equal(peer.drop.carrying,true)
  peer.drop.receive(drop.pack())
  assert.equal(peer.drop.recap(),'1 carry   /   1 recovery')
  drop.release(1);assert.equal(drop.carrier,-1)
  take(other,drop.site);tick(.53);assert.equal(drop.carrier,1)
  for(let i=1;i<=3;i++){
    take(other,m.goal)
    tick(1.42);assert.equal(stats[1].uploads,i-1)
    tick(.04);assert.equal(stats[1].uploads,i)
    assert.match(m.notes.at(-1),/UPLOAD/)
    if(i===2)assert.match(m.notes.at(-1),/MATCH POINT/)
    assert.equal(m.winner,i===3?1:-1);assert.equal(drop.transfer,true)
    if(i<3){
      tick(2.61)
      take(other,drop.site);tick(.62)
      assert.equal(drop.carrier,1)
    }
  }
  const recorder=m.scene.getObjectByName('Flight recorder')
  assert.ok(recorder)
  let triangles=0
  for(const {geometry:g} of recorder.children){
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    triangles+=g.index.count/3
  }
  assert.ok(triangles<3000,'case detail budget')
  console.log(name,allCases.size,'pickup points,',posts.size,'radios,',triangles,'case triangles. Delivery, steal, packet replay and recovery passed.')
}
