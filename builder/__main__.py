import argparse
import json
from pathlib import Path
import tempfile
import operator
import math
from .vision import review
from .planner import plan, generate
from .critic import frames
from .runtime import execute


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n')


def inspect(out, states, spec):
    failures = []
    if len(states)!=len(spec['steps'])+1:
        raise ValueError('missing states')
    for i,step in enumerate(spec['steps'],1):
        for field,op,ref in step['checks']:
            a,b = states[i][field],states[ref][field]
            if not math.isfinite(a) or not {'>':operator.gt,'<':operator.lt,'=':operator.eq}[op](a,b):
                failures.append([i,field,op,ref])
    measurements = frames(out)
    width = measurements['start']['width']
    lo, hi = spec['subject']
    framed = all(lo <= measurements[k]['width'] <= hi
                 for k in measurements if k != 'move')
    return dict(failures=failures, width=width, framed=framed, measurements=measurements,
                review=spec['visual'], method='paired frame mask + state', states=states)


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
                config=dict(mode=p['mode'],title=spec['title'],scale=spec['scale'],seed=spec['seed'],paint=spec.get('paint','#ff3529'),sun=.36,relief=1)
                if 'animal' in spec:
                    config.update(animal=spec['animal'], paint=spec.get('paint','#273358'), sourceSpec=spec)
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
    parser.add_argument('action',choices=['run','plan'])
    source=parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--spec',type=Path)
    source.add_argument('--intent')
    parser.add_argument('--engine',choices=['node','browser'],default='browser')
    parser.add_argument('--limit',type=int,choices=range(1,11),default=3)
    parser.add_argument('--vision',action='store_true')
    parser.add_argument('--budget',type=int,default=0,help='maximum vision calls')
    args=parser.parse_args()
    Path('runs').mkdir(exist_ok=True)
    root=Path(tempfile.mkdtemp(prefix='game-',dir='runs'))
    try:
        spec=generate(args.intent) if args.intent is not None else json.loads(args.spec.read_text(encoding='utf-8'))
        proposal=plan(spec)
    except (OSError,ValueError,TypeError,AttributeError,KeyError,OverflowError) as exc:
        save(root/'state.json',dict(decision='review',reason=str(exc),selected=None))
        parser.error(f'{root}: {exc}')
    save(root/'spec.json',spec)
    if args.action=='plan':
        save(root/'plan.json',proposal)
        print(root/'spec.json')
        raise SystemExit(0)
    result=loop(spec,root,args.engine,args.limit,args.budget,vision=args.vision)
    print(root,result)
    raise SystemExit(result['decision']!='pass')
