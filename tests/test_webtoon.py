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
            page.goto(lab.as_uri()+'#code')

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
            page.wait_for_selector('#inkSource:enabled:checked', state='attached')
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
            self.assertTrue(page.is_checked('#inkSource'))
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

    def test_light_study(self):
        lab = Path(__file__).resolve().parents[1]/'examples/webtoon-light.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(lab.as_uri())
            page.wait_for_selector('#art:enabled',state='attached')
            self.assertEqual(page.input_value('#art'),'neon')
            frames = set()
            for mode in ('base','cel','mask'):
                page.click(f'[data-mode={mode}]')
                frames.update(page.eval_on_selector_all('.views canvas','cs=>cs.map(c=>c.toDataURL())'))
            self.assertEqual(len(frames),9)
            page.select_option('#art','code')
            page.uncheck('#face')
            for width in (1150,390,320):
                page.set_viewport_size(dict(width=width,height=820))
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            # Compare original-size pixels, including exact ink anchors and
            # the three opaque mask classes shared by the two new passes.
            result = page.evaluate("""() => {
              const render = mode=>{
                document.querySelector('[data-mode='+mode+']').click()
                return Array.from(document.querySelectorAll('.views canvas'),c=>
                  c.getContext('2d').getImageData(0,0,c.width,c.height).data)
              }
              const original=render('base'), cel=render('cel'), mask=render('mask')
              const rgb=(a,i)=>(a[i]<<16)+(a[i+1]<<8)+a[i+2]
              const palette=new Map([[0x5361c9,0xd68b88],[0x822d79,0xa35366],[0xffd375,0xffcb91]])
              return mask.map((pixels,j)=>{
                const counts=[0,0,0]
                let errors=0, changed=0
                for(let i=0;i<pixels.length;i+=4){
                  const value=rgb(pixels,i)
                  if(rgb(cel[j],i)!==rgb(original[j],i))changed++
                  if(!palette.has(value))continue
                  counts[[...palette.keys()].indexOf(value)]++
                  if(rgb(cel[j],i)!==palette.get(value))errors++
                }
                const point=(x,y)=>4*(800*y+x)
                const anchors=[[303,399],[420,380],[364,562],[520,678]]
                const same=anchors.every(([x,y])=>{
                  const i=point(x,y)
                  return [pixels,cel[j]].every(a=>rgb(a,i)===rgb(original[j],i))
                })
                return {counts,errors,changed,same,cheeks:[293,431].map(x=>cel[j][point(x,439)+1])}
              })
            }""")
            for row in result:
                self.assertTrue(row['same'],result)
                self.assertGreater(row['changed'],1000)
                self.assertGreater(min(row['counts']),50)
                self.assertEqual(row['errors'],0)
            self.assertGreater(result[0]['cheeks'][0],result[2]['cheeks'][0])
            self.assertGreater(result[2]['cheeks'][1],result[0]['cheeks'][1])
            page.locator('.views button').first.click()
            page.locator('#split').press('End')
            self.assertEqual(page.input_value('#split'),'100')
            with page.expect_download() as single:
                page.click('#save')
            expected=page.eval_on_selector('#selected','c=>c.toDataURL().split(",")[1]')
            self.assertTrue(single.value.path().read_bytes()==base64.b64decode(expected))
            page.keyboard.press('Escape')
            self.assertTrue(page.is_hidden('dialog'))
            with page.expect_download() as board:
                page.click('#export')
            import struct
            self.assertEqual(struct.unpack('>II',board.value.path().read_bytes()[16:24]),(1770,1930))
            self.assertFalse(errors,errors)
            browser.close()

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL')=='1','WebGL 2 required')
    def test_toon_drum(self):
        lab = Path(__file__).resolve().parents[1]/'examples/toon-lab.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            page.goto(lab.as_uri())
            self.assertTrue(page.is_enabled('#play'),page.inner_text('footer'))
            data=page.evaluate("""() => {
              const canvas=document.querySelectorAll('canvas')[1]
              const gl=canvas.getContext('webgl2')
              function pixels(angle,off){
                const slider=document.getElementById('angle')
                slider.value=angle
                if(off)document.getElementById(off).checked=false
                slider.dispatchEvent(new Event('input',{bubbles:true}))
                const bytes=new Uint8Array(canvas.width*canvas.height*4)
                gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
                if(off)document.getElementById(off).checked=true
                return bytes
              }
              const ref=pixels(0)
              function difference(b){
                let sum=0
                for(let i=0;i<b.length;i++)sum+=Math.abs(ref[i]-b[i])
                return sum/b.length
              }
              return {wrap:difference(pixels(360)),error:gl.getError(),
                near:[359,1].map(a=>difference(pixels(a))),
                far:[90,180,270].map(a=>difference(pixels(a))),
                effects:['outline','rim','hatch','cel'].map(id=>difference(pixels(0,id)))}
            }""")
            self.assertEqual(data['error'],0)
            self.assertEqual(data['wrap'],0)
            self.assertGreater(min(data['effects']),0)
            self.assertLess(max(data['near']),min(data['far']),data)
            page.click('#play')
            page.wait_for_function("document.getElementById('angle').value>0")
            page.click('#reset')
            self.assertEqual(page.input_value('#angle'),'0')
            page.set_viewport_size(dict(width=320,height=780))
            self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            browser.close()

    def test_turnaround(self):
        lab=Path(__file__).resolve().parents[1]/'examples/wolyoung.html'
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'))
            page=browser.new_page()
            page.goto(lab.as_uri())
            self.assertEqual(page.eval_on_selector_all('img','xs=>xs.map(x=>[x.naturalWidth,x.naturalHeight])'),
                             [[1536,1024],[1260,1024]]*3)
            for width in (320,390,1150):
                page.set_viewport_size(dict(width=width,height=810))
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            for value in ('50','100','0'):
                page.click(f'[data-mix="{value}"]')
                self.assertEqual(page.eval_on_selector_all('.model','xs=>xs.map(x=>+getComputedStyle(x).opacity)'),
                                 [int(value)/100]*3)
            page.check('#guides')
            self.assertEqual(page.locator('.lines i:visible').count(),15)
            browser.close()

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL')=='1','WebGL 2 required')
    def test_face_orbit(self):
        lab = Path(__file__).resolve().parents[1]/'examples/wolyoung-face.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            page.goto(lab.as_uri())
            page.wait_for_selector('#view[data-ready=true]')
            self.assertTrue(page.eval_on_selector('img','e=>e.naturalWidth>0'))

            def frame():
                return page.eval_on_selector('#view','e=>e.toDataURL()')

            initial = frame()
            frames = set()
            for angle in (0,35,90):
                page.click(f'[data-yaw="{angle}"]')
                self.assertEqual(page.input_value('#yaw'),str(angle))
                frames.add(frame())
            page.locator('#yaw').press('Home')
            frames.add(frame())
            self.assertEqual(len(frames),4)
            page.locator('#light').press('End')
            self.assertNotIn(frame(),frames)
            page.click('#reset')
            self.assertTrue(frame()==initial)
            self.assertEqual(page.eval_on_selector('#view',"e=>e.getContext('webgl2').getError()"),0)
            for width in (320,390,1150):
                page.set_viewport_size(dict(width=width,height=810))
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            browser.close()

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL')=='1','WebGL 2 required')
    def test_guard_orbit(self):
        lab = Path(__file__).resolve().parents[1]/'examples/wolyoung-guard.html'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('WEBTOON_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport=dict(width=390,height=844),is_mobile=True)
            page.goto(lab.as_uri())
            page.wait_for_selector('#view[data-ready=true]')
            canvas = page.locator('#view')
            def frame():
                return canvas.evaluate('e=>e.toDataURL()')
            initial = frame()
            page.locator('[data-frame]').nth(1).click()
            grip = frame()
            page.locator('#yaw').press('End')
            back = frame()
            page.locator('[data-frame]').nth(2).click()
            self.assertEqual(len({initial,grip,back,frame()}),4)
            page.click('#reset')
            self.assertTrue(frame()==initial)
            self.assertEqual(canvas.evaluate("e=>e.getContext('webgl2').getError()"),0)
            for width in (320,390,1150):
                page.set_viewport_size(dict(width=width,height=810))
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            browser.close()
