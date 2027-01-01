import sys
import unittest
from types import ModuleType
from unittest.mock import MagicMock, patch

from tools.ci_environment import browser


class CIEnvironment(unittest.TestCase):
    def setUp(self):
        factory = MagicMock()
        package = ModuleType('playwright')
        package.__path__ = []
        api = ModuleType('playwright.sync_api')
        api.sync_playwright = factory
        self.patch = patch.dict(sys.modules, {'playwright': package, 'playwright.sync_api': api})
        self.patch.start()
        self.addCleanup(self.patch.stop)
        self.playwright = factory.return_value.__enter__.return_value
        self.instance = self.playwright.chromium.launch.return_value.__enter__.return_value
        self.instance.version = 'test'
        self.page = self.instance.new_page.return_value

    def test_browser_pass(self):
        self.page.evaluate.return_value = True
        browser()
        self.page.evaluate.assert_called_once()

    def test_browser_webgl_failure(self):
        self.page.evaluate.return_value = False
        with self.assertRaisesRegex(RuntimeError, 'WebGL2'):
            browser()

    def test_browser_launch_failure(self):
        self.playwright.chromium.launch.side_effect = RuntimeError('missing Chromium')
        with self.assertRaisesRegex(RuntimeError, 'missing Chromium'):
            browser()
