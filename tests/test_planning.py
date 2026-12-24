import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

from builder.critic import measure, frames
from builder.planner import generate, plan, validate


class PlanningTests(unittest.TestCase):
    def test_options(self):
        spec = generate('왼쪽에 해가 보이는 해안도로에서 파란 자동차 운전')
        self.assertEqual(plan(spec)['mode'], 'drive')
        self.assertEqual(spec['paint'], '#16bde5')
        self.assertEqual(spec['composition']['sun'], .22)

    def test_flight(self):
        spec = generate('흰색 비행기')
        self.assertEqual(plan(spec)['mode'], 'flight')
        self.assertIn(['y','>',0], spec['steps'][1]['checks'])

    def test_ambiguous(self):
        for intent in ('자동차와 비행기', '파란 자동차와 초록 자동차', '퍼즐'):
            with self.assertRaises(ValueError):
                generate(intent)

    def test_invalid_values(self):
        for bad in [dict(scale=float('nan')),dict(seed=True),dict(paint='yellow'),
                    dict(composition={'sun':2}),dict(untrusted=True)]:
            with self.assertRaises(ValueError):
                validate({**generate('운전'), **bad})

    def test_replay_contract(self):
        for bad in [dict(keys=['unknown']),dict(frames=1.2),dict(checks=[['x','>',1]])]:
            spec = generate('비행기')
            spec['steps'][0].update(bad)
            with self.assertRaises(ValueError):
                validate(spec)


class MaskTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.bg = Image.new('RGB',(200,150),'red')
        self.bg.save(self.root/'start-background.png')

    def test_paint_independent(self):
        for paint in ('blue','white','black'):
            frame = self.bg.copy()
            ImageDraw.Draw(frame).rectangle((10,20,49,60),fill=paint)
            self.assertAlmostEqual(measure(self.root,'start',frame)['width'],.2)

    def test_absent(self):
        with self.assertRaisesRegex(ValueError,'absent'):
            measure(self.root,'start',self.bg)

    def test_clipping(self):
        frame = self.bg.copy()
        ImageDraw.Draw(frame).rectangle((0,20,49,60),fill='blue')
        with self.assertRaisesRegex(ValueError,'clipped'):
            measure(self.root,'start',frame)

    def test_touch_feedback_is_not_subject(self):
        for i,name in enumerate(('start','move','mobile')):
            bg = self.bg.copy()
            ImageDraw.Draw(bg).rectangle((0,0,199,40),fill='navy')
            bg.save(self.root/(name+'-background.png'))
            ImageDraw.Draw(bg).rectangle((80+i,90,119+i,110),fill='white')
            bg.save(self.root/(name+'.png'))
            ImageDraw.Draw(bg).rectangle((5,130,30,145),fill='yellow')
            bg.save(self.root/(name+'-ui.png'))
        self.assertEqual(frames(self.root)['mobile']['box'],(82,90,122,111))
