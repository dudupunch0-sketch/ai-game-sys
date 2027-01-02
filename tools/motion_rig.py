"""Convert MediaPipe world landmarks to an in-place, swing-only motion clip."""

import math
from statistics import median


def _skeleton():
    # Child name identifies the incoming bone. Bind rotations are identities.
    yield 'neck', 'root', [0, 1, 0], 1
    yield 'head', 'neck', [0, 1, 0], 1
    for side, sign in [('l', 1), ('r', -1)]:
        outward = [sign, 0, 0]
        yield side+'Shoulder', 'neck', outward, 1
        yield side+'Elbow', side+'Shoulder', outward, 1.25
        yield side+'Wrist', side+'Elbow', outward, 1.25
        yield side+'Hip', 'root', outward, 1
        yield side+'Knee', side+'Hip', [0, -1, 0], .85
        yield side+'Ankle', side+'Knee', [0, -1, 0], .85
        yield side+'Toe', side+'Ankle', [0, 0, 1], 1


BONES = tuple(_skeleton())
IDENTITY = [1, 0, 0, 0]


def _dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def _cross(a, b):
    x, y, z = a
    i, j, k = b
    return [y*k-z*j, z*i-x*k, x*j-y*i]


def _multiply(q, r):
    a, u = q[0], q[1:]
    b, v = r[0], r[1:]
    return [a*b - _dot(u, v)] + [
        a*y + b*x + z for x, y, z in zip(u, v, _cross(u, v))
    ]


def _rotate(q, v):
    inverse = [q[0], -q[1], -q[2], -q[3]]
    return _multiply(_multiply(q, [0, *v]), inverse)[1:]


def _swing(axis, direction):
    # The shortest arc in parent space introduces no extra axial twist.
    q = [1 + _dot(axis, direction), *_cross(axis, direction)]
    norm = math.hypot(*q)
    if norm < 1e-10:
        # Antiparallel cardinal bind axis: choose a deterministic perpendicular.
        return [0, 0, 1, 0] if axis[0] else [0, 1, 0, 0]
    return [x / norm for x in q]


def _joints(frame):
    for field in ('world', 'screen'):
        points = frame.get(field)
        if not isinstance(points, (list, tuple)) or len(points) != 33:
            raise ValueError(f'expected 33 {field} landmarks')
        for i, point in enumerate(points):
            if (not isinstance(point, (list, tuple)) or len(point) != 4 or
                    not all(isinstance(x, (float, int)) and math.isfinite(x) for x in point)):
                raise ValueError(f'invalid {field} landmark {i}')
    world = [[x, -y, -z] for x, y, z, _ in frame['world']]

    def midpoint(i):
        return [(a+b)/2 for a, b in zip(world[i], world[i+1])]

    joints = {'root': midpoint(23), 'neck': midpoint(11), 'head': midpoint(7)}
    for side, offset in [('l', 0), ('r', 1)]:
        for joint, i in [('Shoulder', 11), ('Elbow', 13), ('Wrist', 15),
                         ('Hip', 23), ('Knee', 25), ('Ankle', 27), ('Toe', 31)]:
            joints[side+joint] = world[i+offset]
    return joints


def build(frames):
    """Reject gaps at this boundary. The caller handles tracking and repair."""
    samples = []
    lengths = {name: [] for name, *_ in BONES}
    for frame in frames:
        t = frame.get('t')
        if (not isinstance(t, (int, float)) or not math.isfinite(t) or
                (samples and t <= samples[-1]['t'])):
            raise ValueError('expected strictly increasing finite timestamps')
        joints = _joints(frame)
        world = {'root': IDENTITY}
        local = {}
        for name, parent, axis, _ in BONES:
            delta = [a-b for a, b in zip(joints[name], joints[parent])]
            length = math.hypot(*delta)
            if length < 1e-9:
                raise ValueError(f'collapsed bone {name} at {t}')
            lengths[name].append(length)
            w, x, y, z = world[parent]
            direction = _rotate([w, -x, -y, -z], [d/length for d in delta])
            q = _swing(axis, direction)
            if samples and _dot(samples[-1]['rotation'][name], q) < 0:
                q = [-c for c in q]
            local[name] = q
            world[name] = _multiply(world[parent], q)
        samples.append({'t': t, 'rotation': local})
    if not samples:
        raise ValueError('empty motion')
    bones = {}
    for name, parent, axis, scale in BONES:
        length = median(lengths[name])
        bones[name] = dict(parent=parent, axis=axis, length=length, heroLength=length*scale)
    return dict(version=1, axes='right/up/toward camera', units='estimated m, s',
                root='in-place, identity', rotation='parent-relative wxyz, identity bind',
                twist='unobserved, shortest swing', limits=None, bones=bones, frames=samples)


def pose(clip, index, hero=True):
    """Forward kinematics in hierarchy order, independent of JSON key order."""
    if clip['version'] != 1:
        raise ValueError('unsupported skeleton version')
    local = clip['frames'][index]['rotation']
    world = {'root': IDENTITY}
    joints = {'root': [0, 0, 0]}
    for name, *_ in BONES:
        bone = clip['bones'][name]
        parent = bone['parent']
        length = bone['heroLength' if hero else 'length']
        world[name] = _multiply(world[parent], local[name])
        direction = _rotate(world[name], bone['axis'])
        joints[name] = [p + length*d for p, d in zip(joints[parent], direction)]
    return joints
