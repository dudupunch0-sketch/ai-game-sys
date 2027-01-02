"""blender -b -t 2 -P tools/wolyoung_blockout.py -- /tmp/Wolyoung.blend"""
import sys
from pathlib import Path
from math import pi, sin, cos
import bpy
from mathutils import Vector, Matrix

if not bpy.app.background:
    raise RuntimeError('Run in a fresh Blender background process')
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
if out.exists() or out.suffix != '.blend':
    raise ValueError('Choose a new .blend file')
sheet = Path(__file__).resolve().parents[1] / 'game/wolyoung-sheet.jpg'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
image = bpy.data.images.load(str(sheet))
assert tuple(image.size) == (1536, 1024)
image.pack()
# Source pixels, Y down. The bun-to-floor height is a working scale only.
scale = 1.8 / (1006 - 14)

def point(x, y, depth=0):
    return Vector((x*scale, depth*scale, (1006-y)*scale))

def group(name):
    g = bpy.data.collections.new(name)
    scene.collection.children.link(g)
    return g

refs = group('01 | Orthographic guides')
parts = group('02 | Rigid volumes')
bones = group('03 | Pose controls')
for name, center, yaw in [('Front',320,0),('Right',750,pi/2),('Back',1215,pi)]:
    ref = bpy.data.objects.new(name,None)
    refs.objects.link(ref)
    ref.empty_display_type = 'IMAGE'
    ref.data = image
    ref.empty_display_size = 1536*scale
    ref.empty_image_offset = (-center/1536, -18/1024)
    ref.rotation_euler = (pi/2,0,yaw)
    ref.empty_image_side = 'FRONT'
    ref.empty_image_depth = 'BACK'
    ref.show_empty_image_only_axis_aligned = True
    ref.show_empty_image_perspective = False
    ref.color[3] = .6
    ref.use_empty_image_alpha = True
    ref.hide_select = True

arm = bpy.data.armatures.new('Wolyoung')
rig = bpy.data.objects.new('Wolyoung',arm)
bones.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
rig.show_in_front = True
arm.display_type = 'STICK'
bpy.ops.object.mode_set(mode='EDIT')

def bone(name, a, b, parent=None):
    item = arm.edit_bones.new(name)
    item.head, item.tail = point(*a), point(*b)
    if parent:
        item.parent = arm.edit_bones[parent]

bone('root',(0,472),(0,400))
bone('chest',(0,400),(0,210),'root')
bone('head',(0,210),(0,57),'chest')
bone('hair',(0,82,45),(0,345,85),'head')
for sign,side in [(1,'.L'),(-1,'.R')]:
    shoulder, elbow, wrist = (90*sign,239,12),(116*sign,373,13),(136*sign,499,-6)
    hip, knee, ankle = (52*sign,463),(64*sign,724,-6),(76*sign,931)
    bone('arm'+side,shoulder,elbow,'chest')
    bone('forearm'+side,elbow,wrist,'arm'+side)
    bone('hand'+side,wrist,(135*sign,585,-22),'forearm'+side)
    bone('thigh'+side,hip,knee,'root')
    bone('shin'+side,knee,ankle,'thigh'+side)
    bone('foot'+side,ankle,(78*sign,986,-72),'shin'+side)
    bone('coat'+side,(48*sign,390),(70*sign,710),'root')
import runpy
grip = runpy.run_path(str(Path(__file__).with_name('wolyoung_grip.py')))
grip['joints'](bone)
bpy.ops.object.mode_set(mode='OBJECT')
colors = {}
for label,hexcode in dict(ink='29273b',hair='2c213f',red='96233a',ivory='f6e7d7',
                          gold='dfac59',skin='ffceb1',leather='342f36').items():
    m = bpy.data.materials.new(label)
    m.diffuse_color = [pow(int(hexcode[k:k+2],16)/255,2.2) for k in (0,2,4)]+[1]
    colors[label] = m

