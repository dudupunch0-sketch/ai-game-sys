import json
import tempfile
import unittest
from pathlib import Path

try:
    import cv2
    import numpy as np
except ModuleNotFoundError:
    cv2 = None
else:
    from tools.blade_tracker import refine, track


@unittest.skipUnless(cv2, 'requires opencv-python-headless')
class BladeTrackerTest(unittest.TestCase):
    def test_image_direction_and_occlusion(self):
        bg = np.zeros((336, 252, 3), np.uint8)
        im = bg.copy()
        cv2.line(im, (110, 180), (110, 70), (200, 200, 200), 5)
        prior = np.array([110., 180., 82.])
        measured, weak = refine(im, bg, prior)
        self.assertFalse(weak)
        self.assertAlmostEqual(measured[2], 90, delta=1)
        estimate, weak = refine(bg, bg, prior)
        self.assertTrue(weak)
        np.testing.assert_equal(estimate, prior)

    def test_sparse_anchors_and_pts(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            raw = dict(width=120, height=160, frames=[dict(t=t) for t in (0, .01, .04)])
            (root/'raw.json').write_text(json.dumps(raw))
            for i in range(3):
                cv2.imwrite(str(root/f'{i}.jpg'), np.zeros((160, 120, 3), np.uint8))
            labels = [[0, 50, 30, 170], [1, 66, 34, 183], [2, 90, 30, 210]]
            keys, report = track(root, labels, stride=2)
            self.assertEqual(keys, [labels[0], [1, 60, 30, 180], labels[-1]])
            self.assertEqual(report['manual'], [0, 2])
            self.assertEqual(report['heldOut'], [1])
            self.assertEqual(report['review'], [1])
            self.assertEqual(report['linear']['angleDeg'], 3)
            labels[1][1:] = [100, 10, 70]
            self.assertEqual(track(root, labels, stride=2)[0], keys)
            with self.assertRaises(ValueError):
                track(root, labels[::-1])
            with self.assertRaises(ValueError):
                track(root, [labels[0], [2, 90, 30, -150]])
