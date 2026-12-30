"""Compare first sword damage with the first visible feedback in the same replay."""
import json
import os
import subprocess
import unittest

from builder.assembly import ROOT


# Keep references to victims removed on death. Compare the same simulation state
# with and without feedback so movement and ordinary sword sparks cannot pass.
PROBE = """
(game, snapshot, delay) => {
    game.key('r', true)
    game.key('j', true)
    const s = game.data, fx = s.feedback, pending = []
    if (delay) {
        const contact = fx.contact
        fx.contact = (...args) => pending.push(() => contact.apply(fx, args))
    }
    const result = {}
    for (let frame = 1; frame <= 20; frame++) {
        const before = s.units.map(u => [u, u.hp])
        const due = pending.splice(0)
        game.tick(1/60)
        due.forEach(send => send())
        const victim = before.find(([u,hp]) => u.swingId === s.swings && u.hp < hp)
        if (victim && !result.damage) {
            result.damage = frame
            result.target = victim[0].id
        }
        if (fx.main && !result.event) {
            result.event = frame
            result.victim = fx.main.victim.id
            result.age = fx.main.age
        }
        const visible = snapshot()
        s.feedback = {hits: [], main: null}
        try {
            if (visible !== snapshot() && !result.visual) result.visual = frame
        } finally {
            s.feedback = fx
        }
        if (result.damage && result.event && result.visual) break
    }
    return result
}
"""

# Exercise the actual Canvas renderer without a native raster dependency.
NODE = """
const trace = []
const ctx = {
    fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){},
    stroke(){trace.push(this.strokeStyle)}
}
const canvas = {width:960, height:540, getContext:t => t==='2d' ? ctx : null}
const game = require('./game/arena.js').createGame(canvas, {
    seed:71, scale:.18, paint:'#cc3344'
})
const snapshot = () => {
    trace.length = 0
    game.draw()
    return trace.join()
}
console.log(JSON.stringify(probe(game, snapshot, process.argv[1] === 'delay')))
"""


class Contact(unittest.TestCase):
    def check_timing(self, result):
        self.assertGreater(result['damage'], 1)
        self.assertEqual(result['target'], result['victim'])
        self.assertEqual(result['age'], 0)
        self.assertEqual(result['damage'], result['event'], 'contact event out of sync')
        self.assertEqual(result['damage'], result['visual'], 'visual out of sync')

    def check_replays(self, replay):
        self.check_timing(replay(False))
        late = replay(True)
        self.assertEqual(late['visual'], late['damage'] + 1)
        with self.assertRaisesRegex(AssertionError, 'contact event out of sync'):
            self.check_timing(late)

    def test_first_contact(self):
        def replay(delay):
            mode = 'delay' if delay else 'normal'
            return json.loads(subprocess.check_output(
                ['node', '-e', 'const probe = ' + PROBE + NODE, mode], cwd=ROOT, timeout=15))
        self.check_replays(replay)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'set REQUIRE_WEBGL=1 for Chromium')
    def test_webgl_contact(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width':960, 'height':540})
            page.goto((ROOT / 'examples/moonfall/index.html').as_uri() + '#test')
            self.assertEqual(page.evaluate('game.renderer'), 'webgl2')

            def replay(delay):
                return page.evaluate('''delay => {
                    const snapshot = () => {game.draw(); return surface.toDataURL()}
                    return (''' + PROBE + ''')(game, snapshot, delay)
                }''', delay)
            self.check_replays(replay)
            browser.close()
