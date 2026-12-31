"""Tailor and texture the operator's gloves.

Run python tools/bake-gloves.py from the project root (numpy, scipy, Pillow).
It tapers the fingertips, gathers the undersleeve and curves the elastic
under the thumb. These steps run once and preserve the contact shadows,
joint weights, vertex order and solved grasps. Surface maps are painted in
millimetres at each bake. Use --draft for a quick preview.
"""
from pathlib import Path
import json
import struct
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

assets = Path(__file__).resolve().parents[1]/'assets'
file = assets/'hands/glove.bin'
S, OUT = 1024 if '--draft' in sys.argv else 2048, 1024
DIGITS = ['index', 'middle', 'ring', 'pinky', 'thumb']
TIPS = np.array([[54,12,-189],[18,13,-204],[-12,19.4,-193],[-50.8,20,-166],[88,25,-112.]])
NAILS = np.array([[-.004,-.906,-.422],[-.12,-.9,-.419],[-.15,-.858,-.492],[-.382,-.877,-.291],[.803,-.435,.407]])
# Corner and size of the three accessories that share the atlas.
PARTS = dict(guard=(.675,.735,.30,.085), strap=(.675,.838,.30,.06), cuff=(.675,.915,.30,.065))
nz = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
ease = lambda a, b, x: (lambda k: k*k*(3-2*k))(np.clip((x-a)/(b-a), 0, 1))
gs = lambda x: np.exp(-x*x)
rng = np.random.default_rng(7)
LAT = [rng.random((64,64,64)).astype('f4') for _ in range(6)]
CUBIC = [nd.spline_filter(a, 3, 'f4', 'grid-wrap') for a in LAT]


def noise(p, k=0, order=3):
    lattice = CUBIC[k] if order > 1 else LAT[k]
    return np.clip(nd.map_coordinates(lattice, (np.asarray(p, 'f4') % 64).T, order=order, mode='grid-wrap', prefilter=False)*2-1, -1, 1)


def fbm(p, k=0):
    return sum(.5**i*noise(p*2**i+i*7.3, (k+i) % 6, 1) for i in range(3))


# --- mesh
raw = file.read_bytes()
size = int.from_bytes(raw[:4], 'little')
head = json.loads(raw[4:4+size])
n, at, arrays = head['count'], 4+size, []
for kind, count, width in [('<u2',head['indices'],1),('<i2',n,3),('<i2',n,3),('<u2',n,2),('u1',n,4),('u1',n,4),('u1',n,4)]:
    at = (at+3)//4*4
    a = np.frombuffer(raw, kind, count*width, at)
    at += a.nbytes
    arrays.append(a.reshape(-1, width).copy())
F = arrays[0].reshape(-1, 3).astype(int)
V, N, UV = arrays[1]/120., nz(arrays[2].astype(float)), arrays[3]/65535.
names, pivot = head['names'], np.array(head['pivot'])
bone = {k: i for i, k in enumerate(names)}
own = np.concatenate([np.arange(len(names)), head['half']])
W = np.zeros((n, len(names)))
for k in range(4):
    np.add.at(W, (np.arange(n), own[arrays[4][:,k]]), arrays[5][:,k]/255.)
part = np.zeros(n, int)
for i, (u, v, w, h) in enumerate(PARTS.values()):
    inside = (UV[:,0] > u-.002) & (UV[:,0] < u+w+.002) & (UV[:,1] > v-.002) & (UV[:,1] < v+h+.002)
    part[inside] = i+1
# The body of the glove is written first, then the guard, cuff and strap.
part[:np.flatnonzero(part == 1)[0]] = 0
chains = [np.concatenate([pivot[[bone[f+c] for c in '123']], TIPS[None,i]]) for i, f in enumerate(DIGITS)]


