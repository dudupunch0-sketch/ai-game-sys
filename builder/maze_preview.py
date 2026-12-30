"""Replay the independently packaged maze with a fixed test-only seed."""
from .assembly import ROOT


def load_maze(page, html, read=lambda name: (ROOT/name).read_text(encoding='utf8')):
    root = 'https://game.invalid/'
    folder = 'examples/neon-hunger/'
    files = {root+folder+'index.html': html}
    for name in ['game/camera.js', folder+'sim.js', folder+'render.js', folder+'app.js']:
        files[root+name] = read(name)

    def serve(route):
        url = route.request.url
        if url not in files:
            return route.abort()
        mime = 'text/javascript' if url.endswith('.js') else 'text/html'
        route.fulfill(content_type=mime, body=files[url])

    page.route('**/*', serve)
    page.add_init_script(script="""{
      let seed=71
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    }""")
    page.goto(root+folder+'index.html')
    page.evaluate("el('panel').hidden=true;switchView(0)")
    page.wait_for_function("document.querySelector('#score').textContent.length>0")
    if not page.evaluate("!!canvas.getContext('webgl')"):
        raise RuntimeError('Maze preview requires WebGL')
