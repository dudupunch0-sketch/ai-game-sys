import subprocess
import unittest
from pathlib import Path


class Projection(unittest.TestCase):
    def test_near_plane_and_guardrail(self):
        subprocess.run(['node', str(Path(__file__).with_name('projection.cjs'))],
                       check=True, timeout=25)