def digits(P, W):
    """Distance along the nearest digit, the frame around it and its weight."""
    w = np.stack([W[:,[bone[f+c] for c in '123']].sum(1) for f in DIGITS], 1)
    w[:,4] = W[:,bone['thumb2']]+W[:,bone['thumb3']]+.55*W[:,bone['thumb1']]
    near = w.argmax(1)
    s, side, lift = np.zeros((3, len(P)))
    ends, axis = np.zeros((len(P), 3)), np.zeros((len(P), 3))
    frame = np.zeros((len(P), 2, 3))
    for k, j in enumerate(chains):
        q = np.flatnonzero(near == k)
        p, best = P[q], np.full(len(q), 1e9)
        d = nz(np.diff(j, axis=0))
        ln = np.linalg.norm(np.diff(j, axis=0), axis=1)
        cum = np.r_[0, np.cumsum(ln)]
        ends[q] = cum[1:]
        up = nz(NAILS[k]-d[2]*(NAILS[k]@d[2]))
        for i in range(3):
            t = np.clip((p-j[i])@d[i], -30 if i == 0 else 0, ln[i]+(20 if i == 2 else 0))
            r = p-j[i]-t[:,None]*d[i]
            m = nz(up-d[i]*(up@d[i]))
            a = np.cross(m, d[i])
            better = np.linalg.norm(r, axis=1) < best
            best = np.where(better, np.linalg.norm(r, axis=1), best)
            b = q[better]
            s[b], side[b], lift[b], axis[b] = cum[i]+t[better], (r@a)[better], (r@m)[better], d[i]
            frame[b] = a, m
    return near, w.max(1), s, side, lift, ends, axis, frame


def weld(V):
    _, first, inv = np.unique(np.round(V*60).astype(int), axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    face = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]])
    total = np.zeros((len(first), 3))
    for k in range(3):
        np.add.at(total, inv[F[:,k]], face)
    return nz(total)[inv]


recut = head.get('tailored', 0) < 2
if not head.get('tailored'):
    before = weld(V)
    near, w, s, side, lift, ends, axis, frame = digits(V, W)
    tip = ends[:,2]-s
    k = ease(25, -3, tip)*ease(.6, .95, w)*(part == 0)
    # Fill the end of the glove like a finger. Only the nail side and the
    # flanks come in, so the pads keep every solved contact.
    V -= frame[:,1]*(np.maximum(0, lift)*.36*k)[:,None]
    V -= frame[:,0]*(side*.19*k)[:,None]
    z, radius = V[:,2], np.hypot(V[:,0], V[:,1])
    out = np.c_[V[:,:2]/np.maximum(radius, 1)[:,None], 0*z]
    turn = np.arctan2(V[:,1], V[:,0])
    skin = (part == 0)*ease(16, 24, z)
    # Soft gathers where the undersleeve bunches either side of the watch.
    fold = .62*np.sin(z/2.35+.8*np.sin(turn*2+1.1))+.45*np.sin(z/3.7-turn*3)
    strap = ease(30, 34, z)*ease(56, 52, z)
    V += out*(skin*(.75+fold*(1-.85*strap)-7.5*ease(59, 74, z)))[:,None]
    # The hem of the cuff turns under instead of ending on the wrist.
    q = part == 3
    V[q] -= out[q]*(3.1*(UV[q,1] > PARTS['cuff'][1]+PARTS['cuff'][3]*.955))[:,None]
    N = nz(N+weld(V)-before)
    head['tailored'] = 1
