"""Compose the street in front of the clinic from CC0 surface scans.

python tools/bake-street.py SCANS [assets/street.webp] [draft divisor]

SCANS holds the 1K diffuse, displacement and OpenGL normal JPEGs from Poly Haven
(https://polyhaven.com/license, CC0). For each NAME listed in SCAN use
https://polyhaven.com/a/NAME and save as NAME_diff.jpg, NAME_disp.jpg and
NAME_nor_gl.jpg, omitting the _1k suffix. Relief and small cast shadows use
the game's fixed sun. Requires NumPy, SciPy and Pillow.
"""
from pathlib import Path
import subprocess,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates

scans=Path(sys.argv[1])
out=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/'assets/street.webp'
# Reserve most texels for the approach to the clinic. See streetSurface.js.
draft=int(sys.argv[3]) if len(sys.argv)>3 else 1
WIDTH,FULL=2048//draft,1152//draft
# The overlap covers the filter kernels and the small cast shadows.
STRIPS,MARGIN=12,24
if len(sys.argv)<5:
    with tempfile.TemporaryDirectory() as d:
        def strip(k):
            part=f'{d}/{k}.npy'
            subprocess.run([sys.executable,__file__,str(scans),part,str(draft),str(k)],check=True)
            return np.load(part)
        with ThreadPoolExecutor(2) as pool:image=np.vstack(list(pool.map(strip,range(STRIPS))))
    Image.fromarray(image).save(out,quality=76,method=6)
    print(out,out.stat().st_size,'mean',image.mean((0,1)).round());sys.exit()
index=int(sys.argv[4]);first,last=FULL*index//STRIPS,FULL*(index+1)//STRIPS
start=max(0,first-MARGIN);HEIGHT=min(FULL,last+MARGIN)-start
density=1280/(12*draft)
def axis(offset,length,pixels,metres):
    return np.interp((offset+np.arange(length)+.5)*draft,pixels,metres).astype(np.float32)
wx=axis(0,WIDTH,[0,160,384,1664,1888,2048],[-17.5,-10,-6,6,10,17.5])
wz=axis(start,HEIGHT,[0,96,928,1152],[13,15,23,27])
X,Z=np.meshgrid(wx,wz)
PX,PZ=np.gradient(wx)[None,:],np.gradient(wz)[:,None]
SUN=np.array([35,42,29],np.float32);SUN/=np.linalg.norm(SUN)

def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):
    return a+(b-a)*(t[...,None] if np.ndim(a)==3 and np.ndim(t)==2 else t)
def lattice(x,z,seed):
    g=np.random.default_rng(seed).random((128,128),np.float32)
    i,j=np.floor(x),np.floor(z);f,h=x-i,z-j
    f=f*f*f*(f*(f*6-15)+10);h=h*h*h*(h*(h*6-15)+10)
    i=i.astype(np.int32)&127;j=j.astype(np.int32)&127;I=(i+1)&127;J=(j+1)&127
    return (g[j,i]*(1-f)+g[j,I]*f)*(1-h)+(g[J,i]*(1-f)+g[J,I]*f)*h
def noise(size,seed,octaves=4,x=None,z=None):
    """Rotated octaves keep the lattice directions out of the result."""
    x=X if x is None else x;z=Z if z is None else z
    total=0;gain=1;norm=0
    for k in range(octaves):
        a=.61+k*1.37+seed;c,s=np.float32([np.cos(a)/size*2**k,np.sin(a)/size*2**k])
        total=total+gain*lattice(x*c+z*s+31.7,z*c-x*s+17.3,seed*31+k)
        norm+=gain;gain*=.53
    return smooth(.24,.76,total/norm)

cache={}
def load(name):
    if name not in cache:
        size,relief=SCAN[name];n=int(size*density*1.12)
        def read(kind,mode):
            im=Image.open(scans/f'{name}_{kind}.jpg').convert(mode).resize((n,n),Image.LANCZOS)
            return np.asarray(im,np.float32)/255
        color=read('diff','RGB')**2.2
        disp=read('disp','L');lo,hi=np.percentile(disp,(1,99)).astype(np.float32)
        normal=read('nor_gl','RGB')*2-1
        slope=-normal[...,:2]/np.maximum(normal[...,2:],.25)*relief
        cache[name]=np.dstack([color,np.clip((disp-lo)/(hi-lo),0,1),slope[...,0],-slope[...,1]])
    return cache[name]
