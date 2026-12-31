"""Original sidearm for Trenches. Run blender -b -t 2 -P tools/bake-eagle.py.
The mesh, finish coordinates and cavity light are packed for the pistol loader.
tools/eagle-marks.py builds the separate stamping map with Pillow.
"""
import io
import json
import math
import struct
import zlib
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

assets = Path(__file__).resolve().parents[1] / 'assets'
V = Vector
parts = {}
origin = (0, 0, 0)
well = (0, -128, -16.5)
axis = (0, -math.cos(.214), math.sin(.214))
groups = [('Desert Eagle', origin), ('slide', origin), ('magazine', well),
          ('trigger', (0, -33, -72)), ('hammer', (0, -21, -1)),
          ('slide stop', (0, -28, -72)), ('catch', (0, -55, -57))]
anchors = dict(muzzle=(0, 0, -241), port=(10, 5, -81),
               rear=(0, 24, -16), front=(0, 24, -228),
               grip=(0, -89, -25), well=well, axis=axis)
frame, slide, mag, trigger, hammer, latch, release = range(len(groups))
batches = ['Frame and barrel', 'Bolt carrier', 'Steel magazine', 'Trigger bow',
           'Spurred hammer', 'Slide release', 'Magazine catch']

# sRGB tint, polish. The shader adds the silver reflection to the base coat.
silver = (0xb1b1ae, .84)
satin = (0x979998, .78)
bright = (0xbdbdba, .94)
alloy = (0x7f8081, .68)
inset = (0x47494b, .47)
carbon = (0x28292b, .36)
black = (0x181919, .29)
dark = (0x09090a, .10)
grip = (0x202122, .12)
rubber = (0x1c1c1d, .17)
red = (0xb4130e, .10)
brass = (0xc48835, .67)
copper = (0xbb6032, .62)


def mesh(points, faces):
    b = bmesh.new()
    verts = [b.verts.new(p) for p in points]
    for loop in faces:
        b.faces.new([verts[i] for i in loop])
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    return b


def skin(rows):
    n = len(rows[0])
    end = (len(rows)-1)*n
    faces = [list(range(n)), list(range(end, end+n))]
    for i in range(end):
        j = i + 1 if (i+1) % n else i+1-n
        faces.append([i, j, j+n, i+n])
    return mesh([p for row in rows for p in row], faces)


def prism(path, lo, hi, plane='zy'):
    def at(a, b, d):
        return (d, b, a) if plane == 'zy' else (a, b, d) if plane == 'xy' else (a, d, b)
    return skin([[at(x, y, k) for x, y in path] for k in (lo, hi)])


def box(x1, x2, y1, y2, z1, z2):
    return prism([(x1,y1), (x2,y1), (x2,y2), (x1,y2)], z1, z2, 'xy')


def disc(r, start, end, y, z, n=18, plane='zy'):
    return prism([(z+r*math.cos(i*math.tau/n), y+r*math.sin(i*math.tau/n))
                  for i in range(n)], start, end, plane)


def boolean(b, tool, op='DIFFERENCE'):
    # Exact intersections leave some collinear vertices. Dissolve them before
    # turning edges so that they don't pinch a bevel into several little facets.
    def temporary(bm):
        data = bpy.data.meshes.new('temporary')
        bm.to_mesh(data)
        obj = bpy.data.objects.new('part', data)
        bpy.context.collection.objects.link(obj)
        return obj
    obj, cutter = temporary(b), temporary(tool)
    modifier = obj.modifiers.new('route', 'BOOLEAN')
    modifier.operation, modifier.object, modifier.solver = op, cutter, 'EXACT'
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    b.clear()
    b.from_mesh(evaluated.data)
    tool.free()
    for item in (obj, cutter):
        data = item.data
        bpy.data.objects.remove(item, do_unlink=True)
        bpy.data.meshes.remove(data)
    bmesh.ops.dissolve_limit(b, angle_limit=.001, verts=list(b.verts), edges=list(b.edges))
    b.normal_update()
    assert len(b.faces)
    return b


def bevel(b, size, steps=2, angle=.49, clamp=True):
    b.normal_update()
    edges = [e for e in b.edges if e.calc_face_angle(0) > angle]
    if edges:
        bmesh.ops.bevel(b, geom=edges, offset=size, segments=steps, profile=.5,
                        affect='EDGES', clamp_overlap=clamp)
    return b


