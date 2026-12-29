from unittest.mock import patch
import tempfile,unittest
from pathlib import Path
from scipy.io import wavfile
import numpy as np
import remix,train

class RemixTest(unittest.TestCase):
    def test_alignment_and_exact_sum(self):
        with tempfile.TemporaryDirectory(dir='.') as tmp:
            root=Path(tmp)
            for k,name in enumerate(['first','second']):
                d=root/name;d.mkdir()
                t=np.arange(96000)/48000
                for j,label in enumerate(['kick','snare','bass']):
                    y=(.2*np.sin(t*(200+j*300+k*20))).astype('f')
                    wavfile.write(d/(label+'.wav'),48000,np.column_stack([y,y]))
            self.assertEqual(len(remix.songs(root)),2)
            song=remix.read_song(d)
            rng=np.random.default_rng(9)
            masks=set()
            for _ in range(15):
                block=remix.remix(song,rng)
                self.assertAlmostEqual(abs(block.sum(0)).max(),.9,places=5)
                masks.add(tuple(np.flatnonzero(abs(block).max(1))))
            self.assertGreater(len(masks),1)
            x,y=train.examples(block)
            self.assertTrue(np.allclose(y.sum(1),1))
            self.assertTrue(np.all(y[:,[2,4,5]]==0))
            candidate=root/'candidate.js'
            with patch('sys.argv',['remix.py',str(root),'--examples','2','--epochs','1','--output',str(candidate)]):
                remix.main()
            self.assertTrue(candidate.stat().st_size>1000)
            wavfile.write(d/'kick.wav',48000,np.zeros(30000,dtype='f'))
            with self.assertRaises(ValueError):remix.read_song(d)

if __name__=='__main__':unittest.main()
