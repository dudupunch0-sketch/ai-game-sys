"""Bake a motion_rig clip with optional blade and shift tracks onto Wolyoung.

blender -b Wolyoung-Guard.blend --python-exit-code 1 -P tools/wolyoung_motion.py -- motion.json action.blend
"""
import json
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.motion_rig import pose
from tools.motion_dynamics import spring


def xyz(point):
    right, up, near = point
    return Vector((right, -near, up))


def body_rotation(across, up):
    z = up.normalized()
    y = z.cross(across).normalized()
    return Matrix((y.cross(z), y, z)).transposed().to_quaternion()


def bridge(rig, parent, name, start, end, radius, material):
    """Overlap the separate rigid sleeve and cuff pieces through a bent joint."""
    axis = end - start
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12)
    part = bpy.context.object
    part.name = name
    part.data.materials.append(bpy.data.materials[material])
    for face in part.data.polygons:
        face.use_smooth = True
    part.parent = rig
    part.parent_type = 'BONE'
    part.parent_bone = parent
    bone = rig.data.bones[parent]
    rest = bone.matrix_local.copy()
    rest.translation = bone.tail_local
    part.matrix_parent_inverse = rest.inverted()
    part.location = (start + end) / 2
    part.rotation_mode = 'QUATERNION'
    part.rotation_quaternion = axis.to_track_quat('Z', 'Y')
    part.scale = (radius, radius, axis.length / 2 + radius)


def add_joints(rig):
    for side in ('.L', '.R'):
        for bone, label, length, radius, material in (
            ('arm', 'Shoulder', .024, .061, 'ivory'),
            ('forearm', 'Elbow', .081, .042, 'ivory'),
            ('hand', 'Wrist', .009, .023, 'skin'),
            ('shin', 'Knee', .012, .052, 'ink'),
        ):
            name = bone + side
            b = rig.data.bones[name]
            bridge(rig, name, label + side, b.head_local,
                   b.head_local + (b.tail_local - b.head_local).normalized() * length, radius, material)


def solve(rig, points, frame):
    """Return global bind-to-pose rotations. Keep the weapon rigid in the grip."""
    bones = rig.data.bones
    torso = points['neck'] - points['root']
    shoulders = points['lShoulder'] - points['rShoulder']
    hips = points['lHip'] - points['rHip']
    root = body_rotation(hips, Vector((0, 0, 1)))
    chest = body_rotation(shoulders, torso)
    head = body_rotation(shoulders, points['head'] - points['neck'])
    rotations = {'root': root, 'chest': chest, 'head': head}
    for side in ('l', 'r'):
        suffix = '.' + side.upper()
        for stem, start, end in (
            ('arm', 'Shoulder', 'Elbow'), ('forearm', 'Elbow', 'Wrist'),
            ('thigh', 'Hip', 'Knee'), ('shin', 'Knee', 'Ankle'),
            ('foot', 'Ankle', 'Toe'),
        ):
            name = stem + suffix
            b = bones[name]
            base = rotations[b.parent.name]
            target = points[side + end] - points[side + start]
            rotations[name] = (base @ (b.tail_local - b.head_local)).rotation_difference(target) @ base
        rotations['coat' + suffix] = root.slerp(rotations['thigh' + suffix], .56)

    if 'blade' in frame:
        blade = xyz(frame['blade'])
        if blade.length < 1e-6:
            raise ValueError('zero blade direction')
        forearm = rotations['forearm.R']
        axis = forearm @ (bones['weapon.R'].tail_local - bones['weapon.R'].head_local)
        rotations['hand.R'] = axis.rotation_difference(blade) @ forearm
    return rotations