SCAN={ # tile size in metres, strength of the scanned normals
 'asphalt_01':(2.08,.8),'asphalt_02':(3.,.8),'asphalt_04':(4.04,.9),'road_damaged':(2.2,.8),
 'rubble':(2.,.9),'concrete_debris':(2.,.9),'sandy_gravel':(2.1,1.),
 'stadium_limestone_gravel_floor':(2.,1.),'cracked_concrete':(2.,.9),'concrete_pavement':(1.8,.8)}

def scan(name,seed,turns=3,patch=1.7,angle=None):
    """RGB, height, downhill slope. Differently turned copies meet along
    irregular seams, chosen where each copy happens to stand proud."""
    src=load(name);size=SCAN[name][0];n=src.shape[0]
    random=np.random.default_rng(seed);best=None
    for k in range(turns):
        a=random.random()*6.283 if angle is None else angle
        c,s=np.float32([np.cos(a),np.sin(a)]);du,dv=random.random(2).astype(np.float32)*size
        U=((X*c+Z*s+du)/size*n)%n;V=((Z*c-X*s+dv)/size*n)%n
        layer=np.empty((HEIGHT,WIDTH,6),np.float32)
        for q in range(6):
            map_coordinates(src[...,q],(V,U),layer[...,q],order=1,mode='grid-wrap')
        gx,gz=layer[...,4].copy(),layer[...,5].copy()
        layer[...,4]=gx*c-gz*s;layer[...,5]=gx*s+gz*c
        if turns==1:return layer
        weight=noise(patch,seed*7+k,3)+.16*layer[...,3]
        if best is None:best,total=layer,weight
        else:
            t=smooth(-.05,.05,weight-total)
            best=mix(best,layer,t);total=np.maximum(total,weight)
    return best

def tint(name,layer,color,amount=1,contrast=1):
    """Keep the scan's variation and move its average to a linear colour."""
    c=layer[...,:3];mean=load(name)[...,:3].mean((0,1))
    grey=c.mean(-1,keepdims=True)/mean.mean()
    own=mix(grey,c/mean,.55)
    layer[...,:3]=np.asarray(color,np.float32)*np.maximum(.04,1+(own-1)*contrast)*amount+c*(1-amount)
    return layer
def lin(h):return (np.array([h>>16,h>>8&255,h&255],np.float32)/255)**2.2

def segment(ax,az,bx,bz,x=None,z=None):
    x=X if x is None else x;z=Z if z is None else z
    dx,dz=bx-ax,bz-az
    t=np.clip(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1)
    return np.hypot(x-ax-t*dx,z-az-t*dz),t
