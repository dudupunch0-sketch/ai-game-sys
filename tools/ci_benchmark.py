"""Independent host/container replay comparison; never a deploy artifact."""
import argparse
import json
import os
import re
from pathlib import Path
import subprocess
import sys
import time

RUNS = Path('runs')
COMMANDS = (
    ('crow_spec', ('builder', 'run', '--spec', 'examples/crowflight/spec.json'), None),
    ('crow_intent', ('builder', 'run', '--intent', '울창한 숲 위를 천천히 날아가는 까마귀 1인칭'), None),
    ('drive_spec', ('builder', 'run', '--spec', 'examples/sunset-drive/spec.json'), None),
    ('flight_spec', ('builder', 'run', '--spec', 'examples/above-the-clouds/spec.json'), None),
    ('drive_intent', ('builder', 'run', '--intent', '파란 자동차로 해안도로 주행'), None),
    ('flight_intent', ('builder', 'run', '--intent', '흰색 비행기로 구름 위를 날아'), None),
    ('tests', ('tools.ci_report', 'test'), None),
    ('preview', ('builder.preview',), 180),
    ('visual', ('builder.visual',), 180),
    ('combat', ('tools.combat_perf',), 180),
    ('health', ('tools.browser_health',), 240),
)


def execute(mode, setup_seconds):
    sha, base = os.environ['GITHUB_SHA'], os.environ['BEFORE_SHA']
    assert subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip() == sha
    subprocess.run(['git', 'merge-base', '--is-ancestor', base, sha], check=True)
    # Always compare every registered visual target in both environments.
    os.environ['GITHUB_EVENT_NAME'] = 'workflow_dispatch'
    os.environ['REQUIRE_WEBGL'] = '1'
    RUNS.mkdir(exist_ok=True)
    outcomes = {}
    start = time.monotonic()
    for name, args, timeout in COMMANDS:
        command = [sys.executable, '-m', *args]
        print('BENCHMARK_STEP', name, flush=True)
        try:
            if name == 'tests':
                with (RUNS / 'tests.log').open('w', encoding='utf8') as log:
                    result = subprocess.run(command, stdout=log, stderr=subprocess.STDOUT, timeout=timeout)
                print((RUNS / 'tests.log').read_text(encoding='utf8'), flush=True)
            else:
                result = subprocess.run(command, timeout=timeout)
            outcomes[name] = {'outcome': 'success' if result.returncode == 0 else 'failure'}
        except subprocess.TimeoutExpired:
            outcomes[name] = {'outcome': 'failure'}
    os.environ['CI_STEPS'] = json.dumps(outcomes)
    os.environ['GITHUB_STEP_SUMMARY'] = str(RUNS / 'benchmark-summary.md')
    result = subprocess.run([sys.executable, '-m', 'tools.ci_report', 'publish'])
    summary = json.loads((RUNS / 'summary.json').read_text(encoding='utf8'))
    tests = json.loads((RUNS / 'tests.json').read_text(encoding='utf8'))
    visual_path = RUNS / 'visual/index.json'
    visual = json.loads(visual_path.read_text(encoding='utf8')) if visual_path.exists() else {}
    evidence = dict(mode=mode, sha=sha, base=base, setup_seconds=setup_seconds,
                    replay_seconds=round(time.monotonic() - start, 2), summary=summary, tests=tests,
                    visual_head=visual.get('head'), visual_base=visual.get('base'), visual_pixels=visual.get('pixels'),
                    impact_repro={key: {k: item[k] for k in ('first_sha256','repeat_sha256','repeat_pixels')}
                                  for key, item in visual.get('repro', {}).items() if key.startswith('impact-lab-')})
    (RUNS / 'benchmark.json').write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + '\n')
    print('CI_BENCHMARK ' + json.dumps(evidence, ensure_ascii=False, separators=(',', ':')))
    return int(result.returncode != 0 or not complete(evidence))


