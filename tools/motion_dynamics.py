"""Fixed-foot shot. Screen-derived pelvis travel and optional artistic loading."""
import math
from statistics import median


def follow(clip, raw, report, load=.055):
    frames = clip['frames']
    ids = [f['sourceIndex'] for f in frames]
    if len(frames)<2 or not 0 <= load <= .1 or clip['source'] != raw['source']:
        raise ValueError('invalid stance sample')
    if (not set(report['manual']+report['review']).issubset(ids)
            or sorted(ids)!=ids or len(set(ids))!=len(ids)):
        raise ValueError('track and report mismatch')
    h,w = raw['height'],raw['width']
    samples = [raw['frames'][i]['screen'] for i in ids]
    scale = median(sum(p[j][1]-p[j-12][1] for j in (23,24))*h/2 for p in samples)
    if scale <= 0:
        raise ValueError('expected upright subject')
    # Use feet to cancel camera translation. Only valid on planted shots.
    def signal(i):
        p = samples[i]
        dx,dz = [sum(p[j][k]-p[j+8][k] for j in (23,24))*n*.431/(2*scale)
                 for k,n in enumerate((w,-h))]
        return dx,dz,-frames[i]['gripTorso'][0]
    motion = [signal(i) for i in range(len(samples))]
    def smooth(i):
        rows = [motion[min(len(samples)-1,max(0,i+j))] for j in range(-3,4)]
        return [sum(a*b for a,b in zip(col,(1,2,3,4,3,2,1)))/16 for col in zip(*rows)]
    x0,z0,_ = smooth(0)
    for i,f in enumerate(frames):
        x,z,reach = smooth(i)
        dx,dz = x-x0,z-z0
        # Left-facing demo. Preserve measurement separately from the pose bias.
        weight = min(1,max(0,(reach-.61)/.54))
        weight = weight*weight*(3-2*weight)
        f.update(manual=ids[i] in report['manual'],review=ids[i] in report['review'],
                 measuredShift=[dx,dz], shift=[dx-load*weight,dz-load*.63*weight],
                 lean=.11*weight if load else 0.)
    clip.update(stance='fixed feet, screen pelvis + leftward reach bias',loadMetres=load,
                secondary=True,stanceDrop=.12,tracking=report)
    return clip


def spring(state, target, dt, frequency, damping=.76):
    """Damped angular displacement. Integrate the offline clip in small steps."""
    if not all(math.isfinite(x) for x in (*state,target,dt,frequency,damping)) or not (
            0 < dt <= .25 and 0 < frequency <= 12 and 0 < damping <= 1):
        raise ValueError('invalid spring step')
    x,v = state
    steps = math.ceil(dt*240)
    h = dt/steps
    omega = math.tau*frequency
    for _ in range(steps):
        v += h*(omega**2*(target-x)-2*damping*omega*v)
        x += h*v
    return x,v