def add(group, b, material, bevel_size=0, *, steps=2, name='', kind=0, grain=0, transform=None):
    if bevel_size:
        bevel(b, bevel_size, 1 if bevel_size <= .295 else steps)
    if transform:
        for v in b.verts:
            v.co = transform(*v.co)
    b.normal_update()
    parts.setdefault((group, name or batches[group], kind), []).append((b, material, grain))


def mirror(path):
    return path + [(-x, y) for x, y in reversed(path)]


# The fixed barrel has a full lower chin at the muzzle, a faceted shoulder
# below the rib, and a transition to a turned chamber at the port.
crown = mirror([(9.7, 13.2), (14.6, 8.1), (15, -.7), (12.8, -8.1)])
block = prism(crown, -240, -117, 'xy')
boolean(block, prism([(-241,14),(-240,-2),(-235,-17),(-128,-17),
                      (-117,-2),(-117,30),(-239,30)], -25, 25), 'INTERSECT')
boolean(block, disc(7.78,-245,-212,0,0,44,'xy'))
add(frame, block, silver, .47)
chin = prism(mirror([(14.98,-.38),(16.4,-8.4),(16.4,-18),
                     (13.8,-23),(8.5,-26.4)]),-240,-209,'xy')
boolean(chin, prism([(-240,-1),(-229,-28),(-206,-28),(-206,2),(-240,2)], -22,22),'INTERSECT')
boolean(chin, disc(7.78,-246,-211,0,0,44,'xy'))
add(frame, chin, satin, .4, grain=-1)
# Flush black bore with a recessed, burnished crown and a shadowed throat.
for r, inner, a, b, mat in [(7.74,6.55,-237.2,-217,bright), (6.56,6.32,-236.9,-198,black)]:
    add(frame, boolean(disc(r,a,b,0,0,40,'xy'),disc(inner,a-1,b+1,0,0,40,'xy')),mat,.12,steps=1)
add(frame,disc(6.34,-228,-188,0,0,30,'xy'),dark)
for x in (-5.6,5.6):
    for r,depth,mat in [(3.21,.4,alloy),(2.58,.61,inset),(1.69,.73,black)]:
        cap=disc(r,-240-depth,-229,-17.2,x,20,'xy')
        for v in cap.verts:
            v.co.z-=.407*(v.co.y+1)
        add(frame,cap,mat,.12,steps=1)
add(frame,disc(14.45,-132,-81.25,0,0,40,'xy'),bright,.6,steps=3)
add(frame,disc(11.8,-114,-80.93,0,0,40,'xy'),inset,.3)
add(frame,disc(8.7,-86,-80.82,0,0,36,'xy'),dark,.22)
add(frame,box(-9.5,9.5,-17,-4,-211,-81.8),alloy,.9)

# Grooves under the rail teeth and a recessed centre line on each land.
add(frame, prism(mirror([(7.7,13.82),(9.3,12.3),(9.3,10.4)]), -238.6,-121,'xy'),satin,.26)
add(frame, box(-7.5,7.5,13.75,13.96,-233,-125),inset,.06)
for i in range(9):
    a, b = (-238,-209.3) if i==0 else (-204.3+10.75*(i-1),-198.55+10.75*(i-1))
    path = mirror([(6.2,15.69),(6.65,16.3),(9.2,16.3),(10.34,15.12),
                   (10.34,14.41),(8.6,12.5)])
    add(frame,prism(path,a,b,'xy'),silver,.23)
add(frame,box(-9,9,-25,-18,-222,-102),satin,1)
add(frame,prism(mirror([(14.8,-20.6),(14.8,-22.9),(11.9,-26.55)]),-219,-97,'xy'),satin,.52)
for side in (-1,1):
    add(frame,box(side*10,side*14.5,-20.83,-19.66,-217,-63),inset,.22)

# Rear carrier. The arms run forward around the gas assembly. A U cut
# opens over the magazine when the carrier runs back, leaving the barrel fixed.
hood = prism([(-208.7,-20.12),(-208.7,-1.28),(-88,-1.28),(-85.5,-.78),(-84.5,.2),
              (-81,5.1),(-81,18.04),(-42,18.04),(-35,17.1),(-10,17.1),
              (.8,6.5),(7.5,-20.12)], -16.58,16.58)
