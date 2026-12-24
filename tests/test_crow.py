import unittest
from builder.planner import generate, plan, validate


class CrowTests(unittest.TestCase):
    def test_bird_intent(self):
        spec = generate('울창한 숲 위를 천천히 날아가는 까마귀 1인칭')
        self.assertEqual(plan(spec)['mode'], 'crow')
        self.assertEqual(spec['animal']['view'], 'eyes')
        self.assertEqual(spec['animal']['trees'], 2)
        self.assertEqual(spec['animal']['cruise'], 11)

    def test_other_modes(self):
        self.assertEqual(plan(generate('비행기'))['mode'], 'flight')
        with self.assertRaises(ValueError):
            generate('까마귀와 비행기')

    def test_options(self):
        for key,value in [('cruise',100),('view','unknown'),('trees',1.5),('wingHz',0)]:
            spec = generate('까마귀')
            spec['animal'][key] = value
            with self.assertRaises(ValueError):
                validate(spec)