# The elastic dips under the thumb and rolls up over the top of the wrist.
# Move only the two wrist pieces so the solved hand contacts stay put.
if head['tailored'] == 1:
    before = weld(V)
    for k, name in ((3, 'cuff'), (2, 'strap')):
        q = part == k
        u0, v0, width, depth = PARTS[name]
        u, v = ((UV[q]-[u0, v0])/[width, depth]).T
        x, y, z = V[q].T
        a = np.arctan2(y-1.4, x)
        out = np.c_[np.cos(a),np.sin(a),a*0]
        tension = .44*np.cos(5*a+.7)+.21*np.cos(8*a-1.7)+.19*np.cos(11*a+.4)
        palm = ease(-.45,.4,np.sin(a))
        across = ease(-.45,.55,np.cos(a))
        d = V[q].copy()
        if k == 3:
            pinch = gs((v-.40)/.16)
            swell = .74*gs((v-.23)/.11)+1.0*gs((v-.55)/.14)
            d += out*((.27+swell-.64*pinch+tension*(.36+swell))*ease(.04,.18,v)*ease(.97,.56,v))[:,None]
            d[:,2] += .6*tension+(3.2+4.7*across)*palm*ease(.64,0.,v)
            d[:,2] -= ease(.38,.77,v)*(1.7+2.8*palm+1.26*np.sin(2*a+.55)+.52*np.cos(5*a))
        else:
            d += out*(.63+.92*ease(.80,1.,u)*gs((v-.52)/.45)+.37*tension)[:,None]
            d[:,2] += .4*tension-.8*np.sin(np.pi*u)
        V[q]=d
    N = nz(N+weld(V)-before)
    head['tailored'] = 2

if recut:
    arrays[1] = np.round(V*120).astype('<i2')
    arrays[2] = np.round(N*32767).astype('<i2')
    data = json.dumps(head, separators=(',', ':')).encode()
    data += b' '*(-len(data) % 4)
    buf = struct.pack('<I', len(data))+data
    for a in arrays:
        buf += b'\0'*(-len(buf) % 4)+a.tobytes()
    file.write_bytes(buf)

    V, N = arrays[1]/120., nz(arrays[2].astype(float))

