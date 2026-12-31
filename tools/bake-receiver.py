#!/usr/bin/env python3
"""Precompute side relief, rubbed edges and contact shade for the player's receiver."""
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter, zoom

ROOT=Path(__file__).resolve().parents[1]
W,H=600,384               # Front to rear, floor of the well to rail, 3 pixels per mm.
Y,Z=np.mgrid[:H,:W].astype(float)/3
Y-=88
Z-=180


def project():
    """Project the two faces of the exact mesh that goes into the offline game."""
    model=subprocess.check_output(['node','--input-type=module','-e',"""
        import {receiver} from './tools/receiver.mjs'
        import {readFileSync} from 'node:fs'
        process.stdout.write(receiver(readFileSync('assets/kit/parts.bin')))
    """],cwd=ROOT)
    count,size=np.frombuffer(model,'<u2',2).astype(int)
    points=np.frombuffer(model,'<i2',count*8,4).reshape(count,8)[:,:3]/64
    ids=np.frombuffer(model,'<u2',size,4+count*16).reshape(-1,3)
    height=np.zeros((2,H,W))
    screen=(points[:,[2,1]]+[180,88])*3
    for face in ids:
        a,b,c=points[face]
        d,e=b-a,c-a
        det=d[2]*e[1]-d[1]*e[2]
        if abs(det)<1e-5:
            continue
        side=-1 if det>0 else 1
        xy=screen[face]
        x0,y0=np.maximum(0,np.ceil(xy.min(0)).astype(int))
        x1,y1=np.minimum([W,H],np.floor(xy.max(0)).astype(int)+1)
        if y0>=y1 or x0>=x1:
            continue
        box=np.s_[y0:y1,x0:x1]
        z,y=Z[box]-a[2],Y[box]-a[1]
        u=(z*e[1]-y*e[2])/det
        v=(y*d[2]-z*d[1])/det
        surface=side*(a[0]+u*d[0]+v*e[0])
        depth=height[int(side>0)][box]
        np.maximum(depth,surface,out=depth,where=(u>=-.001)&(v>=-.001)&(u+v<=1.001))
    return height


def weather(depth,right):
    rng=np.random.default_rng(41+right)

    def noise(h,w):
        return zoom(rng.standard_normal((h,w)),(H/h,W/w),order=1,mode='reflect')

    def patch(z,y,rz,ry):
        return np.exp(-(((Z-z)/rz)**2+((Y-y)/ry)**2))

    fine=uniform_filter(depth,5,mode='nearest')
    wide=uniform_filter(depth,15,mode='nearest')
    # Dust pressed against the stops. The finish darkens close to oiled
    # parts and wears through where a glove turns or a magazine brushes by.
    oil=patch(-40,-35,15,13)+patch(-93,-24,16,9)+patch(-5,-13,16,11)
    if right:
        oil+=patch(-132,-8,40,6)
    else:
        oil+=.68*patch(-92,-11,13,8)
    well=patch(-133,-65,36,15)
    stain=noise(10,13)+.47*noise(36,58)
    shade=np.clip((fine-depth)*.55,0,.5)+np.clip((wide-depth)*.24,0,.6)
    shade+=np.clip(.095*oil+.05*stain+.035,0,.27)
    shade[208:210,48:531]+=[[.27],[.78]]   # Joint between the two halves.
    crest=np.clip((depth-fine-.03)*.95,0,1)
    contact=np.clip((depth-wide-.055)*.58,0,1)
    bare=np.clip(.36+.27*noise(53,66)+.38*noise(137,231)+.22*rng.normal(size=(H,W)),0,1)
    bright=crest*(.42+.60*bare)+.13*contact*bare+.09*well*bare

    # Narrow, broken trails. Cluster a few secondary marks around a long
    # scrape, vary their pressure along the stroke and keep most flats quiet.
    def trail(x,y,angle,length,strength):
        lo,hi=int(x-length),int(x+length+2)
        bot,top=int(y-length),int(y+length+2)
        ys,xs=np.mgrid[max(0,bot):min(H,top),max(0,lo):min(W,hi)]
        dx,dy=xs-x,ys-y
        a,b=np.cos(angle),np.sin(angle)
        u,v=(dx*a+dy*b)/length,dx*b-dy*a
        mark=np.clip(1-u*u,0,1)*np.clip(1-abs(v),0,1)*strength
        bright[ys,xs]+=mark*(.34+.66*bare[ys,xs])

    for j in range(95):
        z,y=rng.uniform(-171,16),rng.uniform(-72,14)
        if j<27:
            z,y=rng.uniform(-161,-108),rng.uniform(-67,-38)
        if j<11 and not right:
            a=rng.uniform(.32,1.2)
            z,y=-39+np.cos(a)*17,-36+np.sin(a)*17
        x,y=(z+180)*3,(y+88)*3
        angle=rng.uniform(-.6,.5) if j>26 else rng.uniform(.72,2.4)
        length=rng.uniform(2,11)
        for k in range(rng.integers(1,4)):
            trail(x+rng.normal()*2,y+rng.normal()*2,angle+rng.normal()*.08,length,rng.uniform(.15,.74)/(1+k))
    # Break the light on the lips of milled recesses. Gradients are along
    # the bore and up the side, in the same order as the sampling shader.
    t,s=np.gradient(fine)
    packed=np.stack([shade,bright,.5+s*1.17,.5+t*1.17],axis=2)
    packed[depth<3]=[0,0,.5,.5]
    # Six useful bits per channel keep the lossless file compact.
    return np.rint(np.clip(packed,0,1)*63)*4


if __name__=='__main__':
    art=np.concatenate([weather(d,i) for i,d in enumerate(project())])
    # The alpha channel stores a slope. Preserve RGB even at zero alpha.
    Image.fromarray(art.astype(np.uint8)).save(
        ROOT/'assets/kit/flanks.webp',lossless=True,method=5,exact=True)
