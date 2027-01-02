import copy
import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image

from tools.deploy_gate import REQUIRED, approved_comment, review_packet, validate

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

class VisualApproval(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root/'visual').mkdir()
        self.base = 'b'*40
        self.key = 'impact-lab-wide'
        self.tests = dict(ran=9, failed=[], skipped=[], expected_failures=[])
        self.report = dict(sha=SHA, status='REVIEW', ran=9,
                           step_outcomes=dict.fromkeys(REQUIRED,'success'),
                           visual=dict(base=self.base[:12], targets=['impact-lab'], review=[self.key], compared=2),
                           combat={'review':[]}, browser={'review':[]})
        self.index = dict(base=self.base, head=SHA, targets=['impact-lab'],
                          review=[self.key], pixels={self.key:5,'impact-lab-tall':0}, repro={
                              self.key+'-'+side: dict(first_sha256='a'*64, repeat_sha256='a'*64, repeat_pixels=0)
                              for side in ('head','base')})
        self.sheet = self.root/'visual'/(self.key+'.png')
        Image.new('RGB', (4, 2), 'black').save(self.sheet)
        self.save()

    def save(self):
        for name, data in [('summary.json',self.report),('tests.json',self.tests),('visual/index.json',self.index)]:
            (self.root/name).write_text(json.dumps(data))

    def packet(self):
        return review_packet(self.root,SHA,'123',self.base)

    def comment(self, packet, **changes):
        record = dict(type='DG-001 visual approval', packet=packet, decision='approve',
                      method='worker', reason='Verified intended link addition')
        record.update(changes)
        return dict(id=1, user=dict(id=249441296,login='dudupunch0-sketch'),
                    author_association='OWNER', created_at='2027-01-01T00:00:00Z',
                    updated_at='2027-01-01T00:00:00Z', body=json.dumps(record))

    def test_exact_owner_approval(self):
        packet=self.packet()
        self.assertEqual(approved_comment(packet,[self.comment(packet)]),1)
        for key,value in [('sha','c'*40),('base','c'*40),('run_id','124'),
                          ('summary_sha256','c'*64),('visual_sha256','c'*64)]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                approved_comment(packet,[self.comment(dict(packet,**{key:value}))])

    def test_untrusted_edited_or_denied(self):
        packet=self.packet()
        for changes in [dict(author_association='CONTRIBUTOR'),dict(user={'id':1,'login':'dudupunch0-sketch'}),
                        dict(updated_at='later')]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                approved_comment(packet,[dict(self.comment(packet),**changes)])
        deny=dict(self.comment(packet,decision='deny'),id=2)
        with self.assertRaises(ValueError):
            approved_comment(packet,[self.comment(packet),deny])

    def test_failed_test_and_nonvisual_review_never_eligible(self):
        for key in ('combat','browser'):
            old=self.report[key]
            self.report[key]={'review':['regression']}
            self.save()
            with self.assertRaises(ValueError):
                self.packet()
            self.report[key]=old
        self.tests['skipped']=['test']
        self.save()
        with self.assertRaises(ValueError):
            self.packet()

    def test_missing_repeat_and_unstable_and_stale(self):
        with self.assertRaises(ValueError):
            review_packet(self.root,SHA,'123','c'*40)
        self.index['repro'][self.key+'-head']['repeat_pixels']=1
        self.save()
        with self.assertRaises(ValueError):
            self.packet()
        del self.index['repro'][self.key+'-head']
        self.save()
        with self.assertRaises(ValueError):
            self.packet()

    def test_escaped_png_signature_is_not_a_sheet(self):
        self.sheet.write_bytes(b'\\x89PNG\\r\\n\\x1a\\nexample')
        with self.assertRaisesRegex(ValueError, 'invalid visual artifact'):
            self.packet()

    def test_damaged_sheet_cannot_be_approved(self):
        png = self.sheet.read_bytes()
        for damaged in (png[:8], png[:-1], png[:40]+bytes([png[40]^1])+png[41:]):
            self.sheet.write_bytes(damaged)
            with self.assertRaisesRegex(ValueError, 'invalid visual artifact'):
                self.packet()

    def test_sheet_change_invalidates_approval(self):
        old=self.packet()
        Image.new('RGB', (4, 2), 'white').save(self.sheet)
        with self.assertRaises(ValueError):
            approved_comment(self.packet(),[self.comment(old)])


    def test_missing_viewport_blocks_approval(self):
        del self.index['pixels']['impact-lab-tall']
        self.report['visual']['compared'] = 1
        self.save()
        with self.assertRaisesRegex(ValueError, 'viewport evidence incomplete'):
            self.packet()
