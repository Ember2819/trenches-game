// Build actual static geometry, bullet index and navigation without WebGL.
// Canvas paint is irrelevant to collisions. Keep the geometry's own
// random stream and its artwork calls intact while discarding the pixels.
import {readFileSync} from 'node:fs'
import {T} from './scenery-source.mjs'
const source=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  .replace(/\/\*@@include\((.*?)\)\*\//g,(_,file)=>source(file))
const empty=new Proxy({createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:[]}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(ctx,k)=>ctx[k]??(()=>{})})
const document={createElement:()=>({getContext:()=>empty})}
// Exercise the shipped scenery positions, both index sets and body bounds.
const makeScenery=new Function('THREE','scene','lamp','burstLight','unpackCharacterBytes','decodeWebp',
  source('scenery.js')+';return scenery')
const scenery=makeScenery(T,new T.Scene(),{bind(){}},{},
  ()=>readFileSync(new URL('../assets/scenery/models.bin',import.meta.url)),()=>({}))
await scenery.ready
const sections=source('sections.js')
export function buildArena(site){
  const map={storeys:[{children:['wall','tile'].map(name=>({name,material:{map:{}}}))}]}
  const harness=new Function('THREE','document','map','scenery',`
    const METRO=3,RIG=4,PASS=5,DISTRICT=0,ASHLINE=1,ashTextures={sack:{}},burstLight={},lamp={bind(){}};
    const sky={material:{uniforms:{}}},scene={fog:{color:new THREE.Color()}};
    ${source('path.js')}
    ${source('mapCuts.js')}
    ${source('cover.js')}
    ${source(site+'.js')}
    ${sections.slice(sections.indexOf('const THICK='),sections.indexOf('function buildBoards()'))}
    const build=${site==='metro'?'createMetro':site==='blackpine'?'createBlackpine':'createRig'}();
    let step;
    do{step=build.next()}while(!step.done);
    return {world:step.value,floorPlan,point,dist,areas:${site==='blackpine'?'[]':site+'Sections'},sectionPlan};
  `)
  return {map,...harness(T,document,map,scenery)}
}
