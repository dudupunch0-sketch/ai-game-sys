"""Offline, single-person capture. Keep all outputs outside the repository."""
import argparse
import base64
import hashlib
import json
import math
import resource
import time
from pathlib import Path

if __package__:
    from .reference import probe_video, run
    from .motion_rig import build, pose
else:
    from reference import probe_video, run
    from motion_rig import build, pose


def capture(path, seconds, model, folder):
    import cv2
    import mediapipe as mp
    import numpy as np

    source, restricted, video, duration, _ = probe_video(path)
    width, height = video['width'], video['height']
    if not 0 < seconds <= 10 or width * height > 1920 * 1080:
        raise ValueError('최대 10초, 1080p')
    index = str(video['index'])
    data = run('ffprobe', '-v', 'error', *restricted, '-select_streams', index,
               '-show_entries', 'frame=best_effort_timestamp_time', '-read_intervals',
               '%+#301', '-of', 'json', source)
    pts = [float(f['best_effort_timestamp_time']) for f in json.loads(data)['frames']]
    pts = [t for t in pts if t - pts[0] < min(seconds, duration)]
    if not 2 <= len(pts) <= 300 or len(pts)*width*height > 90_000_000:
        raise ValueError('구간을 조정하세요')
    raw = run('ffmpeg', '-nostdin', '-v', 'error', '-xerror', *restricted, '-noautorotate',
              '-i', source, '-map', '0:'+index, '-frames:v', str(len(pts)),
              '-vsync', '0', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-')
    images = np.frombuffer(raw, dtype=np.uint8).reshape(len(pts), height, width, 3)
    frames = []
    def points(group):
        return [[p.x, p.y, p.z, p.visibility] for p in group.landmark]

    start, cpu = time.perf_counter(), time.process_time()
    with mp.solutions.pose.Pose(model_complexity=int(model == 'full'),
                                smooth_landmarks=False) as estimator:
        for t, image in zip(pts, images):
            result = estimator.process(image)
            if not result.pose_world_landmarks:
                raise ValueError(f'{t}s 전신 누락, 구간 검토 필요')
            frames.append(dict(t=t, screen=points(result.pose_landmarks),
                               world=points(result.pose_world_landmarks)))
    print(model, len(pts), 'wall, cpu, maxrss KiB', time.perf_counter()-start,
          time.process_time()-cpu, resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
    for i, image in enumerate(images):
        cv2.imwrite(str(folder/f'{i}.jpg'), image[:, :, ::-1])
    weight = Path(mp.__file__).parent/'modules/pose_landmark'/f'pose_landmark_{model}.tflite'
    return dict(model=model, version=mp.__version__, width=width, height=height,
                weights=hashlib.sha256(weight.read_bytes()).hexdigest(), frames=frames)


def save(path, obj):
    path.write_text(json.dumps(obj, allow_nan=False, separators=(',', ':')), encoding='utf8')


def assemble(folder):
    from statistics import median
    raw = json.loads((folder/'raw.json').read_text())
    frames = raw['frames']
    width, height = raw['width'], raw['height']
    screen = [f['screen'] for f in frames]
    hips = [sum(p[k][1] for k in (23, 24))/2 for p in screen]
    torsos = [y-(p[11][1]+p[12][1])/2 for y,p in zip(hips, screen)]
    scale = median(torsos)
    if scale <= 0:
        raise ValueError('정면 직립 구간 필요')
    ground = [sorted(p[k][1] for p in screen)[int(.9*len(frames))] for k in (31,32)]
    for corrected in (True, False):
        samples = frames
        if corrected:
            samples = list(frames)
            for i in range(1,len(frames)-1):
                if frames[i+1]['t']-frames[i-1]['t'] > .12:
                    continue
                samples[i] = dict(frames[i], world=[
                    [(a+2*b+c)/4 for a,b,c in zip(prev,cur,nxt)][:3]+[cur[3]]
                    for prev,cur,nxt in zip(*(f['world'] for f in frames[i-1:i+2]))])
        clip = build(samples)
        if corrected:
            bind = clip["bones"]
        else:
            clip["bones"] = bind  # Both views must use the same character.
        clip.update({k:raw[k] for k in ('model','source','weights','credit')})
        clip.update(mediapipe=raw['version'], filter='centered 1:2:1' if corrected else 'none',
                    contact='toe height and speed heuristic; L,R', lift='screen estimate, m')
        for i,f in enumerate(clip['frames']):
            f['lift'] = (median(hips)-hips[i])*clip['bones']['neck']['length']/scale
            contacts = []
            for k,g in zip((31,32),ground):
                a,b = max(i-1,0),min(i+1,len(frames)-1)
                speed = math.hypot((screen[b][k][0]-screen[a][k][0])*width/height,
                                   screen[b][k][1]-screen[a][k][1])/(frames[b]['t']-frames[a]['t'])
                contacts.append(screen[i][k][3] >= .6 and screen[i][k][1] >= g-.08*scale and speed < scale)
            f['contact'] = contacts
        path = folder/('motion.json' if corrected else 'unfiltered.json')
        save(path, clip)
        loaded = json.loads(path.read_text())
        for i,frame in enumerate(frames):
            key = 'smooth' if corrected else 'raw'
            frame[key] = pose(loaded,i)
            frame.update(contact=loaded['frames'][i]['contact'], lift=loaded['frames'][i]['lift'])
            if not corrected:
                frame['jpg'] = base64.b64encode((folder/f'{i}.jpg').read_bytes()).decode()
    for frame in frames:
        del frame['world']
    raw['bones'] = loaded['bones']
    template = Path(__file__).with_name('motion_lab.html').read_text(encoding='utf8')
    payload = json.dumps(raw,allow_nan=False).replace('<', r'\u003c')
    (folder/'lab.html').write_text(template.replace('/*DATA*/',payload), encoding='utf8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('video', type=Path)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--seconds', type=float, default=2.7)
    parser.add_argument('--model', choices=['lite', 'full'], default='full')
    parser.add_argument('--credit', required=True)
    args = parser.parse_args()
    folder = args.folder
    folder.mkdir(parents=True)
    raw = capture(args.video, args.seconds, args.model, folder)
    raw['credit'] = args.credit
    with args.video.open('rb') as source:
        raw['source'] = hashlib.file_digest(source, 'sha256').hexdigest()
    save(folder/'raw.json', raw)
    assemble(folder)


if __name__ == '__main__':
    main()