boolean(hood,prism(mirror([(9.52,18.32),(14.75,12.0),(14.96,-.36),
                           (16.58,-7.58),(16.58,-22)]),-215,13,'xy'),'INTERSECT')
boolean(hood,box(-11.4,11.4,-25,27,-211,-80.12))
boolean(hood,box(-5.6,5.6,-24,-3.2,-6.7,13))
# Sloping front edge of each serration meets a flat cutting face.
for side in (-1,1):
    cutters=[]
    for k in range(15):
        z = -69+4.97*k
        profile = [(side*x,z+u) for x,u in [(13.79,0),(13.79,.91),(18,2.29),(18,-.88)]]
        groove = prism(profile,-23,7.4,'xz')
        for v in groove.verts:
            v.co.z -= .29*(v.co.y+8)
        cutters.append(groove)
    tool = cutters[0]
    for c in cutters[1:]:
        m = bpy.data.meshes.new('join')
        c.to_mesh(m)
        tool.from_mesh(m)
        bpy.data.meshes.remove(m)
        c.free()
    boolean(hood,tool)
    pocket = prism([(-41.6,6),(-40,11),(-37,13.25),(-15,13.25),
                    (-10,10.8),(-9,5.2),(-12,-.1),(-36,-4.6),(-40,-2.4)],side*12.4,side*22)
    boolean(hood,pocket)
# Roll the long corners before the cuts are batched.
bevel(hood,.27,2,.31,False)
add(slide,hood,silver,grain=-1)
# The internal carrier and bolt face, seen at the chamber check and slide lock.
add(slide,disc(10.7,-80.1,-57,0,0,36,'xy'),carbon,.45)
add(slide,disc(7.7,-80.52,-75,0,0,28,'xy'),alloy,.26)
add(slide,disc(6.9,-80.6,-79,0,0,28,'xy'),inset,.14)
add(slide,prism([(-80.84,-.94),(-80.84,3.77),(-76.37,8.3),(-70.73,8.3),
                 (-69.38,5.66),(-71.51,.32)],12.4,14.82),inset,.32)
add(slide,disc(1.06,14.27,15.19,5.11,-73.91,12),alloy,.12)
for a in range(6):
    tooth = box(-1.7,1.7,7.9,10.8,-80.98,-75)
    tooth.transform(Matrix.Rotation(math.pi*a/3, 4, 'Z'))
    add(slide,tooth,alloy,.23)
# Rear firing-pin tunnel and the stepped cover behind the hammer.
for r,d,mat in [(4.44,.27,dark),(3.81,.48,inset),(2.41,.54,carbon),(1.71,.68,alloy)]:
    plug=disc(r,-2,d,0,0,24,'xy')
    for v in plug.verts:
        v.co.y+=8.1
        v.co.z+=.8-(v.co.y-6.5)*1.02
    add(slide,plug,mat,.09,steps=1)
for s in (-1,1):
    def plate(x1,x2,y1,y2,depth,mat,radius):
        p=box(s*x1,s*x2,y1,y2,-1,depth)
        for v in p.verts:
            v.co.z+=.8-(v.co.y-6.5)*.252
        add(slide,p,mat,radius)
    plate(4.72,12,-19.98,-4.12,.34,black,.29)
    plate(5.18,11.4,-19.9,-4.81,.64,alloy,.38)
    plate(5.0,9.6,-19.91,-5.52,.91,satin,.32)
    plate(12.17,14.96,-18.9,-9.15,.24,carbon,.18)
    plate(12.61,14.52,-18.5,-9.52,.45,alloy,.21)
# The rim of the cartridge follows the breech face on a chamber check.
for r,a,b,mat in [(6.7,-100,-83.4,brass),(5.84,-83.7,-82.44,alloy),(6.79,-82.6,-80.58,brass)]:
    add(slide,disc(r,a,b,0,0,20,'xy'),mat,.14,steps=1,name='Chambered round')

