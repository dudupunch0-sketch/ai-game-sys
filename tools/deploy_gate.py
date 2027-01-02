"""Fail closed on incomplete or unreviewed same-run verification."""
import argparse
import hashlib
import os
import subprocess
import json
from pathlib import Path
import re
import zlib

REQUIRED = frozenset({
    'checkout', 'node', 'python', 'browser_cache', 'install', 'ffmpeg',
    'crow_spec', 'crow_intent', 'drive_spec', 'flight_spec',
    'drive_intent', 'flight_intent', 'tests', 'preview',
    'baseline', 'visual', 'combat', 'health',
})


def validate(report, tests, sha, approved_visual=False):
    if not re.fullmatch(r'[0-9a-f]{40}', sha) or report.get('sha') != sha:
        raise ValueError('verification SHA mismatch')
    if report.get('status') != 'PASS' and not (approved_visual and report.get('status') == 'REVIEW'):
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
        if not isinstance(section, dict) or (section.get('review') != [] and not (key == 'visual' and approved_visual and report.get('status') == 'REVIEW')):
            raise ValueError('missing or unreviewed ' + key)
    return sha


REPO = 'dudupunch0-sketch/ai-game-sys'
OWNER_ID = 249441296
OWNER = 'dudupunch0-sketch'
APPROVAL_ISSUE = 2
SHA256 = re.compile(r'[0-9a-f]{64}')
SCENE = re.compile(r'[a-z0-9-]+-(wide|tall)')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def valid_sheet(data):
    """Check the non-interlaced RGB PNGs emitted by builder.visual without Pillow."""
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):
        return False
    pos, stride, size = 8, 0, 0
    compressed = bytearray()
    while pos + 12 <= len(data):
        end = pos + 8 + int.from_bytes(data[pos:pos+4], 'big')
        if end + 4 > len(data):
            return False
        kind, body = data[pos+4:pos+8], data[pos+8:end]
        if zlib.crc32(data[pos+4:end]) != int.from_bytes(data[end:end+4], 'big'):
            return False
        if pos == 8:
            if kind != b'IHDR' or len(body) != 13 or body[8:] != bytes([8, 2, 0, 0, 0]):
                return False
            stride = 1 + 3 * int.from_bytes(body[:4], 'big')
            size = stride * int.from_bytes(body[4:8], 'big')
            if stride <= 1 or not 0 < size <= 32 * 1024 * 1024:
                return False
        elif kind == b'IDAT':
            compressed.extend(body)
        elif kind == b'IEND':
            if body or end + 4 != len(data):
                return False
            decoder = zlib.decompressobj()
            try:
                rows = decoder.decompress(compressed, size + 1)
            except zlib.error:
                return False
            return (decoder.eof and not decoder.unused_data and len(rows) == size
                    and all(f <= 4 for f in rows[::stride]))
        elif not kind[0] & 32:
            return False
        pos = end + 4
    return False


