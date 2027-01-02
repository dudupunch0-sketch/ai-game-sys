"""Compare affected, self-contained pages against the pre-push commit."""
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess

from PIL import Image, ImageChops

from .assembly import ROOT

OUT = ROOT/'runs/visual'
SIZES = {'wide': (844, 390), 'tall': (390, 844)}


def dependencies():
    pages = {}
    for path in sorted((ROOT/'examples').glob('*/index.html')):
        name = path.parent.name
        adapter = path.with_name('adapter.json')
        if adapter.exists():
            data = json.loads(adapter.read_text(encoding='utf8'))
            names = ['player.html', data['controls'], *data['scripts']]
        elif name == 'neon-hunger':
            names = ['camera.js']
        elif name == 'crosswalk':
            names = ['studio.html', 'studio.js', 'street.js', 'camera.js']
        else:
            raise ValueError(f'Unknown visual target {name}')
        pages[name] = {f'game/{n}' for n in names}
    pages['impact-lab'] = {'game/impact.html', 'game/feedback.js', 'game/materials.js', 'game/arena.js'}
    pages['asset-studio'] = {'game/asset-studio.html', 'game/asset-registry.js', 'game/brick-wall.js', 'game/studio-surfaces.js', 'game/studio-drum.js',
                             'game/obj-uv.js', 'game/surface-atlas.js', 'game/weather-mask.js', 'game/drum-atlas.js', 'game/atlas-panel.js',
                             'game/asset-presets.js', 'game/preset-panel.js',
                             'game/studio-chest.js', 'game/chest-view.js',
                             'game/assets.js', 'game/materials.js'}
    return pages


def affected(paths, pages):
    targets = set()
    for path in paths:
        hits = {key for key, deps in pages.items() if path in deps}
        if path.startswith('examples/'):
            hits.add(path.split('/')[1].removesuffix('.html'))
        if path.startswith(('builder/', 'game/', 'examples/')) and (not hits or not hits <= pages.keys()):
            return sorted(pages)
        targets.update(hits)
    return sorted(targets)


def compare(before, after, output):
    if before.size != after.size:
        raise ValueError('viewport mismatch')
    diff = ImageChops.difference(before, after)
    if not diff.getbbox():
        return 0
    r, g, b = diff.split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda n: 255 if n else 0)
    w, h = before.size
    sheet = Image.new('RGB', (3*w, h))
    for index, frame in enumerate((before, after, mask)):
        sheet.paste(frame, (index*w, 0))
    sheet.save(output)
    return mask.histogram()[255]


def capture(browser, name, html, size, revision=None, metadata=None):
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)), device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    url = 'https://game.invalid/'
    try:
        if name == 'neon-hunger':
            from .maze_preview import load_maze
            if revision:
                load_maze(page, html, lambda path: git('show', revision+':'+path).decode())
            else:
                load_maze(page, html)
        else:
            page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=html)
                       if r.request.url == url else r.abort())
            page.goto(url+'#test')
        if name == 'neon-hunger':
            page.wait_for_function('mode===0')
        elif name == 'crosswalk':
            page.evaluate("playing=false;t=7;manual('orbit','kid');sync();draw()")
        elif name == 'asset-studio':
            page.wait_for_function("document.body.dataset.ready==='true'")
        elif name == 'impact-lab':
            page.evaluate('seek(24)')
        else:
            if page.evaluate('game.renderer') != 'webgl2':
                raise RuntimeError(f'{name}: WebGL unavailable')
            if name == 'moonfall':
                page.evaluate("game.key('f',true);for(let i=0;i<9;i++)game.tick(1/60)")
            page.evaluate('game.draw()')
        image = page.screenshot(animations='disabled')
        if metadata is not None:
            metadata.update(page.evaluate("""() => {
                const canvas = document.querySelector('canvas')
                const gl = canvas?.getContext('webgl2')
                const debug = gl?.getExtension('WEBGL_debug_renderer_info')
                return {
                    user_agent: navigator.userAgent,
                    font: getComputedStyle(document.body).fontFamily,
                    fonts_status: document.fonts.status,
                    viewport: [innerWidth, innerHeight],
                    canvases: [...document.querySelectorAll('canvas')].map(c =>
                        [c.width, c.height, c.clientWidth, c.clientHeight]),
                    webgl: gl ? {vendor: gl.getParameter(gl.VENDOR),
                        renderer: gl.getParameter(gl.RENDERER),
                        version: gl.getParameter(gl.VERSION),
                        unmasked_renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null} : null
                }
            }"""))
            metadata['chromium_version'] = browser.version
        if errors:
            raise RuntimeError(errors[0])
        return Image.open(io.BytesIO(image)).convert('RGB')
    finally:
        page.close()


