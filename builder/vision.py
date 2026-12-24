"""File exchange with a supervising vision agent. Responses are data only."""
import json
import time


def review(out, timeout=120):
    response=out/'review.json'
    print('Review', out, flush=True)
    deadline=time.monotonic()+timeout
    while not response.exists():
        if time.monotonic()>=deadline:
            raise TimeoutError('vision agent timeout')
        time.sleep(.25)
    if response.stat().st_size>8192:
        raise ValueError('review too large')
    data=json.loads(response.read_text())
    if not isinstance(data['reason'],str) or not data['reason'].strip():
        raise ValueError('missing review reason')
    if data['action'] not in ('pass','retry','review','fail'):
        raise ValueError('unknown action')
    patch=data.get('patch',{})
    if not isinstance(patch,dict) or set(patch)-{'sun','relief'}:
        raise ValueError('invalid review patch')
    for k,v in patch.items():
        lo,hi={'sun':(.18,.78),'relief':(.4,1.4)}[k]
        if not lo<=v<=hi:
            raise ValueError('invalid visual parameter')
    if bool(patch)!=(data['action']=='retry'):
        raise ValueError('retry requires a patch')
    return data
