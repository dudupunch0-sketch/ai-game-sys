import os
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]


class BoxingMotion(unittest.TestCase):
    def test_sweep(self):
        subprocess.run(['node', '-e', """
          const assert = require('node:assert/strict')
          const fx = require('./game/motion.js')
          const opts = {time:300, peak:300, duration:36, strength:1,
                        contact:375, sample:t=>[t,t*t]}
          const sweep = changes=>fx.smear({...opts,...changes})
          const points = sweep({})
          assert.deepEqual(points.at(-1).point, [300,90000])
          assert.equal(points[0].width,0)
          for(const change of [{time:281},{time:318},{time:375},{contact:300},
                               {strength:0},{reduced:true}]) assert.deepEqual(sweep(change),[])
          assert.deepEqual(sweep({}),points)
        """], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'browser suite')
    def test_comparison(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto((ROOT/'examples/impact-lab.html').as_uri())
            page.locator('a[href="boxing-motion.html"]').tap()
            page.wait_for_selector('#peak')
            self.assertTrue(page.evaluate('document.body.scrollWidth<=innerWidth'))
            equal = lambda: page.evaluate('canvases[0].toDataURL()===canvases[1].toDataURL()')
            poses = set()
            for punch in ['잽','훅','어퍼컷']:
                page.get_by_text(punch, exact=True).tap()
                self.assertFalse(equal())
                poses.add(page.evaluate('canvases[0].toDataURL()'))
                page.locator('#hit').tap()
                self.assertTrue(equal())
            self.assertEqual(len(poses), 3)
            reactions = set()
            for outcome in ['적중','가드','빗나감']:
                page.select_option('#result', label=outcome)
                page.locator('#peak').tap()
                self.assertFalse(equal())
                page.locator('#hit').tap()
                self.assertTrue(equal())
                reactions.add(page.evaluate('canvases[1].toDataURL()'))
            self.assertEqual(len(reactions), 3)
            page.click('#peak')
            page.check('#reduce')
            self.assertTrue(equal())
            page.uncheck('#reduce')
            page.fill('#strength','0')
            self.assertTrue(equal())
            page.click('#play')
            page.wait_for_function('clock !== peak')
            page.click('#play')
            self.assertFalse(page.evaluate('playing'))
            self.assertFalse(errors)
            browser.close()
