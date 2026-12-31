"""Bake every report and the space around it from real firearms.

python3 -I tools/bake-guns.py "PATH/Prepared SFX Library"

The source is The Free Firearm Sound Library (CC0), see CREDITS.md. Each take
is one shot from the near microphone, with the first tenth of a second of the
same gun from the middle distance under it. The pair then goes through what a
small camera on somebody's chest does to it: the capsule runs out of travel on
the crack, the gain drops, and the roar behind it swells back up.

assets/guns.ogg     mono, four takes for each entry of GUNS, back to back
assets/returns.ogg  stereo, the same shots heard back from the surroundings
src/reportTable.js  where everything starts
"""
import subprocess,sys
from pathlib import Path
import numpy as np

HZ=48000
root=Path(sys.argv[1]);game=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(4182)

def load(name):
    path=next(root.rglob(name+'.wav'))
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(HZ),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(np.float64)

def cut(name,at,length=.95):
    """One shot, from just ahead of the pressure front. `at` is only a hint."""
    x=load(name);a=int((at-.03)*HZ);w=np.abs(x[a:a+int(.09*HZ)])
    peak=a+int(np.argmax(w));start=peak
    while start>peak-190 and abs(x[start])>.03*abs(x[peak]):start-=1
    y=x[max(0,start-10):start+int(length*HZ)]
    y=np.pad(y,(0,max(0,int(length*HZ)-len(y))))
    return y/np.sqrt((y[:int(.02*HZ)]**2).mean())

# Causal filters applied through their own frequency response.
def biquad(x,b,a):
    n=2*len(x);w=np.exp(-2j*np.pi*np.fft.rfftfreq(n))
    h=(b[0]+b[1]*w+b[2]*w*w)/(a[0]+a[1]*w+a[2]*w*w)
    return np.fft.irfft(np.fft.rfft(x,n)*h,n)[:len(x)]
def cookbook(kind,f,q=.707,db=0):
    w=2*np.pi*f/HZ;c,s=np.cos(w),np.sin(w);al=s/2/q
    if kind=='low':return [(1-c)/2,1-c,(1-c)/2],[1+al,-2*c,1-al]
    if kind=='high':return [(1+c)/2,-1-c,(1+c)/2],[1+al,-2*c,1-al]
    A=10**(db/40);r=2*np.sqrt(A)*al
    if kind=='peak':return [1+al*A,-2*c,1-al*A],[1+al/A,-2*c,1-al/A]
    m=1 if kind=='lowshelf' else -1
    return ([A*(A+1-m*(A-1)*c+r),m*2*A*(A-1-m*(A+1)*c),A*(A+1-m*(A-1)*c-r)],
            [A+1+m*(A-1)*c+r,-m*2*(A-1+m*(A+1)*c),A+1+m*(A-1)*c-r])
def eq(x,*stages):
    for s in stages:x=biquad(x,*cookbook(*s))
    return x

def follow(x,release):
    k=np.exp(-1/(release*HZ));e=0.;out=np.empty(len(x))
    for i,v in enumerate(np.abs(x)):
        e=v if v>e else e*k
        out[i]=e
    return out
def squash(x,ratio,release,floor):
    """Instant attack. Lift what follows the crack, but not the tape hiss."""
    e=follow(x,release);e/=e.max()
    lift=np.maximum(e,1e-6)**(-ratio)
    quiet=10**(floor/20);lift*=np.clip(e/quiet,0,1)**1.4
    return x*lift
def smooth(t,a,b):
    u=np.clip((t-a)/(b-a),0,1);return u*u*(3-2*u)
def loudness(x,span=.06):
    n=int(span*HZ);c=np.cumsum(np.concatenate([[0],x*x]))
    return 10*np.log10((c[n:]-c[:-n]).max()/n+1e-12)

