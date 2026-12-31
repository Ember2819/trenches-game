// Exercise the same headless levels as the offline contact-light bake.
import assert from 'node:assert/strict'
import {buildArena} from '../tools/arena-models.mjs'

export function testArena(site){
  const minCells=site==='metro'?4000:5800
  const {map,world:{root,floor},floorPlan,point,dist,areas,sectionPlan}=buildArena(site)
  const plan=floorPlan(floor)
  map.floors=[floor]
  let verts=0,triangles=0
  for(const m of root.children){
    if(!m.isMesh||m.material.transparent)continue
    const g=m.geometry
    verts+=g.attributes.position.count
    triangles+=g.index.count/3
    assert.ok(g.attributes.position.array.every(Number.isFinite),m.name)
    assert.ok(g.attributes.position.count<65536,m.name+' exceeds unsigned short indices')
  }
  console.log({verts,triangles,bytes:floor.cover.bytes,walls:floor.walls.length})
  const [x0,x1,z0,z1]=floor.bounds
  const step=.4,nx=Math.floor((x1-x0)/step)+1,nz=Math.floor((z1-z0)/step)+1
  const xyz=i=>[+(x0+i%nx*step).toFixed(2),+(z0+Math.floor(i/nx)*step).toFixed(2)]
  const free=new Set()
  for(let i=0;i<nx*nz;i++)if(plan.pass(...xyz(i),.32))free.add(i)
  const queue=[free.values().next().value]
  free.delete(queue[0])
  for(const i of queue)for(const d of [1,-1,nx,-nx])if(free.delete(i+d))queue.push(i+d)
  assert.equal(free.size,0,'disconnected walkable cells')
  assert.ok(queue.length>minCells,'missing part of '+site)
  assert.equal(floor.starts.length,5)
  assert.equal(floor.sites.length,3)
  assert.ok(floor.spawns.length>=16)
  assert.deepEqual(floor.starts[0],floor.spawn.slice(0,2))

  const T=window.THREE,face={normal:new T.Vector3()},dir=new T.Vector3(),tint=new T.Color()
  for(const i of queue){
    const [x,z]=xyz(i)
    if(site==='metro')assert.ok(plan.shot(x,1.57,z,0,1,0,20)<8,'hole in ceiling '+[x,z])
    assert.ok(plan.shot(x,.19,z,0,-1,0,5)<.21,'hole in deck '+[x,z])
    for(const y of [1.48,.53])for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])
      assert.equal(plan.shot(x,y,z,dx,0,dz,.11),.11,'walkable cell in a prop '+[x,z])
    const f=floor.incident(x,1.4,z,tint,dir)
    assert.ok(f>0&&f<1&&dir.length()>.98&&Number.isFinite(tint.g),'invalid lighting '+[x,z])
  }
  let routes=0
  function walk(f,p,q){
    const dest=point(q),path=f.route(point(p),dest)
    let from=point(p)
    for(const to of path){
      assert.ok(f.clear(from,to,.26),'blocked waypoint on '+p+' to '+q)
      from=to
    }
    assert.ok(dist(from,dest)<.05,'unreachable '+p+' to '+q)
    routes++
  }
  const places=[...floor.starts,...floor.sites,...floor.spawns,floor.exit]
  for(const p of places){
    const [x,z]=p
    assert.ok(plan.pass(x,z,.34)&&plan.fits(x,z,0,.31,1.78),'clearance at '+p)
    for(const q of floor.sites)walk(plan,p,q)
  }
  for(const [i,options] of (floor.intercepts||[]).entries())for(const [x,z,X,Z] of options){
    assert.ok(plan.pass(x,z,.32)&&plan.pass(X,Z,.32),'blocked defender '+[x,z,X,Z])
    walk(plan,[x,z],[X,Z])
    walk(plan,[X,Z],floor.sites[i])
  }
  for(const [i,s] of areas.entries()){
    const local=sectionPlan(s),area=local.scatter(.55)
    const [start,end]=(site==='metro'?[[9,21],[-7.9,6.7],[-21,-13.2]]:[[-7.2,6.8],[-19.6,-9.97]])[i]
    assert.ok(area.length>180&&area.every(p=>p.z>start&&p.z<end),s.name+' outside its gates')
    for(const p of s.starts){
      assert.ok(local.pass(...p,.34),s.name+' blocked start '+p)
      for(const q of s.starts)if(q!==p){
        const a=point(p),b=point(q)
        assert.ok(!local.sees(a,b,1.6,1.3)&&dist(a,b)>6.5,s.name+' starts in sight '+p)
        walk(local,p,q)
      }
    }
    for(const [x,z,w,axis,h] of s.gates)for(const y of [.18,1.3,h-.12]){
      const dx=+(axis==='z'),dz=1-dx
      assert.ok(local.shot(x-dx*.33,y,z-dz*.33,dx,0,dz,1)<.33,s.name+' no boards at '+[x,y,z])
    }
  }
  const summary=()=>console.log(queue.length+' connected cells, '+routes+' routes, '+areas.length+' duel areas')
  return {root,plan,point,floor,areas,face,walk,summary}
}
