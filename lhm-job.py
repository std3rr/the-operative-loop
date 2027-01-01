"""One private job. Only accepts data through the HF authenticated jobs proxy."""
import ast, base64, hashlib, hmac, http.server, json, os, pathlib, tempfile, threading, time, sys

ROOT = pathlib.Path('/home/user/app')
CODE_SHA = '8a532b47e61aa20dff8e07c14d9e3b0d643d56b592ed637021c85b758d807fce'
state = 'READY'
video = b''
weights = b''
checkpoint = b''
completed = total = 0
batch = False

stop = threading.Event()

def studio_phase(stage):
    global state
    state = stage
    print('Studio phase', stage, flush=True)

def classify(stage, error):
    if isinstance(error, MemoryError) or 'OutOfMemory' in type(error).__name__ or 'out of memory' in str(error).lower():
        return 'ERROR_'+stage+'_OOM'
    if stage == 'POSE' and isinstance(error, AssertionError) and 'input image is illegal' in str(error):
        return 'ERROR_POSE_BODY'
    return 'ERROR_'+stage

def matte(encoded, np, cv2):
    alpha = np.frombuffer(base64.b64decode(encoded, validate=True), dtype=np.uint8).reshape(256,256)
    def isolate(image):
        h,w = image.shape[:2]
        return np.dstack((image, cv2.resize(alpha, (w,h))))
    return isolate

def adapt_mp4(renderer):
    # Scoped to this job's RGB-on-white export. Never expose surrogate depth or alpha as data.
    class VideoRaster(renderer.GaussianRasterizer):
        def forward(self, *args, **kwargs):
            result = super().forward(*args, **kwargs)
            if len(result) == 4:
                return result
            if len(result) != 2:
                raise ValueError('unsupported raster output')
            rgb, radii = result
            # Stock CUDA already composited RGB against the requested white background.
            # LHM stacks depth then discards it. Unit coverage preserves antialiased RGB.
            plane = (1, *rgb.shape[-2:])
            return rgb, radii, rgb.new_zeros(plane), rgb.new_ones(plane)
    renderer.GaussianRasterizer = VideoRaster

FIELDS = ('offset_xyz','opacity','rotation','scaling','shs')

def freeze(model, points, neutral, shape):
    global checkpoint
    from safetensors.numpy import save
    data = {k:getattr(model[0], k) for k in FIELDS}
    data.update(points=points,neutral=neutral,shape=shape)
    checkpoint = save({k:v.detach().float().cpu().contiguous().numpy() for k,v in data.items()},
                      metadata={'studio':'LHM-500M-317'})
    if len(checkpoint)>64000000:
        checkpoint=b''
        raise ValueError('model size')

def model_data(blob):
    from safetensors.numpy import load
    import numpy as np
    length=int.from_bytes(blob[:8],'little')
    if not 0<length<=65536 or json.loads(blob[8:8+length]).get('__metadata__',{}).get('studio')!='LHM-500M-317':
        raise ValueError('model format')
    d=load(blob)
    n=len(d['offset_xyz'])
    sizes={'offset_xyz':(n,3),'opacity':(n,1),'rotation':(n,4),'scaling':(n,3),
           'points':(1,n,3),'neutral':(1,55,4,4),'shape':(1,10),'shs':(n,1,3)}
    if not 0<n<=800000 or set(d)!=set(sizes):
        raise ValueError('model schema')
    for k,v in d.items():
        if tuple(v.shape)!=sizes[k] or v.dtype!=np.float32 or not np.isfinite(v).all():
            raise ValueError('model dimensions')
    return d

def thaw(lhm,torch):
    from LHM.outputs.output import GaussianAppOutput
    d={k:torch.from_numpy(v.copy()) for k,v in model_data(weights).items()}
    lhm.renderer.hyper_step(10000000)
    attr=GaussianAppOutput(**{k:d[k].cuda() for k in FIELDS},use_rgb=True)
    return [attr],d['points'].cuda(),d['neutral'].cuda(),d['shape']

