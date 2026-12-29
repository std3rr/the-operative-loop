"""Generate supervised examples from aligned local WAV stems. Never uploads files."""
from pathlib import Path
import math
import argparse
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
import train

LABELS=('kick','snare','hat','bass','lead','other')
SIZE=2*train.R

def read_track(path):
    rate,a=wavfile.read(path)
    if a.dtype.kind=='u':
        a=(a.astype('f')-128)/128
    elif a.dtype.kind=='i':
        a=a.astype('f')/float(2**(8*a.dtype.itemsize-1))
    else:
        a=a.astype('f')
    if a.ndim==2:
        a=a.mean(axis=1)
    if not np.all(np.isfinite(a)):
        raise ValueError(f'Invalid samples in {path.name}')
    if rate!=train.R:
        factor=math.gcd(rate,train.R)
        a=resample_poly(a,train.R//factor,rate//factor)
    return a

def read_song(folder):
    tracks={}
    for path in sorted(folder.iterdir()):
        if path.suffix.lower()!='.wav': continue
        name=path.stem.lower()
        if name not in LABELS or name in tracks:
            raise ValueError(f'Expected one WAV per label {LABELS}, got {path.name}')
        tracks[name]=read_track(path)
    if len(tracks)<2:
        raise ValueError('Provide at least two aligned stems per song')
    lengths=[len(a) for a in tracks.values()]
    if max(lengths)-min(lengths)>1 or min(lengths)<SIZE:
        raise ValueError('Use the same start, equal lengths and at least two seconds')
    x=np.zeros((6,min(lengths)),dtype='f')
    for key,a in tracks.items():
        x[LABELS.index(key)]=a[:x.shape[1]]
    return x

def remix(song,rng,augment=True):
    for _ in range(100):
        start=int(rng.integers(0,song.shape[1]-SIZE+1))
        block=song[:,start:start+SIZE]
        active=np.flatnonzero(np.max(abs(block),axis=1)>1e-5)
        if len(active)<2:continue
        if augment:
            n=int(rng.integers(2,len(active)+1))
            keep=rng.choice(active,n,replace=False)
            gains=np.zeros(6)
            gains[keep]=10**(rng.uniform(-9,6,n)/20)
            block=block*gains[:,None]
        peak=np.abs(block.sum(0)).max()
        if peak>1e-5:return block*(.9/peak)
    raise ValueError('No usable overlapping stems in sampled windows')

def songs(root):
    paths=sorted(p for p in root.iterdir() if p.is_dir() and any(f.suffix.lower()=='.wav' for f in p.iterdir()))
    if len(paths)<2:raise ValueError('Use two or more different songs for track-level validation')
    return paths

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--examples',type=int,default=200)
    parser.add_argument('--epochs',type=int,default=20)
    parser.add_argument('--output',type=Path,default=Path('candidate-weights.js'))
    args=parser.parse_args()
    if args.output.exists() or args.output.suffix!='.js':
        parser.error('Choose an unused .js output path')
    paths=songs(args.folder)
    rng=np.random.default_rng(9521)
    rng.shuffle(paths)
    count=max(1,len(paths)//5)
    training,validation=paths[count:],paths[:count]
    if args.examples<len(training) or args.epochs<1:parser.error('Need at least one example per training song and one epoch')
    data=[]
    for i,path in enumerate(training):
        song=read_song(path)
        for _ in range(i,args.examples,len(training)):
            data.append(train.examples(remix(song,rng)))
    # Retain synthetic examples to cover instruments absent in small collections.
    data.extend(train.examples() for _ in range(max(1,args.examples//3)))
    for path in validation:
        song=read_song(path)
        data.extend(train.examples(remix(song,rng,False)) for _ in range(8))
    print(len(training),'training songs,',len(validation),'validation songs')
    train.fit(data,8*count,args.epochs,args.output)

if __name__=='__main__':main()
