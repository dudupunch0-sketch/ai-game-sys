"""Capture a fixed-time orbit directly from the published HTML pages."""
import base64
import io
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

from .runtime import ROOT


def capture(browser, source, target):
    page = browser.new_page(viewport={'width': 576, 'height': 324})
    html = source.read_text(encoding='utf-8')
    if source.parent.name == 'neon-hunger':
        from .maze_preview import load_maze
        load_maze(page, html)
        frames = []
        for mode in (0, 1, 2, 3):
            page.evaluate('m=>switchView(m)', mode)
            page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
            frames.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
        if any(not ImageChops.difference(a,b).getbbox() for a,b in zip(frames,frames[1:])):
            raise RuntimeError('Maze camera did not switch')
        frames[0].save(target, save_all=True, append_images=frames[1:], duration=1200, loop=0)
        page.close()
        return
    page.route('**/*', lambda route: route.fulfill(content_type='text/html', body=html)
               if route.request.url == 'https://game.invalid/' else route.abort())
    page.goto('https://game.invalid/#test')
    if source.parent.name == 'crosswalk':
        page.wait_for_function('!dirty')
        frames = []
        for time, mode, subject, hidden in [
                (2, 'eye', 'driver', False), (7, 'eye', 'driver', True),
                (7, 'orbit', 'kid', False), (7, 'eye', 'kid', None)]:
            encoded, occluded = page.evaluate("""([time,mode,subject]) => {
                t=time
                manual(mode,subject)
                stage.width=canvas.width=576;stage.height=canvas.height=324
                draw()
                const url=canvas.toDataURL()
                const view=camera.pose(t)
                render(view,scene(t),false)
                const full=stage.toDataURL()
                render(view,scene(t),true)
                return [url.split(',')[1],full===stage.toDataURL()]
            }""", [time, mode, subject])
            if hidden is not None and occluded != hidden:
                raise RuntimeError(f'Unexpected child visibility at {time}s in {mode}')
            frames.append(Image.open(io.BytesIO(base64.b64decode(encoded))).convert('RGB'))
        if any(not ImageChops.difference(a,b).getbbox() for a,b in zip(frames,frames[1:])):
            raise RuntimeError('Crosswalk preview did not change')
        frames[0].save(target, save_all=True, append_images=frames[1:], duration=1500, loop=0)
        page.close()
        return
    if page.evaluate('game.renderer') != 'webgl2':
        raise RuntimeError('WebGL 2 required for orbit preview')
    initial = page.evaluate('game.state()')
    classic=browser.new_page(viewport={'width':576,'height':324})
    classic.route('**/*', lambda r: r.fulfill(content_type='text/html',body=html))
    classic.goto('https://game.invalid/?finish=classic#test')
    pair=Image.new('RGB',(1152,324))
    for i,tab in enumerate((classic,page)):
        assert tab.evaluate('game.state()') == initial
        png=tab.evaluate("()=>{game.draw();return surface.toDataURL().split(',')[1]}")
        pair.paste(Image.open(io.BytesIO(base64.b64decode(png))),(576*i,0))
    classic.close()
    pair.save(target.with_suffix('.jpg'),quality=95)
    if ImageChops.difference(pair.crop((0,0,576,324)),pair.crop((576,0,1152,324))).getbbox() is None:
        raise RuntimeError('unchanged material pass')
    # Isolate the new pass from historical camera or material changes.
    if source.parent.name == 'moonfall':
        page.evaluate("game.key('f',true);for(let i=0;i<9;i++)game.tick(1/60);game.draw()")
        assert page.evaluate('game.state().manual') > 0
        page.screenshot(path=target.with_name('moonfall-strike.jpg'))
        page.evaluate("game.key('r',true);game.turnView(.55);game.draw()")
        assert page.evaluate('game.state()') == initial
        assert page.evaluate("surface.getContext('webgl2').getError()") == 0
        page.close()
        return
    page.locator('#graphics > button').click()
    page.locator('#graphics div button').click()
    def snap():
        data = page.evaluate("()=>{game.draw();return surface.toDataURL().split(',')[1]}")
        return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')
    active = snap()
    for key in ['grain','normal','rough','rim','reflect','ao','shadows','transmission','fog']:
        switch = page.locator('#fx-'+key)
        if key in ('reflect','ao','shadows','transmission','fog') and source.parent.name=='above-the-clouds':
            assert not switch.count()
            continue
        switch.uncheck()
        off = snap()
        assert page.evaluate('game.state()') == initial
        switch.check()
        if key in ('ao','shadows','transmission','fog'):
            delta=ImageChops.difference(active,off)
            wrong=ImageChops.subtract(off,active) if key in ('transmission','fog') else ImageChops.subtract(active,off)
            if not delta.getbbox() or wrong.getbbox():
                raise RuntimeError('missing or inverted lighting: '+key)
            pair.paste(off,(0,0))
            pair.paste(active,(576,0))
            pair.save(target.with_name(source.parent.name+'-'+key+'.jpg'),quality=96)
            delta.save(target.with_name(source.parent.name+'-'+key+'.png'))
        if key=='fog':
            # Control render removes only visibility inside the volume.
            control=browser.new_page(viewport={'width':576,'height':324})
            clear=html.replace('float visible=texture(sunDepth,.5+.5*q);','float visible=1.;')
            control.route('**/*',lambda r:r.fulfill(content_type='text/html',body=clear))
            control.goto('https://game.invalid/#test')
            assert control.evaluate('game.renderer')=='webgl2'
            assert control.evaluate('game.state()')==initial
            raw=control.evaluate("()=>{game.draw();return surface.toDataURL().split(',')[1]}")
            full=Image.open(io.BytesIO(base64.b64decode(raw))).convert('RGB')
            control.close()
            blocked=ImageChops.subtract(full,active)
            if not blocked.getbbox() or ImageChops.subtract(active,full).getbbox():
                raise RuntimeError('invalid volume occlusion')
            blocked.save(target.with_name(source.parent.name+'-blocked.png'))
        if key=='reflect':
            if not ImageChops.difference(active,off).getbbox():
                raise RuntimeError('missing planar reflection')
            pair.paste(off,(0,0))
            pair.paste(active,(576,0))
            pair.save(target.with_name(source.parent.name+'-water.jpg'),quality=96)
    caustics=page.locator('#fx-caustics')
    if source.parent.name=='crowflight':
        caustics.uncheck()
        off=snap()
        caustics.check()
        later=page.evaluate("()=>{game.draw(true,1.25);return surface.toDataURL().split(',')[1]}")
        later=Image.open(io.BytesIO(base64.b64decode(later))).convert('RGB')
        active.save(target.with_name('caustics-on.png'))
        off.save(target.with_name('caustics-off.png'))
        for other in (off,later):
            delta=ImageChops.difference(active,other)
            if delta.crop((263,255,313,298)).getbbox():
                raise RuntimeError('caustic spill into the deep channel')
            if not delta.crop((0,152,220,324)).getbbox() or not delta.crop((356,152,576,324)).getbbox():
                raise RuntimeError('missing animated riverbank lighting')
        pair.paste(off,(0,0))
        pair.paste(active,(576,0))
        pair.save(target.with_name('caustics.jpg'),quality=97)
        later.save(target.with_name('caustics-later.png'))
        assert page.evaluate('game.state()')==initial
    else:
        assert not caustics.count()
    assert not ImageChops.difference(active,snap()).getbbox()
    page.locator('#graphics > button').click()
    frames = []
    for i in range(40):
        yaw = .61 * math.sin(2 * math.pi * i / 40)
        encoded = page.evaluate('''angle => {
            game.turnView(angle)
            game.draw()
            return surface.toDataURL().split(',')[1]
        }''', yaw)
        frame = Image.open(io.BytesIO(base64.b64decode(encoded))).convert('RGB')
        frames.append(frame)
    if page.evaluate('game.state()') != initial:
        raise RuntimeError('simulation advanced during orbit')
    diff = ImageChops.difference(frames[10], frames[30]).convert('L')
    if ImageStat.Stat(diff).mean[0] < 5:
        raise RuntimeError('camera did not change the view')
    frames[0].save(target, save_all=True, append_images=frames[1:],
                   duration=75, loop=0, quality=74, method=4)
    page.close()


if __name__ == '__main__':
    dest = ROOT/'runs'/'previews'
    dest.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for source in sorted((ROOT/'examples').glob('*/index.html')):
            capture(browser, source, dest/(source.parent.name+'.webp'))
        browser.close()
