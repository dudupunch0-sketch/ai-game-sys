"""Check the saved action, not the IK inputs. Run with Blender -b file.blend."""
import json
import sys
from pathlib import Path
import bpy
from mathutils import Vector

clip = json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text())
scene = bpy.context.scene
rig = bpy.data.objects['Wolyoung']
bones = rig.pose.bones
assert scene.frame_end == len(clip['frames'])
error = dict(grip=0, axis=0, sole=0, slide=0)
feet = {}
lag = dict(hair=0., **{"coat.L":0., "coat.R":0.})
for i, sample in enumerate(clip['frames'],1):
    scene.frame_set(i)
    if clip.get('secondary'):
        root = bones['root']
        delta = root.head-root.bone.head_local
        dx,dz = sample['shift']
        assert (delta-Vector((dx,0,dz-clip['stanceDrop']))).length < 1e-5
        for name in lag:
            joint = bones[name]
            q = joint.matrix.to_quaternion() @ joint.bone.matrix_local.to_quaternion().inverted()
            def rotation(key):
                b = bones[key]
                return b.matrix.to_quaternion() @ b.bone.matrix_local.to_quaternion().inverted()
            base = rotation('head') if name=='hair' else rotation('root').slerp(rotation('thigh'+name[-2:]),.55)
            lag[name] = max(lag[name],abs((q @ base.inverted()).to_euler().y))
    blade = bones['weapon.R']
    direction = (blade.tail-blade.head).normalized()
    x,y,z = sample['blade']
    error['axis'] = max(error['axis'], (direction-Vector((x,-z,y))).length)
    socket = rig.data.bones['weapon.R'].head_local.copy()
    socket.x *= -1
    hand = bones['hand.L']
    left = hand.matrix @ hand.bone.matrix_local.inverted() @ socket
    error['grip'] = max(error['grip'], (left-blade.head+direction*.086).length)
    for side in ('.R','.L'):
        shoe = bpy.data.objects['Shoe'+side]
        pts = [shoe.matrix_world @ v.co for v in shoe.data.vertices[-16:]]
        error['sole'] = max(error['sole'],max(abs(p.z) for p in pts))
        error['slide'] = max(error['slide'],(pts[0]-feet.setdefault(side,pts[0])).length)
if clip.get('secondary'):
    print('secondary max radians',lag)
    assert all(.0001 < v <= (.231 if k=='hair' else .101) for k,v in lag.items())
print('saved action',len(clip['frames']),error)
assert max(error.values()) < 1e-4
