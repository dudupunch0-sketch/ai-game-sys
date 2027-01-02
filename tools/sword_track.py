"""Add a measured screen-plane blade and grip track to a motion clip."""
import bisect
import json
import math
import sys
from pathlib import Path
from statistics import median


def annotate(clip, raw, keys):
    frames = clip['frames']
    if clip['source'] != raw['source'] or len(frames) != len(raw['frames']):
        raise ValueError('source mismatch')
    times = [f['t'] for f in frames]
    if any(not math.isfinite(t) for t in times) or any(a>=b for a,b in zip(times,times[1:])):
        raise ValueError('non-monotonic time')
    if any(len(k)!=4 or type(k[0]) is not int or not all(map(math.isfinite,k)) for k in keys):
        raise ValueError('expected finite [index, x, y, angle]')
    ids = [k[0] for k in keys]
    if len(ids)<2 or ids!=sorted(set(ids)) or ids[0]<0 or ids[-1]>=len(frames):
        raise ValueError('invalid key range')
    if any(abs(b[3]-a[3])>=180 for a,b in zip(keys,keys[1:])):
        raise ValueError('unwrap blade angles before interpolating')
    w,h = raw['width'],raw['height']
    start,end = ids[0],ids[-1]
    screens = [f['screen'] for f in raw['frames'][start:end+1]]
    # Estimate a constant scale over a fixed-camera shot.
    scale = median(sum(p[j][1]-p[j-12][1] for j in (23,24))*h/2 for p in screens)
    if scale<=0:
        raise ValueError('expected upright subject')
    output = []
    for i in range(start,end+1):
        j = min(len(ids)-1,bisect.bisect_right(ids,i))
        a,b = keys[j-1],keys[j]
        t = frames[i]['t']
        u = (t-frames[a[0]]['t'])/(frames[b[0]]['t']-frames[a[0]]['t'])
        x,y,deg = [v+(q-v)*u for v,q in zip(a[1:],b[1:])]
        angle = math.radians(deg)
        p = raw['frames'][i]['screen']
        hx,hy = [(p[23][k]+p[24][k])*n/2 for k,n in enumerate((w,h))]
        output.append(dict(frames[i], blade=[math.cos(angle),math.sin(angle),0],
                           gripTorso=[(x-hx)/scale,(hy-y)/scale], gripPixel=[x,y],
                           manual=i in ids, sourceIndex=i, shift=[0,0]))
    return dict(clip,frames=output, weapon='two-hand, screen plane, degrees CCW from right',
                stance='fixed lower body from first frame', keys=keys)


if __name__=='__main__':
    directory, labels, output = map(Path,sys.argv[1:4])
    def read(p):
        return json.loads(p.read_text())
    result = annotate(read(directory/'motion.json'),read(directory/'raw.json'),read(labels))
    if len(sys.argv)>4:
        if __package__:
            from .motion_dynamics import follow
        else:
            from motion_dynamics import follow
        follow(result,read(directory/'raw.json'),read(Path(sys.argv[4])))
    output.write_text(json.dumps(result,allow_nan=False,separators=(',',':')))
