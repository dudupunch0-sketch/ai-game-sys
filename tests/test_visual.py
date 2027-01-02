import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

from tools.deploy_gate import valid_sheet
from builder.visual import affected, checked_capture, compare, dependencies, repeat_evidence


class Visual(unittest.TestCase):
    def test_scope(self):
        pages = dependencies()
        for path, expected in [
            ('game/asset-registry.js', ['asset-studio']),
            ('game/brick-wall.js', ['asset-studio']),
            ('game/studio-drum.js', ['asset-studio']),
            ('game/obj-uv.js', ['asset-studio']),
            ('game/surface-atlas.js', ['asset-studio']),
            ('game/weather-mask.js', ['asset-studio']),
            ('game/drum-atlas.js', ['asset-studio']),
            ('game/atlas-panel.js', ['asset-studio']),
            ('game/asset-presets.js', ['asset-studio', 'moonfall']),
            ('game/preset-panel.js', ['asset-studio', 'moonfall']),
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
            self.assertTrue(valid_sheet(output.read_bytes()))
            with Image.open(output) as sheet:
                self.assertEqual(sheet.getpixel((24, 6)), (255, 255, 255))

    def test_repeat_evidence(self):
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp)/'repeat.png'
            a = Image.new('RGB', (10, 8))
            b = a.copy()
            meta = {'chromium_version': 'example'}
            same = repeat_evidence(a, b, output, meta, meta)
            self.assertEqual(same['repeat_pixels'], 0)
            self.assertEqual(same['first_sha256'], same['repeat_sha256'])
            self.assertFalse(output.exists())
            b.putpixel((4, 6), (0, 0, 1))
            different = repeat_evidence(a, b, output, meta, meta)
            self.assertEqual(different['repeat_pixels'], 1)
            self.assertNotEqual(different['first_sha256'], different['repeat_sha256'])
            self.assertTrue(output.exists())
            self.assertEqual(different['first_metadata'], meta)

    def test_unstable_capture_requires_review(self):
        with tempfile.TemporaryDirectory() as temp:
            first = Image.new('RGB', (10, 8))
            second = first.copy()
            second.putpixel((0, 0), (255, 0, 0))
            result = {'repro': {}, 'review': []}
            with patch('builder.visual.OUT', Path(temp)), patch(
                    'builder.visual.capture', side_effect=[first, second]) as capture:
                image = checked_capture(None, 'impact-lab', '', (10, 8), None,
                                        'impact-lab-wide', 'head', result)
                self.assertIs(image, first)
                self.assertEqual(capture.call_count, 2)
            self.assertEqual(result['review'], ['unstable:impact-lab-wide-head'])
            self.assertEqual(result['repro']['impact-lab-wide-head']['repeat_pixels'], 1)