def valid_impact_evidence(evidence):
    if 'impact-lab' not in evidence['summary']['visual']['targets']:
        return True
    expected = {f'impact-lab-{size}-head' for size in ('wide', 'tall')}
    expected |= {key+'-base' for key in evidence['visual_pixels'] if key.startswith('impact-lab-')}
    repro = evidence.get('impact_repro')
    if not isinstance(repro, dict) or set(repro) != expected:
        return False
    review = evidence['summary']['visual']['review']
    for key, item in repro.items():
        if not isinstance(item, dict):
            return False
        if any(not isinstance(item.get(k), str) or not re.fullmatch('[0-9a-f]{64}', item[k])
               for k in ('first_sha256', 'repeat_sha256')):
            return False
        count = item.get('repeat_pixels')
        if type(count) is not int or count < 0:
            return False
        if (count == 0) != (item['first_sha256'] == item['repeat_sha256']):
            return False
        if count and ('unstable:'+key not in review or evidence['summary']['status'] != 'REVIEW'):
            return False
    return True


def complete(evidence):
    summary, tests = evidence['summary'], evidence['tests']
    return (summary['sha'] == evidence['sha'] and summary['status'] in ('PASS', 'REVIEW')
            and set(summary['step_outcomes']) == {name for name, _, _ in COMMANDS}
            and all(v == 'success' for v in summary['step_outcomes'].values())
            and tests['ran'] > 0 and summary['ran'] == tests['ran']
            and not any(tests[k] for k in ('failed', 'skipped', 'expected_failures'))
            and summary['visual']['base'] == evidence['base'][:12]
            and evidence['visual_head'] == evidence['sha'] and evidence['visual_base'] == evidence['base']
            and bool(summary['visual']['targets']) and isinstance(evidence['visual_pixels'], dict)
            and len(evidence['visual_pixels']) == summary['visual']['compared']
            and valid_impact_evidence(evidence))


def compare(host, docker):
    if host['mode'] != 'host' or docker['mode'] != 'docker':
        raise ValueError('wrong comparison modes')
    if (host['sha'], host['base']) != (docker['sha'], docker['base']):
        raise ValueError('SHA or comparison baseline differs')
    if not complete(host) or not complete(docker):
        raise ValueError('incomplete replay')
    a, b = host['summary'], docker['summary']
    for key in ('status', 'ran', 'visual', 'combat', 'browser'):
        if a[key] != b[key]:
            raise ValueError('replay result differs: ' + key)
    pixels_equal = host['visual_pixels'] == docker['visual_pixels']
    impact_equal = host.get('impact_repro', {}) == docker.get('impact_repro', {})
    blockers = []
    if a['status'] != 'PASS':
        blockers.append('REVIEW_REQUIRED')
    if not pixels_equal:
        blockers.append('VISUAL_PIXEL_MISMATCH')
    if not impact_equal:
        blockers.append('IMPACT_CAPTURE_MISMATCH')
    return dict(sha=host['sha'], base=host['base'], status=a['status'], tests=a['ran'],
                host={k:host[k] for k in ('setup_seconds','replay_seconds')},
                docker={k:docker[k] for k in ('setup_seconds','replay_seconds')},
                summary_parity=True, parity=not blockers, visual_pixel_counts_equal=pixels_equal,
                impact_capture_hashes_equal=impact_equal, blockers=blockers,
                deployment_authorized=False)


def main():
    parser = argparse.ArgumentParser()
    subs = parser.add_subparsers(dest='action', required=True)
    run = subs.add_parser('run')
    run.add_argument('mode', choices=['host', 'docker'])
    run.add_argument('setup_seconds', type=int)
    cmp = subs.add_parser('compare')
    cmp.add_argument('host', type=Path)
    cmp.add_argument('docker', type=Path)
    args = parser.parse_args()
    if args.action == 'run':
        return execute(args.mode, args.setup_seconds)
    result = compare(json.loads(args.host.read_text()), json.loads(args.docker.read_text()))
    line = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    print('CI_BENCHMARK_COMPARE ' + line)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as out:
        out.write('### Host vs Docker (non-deploying)\n\n```json\n' + line + '\n```\n')
    return int(not result['parity'])


if __name__ == '__main__':
    sys.exit(main())