def curve(points,n=28):
    p=np.array(points,np.float32);p=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);r=[]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            r.append(.5*(2*p[i]+(p[i+1]-p[i-1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(3*p[i]-p[i-1]-3*p[i+1]+p[i+2])*t**3))
    return np.array(r+[p[-2]],np.float32)
def along(points):
    """Signed offset from a polyline and distance travelled along it."""
    p=curve(points);lengths=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    best=np.full(X.shape,1e9,np.float32);side=np.zeros_like(best);travel=np.zeros_like(best)
    for i in range(len(p)-1):
        (ax,az),(bx,bz)=p[i],p[i+1]
        m=1.3
        i0,i1=np.searchsorted(wx,[min(ax,bx)-m,max(ax,bx)+m]);j0,j1=np.searchsorted(wz,[min(az,bz)-m,max(az,bz)+m])
        if i0>=i1 or j0>=j1:continue
        w=np.s_[j0:j1,i0:i1];d,t=segment(ax,az,bx,bz,X[w],Z[w])
        near=d<best[w]
        s=np.sign((bx-ax)*(Z[w]-az)-(bz-az)*(X[w]-ax))
        best[w]=np.where(near,d,best[w]);side[w]=np.where(near,d*s,side[w])
        travel[w]=np.where(near,lengths[i]+t*(lengths[i+1]-lengths[i]),travel[w])
    side[best>1e8]=99
    return side,travel,lengths[-1]
def rect(cx,cz,w,d,a=0,x=None,z=None):
    """Signed distance to a rectangle."""
    x=(X if x is None else x)-cx;z=(Z if z is None else z)-cz
    c,s=np.float32([np.cos(a),np.sin(a)]);p=np.abs(x*c-z*s)-w/2;q=np.abs(x*s+z*c)-d/2
    return np.hypot(np.maximum(p,0),np.maximum(q,0))+np.minimum(np.maximum(p,q),0)
def blob(cx,cz,rx,rz,a=0):
    x,z=X-cx,Z-cz;c,s=np.cos(a),np.sin(a)
    return np.hypot((x*c-z*s)/rx,(x*s+z*c)/rz)

# Ragged coordinates for every hand-placed edge.
warpX=(noise(.9,3,4)-.5);warpZ=(noise(.9,4,4)-.5)
fine=noise(.13,5,3);cloud=noise(2.6,6,5);drift=noise(1.1,7,5);patchy=noise(.42,8,4)

# ---- Road structure -------------------------------------------------------
road=mix(tint('asphalt_04',scan('asphalt_04',11),lin(0x77736e),contrast=1.05),tint('asphalt_02',scan('asphalt_02',12,4,2.3),lin(0x686560),contrast=.8),smooth(.36,.7,noise(3.1,13,4))*.87)
tone=.77+.39*cloud
road[...,:3]*=tone[...,None]
height=road[...,3]*.006
# A utility trench cut through the street and closed with newer asphalt.
newer=tint('asphalt_01',scan('asphalt_01',14,3),lin(0x57544f),contrast=1.2)
trench=np.minimum(rect(-2.32,21.35,1.16,8.7,.035,X+.05*warpX,Z+.05*warpZ),rect(6.1,21.05,2.7,1.72,-.05,X+.07*warpX,Z+.07*warpZ))
inside=smooth(.012,-.012,trench)
road=mix(road,newer,inside);height-=inside*.009*(1+.5*drift)
seal=smooth(.052,.022,np.abs(trench+.012*(fine-.5)))*smooth(.2,.48,noise(.8,15,3))
# Fatigue cracks gather around the trench and the places that took a blast.
crack=scan('cracked_concrete',16,3,1.9)
gap=smooth(.59,.2,crack[...,3])
stress=np.clip(np.maximum.reduce([1-blob(-2.05,18.45,3.1,2.15,.33),1-blob(5.16,20.96,2.23,1.78,-.54),1-blob(-5.6,18.8,3.4,2.4),1-blob(3.3,16.3,2.5,1.4),
    .7*smooth(.75,.0,np.abs(trench)),1-blob(7.5,23.2,2.9,1.8)])+.55*(drift-.62),0,1)
gap*=smooth(.1,.42,stress)
height-=gap*.017
# Flaked surfacing. A tyre passing over a weakened edge exposes older binder.
pocks=tint('road_damaged',scan('road_damaged',17,2),lin(0x665446),contrast=.71)
wear=smooth(.54,.25,pocks[...,3])*smooth(.34,.74,.52*stress+.48*patchy+.15*drift)
road=mix(road,pocks,wear*.83)
height-=.018*wear
del pocks,newer
# Longitudinal joint between the two paving passes.
joint=np.abs(Z-20.42+.13*warpX+.05*np.sin(X*.7))
joint=smooth(.017,.004,joint+.008*fine)*smooth(.35,.6,noise(1.7,18,3))
height-=joint*.009

albedo=road[...,:3].copy();slope=road[...,4:6]*.75
albedo=mix(albedo,lin(0x34302b),np.clip(seal*.8+gap*.88+joint*.7,0,.9))

# Lane and ambulance-bay paint. Traffic wears the high aggregate first.
def painted(mask,color,keep,seed):
    global albedo
    wear=smooth(keep-.17,keep+.17,.58*noise(.55,seed,5)+.42*road[...,3]+.21*(fine-.5))
    albedo=mix(albedo,lin(color)[None,None]*(.82+.36*road[...,3:4]),mask*(1-wear)*.82*(1-gap))
wob=.018*(fine-.5)
dash=np.abs(((X+1.85)%3.7)-1.85)
painted(smooth(.062,.05,np.abs(Z-19.06+.02*warpX)+wob)*smooth(.95,.93,dash+wob),0xc3a565,.43,21)
bay=smooth(.055,.043,np.abs(rect(8.4,17.05,6.3,3.05,.0))+wob)
stripe=np.abs(((X+Z)%1.24)-.62);bay=np.maximum(bay,smooth(.06,.045,stripe+wob)*(rect(6.15,17.05,1.75,3.0)<0))
painted(bay,0xc9c2b2,.49,22)

# ---- Blast ----------------------------------------------------------------
def star(cx,cz,seed,inner,reach,rays,fan):
    """A mortar splash: one pit and tapering scars thrown forwards."""
    rng=np.random.default_rng(seed);pit=smooth(1.15,.2,blob(cx,cz,inner,inner*.82,.4)+.55*(patchy-.5))
    scars=np.zeros_like(X)
    for _ in range(rays):
        a=fan+rng.normal()*1.15;r=inner*(1.05+rng.random()*.6)+rng.random()**1.7*reach
        l=(.05+.22*rng.random())*(1-.45*r/reach);w=.011+.021*rng.random()
        ax,az=cx+np.cos(a)*r,cz+np.sin(a)*r;bx,bz=ax+np.cos(a)*l,az+np.sin(a)*l
        i0,i1=np.searchsorted(wx,[min(ax,bx)-.1,max(ax,bx)+.1]);j0,j1=np.searchsorted(wz,[min(az,bz)-.1,max(az,bz)+.1])
        s=np.s_[j0:j1,i0:i1];d,t=segment(ax,az,bx,bz,X[s],Z[s])
        scars[s]=np.maximum(scars[s],smooth(1.2,.3,d/(w*(1-.7*t))+.9*(fine[s]-.5)))
    return pit,scars
base=scan('stadium_limestone_gravel_floor',24,3)
broken=tint('stadium_limestone_gravel_floor',base.copy(),lin(0x9b8f7e),contrast=1.55)
for args in [(-2.05,18.45,31,.42,1.86,98,-.61),(2.35,20.75,32,.12,.65,31,2.1),(-7.7,21.0,33,.18,.95,54,2.6),(7.3,22.95,34,.21,1.2,66,.5)]:
    pit,scars=star(*args)
    hit=np.maximum(pit,scars*.9)
    albedo=mix(albedo,broken[...,:3]*(1-.34*pit[...,None]),hit*.88)
    slope=mix(slope,broken[...,4:6],pit*.8)
    height-=pit*.021+scars*.012
del broken

# ---- Loose cover: how much fine dust lies where ----------------------------
WRECK=(-5.83,18.45)
curbs=np.minimum(np.abs(Z-15.2),np.abs(Z-25.6))
objects=np.minimum.reduce([rect(3.9,18.3,3.19,.6),rect(-9.75,22.17,3.7,.6),rect(8.14,24.74,4.42,.6),
    rect(0,26.2,25,.6),rect(-14.2,16.9,.6,14),rect(14.2,16.9,.6,14),rect(10.86,22.3,3.1,2.6),rect(*WRECK,4.2,1.7)])
lee=np.minimum.reduce([rect(3.75,18.72,3.0,.5),rect(-9.9,22.6,3.5,.5),rect(8.0,25.1,4.2,.5)])
dust=.28+.46*(cloud-.5)+.36*(drift-.5)
dust+=.64*smooth(1.35,.05,curbs+.7*(drift-.5))+.34*smooth(.75,0,objects+.35*(drift-.5))+.25*smooth(.7,0,lee+.4*(drift-.5))
dust+=.62*smooth(1.25,.2,blob(-3.6,15.9,3.5,1.75)+.7*(drift-.5))+.52*smooth(1.25,.2,blob(3.6,15.9,3.2,1.5)+.7*(drift-.5))
dust+=.3*smooth(1.2,.3,blob(10.4,21.7,3.9,2.6)+.6*(drift-.5))
dust-=.34*smooth(1.3,.3,blob(.35,18.7,1.5,4.6,.12)+.5*(drift-.5)) # everyone uses the same way in
dust-=.22*inside*(.4+cloud)

marks=np.zeros_like(X);rubber=np.zeros_like(X);ridge=np.zeros_like(X);tread=np.zeros_like(X)
def tyres(points,gauge,weight,width=.225,fade=(0,0),black=0,seed=1):
    global marks,rubber,ridge,tread
    side,travel,length=along(points)
    ends=smooth(0,fade[0]+.01,travel)*smooth(0,fade[1]+.01,length-travel)
    broken=.1+1.05*noise(1.5,seed+60,5)
    streak=smooth(.25,.6,noise(.5,seed+70,4)) if black else 0
    for s in (-1,1):
        d=np.abs(side-s*gauge/2+.022*np.sin(travel*1.7+s))
        core=smooth(width/2+.05,width/2-.06,d+.1*(patchy-.5)+.03*(fine-.5))*ends*broken
        marks=np.maximum(marks,core*weight)
        rubber=np.maximum(rubber,core*black*streak)
        ridge=np.maximum(ridge,smooth(.055,.0,np.abs(d-width/2-.045)+.05*(patchy-.5))*ends*weight*broken)
        chevron=np.abs(((travel+.42*np.abs(side-s*gauge/2))/.066)%1-.5)*2
        tread=np.maximum(tread,core*smooth(.3,.62,chevron)*weight)
tyres([(-13.6,20.7),(-8,21.5),(-3,20.55),(3,20.25),(8.5,20.75),(13.8,20.3)],1.52,.62,seed=1)
tyres([(-1.2,27.2),(-.7,24.3),(1.3,21.8),(5.2,20.2),(9.6,19.5),(13.8,19.9)],1.56,.95,.235,seed=2)
tyres([(13.7,18.4),(9.7,19.4),(6.6,19.1),(5.6,17.6),(6.1,15.7)],1.47,.7,.21,(1.2,.4),seed=3)
tyres([(-3.9,25.2),(-1.9,23.2),(.3,20.9),(1.7,19.35)],1.5,.8,.21,(1.9,.12),.8,seed=4)
dust-=marks*.4;dust+=ridge*.22*smooth(.25,.65,noise(.6,71,4))

# Boot soles lift the dust along the approach. Prints overlap and point home.
prints=np.zeros_like(X);rng=np.random.default_rng(44)
def walk(points,weight):
    p=curve(points,40);d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];s=rng.random()*.5;k=0
    while s<d[-1]-.2:
        x,z=np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1]);x2,z2=np.interp(s+.1,d,p[:,0]),np.interp(s+.1,d,p[:,1])
        a=np.arctan2(z2-z,x2-x)+rng.normal()*.13;o=(.1 if k%2 else -.1)+rng.normal()*.03
        x-=np.sin(a)*o;z+=np.cos(a)*o;c,n=np.cos(a),np.sin(a)
        i0,i1=np.searchsorted(wx,[x-.24,x+.24]);j0,j1=np.searchsorted(wz,[z-.24,z+.24]);w=np.s_[j0:j1,i0:i1]
        f=(X[w]-x)*c+(Z[w]-z)*n;g=(Z[w]-z)*c-(X[w]-x)*n
        sole=np.minimum(np.hypot((f-.045)/.1,g/.05),np.hypot((f+.095)/.047,g/.037))
        lug=.72+.28*(np.abs((f/.026)%1-.5)>.17)
        prints[w]=np.maximum(prints[w],smooth(1.12,.75,sole)*lug*weight*rng.uniform(.35,1))
        s+=rng.uniform(.62,.82);k+=1
