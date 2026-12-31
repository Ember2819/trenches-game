"""Bake the footfalls from recordings of boots on the real thing.

python3 -I tools/bake-steps.py SOURCES

SOURCES holds the CC0 files listed in CREDITS.md: free/<freesound id>.mp3 and
the gravel42 folder with Corsica_S's steps. Every surface gets six takes from
heel to toe on one grid, each lined up on the moment the heel lands.
Writes assets/strides.ogg.
"""
import subprocess,sys
from pathlib import Path
import numpy as np

HZ=48000;SLOT=.5;TAKES=6
src=Path(sys.argv[1]);game=Path(__file__).resolve().parents[1]

def load(path,start=0,length=None):
    cut=['-ss',str(start)]+(['-t',str(length)] if length else [])
    raw=subprocess.run(['ffmpeg','-v','error',*cut,'-i',str(path),'-ac','1','-ar',str(HZ),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(np.float64)
def shape(x,low=0,high=0,shelf=None,order=2):
    f=np.fft.rfftfreq(2*len(x),1/HZ);h=np.ones(len(f))
    if low:h/=np.sqrt(1+(f/low)**(2*order))
    if high:h*=np.sqrt((f/high)**(2*order)/(1+(f/high)**(2*order)))
    if shelf:h*=10**(shelf[1]/20*(1/(1+(shelf[0]/np.maximum(f,1))**2)))
    return np.fft.irfft(np.fft.rfft(x,2*len(x))*h,2*len(x))[:len(x)]
def level(x,span=.06):
    n=int(span*HZ);c=np.cumsum(np.concatenate([[0],x*x]))
    return 10*np.log10((c[n:]-c[:-n]).max()/n+1e-12)
def at(x,db):return x*10**((db-level(x))/20)
def plant(x,hint,length=SLOT):
    """Find where the heel lands near `hint` and lift the step out."""
    a=max(0,int((hint-.05)*HZ));w=x[a:a+int(.3*HZ)]
    e=np.sqrt(np.convolve(w*w,np.ones(240)/240,'same'));peak=e.max()
    on=a+int(np.argmax(e>.34*peak))-int(.009*HZ);on=max(0,on)
    y=x[on:on+int(length*HZ)];y=np.pad(y,(0,int(length*HZ)-len(y)))
    t=np.arange(len(y))/HZ
    return at(y,0)*np.clip(t/.004,0,1)*np.clip((length-t)/.16,0,1)**1.5

free=lambda i:load(src/f'free/{i}.mp3')
trail=lambda k:load(next((src/'gravel42').rglob(f'*gravel_{k:02}.flac')))
# The weight of a loaded man, from below the sole. Shared by all of them.
grit=[shape(plant(trail(k),.09),high=70) for k in (4,10,12,8,5,14)]
weight=[at(shape(g,low=230,high=48),0) for g in grit]

clay=free(548384);brook=free(861369);plank=free(521589);stone=free(770084);floor=free(530588)
mud=[plant(clay,s) for s in (4.25,6.76,7.73,8.65,10.91,13.11)]
def slosh(start):
    a=int(start*HZ);x=brook[a:a+int(SLOT*HZ)];t=np.arange(len(x))/HZ
    return at(x,0)*np.clip(t/.03,0,1)*np.clip((SLOT-t)/.2,0,1)
wet=[slosh(s) for s in (.87,1.42,3.47,5.66,6.72,1.76)]
wood=[plant(plank,s,.42) for s in (.09,.53,.93,1.39,1.82,2.24)]
# Dry floors only. One strike of the heel, the sole coming down after it,
# and then nothing: any wash behind the step reads as water.
def dry(x,hint,length=.36):
    y=plant(x,hint,length);t=np.arange(len(y))/HZ
    return y*np.exp(-np.clip(t-.13,0,None)*13)
def centre(x):
    S=np.abs(np.fft.rfft(x))**2;return (S*np.fft.rfftfreq(len(x),1/HZ)).sum()/S.sum()
def click(x,w,bright):
    """Bring up the heel until every take is equally bright."""
    lo,hi=0,20
    for _ in range(12):
        gain=(lo+hi)/2;y=shape(x,high=90,low=9000,shelf=(900,gain))+.3*w
        if centre(at(y,0))<bright:lo=gain
        else:hi=gain
    return y
hard=[dry(stone,s) for s in (2.175,2.825,3.515,5.445,6.77,10.845)]
tile=[dry(floor,s) for s in (.02,.96,2.03,2.97,3.99,7.96)]
pad=lambda x:np.pad(x,(0,int(SLOT*HZ)-len(x)))
takes={
  # Damp earth keeps the top of the sole quiet.
  'mud':[at(.8*shape(m,low=5200,shelf=(1700,-11))+.66*w+.22*shape(g,low=2000),-28.6) for m,w,g in zip(mud,weight,grit)],
  # Ankle deep. The heel reaches the bottom first, then the water closes in.
  'water':[at(.62*shape(a,low=5200,high=190,shelf=(1900,-7))+.7*w+.42*shape(m,low=1500),-28.4) for a,w,m in zip(wet,weight,mud)],
  'timber':[at(shape(pad(p),shelf=(3000,-3))+.2*w+.13*shape(g,high=700),-27.4) for p,w,g in zip(wood,weight,grit)],
  'gravel':[at(shape(g,shelf=(1500,11))+.22*w,-28.4) for g,w in zip(grit,weight)],
  # Street, roof and stairs, then the floors inside.
  'hard':[at(click(pad(f),w,620),-29) for f,w in zip(hard,weight)],
  'tile':[at(click(pad(f),w,560),-29.2) for f,w in zip(tile,weight)],
}
gap=np.zeros(int(.02*HZ));strip=[gap]
for key,list_ in takes.items():
    for x in list_:strip.extend((x,gap))
    x=list_[0];S=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/HZ)
    print(key,[round(level(x),1) for x in list_],'centroid',[int((np.abs(np.fft.rfft(x))**2*f).sum()/(np.abs(np.fft.rfft(x))**2).sum()) for x in list_],'peak',[round(float(np.abs(x).max()),2) for x in list_])
# Stored loud, played quiet: Vorbis spends its bits on what it can hear.
out=np.concatenate(strip)*2.6
path=game/'assets/strides.ogg'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-map_metadata','-1','-fflags','+bitexact',
  '-c:a','libvorbis','-q:a','3.4',str(path)],input=np.clip(out,-.98,.98).astype(np.float32).tobytes(),check=True)
print(path.name,path.stat().st_size//1024,'KB',round(len(out)/HZ,1),'s','peak',round(float(np.abs(out).max()),2))
