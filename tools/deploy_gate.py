"""Fail closed on incomplete or unreviewed same-run verification."""
import argparse
import json
from pathlib import Path
import re

REQUIRED = frozenset({
    'checkout', 'node', 'python', 'install', 'ffmpeg',
    'crow_spec', 'crow_intent', 'drive_spec', 'flight_spec',
    'drive_intent', 'flight_intent', 'tests', 'preview',
    'baseline', 'visual', 'combat', 'health',
})


def validate(report, tests, sha):
    if not re.fullmatch(r'[0-9a-f]{40}', sha) or report.get('sha') != sha:
        raise ValueError('verification SHA mismatch')
    if report.get('status') != 'PASS':
        raise ValueError('verification is not an unconditional PASS')
    outcomes = report.get('step_outcomes')
    if not isinstance(outcomes, dict) or not REQUIRED <= outcomes.keys():
        raise ValueError('required steps missing')
    if any(value != 'success' for value in outcomes.values()):
        raise ValueError('step did not succeed')
    ran = tests.get('ran')
    if type(ran) is not int or ran <= 0 or report.get('ran') != ran:
        raise ValueError('test count missing or mismatched')
    for key in ('failed', 'skipped', 'expected_failures'):
        if tests.get(key) != [] or report.get(key, []) != [] or report.get(key + '_total', 0):
            raise ValueError('test exception: ' + key)
    if report.get('steps_incomplete') or report.get('replay_issues'):
        raise ValueError('incomplete verification')
    for key in ('visual', 'combat', 'browser'):
        section = report.get(key)
        if not isinstance(section, dict) or section.get('review') != []:
            raise ValueError('missing or unreviewed ' + key)
    return sha


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--sha', required=True)
    parser.add_argument('--reports', type=Path, required=True)
    args = parser.parse_args()
    report = json.loads((args.reports / 'summary.json').read_text(encoding='utf8'))
    tests = json.loads((args.reports / 'tests.json').read_text(encoding='utf8'))
    print('DEPLOY_GATE PASS ' + validate(report, tests, args.sha))


if __name__ == '__main__':
    main()
