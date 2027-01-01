import copy
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from tools.ci_benchmark import COMMANDS, compare, complete


class CIBenchmark(unittest.TestCase):
    def setUp(self):
        sha, base = 'a' * 40, 'b' * 40
        self.host = dict(mode='host', sha=sha, base=base, setup_seconds=30, replay_seconds=300,
                         visual_head=sha, visual_base=base, visual_pixels={'moonfall-wide': 20, 'moonfall-tall': 0},
                         tests=dict(ran=80, failed=[], skipped=[], expected_failures=[]),
                         summary=dict(sha=sha, status='REVIEW', ran=80,
                                      step_outcomes={name: 'success' for name, _, _ in COMMANDS},
                                      visual=dict(base=base[:12], targets=['moonfall'],
                                                  compared=2, review=['moonfall-wide']),
                                      combat=dict(seconds=540, peak=281, review=[]),
                                      browser=dict(games=4, review=[])))
        self.docker = copy.deepcopy(self.host)
        self.docker.update(mode='docker', setup_seconds=20)

    def test_matching_review_is_not_deployment_pass(self):
        result = compare(self.host, self.docker)
        self.assertTrue(result['summary_parity'])
        self.assertFalse(result['parity'])
        self.assertEqual(result['blockers'], ['REVIEW_REQUIRED'])
        self.assertEqual(result['status'], 'REVIEW')
        self.assertFalse(result['deployment_authorized'])

    def test_different_revision_or_baseline(self):
        for key in ('sha', 'base'):
            with self.subTest(key=key), self.assertRaises(ValueError):
                compare(self.host, dict(self.docker, **{key:'c' * 40}))

    def test_missing_step_or_exception(self):
        for name, _, _ in COMMANDS:
            evidence = copy.deepcopy(self.docker)
            del evidence['summary']['step_outcomes'][name]
            self.assertFalse(complete(evidence))
        self.docker['tests']['skipped'] = ['example']
        self.assertFalse(complete(self.docker))

    def test_pixel_count_difference_is_reported(self):
        self.docker['visual_pixels']['moonfall-wide'] = 21
        result = compare(self.host, self.docker)
        self.assertFalse(result['visual_pixel_counts_equal'])
        self.assertFalse(result['parity'])
        self.assertIn('VISUAL_PIXEL_MISMATCH', result['blockers'])

    def test_matching_pass_is_candidate_parity_only(self):
        for evidence in (self.host, self.docker):
            evidence['summary']['status'] = 'PASS'
            evidence['summary']['visual']['review'] = []
        result = compare(self.host, self.docker)
        self.assertTrue(result['parity'])
        self.assertEqual(result['blockers'], [])
        self.assertFalse(result['deployment_authorized'])
        self.docker['visual_pixels']['moonfall-wide'] += 1
        self.assertFalse(compare(self.host, self.docker)['parity'])

    def test_missing_visual_artifact(self):
        self.docker['visual_pixels'] = None
        with self.assertRaisesRegex(ValueError, 'incomplete replay'):
            compare(self.host, self.docker)

    def test_different_review(self):
        self.docker['summary']['visual']['review'] = []
        with self.assertRaisesRegex(ValueError, 'visual'):
            compare(self.host, self.docker)

    def test_cli_blocks_review_and_preserves_summary(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for mode, evidence in [('host', self.host), ('docker', self.docker)]:
                (root / (mode + '.json')).write_text(json.dumps(evidence))
            summary = root / 'summary.md'
            result = subprocess.run(
                [sys.executable, '-m', 'tools.ci_benchmark', 'compare',
                 str(root / 'host.json'), str(root / 'docker.json')],
                env=dict(os.environ, GITHUB_STEP_SUMMARY=str(summary)),
                capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertIn('REVIEW_REQUIRED', result.stdout)
            self.assertIn('REVIEW_REQUIRED', summary.read_text())

    def test_impact_capture_missing_or_different(self):
        for evidence in (self.host, self.docker):
            evidence['summary']['visual']['targets'] = ['impact-lab']
            evidence['summary']['visual']['compared'] = 2
            evidence['visual_pixels'] = {'impact-lab-wide': 0, 'impact-lab-tall': 0}
            evidence['summary']['visual']['review'] = []
            evidence['summary']['status'] = 'PASS'
            evidence['impact_repro'] = {
                f'impact-lab-{size}-{side}': dict(first_sha256='a'*64, repeat_sha256='a'*64,
                                                  repeat_pixels=0)
                for size in ('wide', 'tall') for side in ('head', 'base')}
        self.assertTrue(compare(self.host, self.docker)['parity'])
        item = self.docker['impact_repro']['impact-lab-tall-head']
        item.update(first_sha256='b'*64, repeat_sha256='b'*64)
        result = compare(self.host, self.docker)
        self.assertFalse(result['parity'])
        self.assertIn('IMPACT_CAPTURE_MISMATCH', result['blockers'])
        item.update(repeat_sha256='c'*64, repeat_pixels=1)
        self.assertFalse(complete(self.docker))
        del self.docker['impact_repro']['impact-lab-wide-base']
        self.assertFalse(complete(self.docker))
