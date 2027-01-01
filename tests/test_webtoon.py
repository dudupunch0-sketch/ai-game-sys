"""Offline comparison and clean export of the same portrait."""
import base64
import os
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright


class Webtoon(unittest.TestCase):
    def test_passes(self):
        lab = Path(__file__).resolve().parents[1] / 'examples/webtoon-lab.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page = browser.new_page(viewport={'width': 1150, 'height': 820})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(lab.as_uri())

            def png():
                return page.eval_on_selector('#view', 'c => c.toDataURL().split(",")[1]')

            final = png()
            frames = set()
            for stage in ['선화', '명암', '채색', '배경', '보정']:
                page.get_by_role('button', name=stage).click()
                frames.add(png())
            self.assertEqual(len(frames), 5)
            self.assertEqual(final, png())
            for control in ['#rim', '#hatch']:
                page.uncheck(control)
                self.assertNotEqual(png(), final)
                page.check(control)
            page.locator('#light').press('Home')
            self.assertNotEqual(png(), final)
            page.click('#reset')
            self.assertEqual(png(), final)
            for width in [1150, 390, 320]:
                page.set_viewport_size({'width': width, 'height': 820})
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            page.check('#compare')
            page.locator('#split').press('Home')
            self.assertEqual(page.locator('#cut').evaluate('e=>e.style.left'), '0%')
            page.locator('#split').press('End')
            self.assertEqual(page.locator('#cut').evaluate('e=>e.style.left'), '100%')
            with page.expect_download() as download:
                page.click('#save')
            self.assertEqual(download.value.path().read_bytes(), base64.b64decode(final))
            page.click('#reset')
            self.assertFalse(page.is_visible('#before'))
            self.assertFalse(errors, errors)
            browser.close()

    def test_gemini(self):
        root = Path(__file__).resolve().parents[1]
        embedded = (root/'game/wolyoung-data.js').read_text().split(',', 1)[1].split("'")[0]
        self.assertEqual(base64.b64decode(embedded), (root/'game/wolyoung.png').read_bytes())
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page = browser.new_page(viewport={'width': 320, 'height': 760})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto((root/'examples/webtoon-lab.html').as_uri()+'#gemini')
            page.wait_for_selector('#inkSource:checked', state='attached')
            self.assertTrue(page.is_disabled('#hatch'))
            self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))

            def png():
                return page.eval_on_selector('#view', 'c => c.toDataURL().split(",")[1]')

            stages = []
            for button in page.locator('nav button').all():
                button.click()
                stages.append(png())
            self.assertEqual(len(set(stages)), 5)
            page.locator('#light').press('Home')
            self.assertNotEqual(stages[-1], png())
            page.click('#reset')
            page.check('#compare')
            self.assertEqual(page.eval_on_selector('#before', 'c=>c.toDataURL().split(",")[1]'), stages[0])
            with page.expect_download() as download:
                page.click('#save')
            self.assertEqual(download.value.path().read_bytes(), base64.b64decode(stages[-1]))
            page.get_by_text('코드 작화', exact=True).click()
            page.wait_for_function("!document.querySelector('#hatch').disabled")
            self.assertNotEqual(stages[-1], png())
            self.assertFalse(errors, errors)
            browser.close()

    def test_lighting(self):
        lab = Path(__file__).resolve().parents[1]/'examples/webtoon-lab.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page = browser.new_page()
            page.goto(lab.as_uri())
            page.wait_for_selector('#inkSource:enabled', state='attached')
            for source in ['코드 작화', 'Gemini 선화']:
                page.get_by_text(source, exact=True).click()
                page.wait_for_function("() => document.querySelector('#hatch').disabled === "
                                       + str(source == 'Gemini 선화').lower())
                page.click('#reset')
                page.get_by_role('button', name='선화').click()
                self.assertTrue(page.is_disabled('#strength'))
                page.get_by_role('button', name='명암').click()
                self.assertFalse(page.is_disabled('#strength'))
                # Mean luminance at the two cheeks, away from the ink contour.
                def cheeks():
                    return page.eval_on_selector('#view', """canvas=>{
                      const ctx=canvas.getContext('2d')
                      const points=document.querySelector('#inkSource').checked
                        ? [[184,449],[336,447]] : [[293,439],[431,425]]
                      return points.map(([x,y])=>{
                        const pixels=ctx.getImageData(x-9,y-9,18,18).data
                        let sum=0
                        for(let i=0;i<pixels.length;i+=4)sum+=pixels[i+1]
                        return sum/(18*18)
                      })
                    }""")
                page.locator('#light').press('Home')
                left = cheeks()
                page.locator('#light').press('End')
                right = cheeks()
                self.assertGreater(left[0], right[0]+5, source)
                self.assertGreater(right[1], left[1]+5, source)
                page.locator('#strength').press('Home')
                soft = cheeks()
                page.locator('#strength').press('End')
                self.assertGreater(soft[0], cheeks()[0]+5, source)
                page.click('#reset')
                self.assertEqual(page.input_value('#strength'), '100')
            browser.close()

    def test_print_study(self):
        lab = Path(__file__).resolve().parents[1] / 'examples/webtoon-lab.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(lab.as_uri()+'#print')
            page.wait_for_selector('#inkSource:enabled', state='attached')
            self.assertTrue(page.is_checked('#printSource'))
            self.assertFalse(page.is_visible('#lighting'))

            def png(selector='#view'):
                return page.eval_on_selector(selector, 'c => c.toDataURL().split(",")[1]')

            initial = png()
            frames = {}
            for name in ('여백','먹칠','빗금','조합','채색'):
                page.get_by_role('button', name=name, exact=True).click()
                frames[name] = png()
            self.assertEqual(len(set(frames.values())),5)
            self.assertTrue(initial == frames['조합'])
            for width in (1150,390,320):
                page.set_viewport_size(dict(width=width,height=820))
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            page.select_option('#reference',label='먹칠')
            self.assertTrue(page.is_visible('#before'))
            self.assertTrue(png('#before') == frames['먹칠'])
            page.locator('#split').press('End')
            with page.expect_download() as single:
                page.click('#save')
            self.assertTrue(single.value.path().read_bytes() == base64.b64decode(frames['채색']))
            with page.expect_download() as board:
                page.click('#board')
            import struct
            data = board.value.path().read_bytes()
            self.assertEqual(struct.unpack('>II',data[16:24]), (4200,1300))
            page.click('#reset')
            self.assertTrue(initial == png())
            self.assertTrue(page.is_hidden('#before'))
            page.get_by_text('코드 작화',exact=True).click()
            page.wait_for_selector('#lighting')
            page.uncheck('#hatch')
            page.get_by_role('button',name='선화',exact=True).click()
            self.assertTrue(png() == frames['여백'])
            page.get_by_text('Gemini 선화',exact=True).click()
            page.wait_for_selector('#hatch:disabled',state='attached')
            self.assertFalse(errors,errors)
            browser.close()
