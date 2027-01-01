"""Exercise the shared chest without modifying expedition state."""
import os
import subprocess
import unittest

from builder.assembly import ROOT


class Chest(unittest.TestCase):
    def test_hinge(self):
        code = (ROOT/'game/studio-chest.js').read_text(encoding='utf8')
        subprocess.run(['node'], input=code + """
          const assert=require('node:assert/strict')
          const m=createChestMesh()
          assert.deepEqual(new Set(m.parts.map(p=>p[0])),new Set([0,1,2,3]))
          for(const a of [m.parts,m.normals,m.uvs]){
            assert.equal(a.length,m.vertices.length)
            assert(a.flat().every(Number.isFinite))
          }
          for(const [a,b,c] of m.faces){
            assert.deepEqual(m.parts[a],m.parts[b])
            assert.deepEqual(m.parts[a],m.parts[c])
            const d=[b,c].map(i=>m.vertices[i].map((v,k)=>v-m.vertices[a][k]))
            const [[x,y,z],[r,s,t]]=d
            assert([y*t-z*s,z*r-x*t,x*s-y*r].reduce((v,k,i)=>v+k*m.normals[a][i],0)>0)
          }
          const top=[0,.81,0],back=[0,.76,-1.12]
          assert(m.contains(top,0)&&!m.contains(top,1))
          assert(m.contains(back,1)&&!m.contains(back,0))
          for(const t of [0,.22,.5,.83,1]){
            const [,y,z]=m.hinge,c=Math.cos(m.angle(t)),s=Math.sin(m.angle(t))
            assert(m.contains([0,y+c*(top[1]-y)+s*z,z+s*(top[1]-y)-c*z],t))
            assert(m.contains([0,-.3,0],t)&&m.contains([.85,0,0],t))
            assert(!m.contains([0,0,0],t))
          }
        """, text=True, check=True, timeout=15)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
    def test_studio_and_camp(self):
        from playwright.sync_api import sync_playwright
        out = ROOT/'runs/chest'
        out.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            p = browser.new_page(viewport={'width': 1180, 'height': 850})
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto((ROOT/'examples/asset-studio.html').as_uri()+'#chest')
            self.assertTrue(p.is_visible('#chestTools'), errors)
            p.locator('#views').screenshot(path=out/'comparison.png')
            same = "el('legacy').toDataURL()===el('candidate').toDataURL()"
            self.assertFalse(p.evaluate(same))
            p.fill('#wear', '0')
            p.click('#lidToggle')
            p.wait_for_function("el('lidToggle').textContent==='뚜껑 열기'")
            self.assertTrue(p.evaluate(same))
            self.assertIn('충돌', p.inner_text('#finishHint'))
            p.fill('#lid', '50')
            self.assertFalse(p.evaluate(same))
            for mode in ('1', '2'):
                p.select_option('#chestPass', mode)
                p.locator('#views').screenshot(path=out/f'pass{mode}.png')
            p.click('#lidToggle')
            p.wait_for_function("el('lidToggle').textContent==='뚜껑 닫기'")
            self.assertIn('비어 있음', p.inner_text('#finishHint'))
            with p.expect_download() as saved:
                p.click('#capture')
            self.assertEqual(saved.value.suggested_filename, 'chest-comparison.png')
            p.click('#results button:has-text("wood")')
            p.click('#assembled')
            p.fill('#search', '금고')
            p.click('#results button')
            for w, h in ((390, 844), (844, 390)):
                p.set_viewport_size({'width': w, 'height': h})
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            self.assertTrue(p.evaluate("['candidate','legacy'].every(id=>el(id).getContext('webgl2').getError()===0)"))
            p.goto((ROOT/'examples/moonfall/index.html').as_uri()+'#test')
            p.click('#companyAction')
            p.wait_for_selector('#vault')
            state = 'JSON.stringify([game.data.army,game.data.time,game.data.score,game.data.units])'
            before = p.evaluate(state)
            p.click('#vault strong')
            p.wait_for_selector('#vaultView[data-open="1"]')
            p.set_viewport_size({'width': 390, 'height': 844})
            p.screenshot(path=out/'camp.png')
            p.click('[data-do=lid]')
            p.wait_for_selector('#vaultView[data-open="0"]')
            p.click('[data-do=tab1]')
            self.assertFalse(p.is_visible('#vaultView'))
            self.assertEqual(before, p.evaluate(state))
            p.click('#vault')
            p.click('#depart')
            self.assertFalse(p.is_visible('#camp'))
            self.assertEqual(errors, [])
            browser.close()