# Ambidextrous safety paddles, recess, witness pin, fire dot and slotted pivots.
for s in (-1,1):
    pad=[(-41,6),(-40,10.5),(-37,12.75),(-15,12.75),(-11,10.1),(-9.9,5.1),
         (-12.6,.28),(-36,-4.08),(-39.5,-2.1)]
    add(slide,prism(pad,s*11.6,s*12.83),inset,.25)
    add(slide,prism([(-40,5),(-40,10),(-38,12),(-17,12),(-13,11.4),(-10.6,8.8),
                     (-10.4,4.6),(-11.5,1.9),(-14.1,.1),(-17.4,-.21),(-21,.83)],s*12.86,s*16.1),satin,.55,steps=3)
    add(slide,disc(1.68,s*12,s*13.05,-.84,-30.3,18),carbon,.09)
    add(slide,disc(1.29,s*12.8,s*13.25,-.84,-30.3,18),red,.08)
    add(slide,disc(1.65,s*12,s*13.27,-1.29,-37,14),bright,.12)
    add(slide,disc(3.88,s*15,s*16.28,6.22,-16.8,30),dark,.16)
    screw=disc(3.51,s*15.92,s*16.56,6.22,-16.8,32)
    boolean(screw,prism([(-21,4.2),(-12,7.29),(-12,8.21),(-21,5.12)],s*16.19,s*17))
    add(slide,screw,alloy,.13)
    lever=prism([(-39.9,6.4),(-39.6,10.3),(-38.4,11.7),(-29.6,10.64),(-27,9.1),
                 (-27,7),(-28.4,5.94),(-37.7,5.2)],s*15.3,s*20)
    for v in lever.verts:
        v.co.x -= s*max(0, v.co.z+38)*.26
    add(slide,lever,silver,.5)
    for k in range(6):
        y=5.84+k*.99
        tooth=prism([(s*20.13,-40.05),(s*20.47,-38.16),(s*18.41,-30.4),
                     (s*16.6,-30.4),(s*18.9,-40.02)],y,y+.45,'xz')
        add(slide,tooth,alloy,.138,steps=1)

# Dovetailed sights with a true cutout down to the notch floor. Bronze
# retaining rings around luminous inserts keep the front post easy to read.
add(slide,prism([(-23.5,15.7),(-21.9,18.2),(-12.5,18.2),(-11,15.7)],-13.4,13.4),inset,.26)
sight=prism(mirror([(7.8,24),(9.1,23.73),(10.45,22.68),(10.99,21.34),(10.99,17)]),-26,-12,'xy')
boolean(sight,prism([(-26,16),(-26,17.7),(-17.6,24),(-11,25.3),(-11,16)],-14,14),'INTERSECT')
boolean(sight,box(-2.19,2.19,20.33,25,-30,-10))
add(slide,sight,black,.255)
for s in (-1,1):
    for i in range(6):
        y=17.82+i*.92
        add(slide,box(s*(2.53 if i>=3 else .02),s*9.44,y,y+.35,-12.17,-11.94),carbon,.06,steps=1)
    for r,z,mat in [(1.49,-11.76,dark),(1.23,-11.66,alloy),(1.06,-11.57,carbon)]:
        add(slide,disc(r,-12.61,z,21.94,s*5.18,24,'xy'),mat,.085,steps=1)
    add(slide,disc(.828,-11.64,-11.52,21.94,s*5.18,24,'xy'),(0xd5e1cb,0),name='Rear inserts',kind=2)
    # Rear dovetail witness strokes.
    add(slide,box(s*8.45,s*9.82,17.9,18.04,-12.64,-11.54),alloy,.05,steps=1)
add(frame,prism([(-234,15.6),(-232,17.4),(-226,17.4),(-224,15.6)],-10.4,10.4),carbon,.23)
add(frame,prism([(-232,16.96),(-232,22.7),(-231.5,23.6),(-230.69,24),(-228.65,24),
                 (-220.45,18),(-220.45,16.96)],-2.27,2.27),black,.22)
# Recess the front face towards the muzzle, straight towards the eye.
add(frame,box(-2.27,2.27,17.15,24,-229.41,-225.2),black,.21)
add(frame,disc(1.94,-226.16,-224.85,21.64,0,24,'xy'),dark,.08)
add(frame,disc(1.58,-225,-224.72,21.64,0,24,'xy'),(0xf36621,0),name='Front insert',kind=2)
add(frame,disc(.92,-224.81,-224.68,21.64,0,24,'xy'),(0xffeac0,0),name='Front insert',kind=2)

