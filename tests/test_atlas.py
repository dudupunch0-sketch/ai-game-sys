"""Weather masks use UV space, never the inspection camera."""
import io
import json
import os
import subprocess
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


class Atlas(unittest.TestCase):
    def test_layout(self):
        subprocess.run(['node', 'tests/drum-atlas.cjs'], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_maps(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            p = browser.new_page(viewport={'width': 390, 'height': 844})
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto((ROOT/'examples/asset-studio.html').as_uri()+'#drum')
            p.click('#atlasTools summary')

            def download(button):
                with p.expect_download() as event:
                    p.click(button)
                return event.value.path().read_bytes()

            def mask():
                with Image.open(io.BytesIO(download('#saveMask'))) as image:
                    self.assertEqual(image.size, (1024, 1024))
                    r, g, b, alpha = image.convert('RGBA').split()
                    self.assertEqual(r.tobytes(), g.tobytes())
                    self.assertEqual(r.tobytes(), b.tobytes())
                    self.assertEqual(alpha.getextrema(), (0, 255))
                    return r

            def upload(data):
                p.set_input_files('#uvFile', dict(name='external.json', mimeType='application/json',
                                                  buffer=json.dumps(data).encode()))

            def grid():
                return p.eval_on_selector('#candidate', 'c=>c.toDataURL()')

            p.fill('#wear', '0')
            self.assertEqual(mask().getextrema(), (0, 0))
            p.fill('#wear', '100')
            chip = mask()
            p.select_option('#mask', '6')
            rust = mask()
            self.assertGreater(ImageStat.Stat(rust).mean[0], 0)
            self.assertGreater(ImageStat.Stat(chip).mean[0], ImageStat.Stat(rust).mean[0])
            p.fill('#zoom', '130')
            p.check('#wire')
            p.select_option('#light', index=1)
            p.fill('#wear', '50')
            p.fill('#wear', '100')
            self.assertEqual(mask().tobytes(), rust.tobytes())
            p.uncheck('#wire')
            p.click('#showAtlas')
            before = grid()
            uv = json.loads(download('#saveUV'))
            for point in uv['coords']:
                point[0] = 1-point[0]
            upload(uv)
            p.wait_for_function("el('atlasStatus').textContent.includes('적용됨')")
            self.assertNotEqual(before, grid())
            mirrored = mask()
            delta = ImageChops.difference(mirrored, rust.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
            self.assertLess(ImageStat.Stat(delta).mean[0], 1)
            uv['coords'][0] = uv['coords'][1]
            upload(uv)
            p.wait_for_function("el('atlasStatus').textContent.includes('면적')")
            self.assertEqual(mask().tobytes(), mirrored.tobytes())
            p.click('#resetUV')
            self.assertEqual(mask().tobytes(), rust.tobytes())
            for w, h in [(390, 844), (844, 390)]:
                p.set_viewport_size({'width': w, 'height': h})
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            self.assertEqual(p.evaluate("el('bake').getContext('webgl2').getError()"), 0)
            self.assertEqual(errors, [])
            browser.close()
