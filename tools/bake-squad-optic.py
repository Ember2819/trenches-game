"""Bake the squad carbine's tube sight into its mesh, atlas and distant index.

A light counterpart of the player's sight in src/optic.js, sharing its section
and fittings on a lower mount that keeps the squad's .069 m sight line. The
sight owns one cell of assets/armory.webp. Every triangle mapped to that cell
is replaced, so the bake can be repeated. The rest of the carbine keeps its
vertices and both of its index lists. Lengths here are millimetres.
"""
from io import BytesIO
from math import cos, sin, pi, hypot
from multiprocessing import get_context
from pathlib import Path
import argparse
import numpy as np
from PIL import Image
from squad_parts import pack_carbine

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--quality',type=int,default=91)
args=parser.parse_args()
assets=Path(__file__).resolve().parents[1]/'assets'
EYE,BACK=69.,-285.           # sight line, and the offset of optic.js along the bore
CELL=(1028,2,1532,510)       # texels owned by the sight
SCALE,PAD=1.85,4             # texels per millimetre, gutter around each chart
rng=np.random.default_rng(7)

# ---- Carbine -------------------------------------------------------------
raw=(assets/'armory.bin').read_bytes()
n,k=map(int,np.frombuffer(raw,np.uint16,2))
at=len(raw)-13*n-2*k
assert at in (4,8), "unexpected carbine header"
def take(kind,count,width):
    global at
    a=np.frombuffer(raw,kind,count*width,at).reshape(count,width);at+=a.nbytes
    return a
