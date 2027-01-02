"""Fixed-camera blade tracking. Requires numpy and opencv-python-headless.

python tools/blade_tracker.py DIRECTORY LABELS OUTPUT [--stride 3]
DIRECTORY contains raw.json and index.jpg frames. Keep every stride-th
label and both endpoints. Remaining labels score both predictions only. The report lists review indices and the true manual subset
because sword_track.annotate treats all dense keys as manual.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np


def refine(frame, background, prior):
    """Search nearby rays for a continuous foreground stripe along the blade."""
    scale = frame.shape[0] / 672
    foreground = cv2.absdiff(frame, background).max(axis=2)
    mask = cv2.GaussianBlur(np.minimum(foreground / 65., 1.), (0, 0), 2 * scale)
    x, y, degrees = prior
    turn, offset = np.meshgrid(np.arange(-24, 25, .5), np.arange(-22, 23, 2))
    turn, offset = turn.ravel(), offset.ravel()
    theta = np.radians(degrees + turn)
    c, s = np.cos(theta), np.sin(theta)
    radius = np.arange(38, 215, 4) * scale

    def sample(distance):
        px = x + s * distance * scale
        py = y + c * distance * scale
        u = px[:, None] + c[:, None] * radius
        v = py[:, None] - s[:, None] * radius
        return cv2.remap(mask, u.astype('f'), v.astype('f'), cv2.INTER_LINEAR)

    center = sample(offset)
    contrast = center - .5 * (sample(offset + 24) + sample(offset - 24))
    score = contrast.mean(axis=1) - .0006 * turn**2 - .0005 * offset**2
    j = score.argmax()
    if score[j] < .18 or center[j].mean() < .35:
        return prior, True
    delta = [s[j] * offset[j] * scale, c[j] * offset[j] * scale, turn[j]]
    return prior + np.array(delta), bool(abs(turn[j]) >= 18 or abs(offset[j]) >= 18)


def track(directory, labels, stride=3):
    raw = json.loads((directory / 'raw.json').read_text())
    times = np.array([frame['t'] for frame in raw['frames']])
    if stride < 1 or len(labels) < 2 or any(
            len(row) != 4 or type(row[0]) is not int for row in labels):
        raise ValueError('expected integer frame indices and positive stride')
    points = np.asarray(labels, dtype=float)
    ids = points[:, 0].astype(int)
    if (points.shape != (len(ids), 4) or not np.isfinite(points).all()
            or ids[0] < 0 or ids[-1] >= len(times) or np.any(np.diff(ids) <= 0)
            or not np.isfinite(times).all() or np.any(np.diff(times) <= 0)):
        raise ValueError('invalid labels or timestamps')
    keep = np.arange(len(ids)) % stride == 0
    keep[-1] = True
    anchors = ids[keep]
    values = points[keep, 1:]
    if np.any(abs(np.diff(values[:, 2])) >= 180):
        raise ValueError('add intermediate labels or unwrap blade angles')
    indices = range(ids[0], ids[-1] + 1)
    images = [cv2.imread(str(directory / f'{i}.jpg')) for i in indices]
    if any(im is None or im.shape[:2] != (raw['height'], raw['width']) for im in images):
        raise ValueError('missing frame or mismatched resolution')
    bg = np.median(images[::max(1, len(images)//15)], axis=0).astype('uint8')
    t = times[anchors]
    slopes = np.gradient(values, t, axis=0)
    baseline, candidate, review = [], [], []
    manual = dict(zip(anchors, values))
    for i, im in zip(indices, images):
        if i in manual:
            baseline.append(manual[i])
            candidate.append(manual[i])
            continue
        j = np.searchsorted(anchors, i) - 1
        a, b = values[j:j+2]
        dt = t[j+1] - t[j]
        u = (times[i] - t[j]) / dt
        linear = a + u * (b - a)
        baseline.append(linear)
        # Time-aware cubic Hermite prior retains changes of speed at each anchor.
        v = (b - a) / dt
        prior = linear + dt*u*(1-u)*((1-u)*(slopes[j]-v) - u*(slopes[j+1]-v))
        prediction, weak = refine(im, bg, prior)
        candidate.append(prediction)
        if weak or abs(v[2]) > 400:
            review.append(int(i))
    baseline, candidate = map(np.asarray, (baseline, candidate))
    report = dict(manual=anchors.tolist(), heldOut=ids[~keep].tolist(), review=review)
    if not keep.all():
        def errors(track):
            diff = track[ids[~keep]-ids[0]] - points[~keep, 1:]
            return dict(gripPx=np.linalg.norm(diff[:, :2], axis=1).mean().item(),
                        angleDeg=np.abs(diff[:, 2]).mean().item())
        report.update(linear=errors(baseline), tracked=errors(candidate))
    return [[int(i), *p.tolist()] for i, p in zip(indices, candidate)], report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('directory', 'labels', 'output'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--stride', type=int, default=3)
    args = parser.parse_args()
    keys, report = track(args.directory, json.loads(args.labels.read_text()), args.stride)
    args.output.write_text(json.dumps(keys, allow_nan=False))
    summary = json.dumps(report, indent=2, allow_nan=False)
    args.output.with_suffix('.report.json').write_text(summary)
    print(summary)