def repeat_evidence(first, second, output, first_metadata, second_metadata):
    """Compare decoded RGB pixels, not PNG encoding or diff counts alone."""
    return dict(first_sha256=hashlib.sha256(first.tobytes()).hexdigest(),
                repeat_sha256=hashlib.sha256(second.tobytes()).hexdigest(),
                repeat_pixels=compare(first, second, output),
                first_metadata=first_metadata, repeat_metadata=second_metadata)


def checked_capture(browser, name, html, size, revision, key, side, result):
    if name != 'impact-lab':
        return capture(browser, name, html, size, revision)
    first_meta, repeat_meta = {}, {}
    image = capture(browser, name, html, size, revision, first_meta)
    repeated = capture(browser, name, html, size, revision, repeat_meta)
    label = f'{key}-{side}'
    evidence = repeat_evidence(image, repeated, OUT/(label+'-repeat.png'),
                               first_meta, repeat_meta)
    result['repro'][label] = evidence
    if evidence['repeat_pixels']:
        result['review'].append('unstable:'+label)
    return image


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def main():
    from playwright.sync_api import sync_playwright
    base = os.getenv('BEFORE_SHA')
    if not base or not base.strip('0'):
        base = git('rev-parse', 'HEAD^').decode().strip()
    paths = git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD').decode().split('\0')[:-1]
    pages = dependencies()
    targets = sorted(pages) if os.getenv('GITHUB_EVENT_NAME') == 'workflow_dispatch' else affected(paths, pages)
    OUT.mkdir(parents=True, exist_ok=True)
    result = dict(base=base, head=git('rev-parse', 'HEAD').decode().strip(),
                  changed=paths, targets=targets, pixels={}, review=[], repro={})
    previous = set(git('ls-tree', '-r', '--name-only', base, 'examples').decode().splitlines())
    current = {name: f'examples/{name}/index.html' if name not in ('impact-lab', 'asset-studio')
               else f'examples/{name}.html' for name in pages}
    for path in sorted(previous - set(current.values())):
        if path.endswith('/index.html') or path in ('examples/impact-lab.html', 'examples/asset-studio.html'):
            result['review'].append('removed:'+path)
    if targets:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for name in targets:
                path = current[name]
                new = (ROOT/path).read_text(encoding='utf8')
                old = git('show', base+':'+path).decode() if path in previous else None
                for label, size in SIZES.items():
                    key = f'{name}-{label}'
                    output = OUT/(key+'.png')
                    after = checked_capture(browser, name, new, size, None, key, 'head', result)
                    if old is None:
                        after.save(output)
                        result['review'].append('new:'+key)
                        continue
                    before = checked_capture(browser, name, old, size, base, key, 'base', result)
                    result['pixels'][key] = compare(before, after, output)
                    if result['pixels'][key]:
                        result['review'].append(key)
                        # Only changed non-Impact scenes need the additional repeat.
                        if name != 'impact-lab':
                            for side, frame, html, rev in [('head', after, new, None), ('base', before, old, base)]:
                                repeat_meta = {}
                                repeated = capture(browser, name, html, size, rev, repeat_meta)
                                tag = f'{key}-{side}'
                                evidence = repeat_evidence(frame, repeated, OUT/(tag+'-repeat.png'), {}, repeat_meta)
                                result['repro'][tag] = evidence
                                if evidence['repeat_pixels']:
                                    result['review'].append('unstable:'+tag)
            browser.close()
    (OUT/'index.json').write_text(json.dumps(result, indent=2)+'\n')


if __name__ == '__main__':
    main()
