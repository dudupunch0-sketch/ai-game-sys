"""Run the same unittest discovery and publish a compact verification index."""
import json
import os
from pathlib import Path
import sys
import unittest

RUNS = Path('runs')


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


def run_tests():
    suite = unittest.defaultTestLoader.discover('tests')
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    failed = [case.id() for case, _ in result.failures + result.errors]
    failed.extend(case.id() for case in result.unexpectedSuccesses)
    save(RUNS/'tests.json', {
        'ran': result.testsRun,
        'failed': failed,
        'skipped': [[case.id(), reason] for case, reason in result.skipped],
        'expected_failures': [case.id() for case, _ in result.expectedFailures],
    })
    return 0 if result.wasSuccessful() and result.testsRun else 1


def summarize(steps, tests, sha):
    problems = {name: outcome for name, outcome in steps.items() if outcome != 'success'}
    result = {'sha': sha, 'status': 'PASS', 'steps': len(steps)}
    if problems:
        result['steps_incomplete'] = problems
    if tests:
        result['ran'] = tests['ran']
        for key in ('failed', 'skipped', 'expected_failures'):
            if tests[key]:
                items = tests[key]
                if key == 'failed':
                    items = list(dict.fromkeys(name.partition(' ')[0] for name in items))
                result[key] = items[:5]
                if len(tests[key]) > len(result[key]):
                    result[key + '_total'] = len(tests[key])
    if problems or not steps or not tests or not tests['ran'] or tests['failed']:
        result['status'] = 'FAIL'
    elif tests['skipped'] or tests['expected_failures']:
        result['status'] = 'PASS_WITH_EXCEPTIONS'
    return result


def publish():
    path = RUNS/'tests.json'
    tests = json.loads(path.read_text(encoding='utf8')) if path.exists() else None
    steps = {key: value['outcome'] for key, value in json.loads(os.environ['CI_STEPS']).items()}
    report = summarize(steps, tests, os.environ['GITHUB_SHA'])
    report['step_outcomes'] = steps
    failures = [str(f) for f in sorted(RUNS.glob('game-*/state.json'))
                if json.loads(f.read_text(encoding='utf8')).get('decision') != 'pass']
    if failures:
        report.update(status='FAIL', replay_issues=failures)
    visual = RUNS/'visual/index.json'
    if steps.get('visual') == 'success' and visual.exists():
        data = json.loads(visual.read_text(encoding='utf8'))
        if data['head'] != report['sha']:
            raise ValueError('stale visual report')
        report['visual'] = dict(base=data['base'][:12], targets=data['targets'],
                                compared=len(data['pixels']), review=data['review'])
        if data['review'] and report['status'] != 'FAIL':
            report['status'] = 'REVIEW'
    else:
        report.update(status='FAIL', visual='missing')
    combat = RUNS/'combat/result.json'
    if steps.get('combat') == 'success' and combat.exists():
        perf = json.loads(combat.read_text(encoding='utf8'))
        if perf['head'] != report['sha']:
            raise ValueError('stale combat report')
        report['combat'] = {k: perf[k] for k in ('seconds', 'peak', 'review')}
        if perf['review'] and report['status'] != 'FAIL':
            report['status'] = 'REVIEW'
    else:
        report.update(status='FAIL', combat='missing')
    browser = RUNS/'browser/result.json'
    if steps.get('health') == 'success' and browser.exists():
        checks = json.loads(browser.read_text(encoding='utf8'))
        if checks['head'] != report['sha']:
            raise ValueError('stale browser report')
        report['browser'] = dict(games=len(checks['games']), review=checks['review'])
        if checks['review'] and report['status'] != 'FAIL':
            report['status'] = 'REVIEW'
    else:
        report.update(status='FAIL', browser='missing')
    save(RUNS/'summary.json', report)
    line = json.dumps(report, ensure_ascii=False, separators=(',', ':'))
    print('REPLAY_SUMMARY ' + line)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as summary:
        summary.write(f"### Browser replay · {report['status']}\n\n```json\n{line}\n```\n\n")
        summary.write("replay 안의 tests.json과 tests.log에서 상세 결과를 확인하세요. 미리보기는 previews/, 전후 비교는 visual/, 브라우저 진단은 browser/, 전투 성능은 combat/에 있습니다.\n")
    return int(report['status'] == 'FAIL')


if __name__ == '__main__':
    RUNS.mkdir(exist_ok=True)
    sys.exit({'test': run_tests, 'publish': publish}[sys.argv[1]]())
