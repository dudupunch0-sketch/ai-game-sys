import tempfile
import unittest
from pathlib import Path

from PIL import Image

from builder.visual import affected, compare, dependencies


class Visual(unittest.TestCase):
    def test_scope(self):
        pages = dependencies()
        for path, expected in [
            ('game/asset-registry.js', ['asset-studio']),
            ('game/brick-wall.js', ['asset-studio']),
            ('game/studio-drum.js', ['asset-studio']),
            ('game/studio-chest.js', ['asset-studio', 'moonfall']),
            ('game/chest-view.js', ['asset-studio', 'moonfall']),
            ('game/studio-surfaces.js', ['asset-studio']),
            ('game/horde.js', ['moonfall']),
            ('game/feedback.js', ['impact-lab', 'moonfall']),
            ('game/camera.js', ['crosswalk', 'neon-hunger']),
            ('examples/above-the-clouds/spec.json', ['above-the-clouds']),
            ('docs/STATUS.md', []),
            ('game/unknown.js', sorted(pages)),
            ('builder/assembly.py', sorted(pages)),
        ]:
            with self.subTest(path=path):
                self.assertEqual(affected([path], pages), expected)

    def test_change(self):
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp)/'sheet.png'
            a = Image.new('RGB', (10, 8))
            b = a.copy()
            self.assertEqual(compare(a, b, output), 0)
            self.assertFalse(output.exists())
            b.putpixel((4, 6), (0, 0, 1))
            self.assertEqual(compare(a, b, output), 1)
            with Image.open(output) as sheet:
                self.assertEqual(sheet.getpixel((24, 6)), (255, 255, 255))