def closed_left(rig):
    # Mirror the existing curled hand in bind space, including skinned digits.
    for name in ('Palm','Index','Middle','Ring','Little','Thumb'):
        src, dst = (bpy.data.objects[name+s] for s in ('.R','.L'))
        mesh = src.data.copy()
        mesh.transform(Matrix.Diagonal((-1,1,1,1)))
        mesh.flip_normals()
        dst.data = mesh
        # Fix the mirrored fingers in the grip while the hand bone moves.
        if name != 'Palm':
            dst.modifiers.clear()
            dst.parent = rig
            dst.parent_type = 'BONE'
            dst.parent_bone = 'hand.L'
            b = rig.data.bones['hand.L']
            inv = b.matrix_local.copy()
            inv.translation = b.tail_local
            dst.matrix_parent_inverse = inv.inverted()
    # Make room for a second fist behind the guard.
    for obj in bpy.data.objects:
        if obj.parent_bone == 'weapon.R':
            for v in obj.data.vertices:
                dy = v.co.y - rig.data.bones['weapon.R'].head_local.y
                if dy>0:
                    v.co.y += min(dy/.055,1)*.064


def two_hand(rig, rot, frame, points):
    bones = rig.data.bones
    root = bones['root'].head_local
    chest = bones['chest'].head_local
    base = root + rot['root'] @ (chest-root)
    blade = xyz(frame['blade']).normalized()
    if abs(blade.y) > .001:
        raise ValueError('screen-plane direction expected')
    dx,dz = frame['gripTorso']
    # Fit the two wrist targets jointly to the target character's reach.
    center = root + Vector((dx*.437-.046, -.145, dz*.431))
    wrists = []
    for s,sign in [('.R',-1),('.L',1)]:
        upper, lower = bones['arm'+s], bones['forearm'+s]
        shoulder = base + rot['chest'] @ (upper.head_local-chest)
        # -Y is the blade axis. Keep the knuckles facing outwards.
        down = Vector((-blade.z,0,blade.x))
        hand = Matrix((blade.cross(down),-blade,-down)).transposed().to_quaternion()
        rot['hand'+s] = hand
        offset = bones['weapon.R'].head_local-bones['hand.R'].head_local
        if s=='.L':
            offset.x *= -1
        delta = -(hand @ offset)
        if s=='.L':
            delta -= blade*.086
        wrists.append((s,sign,upper,lower,shoulder,delta))
    for _ in range(8):
        for s,sign,upper,lower,shoulder,delta in wrists:
            v = center+delta-shoulder
            reach = upper.length+lower.length-.002
            if v.length>reach:
                center += v.normalized()*(reach-v.length)
    for s,sign,upper,lower,shoulder,delta in wrists:
        side = s[1].lower()
        wrist = center+delta
        v = wrist-shoulder
        d = v.length
        n = v.normalized()
        a = (upper.length**2-lower.length**2+d*d)/(2*d)
        pole = points[side+'Elbow']-points[side+'Shoulder'] + Vector((.06,-.19*sign,-.23))
        pole -= n*pole.dot(n)
        elbow = shoulder+n*a+pole.normalized()*max(0,upper.length**2-a*a)**.5
        parent = rot['chest']
        for b,direction in [(upper,elbow-shoulder),(lower,wrist-elbow)]:
            parent = (parent @ (b.tail_local-b.head_local)).rotation_difference(direction) @ parent
            rot[b.name] = parent


def plant(rig, rot, anchors, shift, drop):
    """Solve a stationary stance, keeping the boot soles horizontal."""
    bones = rig.data.bones
    root = bones['root'].head_local
    for suffix in ('.L','.R'):
        thigh, shin = bones['thigh'+suffix], bones['shin'+suffix]
        hip = root + rot['root'] @ (thigh.head_local-root)
        ankle = hip + rot[thigh.name] @ (thigh.tail_local-thigh.head_local)
        ankle += rot[shin.name] @ (shin.tail_local-shin.head_local)
        ankle.z = shin.tail_local.z + drop
        ankle = anchors.setdefault(suffix,ankle) - Vector((shift[0],0,shift[1]))
        v = ankle-hip
        n = v.normalized()
        ray = Vector((-1,.22,0))
        pole = (ray-n*ray.dot(n)).normalized()
        d = v.length
        if d >= thigh.length+shin.length:
            raise ValueError('unreachable stance')
        a = (thigh.length**2-shin.length**2+d*d)/(2*d)
        knee = hip+n*a+pole*(thigh.length**2-a*a)**.5
        q = rot['root']
        for b,target in [(thigh,knee-hip),(shin,ankle-knee)]:
            q = (q @ (b.tail_local-b.head_local)).rotation_difference(target) @ q
            rot[b.name] = q
        rot['coat'+suffix] = rot['root'].slerp(rot[thigh.name],.55)
        rot['foot'+suffix] = Quaternion((0,0,1),-1.5 if suffix=='.L' else -2.1)


