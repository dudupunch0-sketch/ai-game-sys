"""Check the roof shot in both aspect ratios, including saved camera isolation."""
import os
import unittest
from pathlib import Path
from playwright.sync_api import sync_playwright


@unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
class Composition(unittest.TestCase):
    def test_restore(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url)
            page.evaluate("""() => {
                localStorage.setItem('crosswalk.track.v1','keep')
                localStorage.setItem('composition.rooftop.v1','{"subject":"bad"}')
            }""")
            page.reload()
            page.wait_for_selector('#info:not(:empty)')
            self.assertTrue(page.is_disabled('#restore'))

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("""() => {
                  const canvas=document.querySelector('canvas')
                  const points=Array.from(document.querySelectorAll('#markers span'),
                    s=>[parseFloat(s.style.left),parseFloat(s.style.top)])
                  return [points,canvas.toDataURL()]
                }""")

            for width,height in [(1150,760),(390,844),(320,720)]:
                page.set_viewport_size(dict(width=width,height=height))
                page.click('#reset')
                page.check('#points')
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                start, pixels = capture()
                self.assertTrue(all(0<n<100 for xy in start for n in xy))
                page.select_option('#focus','gaze')
                page.locator('#distance').press('ArrowRight')
                page.locator('canvas').press('ArrowRight')
                page.click('#save')
                points, saved = capture()
                self.assertNotEqual(start, points)
                self.assertNotEqual(pixels, saved)
                rect = page.locator('canvas').bounding_box()
                x,y = rect['x']+130,rect['y']+110
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x+75,y+50,steps=3)
                page.mouse.up()
                moved, _ = capture()
                for initial, changed in zip(points,moved):
                    self.assertNotEqual(initial,changed)
                page.click('#restore')
                self.assertEqual([points,saved] == capture(), True)
                page.click('#reset')
                self.assertEqual([start,pixels] == capture(), True)
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertEqual(page.input_value('#focus'),'gaze')
                self.assertEqual([points,saved] == capture(), True)
                self.assertEqual(page.evaluate("localStorage.getItem('crosswalk.track.v1')"),'keep')
            self.assertFalse(errors,errors)
            browser.close()

    def test_shot_angles(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url+'#angles')
            page.wait_for_selector('#sheet img[src]')
            page.wait_for_function("Array.from(document.images).every(i=>i.naturalWidth>0)")
            self.assertEqual(page.locator('#sheet button').count(), 4)
            self.assertTrue(page.is_disabled('#save'))
            page.keyboard.press('Escape')
            page.check('#points')

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("""() => ({
                  points:Array.from(document.querySelectorAll('#markers span'),
                    s=>[parseFloat(s.style.left),parseFloat(s.style.top)]),
                  png:document.querySelector('canvas').toDataURL()
                })""")

            for width,height in [(1150,790),(390,844)]:
                page.set_viewport_size(dict(width=width,height=height))
                shots = {}
                for name in ('eye','high','low','dutch'):
                    page.click('#shot-'+name)
                    shots[name] = capture()
                    self.assertTrue(all(0<n<100 for point in shots[name]['points'] for n in point))
                    if name=='eye':
                        self.assertIn('높이 1.60 m',page.inner_text('#info'))
                self.assertEqual(len({s['png'] for s in shots.values()}),4)
                self.assertNotEqual(shots['dutch']['points'],shots['eye']['points'])
                page.click('#save')
                page.click('#compare')
                page.click('#sheet button:first-child')
                self.assertTrue(shots['eye']==capture())
                page.click('#restore')
                self.assertTrue(shots['dutch']==capture())
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertTrue(shots['dutch']==capture())
                page.check('#points')
            # Camera snapshots saved before the addition of roll are still accepted.
            page.evaluate("""() => {
              const key='composition.rooftop.v1',v=JSON.parse(localStorage.getItem(key))
              delete v.roll
              localStorage.setItem(key,JSON.stringify(v))
            }""")
            page.reload()
            page.wait_for_selector('#info:not(:empty)')
            self.assertTrue(shots['eye']==capture())
            self.assertFalse(errors,errors)
            browser.close()

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_perspective_guides(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url)
            page.wait_for_selector('#info:not(:empty)')

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("""() => ({
                  points:Array.from(document.querySelectorAll('#markers span'),
                    s=>[parseFloat(s.style.left),parseFloat(s.style.top)]),
                  png:document.querySelector('canvas').toDataURL(),
                  mini:document.querySelector('[data-mini-triangle]')?.getAttribute('points')||'',
                  vpHead:document.querySelector('.vp-head')?.textContent||'',
                  vpCount:document.querySelectorAll('#guides-layer [data-vp]').length,
                  lineCount:document.querySelectorAll('#guides-layer [data-axis]').length,
                  guidesHidden:document.getElementById('guides-layer').hasAttribute('hidden')
                })""")

            for width,height in [(1150,760),(390,844),(320,720)]:
                page.set_viewport_size(dict(width=width,height=height))
                page.click('#shot-high')
                page.check('#points')
                page.uncheck('#guides')
                off = capture()
                self.assertTrue(off['guidesHidden'])
                page.check('#guides')
                on = capture()
                self.assertFalse(on['guidesHidden'])
                self.assertEqual(off['png'], on['png'])
                self.assertEqual(off['points'], on['points'])
                self.assertEqual(on['vpCount'], 3)
                self.assertGreater(on['lineCount'], 8)
                self.assertIn('3점 투시', on['vpHead'])
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))

                # Tilting rotates the 3-point VP triangle
                page.locator('#tilt').fill('-22')
                page.locator('#tilt').dispatch_event('input')
                tilted = capture()
                self.assertIn('기울어짐', tilted['vpHead'])
                if width >= 420:
                    self.assertNotEqual(on['mini'], tilted['mini'])
                    self.assertTrue(bool(tilted['mini']))

                # Shifting moves the hero left and right while keeping roll and guides intact
                page.click('[data-shift="-0.17"]')
                left = capture()
                self.assertLess(left['points'][0][0], on['points'][0][0] - 12)
                self.assertIn('좌 17%', page.inner_text('#info'))
                page.click('[data-shift="0.17"]')
                right = capture()
                self.assertGreater(right['points'][0][0], on['points'][0][0] + 12)

                # Turning guides off keeps camera angle & shifted framing unchanged
                page.uncheck('#guides')
                after_off = capture()
                self.assertTrue(after_off['guidesHidden'])
                self.assertEqual(right['png'], after_off['png'])
                self.assertEqual(right['points'], after_off['points'])

                # Save & restore preserves both tilt and framing shift
                page.click('#save')
                page.click('#reset')
                reset = capture()
                self.assertNotEqual(reset['png'], right['png'])
                page.click('#restore')
                self.assertEqual(capture()['png'], right['png'])
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertEqual(capture()['png'], right['png'])

            # Pre-roll & pre-shift snapshots still load cleanly
            page.evaluate("""() => {
              const key='composition.rooftop.v1',v=JSON.parse(localStorage.getItem(key))
              delete v.roll; delete v.shift
              localStorage.setItem(key,JSON.stringify(v))
            }""")
            page.reload()
            page.wait_for_selector('#info:not(:empty)')
            self.assertEqual(page.input_value('#tilt'), '0')
            self.assertEqual(page.input_value('#shift'), '0')
            self.assertFalse(errors,errors)
            browser.close()


    def test_lens_comparison(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            for w,h in [(1150,830),(390,844)]:
                page.set_viewport_size(dict(width=w,height=h))
                page.goto(url+f'?width={w}#lens')
                page.wait_for_selector('#sheet small')
                notes = page.locator('#sheet small').all_text_contents()
                ratios = [int(n.split()[-1].rstrip('%')) for n in notes]
                self.assertEqual(ratios[0],ratios[1])
                self.assertGreater(ratios[2],ratios[0])
                self.assertLess(ratios[3],ratios[0])
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                shots = []
                for i in range(4):
                    if i:
                        page.click('#lenses')
                        page.wait_for_selector('#sheet small')
                    page.locator('#sheet button').nth(i).click()
                    page.wait_for_function("document.querySelector('#info').textContent.includes('화각')")
                    page.evaluate("new Promise(ok=>requestAnimationFrame(()=>ok(true)))")
                    self.assertTrue(page.evaluate("""Array.from(document.querySelectorAll('#markers span'))
                        .every(s=>[s.style.left,s.style.top].every(x=>parseFloat(x)>0&&parseFloat(x)<100))"""))
                    page.click('#save')
                    shots.append(page.evaluate("JSON.parse(localStorage.getItem('composition.rooftop.v1'))"))
                self.assertEqual(shots[0]['radius'],shots[1]['radius'])
                self.assertAlmostEqual(shots[2]['zoom']/shots[2]['radius'],shots[3]['zoom']/shots[3]['radius'])
                before = page.inner_text('#info')
                page.reload()
                page.wait_for_selector('#info:not(:empty)')
                self.assertEqual(before,page.inner_text('#info'))
                page.click('#lenses')
                page.click('#compare')
                page.wait_for_selector('#sheet small',state='detached')
                page.keyboard.press('Escape')
                self.assertEqual(before,page.inner_text('#info'))
            self.assertFalse(errors,errors)
            browser.close()


    def test_curve_study(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("document.querySelector('canvas').toDataURL()")

            for w,h in [(960,720),(390,844)]:
                page.set_viewport_size(dict(width=w,height=h))
                page.goto(url+f'?w={w}')
                page.click('#shot-dutch')
                page.check('#guides')
                page.click('#save')
                saved = page.evaluate("localStorage.getItem('composition.rooftop.v1')")
                before = capture()
                page.click('#curves')
                views = {}
                for mode in ('flat','fish','panini','flat'):
                    page.click(f'[data-curve="{mode}"]')
                    page.wait_for_selector(f'[data-curve="{mode}"][aria-pressed=true]')
                    image = capture()
                    if mode in views:
                        self.assertTrue(image==views[mode])
                    views[mode] = image
                    bend = page.evaluate("""() => {
                      const p=document.querySelector('#ridge polyline').points
                      const a=p[0],b=p[p.length-1],m=p[Math.floor(p.length/2)]
                      return Math.abs((b.x-a.x)*(m.y-a.y)-(b.y-a.y)*(m.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y)
                    }""")
                    self.assertTrue(page.evaluate("""() => {
                      const p=document.querySelector("#ridge polyline").points
                      return p[p.length-1].y < document.querySelector("canvas").height
                    }"""))
                    if mode=='flat':
                        self.assertLess(bend,.01)
                    else:
                        self.assertGreater(bend,1)
                    self.assertEqual(page.evaluate("document.querySelector('canvas').getContext('webgl2').getError()"),0)
                self.assertEqual(len(set(views.values())),3)
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                page.uncheck('#trace')
                self.assertTrue(page.is_hidden('#ridge'))
                if w>700:
                    page.keyboard.press('Escape')
                else:
                    page.click('#curves')
                self.assertTrue(before==capture())
                self.assertTrue(page.is_visible('#vp-panel'))
                self.assertEqual(page.evaluate("localStorage.getItem('composition.rooftop.v1')"),saved)
            self.assertFalse(errors,errors)
            browser.close()


    def test_thrust_study(self):
        url = (Path(__file__).resolve().parents[1]/'examples/composition-lab.html').as_uri()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('COMPOSITION_CHROMIUM'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))

            def capture():
                page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
                return page.evaluate("document.querySelector('canvas').toDataURL()")

            for w,h in [(1120,760),(390,844)]:
                page.set_viewport_size(dict(width=w,height=h))
                page.goto(url+f'?width={w}#thrust')
                page.wait_for_selector('#thrust-note:not(:empty)')
                page.keyboard.press('Escape')
                page.click('#shot-dutch')
                page.check('#guides')
                page.click('#save')
                saved = page.evaluate("localStorage.getItem('composition.rooftop.v1')")
                before = capture()
                page.click('#thrust')
                page.check('#bones')
                for direction,expected in [('side',('두 눈 보임','두 눈 보임')),
                                            ('front',('한쪽 눈 가림','두 눈 가림'))]:
                    page.click(f'label:has(input[value="{direction}"])')
                    shots = []
                    for mode,label in zip(('natural','bold'),expected):
                        page.click(f'label:has(input[value="{mode}"])')
                        pixels = capture()
                        note = page.inner_text('#thrust-note')
                        self.assertTrue(note.startswith(label),note)
                        width = int(note.split('손 너비 ')[1].split('%')[0])
                        joints = page.locator('#joints polyline').first.get_attribute('points')
                        self.assertEqual(len(joints.split()),5)
                        shots.append((width,joints,pixels))
                    self.assertGreater(shots[1][0],shots[0][0])
                    self.assertEqual(shots[0][1],shots[1][1])
                    self.assertTrue(shots[0][2]!=shots[1][2])
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                page.click('#curves')
                page.wait_for_selector('#curve-buttons img')
                self.assertTrue(page.is_hidden('#joints'))
                page.click('#curves')
                self.assertTrue(before==capture())
                self.assertTrue(page.is_visible('#vp-panel'))
                self.assertEqual(page.evaluate("localStorage.getItem('composition.rooftop.v1')"),saved)
            self.assertFalse(errors,errors)
            browser.close()


class ThrustGeometry(unittest.TestCase):
    def test_anchor_invariance(self):
        import subprocess
        script = """
        const assert=require('node:assert/strict')
        const noop=()=>{}
        const mesh={tri:noop,quad:noop,rod:noop,ball:noop,box:noop}
        const base=roofWarrior(mesh,true),bold=roofWarrior(mesh,'bold')
        for(const k of ['shoulder','elbow','grip','guard','tip','eye','otherEye']){
          assert.equal(base[k].length,3)
          assert.deepEqual(base[k],bold[k])
        }
        assert.notDeepEqual(base.guardL,bold.guardL)
        assert.notDeepEqual(base.gripL,bold.gripL)
        """
        root=Path(__file__).resolve().parents[1]
        subprocess.run(['node'],input=(root/'game/roof-warrior.js').read_text()+script,
                       cwd=root,text=True,check=True)


class PerspectiveMath(unittest.TestCase):
    def test_perspective_modes_and_shift(self):
        import json
        import subprocess
        script = """
        const {perspectiveMath} = require('./game/perspective.js');
        const m = perspectiveMath();
        const w = 1150, h = 760;
        const one = m.guides({pos:[0,1,-4],yaw:0,pitch:0,roll:0}, w, h);
        const two = m.guides({pos:[1.6,1,-4],yaw:-0.39,pitch:0,roll:0}, w, h);
        const eye = m.guides({pos:[1.6,1.6,-3],yaw:-0.39,pitch:-0.16,roll:0}, w, h);
        const dutch = m.guides({pos:[1.6,1.6,-3],yaw:-0.39,pitch:-0.16,roll:-0.3}, w, h);
        const steep = m.guides({pos:[1.6,3.1,-3],yaw:-0.39,pitch:-0.56,roll:0}, w, h);
        const shifted = m.guides({pos:[1.6,3.1,-3],yaw:-0.39,pitch:-0.56,roll:-0.3,shift:-0.17}, w, h);
        const axes = m.basis({yaw:-0.39,pitch:-0.56,roll:-0.3});
        const p0 = m.project([0,1.6,0],[1.6,3.1,-3],axes,m.lens(w,h,0));
        const p1 = m.project([0,1.6,0],[1.6,3.1,-3],axes,m.lens(w,h,-0.17));
        console.log(JSON.stringify({
          oneMode: one.mode,
          oneParallel: one.vps.filter(v=>v.state==='parallel').map(v=>v.axis),
          twoMode: two.mode,
          twoParallel: two.vps.filter(v=>v.state==='parallel').map(v=>v.axis),
          steepMode: steep.mode,
          steepTilted: steep.tilted,
          steepHorizonNull: steep.horizon === null,
          steepOutside: steep.vps.filter(v=>v.state==='outside').every(v=>v.edge.x>=0&&v.edge.x<=w&&v.edge.y>=0&&v.edge.y<=h),
          steepLines: steep.lines.length,
          dutchFlag: dutch.tilted,
          horizonDelta: Math.abs(dutch.horizon[1]-dutch.horizon[3]) - Math.abs(eye.horizon[1]-eye.horizon[3]),
          shiftMode: shifted.mode,
          shiftDx: p1[0]-p0[0],
          shiftDy: p1[1]-p0[1],
          expectedDx: -0.17*w,
          shiftedFinite: shifted.vps.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y))
        }));
        """
        root = Path(__file__).resolve().parents[1]
        out = subprocess.check_output(['node', '-e', script], cwd=root, text=True)
        res = json.loads(out)
        self.assertEqual(res['oneMode'], '1점 투시')
        self.assertEqual(res['oneParallel'], ['X', 'Y'])
        self.assertEqual(res['twoMode'], '2점 투시')
        self.assertEqual(res['twoParallel'], ['Y'])
        self.assertEqual(res['steepMode'], '3점 투시')
        self.assertFalse(res['steepTilted'])
        self.assertTrue(res['steepHorizonNull'])
        self.assertTrue(res['steepOutside'])
        self.assertGreater(res['steepLines'], 8)
        self.assertTrue(res['dutchFlag'])
        self.assertGreater(res['horizonDelta'], 50)
        self.assertEqual(res['shiftMode'], '3점 투시')
        self.assertAlmostEqual(res['shiftDx'], res['expectedDx'], places=6)
        self.assertAlmostEqual(res['shiftDy'], 0, places=6)
        self.assertTrue(res['shiftedFinite'])


