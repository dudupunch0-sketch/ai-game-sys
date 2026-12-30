import unittest

from tools.combat_perf import analyze


class CombatPerf(unittest.TestCase):
    def setUp(self):
        self.pairs = [{side: dict(build=0, end=dict(time=90), peak=200, ticks=5401,
                                  total_ms=1000, p95_us=500) for side in ('head', 'base')}
                      for _ in range(6)]

    def test_noise_and_sustained_delay(self):
        for p in self.pairs[:3]:
            p['head']['p95_us'] = 800
        self.assertEqual(analyze(self.pairs)['review'], [])
        self.pairs[3]['head']['p95_us'] = 625
        self.assertEqual(analyze(self.pairs)['review'], ['p95_us'])
        for p in self.pairs:
            p['head']['total_ms'] = 1300
        self.assertEqual(analyze(self.pairs)['review'], ['total_ms', 'p95_us'])

    def test_changed_load_and_stale_state(self):
        for p in self.pairs:
            p['head']['peak'] += 1
        self.assertEqual(analyze(self.pairs)['review'], ['workload_changed'])
        self.pairs[-1]['head']['ticks'] += 1
        with self.assertRaises(ValueError):
            analyze(self.pairs)

    def test_missing_or_invalid(self):
        with self.assertRaises(ValueError):
            analyze(self.pairs[:-1])
        self.pairs[0]['base']['total_ms'] = 0
        with self.assertRaises(ValueError):
            analyze(self.pairs)
