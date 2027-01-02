"""Cross-asset UV charts and weather maps in the shared studio context."""
import base64
import io
import os
import subprocess
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


class SurfaceMaps(unittest.TestCase):
    def test_charts(self):
        subprocess.run(['node', 'tests/surface-atlas.cjs'], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_maps(self):
        from playwright.sync_api import sync_playwright
        folder = ROOT/'runs/surface-maps'
        folder.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            p = browser.new_page(viewport={'width': 1200, 'height': 930})
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto((ROOT/'examples/asset-studio.html').as_uri()+'#wood')
            p.click('#atlasTools summary')

            def select(asset):
                p.fill("#search", asset)
                p.click(f'#results button:has-text("{asset}")')
                p.fill('#wear', '0')

            def frame():
                data = p.eval_on_selector('#candidate', 'c=>c.toDataURL().split(",")[1]')
                return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')

            def apply(asset, data, expected):
                p.eval_on_selector('#atlasStatus', "el=>el.textContent=''")
                p.set_input_files('#maskFile', dict(name=asset+'.png', mimeType='image/png', buffer=data))
                p.wait_for_function("el('atlasStatus').textContent!==''")
                self.assertIn(expected, p.inner_text('#atlasStatus'))

            saved = {}
            for asset in ('wood', 'rock', 'chest'):
                select(asset)
                self.assertTrue(p.is_hidden('#loadUV'))
                with p.expect_download() as obj:
                    p.click('#saveObj')
                self.assertEqual(obj.value.suggested_filename, asset+'-mask.obj')
                obj.value.save_as(folder/(asset+'.obj'))
                clean = frame()
                p.fill('#wear', '100')
                with p.expect_download() as entry:
                    p.click('#saveMask')
                self.assertTrue(entry.value.suggested_filename.startswith(asset+'-'))
                data = entry.value.path().read_bytes()
                with Image.open(io.BytesIO(data)) as png:
                    self.assertEqual(png.size, (1024, 1024))
                    self.assertEqual(png.getchannel('A').getextrema(), (0, 255))
                    self.assertGreater(png.getchannel('R').getextrema()[1], 0)
                p.fill('#wear', '0')
                apply(asset, data, '적용했습니다')
                mapped = frame()
                self.assertGreater(sum(ImageStat.Stat(ImageChops.difference(clean, mapped)).mean), 1)
                saved[asset] = data, clean, mapped
                if asset != 'wood':
                    apply('wood', saved['wood'][0], '전개도')
                    self.assertEqual(frame().tobytes(), mapped.tobytes())
                if asset == 'chest':
                    p.fill('#lid', '0')
                    self.assertNotEqual(frame().tobytes(), mapped.tobytes())
                    p.fill('#lid', '100')
                    self.assertEqual(frame().tobytes(), mapped.tobytes())
                p.locator('#views').screenshot(path=folder/(asset+'.jpg'), quality=90)
            select('drum')
            with p.expect_download() as obj:
                p.click('#saveObj')
            obj.value.save_as(folder/'drum.obj')
            self.assertTrue(p.is_visible('#loadUV'))
            self.assertTrue(p.is_disabled('#clearMask'))
            for asset, (_, clean, mapped) in saved.items():
                select(asset)
                self.assertIn(asset+'.png', p.inner_text('#maskInfo'))
                self.assertEqual(frame().tobytes(), mapped.tobytes())
                p.click('#clearMask')
                self.assertEqual(frame().tobytes(), clean.tobytes())
                self.assertTrue(p.evaluate("""['legacy','candidate','bake'].every(
                    id=>el(id).getContext('webgl2').getError()===0)"""))
            p.set_viewport_size({'width': 390, 'height': 844})
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            self.assertEqual(errors, [])
            browser.close()
