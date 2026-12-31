"""Bake the Ashline scans offline. Run with a directory of Poly Haven 1k JPGs.
With --fetch, populate the directory first. See ash-credits.md for attribution.
"""
from pathlib import Path
from urllib.request import urlretrieve
import argparse
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('sources',type=Path)
parser.add_argument('--fetch',action='store_true')
args=parser.parse_args()
out=Path(__file__).resolve().parents[1]/'assets'
args.sources.mkdir(parents=True, exist_ok=True)
rng=np.random.default_rng(1963)
size=1024

def scan(name,kind):
    f=args.sources/f'{name}_{kind}_1k.jpg'
    if not f.exists() and args.fetch:
        urlretrieve(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{f.name}',f)
    return np.asarray(Image.open(f).convert('RGB'),np.float32)/255

def noise(n,m=None):
    y,x=np.mgrid[:size,:size].astype(np.float32)
    return map_coordinates(rng.normal(size=(n,m or n)).astype(np.float32),
        (y*n/size,x*(m or n)/size),order=3,mode='grid-wrap')
def write(file,data,quality,scale=1024):
    target=out/('ash-'+file+'.webp')
    image=Image.fromarray(np.clip(data*255,0,255).astype('uint8'))
    if scale!=size:
        image=image.resize((scale,scale),Image.Resampling.LANCZOS)
    image.save(target,quality=quality,method=6)
    print(target.name, target.stat().st_size)

def light(name,contrast,gain):
    """Diffuse relief and an upward-facing, damp microfacet mask.
    Carry high frequency detail in luminance to survive WebP chroma filtering.
    """
    ao=scan(name,'ao')[:,:,0]
    r,g,b=scan(name,'diff').transpose(2,0,1)
    x,y,z=scan(name,'nor_gl').transpose(2,0,1)*2-1
    base=.33*r+.51*g+.16*b
    pigment=(base-base.mean())*contrast+.58
    face=(.93+.58*y+.26*x+.40*(z-.8)).clip(.14,1.8)
    bed=(ao/ao.mean()).clip(.21,1.32)
    value=pigment*face**.68*bed**gain
    # Preserve colour variation of the underlying stones and oxidised clay.
    warm=((r-b)-np.mean(r-b))*.51
    value+=.42*(value-gaussian_filter(value,1.5,mode='wrap'))
    return np.stack((value+warm,value,value-warm),axis=2),np.clip(.59*z+.78*y+.17*x,0,1)*bed

def soil(name,contrast,gain,quality,file,scale=1024):
    color,wet=light(name,contrast,gain)
    # Broad-band blue carries microfacet response for grazing sky reflections.
    v=color[:,:,1]
    color[:,:,2]=.6*v+.4*wet
    write(file,color,quality,scale)
soil('brown_mud_03',1.71,.84,65,'mud',896)
soil('brown_mud_rocks_01',1.37,1.05,65,'shingle',896)
soil('excavated_soil_wall',2.06,1.14,73,'cut',960)
write('timber',light('bark_brown_02',1.6,.57)[0],68,512)

# Frayed jute. Warped warp/weft, broken short creases and wet clay splashes.
y,x=np.mgrid[:size,:size].astype(np.float32)
x+=noise(10)*5+noise(51)
y+=noise(8)*5+noise(47)
warp=np.cos(x*2*np.pi*157/size)
weft=np.sin(y*2*np.pi*133/size)
threads=.04*(warp+weft)+.052*weft*warp+.026*noise(18,420)+.026*noise(370,24)
stain=noise(6)+.6*noise(21)+.38*noise(65)+.38*noise(268)
crease=noise(6,17)+.48*noise(11,32)+.21*noise(25,54)+.09*noise(48,65)
folds=gaussian_filter(np.exp(-crease**2*2.3),1.65,mode='wrap')
value=(.69+.065*noise(3)+threads+.047*rng.normal(size=warp.shape)
       +.51*(np.roll(folds,4,axis=1)-folds)-.18*np.clip(stain-.53,0,2.7))
write('sack',value,69,512)
