"""Bounded Chromium diagnostics. Keep raw measurements out of the AI summary."""
import json
import math
from pathlib import Path
from statistics import median

from builder.visual import git, SIZES

OUT = Path('runs/browser')
RECTS = """() => [...document.querySelectorAll('button, #pad, #clock, #life, #map, #boss')]
.filter(el => el.checkVisibility({opacityProperty:true,visibilityProperty:true}))
.map((el,i) => {
  const {left,top,right,bottom} = el.getBoundingClientRect()
  return [el.id || el.getAttribute('aria-label') || el.innerText || String(i), left,top,right,bottom]
})"""
# Travel games draw WebGL into a detached layer, then composite onto 2D.
TRACK_GL = """(() => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
    const ctx = get.call(this, type, ...args)
    if (type === 'webgl2' && ctx) window.__probeGL = ctx
    return ctx
  }
})()"""
# A one-pixel read forces completion of submitted WebGL work on the CI renderer.
BATCH = """n => {
  const gl=window.__probeGL, pixel=new Uint8Array(4), times=[]
  if(!gl) throw Error('missing WebGL layer')
  const composite=gl.canvas===surface ? null : surface.getContext('2d')
  if(gl.canvas!==surface && !composite) throw Error('unknown presentation layer')
  game.key('r',true);game.key('r',false)
  const k=config.mode==='arena'?'j':'ArrowUp'
  game.key(k,true)
  for(let i=0;i<n;i++){
    game.tick(1/60)
    const t=performance.now()
    game.draw()
    if(composite) composite.getImageData(0,0,1,1)
    else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    times.push(performance.now()-t)
  }
  game.key(k,false)
  if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('WebGL error during replay')
  return times
}"""


def layout(boxes, size):
    issues = []
    w, h = size
    for i, (name, l, t, r, b) in enumerate(boxes):
        if min(l, t, w-r, h-b) < -1:
            issues.append(['clipped', name])
        for other, x, y, u, v in boxes[:i]:
            if min(r, u)-max(l, x) > 1 and min(b, v)-max(t, y) > 1:
                issues.append(['overlap', other, name])
    return issues


def evaluate(samples, heaps, nodes):
    if not samples or any(not math.isfinite(t) or t < 0 for t in samples):
        raise ValueError('invalid frame sample')
    result = dict(median_ms=round(median(samples), 2),
                  p95_ms=round(sorted(samples)[math.ceil(len(samples)*.95)-1], 2),
                  heap=heaps, nodes=nodes, review=[])
    for key, values, budget in [('heap', heaps, 2*1024*1024), ('nodes', nodes, 50)]:
        if len(values) < 4:
            raise ValueError('missing collection samples')
        if values[-1]-values[0] >= budget and all(b>a for a,b in zip(values, values[1:])):
            result['review'].append(key)
    return result


def probe(browser, name, html, current):
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    url = 'https://game.invalid/'
    page.add_init_script(script=TRACK_GL)
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=html)
               if r.request.url == url else r.abort())
    errors, ui = [], {}
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.goto(url+'#test')
        if page.evaluate('game.renderer') != 'webgl2':
            raise RuntimeError(name+' requires WebGL')
        if current:
            for label, size in SIZES.items():
                page.set_viewport_size(dict(zip(('width','height'), size)))
                page.evaluate('resize()')
                for scene in ('start','play'):
                    if scene == 'start':
                        page.evaluate("game.key('r',true);game.key('r',false);game.draw()")
                    else:
                        page.evaluate(BATCH, 1)
                    boxes = page.evaluate(RECTS)
                    if not boxes:
                        raise RuntimeError('missing UI: '+name)
                    issues = layout(boxes, size)
                    if issues:
                        key = label+'-'+scene
                        ui[key] = dict(issues=issues, boxes=boxes)
                        page.screenshot(path=OUT/f'{name}-{key}.png')
        page.set_viewport_size(dict(width=480, height=270))
        page.evaluate('resize()')
        session = page.context.new_cdp_session(page)
        frames, heaps, nodes = [], [], []
        for iteration in range(5):
            times = page.evaluate(BATCH, 6)
            if iteration:
                frames.extend(times)
            session.send('HeapProfiler.collectGarbage')
            heaps.append(session.send('Runtime.getHeapUsage')['usedSize'])
            nodes.append(session.send('Memory.getDOMCounters')['nodes'])
        if errors:
            raise RuntimeError(errors[0])
        result = evaluate(frames, heaps, nodes)
        result.update(frames=frames, ui=ui)
        if ui:
            result['review'].append('ui')
        return result
    finally:
        page.close()


def regression(old, new):
    return (new['median_ms'] > old['median_ms']*1.5 + 2 and
            new['p95_ms'] > old['p95_ms']*1.5 + 2)


def main():
    from playwright.sync_api import sync_playwright
    visual = json.loads(Path('runs/visual/index.json').read_text())
    OUT.mkdir(exist_ok=True, parents=True)
    base = visual['base']
    previous = git('ls-tree','-r','--name-only',base,'examples').decode().splitlines()
    result = dict(head=visual['head'], base=base, games={}, review=[])
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for adapter in sorted(Path('examples').glob('*/adapter.json')):
            path = adapter.with_name('index.html')
            name = adapter.parent.name
            html = path.read_text(encoding='utf8')
            now = probe(browser, name, html, True)
            result['games'][name] = now
            if str(path) in previous:
                old = git('show', base+':'+str(path)).decode()
                if old != html:
                    before = probe(browser, name, old, False)
                    now['baseline'] = before
                    if regression(before, now):
                        now['review'].append('render')
            result['review'].extend(name+':'+key for key in now['review'])
            (OUT/'result.json').write_text(json.dumps(result, indent=2)+'\n')
            print('BROWSER_METRICS', name, now['median_ms'], now['p95_ms'], now['review'],
                  {k:v['issues'] for k,v in now['ui'].items()})
        browser.close()
    if not result['games']:
        raise RuntimeError('no adapters')


if __name__ == '__main__':
    main()