# The relieved web behind the grip blends into the tang and the hammer slot.
body_outline = [(-131,-20.65),(7.8,-20.65),(10.1,-22.1),(18.3,-23.4),(25,-25.6),
    (29.7,-28.1),(30.1,-29.6),(28.5,-31.2),(11.5,-31.6),(6.9,-32.7),
    (2.5,-35.4),(-.2,-39.6),(-1.54,-45.1),(-1.02,-52.6),(11.94,-118),
    (13,-125.1),(11.5,-127.7),(-53,-127.7),(-51.44,-117),(-61.6,-68.6),
    (-63.9,-65.6),(-67.3,-63.64),(-72.3,-63.88),(-76.2,-64.89),(-102.8,-64.89),
    (-105,-64.22),(-105.6,-63.3),(-105,-56),(-105.35,-48.5),(-106.9,-41.6),
    (-109,-36.54),(-112.63,-32.1),(-117.1,-29.12),(-122,-27.33),(-131,-26.45)]
guard = [(-89,-32.05),(-96.1,-32.99),(-99.12,-34.43),(-100.69,-37.1),(-101.44,-41.15),
         (-101.9,-56.8),(-101,-59.27),(-98.8,-60.61),(-76,-60.97),(-70,-59.67),
         (-66.5,-57.61),(-63.22,-54.58),(-61.61,-50),(-61.47,-43.5),
         (-62.84,-38.7),(-66.51,-34.71),(-72.37,-32.81),(-80.43,-32.05)]
body=boolean(prism(body_outline,-14.55,14.55),prism(guard,-20,20))
# Narrow the guard and break both edges at the top of the strap. Keep
# the outside face of the frame planar down to the sculpted finger recess.
for side in (-1,1):
    boolean(body,prism([(-120,-29.94),(-111,-30.86),(-97,-31.48),(-72,-31.1),
                        (-66,-35.43),(-64,-49),(-65,-59.12),(-71,-66),(-119,-66)],
                        side*8.9,side*20))
boolean(body,prism(mirror([(7.65,32),(8.1,27),(11.24,14),(14.7,3),(15.15,-140)]),
                   -140,30,'xz'),'INTERSECT')
boolean(body,box(-5,5,-25.6,-18,-9,17))
def bore_well(shape):
    return boolean(shape,prism([(-38.03,-137),(-62.35,-25),(-15.1,-25),(9.23,-137)],-9.71,9.71))
bore_well(body)
bevel(body,.68,3,.48)
add(frame,body,satin,grain=-1)
# Two narrow steps milled into the tang run on either side of the hammer.
for s in (-1,1):
    rail=prism([(-6.6,-22.63),(11.44,-22.6),(18.03,-23.52),(24.3,-25.47),
                (26.4,-26.8),(18.8,-25.09),(11.4,-24.64),(-4.3,-25.1)],s*5.4,s*9.66)
    add(frame,rail,satin,.43)

# Polished upper race and a finer body reveal around the trigger guard.
for s in (-1,1):
    add(frame,prism([(-202,-21.08),(-202,-23.1),(-119,-23.1),(-99,-24.4),(-79,-24.4),
                     (-73,-23.1),(-32,-23.1),(-32,-20.97)],s*13,s*14.84),satin,.26)
# Curved black hammer with radial grip teeth and the light-catching edges of
# the slot cut through the shank. Its rotation is about the lower pin.
spur = prism([(-4,-24.7),(-4.7,-15.6),(-4,-9.7),(-1.7,-3.2),(-1.63,3.1),
              (.7,5.18),(5.2,5.54),(12.7,7.9),(14.55,7.6),(15.61,6.45),
              (15.65,4.33),(12.03,.76),(8,-4.8),(5.1,-10),(3.64,-15.45),
              (3.9,-23.27),(1.52,-25.11)],-4.0,4.0)
boolean(spur,disc(2.63,-6,6,-15.7,.14,20))
boolean(spur,box(-1.49,1.49,-25,-10.67,1.6,7))
add(hammer,spur,carbon,.48)
for i in range(8):
    z=1.6+1.52*i
    y=5.49+.313*(z-5.2)
    add(hammer,prism([(z,y-.42),(z+.47,y+.68),(z+1.1,y+.88),(z+1.39,y-.3)],-4.06,4.06),inset,.12,steps=1)
add(hammer,disc(1.92,-4.42,4.42,-15.7,.14),alloy,.16)

