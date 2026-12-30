import os
import subprocess
import unittest

from builder.asset_studio import ROOT, studio


class AssetStudio(unittest.TestCase):
    def test_generated_page(self):
        html = studio()
        self.assertEqual(html, (ROOT / 'examples/asset-studio.html').read_text(encoding='utf8'))
        self.assertNotIn('const spoke=', html)
        script = html.split('<script>')[1].split('</script>')[0]
        subprocess.run(['node', '--check'], input=script, text=True, check=True)

    def test_registry(self):
        code = '\n'.join((ROOT / 'game' / f).read_text(encoding='utf8')
                         for f in ('assets.js', 'asset-registry.js', 'materials.js'))
        subprocess.run(['node'], input=code + """
            const assert=require('node:assert/strict')
            const catalog=assetRegistry(drafts,{basalt})
            const asset=catalog.select('basalt')
            for(const query of ['현무암','BASALT','바위','rock'])
              assert.deepEqual(catalog.search(query),[asset])
            assert.throws(()=>catalog.select('unknown'),/unknown/)
            assert.throws(()=>assetRegistry(drafts,{}),/메시 참조 누락.*basalt/)
            assert.throws(()=>assetRegistry([...drafts,...drafts],{basalt}),/중복/)
            const [v,f]=basalt
            assert.throws(()=>assetRegistry(drafts,{basalt:[v,[[0,1,v.length]]]}),/정점 참조/)
            assert.throws(()=>assetRegistry(drafts,{basalt:[v,[[0,0,1]]]}),/퇴화/)
            assert.throws(()=>assetRegistry(drafts,{basalt:[[[NaN,0,0]],f]}),/잘못된 정점/)
            const original=[]
            outcrop((a,b,c)=>original.push(a,b,c),0,0,0,1,1,0,null)
            assert.deepEqual(original,asset.faces.flatMap(t=>t.map(i=>asset.vertices[i])))
        """, text=True, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'set REQUIRE_WEBGL=1 for Chromium')
    def test_comparison(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={'width': 1120, 'height': 800}, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.route('**/*', lambda route: route.abort())
            page.set_content(studio())
            self.assertEqual(page.get_attribute('body', 'data-ready'), 'true', errors)
            self.assertEqual(page.inner_text('#vertices'), '98')
            self.assertEqual(page.inner_text('#faces'), '192')
            page.fill('#search', '없는 항목')
            self.assertEqual(page.inner_text('#results'), '검색 결과 없음')
            page.fill('#search', '현무암')
            page.tap('#results button')

            def frame():
                self.assertTrue(page.evaluate("el('candidate').toDataURL()===el('legacy').toDataURL()"))
                return page.evaluate("el('candidate').toDataURL()")

            baseline = frame()
            page.select_option('#light', '1')
            lit = frame()
            self.assertNotEqual(lit, baseline)
            page.check('#wire')
            wired = frame()
            self.assertNotEqual(wired, lit)
            page.fill('#zoom', '120')
            enlarged = frame()
            self.assertNotEqual(enlarged, wired)
            page.hover('#legacy')
            page.mouse.down()
            page.mouse.move(250, 120, steps=4)
            page.mouse.up()
            self.assertNotEqual(frame(), enlarged)
            with page.expect_download() as download:
                page.click('#capture')
            self.assertEqual(download.value.suggested_filename, 'basalt-comparison.png')
            self.assertEqual(frame(), baseline)
            for w, h in [(390, 844), (844, 390)]:
                page.set_viewport_size({'width': w, 'height': h})
                page.tap('#reset')
                self.assertTrue(page.evaluate('document.body.scrollWidth<=innerWidth'))
            self.assertTrue(page.evaluate("""[...document.querySelectorAll('canvas')]
                .every(c=>c.getContext('webgl2').getError()===0)"""))
            self.assertEqual(errors, [])
            browser.close()