def orbit(degrees, center):
    import math
    a=math.radians(degrees)
    c,s=math.cos(a),math.sin(a)
    x,y,z=center
    return [[c,0,s,x-s*z],[0,1,0,y],[-s,0,c,z-c*z],[0,0,0,1]]

def expand(v):
    if not isinstance(v,list) or len(v)!=37 or any(not isinstance(x,(int,float)) or not abs(x)<=12 for x in v):
        raise ValueError('pose')
    zero=[0.,0.,0.]
    body=[zero]*21
    for i,k in enumerate([0,1,2,3,4,11,15,16,17,18]):
        body[k]=v[6+3*i:9+3*i]
    return dict(body_pose=body,root_pose=v[:3],trans=v[3:6],betas=[0.]*10,jaw_pose=[v[36],0.,0.],
                leye_pose=zero,reye_pose=zero,lhand_pose=[zero]*15,rhand_pose=[zero]*15,
                focal=[900,900],princpt=[288,384],img_size_wh=[576,768],pad_ratio=0)

def schedule(payload):
    if 'cuts' not in payload:
        return [(0,0,0,'front',payload['poses'])]
    cameras=payload['cameras']
    cuts=payload['cuts']
    if not 1<=len(cameras)<=4 or not set(cameras)<=set(['front','left','right','head']) or len(set(cameras))!=len(cameras):
        raise ValueError('camera')
    if not 1<=len(cuts)<=200 or sum(len(c['frames']) for c in cuts)*len(cameras)>18000:
        raise ValueError('duration')
    jobs=[]
    for i,cut in enumerate(cuts):
        if not 1<=len(cut['frames'])<=180:
            raise ValueError('frames')
        poses=[expand(v) for v in cut['frames']]
        for camera in cameras:
            jobs.append((i, int(cut['section']), int(cut['tick']), camera,poses))
    return jobs

def camera(seq,view,poses,torch):
    if view=='front':
        return
    angle={'left':-38,'right':38,'head':0}[view]
    centers=[[0.,0.,3.8]]*len(poses)
    if view=='head':
        centers=[[p['trans'][0],p['trans'][1]-.59,3.8] for p in poses]
        intr=seq['render_intrs']
        intr[:,:,0,0]*=3.1
        intr[:,:,1,1]*=3.1
    seq['render_c2ws'][0]=torch.tensor([orbit(angle,x) for x in centers],dtype=torch.float32)

