import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from tools import reference


class Reference(unittest.TestCase):
    def test_link(self):
        with tempfile.TemporaryDirectory() as d, patch.object(reference, 'run') as run:
            for url in ('https://instagram.com.invalid/a', 'https://me@instagram.com/a', 'file:///etc'):
                with self.assertRaises(ValueError):
                    reference.fetch(url, Path(d))
            run.assert_not_called()
            run.side_effect = subprocess.CalledProcessError(1, 'test', stderr=b'Login required')
            with self.assertRaisesRegex(ValueError, '로그인'):
                reference.fetch('https://www.instagram.com/reel/example/', Path(d))

    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'requires FFmpeg')
    def test_samples(self):
        for scenario in ('single', 'html', 'silent', 'audio'):
            with self.subTest(scenario=scenario), tempfile.TemporaryDirectory() as d:
                folder = Path(d)
                path = folder / 'test.mp4'
                if scenario == 'html':
                    path.write_text('<html>login</html>')
                    with self.assertRaises(subprocess.CalledProcessError):
                        reference.inspect(path, folder)
                    continue
                extra = ['-f', 'lavfi', '-i', 'sine'] if scenario == 'audio' else []
                if scenario == 'single':
                    extra = ['-frames:v', '1']
                reference.run('ffmpeg', '-f', 'lavfi', '-i', 'testsrc2=size=96x64',
                              *extra, '-c:v', 'mpeg4', '-t', '1', str(path))
                if scenario == 'single':
                    with self.assertRaises(ValueError):
                        reference.inspect(path, folder)
                    continue
                report = reference.inspect(path, folder)
                self.assertEqual(report['audio'], 'decoded' if extra else 'absent')
                self.assertTrue((folder / 'overview.jpg').exists())
                self.assertEqual(len(report['frames']), 2)