for path,w in [([(.6,25.4),(.2,21.6),(.6,18),(.1,15)],.9),([(-.9,25),(-.7,21),(-.4,17.6),(-.5,15)],.75),
    ([(1.9,24.6),(1.5,21),(1.1,18),(.7,15)],.8),([(-3.4,23.9),(-2.6,20),(-1.2,16.8),(-.9,15)],.7),
    ([(2.6,20),(4.4,20),(7.2,21.6),(9.6,24.2)],.75),([(-1,22.7),(-5,22),(-8.4,20.4),(-12.8,19.7)],.65)]:walk(path,w)
dust-=prints*.34

sand=mix(tint('sandy_gravel',scan('sandy_gravel',41),lin(0xa3947d),contrast=1.25),tint('stadium_limestone_gravel_floor',base,lin(0x988872),contrast=1.2),smooth(.44,.72,noise(1.4,42,4)))
# Grains settle in the open texture before they hide the aggregate.
cover=smooth(-.2,.3,dust-.17-.42*road[...,3]+.23*(patchy-.5)+.12*(fine-.5))
film=np.clip(.18+.44*dust,0,.62)
albedo=mix(albedo,lin(0x988a76)[None,None]*(.78+.44*road[...,3:4]),film*(1-.55*marks))
albedo=mix(albedo,sand[...,:3]*(.9+.17*drift)[...,None],cover*.86)
slope=mix(slope,sand[...,4:6]*.9,cover*.85)
height=height*(1-.55*cover)+cover*.004*(.5+drift)+ridge*.0038-tread*.0031*smooth(.15,.63,patchy)-prints*.0045

