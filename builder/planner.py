"""Resolve supported intents using data next to each example, then validate."""
import json
import math
import re
from pathlib import Path

EXAMPLES = Path(__file__).resolve().parents[1] / 'examples'
COLORS = {
    '#16bde5': ('파란', '파랑', '파란색', '하늘색', 'blue'),
    '#f7f4e6': ('흰색', '하얀', '흰 차', 'white'),
    '#ff3529': ('빨간', '빨강', '붉은', 'red'),
    '#28d59d': ('초록', '녹색', '민트', 'green'),
}
KEYS = {'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'w', 's', 'r', 'f'}
FIELDS = {'x', 'y', 'z', 'v', 'bank', 'hits', 'beats', 'score'}


def select(intent, catalog=EXAMPLES):
    if not isinstance(intent, str) or not 1 <= len(intent.strip()) <= 500:
        raise ValueError('invalid intent')
    matches = []
    for path in sorted(catalog.glob('*/adapter.json')):
        adapter = json.loads(path.read_text(encoding='utf-8'))
        if any(term in intent.casefold() for term in adapter['terms']):
            matches.append((path.parent, adapter['mode']))
    if {m[1] for m in matches} == {'flight','crow'} and not any(
            term in intent.casefold() for term in ('비행기','airplane','조종사')):
        matches = [m for m in matches if m[1] == 'crow']
    if len(matches) != 1:
        raise ValueError('unsupported or ambiguous intent')
    return matches[0]


def generate(intent):
    folder, _ = select(intent)
    spec = json.loads((folder/'spec.json').read_text(encoding='utf-8'))
    spec['intent'] = intent
    colors = [hexcode for hexcode, terms in COLORS.items()
              if any(word in intent.casefold() for word in terms)]
    if len(colors) > 1:
        raise ValueError('ambiguous paint color')
    if colors:
        spec['paint'] = colors[0]
    for side, position in [('왼쪽', .22), ('오른쪽', .72)]:
        if re.search(side + r'.{0,5}(태양|노을|해가|해를)', intent):
            spec.setdefault('composition', {})['sun'] = position
    if 'animal' in spec:
        options = spec['animal']
        if '1인칭' in intent or '눈높이' in intent:
            options['view'] = 'eyes'
        if '빠르게' in intent:
            options['cruise'] = 23
        if '천천히' in intent:
            options['cruise'] = 11
        if '울창' in intent:
            options['trees'] = 2
    validate(spec)
    return spec


def bounded(value, low, high):
    return type(value) in (float, int) and math.isfinite(value) and low <= value <= high


def validate(spec):
    if not isinstance(spec, dict):
        raise ValueError('expected a JSON object')
    required = {'intent','title','visual','steps','subject','seed','scale'}
    if required-set(spec) or set(spec)-required-{'composition','paint','animal'}:
        raise ValueError('missing or unknown spec field')
    for key in ('title','visual'):
        if not isinstance(spec[key], str) or not spec[key].strip():
            raise ValueError('invalid '+key)
    if type(spec['seed']) is not int or abs(spec['seed']) > 2**31-1:
        raise ValueError('invalid seed')
    if not bounded(spec['scale'], .05, .55):
        raise ValueError('invalid scale')
    if not re.fullmatch(r'#[a-fA-F0-9]{6}', spec.get('paint','#ff3529')):
        raise ValueError('invalid paint')
    ranges = {'sun':(.18,.78), 'relief':(.4,1.4)}
    for key, value in spec.get('composition', {}).items():
        if key not in ranges or not bounded(value, *ranges[key]):
            raise ValueError('invalid composition')
    _, mode = select(spec['intent'])
    if mode == 'crow':
        options = spec.get('animal', {})
        limits = {'cruise':(10,26),'wingHz':(1,4),'lift':(3,10),
                  'roll':(.15,.85),'trees':(0,2)}
        if not isinstance(options,dict) or set(options) != set(limits)|{'view'}:
            raise ValueError('invalid animal configuration')
        if options['view'] not in ('eyes','chase') or type(options['trees']) is not int:
            raise ValueError('invalid animal view or trees')
        if any(not bounded(options[k],*r) for k,r in limits.items()):
            raise ValueError('animal parameter out of range')
    elif 'animal' in spec:
        raise ValueError('animal configuration requires an animal')
    steps = spec['steps']
    if not isinstance(steps, list) or not 2 <= len(steps) <= 20:
        raise ValueError('missing test steps')
    for i, step in enumerate(steps, 1):
        if set(step) != {'keys','frames','checks'}:
            raise ValueError('invalid replay fields')
        if type(step['frames']) is not int or not 0 <= step['frames'] <= 3600:
            raise ValueError('invalid frame count')
        if not isinstance(step['keys'],list) or set(step['keys'])-(KEYS|({'j'} if mode=='arena' else set())):
            raise ValueError('invalid key')
        if not isinstance(step['checks'],list):
            raise ValueError('invalid checks')
        for field, op, ref in step['checks']:
            allowed = FIELDS | ({'manual','auto','blade','swings','allies','hp','slashes','level','enemies'} if mode == 'arena' else set())
            if field not in allowed or op not in ('<','>','=') or type(ref) is not int or not 0 <= ref < i:
                raise ValueError('invalid replay assertion')
    if not any(s['checks'] for s in steps):
        raise ValueError('missing checks')
    lo, hi = spec['subject']
    if not bounded(lo,.05,.55) or not bounded(hi,.05,.55) or lo >= hi:
        raise ValueError('invalid framing')


def plan(spec):
    validate(spec)
    folder, mode = select(spec['intent'])
    return dict(goal=spec['intent'], mode=mode, adapter=folder.name,
                tasks=['assemble','replay','inspect','revise'], criteria=spec)
