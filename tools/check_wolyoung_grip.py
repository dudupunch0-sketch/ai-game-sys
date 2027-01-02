"""blender -b Wolyoung-Guard.blend --python-exit-code 1 -P tools/check_wolyoung_grip.py"""
import bpy
from mathutils import Matrix

rig = bpy.data.objects['Wolyoung']
deps = bpy.context.evaluated_depsgraph_get()
joints = rig.pose.bones
sword = [o for o in bpy.data.objects if o.parent_bone == 'weapon.R']
assert len(sword) >= 3 and joints['weapon.R'].parent == joints['hand.R']


def vertices(name):
    obj = bpy.data.objects[name].evaluated_get(deps)
    return [obj.matrix_world @ v.co for v in obj.data.vertices]


def move(name, angle, check):
    joint = joints[name]
    base = joint.matrix_basis.copy()
    for delta in (angle, -angle, 0):
        joint.matrix_basis = base @ Matrix.Rotation(delta,4,'X')
        bpy.context.view_layer.update()
        check(delta)


def relative():
    inverse = joints['hand.R'].matrix.inverted()
    return [inverse @ v for obj in sword for v in vertices(obj.name)]


def difference(a,b):
    return max((v-w).length for v,w in zip(a,b,strict=True))


reference = relative()
blade = vertices('Sword blade')


def attached(delta):
    assert difference(reference,relative()) < 1e-5
    assert (difference(blade,vertices('Sword blade')) > 1e-5) == bool(delta)


for name in ('forearm.R','hand.R'):
    move(name,.27,attached)

for side in ('.R','.L'):
    for label in ('Thumb','Index','Middle','Ring','Little'):
        original = vertices(label+side)

        def flex(delta):
            now = vertices(label+side)
            assert (difference(original,now) > 1e-5) == bool(delta)
            assert difference(blade,vertices('Sword blade')) < 1e-5

        for i in range(3):
            move(f'{label}{i}{side}',.22,flex)
print('PASS: wrist, forearm, weapon, finger motion and restoration')
