import base64
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def build(out, config):
    names = ('world.js','crow.js') if config['mode']=='crow' else ('mesh.js','world.js','atmosphere.js','scene.js')
    names = ('assets.js','materials.js','effects.js','lighting.js') + names
    if config['mode']=='arena':
        names = ('materials.js','effects.js','rooms.js','company.js','camp.js','itinerary.js','feedback.js','horde.js','arena.js')
    scene = '\n'.join((ROOT/'game'/name).read_text(encoding='utf-8') for name in names)
    template = (ROOT/'game/player.html').read_text(encoding='utf-8')
    controls = 'arena-controls.js' if config['mode']=='arena' else 'travel-controls.js'
    template = template.replace('/*CONTROLS*/', (ROOT/'game'/controls).read_text(encoding='utf-8'))
    html = template.replace('/*SCENE*/', scene).replace(
        '/*CONFIG*/', json.dumps(config).replace('<', r'\u003c'))
    (out/'index.html').write_text(html,encoding='utf-8',newline='\n')
    return html.split('<script>')[1].split('</script>')[0]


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
        bird = data['config']['mode']=='crow'
        def capture(name):
            # Frame width is defined for the chase view only.
            restore = bird and page.evaluate('game.state().eyes')
            if restore:
                page.keyboard.press('v')
            for show, suffix in [(False,'-background'), (True,'')]:
                png = page.evaluate('''show => {
                    game.draw(show)
                    return surface.toDataURL('image/png').split(',')[1]
                }''', show)
                Path(name+suffix+'.png').write_bytes(base64.b64decode(png,validate=True))
            page.screenshot(path=name+'-ui.png', animations='disabled')
            if restore:
                page.keyboard.press('v')
                page.evaluate('game.draw()')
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
        if bird:
            if not page.evaluate('game.state().eyes'):
                page.keyboard.press('v')
            page.evaluate('game.draw()')
            page.screenshot(path='eyes.jpg',quality=94)
            if not page.evaluate('game.state().eyes'):
                raise RuntimeError('eye view failed')
            page.keyboard.press('v')
        if renderer == 'webgl2':
            # Same instant, different camera. Return to the original pose without advancing time.
            page.mouse.move(480,260)
            page.mouse.down(button='right' if data['config']['mode']=='arena' else 'left')
            page.mouse.move(235,260)
            page.evaluate('game.draw()')
            page.screenshot(path='orbit.jpg',quality=93)
            page.mouse.up(button='right' if data['config']['mode']=='arena' else 'left')
            page.evaluate('game.draw()')
        page.set_viewport_size({'width':390,'height':844})
        if bird:
            page.locator('[aria-label=v]').tap()
            if not page.evaluate('game.state().eyes'):
                raise RuntimeError('mobile view switch failed')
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
        if data['config']['mode']=='arena':
            def switch_camera(top, tag):
                before = page.evaluate('game.state()')
                original = page.evaluate('surface.toDataURL()')
                page.locator('#switch').tap()
                if (page.evaluate('game.view().top') != top
                        or page.evaluate('game.state()') != before
                        or page.evaluate('surface.toDataURL()') == original):
                    raise RuntimeError('camera toggle failed: '+tag)
                page.screenshot(path=tag+'.jpg')
            page.locator('#attack').tap(timeout=3000)
            page.evaluate('game.tick(.19);game.draw()')
            if not page.evaluate('game.state().blade>0 && game.state().auto===0'):
                raise RuntimeError('tap attack failed')
            page.screenshot(path='blade.jpg')
            page.evaluate("game.key('r',true);game.draw()")
            switch_camera(True,'top-ready')
            switch_camera(False,'chase-ready')
            page.locator('[aria-label=f]').tap()
            page.evaluate("for(let i=0;i<9;i++)game.tick(1/60);game.draw()")
            if page.evaluate('game.state().manual') < 1:
                raise RuntimeError('touch dash failed')
            switch_camera(True,'top-dash')
            switch_camera(False,'chase-dash')
            page.set_viewport_size({'width':844,'height':390})
            page.evaluate('game.draw()')
            page.screenshot(path='landscape.jpg')
            if renderer=='webgl2' and page.evaluate("surface.getContext('webgl2').getError()"):
                raise RuntimeError('arena WebGL error')
            page.evaluate('''()=>{
              game.key('r',true);game.key('Enter',true)
              for(let i=0;i<8000&&!game.data.open;i++){
                if(game.data.phase==='upgrade')game.choose(0)
                game.move(Math.cos(i/80),Math.sin(i/80));game.tick(1/60)
              }
              game.draw()
            }''')
            if not page.locator('#camp').is_visible():
                raise RuntimeError('missing rest camp')
            if page.evaluate('game.data.army.losses.length') != 0:
                raise RuntimeError('unexpected casualties on the contact replay')
            page.screenshot(path='survivors.jpg')
            # Isolate repeated boss blasts so the paid recovery path remains covered.
            page.locator('#depart').tap(timeout=3000)
            page.evaluate('''()=>{
              game.key('r',true);game.key('Enter',true)
              const s=game.data,boss=s.units[0]
              Object.assign(boss,{boss:true,x:0,z:0,hp:100,maxHp:100})
              s.units=[boss];s.wave=s.room.waves.length
              game.tick(.9);game.draw()
            }''')
            page.screenshot(path='boss-warning.jpg')
            page.evaluate('''()=>{
              game.tick(5.4)
              game.data.units[0].hp=1;game.key('j',true)
              game.tick(.6);game.draw()
            }''')
            page.screenshot(path='recover.jpg')
            before = page.evaluate('game.data.army.gold')
            if page.evaluate('game.data.army.losses.length') != 3:
                raise RuntimeError('expected loss of the starting squad')
            page.locator('[data-do=all]').tap(timeout=3000)
            if not page.evaluate('''gold=>{
              const a=game.data.army
              return a.gold===gold-100 && a.losses.length===0 && a.count().join()==='2,1,0,0,0,0'
            }''',before):
                raise RuntimeError('incorrect replacement price or roster')
            page.locator('#depart').tap(timeout=3000)
            if page.locator('#atlas .place:enabled').count()!=2:
                raise RuntimeError('missing expedition fork')
            page.locator('#atlasClose').tap(timeout=3000)
            page.locator('#atlasOpen').tap(timeout=3000)
            page.locator('#atlas .place').nth(2).tap(timeout=3000)
            page.evaluate('game.tick(.7);game.draw()')
            page.screenshot(path='route.jpg')
            if page.evaluate('game.state().stage')!=0:
                raise RuntimeError('skipped route transition')
            page.evaluate('game.tick(1.5);game.draw()')
            if page.evaluate('game.state().stage')!=2 or page.locator('#atlas').is_visible():
                raise RuntimeError('bridge arrival failed')
        if bird:
            page.locator('summary').click()
            page.locator('#cruise').fill('22')
            with page.expect_download(timeout=5000) as download:
                page.locator('details button').click()
            download.value.save_as('custom.json')
            if json.loads(Path('custom.json').read_text())['animal']['cruise'] != 22:
                raise RuntimeError('tuning export failed')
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
