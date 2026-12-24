"""Synthetic frames and states only. No browser or model required."""
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image, ImageDraw
from builder.__main__ import loop, plan
from builder.vision import review


def fixture(out, config, steps, engine):
    for i,name in enumerate(('start','move')):
        im=Image.new('RGB',(200,150),'navy')
        draw=ImageDraw.Draw(im)
        draw.rectangle((0,0,200,60+i),fill='white')
        im.save(out/(name+'-background.png'))
        width=int(config['scale']*200)
        draw.rectangle((80,100,79+width,115),fill='red')
        im.save(out/(name+'.png'))
    return [{'x':0},{'x':0},{'x':1}]


class BuilderTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.spec=json.loads(Path('examples/sunset-drive/spec.json').read_text())
        self.spec['steps']=[dict(keys=[],frames=0,checks=[]),
                            dict(keys=['ArrowRight'],frames=10,checks=[['x','>',0]])]

    def run_loop(self,**kw):
        return loop(self.spec,self.root,'fixture',runner=kw.pop('runner',fixture),**kw)

    def test_repair(self):
        result=self.run_loop()
        self.assertEqual((result['decision'],result['selected']),('pass',2))

    def test_regression_rolls_back(self):
        def regression(out,*args):
            if out.name=='2':
                raise RuntimeError('build failure')
            return fixture(out,*args)
        result=self.run_loop(runner=regression)
        self.assertEqual((result['decision'],result['selected']),('fail',1))

    def test_blank(self):
        def blank(out,*args):
            states=fixture(out,*args)
            Image.new('RGB',(200,150)).save(out/'move.png')
            return states
        self.assertIn('blank',self.run_loop(runner=blank)['reason'])

    def test_missing_frame(self):
        def missing(out,*args):
            states=fixture(out,*args)
            (out/'move.png').unlink()
            return states
        self.assertIn('FileNotFound',self.run_loop(runner=missing)['reason'])

    def test_limit(self):
        self.assertEqual(self.run_loop(limit=1)['reason'],'iteration limit')

    def test_budget(self):
        self.assertEqual(self.run_loop(vision=True)['decision'],'review')

    def test_unsupported_goal(self):
        self.spec['intent']='puzzle'
        with self.assertRaises(ValueError):
            plan(self.spec)

    def test_timeout(self):
        with self.assertRaises(TimeoutError):
            review(self.root,timeout=0)

    def test_bad_model(self):
        (self.root/'review.json').write_text('{"action":"retry","reason":"bad","patch":{"scale":0}}')
        with self.assertRaises(ValueError):
            review(self.root)

    def test_wrong_direction(self):
        self.spec['steps'][1]['checks'][0][1]='<'
        self.assertEqual(self.run_loop()['reason'],'functional regression')