def volume(name, joint, color, rings, sign=1):
    # Each ring describes height on sheet, lateral center, depth, half-width and half-depth.
    n = 16
    verts = []
    faces = [tuple(range(n))]
    for y,x,d,w,h in rings:
        first = len(verts)
        for i in range(n):
            theta = i*2*pi/n
            verts.append(point(x*sign+w*cos(theta),y,d+h*sin(theta)))
            if first:
                a,b = first+i,first+(i+1)%n
                faces.append((a-n,a,b,b-n))
    faces.append(tuple(reversed(range(first,first+n))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    parts.objects.link(obj)
    mesh.materials.append(colors[color])
    obj.parent = rig
    obj.parent_type = 'BONE'
    obj.parent_bone = joint
    obj.matrix_parent_inverse = (arm.bones[joint].matrix_local @
        Matrix.Translation((0,arm.bones[joint].length,0))).inverted()
    return obj

# Keep facial details attached to the existing head joint.
runpy.run_path(str(Path(__file__).with_name('wolyoung_face.py')))['build_face'](parts,rig,point,colors)
volume('Neck','chest','skin',[(146,0,3,22,23),(224,0,3,25,24)])
volume('Band','head','red',[(40,0,36,30,32),(49,0,36,32,33)])
volume('Hair fall','hair','hair',[(68,0,44,39,28),(150,0,53,56,39),(265,0,76,72,52),(321,0,72,51,35),(352,0,69,8,10)])
volume('Pin','head','gold',[(47,6,28,68,2),(52,6,28,68,2)])
volume('Blossom','head','gold',[(42,39,15,4,5),(53,39,15,12,13),(65,39,15,5,5)])
volume('Tie A','head','red',[(49,38,40,6,6),(98,78,78,8,7),(123,111,114,10,8),(136,122,126,2,3)])
volume('Tie B','head','red',[(49,35,40,5,5),(114,73,87,7,8),(155,98,111,10,8),(175,110,116,2,2)])
volume('Doublet','chest','ink',[(187,0,6,29,33),(226,0,5,106,51),(285,0,-8,83,70),(355,0,-9,56,52),(396,0,-10,58,55)])
volume('Inner collar','chest','ivory',[(182,0,2,27,26),(193,0,-2,32,36),(207,0,-19,28,36),(231,0,-43,15,17),(246,0,-55,3,6)])
volume('Sash','root','red',[(349,0,-9,60,59),(393,0,-10,61,59)])
volume('Knot','root','gold',[(365,33,-60,5,4),(374,33,-60,12,9),(383,33,-60,6,5)])
volume('Ribbon','root','red',[(380,33,-63,9,4),(505,36,-93,14,4),(621,39,-109,14,4)])
for sign,side in [(1,'.L'),(-1,'.R')]:
    def add(label,joint,color,rings):
        volume(label+side,joint+side,color,rings,sign)
    volume('Lapel'+side,'chest','red',[(182,27,-8,4,17),(202,28,-30,10,17),(224,26,-47,12,13),(290,16,-75,12,8),(348,1,-59,6,5)],sign)
    add('Sleeve','arm','ivory',[(236,82,9,16,24),(309,99,11,26,30),(374,109,14,36,39),(405,115,10,24,25),(420,117,9,18,22)])
    add('Cuff','forearm','leather',[(406,116,10,21,23),(430,120,9,20,21),(496,136,-6,13,16)])
    add('Trim','forearm','gold',[(416,118,10,22,24),(421,119,10,22,24)])
    add('Skirt','coat','ink',[(389,28,-8,30,51),(470,42,-6,43,76),(711,68,-10,66,102),(722,68,-10,65,102)])
    add('Thigh','thigh','ink',[(446,47,0,39,44),(583,60,0,37,43),(736,64,-6,28,37)])
    add('Leg','shin','ink',[(711,64,-5,31,37),(788,69,3,35,42),(837,71,2,24,27)])
    add('Boot','shin','leather',[(829,71,3,26,31),(920,76,1,17,21),(965,77,1,20,25)])
    add('Shoe','foot','leather',[(933,76,0,17,20),(977,81,-19,25,50),(992,84,-26,26,60),(1006,84,-26,26,60)])
grip['build'](parts, rig, point, colors, volume, scale)
bpy.context.view_layer.update()
assert all(abs(obj.matrix_world.translation.length)<1e-5 for obj in parts.objects)
preview = '--guard' in sys.argv
if preview:
    if '--portrait' in sys.argv:
        raise ValueError('Generate portrait and guard separately')
    grip['guard_pose'](rig)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'MATERIAL'
        view.region_3d.view_location = (0,0,.9)
        view.region_3d.view_distance = 3.6
        view.region_3d.view_rotation = (.70710678,.70710678,0,0)
        view.region_3d.view_perspective = 'ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out))

# Optional browser preview. Positions use sheet units centered on the portrait.
if preview or '--portrait' in sys.argv:
    import base64
    import gzip
    import struct
    stream = bytearray()
    deps = bpy.context.evaluated_depsgraph_get()
    for source in parts.objects:
        obj = source.evaluated_get(deps) if preview else source
        data = obj.data
        rgb = [v**(1/2.2) for v in data.materials[0].diffuse_color[:3]]
        data.calc_loop_triangles()
        for tri in data.loop_triangles:
            if not preview and all(data.vertices[j].co.z < point(0,255).z for j in tri.vertices):
                continue
            for j in tri.vertices:
                vertex = data.vertices[j]
                pos = (vertex.co-point(0,125))/scale
                normal = vertex.normal
                if preview:
                    pos = (obj.matrix_world @ vertex.co-point(0,125))/scale
                    normal = obj.matrix_world.to_3x3() @ normal
                stream.extend(struct.pack('<9f',*[round(v,3) for v in (*pos,*normal,*rgb)]))
    encoded = base64.b64encode(gzip.compress(stream,mtime=0)).decode()
    (sheet.parent/('guard-mesh.js' if preview else 'face-mesh.js')).write_text("window.faceMesh='"+encoded+"'\n",encoding='ascii')