# The moulded grip has a wide palm swell, inset pebbled panels and a smooth
# border. The black backstrap curls around the silver heel on both sides.
panel = [(-52.4,-33.8),(-25.9,-33.8),(-25.9,-22.4),(-15.38,-22.4),(-3.99,-55.1),
         (11.1,-95.3),(14.4,-112.4),(14.45,-120.1),(12.4,-121.58),(-43.3,-121.58),
         (-45.3,-118.3),(-55.06,-37.46)]
texture = [(-49.5,-40),(-40.3,-39.8),(-31,-40.74),(-19.52,-43.3),(-14.4,-46.76),
           (-10.18,-53.31),(6,-96.4),(9.8,-112.5),(8.98,-116.6),(-38.78,-116.6),
           (-40.6,-115.39),(-51.2,-44.2)]
def swell(x,y,z):
    fade=min(1,max(0,(-y-37)/32))*min(1,max(0,(y+126)/13))
    return (x*(1+.095*fade),y,z)
for s in (-1,1):
    add(frame,prism(panel,s*11,s*16.53),rubber,1.52,steps=4,transform=swell)
    add(frame,prism(texture,s*15.6,s*16.9),grip,.47,grain=1,transform=swell)
    # Smooth sash crossing the textured field with a stamped, recessed medallion.
    add(frame,prism([(-46,-61.4),(7.3,-96),(8.1,-103),(-44.58,-71)],s*15,s*17.06),rubber,.45,transform=swell)
    for r,d,mat in [(9.4,17.49,black),(8.84,17.74,carbon),(8.2,17.87,rubber)]:
        add(frame,disc(r,s*15.61,s*d,-78,-24,36),mat,.18,transform=swell)
    for i in range(3):
        z=-30.6+i*1.66
        add(frame,prism([(z,-75.1-i*1.58),(z+12-i*3.28,-75.1-i*1.58),
                         (z+10.75-i*3.28,-76.2-i*1.58),(z+1.4,-76.2-i*1.58)],s*19,s*19.92),inset,.14)
    add(frame,disc(2.97,s*14.5,s*18.77,-97.45,3.19),black,.35)
    cap=disc(2.28,s*17.4,s*19.01,-97.45,3.19)
    boolean(cap,prism([(1,-94.9),(5.6,-99.23),(5.6,-100.32),(1,-95.99)],s*18.61,s*20))
    add(frame,cap,alloy,.13)
back=prism([(-6.68,-54.1),(-.94,-54.1),(3.58,-64.1),(12.26,-92.44),(15.68,-111.4),
            (15.5,-119.8),(13.99,-121.58),(5.04,-121.58),(-5,-79.4)],-15.65,15.65)
add(frame,back,rubber,2.16,steps=4,grain=1)
add(frame,bore_well(prism([(-51,-117),(-49.1,-119.9),(14.6,-121.9),(13.7,-125.45),(8,-129.4),(-55,-129.4)],
                          -15.38,15.38)),satin,1.06)
# Swept trigger, the scallop of the slide lock and two frame pivots.
add(trigger,prism([(-76.2,-31),(-74.15,-35.45),(-73.5,-40),(-73.36,-44.5),(-73.8,-48.57),
                   (-75.2,-52.6),(-78.5,-57.3),(-78.1,-58.16),(-74.3,-56.83),(-70.7,-54),
                   (-67.93,-50.37),(-66.4,-44),(-66.7,-39),(-68.6,-34),(-70.6,-31.7)],-3.91,3.91),bright,.79,steps=3)
for s in (-1,1):
    for z,y,r in [(-101,-32.69,3.9),(-101,-22.6,5.16),(-72,-28,3.54)]:
        for d,rad,mat in [(14.65,r+.24,inset),(15.21,r,bright),(15.34,r-.57,satin)]:
            add(frame,disc(rad,s*11,s*d,y,z),mat,.22)
    for d,rad,mat in [(15.3,3.71,carbon),(16.24,3.21,alloy),(16.44,2.66,silver)]:
        add(release,disc(rad,s*11,s*d,-55,-57),mat,.19)
add(latch,prism([(-75,-31.3),(-75,-26.8),(-73,-24.81),(-34,-24.34),(-34,-30.26),(-48,-30.33),(-54,-31.53)],-16.47,-13.7),silver,.42)
add(latch,prism([(-60,-30.3),(-60,-26.2),(-34,-25.1),(-34,-30.32)],-18.05,-16),carbon,.36)
for i in range(4):
    add(latch,box(-18.8,-17.51,-30.14+i*1.17,-29.48+i*1.17,-59+i*.2,-34.64),alloy,.15)