index,position,uv,normal=take(np.uint16,k//3,3),take(np.int16,n,3),take(np.uint16,n,2),take(np.int8,n,3)
words=np.frombuffer((assets/'character-lod.bin').read_bytes(),np.uint16)
levels=[];i=0
while i<len(words):
    count=int(words[i+2]);levels.append(words[i:i+3+count]);i+=3+count
assert tuple(levels[2][:2])==(n,k),'the distant index belongs to another mesh'
distant=levels[2][3:].reshape(-1,3)
atlas=Image.open(assets/'armory.webp').convert('RGB')
size=np.array(atlas.size)
x=uv[:,0]/65535*size[0]
sight=(x>CELL[0]-2)&(x<CELL[2]+2)
index,distant=index[~sight[index].any(1)],distant[~sight[distant].any(1)]
order=np.cumsum(~sight)-1
index,distant=order[index],order[distant]
position,uv,normal=position[~sight],uv[~sight],normal[~sight]

# ---- Sight ---------------------------------------------------------------
P,N,L,C=[],[],[],[]          # position, normal, chart coordinates, chart
near,far,charts=[],[],[]
def chart(paint):
    charts.append(paint);return len(charts)-1
def vertex(p,nrm,s,t,c):
    P.append(p);N.append(nrm);L.append((s,t));C.append(c);return len(P)-1
def tri(out,a,b,c):
    p,q,r=(np.array(P[v]) for v in (a,b,c));f=np.cross(q-p,r-p)
    if np.linalg.norm(f)<1e-6:return
    out.append((a,b,c) if f@(np.array(N[a])+N[b]+N[c])>0 else (a,c,b))
def frame(axis,x,y,z):
    if axis=='z':return lambda a,b,t:(a+x,b+y,t)
    if axis=='x':return lambda a,b,t:(t,a+y,b+z)
    return lambda a,b,t:(b+x,t,a+z)
def lathe(runs,sides,paint,axis='z',x=0,y=EYE,z=0,distance=None,turn=0):
    """Turn smooth runs of [along, radius] about an axis. Runs meet at hard
    edges and face outward when listed from the larger coordinate. distance lists the (run, ring) pairs kept, on every second side."""
    place,free=frame(axis,x,y,z),frame(axis,0,0,0)
    c=chart(paint);wide=max(r for run in runs for _,r in run);rings=[];v=0;last=runs[0][0]
    for run in runs:
        lean=[]
        for (t,r),(T,R) in zip(run,run[1:]):
            l=1/hypot(T-t,R-r);lean.append(((t-T)*l,(R-r)*l))
        kept=[]
        for i,(t,r) in enumerate(run):
            v+=hypot(t-last[0],r-last[1]);last=(t,r)
            a,b=lean[max(0,i-1)],lean[min(i,len(lean)-1)]
            l=1/hypot(a[0]+b[0],a[1]+b[1]);s,u=(a[0]+b[0])*l,(a[1]+b[1])*l
            ring=[]
            for j in range(sides+1):
                q=turn+j/sides*2*pi
                ring.append(vertex(place(r*cos(q),r*sin(q),t),free(s*cos(q),s*sin(q),u),j/sides*2*pi*wide,v,c))
            kept.append(ring)
        rings.append(kept)
        for A,B in zip(kept,kept[1:]):
            for j in range(sides):tri(near,A[j],B[j],B[j+1]);tri(near,A[j],B[j+1],A[j+1])
    if distance:
        path=[rings[a][b] for a,b in distance]
        for A,B in zip(path,path[1:]):
            for j in range(0,sides,2):tri(far,A[j],B[j],B[j+2]);tri(far,A[j],B[j+2],A[j+2])
def disc(t,r,sides,facing,paint,axis='z',x=0,y=EYE,z=0,distance=True,turn=0):
    place,free=frame(axis,x,y,z),frame(axis,0,0,0);c=chart(paint)
    ring=[vertex(place(r*cos(q),r*sin(q),t),free(0,0,facing),r*cos(q)+r,r*sin(q)+r,c)
          for q in (turn+j/sides*2*pi for j in range(sides))]
    for j in range(2,sides):tri(near,ring[0],ring[j-1],ring[j])
    if distance:
        for j in range(4,sides,2):tri(far,ring[0],ring[j-2],ring[j])
def polygon(points,paint,distance=True,fan=None):
    """A flat face, charted in its own plane."""
    p=np.array(points,float);u=p[1]-p[0];u/=np.linalg.norm(u)
    f=sum(np.cross(p[i]-p[0],p[i+1]-p[0]) for i in range(1,len(p)-1));f/=np.linalg.norm(f)
    w=np.cross(f,u);s,t=(p-p[0])@u,(p-p[0])@w;s-=s.min();t-=t.min();c=chart(paint)
    ids=[vertex(tuple(a),tuple(f),b,d,c) for a,b,d in zip(p,s,t)]
    for a,b,d in fan or [(0,i,i+1) for i in range(1,len(p)-1)]:
        for out in (near,far) if distance else (near,):tri(out,ids[a],ids[b],ids[d])
def prism(outline,axis,low,high,paint,skip=(),ends=(True,True),fan=None,distance=True):
    """Extrude an anticlockwise outline: (x, y) along z, or (-z, y) along x."""
    put=(lambda u,v,t:(u,v,t)) if axis=='z' else (lambda u,v,t:(t,v,-u))
    m=len(outline)
    for i in range(m):
        if i in skip:continue
        a,b=outline[i],outline[(i+1)%m]
        polygon([put(*a,high),put(*a,low),put(*b,low),put(*b,high)],paint,distance)
    if ends[1]:polygon([put(*p,high) for p in outline],paint,distance,fan)
    if ends[0]:polygon([put(*p,low) for p in outline[::-1]],paint,distance,fan and [tuple(m-1-i for i in f) for f in fan])

# ---- Finish, as linear steps of sRGB value from local coordinates ---------
BASE,LIP,DEEP=39.,55.,12.
def band(v,a,b,soft=.35):return np.clip((v-a)/soft+.5,0,1)*np.clip((b-v)/soft+.5,0,1)
def mixed(a,b,k):return a+(b-a)*k
def body(p,q,edge):
    """Main tube: eyecup, collar, seams, then the objective with its hood."""
    z=p[:,2];v=np.full(len(p),BASE);r=np.hypot(p[:,0],p[:,1]-EYE)
    v=mixed(v,30.,band(z,-50.6,-40));v=mixed(v,LIP,band(z,-53.6,-51));v=mixed(v,DEEP,band(z,-54.4,-53.5)+band(z,-51.1,-50.3))
    v=mixed(v,LIP+9,band(z,-95.9,-94.6));v=mixed(v,DEEP+7,band(z,-124.5,-96.8))
    v=mixed(v,LIP,band(z,-135.2,-133.6));v=mixed(v,DEEP,band(z,-142.4,-141.2));v=mixed(v,LIP,band(z,-143.4,-142.3))
    v=mixed(v,LIP+3,band(z,-155.5,-153.6))
    bore=(r<16.9)&(z>-60)&(z<-42.5)|(r<19)&(z<-146)&(z>-154.6);v[bore]=9
    return v
def lens(front):
    def paint(p,q,edge):
        x,y=p[:,0]/17,(p[:,1]-EYE)/17;r=np.hypot(x,y)
        # Coated glass: a dark well, a cool sky glint across the upper half
        # and a warm return low down, inside a black retaining ring.
        sky=np.clip(1-abs(y-.38+.25*x*x)/.34,0,1)**1.5*np.clip(1.05-r,0,1);low=np.clip(1-np.hypot(x-.3,y+.42)/.42,0,1)**1.6
        power=1. if front else .45
        rgb=np.stack([12+power*(26*sky+44*low),15+power*(58*sky+14*low),20+power*(74*sky+20*low)],1)
        return rgb*np.clip((.99-r)/.05,.45,1)[:,None]
    return paint
def fluted(cx,cy,axis,count,ranges,seams=()):
    a,b=[(1,2),(0,2),(0,1)][axis]
    def paint(p,q,edge):
        angle=np.arctan2(p[:,b]-cy,p[:,a]-cx);t=p[:,axis];v=np.full(len(p),BASE+2)
        groove=np.clip(.5+.75*np.cos(count*angle),0,1)
        for low,high,crest in ranges:v=mixed(v,mixed(crest,12.,groove),band(t,low,high))
        for low,high in seams:v=mixed(v,DEEP-2,band(t,low,high))
        return v
    return paint
def cap(axis,x,y,z,first):
    knurl=fluted(*[(y,z),(x,z),(x,y)][axis],axis,30,[(first+3.4,first+9.6,LIP+4)])
    def paint(p,q,edge):
        v=knurl(p,q,edge);rgb=np.repeat(v[:,None],3,1)
        seat=band(p[:,axis],first+1.8,first+3.1)[:,None]
        return mixed(rgb,np.array([112.,91,52]),seat)
    return paint
def stud(axis,x,y,z):
    def paint(p,q,edge):
        d=np.delete(p-np.array([x,y,z]),axis,1);r=np.hypot(d[:,0],d[:,1])
        return mixed(mixed(31.,DEEP,band(r,2.8,3.7)),84.,band(r,-1,2.8))
    return paint
def milled(p,q,edge):return mixed(BASE,LIP+16,np.clip(1.1-edge/.55,0,1)*(.45+.55*q))
def slab(p,q,edge):
    v,y=milled(p,q,edge),p[:,1]-EYE
    return mixed(v,8.,band(y,1.4,2.4)+band(y,-7.7,-6.8))
def moulded(p,q,edge):return mixed(31.,52.,np.clip(1.2-edge/.9,0,1)*(.6+.4*q))
def lever(p,q,edge):return np.full(len(p),30.)

# ---- Assembly, from the numbers in src/optic.js ----------------------------
Z=-85.5
lathe([[(-47.5,15.4),(-42.2,16.6)],[(-42.2,16.6),(-42.2,18.1)],[(-42.2,18.1),(-50.5,17.3)],[(-50.5,17.3),(-51.2,18.7),(-61,20.3),(-95.2,20.35)],
  [(-95.2,20.35),(-97,17)],[(-97,17),(-125,17)],[(-125,17),(-133.6,20.35),(-154.3,20.5)],[(-154.3,20.5),(-154.8,18.5)],[(-154.8,18.5),(-147,17)]],
  16,body,distance=[(2,0),(3,2),(3,3),(5,0),(5,1),(6,1),(6,2)],turn=-pi/2)
disc(-47.5,15.4,16,1,lens(False),turn=-pi/2,distance=False)
disc(-147,17,16,-1,lens(True),turn=-pi/2,distance=False)
# In the distance the glass sits flush with the ends of the tube.
for t,r,c in ((-42.2,18.1,1),(-154.3,20.5,-1)):
    glass=[i for i in range(len(P)) if C[i]==(1 if c>0 else 2)]
    rim=[vertex((P[i][0]*r/hypot(P[i][0],P[i][1]-EYE),EYE+(P[i][1]-EYE)*r/hypot(P[i][0],P[i][1]-EYE),t),(0,0,c),*L[i],C[i]) for i in glass[::2]]
    for j in range(2,8):tri(far,rim[0],rim[j-1],rim[j])
prism([(15.4,EYE-13.4),(20.75,EYE-5.6),(20.75,EYE+11),(18,EYE+18),(9.2,EYE+21.3),(-7.2,EYE+21.3),(-14.4,EYE+14.4)],'z',-95.7,-62.7,milled,skip=(6,))
# Battery tube with its fluted cap and rotary switch.
bx,by=20.2,EYE+18.4
battery=fluted(bx,by,2,14,[(-65.4,-55.4,LIP),(-114.6,-102.2,LIP+24),(-120.8,-115.8,LIP+24)],[(-67.2,-65.7),(-101.9,-100.5),(-115.7,-114.7)])
lathe([[(-52.6,5.4),(-54.9,9.2)],[(-54.9,9.2),(-120.9,9.3)],[(-120.9,9.3),(-122.1,7.2)]],10,battery,x=bx,y=by,distance=[(1,0),(1,1)])
for t,r,c in ((-52.6,5.4,1),(-122.1,7.2,-1)):disc(t,r,10,c,milled,x=bx,y=by)
# Adjustment caps and the tether between them, draped over the battery tube.
for axis,where in (('y',dict(x=0,z=Z)),('x',dict(y=EYE,z=Z))):
    first=EYE+20.4 if axis=='y' else 20.4;o={'x':0,'y':0,'z':0,**where}
    lathe([[(first+12.6,7.2),(first+10.2,9.7)],[(first+10.2,9.7),(first,10.1)]],10,cap(1 if axis=='y' else 0,o['x'],o['y'],o['z'],first),axis,**where,distance=[(1,0),(1,1)])
    disc(first+12.6,7.2,10,1,stud(1 if axis=='y' else 0,o['x'],o['y'],o['z']),axis,**where)
strap=[(33.3,0),(33.1,9),(31.7,19),(26.3,28),(14,31.2),(0,33.3)]
c=chart(moulded);rows=[];run=0
for i,(a,b) in enumerate(strap):
    q,r=strap[max(0,i-1)],strap[min(i+1,len(strap)-1)];l=1/hypot(r[0]-q[0],r[1]-q[1]);o=((r[1]-q[1])*l,(q[0]-r[0])*l,0)
    if i:run+=hypot(a-strap[i-1][0],b-strap[i-1][1])
    rows.append([vertex((a,EYE+b,Z+w),o,run,w+5.2,c) for w in (-5.2,5.2)])
for A,B in zip(rows,rows[1:]):tri(near,A[0],B[0],B[1]);tri(near,A[0],B[1],A[1])
for a,b in ((0,2),(2,3),(3,5)):
    A,B=rows[a],rows[b];tri(far,A[0],B[0],B[1]);tri(far,A[0],B[1],A[1])
for w in (-5.2,5.2):
    c=chart(moulded);side=[]
    for i,(a,b) in enumerate(strap):
        o=N[rows[i][0]]
        side.append([vertex((a-o[0]*d,EYE+b-o[1]*d,Z+w),(0,0,1 if w>0 else -1),L[rows[i][0]][0],d,c) for d in (0,2)])
    for A,B in zip(side,side[1:]):tri(near,A[0],B[0],B[1]);tri(near,A[0],B[1],A[1])
# Clamp halves, the yoke below them, and a foot over the rail.
for low,high,inner in ((-23.3,-13.6,1),(13.6,23.3,3)):
    prism([(low,EYE-12.7),(high,EYE-12.7),(high,EYE+8.2),(low,EYE+8.2)],'z',-122.9,-98.2,slab,skip=(inner,))
prism([(-13.9,38),(13.9,38),(13.9,46),(20.9,EYE-15.5),(20.9,EYE-12.7),(-20.9,EYE-12.7),(-20.9,EYE-15.5),(-13.9,46)],
  'z',-122.8,-98.3,milled,skip=(0,4),fan=[(0,1,2),(0,2,7),(7,2,3),(7,3,6),(6,3,4),(6,4,5)])
prism([(59.4,29),(123.2,29),(123.2,37),(98.4,43),(60.4,37.4)],'x',-14.6,14.6,milled,skip=(0,))
lathe([[(-14.4,7.4),(-22.6,7.4)],[(-22.6,7.4),(-23.4,5.6)]],10,fluted(37.4,-93.75,0,16,[(-22.8,-17.4,LIP+8)],[(-17.3,-16)]),'x',y=37.4,z=-93.75,distance=[(0,0),(0,1)])
disc(-23.4,5.6,10,-1,milled,'x',y=37.4,z=-93.75)
P,N,L,C=np.array(P,float),np.array(N,float),np.array(L,float),np.array(C)
N/=np.linalg.norm(N,axis=1)[:,None];P[:,2]+=BACK

# ---- Occlusion -------------------------------------------------------------
near,far=np.array(near),np.array(far)
gun=(position/32767*1000)[index]
gun=gun[(gun[:,:,1].max(1)>15)&(gun[:,:,2].min(1)<BACK-20)&(gun[:,:,2].max(1)>BACK-180)]
solid=np.concatenate([P[near],gun]).astype(np.float32)
rays=np.arange(40)+.5;tilt=np.sqrt(rays/40);spin=rays*pi*(1+5**.5)
rays=np.stack([tilt*np.cos(spin),tilt*np.sin(spin),np.sqrt(1-tilt*tilt)],1).astype(np.float32)
def openness(job):
    """Share of a cosine-weighted hemisphere that leaves the sight."""
    origin,facing=job;out=np.zeros(len(origin),np.float32)
    for i,(o,m) in enumerate(zip(origin,facing)):
        # Only surfaces in front of the texel and within reach can shade it.
        r=solid-o;block=solid[((r@m).max(1)>.02)&(np.abs(r).min(1).max(1)<70)]
        if not len(block):out[i]=1;continue
        a,e,f=block[:,0],block[:,1]-block[:,0],block[:,2]-block[:,0]
        u=np.cross(m,(1,0,0) if abs(m[0])<.8 else (0,1,0));u/=np.linalg.norm(u)
        d=(rays@np.stack([u,np.cross(m,u),m])).astype(np.float32)
        s=o-a;q=np.cross(s,e);h=np.cross(d[:,None],f[None]);det=(h*e).sum(2)
        with np.errstate(divide='ignore',invalid='ignore'):
            g=1/det;b=(h*s).sum(2)*g;c=(d@q.T)*g;t=(f*q).sum(1)*g
            hit=(b>=0)&(c>=0)&(b+c<=1)&(t>.02)&(t<70)
        # Short rays count in full, distant surfaces let light around them.
        out[i]=1-np.where(hit,1-t/90,0).max(1).mean()
    return out
def shade(p,m,pool):
    origin=(p+m*.12).astype(np.float32)
    return np.concatenate(pool.map(openness,[(origin[i:i+300],m[i:i+300].astype(np.float32)) for i in range(0,len(origin),300)]))

# ---- Charts ----------------------------------------------------------------
boxes=[]
for c in range(len(charts)):
    b=L[C==c];boxes.append((b.min(0),np.ceil((b.max(0)-b.min(0))*SCALE).astype(int)+1))
turned=[h>w for _,(w,h) in boxes];slots={};x,y,row=CELL[0],CELL[1],0
for c in sorted(range(len(charts)),key=lambda c:-min(boxes[c][1])):
    w,h=sorted(boxes[c][1])[::-1]+np.array(2*PAD)
    if x+w>CELL[2]:x,y,row=CELL[0],y+row,0
    slots[c]=(x+PAD,y+PAD);x+=w;row=max(row,h)
assert y+row<=CELL[3],f'charts need {y+row} rows'
texel=np.zeros_like(L)
for i,c in enumerate(C):
    s=(L[i]-boxes[c][0])*SCALE;texel[i]=np.array(slots[c])+.5+(s[::-1] if turned[c] else s)
H,W=CELL[3]-CELL[1],CELL[2]-CELL[0]
canvas=np.full((H,W,3),24.);covered=np.zeros((H,W),bool);kept=np.ones(len(near),bool)
def smooth_noise(step,shape):
    small=Image.fromarray(rng.random((shape[0]//step+2,shape[1]//step+2)).astype(np.float32))
    return np.asarray(small.resize((shape[1],shape[0]),Image.BICUBIC))
wear=smooth_noise(9,(H,W));grain=rng.normal(0,1.5,(H,W))+3*(smooth_noise(24,(H,W))-.5)
with get_context("fork").Pool(5) as pool:
    # Drop faces buried in the assembly, sampled well inside each triangle.
    weights=np.array([(a,b,1-a-b) for a in (.04,.2,.36,.52,.68,.92) for b in (.04,.2,.36,.52,.68,.92) if a+b<.98])
    samples=np.einsum('wk,tkd->twd',weights,P[near]);face=np.cross(P[near][:,1]-P[near][:,0],P[near][:,2]-P[near][:,0])
    face/=np.linalg.norm(face,axis=1)[:,None]
    kept=shade(samples.reshape(-1,3),np.repeat(face,len(weights),0),pool).reshape(len(near),-1).max(1)>.12
    for c in range(len(charts)):
        faces=near[C[near[:,0]]==c];x0,y0=slots[c];w,h=boxes[c][1][::-1] if turned[c] else boxes[c][1]
        X,Y=np.meshgrid(np.arange(x0-PAD+1,x0+w+PAD-1),np.arange(y0-PAD+1,y0+h+PAD-1));X,Y=X.ravel(),Y.ravel()
        best=np.full(len(X),-1e9);p=np.zeros((len(X),3));m=np.zeros((len(X),3))
        for f in faces:
            a,b,d=texel[f];area=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
            if abs(area)<1e-6:continue
            u=((X+.5-a[0])*(d[1]-a[1])-(Y+.5-a[1])*(d[0]-a[0]))/area
            v=((b[0]-a[0])*(Y+.5-a[1])-(b[1]-a[1])*(X+.5-a[0]))/area
            g=np.stack([1-u-v,u,v],1);inside=g.min(1);pick=inside>best
            # Outside the outline, hold the nearest edge for the gutters.
            g=np.clip(g,0,1);g/=g.sum(1)[:,None]
            best[pick]=inside[pick];p[pick]=(g@P[f])[pick];m[pick]=(g@N[f])[pick]
        m/=np.linalg.norm(m,axis=1)[:,None]
        # Distance to the outline of a flat face, for the broken edges.
        edge=np.full(len(X),9.);seen={}
        for f in faces:
            for i,j in ((0,1),(1,2),(2,0)):seen.setdefault(tuple(sorted((f[i],f[j]))),[]).append(f)
        for (i,j),used in seen.items():
            if len(used)>1:continue
            a,d=texel[i],texel[j]-texel[i];o=np.stack([X+.5,Y+.5],1)-a;s=np.clip(o@d/(d@d),0,1)
            edge=np.minimum(edge,np.hypot(*(o-s[:,None]*d).T)/SCALE)
        # Trace every second texel, then fill in between.
        rows,cols=h+2*PAD-2,w+2*PAD-2;grid=np.zeros((rows,cols),bool);grid[::2,::2]=True;pick=grid.ravel()
        light=shade(p[pick],m[pick],pool).reshape(grid[::2,::2].shape)
        light=np.asarray(Image.fromarray(light).resize((light.shape[1]*2,light.shape[0]*2),Image.BILINEAR))[:rows,:cols].ravel()
        q=p.copy();q[:,2]-=BACK
        iy,ix=Y-CELL[1],X-CELL[0]
        value=np.asarray(charts[c](q,wear[iy,ix],edge),float)
        if value.ndim<2:value=np.repeat(value[:,None],3,1)*np.array([.97,1.,1.045])
        value=value+grain[iy,ix][:,None]*np.clip(value/40,.2,1)
        canvas[iy,ix]=np.clip(value*(.3+.7*light[:,None]**.8),3,235)
near=near[kept]

# ---- Pack --------------------------------------------------------------------
sheet=np.array(atlas);sheet[CELL[1]:CELL[3],CELL[0]:CELL[2]]=np.round(canvas).astype(np.uint8)
used=np.unique(np.concatenate([near.ravel(),far.ravel()]));slot=np.full(len(P),-1);slot[used]=np.arange(len(used))+len(position)
index=np.concatenate([index,slot[near]]);distant=np.concatenate([distant,slot[far]])
position=np.concatenate([position,np.round(P[used]/1000*32767)]);normal=np.concatenate([normal,np.round(N[used]*127)])
uv=np.concatenate([uv,np.round(texel[used]/size*65535)])
data,levels[2]=pack_carbine(position,uv,normal,index,distant)
image=BytesIO();Image.fromarray(sheet).save(image,'WEBP',quality=args.quality,method=6)
(assets/'armory.bin').write_bytes(data);(assets/'armory.webp').write_bytes(image.getvalue())
(assets/'character-lod.bin').write_bytes(np.concatenate(levels).astype(np.uint16).tobytes())
print(f'sight: {len(near)} near and {len(far)} distant triangles, {len(used)} vertices; atlas rows {y+row-CELL[1]}/{H}')
print(f'carbine: {levels[2][1]//3} near and {levels[2][2]//3} distant; {len(data)} byte mesh, {image.tell()} byte atlas')
