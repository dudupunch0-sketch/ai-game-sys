"""Check the committed playable pages against the successful browser run."""
import json
import tempfile
import unittest
from pathlib import Path

from builder.runtime import ROOT, build


class PublishedGames(unittest.TestCase):
    def test_reproduce_examples(self):
        replays = []
        for file in ('webgl.json', 'crowflight.json', 'moonfall.json'):
            report = json.loads((ROOT/'docs/evidence'/file).read_text(encoding='utf-8'))
            replays.extend(report['replays'])
        specs = sorted((ROOT/'examples').glob('*/spec.json'))
        self.assertTrue(specs)
        for spec in specs:
            name = spec.parent.name
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                folder = spec.parent
                expected = json.loads(spec.read_text(encoding='utf-8'))
                matches = [item for item in replays if item['spec'] == expected]
                self.assertEqual(len(matches), 1, f'Missing or duplicate browser evidence for {name}')
                item = matches[0]
                final = item['iterations'][-1]
                self.assertEqual(final['decision']['decision'],'pass')
                self.assertEqual(final['renderer']['vehicle'],'webgl2')
                build(Path(tmp),final['config'])
                self.assertEqual((Path(tmp)/'index.html').read_bytes(),(folder/'index.html').read_bytes())