def review_packet(reports, sha, run_id, live_base):
    """Bind an approval to the actual same-run, stable visual artifacts."""
    report = json.loads((reports/'summary.json').read_text(encoding='utf8'))
    tests = json.loads((reports/'tests.json').read_text(encoding='utf8'))
    validate(report, tests, sha, approved_visual=True)
    if report['status'] != 'REVIEW' or not re.fullmatch(r'[1-9][0-9]*', run_id):
        raise ValueError('not an eligible review run')
    index_path = reports/'visual/index.json'
    index = json.loads(index_path.read_text(encoding='utf8'))
    if not re.fullmatch(r'[0-9a-f]{40}', live_base) or index.get('base') != live_base or index.get('head') != sha:
        raise ValueError('stale visual base or head')
    visual = report['visual']
    review = visual.get('review')
    if not isinstance(review, list) or not review or len(set(review)) != len(review):
        raise ValueError('missing or duplicate visual reviews')
    if visual.get('base') != live_base[:12] or visual.get('targets') != index.get('targets') or review != index.get('review'):
        raise ValueError('visual summary mismatch')
    pixels = index.get('pixels')
    if not isinstance(pixels, dict) or len(pixels) != visual.get('compared'):
        raise ValueError('visual pixel evidence missing')
    targets = visual.get('targets')
    if not isinstance(targets, list) or not targets or any(not isinstance(t,str) for t in targets) or len(set(targets)) != len(targets):
        raise ValueError('visual targets missing or invalid')
    expected = {target+'-'+size for target in targets for size in ('wide','tall')}
    if set(pixels) != expected:
        raise ValueError('visual viewport evidence incomplete')
    if any(type(n) is not int or n < 0 for n in pixels.values()) or set(review) != {k for k,n in pixels.items() if n}:
        raise ValueError('non-pixel, unstable, or incomplete review')
    repro = index.get('repro', {})
    frames = {}
    for key in sorted(review):
        if not SCENE.fullmatch(key) or key.rsplit('-',1)[0] not in visual['targets']:
            raise ValueError('unsupported review: ' + key)
        frame = {}
        for side in ('base','head'):
            item = repro.get(key+'-'+side)
            if not isinstance(item, dict) or type(item.get('repeat_pixels')) is not int or item['repeat_pixels'] != 0:
                raise ValueError('unstable or missing repeat: ' + key)
            first = item.get('first_sha256')
            if not isinstance(first,str) or not SHA256.fullmatch(first) or first != item.get('repeat_sha256'):
                raise ValueError('repeat hash mismatch: ' + key)
            frame[side+'_rgb_sha256'] = first
        path = reports/'visual'/(key+'.png')
        if not valid_sheet(path.read_bytes()):
            raise ValueError('invalid visual artifact: ' + key)
        frames[key] = dict(frame, diff_pixels=pixels[key], sheet_sha256=digest(path))
    return dict(version=1, sha=sha, base=live_base, run_id=run_id,
                summary_sha256=digest(reports/'summary.json'),
                tests_sha256=digest(reports/'tests.json'),
                visual_sha256=digest(index_path), frames=frames)


def approved_comment(packet, comments):
    """Only unedited, owner-authored exact-packet decisions count."""
    decision = None
    for comment in sorted(comments, key=lambda c: c['id']):
        user = comment.get('user') or {}
        if user.get('id') != OWNER_ID or user.get('login') != OWNER or comment.get('author_association') != 'OWNER':
            continue
        if not comment.get('created_at') or comment.get('created_at') != comment.get('updated_at'):
            continue
        try:
            record = json.loads(comment['body'])
        except (KeyError, TypeError, ValueError):
            continue
        if not isinstance(record, dict) or record.get('type') != 'DG-001 visual approval' or record.get('packet') != packet:
            continue
        if record.get('decision') == 'deny':
            decision = None
        elif record.get('decision') == 'approve' and record.get('method') in ('worker','worker+neon','worker+digda') and isinstance(record.get('reason'),str) and record['reason'].strip():
            decision = comment['id']
    if decision is None:
        raise ValueError('exact visual approval not found')
    return decision


def live_comments():
    if os.environ.get('GITHUB_REPOSITORY') != REPO:
        raise ValueError('approval repository mismatch')
    raw = subprocess.check_output(['gh','api','--paginate','--slurp',
                                   f'repos/{REPO}/issues/{APPROVAL_ISSUE}/comments?per_page=100'], text=True)
    return [comment for page in json.loads(raw) for comment in page]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--sha', required=True)
    parser.add_argument('--reports', type=Path, required=True)
    parser.add_argument('--run-id')
    parser.add_argument('--live-base')
    parser.add_argument('--packet-only', action='store_true')
    args = parser.parse_args()
    report = json.loads((args.reports / 'summary.json').read_text(encoding='utf8'))
    tests = json.loads((args.reports / 'tests.json').read_text(encoding='utf8'))
    if args.packet_only or report.get('status') == 'REVIEW':
        packet = review_packet(args.reports, args.sha, args.run_id or '', args.live_base or '')
        print('VISUAL_REVIEW_PACKET ' + json.dumps(packet, sort_keys=True, separators=(',',':')), flush=True)
        if args.packet_only:
            return
        comment = approved_comment(packet, live_comments())
        print(f'DEPLOY_GATE APPROVED_VISUAL {args.sha} comment={comment}')
    else:
        print('DEPLOY_GATE PASS ' + validate(report, tests, args.sha))


if __name__ == '__main__':
    main()
