"""Check seam topology and material isolation in the offline asset studio."""
import base64
import io
import os
import subprocess
import unittest

from PIL import Image, ImageChops, ImageStat
from builder.assembly import ROOT


class Drum(unittest.TestCase):
    def test_mesh(self):
        js = (ROOT/'game/studio-drum.js').read_text(encoding='utf8')
        subprocess.run(['node'], input=js + """
          const assert=require('node:assert/strict')
          const {vertices,faces,uvs,normals}=drumMesh
          const wrap=new Map()
          let pairs=0
          for(const [i,[u,v]] of uvs.entries()){
            assert(u>=0 && u<=1 && v>=0 && v<=1)
            assert(Math.abs(Math.hypot(...normals[i])-1)<1e-6)
            if(u===0)wrap.set(vertices[i].join(),normals[i])
            if(u===1){
              assert.deepEqual(wrap.get(vertices[i].join()),normals[i])
              pairs++
            }
          }
          assert(pairs>0 && pairs===wrap.size)
          for(const face of faces){
            const us=face.map(i=>uvs[i][0])
            assert(Math.max(...us)-Math.min(...us)<=.5)
            const [a,b,c]=face.map(i=>vertices[i])
            const [x,y,z]=b.map((v,i)=>v-a[i]),[r,s,t]=c.map((v,i)=>v-a[i])
            const cross=[y*t-z*s,z*r-x*t,x*s-y*r]
            const dot=i=>cross.reduce((sum,v,k)=>sum+v*normals[i][k],0)
            assert(face.reduce((sum,i)=>sum+dot(i),0)>0)
          }
        """, text=True, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
    def test_materials(self):
        from playwright.sync_api import sync_playwright
        folder = ROOT/'runs/drum'
        folder.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto((ROOT/'examples/asset-studio.html').as_uri()+'#drum')

            def frame(selector='#candidate'):
                data = page.eval_on_selector(selector, 'c=>c.toDataURL().split(",")[1]')
                return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')

            def delta(a, b):
                return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean)

            self.assertTrue(page.is_visible('#metal'), errors)
            page.locator('#views').screenshot(path=folder/'finish.png')
            original = frame('#legacy')
            aged = frame()
            page.fill('#rough', '65')
            page.fill('#wear', '0')
            self.assertEqual(delta(original, frame()), 0)
            page.fill('#wear', '75')
            self.assertGreater(delta(original, frame()), 1)
            page.fill('#rough', '35')
            self.assertEqual(delta(aged, frame()), 0)
            page.fill('#metal', '0')
            self.assertGreater(delta(aged, frame()), .1)
            page.select_option('#drumPass', '1')
            self.assertIsNone(frame().getbbox())
            page.fill('#metal', '100')
            self.assertIsNotNone(frame().getbbox())
            page.locator('#views').screenshot(path=folder/'metal.png')
            page.select_option('#drumPass', '2')
            rough = frame()
            page.fill('#rough', '95')
            self.assertGreater(delta(rough, frame()), 10)
            page.select_option('#drumPass', '3')
            grid = frame()
            page.check('#seam')
            self.assertEqual(delta(grid, frame()), 0)
            self.assertGreater(delta(grid, frame('#legacy')), 1)
            page.locator('#views').screenshot(path=folder/'seam.png')
            page.select_option('#drumPass', '0')
            page.fill('#rough', '35')
            self.assertEqual(delta(aged, frame()), 0)
            self.assertGreater(delta(aged, frame('#legacy')), .05)
            with page.expect_download() as download:
                page.click('#capture')
            self.assertEqual(download.value.suggested_filename, 'drum-comparison.png')
            with Image.open(download.value.path()) as png:
                left = png.crop((0, 0, 720, 64))
                right = png.crop((720, 0, 1440, 64))
                self.assertGreater(delta(left, right), 0)
            for w, h in [(390, 844), (844, 390)]:
                page.set_viewport_size({'width': w, 'height': h})
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            for name in ('wood', 'rock', 'basalt', 'brick', 'drum'):
                page.click(f'#results button:has-text("{name}")')
                self.assertEqual(page.is_visible('#metal'), name == 'drum')
            self.assertEqual(delta(aged, frame()), 0)
            self.assertTrue(page.evaluate("['candidate','legacy'].every(id=>el(id).getContext('webgl2').getError()===0)"))
            self.assertEqual(errors, [])
            browser.close()