# near takes, middle takes, length, level, ratio, boom, tilt above 3 kHz, chest
GUNS={
  'report':([('D_32P',.71),('D_32P',5.65)],[('D_24P',.549),('D_24P',3.91),('T_17P',.862)],.43,-10.6,.5,3,5,0.5),
  'jackal':([('C_28P',.615),('C_28P',3.257),('C_28P',6.02),('C_28P',9.158)],[('C_31P',.338),('C_34P',5.174),('C_31P',4.419)],.46,-9.4,.52,0,4,.3),
  'hornet':([('G_31P',.312),('G_31P',3.503),('G_31P',6.729)],[('G_20P',.348),('G_20P',2.261),('G_20P',5.268)],.33,-11.6,.48,3,4,0.5),
  'lmg':([('U_14P',3.577),('U_14P',6.757),('U_14P',10.212),('U_14P',13.292)],[('U_19P',2.615),('U_19P',8.016),('U_19P',12.787)],.5,-9.9,.52,5,3,0.85),
  'kestrel':([('M_21P',1.034),('M_21P',5.02),('M_21P',9.156),('M_21P',14.137)],[('M_26P',1.138),('M_26P',6.105),('M_26P',10.743)],.6,-8.2,.55,5,4,0.95),
  'longbow':([('W_29P',.579),('W_29P',5.666)],[('M_26P',1.138),('M_26P',6.105)],.85,-6.6,.55,5,4,1.15),
  'breaker':([('O_21P',.433),('O_21P',3.467),('H_21P',.465)],[('O_17P',.694),('O_17P',3.708)],.52,-7.2,.52,10,0,2.1),
  'warden':([('N_30P',1.701),('N_30P',4.961),('K_22P',.846),('K_22P',7.447)],[('N_26P',.786),('N_26P',4.575),('N_26P',7.948)],.62,-6.4,.55,10,0,2.2),
  'service':([('X_39P',1.408),('X_39P',6.446),('X_39P',10.661)],[('X_31P',1.086),('X_31P',5.244)],.34,-13.1,.46,3,2,0.45),
  'eagle':([('A_42P',.942),('A_42P',5.003)],[('H_16P',.607),('H_16P',4.118)],.5,-7.8,.54,8,3,1.4),
}

# Added later. They keep a noise source of their own, so that baking them
# leaves everything above as it was.
LATER={
  'fortyfive':([('A_42P',.942),('A_42P',5.003)],[('A_34P',1.542),('A_34P',6.655)],.42,-11.1,.5,4,2.5,.85),
  'machine':([('F_47P',.334),('F_47P',4.41)],[('X_31P',1.086),('X_31P',5.244)],.26,-12.6,.44,2.5,4,.5),
  'magnum':([('V_27P',.805),('V_27P',6.219)],[('A_34P',1.542),('V_22P',.673)],.54,-8.3,.54,6,5,1.25),
}

def breath(length):
    n=int(length*HZ);t=np.arange(n)/HZ;z=rng.standard_normal(n)
    soft=eq(z,('low',3700,.6),('peak',900,.8,3))*np.exp(-6.9*t/.4)+.5*eq(z,('low',420,.7))*np.exp(-6.9*t/.75)
    return .02*soft*smooth(t,.001,.011)
def report(near,mid,length,level,ratio,boom,tilt,chest,k,roar=1.):
    t=np.arange(int(length*HZ))/HZ
    x=cut(*near)[:len(t)];y=cut(*mid)[:len(t)]
    # The far take brings the bank behind the muzzle, not a second crack. Its
    # slap from the end of the range is left out: the map answers for itself.
    y=eq(y,('high',85,.7))*(.3+.7*smooth(t,.002,.014))*(1-smooth(t,.03,.062))
    x=x*(1-smooth(t,.05,.085))+.55*y
    # The roar that follows is the same shot, caught by whatever stands
    # closest to it. The range the takes come from had one hard echo.
    x=x+roar*np.convolve(x,breath(length))[:len(t)]
    x=eq(x,('high',42,.7),('lowshelf',150,.7,boom),('highshelf',3200,.7,tilt),('peak',620,.9,-1.5))
    # What the plate under the camera passes on.
    body=eq(x,('low',135,.9),('high',48,.8))
    x=x+chest*body*np.exp(-t/.11)
    x=squash(x,ratio,.034,-47)
    # Takes that share a source still differ in how the gas tears.
    if k>=2:x=eq(x,('peak',[0,0,1450,900][k%4],1.1,[0,0,2.6,-2.4][k%4]))
    x*=1-smooth(t,.4*length,length)
    x/=np.abs(x).max()
    drive=2.6
    for _ in range(24):
        y=np.tanh(drive*x)*.955
        drive*=10**((level-loudness(y))/34)
        if drive<1.05:break
    y=np.tanh(max(1.05,drive)*x)*.955
    y*=min(1,10**((level-loudness(y))/20))
    y[:6]*=np.linspace(0,1,6);return y

