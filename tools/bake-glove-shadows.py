"""Ray-cast the contact shadows for the pistol, rifle grip or planted hand.

Run blender -b -t 2 -P tools/bake-glove-shadows.py. Positions are millimetres.
For the carbine, tools/bake-handguard.py supplies the assembled triangles.
Append -- plant to bake the soft shadow under the operator's palm.
"""
from pathlib import Path
import json
import sys
import zlib
import numpy as np
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree

assets = Path(__file__).resolve().parents[1]/'assets'


class Reader:
    def __init__(self, data, size):
        n = int.from_bytes(data[:size], 'little')
        self.buf = data
        self.pos = size+n
        self.meta = json.loads(data[size:self.pos])

    def read(self, dtype, n, width=1, alignment=2):
        p = (self.pos+alignment-1)//alignment*alignment
        a = np.frombuffer(self.buf, dtype, n*width, p)
        self.pos = p+a.nbytes
        return a.reshape(n,width)


glove = Reader((assets/'hands/glove.bin').read_bytes(),4)
G = glove.meta
n = G['count']
faces = glove.read('<u2',G['indices']//3,3).astype(np.int32)
positions = glove.read('<i2',n,3,4)/120
normals = glove.read('<i2',n,3,4)/32767
glove.read('<u2',n,2,4)
bones = glove.read('u1',n,4,4)
weights = glove.read('u1',n,4,4)/255
joints = np.array(G['pivot'])
ref = np.concatenate((joints,joints[G['half']]))


def pose(name,left):
    P = G['poses'][name]
    local = [Quaternion(Vector(v),Vector(v).length) for v in P['j']]
    rigid = []
    at = []
    for i,parent in enumerate(G['parent']):
        if parent<0:
            rigid.append(local[i])
            at.append(joints[i])
        else:
            rigid.append(rigid[parent] @ local[i])
            at.append(at[parent]+np.array(rigid[parent] @ Vector(joints[i]-joints[parent])))
    for i in G['half']:
        rigid.append(rigid[G['parent'][i]] @ Quaternion().slerp(local[i],.5))
        at.append(at[i])
    R = np.array([q.to_matrix() for q in rigid])
    v = np.zeros_like(positions)
    normal = np.zeros_like(normals)
    for k in range(4):
        i = bones[:,k]
        w = weights[:,k,None]
        v += (np.einsum('nij,nj->ni',R[i],positions-ref[i])+np.array(at)[i])*w
        normal += np.einsum('nij,nj->ni',R[i],normals)*w
    x,y,z,w = P['q']
    rot = np.array(Quaternion((w,x,y,z)).to_matrix())
    flip = [-1,1,1] if left else [1,1,1]
    return (v@rot.T+P['p'])*flip,(normal@rot.T)*flip


def weapon():
    reader = Reader(zlib.decompress((assets/'sidearm.bin').read_bytes()),2)
    for group,_,kind,count,indices in reader.meta['parts']:
        xyz = reader.meta['groups'][group][1]
        v = reader.read('<i2',count,3)/128.+xyz
        reader.read('<i2',count,3)
        if kind!=2:
            reader.read('<u2',count,2)
        f = reader.read('<u2',indices//3,3)
        if kind!=1:
            reader.read('u1',count,3)
            yield group,v,f
        if kind==0:
            reader.read('u1',count,4,1)
    assert reader.pos==len(reader.buf)


def shelter(name,left,other,only_mag=False):
    v,normal = pose(name,left)
    geom = [(v,faces)]
    if other:
        geom.append((pose(other,not left)[0],faces))
    geom.extend((pos,idx) for group,pos,idx in pieces if not only_mag or group==2)
    offset=0
    triangles=[]
    for verts,index in geom:
        triangles.extend((index.astype(np.int32)+offset).tolist())
        offset+=len(verts)
    tree=BVHTree.FromPolygons(np.concatenate([p for p,_ in geom]).tolist(),triangles,all_triangles=True)
    k=(np.arange(64)+.5)/64
    phase=k*64*2.399963
    rays=np.c_[np.sqrt(k)*np.cos(phase),np.sqrt(k)*np.sin(phase),np.sqrt(1-k)]
    result=np.zeros(n)
    for i,(p,m) in enumerate(zip(v,normal)):
        m=m/max(np.linalg.norm(m),1e-9)
        tangent=np.cross(m,[0,1,0] if abs(m[1])<.9 else [1,0,0])
        tangent/=max(np.linalg.norm(tangent),1e-9)
        directions=rays@np.stack([tangent,np.cross(m,tangent),m])
        pos=Vector(p+m*.85)
        blocked=0
        for d in directions:
            hit=tree.ray_cast(pos,Vector(d),85)
            if hit[0] is not None:
                blocked+=1-.8*hit[3]/85
        result[i]=1-blocked/len(rays)
    # One area-preserving smoothing pass removes isolated single-ray noise.
    a,b=faces.reshape(-1),np.roll(faces,1,axis=1).reshape(-1)
    mean=np.bincount(a,result[b],minlength=n)/np.maximum(1,np.bincount(a,minlength=n))
    result=.55*result+.45*mean
    print(name,round(float(result.mean()),3),flush=True)
    return np.round(result*255).astype('u1')


if sys.argv[-1]=='plant':
    # View through the top of the ledge. Sample the upper hemisphere
    # right at the surface. Contact edges stay sharp under the fingers and
    # diffuse into the much wider shadow of the heel of the hand.
    v = pose('plant',True)[0]
    tree=BVHTree.FromPolygons(v.tolist(),faces.tolist(),all_triangles=True)
    size=96
    k=(np.arange(144)+.5)/144
    phi=k*144*2.399963
    rays=[Vector(p) for p in np.c_[np.sqrt(k)*np.cos(phi),np.sqrt(1-k),np.sqrt(k)*np.sin(phi)]]
    alpha=np.zeros((size,size))
    for j,i in np.ndindex(alpha.shape):
        origin=Vector(((i+.5-size/2)*2.5,-2,(size/2-.5-j)*2.5))
        for ray in rays:
            hit=tree.ray_cast(origin,ray,93)
            if hit[0] is not None:
                alpha[j,i]+=(1-hit[3]/93)**1.3
    edge=np.minimum(np.minimum(np.arange(size),np.arange(size)[::-1])/7,1)
    alpha=(alpha*.58+.105*sum(np.roll(alpha,s,axis=a) for a in (0,1) for s in (-1,1)))
    output=np.round(alpha*255/len(rays)*edge[:,None]*edge[None,:]).astype('u1')
    (assets/'hands/plant-shadow.bin').write_bytes(output.tobytes())
elif '--' in sys.argv:
    source = np.load(sys.argv[sys.argv.index('--')+1])
    pieces = [(0,source['positions'],source['faces'])]
    # Refit both carbine hands while preserving the open palm and magazine.
    values = glove.read('u1',n,4,4).copy()
    assert glove.pos == len(glove.buf)
    values[:,0] = shelter('guard',True,None)
    values[:,3] = shelter('trigger',False,None)
    (assets/'hands/glove.bin').write_bytes(glove.buf[:-values.nbytes]+values.tobytes())
else:
    pieces = list(weapon())
    out=np.stack((shelter('pSupport',True,'pTrigger'),shelter('pMag',True,None,True),
                  shelter('pRack',True,'pIndex'),shelter('pTrigger',False,'pSupport')),axis=1)
    (assets/'hands/pistol-contact.bin').write_bytes(out.tobytes())
