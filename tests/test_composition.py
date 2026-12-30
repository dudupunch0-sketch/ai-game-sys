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

    def test_shot_angles(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url+'#angles')
            page.wait_for_selector('#sheet img[src]')
            page.wait_for_function("Array.from(document.images).every(i=>i.naturalWidth>0)")
            self.assertEqual(page.locator('#sheet button').count(), 4)
            self.assertTrue(page.is_disabled('#save'))
            page.keyboard.press('Escape')
            page.check('#points')

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("""() => ({
                  points:Array.from(document.querySelectorAll('#markers span'),
                    s=>[parseFloat(s.style.left),parseFloat(s.style.top)]),
                  png:document.querySelector('canvas').toDataURL()
                })""")

            for width,height in [(1150,790),(390,844)]:
                page.set_viewport_size(dict(width=width,height=height))
                shots = {}
                for name in ('eye','high','low','dutch'):
                    page.click('#shot-'+name)
                    shots[name] = capture()
                    self.assertTrue(all(0<n<100 for point in shots[name]['points'] for n in point))
                    if name=='eye':
                        self.assertIn('높이 1.60 m',page.inner_text('#info'))
                self.assertEqual(len({s['png'] for s in shots.values()}),4)
                self.assertNotEqual(shots['dutch']['points'],shots['eye']['points'])
                page.click('#save')
                page.click('#compare')
                page.click('#sheet button:first-child')
                self.assertTrue(shots['eye']==capture())
                page.click('#restore')
                self.assertTrue(shots['dutch']==capture())
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertTrue(shots['dutch']==capture())
                page.check('#points')
            # Camera snapshots saved before the addition of roll are still accepted.
            page.evaluate("""() => {
              const key='composition.rooftop.v1',v=JSON.parse(localStorage.getItem(key))
              delete v.roll
              localStorage.setItem(key,JSON.stringify(v))
            }""")
            page.reload()
            page.wait_for_selector('#info:not(:empty)')
            self.assertTrue(shots['eye']==capture())
            self.assertFalse(errors,errors)
            browser.close()
