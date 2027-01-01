import unittest, runpy
from pathlib import Path
from types import SimpleNamespace
import numpy as np
job=runpy.run_path(str(Path(__file__).resolve().parents[1]/'lhm-job.py'))
class Session(unittest.TestCase):
    def test_roundtrip(self):
        class Tensor:
            def __init__(self,*size): self.a=np.ones(size,dtype=np.float32)
            def __getattr__(self,k): return lambda:self
            def numpy(self):return self.a
        model=SimpleNamespace(offset_xyz=Tensor(11,3),opacity=Tensor(11,1),rotation=Tensor(11,4),scaling=Tensor(11,3),shs=Tensor(11,1,3))
        job['freeze']([model],Tensor(1,11,3),Tensor(1,55,4,4),Tensor(1,10))
        payload=job['freeze'].__globals__['checkpoint']
        self.assertEqual(job['model_data'](payload)['points'].shape,(1,11,3))
        with self.assertRaises(ValueError):job['model_data'](payload.replace(b'LHM-500M-317',b'LHM-500M-300'))
    def test_shared_motion(self):
        payload={'cuts':[dict(section=i,tick=i*180,frames=[[0]*36+[.23]]) for i in range(3)],'cameras':['front','left','head']}
        takes=job['schedule'](payload)
        self.assertEqual(len(takes),9)
        self.assertIs(takes[0][-1],takes[2][-1])
        self.assertEqual(takes[0][-1][0]['jaw_pose'],[.23,0,0])
        payload['cameras']=['head','head']
        with self.assertRaises(ValueError):job['schedule'](payload)
    def test_orbit(self):
        for deg in [-38,0,38]:
            m=np.array(job['orbit'](deg,[0,0,3.8]))
            np.testing.assert_allclose(m @ [0,0,3.8,1],[0,0,3.8,1],atol=1e-6)
            self.assertAlmostEqual(np.linalg.det(m),1)
if __name__=='__main__':unittest.main()
