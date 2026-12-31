"""One private job. Only accepts data through the HF authenticated jobs proxy."""
import ast, base64, hashlib, hmac, http.server, json, os, pathlib, tempfile, threading, time, sys

ROOT = pathlib.Path('/home/user/app')
CODE_SHA = '8a532b47e61aa20dff8e07c14d9e3b0d643d56b592ed637021c85b758d807fce'
state = 'READY'
video = b''
stop = threading.Event()

def entrypoint(code):
    # Reuse the official Space inference function without launching Gradio or a ZeroGPU queue.
    if hashlib.sha256(code).hexdigest() != CODE_SHA:
        raise ValueError('unexpected upstream revision')
    tree = ast.parse(code)
    demo = next(n for n in tree.body if getattr(n, 'name', '') == 'demo_lhm')
    core = next(n for n in demo.body if getattr(n, 'name', '') == 'core_fn')
    core.decorator_list.clear()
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
        inference=ns['demo_lhm']
        with tempfile.TemporaryDirectory() as path:
            from types import SimpleNamespace
            work=SimpleNamespace(name=path)
            def drive(*models):
                global state
                state='RENDER'
                with torch.no_grad():
                    _,out=inference(*models)(np.asarray(im.convert('RGB')), 'studio_origin.mp4', work)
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
        print('Studio failed at',state,type(e).__name__,flush=True)
        state='ERROR_'+state
        stop.wait(25)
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
