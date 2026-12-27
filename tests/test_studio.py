import os
import unittest

from builder.studio import build, output


class Studio(unittest.TestCase):
    def test_bundle(self):
        self.assertEqual(build(), output.read_text(encoding='utf8'))

    @unittest.skipUnless(os.getenv('REQUIRE_WEBGL') == '1', 'Chromium required')
    def test_camera(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(output.as_uri())
            page.wait_for_function('typeof camera !== "undefined" && !dirty')
            page.click('#driver')
            pose = 'camera.pose(t)'
            original = page.evaluate(pose)
            page.click('#pin')
            page.evaluate('t=2;draw()')
            self.assertEqual(original, page.evaluate(pose))
            page.click('#pin')
            self.assertNotEqual(original, page.evaluate(pose))
            page.click('#kid')
            page.click('#orbit')
            page.click('#near')
            self.assertLess(page.evaluate('camera.state.radius'), 5.4)
            page.click('#arc')
            self.assertTrue(page.evaluate('camera.state.arc'))
            current = page.evaluate(pose)
            page.click('#free')
            self.assertEqual(current, page.evaluate(pose))
            page.keyboard.down('w')
            page.wait_for_timeout(250)
            page.keyboard.up('w')
            self.assertNotEqual(current, page.evaluate(pose))
            page.click('#story')
            page.wait_for_function('t > .1')
            page.click('#reset')
            self.assertEqual(page.evaluate('t'), 0)
            for w,h in [(390,844),(844,390)]:
                page.set_viewport_size({'width':w,'height':h})
                page.click('#kid')
                page.click('#orbit')
                self.assertTrue(page.evaluate('document.body.scrollWidth <= innerWidth'))
            self.assertFalse(errors)
            browser.close()
