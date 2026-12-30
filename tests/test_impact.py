import os
import subprocess
import unittest

from builder.impact import ROOT, lab


class Impact(unittest.TestCase):
    def test_feedback(self):
        self.assertEqual(lab(), (ROOT/'examples/impact-lab.html').read_text(encoding='utf8'))
        subprocess.run(['node', '-e', """
          const assert=require('node:assert/strict')
          const cf=require('./game/feedback.js')
          const fx=cf.create(), p=cf.settings('HeavySmash')
          const unit={x:2,z:0,id:3,hp:0}
          assert(fx.contact('a',unit,0,0,p))
          fx.advance(.04)
          assert(!fx.contact('a',{...unit,id:4},0,0,p))
          assert.equal(fx.main.total,2)
          assert.equal(cf.reaction(fx.main).x,2)
          fx.advance(.04)
          assert(cf.reaction(fx.main).x>2)
          assert.equal(cf.reaction(fx.hits[1]).x,2)
          assert.equal(cf.settings('CriticalStrike',{},true).flash,0)
          assert.equal(cf.settings('SwordSlash',{count:999}).count,8)
          fx.advance(1)
          assert.equal(fx.hits.length,0)
          const game=require('./game/horde.js').createHorde(71,true)
          game.key('j',true)
          game.tick(.16)
          assert(game.data.feedback.hits.length>=2)
          assert.equal(game.data.feedback.hits.filter(h=>h.first).length,1)
          game.key('f',true)
          game.tick(.01)
          assert(game.data.dash>0)
          game.key('r',true)
          assert.equal(game.data.feedback.hits.length,0)
        """], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'set REQUIRE_WEBGL=1 for Chromium')
    def test_lab(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width':1120,'height':800},has_touch=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            pages = {'https://game.invalid/impact-lab.html':lab(),
                     'https://game.invalid/moonfall/':(ROOT/'examples/moonfall/index.html').read_text()}
            page.route('**/*',lambda r:r.fulfill(content_type='text/html',body=pages[r.request.url])
                       if r.request.url in pages else r.abort())
            page.goto('https://game.invalid/impact-lab.html')
            page.tap('#contact')
            self.assertTrue(page.evaluate("scenes.every(s=>s.renderer==='webgl2')"))
            same = "before.toDataURL()===after.toDataURL()"
            self.assertFalse(page.evaluate(same))
            page.click('#prev')
            self.assertTrue(page.evaluate(same))
            page.click('#next')
            self.assertEqual(page.input_value('#seek'),'24')
            page.select_option('#preset','SwordSlash')
            page.fill('#stop','42')
            page.click('#save')
            page.click('#reset')
            self.assertEqual(page.input_value('#stop'),'17')
            page.click('#restore')
            self.assertEqual(page.input_value('#stop'),'42')
            page.set_viewport_size({'width':390,'height':844})
            page.tap('#view')
            self.assertTrue(page.evaluate('overhead && document.body.scrollWidth<=innerWidth'))
            page.goto('https://game.invalid/moonfall/#test')
            page.keyboard.down('j')
            page.evaluate('game.tick(.16);game.draw()')
            self.assertEqual(page.evaluate('game.data.feedback.main.p.stop'),42)
            page.keyboard.up('j')
            page.add_init_script("""
                const original = HTMLCanvasElement.prototype.getContext
                HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                    return type === 'webgl2' ? null : original.call(this, type, ...args)
                }
            """)
            for raw in ('{', '{"SwordSlash":{"stop":-1}}'):
                with self.subTest(raw=raw):
                    page.evaluate("v => localStorage.setItem('moonfall.impact.v1',v)", raw)
                    page.reload()
                    self.assertEqual(page.evaluate('game.renderer'), 'canvas')
                    page.keyboard.down('j')
                    page.evaluate('game.tick(.16);game.draw()')
                    page.keyboard.up('j')
                    self.assertEqual(page.evaluate('game.data.feedback.main.p.stop'), 17)
            self.assertEqual(errors,[])
            browser.close()
