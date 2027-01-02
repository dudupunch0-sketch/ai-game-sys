"""UV-only exchange, including failure isolation and OBJ index remapping."""
import io
import os
from pathlib import Path
import subprocess
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


class ObjUV(unittest.TestCase):
    def test_reader(self):
        subprocess.run(['node', 'tests/obj-uv.cjs'], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_return(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            p = browser.new_page(viewport={'width': 390, 'height': 844})
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto((ROOT/'examples/asset-studio.html').as_uri()+'#wood')
            p.click('#atlasTools summary')

            def download(button):
                with p.expect_download() as event:
                    p.click(button)
                return event.value.path().read_bytes()

            def upload(field, name, data):
                p.eval_on_selector('#atlasStatus', "el=>el.textContent=''")
                p.set_input_files(field, dict(name=name, mimeType='application/octet-stream', buffer=data))
                p.wait_for_function("el('atlasStatus').textContent!==''")
                return p.inner_text('#atlasStatus')

            base = download('#saveObj')
            png = download('#saveMask')
            self.assertIn('적용했습니다', upload('#maskFile', 'fade.png', png))
            # CI also runs without Blender. Reorder the triangle records
            # and reflect U, keeping the original vertex table unchanged.
            lines = base.decode().splitlines()
            verts = [s for s in lines if not s.startswith(('vt ', 'f '))]
            uv = [s.split() for s in lines if s.startswith('vt ')]
            faces = [s for s in lines if s.startswith('f ')][::-1]
            same = base
            flip = '\n'.join(verts + [f'vt {1-float(x)} {y}' for _, x, y in uv] + faces).encode()
            if os.getenv('BLENDER_OBJ_DIR'):
                folder = Path(os.environ['BLENDER_OBJ_DIR'])
                same = (folder/'wood-same.obj').read_bytes()
                flip = (folder/'wood-flip.obj').read_bytes()
            self.assertIn('같은 전개도', upload('#objFile', 'same.obj', same))
            self.assertIn('fade.png', p.inner_text('#maskInfo'))
            invalid = '\n'.join(verts + ['vt 0 0']*len(uv) + faces).encode()
            self.assertIn('면적', upload('#objFile', 'bad.obj', invalid))
            self.assertEqual(base, download('#saveObj'))
            self.assertIn('fade.png', p.inner_text('#maskInfo'))
            self.assertIn('적용했습니다', upload('#objFile', 'mirror.obj', flip))
            self.assertTrue(p.is_disabled('#clearMask'))
            self.assertNotEqual(base, download('#saveObj'))
            expected = Image.open(io.BytesIO(png)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            actual = Image.open(io.BytesIO(download('#saveMask')))
            diff = ImageStat.Stat(ImageChops.difference(expected, actual))
            self.assertLess(max(diff.mean), 1)
            p.click('#resetUV')
            self.assertEqual(base, download('#saveObj'))
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            self.assertEqual(errors, [])
            browser.close()
