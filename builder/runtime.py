import base64
import json
import os
from pathlib import Path
import subprocess
import sys

if __package__:
    from .browser_checks import checks_for
    from .assembly import ROOT, build
else:
    from browser_checks import checks_for
    from assembly import ROOT, build


def browser(data):
    from playwright.sync_api import sync_playwright
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width':960, 'height':540},has_touch=True)
        page.route('**/*', lambda route: route.fulfill(
            content_type='text/html', body=Path('index.html').read_text()
        ) if route.request.url == 'https://game.invalid/' else route.abort())
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto('https://game.invalid/#test')
        renderer = page.evaluate('game.renderer')
        Path('renderer.json').write_text(json.dumps({'vehicle':renderer}))
        if data.get('require_webgl') and renderer != 'webgl2':
            raise RuntimeError('WebGL 2 unavailable')
        checks = checks_for(data['config']['mode'])
        def capture(name):
            restore = checks.prepare_capture(page)
            for show, suffix in [(False,'-background'), (True,'')]:
                png = page.evaluate('''show => {
                    game.draw(show)
                    return surface.toDataURL('image/png').split(',')[1]
                }''', show)
                Path(name+suffix+'.png').write_bytes(base64.b64decode(png,validate=True))
            page.screenshot(path=name+'-ui.png', animations='disabled')
            checks.restore_capture(page, restore)
        states = [page.evaluate('game.state()')]
        for i, step in enumerate(data['steps']):
            for k in step['keys']:
                page.keyboard.down(k)
            states.append(page.evaluate('''n=>{
                for(let i=0;i<n;i++)game.tick(1/60)
                game.draw();return game.state()
            }''', step['frames']))
            for k in step['keys']:
                page.keyboard.up(k)
            if i < 2:
                capture(['start','move'][i])
            elif states[-1].get('hits',0)>states[-2].get('hits',0):
                page.screenshot(path='impact.jpg',quality=92)
        checks.desktop(page)
        if renderer == 'webgl2':
            # Same instant, different camera. Return to the original pose without advancing time.
            page.mouse.move(480,260)
            page.mouse.down(button=checks.orbit_button)
            page.mouse.move(235,260)
            page.evaluate('game.draw()')
            page.screenshot(path='orbit.jpg',quality=93)
            page.mouse.up(button=checks.orbit_button)
            page.evaluate('game.draw()')
        page.set_viewport_size({'width':390,'height':844})
        checks.mobile(page)
        page.keyboard.down("ArrowRight")
        page.evaluate("game.tick(.1)")
        page.keyboard.up("ArrowRight")
        page.locator('[aria-label=r]').tap()
        if page.evaluate('game.state()') != states[0]:
            raise RuntimeError('touch reset failed')
        page.evaluate('game.draw()')
        if page.evaluate('document.documentElement.scrollWidth > innerWidth'):
            raise RuntimeError('mobile overflow')
        capture('mobile')
        checks.finish(page, renderer)
        browser.close()
    if errors:
        raise RuntimeError(errors)
    return states


def execute(out, config, steps, engine):
    script = build(out, config)
    env = {k:os.environ[k] for k in ('PATH','HOME','NODE_PATH','PLAYWRIGHT_BROWSERS_PATH')
           if k in os.environ}
    def run(argv, payload, name):
        result = subprocess.run(argv, input=payload, cwd=out, env=env,
                                text=True, capture_output=True, timeout=65)
        (out/name).write_text(f'exit={result.returncode}\n'+result.stderr+result.stdout)
        if result.returncode or result.stderr.strip():
            raise RuntimeError('see '+name)
        return result.stdout
    run(['node','--check'], script, 'build.log')
    argv = (['node',str(ROOT/'builder/render.cjs')] if engine=='node'
            else [sys.executable,str(Path(__file__).resolve())])
    return json.loads(run(argv,json.dumps(dict(config=config,steps=steps,
                                require_webgl=os.getenv('REQUIRE_WEBGL')=='1')), 'test.log'))


if __name__ == '__main__':
    print(json.dumps(browser(json.load(sys.stdin))))