def suppressed(near,k):
    """No crack, a cough of gas. The action is added at run time."""
    t=np.arange(int(.2*HZ))/HZ
    x=cut(*near)[:len(t)]
    x=eq(x,('high',120,.7),('low',[1500,1750,1380,1620][k],.6),('peak',420,.9,4))
    x=squash(x,.42,.03,-38)*smooth(t,-.0006,.0016)*np.exp(-t/.031)
    hiss=eq(rng.standard_normal(len(t)),('high',1100,.7),('low',5200,.7))*np.exp(-t/.021)*smooth(t,0,.003)
    x=x/np.abs(x).max()+.05*hiss
    return x*10**((-20.6-loudness(x))/20)

BANDS=[62,125,250,500,1000,2000,4000,8000,14000]
def space(length,decay,gain,build,taps,flutter=0,wide=.75):
    """A stereo impulse response, one decay per octave."""
    n=int(length*HZ);t=np.arange(n)/HZ;f=np.fft.rfftfreq(2*n,1/HZ);out=np.zeros((2,n))
    for c,T,g in zip(BANDS,decay,gain):
        shape=np.exp(-.5*(np.log2(np.maximum(f,1)/c)/.42)**2)
        shared=rng.standard_normal(2*n)
        mix=np.clip(wide*(np.log2(c/62)/3),0,.97)
        for ch in range(2):
            z=np.sqrt(1-mix)*shared+np.sqrt(mix)*rng.standard_normal(2*n)
            z=np.fft.irfft(np.fft.rfft(z)*shape,2*n)[:n];z/=z.std()
            env=np.exp(-6.9*t/T)*(1-np.exp(-t/build))
            if flutter:
                # Clusters of trunks answer one after another, never evenly.
                w=np.interp(t,np.arange(0,length+.1,.045),rng.uniform(0,1,int((length+.1)/.045)+1))
                env*=1-flutter+2*flutter*w*w
            out[ch]+=10**(g/20)*env*z
    out*=.011
    for at,g,pan,dull in taps:
        i=int(at*HZ)
        d=np.zeros(n);d[i]=1;d=eq(d,('low',dull,.6))
        out[0]+=g*(1-max(0,pan))*d;out[1]+=g*(1+min(0,pan))*d
    return out
def surround(shots,room,level,rolled,length):
    n=int(length*HZ);out=np.zeros((2,n))
    for ch in range(2):
        a=shots[ch%len(shots)]
        N=n+len(a);y=np.fft.irfft(np.fft.rfft(a,N)*np.fft.rfft(room[ch],N),N)[:n]
        out[ch]=eq(y,('high',58,.7),('low',rolled,.6))
    t=np.arange(n)/HZ
    peak=np.abs(out).max();e=np.maximum(follow(out[0],.09),follow(out[1],.09))/peak
    out*=np.maximum(e,1e-4)**-.18
    out*=1-smooth(t,.62*length,length)
    out*=10**((level-loudness(out.mean(0)))/20)
    return np.clip(out,-.96,.96)