for i in range(5):
    add(release,box(-16.83,-16,-56.85+i*.89,-56.47+i*.89,-58.69,-55.3),alloy,.14,steps=1)

# The pressed-steel magazine is a separate moving assembly. Build its walls
# parallel to the insertion axis, with an open mouth and overhanging feed lips.
def tube(x,y,z):
    return (x, well[1]-axis[1]*y+axis[2]*z, well[2]-axis[2]*y-axis[1]*z)
def wall(b, mat, turn=.21, name=''):
    add(mag,b,mat,turn,transform=tube,name=name)
wall(box(-8.45,8.45,-1,108,-21.4,21.4),inset,1.23)
wall(box(-7.34,7.34,105.8,113.4,-20.57,20.57),dark,.94)
wall(box(-6.95,6.95,109.1,114.5,-20.2,20.15),carbon,.69)
for s in (-1,1):
    wall(box(s*7.42,s*8.56,4,111,-20.8,20.84),alloy,.45)
    for z in (-13.63,11.9):
        wall(box(s*8.12,s*8.92,8.13,96,z-1.1,z+1.1),inset,.39)
    for j in range(6):
        y=17+14.5*j
        wall(disc(2.3,s*8,s*8.7,y,3,12),satin,.12)
        wall(disc(1.91,s*8.66,s*8.79,y,3,12),dark,.05)
    wall(prism([(s*8.51,106),(s*7.46,119.59),(s*6.34,123.66),(s*4.67,124.13),
                (s*4.49,123.14),(s*5.63,122.64),(s*6.45,119.4),(s*7.4,106)],-4,20.89,'xy'),alloy)
    wall(prism([(-20.87,108.5),(-20.23,115.5),(-4.1,119.55),(2,118),(4,108.46)],s*6.64,s*7.81),inset)
# Slightly tilted follower, headstamp recess, cartridge extractor groove and jacket.
for radius,a,b,mat in [(6.7,15.9,18.1,brass),(5.9,14.6,16.2,alloy),
                       (6.78,-12.4,14.67,brass),(6.33,-15.94,-12.3,copper),
                       (2.53,18.02,18.4,alloy),(2.17,18.2,18.59,bright)]:
    wall(disc(radius,a,b,118.9,0,18,'xy'),mat,.19,'rounds')
wall(skin([[(r*math.cos(i*math.tau/24),118.9+r*math.sin(i*math.tau/24),z) for i in range(24)]
           for r,z in [(6.33,-15.8),(6,-17.1),(4.57,-19.23),(3.04,-20.92)]]),copper,.19,'rounds')
wall(disc(1.39,-21.08,-20.78,118.9,0,16,'xy'),dark,.08,'rounds')
add(mag,box(-10.55,10.55,-131.1,-125.6,-49.12,6.72),carbon,.82)
add(mag,box(-12.16,12.16,-133.1,-130.72,-51.23,7.69),alloy,.63)
add(mag,box(-11.51,11.51,-133.6,-132.76,-50.1,6.5),black,.33)
add(mag,disc(3.9,-133.83,-132.5,-14,0,24,'xz'),inset,.25)

# Bake hemispherical contact at the actual article scale. Shadowed grooves
# stay dark when the sun moves, with enough light on the outward lips for glints.
def field():
    points, faces = [], []
    for (group, name, kind), objects in parts.items():
        if kind or group == mag or name=='Chambered round':
            continue
        for b, _, _ in objects:
            b.verts.index_update()
            base = len(points)
            points.extend(v.co[:] for v in b.verts)
            faces.extend([base+v.index for v in f.verts] for f in b.faces)
    return BVHTree.FromPolygons(points, faces)
tree = field()
def hemisphere(n):
    for i in range(n):
        phi = i * 2.399963
        u = (i+.5)/n
        yield V((math.cos(phi)*math.sqrt(u),math.sin(phi)*math.sqrt(u),math.sqrt(1-u)))
rays = list(hemisphere(28))
def ambient(p,normal):
    tangent=normal.orthogonal().normalized()
    basis=Matrix((tangent,normal.cross(tangent),normal)).transposed()
    start = p+normal*.073
    hidden = 0
    for ray in rays:
        hit = tree.ray_cast(start,basis @ ray,18)[3]
        if hit is not None:
            hidden += 1-hit/18
    return max(.04,1-hidden/len(rays)*1.22)

