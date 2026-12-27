import subprocess
import unittest
from pathlib import Path

from builder.planner import generate, plan


class Arena(unittest.TestCase):
    def test_combat(self):
        subprocess.run(['node',str(Path(__file__).with_name('horde.cjs'))],
                       check=True,timeout=30)

    def test_intent(self):
        self.assertEqual(plan(generate('적 떼와 싸우는 무쌍 게임'))['mode'],'arena')

    def test_browser_replay(self):
        import os
        import tempfile
        from builder.__main__ import loop
        if os.getenv('REQUIRE_WEBGL') != '1':
            self.skipTest('set REQUIRE_WEBGL=1 for Chromium')
        with tempfile.TemporaryDirectory() as tmp:
            result = loop(generate('무쌍 서바이벌'), Path(tmp), 'browser')
            self.assertEqual(result['decision'], 'pass', result)
