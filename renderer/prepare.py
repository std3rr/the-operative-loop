"""Install the four LivePortrait checkpoints and the face tracker locally."""
import hashlib
from pathlib import Path
import urllib.request
import shutil

def fetch(name, expected):
    target = Path('weights') / name
    target.parent.mkdir(exist_ok=True)
    url = ('https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
           if name == 'face.task' else 'https://huggingface.co/KwaiVGI/LivePortrait/resolve/main/liveportrait/base_models/'+name)
    temp = target.with_suffix('.partial')
    if not target.exists():
        with urllib.request.urlopen(url,timeout=120) as src, temp.open('wb') as out:
            shutil.copyfileobj(src,out)
    candidate = target if target.exists() else temp
    with candidate.open('rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest() != expected:
            raise ValueError(f'Check upstream model version for {name}')
    if candidate == temp:
        temp.replace(target)
    print('Verified', target)

if __name__ == '__main__':
    for line in Path(__file__).with_name('checksums.txt').read_text().splitlines():
        digest, filename = line.split()
        fetch(filename,digest)