# ---- Rubber, soot, oil and dried runoff ------------------------------------
albedo*=(1-.53*rubber*(.43+.45*road[...,3]+.23*tread))[...,None]
def soot(cx,cz,r,seed,strength):
    dx,dz=X-cx,Z-cz;d=np.hypot(dx*.86,dz)/r;a=np.arctan2(dz,dx)
    rays=noise(.34,seed,3,np.cos(a)*1.4+d*.11,np.sin(a)*1.4)
    body=smooth(1.05,.12,d+.38*(drift-.5)+.4*(rays-.5))
    return np.clip(body*(.72+.5*cloud),0,1)*strength
burn=np.maximum(soot(-5.3,18.6,3.0,51,.93),soot(10.6,17.2,1.75,52,.42))
burn=np.maximum(burn,soot(-2.05,18.45,1.84,53,.86))
def runoff(points,w,seed,spread=0):
    side,travel,length=along(points);t=travel/length
    d=np.abs(side+.16*(noise(.5,seed,4)-.5))/(w*(.55+spread*t+.5*noise(.8,seed+1,3)))
    return smooth(1.05,.75,d)*smooth(1,.82,t+.2*(drift-.5)),smooth(.22,.02,np.abs(d-.95))*smooth(1,.8,t)
wet,line=runoff([(-4.5,19.4),(-3.6,20.3),(-3.35,21.6),(-2.95,22.9),(-3.1,24.6)],.17,54,.5)
wet2,line2=runoff([(4.3,15.35),(2.2,15.42),(.5,15.6),(-.6,16.2),(-1,17.1)],.2,56,.4)
wet3,line3=runoff([(9.5,18.0),(8.6,18.6),(8.3,19.7),(7.5,20.6)],.12,58,.6)
oil=np.maximum(wet*.85,np.maximum(wet3*.8,smooth(1.1,.3,blob(9.5,17.6,.75,.5)+.8*(patchy-.5))*.8))
for cx,cz,r in [(1.5,22.7,.2),(1.75,22.95,.07),(-7.9,23.3,.26),(5.0,21.9,.15)]:
    oil=np.maximum(oil,smooth(1.15,.5,blob(cx,cz,r,r*.8)+.7*(patchy-.5))*.6)
