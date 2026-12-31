// Import the static, indexed glTFs selected in scenery.json. Keep DCC
// transforms and authored normals, even when a file includes several variants.
import { readFileSync as read } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
export const cache=join(homedir(),'.cache/trenches/scenery')
globalThis.window={}
await import('../assets/three.min.js')
export const T=window.THREE
export function source(id,select='',skip='^$'){
  const dir=join(cache,id),gltf=JSON.parse(read(join(dir,'asset.gltf')))
  const buffers=gltf.buffers.map(b=>read(join(dir,b.uri)))
  function data(i,size){
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],b=buffers[v.buffer]
    const Kind=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    if(!Kind||a.sparse||v.byteStride&&v.byteStride!==size*Kind.BYTES_PER_ELEMENT)throw Error('Unsupported accessor in '+id)
    return new Kind(b.buffer,b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*size)
  }
  function file(tex){
    if(tex)return join(dir,gltf.images[gltf.textures[tex.index].source].uri)
  }
  const parts=[],bounds=new T.Box3(),match=new RegExp(select),omit=new RegExp(skip)
  function walk(index,parent){
    const node=gltf.nodes[index],m=new T.Matrix4()
    if(node.matrix)m.fromArray(node.matrix)
    else m.compose(new T.Vector3(...(node.translation||[])),new T.Quaternion(...(node.rotation||[])),
      new T.Vector3(...(node.scale||[1,1,1])))
    m.premultiply(parent)
    if(node.mesh!=null&&match.test(node.name))for(const p of gltf.meshes[node.mesh].primitives){
      const mat=gltf.materials[p.material],r=mat.pbrMetallicRoughness
      if(omit.test(mat.name))continue
      const a=p.attributes
      if((p.mode??4)!==4||a.TEXCOORD_0==null||!r.baseColorTexture)throw Error('Untextured primitive in '+id)
      const positions=Float32Array.from(data(a.POSITION,3)),normals=Float32Array.from(data(a.NORMAL,3))
      const uv=data(a.TEXCOORD_0,2),idx=Uint32Array.from(data(p.indices,1))
      const pos=new T.BufferAttribute(positions,3).applyMatrix4(m)
      new T.BufferAttribute(normals,3).applyNormalMatrix(new T.Matrix3().getNormalMatrix(m))
      if(m.determinant()<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]
      bounds.union(new T.Box3().setFromBufferAttribute(pos))
      parts.push({positions,normals,idx,uv,material:p.material,name:node.name,base:file(r.baseColorTexture),
        normal:file(mat.normalTexture),arm:file(r.metallicRoughnessTexture),metal:r.metallicFactor??1,
        factor:r.baseColorFactor||[1,1,1,1],strength:mat.normalTexture?.scale??1})
    }
    for(const child of node.children||[])walk(child,m)
  }
  for(const i of gltf.scenes[gltf.scene||0].nodes)walk(i,new T.Matrix4())
  if(!parts.length)throw Error('No parts for '+id)
  return {parts,bounds,size:bounds.getSize(new T.Vector3()).toArray(),count:parts.reduce((s,p)=>s+p.idx.length/3,0)}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const arg of process.argv.slice(2)){
    const [id,select]=arg.split(':')
    const {parts,size,count}=source(id,select)
    const range=[100,100,-100,-100]
    for(const {uv} of parts)for(let i=0;i<uv.length;i+=2)for(let axis=0;axis<2;axis++){
      range[axis]=Math.min(range[axis],uv[i+axis]);range[axis+2]=Math.max(range[axis+2],uv[i+axis])
    }
    console.log(arg,count,size.map(n=>n.toFixed(3)).join('×'),range.map(n=>n.toFixed(2)).join(' '))
  }
}
