"""Sheet-space hand landmarks and a removable sword socket."""
from math import pi, sin, cos
from pathlib import Path
import runpy
import bpy
from mathutils import Vector, Matrix

CENTER = (-133, 541, -17)


def digits():
    x, y, d = CENTER
    for i, label in enumerate(('Index', 'Middle', 'Ring', 'Little')):
        offset = (16, 5, -6, -16)[i]
        radius = (5.6, 5.8, 5.3, 4.7)[i]
        for side in ('.R', '.L'):
            if side == '.R':
                path = [(x+a, y+b, d-offset) for a,b in
                        [(-14,-6),(-11,11-.25*i),(7,14-.32*i),(14,-1+i*1.6)]]
            else:
                path = [(x1, y1, d-offset-i*.3) for x1,y1 in
                        [(139,535),(138,555-i*2),(134,571-i*3),(128,582-i*4)]]
            yield label, side, radius, path
    yield 'Thumb', '.R', 6.4, [(-135,512,-22),(-121,523,-37),(-114,539,-34),(-115,550,-23)]
    yield 'Thumb', '.L', 6.4, [(135,510,-16),(126,525,-29),(120,540,-33),(121,550,-32)]


def joints(bone):
    for label,side,_,path in digits():
        parent = 'hand'+side
        for i,(a,b) in enumerate(zip(path,path[1:])):
            name = f'{label}{i}{side}'
            bone(name,a,b,parent)
            parent = name
    x,y,d = CENTER
    bone('weapon.R', CENTER, (x,y,d-45), 'hand.R')


def build(parts, rig, point, colors, volume, scale):
    volume('Palm.R','hand.R','skin',[(488,-136,-6,11,13),(506,-137,-10,14,18),
        (521,-140,-16,15,23),(531,-145,-17,9,22),(540,-147,-17,6,20)])
    volume('Palm.L','hand.L','skin',[(488,136,-6,11,13),(512,139,-12,13,20),
        (532,139,-17,11,23),(542,139,-17,7,19)])
    for label,side,radius,path in digits():
        # One closed tube per digit. Blend adjacent bones at each knuckle.
        pts = [point(*v) for v in path]
        axis = (pts[1]-pts[0]).normalized()
        across = axis.cross(Vector((0,1,0))).normalized()
        rings = [(pts[0]-axis*radius*scale*.65, axis, .65, {0:1})]
        for i,(a,b) in enumerate(zip(pts,pts[1:])):
            axis = (b-a).normalized()
            rings.append((a.lerp(b,.24),axis,1.04-.055*i,{i:1}))
            rings.append((a.lerp(b,.76),axis,.97-.06*i,{i:1}))
            if i<2:
                tangent = (axis+(pts[i+2]-b).normalized()).normalized()
                rings.append((b,tangent,1.04-.06*i,{i:.5,i+1:.5}))
        rings.extend([(pts[-1],axis,.68,{2:1}),(pts[-1]+axis*radius*scale*.32,axis,.31,{2:1})])
        verts,faces = [],[]
        n = 12
        for k,(center,tangent,r,weights) in enumerate(rings):
            up = tangent.cross(across).normalized()
            across = up.cross(tangent).normalized()
            for j in range(n):
                angle = j*2*pi/n
                verts.append(center+radius*scale*r*(cos(angle)*across+sin(angle)*up))
                if k:
                    a,b = k*n+j,k*n+(j+1)%n
                    faces.append((a-n,b-n,b,a))
        faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
        mesh = bpy.data.meshes.new(label+side)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        obj = bpy.data.objects.new(label+side,mesh)
        parts.objects.link(obj)
        mesh.materials.append(colors['skin'])
        groups = [obj.vertex_groups.new(name=f'{label}{i}{side}') for i in range(3)]
        for k,(_,_,_,weights) in enumerate(rings):
            for i,w in weights.items():
                groups[i].add(list(range(k*n,k*n+n)),w,'REPLACE')
        obj.modifiers.new('Finger joints','ARMATURE').object = rig

    def mounted(name, joint, color, rings):
        obj = volume(name,joint,color,rings)
        # Blade points forward (-Y) in bind pose. Bake only the mesh transform.
        obj.data.transform(Matrix.Translation(point(*CENTER)) @ Matrix.Rotation(pi/2,4,'X')
                           @ Matrix.Translation(-point(0,0)))
        return obj

    runpy.run_path(str(Path(__file__).with_name('wolyoung_sword.py')))['build_sword'](mounted,colors)


def guard_pose(rig):
    for name,axis,degrees in [('forearm.R','X',-100),('hand.R','Y',49)]:
        joint = rig.pose.bones[name]
        pivot = joint.head.copy()
        joint.matrix = (Matrix.Translation(pivot) @ Matrix.Rotation(degrees*pi/180,4,axis)
                        @ Matrix.Translation(-pivot) @ joint.matrix)
        bpy.context.view_layer.update()
