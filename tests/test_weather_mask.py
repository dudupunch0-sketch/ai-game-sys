"""Round trip saved maps through the production studio on a real GL context."""
import base64
import io
import os
import subprocess
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


class WeatherMask(unittest.TestCase):
    def test_padding(self):
        subprocess.run(['node', 'tests/weather-mask.cjs'], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_roundtrip(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            p = browser.new_page(viewport={'width': 1200, 'height': 900})
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto((ROOT/'examples/asset-studio.html').as_uri()+'#drum')
            p.click('#atlasTools summary')

            def save(channel):
                p.select_option('#mask', channel)
                with p.expect_download() as download:
                    p.click('#saveMask')
                return download.value.path().read_bytes()

            def apply(channel, name, data, expected='오른쪽에 적용'):
                p.select_option('#mask', channel)
                p.eval_on_selector('#atlasStatus', "el=>el.textContent=''")
                p.set_input_files('#maskFile', dict(name=name, mimeType='image/png', buffer=data))
                p.wait_for_function("()=>el('atlasStatus').textContent!==''", timeout=10000)
                self.assertIn(expected, p.inner_text('#atlasStatus'))

            def frame():
                data = p.eval_on_selector('#candidate', 'c=>c.toDataURL().split(",")[1]')
                return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')

            p.fill('#wear', '100')
            chip, rust = save('5'), save('6')
            p.fill('#wear', '0')
            clean = frame()
            apply('5', 'chip.png', chip)
            exposed = frame()
            self.assertTrue(ImageChops.difference(clean, exposed).getbbox())
            apply('6', 'rust.png', rust)
            aged = frame()
            self.assertGreater(sum(ImageStat.Stat(ImageChops.difference(exposed, aged)).mean), 1)
            self.assertIn('chip.png', p.inner_text('#maskInfo'))
            self.assertIn('rust.png', p.inner_text('#maskInfo'))
            folder = ROOT/'runs/weather-mask'
            folder.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=folder/'applied.jpg', full_page=True, quality=86)
            apply('6', 'bad.png', b'broken', 'PNG')
            self.assertEqual(frame().tobytes(), aged.tobytes())
            p.click('#clearMask')
            self.assertEqual(frame().tobytes(), exposed.tobytes())
            p.select_option('#mask', '5')
            p.click('#clearMask')
            self.assertEqual(frame().tobytes(), clean.tobytes())

            # A solid white rust mask must cover all metal even at min zoom.
            source = Image.open(io.BytesIO(rust)).convert('RGBA')
            white = Image.new('RGBA', source.size, 'white')
            white.putalpha(source.getchannel('A'))
            blob = io.BytesIO()
            white.save(blob, format='PNG')
            apply('6', 'white.png', blob.getvalue())
            p.fill('#zoom', '60')
            p.select_option('#drumPass', '1')
            peak = p.evaluate("""()=>{
              const c=el('candidate'), gl=c.getContext('webgl2')
              const pixels=new Uint8Array(c.width*c.height*4)
              gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
              let max=0,count=0
              for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255){
                max=Math.max(max,pixels[i]);count++
              }
              return [count,max,gl.getError()]
            }""")
            self.assertGreater(peak[0], 1000)
            self.assertEqual(peak[1:], [0, 0])
            # Black caps border a white side chart. The visible midsection must
            # remain fully rusted while the metal fittings become visible again.
            white.paste((0, 0, 0, 255), (0, 0, 1024, 390))
            white.putalpha(source.getchannel('A'))
            blob = io.BytesIO()
            white.save(blob, format='PNG')
            apply('6', 'contrast.png', blob.getvalue())
            p.select_option('#drumPass', '1')
            contrast = frame().getchannel('R')
            self.assertGreater(contrast.getextrema()[1], 0)
            self.assertEqual(contrast.crop((0, 320, 720, 400)).getextrema()[1], 0)
            p.click('#resetUV')
            self.assertTrue(p.is_disabled('#clearMask'))
            self.assertNotIn('white.png', p.inner_text('#maskInfo'))
            p.set_viewport_size({'width': 390, 'height': 844})
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            self.assertEqual(errors, [])
            browser.close()
