// Render cadence can change mid-stride on integrated graphics. Check the
// actual solver without rendering or advancing a live match.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../tools/scenery-source.mjs'
const prefs={motion:1}
const source=readFileSync(new URL('../src/shoulder.js',import.meta.url),'utf8')
const create=new Function('T','prefs',`
  const V=T.Vector3,{sin,cos}=Math,lowReady=0,ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  ${source}
  return shoulder
`)
const shoulder=create(T,prefs)
const p=new T.Vector3(),q=new T.Quaternion()
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
function pose(s,dt,mass,amount=1){
  shoulder.step(s,dt,mass,1)
  p.set(0,0,0);q.identity()
  shoulder.apply(p,q,amount)
  close(q.length(),1)
  assert(p.length()<82,'bounded travel')
  return [...p,...q]
}
function idle(){
  close(p.length(),0)
  close(q.w,1)
}
let count=0
for(const mass of [.72,.82,.92,1,1.16]){
  let previous
  for(const fps of [30,60,90,120]){
    const s={lifeId:1}
    const sequence=[]
    for(const vx of [2.9,-2.9,0]){
      s.vx=vx
      for(let i=0;i<fps/10;i++){
        pose(s,1/fps,mass)
        count++
      }
      sequence.push(...p,...q)
    }
    if(previous)sequence.forEach((value,i)=>close(value,previous[i]))
    previous=sequence
    s.lifeId++
    pose(s,1/fps,mass);idle()
    s.vx=s.beltX=3.8
    pose(s,.1,mass);idle()
    s.beltX=0;s.sprint=s.walk=1
    for(let i=0;i<fps*2;i++){
      s.phase=i*11.2/fps;s.vx=3.4*Math.sin(.5*s.phase)
      s.vz=3.9*Math.cos(s.phase*.4);s.land=i%fps===0?.2:0
      pose(s,1/fps,mass)
      count++
    }
    assert(p.length()>1)
    s.ads=.67
    pose(s,.02,mass);idle()
    s.ads=0;prefs.motion=0
    pose(s,.02,mass);idle()
    prefs.motion=1
    pose(s,.02,mass,0);idle()
    pose({},.035,mass);idle()
    s.walk=s.sprint=s.vx=s.vz=s.land=0
    pose(s,.33,mass);idle()
  }
}
console.log(count,'poses at 30, 60, 90 and 120 Hz. Stable braking, sight alignment, motion setting and respawns.')