stream = io.BytesIO()
header = dict(groups=groups,anchors=anchors,parts=[])
def channel(array, scale, dtype):
    values=np.rint(np.asarray(array)*scale)
    lim=np.iinfo(dtype)
    assert values.min() >= lim.min and values.max() <= lim.max, (name,values.min(),values.max())
    stream.write(values.astype(dtype).tobytes())
for (group,name,kind), objects in parts.items():
    positions, normals, coords, shades, coats, faces = [],[],[],[],[],[]
    offset=V(groups[group][1])
    for b,(color,gloss),grain in objects:
        b.verts.index_update()
        # Weight by face area so the long flats stay planar right up to their
        # chamfer. Keep a split normal on sharp, unbevelled corners.
        area={f:f.calc_area() for f in b.faces}
        smooth={}
        wear={}
        for v in b.verts:
            adjacent=list(v.link_faces)
            if not adjacent:
                continue
            mean=sum((f.normal*area[f]**.66 for f in adjacent),V()).normalized()
            smooth[v.index]=mean
            wear[v.index]=min(1,sum(max(0,e.calc_face_angle_signed(0)) for e in v.link_edges)*.71)
        bmesh.ops.triangulate(b,faces=list(b.faces))
        cached={}
        for f in b.faces:
            if f.calc_area() < .00007 or f.normal.length < .99:
                continue
            tri=[]
            for v in f.verts:
                normal=smooth[v.index]
                if normal.length<.99 or normal.dot(f.normal)<.42:
                    normal=f.normal
                key=(v.index,*[round(a,4) for a in normal])
                if key not in cached:
                    cached[key]=len(positions)
                    xyz=v.co
                    positions.append(tuple(xyz-offset))
                    normals.append(normal[:])
                    srgb=np.array([(color>>k)&255 for k in (16,8,0)])/255.
                    linear=np.where(srgb>.04045,((srgb+.055)/1.055)**2.4,srgb/12.92)
                    shades.append(np.sqrt(linear))
                    if kind==0:
                        x,y,z=xyz
                        # Longitudinal brushing and parallel text on the flats.
                        u,t=(z,y) if abs(normal.x)>.55 else (z,x) if abs(normal.y)>.55 else (x,y)
                        stamp=grain<0 and abs(normal.x)>.95
                        coords.append((u,t))
                        feature=(.33 if x<0 else .67) if stamp else max(0,grain)
                        exposure=1 if group==mag else .82 if name=='Chambered round' else ambient(xyz,normal)
                        # The carrier shades the breech only in battery. Keep its
                        # shadow local so it cannot spill up the turned shoulder.
                        if group==frame and -132<z<-81 and y>-3:
                            exposure=max(exposure,.57+.28*max(0,normal.y))
                        if group==frame and -31<y<-20 and abs(x)>13.5:
                            exposure=max(exposure,.64)
                        coats.append((gloss, feature, wear[v.index], exposure))
                tri.append(cached[key])
            faces.extend(tri)
    # The smallest corner slivers can collapse on the fixed-point grid.
    # Drop them after quantisation, before emitting each index range.
    triangles=np.asarray(faces).reshape(-1,3)
    points=np.rint(np.asarray(positions)*128)[triangles]
    area=np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0])
    faces=triangles[np.any(area!=0,axis=1)].ravel()
    count=len(positions)
    assert count < 65536 and np.linalg.norm(normals,axis=1).min()>.99
    header['parts'].append([group,name,kind,count,len(faces)])
    print(name,count,'vertices',len(faces)//3,'triangles')
    channel(positions,128,'<i2')
    channel(normals,32767,'<i2')
    if kind==0:
        channel(coords,128,'<i2')
    channel(faces,1,'<u2')
    channel(shades,255,'u1')
    if kind==0:
        channel(coats,255,'u1')
    if stream.tell()%2:
        stream.write(b'\0')
data=json.dumps(header,separators=(',',':')).encode()
if len(data)%2:
    data+=b' '
binary=zlib.compress(struct.pack('<H',len(data))+data+stream.getvalue(),9)
(assets/'eagle.bin').write_bytes(binary)
print(sum(part[-1] for part in header['parts'])//3,'triangles,',len(binary),'bytes')