def entrypoint(code):
    # Reuse the official Space inference function without launching Gradio or a ZeroGPU queue.
    if hashlib.sha256(code).hexdigest() != CODE_SHA:
        raise ValueError('unexpected upstream revision')
    tree = ast.parse(code)
    demo = next(n for n in tree.body if getattr(n, 'name', '') == 'demo_lhm')
    core = next(n for n in demo.body if getattr(n, 'name', '') == 'core_fn')
    core.decorator_list.clear()
    # Adapt only this hash-checked function. Preserve the upstream source locations.
    stages = {'shape_pose':'POSE', 'output_np':'MASK', 'image, _, _':'PREPROCESS',
              'motion_seq':'MOTION', 'gs_model_list, query_points, transform_mat_neutral_pose':'RECONSTRUCT',
              'batch_size':'ANIMATE', 'mask':'COMPOSE', 'images_to_video':'ENCODE'}
    body = []
    for stmt in core.body:
        target = ''
        if isinstance(stmt, ast.Assign):
            target = ast.unparse(stmt.targets[0]).strip('()')
        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            target = ast.unparse(stmt.value.func)
        if target == 'batch_size':
            stmt.value = ast.Constant(6)
        if target in stages:
            body.append(ast.parse("studio_phase(%r)" % stages.pop(target)).body[0])
        body.append(stmt)
    if stages:
        raise ValueError('missing render checkpoints')
    # Keep preprocessing and the Gaussian reconstruction outside repeated motion passes.
    def at(name):
        return next(i for i,node in enumerate(body) if isinstance(node,ast.Expr) and
                    ast.unparse(node.value)=="studio_phase('%s')"%name)
    pre,move,recon,animate=map(at,('POSE','MOTION','RECONSTRUCT','ANIMATE'))
    setup=ast.parse('''
if reuse:
    device='cuda'
    lhm.to(torch.float32)
    render_size=cfg.render_size
    aspect_standard=5/3
    motion_img_need_mask=vis_motion=False
    gs_model_list,query_points,transform_mat_neutral_pose,shape_param=thaw(lhm,torch)
else:
    pass
''').body[0]
    setup.orelse=body[pre:move]
    loop=ast.parse('for ordinal in studio_parts(): pass').body[0]
    shape=next(i for i,n in enumerate(body) if isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=='shape_param')
    animate=next(i for i,n in enumerate(body) if i>recon and isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=='start_time')
    once=ast.parse('if not reuse and ordinal==0: pass').body[0]
    once.body=body[shape:animate]+ast.parse('freeze(gs_model_list,query_points,transform_mat_neutral_pose,shape_param)').body
    loop.body=body[move:shape]+[once]+ast.parse('studio_camera(motion_seq)').body+body[animate:-1]+ast.parse('studio_save(dump_video_path)').body
    core.body=body[:pre]+[setup,loop,body[-1]]
    for node in ast.walk(core):
        if isinstance(node, ast.Name) and node.id == 'image_path':
            node.id = 'image_raw'
    demo.body = [core, ast.Return(ast.Name('core_fn', ast.Load()))]
    # The Space's optional ZeroGPU cleanup and runtime package management do not run in Jobs.
    tree.body = [n for n in tree.body if not isinstance(n, (ast.Expr, ast.If))
                 and not (isinstance(n, ast.Import) and n.names[0].name in ('spaces', 'gradio'))]
    return compile(ast.fix_missing_locations(tree), 'app.py', 'exec')

