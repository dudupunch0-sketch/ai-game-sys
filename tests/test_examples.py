"""Check the committed playable pages against the successful browser run."""
import json
import tempfile
import unittest
from pathlib import Path

from builder.runtime import ROOT, build


class PublishedGames(unittest.TestCase):
    def test_reproduce_examples(self):
        report = json.loads((ROOT/'docs/evidence/webgl.json').read_text(encoding='utf-8'))
        defaults = {item['iterations'][-1]['plan']['adapter']:item
                    for item in report['replays'] if 'paint' not in item['spec']}
        self.assertEqual(set(defaults), {'above-the-clouds','sunset-drive'})
        for name, item in defaults.items():
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                folder = ROOT/'examples'/name
                self.assertEqual(json.loads((folder/'spec.json').read_text(encoding='utf-8')),item['spec'])
                final = item['iterations'][-1]
                self.assertEqual(final['decision']['decision'],'pass')
                self.assertEqual(final['renderer']['vehicle'],'webgl2')
                build(Path(tmp),final['config'])
                self.assertEqual((Path(tmp)/'index.html').read_bytes(),(folder/'index.html').read_bytes())
