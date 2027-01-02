"""Prepare local evidence for reviewing a short game development clip."""
import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

SITES = ('instagram.com', 'youtube.com', 'youtu.be', 'tiktok.com', 'x.com',
         'twitter.com', 'threads.com', 'threads.net', 'reddit.com', 'redd.it',
         'bsky.app', 'facebook.com', 'vimeo.com')


def run(*args, timeout=90):
    return subprocess.run(args, capture_output=True, check=True, timeout=timeout).stdout


def fetch(url, folder):
    u = urlsplit(url)
    if (u.scheme != 'https' or u.username is not None or u.port not in (None, 443)
            or not any(u.hostname == s or (u.hostname or '').endswith('.' + s) for s in SITES)):
        raise ValueError('지원하는 SNS의 HTTPS 주소를 사용하세요.')
    try:
        run(sys.executable, '-m', 'yt_dlp', '--ignore-config', '--compat-options', 'no-certifi', '--no-playlist',
            '--playlist-items', '1', '--max-filesize', '200M', '--retries', '1',
            '--socket-timeout', '12', '-f', 'bv*[height<=1920]+ba/b[height<=1920]/b',
            '-o', str(folder / 'clip.%(ext)s'), '--', url, timeout=150)
    except subprocess.CalledProcessError as exc:
        msg = exc.stderr.lower()
        if b'no module named' in msg:
            raise ValueError('yt-dlp 설치 필요') from None
        if any(k in msg for k in (b'login required', b'log in', b'sign in', b'private video')):
            raise ValueError('로그인 또는 접근 권한 필요') from None
        raise ValueError('영상 확보 실패. 네트워크, 공개 범위 및 추출기 지원 여부 확인 필요') from None
    files = list(folder.glob('clip.*'))
    if len(files) != 1 or files[0].suffix == '.part':
        raise ValueError('단일 영상 확보 실패 또는 크기 초과')
    return files[0], u.hostname


def overview(folder, frames):
    from PIL import Image, ImageDraw
    cols = min(4, len(frames))
    sheet = Image.new('RGB', (cols * 300, math.ceil(len(frames) / cols) * 400), '#161b22')
    draw = ImageDraw.Draw(sheet)
    for i, frame in enumerate(frames):
        x, y = i % cols * 300, i // cols * 400
        with Image.open(folder / frame['file']) as im:
            im.thumbnail((296, 370))
            sheet.paste(im, (x + (300 - im.width) // 2, y + (370 - im.height) // 2))
        draw.text((x + 8, y + 375), f"{frame['seek_seconds']:.2f}s", fill='white')
    sheet.save(folder / 'overview.jpg', quality=90)


def probe_video(path):
    source = str(path.resolve(strict=True))
    restricted = ('-protocol_whitelist', 'file', '-format_whitelist', 'mov,matroska,webm')
    meta = json.loads(run('ffprobe', '-v', 'error', *restricted, '-show_streams',
                          '-show_format', '-of', 'json', source))
    tracks = meta['streams']
    video = next((s for s in tracks if s['codec_type'] == 'video'
                  and not s['disposition']['attached_pic']), None)
    if not video:
        raise ValueError('영상 트랙 없음')
    duration = float(video.get('duration') or meta['format'].get('duration', 0))
    if not 0 < duration <= 600 or video['width'] * video['height'] > 9000000:
        raise ValueError('길이 또는 해상도 범위 초과, 혹은 길이 미상')
    ff = ('ffmpeg', '-nostdin', '-v', 'error', '-xerror', *restricted)
    track = ('-map', f"0:{video['index']}")
    # Decode consecutive frames first. A cover image alone is not a clip.
    raw = run(*ff, '-i', source, *track, '-frames:v', '2', '-vf', 'scale=1:1',
              '-vsync', '0', '-pix_fmt', 'gray', '-f', 'rawvideo', '-')
    if len(raw) < 2:
        raise ValueError('연속 영상 프레임 확인 실패')
    return source, restricted, video, duration, tracks


def inspect(path, folder):
    source, restricted, video, duration, tracks = probe_video(path)
    ff = ('ffmpeg', '-nostdin', '-v', 'error', '-xerror', *restricted)
    track = ('-map', f"0:{video['index']}")
    frames = []
    count = min(12, max(1, math.ceil(duration * 2)))
    for i in range(count):
        t = duration * i / count
        image = folder / f'frame-{i:02}.jpg'
        run(*ff, '-ss', str(t), '-i', source, *track, '-frames:v', '1',
            '-vf', 'scale=min(1280\\,iw):-2', '-q:v', '2', str(image))
        if image.exists() and image.stat().st_size:
            frames.append(dict(seek_seconds=t, file=image.name))
    if not frames:
        raise ValueError('장면 추출 실패')
    overview(folder, frames)
    audio = 'absent'
    if any(s['codec_type'] == 'audio' for s in tracks):
        wav = folder / 'audio.wav'
        try:
            run(*ff, '-i', source, '-map', '0:a:0', '-ac', '1', '-ar', '16000',
                '-t', str(duration), str(wav))
            audio = 'decoded' if wav.stat().st_size > 100 else 'failed'
        except (subprocess.SubprocessError, OSError):
            audio = 'failed'
        if audio == 'failed':
            wav.unlink(missing_ok=True)
    return dict(video='sampled', seconds=duration, audio=audio, frames=frames)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    args = parser.parse_args()
    root = Path('runs/references').resolve()
    root.mkdir(parents=True, exist_ok=True)
    out = Path(tempfile.mkdtemp(dir=root))
    report = {'video': 'unverified', 'audio': 'unverified'}
    try:
        with tempfile.TemporaryDirectory(dir=out) as tmp:
            path, origin = (fetch(args.source, Path(tmp)) if '://' in args.source
                            else (Path(args.source), 'local'))
            report.update(origin=origin, **inspect(path, out))
    except (ValueError, ImportError, OSError, subprocess.SubprocessError) as exc:
        report['error'] = str(exc) if type(exc) is ValueError else type(exc).__name__
    (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(out / 'report.json', report.get('error', report['video']), report['audio'])
    return int('error' in report or report['audio'] == 'failed')


if __name__ == '__main__':
    sys.exit(main())
