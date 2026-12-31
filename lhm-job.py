"""One private job. Only accepts data through the HF authenticated jobs proxy."""
import ast, base64, hashlib, hmac, http.server, json, os, pathlib, tempfile, threading, time, sys

ROOT = pathlib.Path('/home/user/app')
CODE_SHA = '8a532b47e61aa20dff8e07c14d9e3b0d643d56b592ed637021c85b758d807fce'
state = 'READY'
video = b''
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
    core.body = body
    for node in ast.walk(core):
        if isinstance(node, ast.Name) and node.id == 'image_path':
            node.id = 'image_raw'
    demo.body = [core, ast.Return(ast.Name('core_fn', ast.Load()))]
    # The Space's optional ZeroGPU cleanup and runtime package management do not run in Jobs.
    tree.body = [n for n in tree.body if not isinstance(n, (ast.Expr, ast.If))
                 and not (isinstance(n, ast.Import) and n.names[0].name in ('spaces', 'gradio'))]
    return compile(ast.fix_missing_locations(tree), 'app.py', 'exec')

def render(payload):
    global state, video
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
        im=Image.open(io.BytesIO(base64.b64decode(payload['photo'],validate=True)))
        if im.format!='JPEG' or max(im.size)>1600:
            raise ValueError('image')
        frames=payload['poses']
        if not 1<=len(frames)<=180:
            raise ValueError('frames')
        state='MODEL'
        folder=ROOT/'assets/sample_motion/studio/smplx_params'
        folder.mkdir(parents=True,exist_ok=False)
        for i, frame in enumerate(frames,1):
            (folder/f'{i:05}.json').write_text(json.dumps(frame,allow_nan=False))
        from LHM.models.rendering import gs_renderer
        adapt_mp4(gs_renderer)
        print('Studio 3.15.3 MP4 raster adapter ready', flush=True)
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
                return pathlib.Path(out).read_bytes()
            # launch_gradio_app initializes the detectors, model and config before calling demo_lhm.
            result=[]
            def run(*models):
                result.append(drive(*models))
            ns['demo_lhm']=run
            ns['launch_gradio_app']()
            video=result[0]
            if video[4:8]!=b'ftyp' or len(video)>40000000:
                raise ValueError('video')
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
        global state
        if not hmac.compare_digest(self.headers.get('X-Run-Key',''),key):
            return self.send_error(403)
        if self.path=='/input' and state=='READY':
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=2600000:
                return self.send_error(413)
            data=json.loads(self.rfile.read(n))
            state='ACCEPTED'
            threading.Thread(target=render,args=(data,),daemon=True).start()
        if self.path=='/finish' and state=='DONE':
            stop.set()
        output=self.path=='/result' and state=='DONE'
        data=video if output else json.dumps({'phase':state}).encode()
        self.send_response(200)
        self.send_header('Content-Type','video/mp4' if output else 'application/json')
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
