"""Rebuild both self-contained combat pages with the same renderer."""
import json
from .runtime import ROOT, build


def lab():
    game = ROOT / 'game'
    code = '\n'.join((game / filename).read_text(encoding='utf8')
                     for filename in ['materials.js', 'feedback.js', 'arena.js'])
    return (game / 'impact.html').read_text(encoding='utf8').replace('/*ENGINE*/', code)


if __name__ == '__main__':
    (ROOT / 'examples/impact-lab.html').write_text(lab(), encoding='utf8')
    replay = json.loads((ROOT / 'docs/evidence/moonfall.json').read_text())['replays'][0]
    build(ROOT / 'examples/moonfall', replay['iterations'][-1]['config'])
