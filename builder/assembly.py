"""Assemble standalone pages from repository-owned adapters."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def bundle(mode, catalog):
    matches = []
    for path in sorted(catalog.glob('*/adapter.json')):
        adapter = json.loads(path.read_text(encoding='utf8'))
        if adapter.get('mode') == mode:
            matches.append(adapter)
    if len(matches) != 1:
        raise ValueError(f'expected one adapter for {mode!r}')
    scripts = matches[0].get('scripts')
    controls = matches[0].get('controls')
    if not isinstance(scripts, list) or not scripts:
        raise ValueError('missing scripts')
    names = scripts + [controls]
    if not all(isinstance(n, str) and re.fullmatch(r'[a-zA-Z0-9_-]+\.js', n) for n in names):
        raise ValueError('invalid game script name')
    if len(set(names)) != len(names):
        raise ValueError('duplicate game script')
    return scripts, controls


def build(out, config, catalog=ROOT/'examples'):
    names, controls = bundle(config['mode'], catalog)
    scene = '\n'.join((ROOT/'game'/name).read_text(encoding='utf-8') for name in names)
    template = (ROOT/'game/player.html').read_text(encoding='utf-8')
    template = template.replace('/*CONTROLS*/', (ROOT/'game'/controls).read_text(encoding='utf-8'))
    html = template.replace('/*SCENE*/', scene).replace(
        '/*CONFIG*/', json.dumps(config).replace('<', r'\u003c'))
    (out/'index.html').write_text(html,encoding='utf-8',newline='\n')
    return html.split('<script>')[1].split('</script>')[0]
