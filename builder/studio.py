"""Bundle the camera and street demo for offline use."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
output = root / 'examples/crosswalk/index.html'


def build():
    html = (root / 'game/studio.html').read_text(encoding='utf8')
    for name in ('camera', 'street', 'studio'):
        source = (root / f'game/{name}.js').read_text(encoding='utf8')
        html = html.replace(f'/* {name.upper()} */', source)
    return html


if __name__ == '__main__':
    output.write_text(build(), encoding='utf8')
