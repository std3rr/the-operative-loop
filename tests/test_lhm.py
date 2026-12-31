"""CPU checks for the Studio MP4 adapter. Run python tests/test_lhm.py."""
import runpy
import unittest
from pathlib import Path
from types import SimpleNamespace

job = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'lhm-job.py'))

class Image:
    shape = (3, 768, 576)
    def new_zeros(self, size):
        return 0, size
    def new_ones(self, size):
        return 1, size

class RasterTests(unittest.TestCase):
    def call(self, result):
        class Raster:
            def forward(self, *, colors_precomp):
                return result
        renderer = SimpleNamespace(GaussianRasterizer=Raster)
        job['adapt_mp4'](renderer)
        return renderer.GaussianRasterizer().forward(colors_precomp=None)

    def test_white_composite(self):
        pair = Image(), object()
        with self.assertRaises(ValueError):
            rgb, radii, depth, alpha = pair
        self.assertEqual(self.call(pair), (*pair, (0,(1,768,576)), (1,(1,768,576))))

    def test_native(self):
        full = tuple(object() for _ in range(4))
        self.assertIs(self.call(full), full)

    def test_unknown(self):
        with self.assertRaises(ValueError):
            self.call((Image(), None, None))

if __name__ == '__main__':
    unittest.main()
