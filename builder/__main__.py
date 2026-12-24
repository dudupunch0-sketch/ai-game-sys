import argparse
import json
from pathlib import Path
import tempfile
import operator
import math
from .vision import review
from PIL import Image, ImageStat, ImageChops
from .runtime import execute


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n')


def plan(spec):
    intent = spec['intent']
    modes = [mode for mode, terms in [('flight',['비행','날며','flight']),
             ('drive',['드라이빙','도로','drive'])] if any(t in intent.lower() for t in terms)]
    if len(modes)!=1:
        raise ValueError('unsupported or ambiguous intent')
    steps = spec['steps']
    if not 2 <= len(steps) <= 20 or not any(s['checks'] for s in steps):
        raise ValueError('missing test steps')
    for i,s in enumerate(steps,1):
        if not 0<=s['frames']<=3600 or any(not 0<=r<i for _,_,r in s['checks']):
            raise ValueError('invalid replay')
    lo, hi = spec['subject']
    if not .05<=lo<hi<=.55:
        raise ValueError('invalid framing')
    return dict(goal=intent,mode=modes[0],tasks=['assemble','replay','inspect','revise'],
                criteria=spec)


def inspect(out, states, spec):
    failures = []
    if len(states)!=len(spec['steps'])+1:
        raise ValueError('missing states')
    for i,step in enumerate(spec['steps'],1):
        for field,op,ref in step['checks']:
            a,b = states[i][field],states[ref][field]
            if not math.isfinite(a) or not {'>':operator.gt,'<':operator.lt,'=':operator.eq}[op](a,b):
                failures.append([i,field,op,ref])
    frames = []
    for name in ('start','move'):
        im = Image.open(out/(name+'.png')).convert('RGB')
        if ImageStat.Stat(im.convert('L')).stddev[0]<8:
            raise ValueError('blank frame')
        im.save(out/(name+'.jpg'),quality=91)
        frames.append(im)
    if ImageChops.difference(*frames).getbbox() is None:
        failures.append('frozen')
    # Detect vermilion paint in the central lower part of the actual frame.
    im=frames[0]
    band=im.crop((im.width//4,int(im.height*.65),im.width*3//4,int(im.height*.83)))
    xs=[i%band.width for i,(r,g,b) in enumerate(band.get_flattened_data() if hasattr(band,"get_flattened_data") else band.getdata()) if r>245 and g<65 and b<55]
    if not xs:
        raise ValueError('subject absent')
    width=(max(xs)-min(xs)+1)/min(im.width,im.height*1.65)
    lo,hi=spec['subject']
    return dict(failures=failures,width=width,framed=lo<=width<=hi,
                review=spec['visual'],method='pixel + state',states=states)


class Rules:
    def revise(self, current, evidence, spec):
        target=sum(spec['subject'])/2
        return {'scale':min(.55,max(.05,current['scale']*target/evidence['width']))}


def loop(spec, root, engine, limit=3, budget=0, provider=None, runner=execute, vision=False):
    provider=provider or Rules()
    spent=0
    config=None
    last_good=None
    for i in range(1,limit+1):
        out=root/str(i)
        out.mkdir(parents=True,exist_ok=False)
        decision='fail'
        try:
            p=plan(spec)
            save(out/'plan.json',p)
            if config is None:
                config=dict(mode=p['mode'],title=spec['title'],scale=spec['scale'],seed=spec['seed'],sun=.36,relief=1)
                config.update({k:v for k,v in spec.get('composition',{}).items()
                               if k in ('sun','relief')})
            save(out/'config.json',config)
            states=runner(out,config,spec['steps'],engine)
            ev=inspect(out,states,spec)
            save(out/'evaluation.json',ev)
            if ev['failures']:
                reason='functional regression'
            elif vision and spent>=budget:
                decision,reason='review','vision call budget exhausted'
            elif vision:
                spent+=1
                report=review(out)
                ev['vision']=report
                save(out/'evaluation.json',ev)
                decision,reason=report['action'],report['reason']
                if decision in ('retry','pass') and not ev['framed']:
                    decision='retry'
                    reason+=' / subject width outside target'
                if decision=='retry':
                    if i==limit:
                        decision,reason='fail','iteration limit'
                    else:
                        patch=report.get('patch',{}).copy()
                        if not ev['framed']:
                            patch.update(provider.revise(config,ev,spec))
                        save(out/'patch.json',patch)
                        config={**config,**patch}
                        last_good=i
            elif ev['framed']:
                decision,reason='pass','automated checks passed'
            elif i==limit:
                reason='iteration limit'
            else:
                last_good=i
                cost=getattr(provider,'cost',0)
                if spent+cost>budget:
                    decision,reason='review','budget exhausted'
                else:
                    spent+=cost
                    patch=provider.revise(config,ev,spec)
                    if set(patch)!={'scale'} or not .05<=patch['scale']<=.55:
                        raise ValueError('invalid patch')
                    save(out/'patch.json',patch)
                    config={**config,**patch}
                    decision,reason='retry','subject width outside target'
        except Exception as e:
            decision='fail'
            reason=f'{type(e).__name__}: {e}'
            if not (out/'evaluation.json').exists():
                save(out/'evaluation.json',{'error':reason})
        result=dict(decision=decision,reason=reason,iteration=i,engine=engine,spent=spent,
                    selected=i if decision=='pass' else last_good)
        save(out/'decision.json',result)
        save(root/'state.json',result)
        if decision!='retry':
            return result


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['run'])
    parser.add_argument('--spec',type=Path,required=True)
    parser.add_argument('--engine',choices=['node','browser'],default='browser')
    parser.add_argument('--limit',type=int,choices=range(1,11),default=3)
    parser.add_argument('--vision',action='store_true')
    parser.add_argument('--budget',type=int,default=0,help='maximum vision calls')
    args=parser.parse_args()
    Path('runs').mkdir(exist_ok=True)
    root=Path(tempfile.mkdtemp(prefix=args.spec.parent.name+'-',dir='runs'))
    result=loop(json.loads(args.spec.read_text()),root,args.engine,args.limit,args.budget,vision=args.vision)
    print(root,result)
    raise SystemExit(result['decision']!='pass')
