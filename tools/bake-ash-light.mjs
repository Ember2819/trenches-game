// Offline skylight for the authored landscape. Export the exact generated
// geometry to Embree without starting a browser or uploading any textures.
// Run TMPDIR=/path/with/space node tools/bake-ash-light.mjs (Embree 4, g++).
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
globalThis.window={}
await import('../assets/three.min.js')
const T=window.THREE
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const source=file=>readFileSync('src/'+file,'utf8').replace(/\/\*@@include\((.*?)\)\*\//g,(_,file)=>source(file))
const canvas=new Proxy({},{get:()=>()=>canvas})
const make=new Function('THREE','document','decodeWebp',
  ['ashline.js','burnForest.js'].map(source).join('\n')+`
  return Promise.all([ashlineReady,burnForestReady]).then(()=>{
    const {root,floor}=createAshline();
    createBurnForest(root,floor);
    return root;
  });
`)
const root=await make(T,{createElement:()=>canvas},async()=>({}))
const all=new Map()
for(const mesh of root.children){
  const {geometry:g,name}=mesh;
  const kind=name.split(' ')[0]
  const n=all.get(kind)||{vertices:0,triangles:0,meshes:0};
  n.meshes++;n.vertices+=g.attributes.position.count;n.triangles+=Math.min(g.index?.count||0,g.drawRange.count)/3;
  all.set(kind,n)
}
console.table(Object.fromEntries(all))
if(process.argv.includes('--stats'))process.exit(0)
const identify=new Function(source('ashFormat.js')+';return ashTileKey')()
const meshes=root.children.filter(m=>identify(m))
const block=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength)
const word=(...x)=>block(Uint32Array.from(x))
const data=[word(meshes.length)]
for(const m of meshes){
  const g=m.geometry,p=g.attributes.position,n=g.attributes.normal;
  const count=Math.min(g.index.count,g.drawRange.count)
  const v=new Float32Array(p.count*6)
  for(let i=0;i<p.count;i++){
    v[i*6]=p.getX(i);v[i*6+1]=p.getY(i);v[i*6+2]=p.getZ(i)
    v[i*6+3]=n.getX(i);v[i*6+4]=n.getY(i);v[i*6+5]=n.getZ(i)
  }
  data.push(word(identify(m),p.count,count,m.name.startsWith('mud ')?1:2),block(v),block(Uint32Array.from(g.index.array.subarray(0,count))))
}
const dir=mkdtempSync(tmpdir()+'/ashline-')
try{
  writeFileSync(dir+'/scene',Buffer.concat(data))
  execFileSync('g++',['-std=c++17','-O3','-fopenmp','tools/ash-light.cpp','-lembree4','-o',dir+'/bake'],{stdio:'inherit'})
  execFileSync(dir+'/bake',[dir+'/scene',dir+'/light',process.argv.includes('--quick')?'32':'160'],{
    stdio:'inherit',env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'3'}})
  const bake=readFileSync(dir+'/light')
  writeFileSync('assets/ash-light.bin',bake)
  console.log('Ashline baked',meshes.length,'batches,',bake.length,'bytes')
}finally{rmSync(dir,{force:true,recursive:true})}
