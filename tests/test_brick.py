"""Review the same textured surface in every stage, including an edge-on view."""
import io
import os
import subprocess
import unittest
from PIL import Image
from builder.assembly import ROOT


class Wall(unittest.TestCase):
    def test_maps(self):
        subprocess.run(['node', 'tests/brick.cjs'], cwd=ROOT, check=True, timeout=30)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
    def test_wall(self):
        from playwright.sync_api import sync_playwright
        folder = ROOT/'runs/brick'
        folder.mkdir(exist_ok=True, parents=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width': 1280, 'height': 810}, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto((ROOT/'examples/asset-studio.html').as_uri()+'#brick')
            page.wait_for_selector('#sample')
            def stage(key):
                page.click(f'#stages button[value="{key}"]')
            def snap():
                return page.evaluate("el('sample').toDataURL()")
            def same():
                return page.evaluate("el('reference').toDataURL()===el('sample').toDataURL()")
            def healthy():
                self.assertTrue(page.evaluate("""['reference','sample'].every(id=>
                  el(id).getContext('webgl2').getError()===0)"""))
                self.assertEqual(errors, [])
            healthy()
            self.assertFalse(same())
            page.screenshot(path=folder/'wide.png', full_page=True)
            stages = set()
            for key in ('color', 'uv', 'height', 'normalMap', 'normal', 'displace'):
                stage(key)
                self.assertEqual(same(), key=='color', key)
                stages.add(snap())
                page.locator('#sample').screenshot(path=folder/(key+'.png'))
            self.assertEqual(len(stages), 6)
            self.assertGreater(int(page.inner_text('#faces')), 2)
            page.click('#edge')
            edge = snap()
            page.fill('#strength','0')
            self.assertNotEqual(edge, snap())
            page.fill('#strength','100')
            self.assertEqual(snap(), edge)
            page.locator('#views').screenshot(path=folder/'edge.png')
            stage('normal')
            self.assertEqual(page.inner_text('#faces'), '2')
            page.click('#reset')
            left = snap()
            page.select_option('#light','1')
            self.assertNotEqual(left, snap())
            page.fill('#strength','0')
            self.assertTrue(same())
            page.click('#reset')
            image = Image.new('RGB', (32,32), 'red')
            image.paste('blue', (0,16,32,32))
            data = io.BytesIO()
            image.save(data, format='PNG')
            upload = dict(name='sample.png', mimeType='image/png', buffer=data.getvalue())
            page.set_input_files('#texture', upload)
            page.wait_for_selector('#restoreTexture')
            self.assertNotEqual(left, snap())
            # Red top and blue bottom must survive decode and the WebGL Y flip.
            import base64
            image = Image.open(io.BytesIO(base64.b64decode(snap().split(',')[1])))
            upper, lower = [image.getpixel((360, y)) for y in (270, 450)]
            self.assertGreater(upper[0], upper[2])
            self.assertGreater(lower[2], lower[0])
            page.click('#restoreTexture')
            self.assertEqual(left, snap())
            page.set_input_files('#texture', upload)
            page.wait_for_function("el('textureNote').textContent.includes('캐시 사용')")
            page.click('#restoreTexture')
            page.set_input_files('#texture', dict(upload, buffer=b'broken'))
            page.wait_for_function("el('textureNote').textContent.includes('읽지 못했습니다')")
            self.assertEqual(left, snap())
            healthy()
            with page.expect_download() as download:
                page.click('#capture')
            self.assertEqual(download.value.suggested_filename, 'brick-normal.png')
            stage('displace')
            for w,h in [(390,844),(844,390)]:
                page.set_viewport_size({'width':w,'height':h})
                page.screenshot(path=folder/f'{w}.png', full_page=True)
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            page.fill('#search','현무암')
            page.tap('#results button')
            self.assertTrue(page.is_visible('#legacy'))
            page.fill('#search','brick')
            page.tap('#results button')
            self.assertTrue(page.is_visible('#sample'))
            healthy()
            browser.close()
