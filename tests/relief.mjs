// Treat the two independent contact maps as the reference for the packed
// weapon texture. Exercise the arrow, magazine and unrotated layouts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
globalThis.window={}
await import('../assets/three.min.js')
const T=window.THREE
const source=readFileSync(new URL('../src/relief.js',import.meta.url),'utf8')
const carve=runInNewContext(source+'\ncarveRelief',{THREE:T,Uint16Array,Int8Array})
const material=new T.MeshPhongMaterial()
function part(x,y,z){
  const mesh=new T.Mesh(new T.BoxGeometry(x,y,z),material)
  const ridge=new T.Mesh(new T.BoxGeometry(.6*x,.33*y,.48*z),material)
  ridge.position.set(.31*x,.13*y,-.16*z)
  mesh.add(ridge)
  return mesh
}
function sample(body,loose=[]){
  const {map}=carve(body,loose,1)
  const {width,height,depth,data}=map.image
  const vertices=[]
  body.traverse(m=>{
    const {rest,restNormal}=m.geometry.attributes
    for(let i=0;i<rest.count;i++)vertices.push({
      at:[rest.getX(i)*width,rest.getY(i)*height,rest.getZ(i)*depth],
      normal:[restNormal.getX(i),restNormal.getY(i),restNormal.getZ(i)]
    })
  })
  return {width,height,depth,vertices,data}
}
for(const [shape,axes] of [
  [[7,5,48],[0,2,1]],[[6,28,19],[2,1,0]],[[15,24,9],[0,1,2]]
]){
  const body=part(23,60,37),loose=part(...shape)
  const base=sample(body),piece=sample(loose)
  body.add(loose)
  const atlas=sample(body,[loose])
  assert.equal(atlas.width,base.width)
  assert.equal(atlas.height,base.height)
  assert.equal(atlas.depth,base.depth+[piece.width,piece.height,piece.depth][axes[2]])
  let vertex=0
  for(const ref of [base,piece]){
    const order=ref===base?[0,1,2]:axes,offset=ref===base?0:base.depth
    const stride=[1,atlas.width,atlas.width*atlas.height]
    const [dx,dy,dz]=order.map(k=>stride[k])
    let i=0
    for(let z=0;z<ref.depth;z++)for(let y=0;y<ref.height;y++){
      let at=2*(z*dz+y*dy+offset*stride[2])
      for(let x=0;x<ref.width;x++,at+=2*dx){
        assert.equal(atlas.data[at],ref.data[i++])
        assert.equal(atlas.data[at+1],ref.data[i++])
      }
    }
    for(const v of ref.vertices){
      const actual=atlas.vertices[vertex++]
      for(let k=0;k<3;k++){
        assert.equal(actual.normal[k],v.normal[order[k]])
        assert.ok(Math.abs(actual.at[k]-v.at[order[k]]-(k===2?offset:0))<.01)
      }
    }
  }
  assert.equal(vertex,atlas.vertices.length)
}
console.log('Weapon volumes, texture coordinates and normals match in all three layouts')
