import copy
import unittest

from tools.deploy_gate import REQUIRED, validate

SHA = 'a' * 40


class DeploymentGate(unittest.TestCase):
    def setUp(self):
        self.tests = dict(ran=8, failed=[], skipped=[], expected_failures=[])
        self.report = dict(sha=SHA, status='PASS', ran=8,
                           step_outcomes=dict.fromkeys(REQUIRED, 'success'),
                           visual={'review': []}, combat={'review': []},
                           browser={'review': []})

    def test_pass(self):
        self.assertEqual(validate(self.report, self.tests, SHA), SHA)

    def test_nonpass(self):
        for status in ('FAIL', 'REVIEW', 'PASS_WITH_EXCEPTIONS', 'cancelled', None):
            with self.subTest(status=status), self.assertRaises(ValueError):
                validate(dict(self.report, status=status), self.tests, SHA)

    def test_missing_failed_cancelled_steps(self):
        for step in REQUIRED:
            for outcome in (None, 'failure', 'cancelled', 'skipped'):
                with self.subTest(step=step, outcome=outcome), self.assertRaises(ValueError):
                    report = copy.deepcopy(self.report)
                    if outcome is None:
                        del report['step_outcomes'][step]
                    else:
                        report['step_outcomes'][step] = outcome
                    validate(report, self.tests, SHA)

    def test_wrong_sha(self):
        for sha in ('b' * 40, '', 'main'):
            with self.subTest(sha=sha), self.assertRaises(ValueError):
                validate(self.report, self.tests, sha)

    def test_missing_review_and_exceptions(self):
        for key in ('visual', 'combat', 'browser'):
            for section in (None, {}, {'review': ['unreviewed']}):
                with self.subTest(key=key, section=section), self.assertRaises(ValueError):
                    validate(dict(self.report, **{key: section}), self.tests, SHA)
        for key in ('failed', 'skipped', 'expected_failures'):
            for value in (None, ['test']):
                with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                    validate(self.report, dict(self.tests, **{key: value}), SHA)

    def test_missing_tests(self):
        for tests in ({}, dict(self.tests, ran=0), dict(self.tests, ran=9)):
            with self.subTest(tests=tests), self.assertRaises(ValueError):
                validate(self.report, tests, SHA)
