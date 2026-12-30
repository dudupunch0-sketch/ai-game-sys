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
