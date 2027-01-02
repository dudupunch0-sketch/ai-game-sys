import json
import math
import unittest

from tools.motion_rig import build, pose


def sample(t=0, mirror=1):
    points = [[0, 0, 0, 1] for _ in range(33)]
    for side, x in enumerate((mirror, -mirror)):
        for i, xyz in [(7, (x, -4, 0)), (11, (x, -3, 0)), (13, (2*x, -3, 0)),
                       (15, (2*x, -3, -1)), (23, (x, 0, 0)), (25, (x, 2, 0)),
                       (27, (x, 4, 0)), (31, (x, 4, -1))]:
            points[i+side] = [*xyz, 1]
    return dict(t=t, world=points, screen=[p[:] for p in points])


class MotionRig(unittest.TestCase):
    def test_reload_mirror_and_fixed_lengths(self):
        frames = [sample(), sample(.04, -1), sample(.11)]
        frames[-1]['world'][15][2] = -5
        clip = build(frames)
        restored = json.loads(json.dumps(clip, sort_keys=True))
        self.assertEqual([f['t'] for f in restored['frames']], [0, .04, .11])
        for i, sign in enumerate([1, -1, 1]):
            original = pose(restored, i, False)
            hero = pose(restored, i)
            self.assertEqual(hero, pose(clip, i))
            self.assertLess(math.dist(original['lWrist'], [2*sign, 3, 1]), 1e-10)
            self.assertLess(math.dist(hero['lWrist'], [2.25*sign, 3, 1.25]), 1e-10)
            self.assertAlmostEqual(hero['rAnkle'][1], -3.4)
            for name, bone in restored['bones'].items():
                self.assertAlmostEqual(math.dist(hero[name], hero[bone['parent']]),
                                       bone['heroLength'])

    def test_parent_rotation_carries_child(self):
        frame = sample()
        frame['world'][13][:3] = [1, -4, 0]
        frame['world'][15][:3] = [1, -5, 0]
        clip = build([frame])
        self.assertAlmostEqual(clip['frames'][0]['rotation']['lWrist'][0], 1)
        self.assertAlmostEqual(pose(clip, 0)['lWrist'][1], 5.5)

    def test_invalid_inputs(self):
        missing, invalid, collapsed = sample(), sample(), sample()
        missing['world'].pop()
        invalid['screen'][11][0] = math.nan
        collapsed['world'][13] = collapsed['world'][15]
        for frames in ([], [sample(1), sample()], [sample(), sample()], [sample(math.inf)],
                       [missing], [invalid], [collapsed]):
            with self.subTest(), self.assertRaises(ValueError):
                build(frames)

    def test_lab_uses_saved_motion_without_model(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from tools.video_motion import assemble, save
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            frames = [sample(i*.04) for i in range(3)]
            frames[1]['world'][15][1] = -5
            for i in range(3):
                (folder/f'{i}.jpg').write_bytes(b'placeholder')
            save(folder/'raw.json', dict(frames=frames, version='fixture', width=640, height=480,
                 source='test', model='synthetic', weights='none', credit='</script>'))
            assemble(folder)
            raw, filtered = [json.loads((folder/name).read_text())
                             for name in ('unfiltered.json','motion.json')]
            self.assertEqual(raw['frames'][1]['t'], filtered['frames'][1]['t'])
            self.assertEqual(raw['bones'], filtered['bones'])
            self.assertNotEqual(pose(raw, 1), pose(filtered, 1))
            self.assertEqual((folder/'lab.html').read_text().count('</script>'), 1)
            self.assertEqual(len(filtered['frames'][1]['contact']), 2)