albedo*=(1-.56*oil-.22*wet2)[...,None]
albedo=mix(albedo,lin(0xb8a88e),np.clip(line2*.42+line*.14,0,1))
char=lin(0x24211e)[None,None]*(.65+.75*road[...,3:4]+.25*fine[...,None])
albedo=mix(albedo,char,burn*(.94-.32*cover*fine))
del char,base,road

# ---- Iron cover in a concrete collar ----------------------------------------
mx,mz=-.62,16.92;r=np.hypot(X-mx,Z-mz);iron=smooth(.318,.306,r)
collar=smooth(.012,-.012,rect(mx,mz,.98,.96,.1,X+.03*warpX,Z+.03*warpZ))
paving=tint('cracked_concrete',scan('cracked_concrete',26,1),lin(0x93897a),contrast=.85)
albedo=mix(albedo,paving[...,:3],collar*(1-iron)*.75*(1-.5*cover));slope=mix(slope,paving[...,4:6],collar*.6)
c,s=np.float32([np.cos(.31),np.sin(.31)]);p,q=(X-mx)*c+(Z-mz)*s,(Z-mz)*c-(X-mx)*s
bars=np.minimum(np.abs((p/.052)%1-.5),np.abs((q/.052)%1-.5))
raised=smooth(.13,.22,bars)*(r<.262)+smooth(.02,.008,np.abs(r-.285))
albedo=mix(albedo,mix(lin(0x4b443c)[None,None],lin(0x7d7263)[None,None],np.clip(raised*.7+.35*patchy,0,1)[...,None]),iron*(1-.42*cover))
height+=iron*raised*.005-smooth(.016,.004,np.abs(r-.318))*.014-collar*(np.abs(rect(mx,mz,.98,.96,.1))<.012)*.008

