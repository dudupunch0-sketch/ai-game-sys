"""Exercise the actual standalone pages on a common origin, without a server."""
import os
import subprocess
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Presets(unittest.TestCase):
    def test_storage(self):
        subprocess.run(['node', 'tests/asset-presets.cjs'], cwd=ROOT, check=True)

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'WebGL 2 required')
    def test_reuse(self):
        site = 'https://assets.invalid/'
        studio = site+'examples/asset-studio.html'
        game = site+'examples/moonfall/index.html#test'

        def serve(route):
            path = (ROOT/route.request.url.removeprefix(site).split('#')[0]).resolve()
            if path.is_relative_to(ROOT) and path.is_file():
                route.fulfill(path=path)
            else:
                route.abort()

        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            p = browser.new_page(viewport={'width': 390, 'height': 844})
            p.route(site+'**', serve)
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            def field(key):
                return p.locator('[data-preset='+key+']')

            def save(rough):
                field('name').fill('오래된 철')
                p.fill('#rough', rough)
                p.fill('#wear', '100')
                field('save').click()
                result = field('pick').input_value()
                self.assertTrue(result, field('status').inner_text())
                return result

            def vault():
                p.click('#companyAction')
                p.click('#vault')
                p.wait_for_selector('#vaultView[data-open="1"]')

            p.goto(studio+'#chest')
            p.click('#presetTools summary')
            old = save('0')
            with p.expect_download() as data:
                field('export').click()
            exported = data.value.path().read_bytes()
            new = save('100')
            self.assertNotEqual(old, new)
            field('pick').select_option(old)
            field('load').click()
            self.assertEqual(p.input_value('#rough'), '0')
            p.goto(game)
            vault()
            self.assertEqual(field('pick').input_value(), '')
            initial = p.locator('#vaultView').screenshot()
            field('pick').select_option(old)
            field('load').click()
            self.assertNotEqual(initial, p.locator('#vaultView').screenshot())
            p.reload()
            vault()
            self.assertEqual(field('pick').input_value(), old)
            p.goto(studio+'#drum')
            p.click('#presetTools summary')
            field('file').set_input_files(dict(name='wrong.json', mimeType='application/json', buffer=exported))
            p.wait_for_function("document.querySelector('[data-preset=status]').textContent.includes('일치')")
            self.assertEqual(field('pick').locator('option').count(), 1)
            p.fill('#metal', '0')
            dull = save('100')
            shiny = save('0')
            p.fill('#metal', '100')
            steel = save('0')
            p.goto(site+'examples/toon-lab.html')
            def render(key):
                field('pick').select_option(key)
                field('load').click()
                return p.locator('canvas').nth(1).screenshot()
            a, b, c = map(render, (dull, shiny, steel))
            self.assertNotEqual(a, b)
            self.assertNotEqual(b, c)
            p.goto(studio+'#chest')
            p.click('#presetTools summary')
            field('pick').select_option(old)
            p.once('dialog', lambda dialog: dialog.accept())
            field('remove').click()
            self.assertEqual(field('pick').locator('option').count(), 2)
            p.goto(game)
            vault()
            self.assertEqual(field('pick').input_value(), '')
            field('file').set_input_files(dict(name='chest.json', mimeType='application/json', buffer=exported))
            p.wait_for_function("document.querySelector('[data-preset=pick]').value !== ''")
            self.assertNotIn(field('pick').input_value(), (old, new))
            self.assertEqual(errors, [])
            browser.close()