def encode(data,path,quality):
    raw=np.atleast_2d(data).T.astype(np.float32).tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(HZ),'-ac',str(np.atleast_2d(data).shape[0]),'-i','-',
        '-map_metadata','-1','-fflags','+bitexact','-c:a','libvorbis','-q:a',str(quality),str(path)],input=raw,check=True)
    print(path.name,path.stat().st_size//1024,'KB',round(np.atleast_2d(data).shape[1]/HZ,1),'s')

gap=np.zeros(int(.02*HZ));strip=[gap];at=len(gap);table={};takes={}
def add(key,shots):
    global at
    table[key]=[round(at/HZ,5),round(len(shots[0])/HZ+.02,5),round(len(shots[0])/HZ,5)]
    for s in shots:strip.extend((s,gap));at+=len(s)+len(gap)
for key,(near,mid,length,level,ratio,boom,tilt,chest) in GUNS.items():
    takes[key]=[report(near[k%len(near)],mid[(k*2+k//2)%len(mid)],length,level,ratio,boom,tilt,chest,k if len(near)<3 else k%2) for k in range(4)]
    add(key,takes[key])
    x=takes[key][0];print(f'{key:8} {loudness(x):.1f} dB, crest {20*np.log10(np.abs(x).max())-loudness(x):.1f}, at 30 60 100 200 300 ms',
        *[round(20*np.log10(np.sqrt((x[int(s*HZ):int((s+.03)*HZ)]**2).mean())+1e-9)) for s in (.03,.06,.1,.2,.29)])
add('viper',[suppressed(('T_27P',[.953,4.969][k%2]),k) for k in range(4)])

rifle=[takes['report'][0],takes['jackal'][1]]
returns={
  # Wet clay on both sides, within reach. All body and almost no air.
  'trench':surround(rifle,space(.5,[.34,.32,.27,.23,.19,.14,.1,.07,.05],[2,2,0,-1,-3,-6,-11,-18,-26],.004,
    [(.0062,.36,-.5,2600),(.0091,.3,.55,2300),(.0147,.2,-.2,1700),(.0218,.15,.35,1400),(.031,.1,-.6,1100)]),-17.6,3400,.5),
  # The crack runs out over the burnt wood and comes back for two seconds.
  'treeline':surround(rifle,space(1.75,[1.9,2.1,2.,1.7,1.4,1.05,.6,.32,.2],[1,3,3,1,-2,-6,-12,-22,-34],.05,
    [(.142,.17,-.6,1500),(.236,.15,.7,1200),(.391,.12,-.4,900),(.612,.075,.5,700)],.44),-21.4,2900,1.75),
  # Plaster and blockwork a few metres off.
  'reflection':surround(rifle,space(.95,[.42,.46,.5,.52,.5,.44,.36,.25,.16],[0,1,1,0,-1,-3,-6,-12,-20],.007,
    [(.0071,.34,-.4,5200),(.0112,.3,.5,4700),(.0174,.24,-.7,4100),(.0263,.2,.3,3700),(.0391,.15,.7,3000),(.057,.11,-.3,2500)]),-15.6,6800,.95),
  # Hard fronts across a street, a slap and then the next block.
  'canyon':surround(rifle,space(1.6,[1.2,1.4,1.4,1.3,1.1,.86,.55,.3,.2],[0,2,1,0,-2,-5,-10,-18,-28],.02,
    [(.041,.36,-.6,4200),(.078,.31,.7,3600),(.127,.25,-.3,3000),(.191,.2,.4,2400),(.284,.15,-.7,1900),(.43,.1,.5,1500)],.2),-17.4,5200,1.6),
  'eagleWoods':surround([takes['eagle'][0],takes['warden'][1]],space(1.75,[2.1,2.3,2.1,1.7,1.3,.95,.55,.3,.2],[3,5,3,1,-3,-7,-13,-23,-34],.045,
    [(.142,.19,-.6,1300),(.236,.17,.7,1100),(.391,.13,-.4,800),(.612,.09,.5,650)],.44),-19.2,2500,1.75),
}
rng=np.random.default_rng(7755)
for key,(near,mid,length,level,ratio,boom,tilt,chest) in LATER.items():
    takes[key]=[report(near[k%2],mid[(k*2+k//2)%2],length,level,ratio,boom,tilt,chest,k) for k in range(4)]
    add(key,takes[key]);x=takes[key][0];print(f'{key:9} {loudness(x):.1f} dB')
encode(np.concatenate(strip),game/'assets/guns.ogg',5)
strip=[np.zeros((2,len(gap)))];at=len(gap);rooms={}
for key,x in returns.items():
    rooms[key]=[round(at/HZ,5),round(x.shape[1]/HZ,5)]
    strip+=[x,np.zeros((2,len(gap)))];at+=x.shape[1]+len(gap)
encode(np.concatenate(strip,1),game/'assets/returns.ogg',2.6)

row=lambda d:',\n'.join('  '+k+':'+str(v).replace(' ','').replace('0.','.') for k,v in d.items())
(game/'src/reportTable.js').write_text('// Written by tools/bake-guns.py. Start and stride of the first take, then the\n// length of each, in seconds. The returns have one stereo take apiece.\n'
  'const recordedReports={\n'+row(table)+'\n};\nconst recordedReturns={\n'+row(rooms)+'\n};\n')
