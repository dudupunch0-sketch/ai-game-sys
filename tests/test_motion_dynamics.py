import unittest
import math
from tools.motion_dynamics import follow, spring


class MotionDynamics(unittest.TestCase):
    def test_critical_response_and_invalid_steps(self):
        s = (0,0)
        for _ in range(60):
            s = spring(s,1,1/60,3,1)
            self.assertTrue(0<s[0]<=1)
        self.assertAlmostEqual(s[0],1,places=5)
        for dt in (0,-1,1,math.nan):
            with self.assertRaises(ValueError):
                spring(s,1,dt,3)

    def test_camera_pan_and_provenance(self):
        clip = dict(source='x',frames=[dict(gripTorso=[x,0],sourceIndex=i)
                                        for i,x in enumerate([-.4,-.7,-1,-1.1])])
        raw = dict(source='x',height=100,width=100,frames=[])
        for i in range(4):
            p = [[.5+i*.04,.2+i*.01,0,1] for _ in range(33)]
            for k in (23,24,31,32):
                p[k][1] += .4
            raw['frames'].append(dict(screen=p))
        report = dict(manual=[0,3],review=[1])
        f = follow(clip,raw,report)['frames']
        self.assertEqual([s['manual'] for s in f],[True,False,False,True])
        self.assertEqual([s['review'] for s in f],[False,True,False,False])
        for s in f:
            self.assertAlmostEqual(math.hypot(*s['measuredShift']),0)
        self.assertLess(f[-1]['shift'][0],f[0]['shift'][0])
        self.assertAlmostEqual(follow(clip,raw,report,0)['frames'][-1]['shift'][0],0)
