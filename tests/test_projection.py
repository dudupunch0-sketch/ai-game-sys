import subprocess
import unittest
from pathlib import Path


class Projection(unittest.TestCase):
    def test_near_plane_and_guardrail(self):
        subprocess.run(['node', str(Path(__file__).with_name('projection.cjs'))],
                       check=True, timeout=25)

    def test_world_chunks(self):
        subprocess.run(['node', str(Path(__file__).with_name('world.cjs'))],
                       check=True, timeout=25)

    def test_scene_defaults_and_adaptive_resolution(self):
        subprocess.run(['node', str(Path(__file__).with_name('effects.cjs'))],
                       check=True, timeout=10)
