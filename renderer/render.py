"""Local offline LivePortrait renderer for operative.score v1."""
import argparse, json, subprocess, sys
from pathlib import Path
import cv2 as cv
import torch
import yaml
import numpy as np
from landmarks import track


def load_models(root, weights):
    sys.path.insert(0, str(root.resolve()))
    from src.modules.appearance_feature_extractor import AppearanceFeatureExtractor
    from src.modules.motion_extractor import MotionExtractor
    from src.modules.spade_generator import SPADEDecoder
    from src.modules.warping_network import WarpingNetwork
    config = yaml.safe_load((root/'src/config/models.yaml').read_text())['model_params']
    def build(cls, name):
        model = cls(**config[name+'_params'])
        model.load_state_dict(torch.load(weights/(name+'.pth'), map_location='cpu', weights_only=True))
        return model.eval().to(device)
    return (build(MotionExtractor,'motion_extractor'),build(AppearanceFeatureExtractor,'appearance_feature_extractor'),
            build(WarpingNetwork,'warping_module'),build(SPADEDecoder,'spade_generator'))


def controls(score):
    rows = np.array(score['frames'], dtype=float)
    mapping = score['map']
    if (score.get('format')!='operative.score' or score.get('version')!=1 or
        rows.ndim!=2 or rows.shape[1]!=9 or not np.isfinite(rows).all() or
        len(rows)<2 or np.any(np.diff(rows[:,0])<=0) or np.max(abs(rows[:,1:]))>1 or
        len(mapping)!=13 or any(type(i)!=int or not -1<=i<8 for i in mapping)):
        raise ValueError('Invalid Performance Score')
    def at(t):
        return [np.interp(t,rows[:,0],rows[:,i+1]) if i>=0 else 0 for i in mapping]
    return at


def delta(values, kp):
    # Experimental expression offsets in the LivePortrait human keypoint basis.
    d = torch.zeros_like(kp)
    order = lambda a,b: sorted([a,b],key=lambda i:float(kp[0,i,0]))
    for side,(eye,lid,brow) in enumerate(zip(order(11,15),order(13,16),order(1,2))):
        opening = values[11+side]+.38*values[2+side]-values[8+side]
        d[0,eye,1] -= .019*opening
        d[0,lid,1] += .006*opening
        d[0,brow,1] -= .012*values[side]
    smile = values[10]
    for i,amount in [(20,-.010),(14,-.020),(17,.0065),(13,-.00275),(16,-.00275),(3,-.0035),(7,-.0035)]:
        d[0,i,1] += smile*amount
    d[0,17,2] += smile*.003
    d[0,17,1] += .018*values[4]
    return d


@torch.inference_mode()
def draw(models, frame, points, values):
    from src.utils.camera import get_rotation_matrix,headpose_pred_to_degree
    motion,appearance,warp,decode = models
    left,right=points[[33,133]].mean(0),points[[263,362]].mean(0)
    axis=right-left
    size=np.linalg.norm(axis)
    if size<10:return frame
    mid=(left+right)/2
    mat=cv.getRotationMatrix2D(tuple(mid),np.degrees(np.arctan2(axis[1],axis[0])),128/size)
    mat[:,2]+=np.array([256,202])-mid
    crop=cv.warpAffine(frame,mat,(512,512),borderMode=cv.BORDER_REFLECT_101)
    x=torch.from_numpy(cv.cvtColor(cv.resize(crop,(256,256)),cv.COLOR_BGR2RGB)).to(device).permute(2,0,1)[None].float()/255
    info=motion(x)
    rot=get_rotation_matrix(*(headpose_pred_to_degree(info[k]) for k in ('pitch','yaw','roll')))
    scale=info['scale'][...,None]
    p=(info['kp'].view(1,21,3)@rot+info['exp'].view(1,21,3))*scale
    p[:,:,:2]+=info['t'][:,None,:2]
    target=p+scale*delta(values,p)
    pred=decode(warp(appearance(x),kp_source=p,kp_driving=target)['out'])
    rgb=(pred[0].permute(1,2,0).clamp(0,1)*255).byte().cpu().numpy()
    out=cv.cvtColor(rgb,cv.COLOR_RGB2BGR)
    y,x=np.ogrid[:512,:512]
    mask=np.clip((1-((x-256)/156)**2-((y-251)/184)**2)*3,0,1).astype('float32')
    diff=(out.astype('float32')-crop)*mask[:,:,None]
    diff=cv.warpAffine(diff,cv.invertAffineTransform(mat),frame.shape[1::-1])
    return np.clip(frame+diff,0,255).astype('uint8')


def run(a):
    score=json.loads(a.score.read_text())
    at=controls(score)
    models=load_models(a.repo,a.weights)
    cap=cv.VideoCapture(str(a.target))
    duration=cap.get(cv.CAP_PROP_FRAME_COUNT)/cap.get(cv.CAP_PROP_FPS)
    cap.release()
    start=score['start']
    length=score['frames'][-1][0]-start
    n=min(round(length*a.fps),a.limit)
    if not 0<length<=90 or n<1 or duration<=0:raise ValueError('Bad duration')
    # Cache geometry, not decoded frames. Decode target on demand for reverse passes.
    coords=[p for _,_,p in track(a.target,a.task)]
    cap=cv.VideoCapture(str(a.target))
    cmd=['ffmpeg','-loglevel','error','-n','-f','rawvideo','-pix_fmt','bgr24','-s',
         '%dx%d'%(cap.get(3),cap.get(4)),'-r',str(a.fps),'-i','-']
    if a.audio:cmd+=['-ss',str(start),'-t',str(n/a.fps),'-i',str(a.audio),'-map','0:v','-map','1:a?','-c:a','aac']
    cmd+=['-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(a.output)]
    clock=score.get('transport',{})
    lo,hi = (0.,1.) if a.fit else (clock.get('lo',0.),clock.get('hi',1.))
    if not 0<=lo<hi<=1:raise ValueError('Bad range')
    span=length if a.fit else (60*clock['beats']/clock['bpm'] if clock.get('beats') else duration*(hi-lo))
    if not np.isfinite(span) or span<=0:raise ValueError('Bad timing')
    knots = [] if a.fit else (clock.get('knots') or [])
    times = [r[0] for r in knots]
    positions = [r[1] for r in knots]
    if len(times)>4000 or any(not 0<=v<=1 for v in positions) or times!=sorted(times):
        raise ValueError('Bad choreography')
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i in range(n):
            t=start+i/a.fps
            phase=(i/a.fps if a.fit else t)/span
            f=phase%1
            if clock.get('ease'):f=f*f*(3-2*f)
            if clock.get('bounce') and int(phase)%2:f=1-f
            if times and t<=times[-1]:
                f=float(np.interp(t,times,positions))
            j=min(len(coords)-1,int((lo+f*(hi-lo))*len(coords)))
            if int(cap.get(1))!=j:cap.set(1,j)
            ok,frame=cap.read()
            if not ok:raise ValueError('Target decode')
            if coords[j] is not None:frame=draw(models,frame,coords[j],at(t))
            proc.stdin.write(frame.tobytes())
            if i%5==0:print(i+1,n,flush=True)
    if proc.returncode:raise RuntimeError('ffmpeg failed')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ['repo','weights','task','target','score','output','audio']:
        parser.add_argument('--'+name,type=Path,required=name!='audio')
    parser.add_argument('--fps',type=int,default=24)
    parser.add_argument('--limit',type=int,default=5400)
    parser.add_argument('--fit',action='store_true')
    device='cuda' if torch.cuda.is_available() else 'cpu'
    cv.setNumThreads(1)
    run(parser.parse_args())
