"""Reassemble offline examples with the last accepted camera and scale."""
import json
from .runtime import ROOT, build


def accepted_configs():
    evidence = ROOT / 'docs/evidence'
    records = []
    for name in ('webgl.json', 'crowflight.json', 'moonfall.json'):
        records.extend(json.loads((evidence / name).read_text(encoding='utf8'))['replays'])
    for path in sorted((ROOT / 'examples').glob('*/spec.json')):
        spec = json.loads(path.read_text(encoding='utf8'))
        matches = [item for item in records if item['spec'] == spec]
        if len(matches) != 1:
            raise ValueError(f'Need one matching browser replay for {path}')
        last = matches[0]['iterations'][-1]
        if last['decision']['decision'] != 'pass' or last['renderer']['vehicle'] != 'webgl2':
            raise ValueError(f'No passing WebGL replay for {path}')
        yield path.parent, last['config']


if __name__ == '__main__':
    for folder, config in list(accepted_configs()):
        build(folder, config)
        print(folder / 'index.html')