def bake(clip, destination):
    scene = bpy.context.scene
    rig = bpy.data.objects['Wolyoung']
    add_joints(rig)
    paired = 'gripTorso' in clip['frames'][0]
    if paired:
        closed_left(rig)
    rig.show_in_front = False
    bpy.data.collections['01 | Orthographic guides'].hide_viewport = True
    scene.frame_start = 1
    scene.frame_end = len(clip['frames'])
    if scene.frame_end > 1:
        duration = clip['frames'][-1]['t'] - clip['frames'][0]['t']
        rate = (scene.frame_end - 1) / duration
        scene.render.fps = round(rate)
        scene.render.fps_base = round(rate) / rate
    for bone in rig.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
        bone.rotation_mode = 'QUATERNION'
    drop = clip.get('stanceDrop',.087)
    previous, anchors, springs = {}, {}, {}
    for i, frame in enumerate(clip['frames']):
        points = {k: xyz(v) for k, v in pose(clip, i, False).items()}
        rotations = solve(rig, points, frame)
        if paired:
            if not i:
                pelvis = rotations['root']
            rotations['root'] = pelvis
            plant(rig,rotations,anchors,frame.get('shift',(0,0)),drop)
            rotations['chest'] = Quaternion((0,1,0),-frame.get('lean',0)) @ rotations['chest']
            rotations['head'] = rotations['head'].slerp(Quaternion((0,0,1),-1.61),.78)
            two_hand(rig, rotations, frame, points)
            if clip.get('secondary'):
                # Small inertial lag around the lateral camera axis. The hand
                # and weapon are upstream and never read these rotations.
                dt = frame['t']-clip['frames'][i-1]['t'] if i else 1/60
                x = frame['shift'][0]
                for name, hz, limit in [('hair',2.25,.23),('coat.L',3.2,.1),('coat.R',2.85,.1)]:
                    parent = rotations['head'] if name=='hair' else rotations[name]
                    tip = parent @ Vector((0,0,-1))
                    current = tip.x + x/rig.data.bones[name].length
                    state = springs.get(name,(current,0))
                    springs[name] = spring(state,current,dt,hz)
                    lag = max(-limit,min(limit,current-springs[name][0]))
                    rotations[name] = Quaternion((0,1,0),lag) @ parent
        for name, global_q in rotations.items():
            pb = rig.pose.bones[name]
            rest = pb.bone.matrix_local.to_quaternion()
            parent_q = rotations[pb.parent.name] if pb.parent else Quaternion()
            local = rest.inverted() @ parent_q.inverted() @ global_q @ rest
            if name in previous and local.dot(previous[name]) < 0:
                local.negate()
            previous[name] = local
            pb.rotation_quaternion = local
            pb.keyframe_insert('rotation_quaternion', frame=i + 1, group=name)
            if name == 'root':
                dx, dz = frame.get('shift', (0, 0))
                if paired:
                    dz -= drop
                pb.location = rest.inverted() @ Vector((dx, 0, dz))
                pb.keyframe_insert('location', frame=i + 1, group=name)

    action = rig.animation_data.action
    action.name = 'Wolyoung Motion'
    for curve in action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = 'LINEAR'
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    scene['source_credit'] = clip.get('credit','')
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(destination).resolve()))


if __name__ == '__main__':
    source, output = sys.argv[sys.argv.index('--') + 1:]
    bake(json.loads(Path(source).read_text(encoding='utf-8')), output)
