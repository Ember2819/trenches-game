"""Cut the sounds of the galleries out of the original recordings.

python3 -I tools/bake-under.py SOURCES

SOURCES holds the CC0 files listed in CREDITS.md as d<freesound id>/<id>.mp3.
Every take is lifted from its onset, levelled and laid end to end on one
track. Writes assets/under.ogg and prints the table for src/audioUnder.js.
"""
import subprocess,sys,json
from pathlib import Path
import numpy as np

HZ=24000;GAP=.05
src=Path(sys.argv[1]);game=Path(__file__).resolve().parents[1]
# name, recording, start, length, loudest 50 ms in dB, attack, release
TAKES=[
    ('pound0',250539,10.46,.6,-9,.004,.12),('pound1',250539,11.625,.6,-9,.004,.12),
    ('pound2',250539,12.79,.6,-8,.004,.12),('pound3',250539,13.955,.62,-7,.004,.14),
    ('frantic',576454,9.72,2.25,-10,.004,.2),('slam',686796,1.51,.55,-7,.004,.2),
    ('crack0',569694,0,.62,-8,.002,.12),('crack1',569694,.985,.42,-9,.002,.1),
    ('planks',589866,.65,.95,-9,.003,.2),
    ('spill0',569746,0,1.7,-14,.01,.4),('spill1',569746,1.9,1.9,-15,.01,.5),('stones',675728,.74,1.1,-13,.005,.3),
    ('distant0',476225,0,3.8,-9,.01,1.2),('distant1',879283,0,4.6,-10,.01,1.6),
    ('ring',332073,0,3.3,-13,.002,.9),
    ('squeak0',217767,1.02,.22,-17,.004,.05),('squeak1',217767,3.59,.26,-17,.004,.05),('scurry',463789,7.57,.86,-18,.01,.1),
    ('creak0',502504,0,.52,-15,.006,.1),('creak1',502505,0,.68,-15,.006,.1),('creak2',502511,0,.76,-15,.006,.1),
    ('groan',456763,3.1,1.65,-14,.03,.3),
    ('drip0',177031,.35,.45,-19,.003,.15),('drip1',177031,1.2,.2,-19,.003,.08),('drip2',177031,3.74,.26,-19,.003,.1),
]
def load(i,start,length):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(src/f'd{i}'/f'{i}.mp3'),'-ac','1','-ar',str(HZ),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(raw,np.float32).astype(np.float64);a=int(start*HZ)
    return np.pad(x[a:a+int(length*HZ)],(0,max(0,a+int(length*HZ)-len(x))))
track=[];table={};at=0
for name,i,start,length,db,attack,release in TAKES:
    x=load(i,start,length);x-=x.mean();t=np.arange(len(x))/HZ
    n=int(.05*HZ);c=np.cumsum(np.concatenate([[0],x*x]));loud=10*np.log10((c[n:]-c[:-n]).max()/n+1e-12)
    x*=10**((db-loud)/20);x*=np.clip(t/attack,0,1)*np.clip((length-t)/release,0,1)**1.4
    x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.28*np.tanh((np.abs(x)-.7)/.28)),x)
    e=np.abs(x);first=int(np.argmax(e>.2*e.max()))/HZ
    print(f'{name:9} raw {loud:6.1f} dB  peak {e.max():.2f}  onset {first*1000:4.0f} ms')
    table[name]=[round(at,3),length];track+=[x,np.zeros(int(GAP*HZ))];at+=len(x)/HZ+GAP
    at=sum(map(len,track))/HZ
mix=np.concatenate(track).astype(np.float32)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-map_metadata','-1','-c:a','libvorbis','-q:a','2.2',str(game/'assets/under.ogg')],input=mix.tobytes(),check=True)
print(json.dumps(table).replace('"',''));print(len(mix)/HZ,'s',(game/'assets/under.ogg').stat().st_size,'bytes')
