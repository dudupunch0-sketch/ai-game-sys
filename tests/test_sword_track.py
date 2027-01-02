import math
import unittest

from tools.sword_track import annotate


class SwordTrack(unittest.TestCase):
    def setUp(self):
        p = [[.5, .6, 0, 1] for _ in range(33)]
        p[11][1] = p[12][1] = .3
        self.raw = dict(source='sample', width=100, height=100,
                        frames=[dict(screen=p) for _ in range(3)])
        self.clip = dict(source='sample',frames=[dict(t=t) for t in (0,.01,.04)])

    def test_pts_and_direction(self):
        result = annotate(self.clip,self.raw,[[0,50,30,170],[2,90,30,210]])
        sample = result['frames'][1]
        self.assertEqual(sample['gripPixel'],[60,30])
        self.assertAlmostEqual(sample['gripTorso'][1],1)
        self.assertAlmostEqual(sample['blade'][0],-1)
        self.assertAlmostEqual(math.hypot(*sample['blade']),1)
        self.assertFalse(sample['manual'])
        self.assertNotIn('blade',self.clip['frames'][0])

    def test_rejects_ambiguous_or_unmatched_tracks(self):
        for keys in ([],[[0,0,0,0],[0,0,0,1]],[[0,0,0,1],[3,0,0,10]],
                     [[0,0,0,170],[2,0,0,-170]]):
            with self.assertRaises(ValueError):
                annotate(self.clip,self.raw,keys)
        with self.assertRaises(ValueError):
            annotate(dict(self.clip,source='wrong'),self.raw,[[0,0,0,0],[2,1,1,30]])
