import os
import unittest
from tools.browser_health import layout, evaluate, regression


class BrowserHealth(unittest.TestCase):
    def test_ui(self):
        a = ['a', 0, 0, 50, 50]
        self.assertFalse(layout([a, ['b', 50, 0, 100, 50]], (100, 100)))
        self.assertEqual(layout([a, ['b', 40, -3, 90, 48]], (100, 100)),
                         [['clipped','b'], ['overlap','a','b']])

    def test_growth_and_noise(self):
        baseline = evaluate([10]*23+[100], [5, 2, 4, 5], [1]*4)
        self.assertFalse(baseline['review'])
        self.assertFalse(regression(baseline, baseline))
        leak = evaluate([20]*24, [i*1000000 for i in range(5)], [1, 20, 40, 60, 80])
        self.assertEqual(leak['review'], ['heap','nodes'])
        self.assertTrue(regression(baseline, leak))
        with self.assertRaises(ValueError):
            evaluate([], [], [])

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
    def test_real_layout_faults(self):
        from playwright.sync_api import sync_playwright
        from tools.browser_health import RECTS
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width': 390, 'height': 844})
            page.set_content("""<style>button{position:fixed;top:40px;width:60px;height:40px}</style>
                <button id="a" style="left:0">A</button><button id="b" style="left:100px">B</button>
                <button hidden>C</button>""")
            size = (390, 844)
            self.assertEqual(layout(page.evaluate(RECTS), size), [])
            page.locator('#b').evaluate("b=>b.style.left='-10px'")
            self.assertEqual(layout(page.evaluate(RECTS), size),
                             [['clipped','b'], ['overlap','a','b']])
            browser.close()

    def test_presentation_layers(self):
        import subprocess
        from tools.browser_health import BATCH, TRACK_GL
        subprocess.run(['node'], input="""
          const assert=require('node:assert/strict'), window={}, calls=[]
          class HTMLCanvasElement {
            getContext(type) {
              return type==='webgl2' ? {
                canvas:this, readPixels(){calls.push('direct')},
                isContextLost:()=>false, getError:()=>0, NO_ERROR:0
              } : {getImageData(){calls.push('composite')}}
            }
          }
          const surface=new HTMLCanvasElement(), config={mode:'flight'}
          const game={key(){},tick(){},draw(){}}
          ;""" + TRACK_GL + """
          const batch = """ + BATCH + """
          surface.getContext('webgl2')
          batch(1)
          new HTMLCanvasElement().getContext('webgl2')
          batch(1)
          assert.deepEqual(calls,['direct','composite'])
        """, text=True, check=True)
