"""Compare paired combat workloads, independently of browser rendering."""
import json
import math
from pathlib import Path
from statistics import median
import subprocess
import tempfile

from builder.visual import git

OUT = Path('runs/combat')


def analyze(pairs):
    if len(pairs) != 6:
        raise ValueError('incomplete combat replay')
    result = {'rounds': len(pairs), 'peak': max(p['head']['peak'] for p in pairs),
              'seconds': sum(p['head']['end']['time'] for p in pairs), 'review': []}
    for side in ('base', 'head'):
        seen = {}
        for pair in pairs:
            sample = pair[side]
            signature = [sample[k] for k in ('end', 'peak', 'ticks')]
            if seen.setdefault(sample['build'], signature) != signature:
                raise ValueError(f'{side} replay diverged after restart')
    if any(p['base'][k] != p['head'][k] for p in pairs for k in ('build', 'end', 'peak', 'ticks')):
        result['review'].append('workload_changed')
        return result
    for metric in ('total_ms', 'p95_us'):
        values = [[p[side][metric] for p in pairs] for side in ('base', 'head')]
        if not all(math.isfinite(v) and v > 0 for series in values for v in series):
            raise ValueError('invalid timing')
        ratios = [b/a for a, b in zip(*values)]
        result[metric] = dict(base=round(median(values[0]), 2), head=round(median(values[1]), 2),
                              paired_pct=round(100*(median(ratios)-1), 1))
        if sum(r >= 1.25 for r in ratios) >= 4:
            result['review'].append(metric)
    return result


def main():
    visual = json.loads(Path('runs/visual/index.json').read_text())
    if visual['head'] != git('rev-parse', 'HEAD').decode().strip():
        raise ValueError('stale comparison base')
    OUT.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temp:
        base = visual['base']
        for name in git('ls-tree', '--name-only', base+':game').decode().splitlines():
            if name.endswith('.js') and Path(name).name == name:
                (Path(temp)/name).write_bytes(git('show', base+':game/'+name))
        raw = OUT/'samples.json'
        subprocess.run(['node', 'tools/combat_bench.cjs', temp, 'game', str(raw)],
                       check=True, timeout=130)
    result = analyze(json.loads(raw.read_text()))
    result.update(base=base, head=visual['head'])
    (OUT/'result.json').write_text(json.dumps(result, indent=2)+'\n')
    print('COMBAT_METRICS', json.dumps(result))


if __name__ == '__main__':
    main()
