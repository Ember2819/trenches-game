// CPU-only geometry and alignment checks. Run with node tests/burnForest.mjs.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const source=file=>read('src/'+file).replace(/\/\*@@include\((.*?)\)\*\//g,(_,name)=>source(name));
const browser={};
new Function('window',read('assets/three.min.js'))(browser);
const T=browser.THREE;
const {ashPlan,createBurnForest,ready}=new Function('THREE','decodeWebp',
  source('ashPlan.js')+'\n'+source('burnForest.js')+'\nreturn {ashPlan,createBurnForest,ready:burnForestReady}')(T,async()=>({}));
await ready;
const {floor}=ashPlan();
floor.mudMaterial=new T.MeshLambertMaterial();
const authored=JSON.stringify(floor.trees);
const group=new T.Group(),repeat=new T.Group();
const forest=createBurnForest(group,floor);
forest.lighting(true);
forest.lighting(false);
createBurnForest(repeat,floor);
assert.equal(JSON.stringify(floor.trees),authored);
assert.equal(group.children.length,repeat.children.length);
let count=0;
for(const [i,m] of group.children.entries()){
  const g=m.geometry,r=repeat.children[i].geometry,p=g.attributes.position;
  assert.ok(p.data.array.every(Number.isFinite),m.name+' non-finite vertex');
  assert.ok(g.index.array.every(k=>k<p.count),m.name+' invalid triangle');
  assert.deepEqual(g.index.array,r.index.array);
  assert.deepEqual(p.data.array,r.attributes.position.data.array);
  count+=g.index.count/3;
}
const ray=new T.Raycaster(),origin=new T.Vector3(),down=new T.Vector3(0,-1,0);
const ground=group.children.filter(m=>m.material===floor.mudMaterial);
const trees=group.children.filter(m=>m.castShadow);
// Even from the middle of the deployment, every 15-degree sector has
// individual silhouettes past 80 metres, behind the nearer tree models.
const sectors=new Set();
for(const m of group.children.filter(m=>m.material.alphaMap)){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i+=4){
    const x=(p.getX(i)+p.getX(i+1))*.5,z=(p.getZ(i)+p.getZ(i+1))*.5;
    if(Math.hypot(x,z)>80)sectors.add(Math.floor((Math.atan2(z,x)+Math.PI)*12/Math.PI)%24);
  }
}
assert.equal(sectors.size,24,'gap in the distant skyline');
group.updateMatrixWorld();
for(let i=0;i<72;i++){
  const a=i*Math.PI/36,x=Math.cos(a),z=Math.sin(a);
  for(const distance of [22,25,50,80,101]){
    const d=distance/Math.max(Math.abs(x),Math.abs(z));
    ray.set(origin.set(x*d,20,z*d),down);
    assert.ok(ray.intersectObjects(ground).length,'gap in forest apron at '+origin.toArray());
  }
}
for(const [x,z,r,h] of floor.trees){
  ray.set(origin.set(x-1,Math.min(.85,h*.64),z),new T.Vector3(1,0,0));
  assert.ok(ray.intersectObjects(trees).some(hit=>Math.abs(1-hit.distance-r)<r*.3),
    'missing trunk at '+[x,z]);
}
console.log(floor.trees.length+' collision trees, '+count+' triangles in '+group.children.length+' forest batches');