# ---- Pavers behind each kerb -------------------------------------------------
walkway=np.maximum(smooth(14.98,14.9,Z),smooth(25.82,25.9,Z))
slab=tint('concrete_pavement',scan('concrete_pavement',27,1,angle=0),lin(0x8d8271),contrast=1.15)
slab[...,:3]*=(.76+.42*cloud)[...,None]
fill=smooth(-.1,.4,dust-.3-.5*slab[...,3]+.35*(drift-.5))
slab[...,:3]=mix(slab[...,:3],sand[...,:3],fill*.8)
albedo=mix(albedo,slab[...,:3],walkway);slope=mix(slope,slab[...,4:6],walkway*(1-.6*fill))
height=mix(height,slab[...,3]*.006*(1-fill),walkway)

# ---- Fallen masonry: powder, then chips, then broken plaster ------------------
fall=np.maximum.reduce([
    1.12*smooth(1.35,.25,blob(-3.7,15.15,3.1,1.5)+.55*(drift-.5)),
    1.04*smooth(1.35,.25,blob(3.7,15.2,2.8,1.4)+.55*(drift-.5)),
    .95*smooth(1.3,.3,blob(-10.4,14.7,3.4,2.2)+.6*(drift-.5)),
    1.*smooth(1.3,.35,blob(10.8,22.3,3.1,2.4)+.6*(drift-.5)),
    .6*smooth(1.2,.2,blob(-1.35,17.05,1.6,.65,.55)+.7*(drift-.5)),
    .57*smooth(1.2,.2,blob(2.1,17.6,1.1,.45,-.5)+.7*(drift-.5)),
    .55*smooth(1.2,.2,blob(-3.4,22.3,1.35,.55,.9)+.8*(drift-.5)),
    .5*smooth(1.2,.2,blob(5.6,24.1,1.6,.5,-.2)+.8*(drift-.5)),
    .54*smooth(.55,.02,np.abs(Z-15.33)+.5*(drift-.5)),
    .5*smooth(.42,.02,np.abs(Z-25.5)+.4*(drift-.5)),
    .55*smooth(.5,.0,np.minimum(rect(3.9,18.3,3.19,.6),rect(-9.75,22.17,3.7,.6))+.6*(drift-.4)),
    .62*smooth(14.95,13.6,Z)*smooth(2.3,4.5,np.abs(X))])
