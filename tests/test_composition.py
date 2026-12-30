"""Check the roof shot in both aspect ratios, including saved camera isolation."""
import os
import unittest
from pathlib import Path
from playwright.sync_api import sync_playwright


@unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
class Composition(unittest.TestCase):
    def test_restore(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url)
            page.evaluate("""() => {
                localStorage.setItem('crosswalk.track.v1','keep')
                localStorage.setItem('composition.rooftop.v1','{"subject":"bad"}')
            }""")
            page.reload()
            page.wait_for_selector('#info:not(:empty)')
            self.assertTrue(page.is_disabled('#restore'))

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("""() => {
                  const canvas=document.querySelector('canvas')
                  const points=Array.from(document.querySelectorAll('#markers span'),
                    s=>[parseFloat(s.style.left),parseFloat(s.style.top)])
                  return [points,canvas.toDataURL()]
                }""")

            for width,height in [(1150,760),(390,844),(320,720)]:
                page.set_viewport_size(dict(width=width,height=height))
                page.click('#reset')
                page.check('#points')
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                start, pixels = capture()
                self.assertTrue(all(0<n<100 for xy in start for n in xy))
                page.select_option('#focus','gaze')
                page.locator('#distance').press('ArrowRight')
                page.locator('canvas').press('ArrowRight')
                page.click('#save')
                points, saved = capture()
                self.assertNotEqual(start, points)
                self.assertNotEqual(pixels, saved)
                rect = page.locator('canvas').bounding_box()
                x,y = rect['x']+130,rect['y']+110
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x+75,y+50,steps=3)
                page.mouse.up()
                moved, _ = capture()
                for initial, changed in zip(points,moved):
                    self.assertNotEqual(initial,changed)
                page.click('#restore')
                self.assertEqual([points,saved] == capture(), True)
                page.click('#reset')
                self.assertEqual([start,pixels] == capture(), True)
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertEqual(page.input_value('#focus'),'gaze')
                self.assertEqual([points,saved] == capture(), True)
                self.assertEqual(page.evaluate("localStorage.getItem('crosswalk.track.v1')"),'keep')
            self.assertFalse(errors,errors)
            browser.close()