# --- carry the surface into the atlas
A = np.full((S, S, 7+len(names)), np.nan, 'f4')
attr = np.concatenate([V, N, part[:,None], W], 1)
order = np.argsort(part[F[:,0]], kind='stable')
for f in F[order]:
    a, b, c = UV[f]*S
    lo = np.maximum(np.floor(np.min([a, b, c], 0)-1), 0).astype(int)
    hi = np.minimum(np.ceil(np.max([a, b, c], 0)+1), S).astype(int)
    d = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if (hi <= lo).any() or abs(d) < 1e-9:
        continue
    y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]+.5
    p = ((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d
    q = ((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d
    m = (p > -.02) & (q > -.02) & (p+q < 1.02)
    A[y[m].astype(int), x[m].astype(int)] = np.c_[p[m], q[m], 1-p[m]-q[m]]@attr[f]
M = ~np.isnan(A[...,0])
row, col = np.nonzero(M)
P, N = A[M][:,:3].astype(float), nz(A[M][:,3:6].astype(float))
part, Wt = np.round(A[M][:,6]).astype(int), A[M][:,7:].astype(float)
corner = np.array([(0,0,1,1)]+list(PARTS.values()))[part]
PU = (np.c_[col, row]+.5)/S
PU = (PU-corner[:,:2])/corner[:,2:]
del A
chart = np.zeros((S, S), int)
chart[M] = part+1


def image(a, fill=0.):
    out = np.full((S, S), fill)
    out[M] = a
    return out


def grad(a):
    """Difference per unit of uv, one sided along the border of a chart."""
    img, out = image(a, np.nan), []
    for ax in (1, 0):
        f, b = np.roll(img, -1, ax)-img, img-np.roll(img, 1, ax)
        f[np.roll(chart, -1, ax) != chart] = np.nan
        b[np.roll(chart, 1, ax) != chart] = np.nan
        g = np.where(np.isnan(f), b, np.where(np.isnan(b), f, (f+b)/2))
        out.append(np.nan_to_num(g[M])*S)
    return out


Pu, Pv = (np.stack(g, 1) for g in zip(*[grad(P[:,k]) for k in range(3)]))
E, Fm, Gm = (Pu*Pu).sum(1), (Pu*Pv).sum(1), (Pv*Pv).sum(1)
det = np.maximum(E*Gm-Fm**2, 1e-6*E*Gm+1e-9)
gu, gv = np.sqrt(Gm/det), np.sqrt(E/det)
px = S*np.median(gu)
cover = {}


def slope(a):
    u, v = grad(a)
    return Pu*((Gm*u-Fm*v)/det)[:,None]+Pv*((E*v-Fm*u)/det)[:,None]


def blur(a, mm):
    if mm not in cover:
        cover[mm] = np.maximum(nd.gaussian_filter(M.astype(float), mm*px), 1e-6)
    return (nd.gaussian_filter(image(a), mm*px)/cover[mm])[M]


body, guard, strap, cuff = (part == k for k in range(4))
near, w, s, side, lift, ends, axis, frame = digits(P, Wt)
finger = ease(.35, .8, w)
tip = ends[:,2]-s
back_dir = nz(np.where((w > .02)[:,None], frame[:,1], 0)*w[:,None]+np.array([0,-1.,0])*(1-w)[:,None])
facing = -blur((N*back_dir).sum(1), .9)                   # -1 on the back, +1 on the palm
# --- panels. Distance in millimetres from the seam between leather and knit
edge = -.12-finger*.86*ease(19, 6, np.where(finger > 0, tip, 99))+.05*noise(P/17, 2)
step = slope(facing-edge)
sd = np.clip((facing-edge)/np.maximum(np.linalg.norm(step, axis=1), .018), -30, 30)
z, glove = P[:,2], (body & (P[:,2] < 17)).astype(float)
leather = np.where(sd > 0, 1., 0.)*glove
gd = slope(sd)
run = np.cross(N, nz(gd))
lengthwise = np.abs((run*axis).sum(1)) > .55
along = np.where(lengthwise, (P*axis).sum(1), (P*np.cross(axis, back_dir)).sum(1))
heel = glove*ease(-3, -9, z)
warp = .9*noise(P/11, 1)
back, palm = ease(.35, -.55, facing), ease(-.05, .6, facing)
flank = 1-ease(.45, .95, np.abs(facing))


def stitches(distance, run, pitch=2.7, width=.34):
    dash = np.clip(1.5*np.cos(run*2*np.pi/pitch)+.25, 0, 1)
    return dash*gs(distance/width)


H = heel*(-1.05*gs(sd/.5)+.55*gs((sd-1.5)/1.)+.34*gs((sd+1.3)/.9))
thread = heel*stitches(sd-2.5, along)
H += .26*thread-heel*.30*gs((sd-2.5)/.75)
H += heel*.42*noise(np.c_[along/2.9, sd/9, near*5.], 3)*gs((sd-1.4)/4.6)
# Creases at the joints, fan folds on the flanks and flexed knit behind them
J2, J3 = ends[:,0], ends[:,1]
for J, amount in ((J2, 1.), (J3, .85), (0*s, .55)):
    t = (s-J)+warp
    a = amount*finger*ease(6, 10, tip)
    H += glove*a*palm*(-1.15*gs((t+.4)/.8)-.7*gs((t-3.6)/.7)-.65*gs((t+4.4)/.75)+.55*gs((t-1.8)/1.3)+.5*gs((t+2.4)/1.3))
    rib = np.cos((t+1.1*noise(P/4.6, 2))*2*np.pi/3.9)
    H += glove*a*back*gs(t/9.5)*.44*np.sign(rib)*np.abs(rib)**.7
    fan = np.arctan2(t, (facing+.9)*10.5)
    H += glove*a*flank*gs((np.hypot(t, (facing+.9)*10.5)-6.5)/6)*.46*np.cos(fan*9+1.7*warp)
# Every fingertip closes in a seam that runs around the pad. The leather
# puckers against it and the surplus wrinkles across the pad.
cap = ease(.45, .85, w)*glove
arc = tip-(3.4+4.6*gs(side/6.5))
H += cap*ease(-.75, -.2, facing)*(-.85*gs(arc/.55)+.42*gs((arc-1.35)/.8)+.36*gs((arc+1.35)/.8))
capthread = cap*ease(-.75, -.2, facing)*stitches(arc-2.3, side, 2.3, .30)
H += .22*capthread
# A second seam closes the end itself, where the two halves are rolled in.
roll = cap*ease(-.5, 0, facing)*ease(9.5, 7, tip)
H += roll*(-.75*gs(side/.5)+.45*gs((np.abs(side)-1.4)/.8))
capthread = np.maximum(capthread, roll*stitches(np.abs(side)-2.4, tip, 2.3, .30))
H += .2*roll*capthread
thread = np.maximum(thread, capthread)
pucker = 1-np.abs(noise(np.c_[side/2.5, tip/5.5, near*4.3], 0))
H += cap*ease(-.4, .2, facing)*ease(30, 9, tip)*(.62*(pucker**3-.3)+.16*noise(P/1.15, 4))
# Leather and knit over the back of the hand pull from the thumb to the cuff
hand = (1-finger)*glove
q = np.c_[(P[:,0]*.80+z*.60)/6.8, (z*.80-P[:,0]*.60)/27, P[:,1]/20]+.35*noise(P/16, 4)[:,None]
H += hand*back*1.05*((1-np.abs(noise(q, 0)))**3-.3)*ease(-96, -82, z)
q = np.c_[P[:,0]/19, z/4.9, P[:,1]/19]+.4*noise(P/13, 5)[:,None]
H += hand*ease(-48, -14, z)*.85*((1-np.abs(noise(q, 2)))**1.6-.35)
for a, b, c, width in ((-60,.30,.0,1.2), (-78,-.12,.004,1.), (-42,1.35,.006,1.1)):
    t = (z-a-b*P[:,0]-c*P[:,0]**2)/np.sqrt(1+b*b)+.9*warp
    H += hand*palm*(-.8*gs(t/width)+.38*gs((t-2.4)/1.5)+.38*gs((t+2.4)/1.5))
vein = 1-np.abs(noise(np.c_[P[:,0]/5.5, z/3.4, P[:,1]/5.5]+.5*noise(P/9, 1)[:,None], 3))
H += leather*.38*(vein**4-.2)
fine = 1-np.abs(noise(P/2.1+.6*noise(P/5, 1)[:,None], 5))
H += leather*.17*(fine**3-.25)
# A rubbed leather strip protects each finger. It is stitched on all round.
strip, stripthread = np.zeros(len(P)), np.zeros(len(P))
for k in range(2):
    a, b = (J2*.34, J2*.82) if k == 0 else (J2+(J3-J2)*.20, J2+(J3-J2)*.84)
    e = np.minimum(np.minimum(s-a, b-s), (5.3 if k == 0 else 4.7)-np.abs(side))
    e = np.where((w > .5) & (near < 4) & (facing < 0) & body, e, -9)
    strip = np.maximum(strip, ease(-.25, .75, e))
    stripthread = np.maximum(stripthread, stitches(e-1.15, np.where(np.abs(side) > 3.6, s, side), 2.3, .30)*(e > 0))
    H += glove*(-.35*gs((e+.6)/.5))
H += glove*(strip*1.15+.2*stripthread+strip*.22*(fine**3-.25))
thread = np.maximum(thread, stripthread*glove)
# The knit and leather meet at a curved, stitched seam around the thumb web.
# Work in the bind pose so the stitches follow the fold as either hand opens.
X, Y = P[:,0], P[:,1]
ax, oy = .79*X-.61*z, .61*X+.79*z
bend = 1.4*np.sin(ax/11.)+4.6*gs((ax-44.)/18)
sideA, sideB = oy+14.5-bend+.18*warp, 96-ax+.27*oy
edge = np.minimum(sideA,sideB)-5*ease(17,0,abs(sideA-sideB))
backing = leather*ease(-2, 15, Y)*ease(4, 23, X-z*.47)*ease(-4, 13, ax)
suede = ease(-.4,.6,edge)*backing
guardThread = stitches(edge+2., ax+oy*.35,2.87,.39)*backing
thread = np.maximum(thread, guardThread)
pinch = gs((edge+2.)/.69)
H += backing*(.57*gs((edge+1.)/.76)-.94*gs(edge/.49)+.38*gs((edge-2.)/1.33)
           -.38*pinch+.34*guardThread)
H += suede*(.059*(np.cos(ax*4.6)+np.cos(oy*5.2))+.16*noise(P/3.,4))
# Short creases radiate into the palm. They open out from the elastic seam,
# with a tight crease at its innermost point and a shallow return beside it.
bunch = leather*ease(-.1,.45,facing)*gs((z+10.)/16)
for start, drift, depth, reach in ((-31,.78,.61,-18), (-20,.53,.40,-25), (-14,.33,.38,-14),
                                   (-6,.25,.74,-23), (5,-.09,.65,-28), (18,-.22,.35,-16),
                                   (23,-.35,.52,-22), (30,-.54,.6,-26)):
    crease = X-start-drift*(z+12)+.72*warp+.12*np.sin(z*.31)
    H += bunch*depth*ease(reach-10,reach+5,z)*(
        -.79*gs(crease/.9)+.54*gs((crease-2.1)/1.55)+.32*gs((crease+2.3)/1.32))

# The heel wears through first. Wrap a crescent of split hide around the
# outside of the palm. Its stitched rim disappears into the side seam.
heel = .89*X+.18*z+24+5.6*gs((z+41)/17)+.31*warp
heel = np.minimum(-heel, z+.22*X+87)
heelSide = ease(-4, 6, Y)*leather
reinforce = heelSide*ease(-.25,.47,heel)
heelThread = heelSide*stitches(heel-2.,z+.46*X,2.8,.38)
H += heelSide*(-.62*gs(heel/.54)+.48*gs((heel-1.7)/1.12)
              -.28*gs((heel-2.25)/.64)+.23*heelThread)
thread = np.maximum(thread,heelThread)
# Ribbed undersleeve. The gathers sit across the arm, the ribs run along it.
sleeve = body*ease(16, 18, z)
turn = np.arctan2(P[:,1], P[:,0])
rib = np.cos(turn*72+.5*noise(P/9, 1))
gather = 1-np.abs(noise(np.c_[np.cos(turn)*2.1, np.sin(turn)*2.1, z/6.2]+.25*noise(P/12, 0)[:,None], 2))
H += sleeve*(.27*rib+1.05*(gather**2.2-.35))
# Accessories
u, v = PU[:,0], PU[:,1]
knuckles = np.array([33.5,10.5,-12.,-33.])
dx = np.min(np.abs(P[:,0][:,None]-knuckles), 1)
line = np.interp(-P[:,0], [-48,-33.5,-10.5,12,33,46], [-92,-97,-101,-99.5,-92,-85])
vent = np.maximum.reduce([gs((np.abs(z-line+1.5-o))/.62)*gs((dx/4.6)**2) for o in (-3.4,0,3.4)])
H += guard*(-.8*vent+.10*fbm(P/.8, 1)-.5*gs((v-.12)/.03)-.5*gs((v-.88)/.03))
H += cuff*(.12*np.cos(u*2*np.pi*74+.43*warp)*ease(.08, .2, v)*ease(.88, .76, v)*(.6+.4*noise(np.c_[u*46, v*2, 0*v], 1))
           -.6*gs((v-.80)/.02)+.5*gs((v-.87)/.05)+.35*noise(np.c_[u*11, v*2.3, 0*v], 4)*ease(.1, .3, v)*ease(.85, .6, v))
weave = np.cos(u*2*np.pi*58)*np.cos(v*2*np.pi*15)
box = np.maximum(gs(np.minimum(np.abs(v-.16), np.abs(v-.84))/.022)*ease(.02, .05, u),
                 gs(np.minimum(np.abs(u-.80), np.abs(u-.97))/.006)*ease(.1, .2, np.minimum(v, 1-v)))
dash = np.cos((u*64+v*14)*2*np.pi) > 0
H += strap*(.12*weave*(1-box)-.35*box+.32*box*dash)
# Curved hems on both ends of the cropped knit cuff. Gradually release the
# gathers as they approach the fastener, which holds the elastic flat.
theta = u*2*np.pi
edgeU = np.minimum(v-.143,.68-v)
ribs = np.cos(74*theta+1.13*warp+.21*np.sin(27*v+9*theta))
drawn = gs((v-.41)/.25)*ease(.06,.86,np.sin(theta-.85))
pleat = 1-np.abs(noise(np.c_[np.sin(theta)*10,np.cos(theta)*10,v*1.65]+.24*warp[:,None],3))
binding = cuff*ease(.059,-.001,edgeU)
rim = cuff*stitches(.48-edgeU*54, u*176.,2.86,.53)
H += cuff*(.12*ribs+drawn*.65*(.45-pleat**2.5))
H += .33*binding-.46*cuff*gs((edgeU-.013)/.019)+.29*rim

# Pebbled grain comes from the project's own photographed leather swatch.
sheet = np.asarray(Image.open(assets/'gear.webp').convert('RGB'), float)/255
h = sheet.shape[0]//2


def swatch(a, mm):
    a = a.mean(2)
    a = a-nd.gaussian_filter(a, 40)
    k, blend, out = a.shape[0]/mm, np.abs(N)**5, 0
    blend /= blend.sum(1, keepdims=True)
    for axis_, (i, j) in enumerate(((1,2),(0,2),(0,1))):
        out = out+blend[:,axis_]*nd.map_coordinates(a, np.stack([P[:,i]*k, P[:,j]*k]) % a.shape[0], order=1, mode='grid-wrap')
    return np.clip(out/out.std(), -3, 3)


grain, cloth = swatch(sheet[h+4:-4,4:h-4], 74), swatch(sheet[h+4:-4,h+4:-4], 80)
hide = np.maximum(leather, strip*glove)
H += hide*.062*grain
# The back is a wale knit coarse enough to survive at arm's length.
wale = np.abs(((P[:,0]+.25*P[:,1])/2.5) % 1-.5)*2
stitch = np.cos((z/1.9+.55*wale)*2*np.pi)
knit = glove*(1-hide)
H += knit*(.125*(.5-wale**1.5)+.075*stitch*(1-wale**3)+.02*cloth)

# --- the vertices already carry part of the broad shape
fine_h = H-.42*blur(H*body, 2.6)*body
hu, hv = grad(fine_h)
scale = np.maximum(gu, gv)
nx, ny = -hu*scale, -hv*scale
limit = np.minimum(1, 1.6/np.maximum(np.hypot(nx, ny), 1e-6))
length = np.sqrt((nx*limit)**2+(ny*limit)**2+1)
nx, ny = nx*limit/length, ny*limit/length
hollow = np.clip((blur(H, .55)-H)/.35, -1, 1)*.5+np.clip((blur(H, 1.6)-H)/.75, -1, 1)*.7
shade, ridge = 1-np.clip(hollow, 0, 1)*.74, np.clip(-hollow, 0, 1)
# --- paint in linear light
lin = lambda *c: (np.array(c)/255)**2.2
C, polish = np.tile(lin(92,90,72), (len(P), 1)), np.full(len(P), .12)
big, mid = fbm(P/23, 0), fbm(P/6.5, 3)


def put(mask, colour, gloss):
    global C, polish
    m = np.asarray(mask, float)
    C = C*(1-m)[:,None]+colour*m[:,None]
    polish = polish*(1-m)+gloss*m


worn = ease(.05, .85, .55*big+.6*mid+.42*palm)
tan = lin(125,122,94)*(1+.16*big+.12*mid+.115*grain)[:,None]
tan = tan*(1-worn*.30)[:,None]+lin(80,76,51)*(worn*.30)[:,None]
tan *= (1-.58*finger*ease(-.5, .1, facing)*ease(23, 5, tip)*(.8+.5*mid))[:,None]
put(leather, tan, np.clip(.33+.067*grain+.12*worn-.20*finger*ease(20, 6, tip), 0, 1))
put(reinforce, lin(97,92,72)*(1+.15*mid+.13*big+.12*grain)[:,None], .25+.04*grain)
put(suede, lin(98,98,75)*(1+.15*mid+.085*big+.11*cloth)[:,None], .11)
put(knit, lin(96,94,73)*(1+.14*big+.10*mid+.10*(1-2*wale)+.06*stitch+.05*cloth)[:,None], .07)
put(strip*glove, lin(98,87,63)*(1+.14*mid+.12*grain)[:,None], .38+.07*grain)
put(np.clip(thread*1.35, 0, 1), lin(148,137,102)*(1+.12*mid)[:,None], .15)
put(sleeve, lin(74,75,63)*(1+.09*big+.08*mid+.17*rib)[:,None], .05)
put(guard, lin(54,55,50)*(1+.10*mid+.07*fbm(P/1.1, 2))[:,None], .46)
put(cuff, lin(76,75,57)*(1+.15*mid+.115*ribs+.115*cloth+.09*drawn*(.46-pleat))[:,None], .095)
put(binding, lin(58,59,47)*(1+.13*cloth+.09*mid)[:,None], .11)
put(rim, lin(151,143,112),.09)
put(strap, lin(101,93,68)*(1+.10*mid+.06*cloth+.09*weave)[:,None], .12)
put(strap*box*dash, lin(148,138,106), .15)
# Dust sits in the hollows and along the back. Raised edges are rubbed pale.
dust = np.clip(.62*ease(.1, .9, fbm(P/15, 4)+.45*back)+.45*np.clip(hollow, 0, 1), 0, 1)*(glove+cuff+strap+.7*guard+.5*sleeve)
C = C*(1-.24*dust)[:,None]+lin(165,146,113)*(.19*dust)[:,None]
polish *= 1-.5*dust
rub = ridge*(glove+guard+.4*cuff+.4*strap)*np.clip(.6+.8*mid, 0, 1.4)
C *= (1+.55*rub*(1+.7*guard))[:,None]
polish += .20*rub*np.maximum(hide, guard)
C *= shade[:,None]
# Light never reaches the undersleeve right below the lip of the cuff.
C *= (1-sleeve*.55*ease(27, 19, z))[:,None]


def save(channels, srgb, name, quality):
    img = np.stack([image(c) for c in channels], -1)
    k = S//OUT
    m = M.reshape(OUT, k, OUT, k, 1)
    img = (img.reshape(OUT, k, OUT, k, -1)*m).sum((1,3))/np.maximum(m.sum((1,3)), 1)
    near = nd.distance_transform_edt(m.sum((1,3))[...,0] == 0, return_distances=False, return_indices=True)
    img = np.clip(img[near[0], near[1]], 0, 1)
    img = np.round((img**(1/2.2) if srgb else img)*255).astype('u1')
    Image.fromarray(img).save(assets/'hands'/name, quality=quality, method=6)
    print(name, (assets/'hands'/name).stat().st_size)


save(C.T, True, 'glove-color.webp', 86)
save([nx*.5+.5, ny*.5+.5, np.clip(polish, 0, 1)], False, 'glove-relief.webp', 82)
print('%.2f texels/mm' % (px*OUT/S))
