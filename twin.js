// Fixed 30 fps body comparison. Coordinates in the local rig point down and towards the viewer.
const Twin=(()=>{
 const D=typeof module==='undefined'?Doll:require('./canvas-doll')
 const M=typeof module==='undefined'?Memory:require('./memory')
 const fps=30
 const unit=v=>v.map(x=>x/(Math.hypot(...v)||1))
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 const axis=(a,t)=>[Math.cos(t/2),...a.map(x=>x*Math.sin(t/2))]
 const inv=([w,...a])=>[w,...a.map(x=>-x)]
 function mul([w,...a],[v,...b]){
  return [w*v-dot(a,b),...cross(a,b).map((x,i)=>x+w*b[i]+v*a[i])]
 }
 const apply=(q,d)=>mul(mul(q,[0,...d]),inv(q)).slice(1)
 const from=v=>axis(unit(v),Math.hypot(...v))
 function angle(q){
  const [w,...a]=q[0]<0?q.map(x=>-x):q
  return unit(a).map(x=>2*x*Math.atan2(Math.hypot(...a),w))
 }
 function aim(a,b){
  const k=1+dot(a,b)
  return k<1e-12?axis([0,0,1],Math.PI):unit([k,...cross(a,b)])
 }
 const camera=[0,1,0,0],up=[0,1,0],down=[0,-1,0]
 const dir=(p,i,j)=>unit(p[j].map((x,k)=>(x-p[i][k])*(k? -1:1)))
 // Anatomical left is on the viewer's right at zero yaw.
 const chains=[[1,4,9,down],[2,5,6,down],[16,18,3,[1,0,0]],[17,19,0,[-1,0,0]]]
 function convert(p){
  const body=Array.from({length:21},()=>[0,0,0])
  const yaw=(i,j)=>{const [x,,z]=dir(p,i,j);return axis(up,Math.atan2(-z,x))}
  const hip=yaw(6,9),chest=yaw(0,3)
  const spine=mul(aim(up,dir(p,14,13)),chest)
  body[2]=angle(mul(inv(hip),spine))
  body[11]=angle(aim(up,apply(inv(spine),dir(p,13,12))))
  for(const [a,b,i,rest] of chains){
   const parent=a<3?hip:spine
   const first=aim(rest,apply(inv(parent),dir(p,i,i+1)))
   const second=aim(rest,apply(inv(mul(parent,first)),dir(p,i+1,i+2)))
   body[a-1]=angle(first);body[b-1]=angle(second)
  }
  const zero=[0,0,0],hand=Array(15).fill(zero)
  return {root_pose:angle(mul(camera,hip)),body_pose:body,betas:Array(10).fill(0),
   trans:[p[14][0]*2.15,p[14][1]*2.15,3.8],jaw_pose:zero,leye_pose:zero,reye_pose:zero,
   lhand_pose:hand,rhand_pose:hand,focal:[900,900],princpt:[288,384],img_size_wh:[576,768],pad_ratio:0}
 }
 function error(p,s){
  // Round trip in ideal rest axes. This does not measure rendered neural output.
  const hip=mul(inv(camera),from(s.root_pose)),body=s.body_pose
  const spine=mul(hip,from(body[2]))
  let worst=0
  for(const [a,b,i,rest] of chains){
   let q=a<3?hip:spine
   for(const [j,id] of [a,b].entries()){
    q=mul(q,from(body[id-1]))
    const d=dot(apply(q,rest),dir(p,i+j,i+j+1))
    worst=Math.max(worst,Math.acos(Math.max(-1,Math.min(1,d)))*180/Math.PI)
   }
  }
  return worst
 }
 function demo(){
  const frames=M.demo()
  return Array.from({length:180},(_,i)=>{
   const t=i/fps,m=D.motion(M.sample(frames,t),['wave','lock','stomp'][Math.floor(t/2)],t*2)
   return [m.p,m.yaw,m.twist,.24+m.reach,m.lift]
  })
 }
 const runner=`"""Run in the configured LHM environment. Use --prepare-only to inspect inputs."""
from pathlib import Path
import json, sys, subprocess
base=Path(__file__).resolve().parent
data=json.loads((base/'lhm.json').read_text())
assert 1<=len(data)<=180
folder=base/'studio'/'smplx_params'
folder.mkdir(exist_ok=True,parents=True)
if list(folder.glob('*.json')):
    raise SystemExit('Use a fresh output folder to avoid stale frames.')
for i,pose in enumerate(data,1):
    assert len(pose['body_pose'])==21 and len(pose['betas'])==10
    (folder/f'{i:05}.json').write_text(json.dumps(pose,allow_nan=False))
print('Prepared',len(data),'poses at 30 fps')
if '--prepare-only' not in sys.argv:
    if not Path('LHM/launch.py').exists():
        raise SystemExit('Run from the root of a configured aigc3d/LHM checkout.')
    subprocess.run([sys.executable,'-m','LHM.launch','infer.human_lrm',
        'model_name=LHM-500M-HF','image_input='+str(base/'subject.jpg'),
        'motion_seqs_dir='+str(folder),'motion_img_dir=None','vis_motion=false',
        'motion_img_need_mask=false','export_video=True','render_fps=30',
        'motion_video_read_fps=30'],check=True)
`
 const guide=`Digital Twin 3.14 · Private input. Do not publish this directory.
Use a configured checkout of https://github.com/aigc3d/LHM (API inspected at 4f88aaeb3629249fbbddb4d0784a06962d9e1338).
Follow the upstream installation and model requirements first. Model weights are not bundled.
From the LHM repository root, use a fresh extracted folder with no spaces in the path:
python /absolute/path/to/run.py
For a CPU file-format check only, append --prepare-only in a separate fresh folder.
LHM prints the destination MP4 path. Use the plain 30 fps render, without edits or retiming.
Load score.json and the result in Studio > Digital Twin. Use the same front image.
The conversion maps directions onto idealized SMPL-X rest axes. Twist, proportions, hands
and facial animation can differ. This is a body test. No neural rendering is included.
`
 function entries(frames,lengths,photo){
  const poses=frames.map(frame=>convert(D.pose(...frame,lengths)))
  const json=x=>new Blob([JSON.stringify(x)])
  return [['subject.jpg',photo],['lhm.json',json(poses)],['score.json',json({version:1,fps,frames})],
   ['run.py',new Blob([runner])],['README.md',new Blob([guide])]]
 }
 function read(s){
  const {version,fps:rate,frames}=JSON.parse(s)
  if(version!==1||rate!==fps||!Array.isArray(frames)||!frames.length||frames.length>180||
   !frames.every(f=>Array.isArray(f)&&f.length===5&&Array.isArray(f[0])&&f[0].length===15&&
    f[0].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))&&f.slice(1).every(Number.isFinite)))throw Error('score')
  return frames
 }
 return {convert,error,demo,entries,read}
})()
if(typeof module!=='undefined')module.exports=Twin