def render(payload):
    global state, video, batch, total, completed
    try:
        os.chdir(ROOT)
        sys.path.insert(0, str(ROOT))
        fn = entrypoint((ROOT/'app.py').read_bytes())
        import subprocess
        state = 'SETUP'
        subprocess.run([sys.executable,'-m','pip','install','--disable-pip-version-check','--no-build-isolation','--no-deps','chumpy==0.70'],check=True,timeout=80)
        import numpy as np
        for key in ('bool','int','float','complex','object','str','unicode'):
            if key not in vars(np):
                setattr(np,key,vars(__import__('builtins')).get(key,str))
        import inspect
        inspect.getargspec = getattr(inspect,'getargspec',inspect.getfullargspec)
        import torch
        if not torch.cuda.is_available():
            raise RuntimeError('missing GPU')
        # Legacy vision dependencies still use the old torchvision module name.
        import torchvision.transforms.functional as tf
        sys.modules.setdefault('torchvision.transforms.functional_tensor', tf)
        ns={'__name__':'studio_lhm','__file__':str(ROOT/'app.py')}
        exec(fn, ns)
        ns['studio_phase']=studio_phase
        if payload.get('mask'):
            ns['remove']=matte(payload['mask'],np,ns['cv2'])
        state='WEIGHTS'
        ns['launch_pretrained']()
        from PIL import Image
        import io
        import zipfile
        if bool(payload.get('reuse'))!=bool(weights):
            raise ValueError('missing model')
        im=Image.new('RGB',(8,8)) if weights else Image.open(io.BytesIO(base64.b64decode(payload['photo'],validate=True)))
        if not weights and (im.format!='JPEG' or max(im.size)>1600):
            raise ValueError('image')
        batch='cuts' in payload
        jobs=schedule(payload)
        total=len(jobs)
        state='MODEL'
        folder=ROOT/'assets/sample_motion/studio/smplx_params'
        folder.mkdir(parents=True,exist_ok=False)
        archive=io.BytesIO()
        manifest=[]
        def parts():
            for i,job in enumerate(jobs):
                for old in folder.glob('*.json'):
                    old.unlink()
                for j,frame in enumerate(job[-1],1):
                    (folder/f'{j:05}.json').write_text(json.dumps(frame,allow_nan=False))
                yield i
        def save_clip(path):
            global completed
            clip=pathlib.Path(path).read_bytes()
            if clip[4:8]!=b'ftyp' or len(clip)>40000000:
                raise ValueError('video')
            if batch:
                i,section,tick,view,poses=jobs[completed]
                name=f'S{section+1:02}-T{i+1:03}-{view}.mp4'
                bundle.writestr(name,clip)
                manifest.append(dict(file=name,section=section+1,tick=tick,frames=len(poses),camera=view))
                pathlib.Path(path).unlink()
            completed+=1
        def pose_camera(seq):
            camera(seq,jobs[completed][3],jobs[completed][-1],torch)
        ns.update(reuse=bool(weights),freeze=freeze,thaw=thaw,studio_parts=parts,studio_camera=pose_camera,studio_save=save_clip)
        from LHM.models.rendering import gs_renderer
        adapt_mp4(gs_renderer)
        print('Studio 3.17 MP4 raster adapter ready', flush=True)
        inference=ns['demo_lhm']
        with tempfile.TemporaryDirectory() as path:
            from types import SimpleNamespace
            work=SimpleNamespace(name=path)
            def drive(*models):
                global state
                state='RENDER'
                with torch.no_grad():
                    _,out=inference(*models)(np.asarray(im.convert('RGB')), 'studio_origin.mp4', work)
                state='VIDEO'
                return b'' if batch else pathlib.Path(out).read_bytes()
            # launch_gradio_app initializes the detectors, model and config before calling demo_lhm.
            result=[]
            def run(*models):
                result.append(drive(*models))
            ns['demo_lhm']=run
            with zipfile.ZipFile(archive,'w') as bundle:
                ns['launch_gradio_app']()
                if batch:
                    bundle.writestr('edit.json',json.dumps(dict(fps=30,clips=manifest)))
                    bundle.writestr('Kling.txt','\n\n'.join(j['file']+'\nKeep identity and clothing from the photo. Preserve exact timing, stops and asymmetry. '+('Match head movement and jaw timing.' if j['camera']=='head' else 'Match all limb accents and foot contacts.') for j in manifest))
            video=archive.getvalue() if batch else result[0]
        state='DONE'
    except Exception as e:
        import traceback
        frames = traceback.extract_tb(e.__traceback__)
        # No exception text, locals, input, paths or source snippets in our diagnostics.
        lines = [str(f.lineno) for f in frames if f.filename == 'app.py']
        print('Studio failed at',state,type(e).__name__,'app.py lines',','.join(lines),flush=True)
        state=classify(state,e)
        stop.wait(15)
        stop.set()

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_POST(self):
        global state, weights
        if not hmac.compare_digest(self.headers.get('X-Run-Key',''),key):
            return self.send_error(403)
        if self.path=='/weights' and state=='READY':
            size=int(self.headers.get('Content-Length',0))
            if not 0<size<=64000000:
                return self.send_error(413)
            weights=self.rfile.read(size)
        if self.path=='/input' and state=='READY':
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=6000000:
                return self.send_error(413)
            data=json.loads(self.rfile.read(n))
            state='ACCEPTED'
            threading.Thread(target=render,args=(data,),daemon=True).start()
        if self.path=='/finish' and state=='DONE':
            stop.set()
        output=self.path=='/result' and state=='DONE'
        model=self.path=='/model' and bool(checkpoint)
        data=checkpoint if model else video if output else json.dumps(dict(phase=state,completed=completed,total=total,model=bool(checkpoint))).encode()
        self.send_response(200)
        mime='application/octet-stream' if model else ('application/zip' if batch else 'video/mp4') if output else 'application/json'
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

if __name__=='__main__':
    key=os.environ.pop('STUDIO_RUN_KEY')
    with http.server.HTTPServer(('0.0.0.0',7861),Handler) as server:
        server.timeout=1
        end=time.monotonic()+120
        while not stop.is_set() and (state!='READY' or time.monotonic()<end):
            server.handle_request()

    if state.startswith('ERROR_'):
        sys.exit(1)
