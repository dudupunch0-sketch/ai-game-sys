import unittest

from tools.ci_report import summarize


class Report(unittest.TestCase):
    def test_status(self):
        steps = {'tests': 'success'}
        tests = dict(ran=8, failed=[], skipped=[], expected_failures=[])
        def status(outcomes, data):
            return summarize(outcomes, data, 'abc')['status']
        self.assertEqual(status(steps, tests), 'PASS')
        self.assertEqual(status(steps, dict(tests, skipped=[['a', 'no codec']])), 'PASS_WITH_EXCEPTIONS')
        for bad in (None, dict(tests, ran=0), dict(tests, failed=['a'])):
            self.assertEqual(status(steps, bad), 'FAIL')
        for outcome in ('failure', 'skipped', 'cancelled'):
            self.assertEqual(status(dict(steps, preview=outcome), tests), 'FAIL')

    def test_failure_limit(self):
        tests = dict(ran=12, failed=list('abcdefg'), skipped=[], expected_failures=[])
        report = summarize({'tests': 'failure'}, tests, 'abc')
        self.assertEqual(report['failed_total'], 7)
        self.assertEqual(report['failed'], list('abcde'))
        tests['failed'] = ['case (a)', 'case (b)']
        report = summarize({'tests': 'failure'}, tests, 'abc')
        self.assertEqual(report['failed'], ['case'])
        self.assertEqual(report['failed_total'], 2)
