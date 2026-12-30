import json
from pathlib import Path
import tempfile
import unittest

from builder.assembly import build


class Assembly(unittest.TestCase):
    def test_registration(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            adapter = root/'new'/'adapter.json'
            adapter.parent.mkdir()
            spec = dict(mode='fixture', scripts=['world.js'], controls='travel-controls.js')
            adapter.write_text(json.dumps(spec))
            config = dict(mode='fixture')
            script = build(root, config, root)
            self.assertIn('"mode": "fixture"', script)
            self.assertNotIn('/*CONTROLS*/', script)
            with self.assertRaises(ValueError):
                build(root, dict(mode='unknown'), root)
            for names in ([], ['../world.js'], ['world.js'] * 2, ['travel-controls.js']):
                adapter.write_text(json.dumps(dict(spec, scripts=names)))
                with self.assertRaises(ValueError):
                    build(root, config, root)
            other = root/'other'
            other.mkdir()
            for folder in (other, adapter.parent):
                (folder/'adapter.json').write_text(json.dumps(spec))
            with self.assertRaises(ValueError):
                build(root, config, root)
