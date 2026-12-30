"""Single-user form for loopback or an owner-only private Space."""
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from fastapi import FastAPI, UploadFile, Form, HTTPException
from fastapi.responses import FileResponse, HTMLResponse

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
lock = threading.Lock()
token = secrets.token_urlsafe(32)
base = Path(__file__).resolve().parent
jobs = {}


@app.get('/', response_class=HTMLResponse)
def form():
    return (base/'portal.html').read_text().replace('FORM_TOKEN', token)


def render(folder, audio, short):
    cmd = [sys.executable, 'render.py', '--repo', 'LivePortrait', '--weights', 'weights',
           '--task', 'weights/face.task', '--score', folder/'score.json', '--target', folder/'target.mp4',
           '--fps', '15', '--output', folder/'out.mp4']
    if audio:
        cmd.extend(['--audio', folder/'sound'])
    if short:
        cmd.extend(['--limit', '15'])
    try:
        subprocess.run(cmd, cwd=base, check=True, timeout=3600)
        jobs[folder.name] = (folder, 'ready')
    except Exception:
        jobs[folder.name] = (folder, 'error')
    finally:
        for name in ['score.json', 'target.mp4', 'sound']:
            (folder/name).unlink(missing_ok=True)
        lock.release()
    time.sleep(1800)
    jobs.pop(folder.name, None)
    shutil.rmtree(folder, ignore_errors=True)


@app.post('/render')
def submit(score: UploadFile, target: UploadFile, key: str = Form(), sound: UploadFile | None = None,
           short: bool = Form(False)):
    if not secrets.compare_digest(key, token):
        raise HTTPException(403)
    if not lock.acquire(False):
        raise HTTPException(409)
    folder = Path(tempfile.mkdtemp(prefix=secrets.token_hex(16)))
    try:
        for item, name, limit in [(target,'target.mp4',250),(score,'score.json',4),(sound,'sound',100)]:
            if item:
                if not item.size or item.size > limit*1024**2:
                    raise HTTPException(413)
                with (folder/name).open('wb') as out:
                    shutil.copyfileobj(item.file, out)
        jobs[folder.name] = (folder, 'working')
        threading.Thread(target=render, args=(folder, bool(sound), short), daemon=True).start()
    except Exception:
        jobs.pop(folder.name, None)
        shutil.rmtree(folder, ignore_errors=True)
        lock.release()
        raise
    return {'id':folder.name}


@app.get('/job/{job}')
def status(job: str, download: bool = False):
    if job not in jobs:
        raise HTTPException(404)
    folder, state = jobs[job]
    if download and state == 'ready':
        return FileResponse(folder/'out.mp4', filename='performance.mp4')
    return {'state':state}