fall-=.5*marks+.3*smooth(1.1,.3,blob(.2,17.4,.95,3.2)+.4*(drift-.5))
chips=tint('concrete_debris',scan('concrete_debris',43,4,1.3),lin(0x90856f),contrast=1.0)
chunk=tint('rubble',scan('rubble',45,4,1.3),lin(0x9a8f80),contrast=.85)
def scatter(layer,amount,edge,depth):
    global albedo,slope,height
    lift=layer[...,3]-(1-amount)
    m=smooth(0,edge,lift)*smooth(.02,.12,amount)
    albedo=mix(albedo,layer[...,:3],m);slope=mix(slope,layer[...,4:6],m)
    height+=m*np.clip(lift,0,.55)*depth
scatter(chips,np.clip(fall*.92+.13*(patchy-.5),0,.93),.07,.03)
scatter(chunk,np.clip(fall*1.02-.36+.24*(drift-.5),0,.8),.045,.055)

# Spalled edge of the utility repair, and a smaller washout on the east.
# Fractures continue through the dust. The cut through the blacktop casts a
# short shadow onto the aggregate. The lifted fragments are in streetSurface.js.
impact=blob(-2.05,18.45,.7,.47,.43)
washout=np.minimum(blob(4.88,20.86,.21,.78,-.19),blob(5.15,21.57,.42,.18,-.34))
d=np.minimum(impact,washout)
edge=d+.63*warpX+.44*(patchy-.5)+.19*(fine-.5)-.32*gap
pit=smooth(1.05,.94,edge)
rim=smooth(.41,0,np.abs(edge-1))
fissure=smooth(.62,.23,crack[...,3])*smooth(3.6,1.2,d+warpZ)*(1-pit)
albedo*=(1-.6*fissure-.56*rim)[...,None]
scorch=smooth(1.2,.35,impact+.45*warpZ)
gravel=chips[...,:3]*(.24+.36*patchy+.25*chips[...,3]-.26*scorch)[...,None]
albedo=mix(albedo,gravel,pit)
slope=mix(slope,chips[...,4:6],pit)
height+=.018*rim-.018*fissure-pit*(.042+.054*(1-chips[...,3])+.041*scorch)
# A ragged fan of hard tarry gravel and pale stone beyond the lip.
fan=blob(-1.47,18.1,1.53,.54,.56)
spill=smooth(1.98,.78,np.minimum(d,fan*1.52)+.53*warpZ+.48*(drift-.5))*(1-pit)
chips[...,:3]*=(.28+.5*drift+.14*patchy)[...,None]
scatter(chips,spill*.79,.08,.048)

# Relief. The live light supplies n.l for level ground, so store the ratio.
gx=np.gradient(height,axis=1)/PX;gz=np.gradient(height,axis=0)/PZ
sx=gx*.9+slope[...,0]*.45;sz=gz*.9+slope[...,1]*.45
lit=(SUN[1]-sx*SUN[0]-sz*SUN[2])/np.sqrt(1+sx*sx+sz*sz)/SUN[1]
shade=np.clip(lit,.38,1.32)
hidden=np.zeros_like(X)
for k in range(1,14): # march towards the sun through the small stones
    step=k*.009*draft/SUN[1]
    rows=np.interp(wz+step*SUN[2],wz,np.arange(HEIGHT))
    cols=np.interp(wx+step*SUN[0],wx,np.arange(WIDTH))
    at=map_coordinates(height,np.meshgrid(rows,cols,indexing='ij'),order=1,mode='nearest')
    hidden=np.maximum(hidden,smooth(0,.0045,at-height-step*SUN[1]))
shade*=1-.5*hidden
hollow=gaussian_filter(height,5/draft)-height
shade*=1-np.clip(hollow*17,-.13,.36)
albedo*=shade[...,None]
# Contact with the facade and kerb, formerly carried by vertex colour.
albedo*=(1-.33*smooth(14.3,13,Z)-.2*smooth(.3,0,np.abs(Z-15.2))*(Z>14.9))[...,None]
image=np.clip(albedo,0,1)**(1/2.2)
soft=np.dstack([gaussian_filter(image[...,k],.9) for k in range(3)])
image=np.clip(image+.4*(image-soft),0,1)
np.save(out,(image*255+.5).astype(np.uint8)[first-start:last-start])
