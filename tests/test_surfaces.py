"""Isolate weather, reflection and parameterization at the same camera pose."""
import base64
import io
import os
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


@unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
class Surfaces(unittest.TestCase):
    def test_finishes(self):
        from playwright.sync_api import sync_playwright
        folder = ROOT / 'runs' / 'surfaces'
        folder.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))

            def pixels(selector='#candidate'):
                data = page.eval_on_selector(selector, 'c=>c.toDataURL().split(",")[1]')
                return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')

            def delta(a, b):
                return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean)

            for name in ('wood', 'rock'):
                page.goto('about:blank')
                page.goto((ROOT / 'examples/asset-studio.html').as_uri() + '#' + name)
                self.assertTrue(page.is_visible('#finish'), errors)
                page.locator('#views').screenshot(path=folder / (name + '.png'))
                page.fill('#rough', '65')
                page.fill('#wear', '0')
                original = pixels('#legacy')
                self.assertIsNone(ImageChops.difference(original, pixels()).getbbox())
                page.fill('#wear', '100')
                aged = pixels()
                self.assertGreater(delta(original, aged), 1)
                if name == 'rock':
                    top, bottom = (0, 0, 720, 300), (0, 420, 720, 720)
                    self.assertGreater(delta(original.crop(bottom), aged.crop(bottom)),
                                       delta(original.crop(top), aged.crop(top)))
                page.fill('#wear', '0')
                self.assertEqual(delta(original, pixels()), 0)
                page.fill('#rough', '0')
                smooth = pixels()
                page.fill('#rough', '100')
                self.assertGreater(delta(smooth, pixels()), 0.5)
                self.assertEqual(delta(original, pixels('#legacy')), 0)
            before = pixels()
            page.check('#seam')
            self.assertEqual(delta(before, pixels()), 0)
            self.assertGreater(delta(before, pixels('#legacy')), 1)
            page.locator('#views').screenshot(path=folder / 'seams.png')
            page.select_option('#light', '1')
            self.assertGreater(delta(before, pixels()), 1)
            with page.expect_download() as download:
                page.click('#capture')
            self.assertEqual(download.value.suggested_filename, 'rock-comparison.png')
            for w, h in [(390, 844), (844, 390)]:
                page.set_viewport_size({'width': w, 'height': h})
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            page.click('#results button:has-text("wood")')
            self.assertFalse(page.is_visible('#seam'))
            self.assertTrue(page.evaluate("['legacy','candidate'].every(id=>el(id).getContext('webgl2').getError()===0)"))
            # Change only a coplanar quad's diagonal. Continuous sampling should
            # suppress the resulting texture jump while face UV visibly changes.
            source = (ROOT / 'examples/asset-studio.html').read_text(encoding='utf8')
            mesh = next(line for line in source.splitlines() if line.startswith('const basalt='))
            frames = []
            for triangles in ('[[0,1,2],[0,2,3]]', '[[0,1,3],[1,2,3]]'):
                page.goto('about:blank')
                quad = 'const basalt=[[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],' + triangles + ']'
                page.set_content(source.replace(mesh, quad))
                page.click('#results button:has-text("rock")')
                page.check('#seam')
                frames.append((pixels('#legacy'), pixels()))
            raw, corrected = [delta(a, b) for a, b in zip(*frames)]
            self.assertGreater(raw, 1)
            self.assertLess(corrected, raw * 0.1)
            self.assertEqual(errors, [])
            browser.close()
