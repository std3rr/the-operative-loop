const test=require('node:test'),a=require('node:assert/strict')
const R=require('../retarget'),S=require('../score'),{jointRig}=require('../rigs')
const zero=Array(8).fill(0)
test('grabbing each hand and foot reaches a target with rigid links',()=>{
 for(const j of [2,5,8,11]){
  const pose=jointRig()(0,zero),p=R.points(pose).map(v=>v.slice()),target=[p[j-2][0]+.28,p[j-2][1]+.06]
  R.drag(pose,j,target)
  const q=R.points(pose)
  a.ok(Math.hypot(q[j][0]-target[0],q[j][1]-target[1])<1e-5)
  for(const n of [j-1,j])a.ok(Math.abs(R.distance(q[n-1],q[n])-R.distance(p[n-1],p[n]))<1e-6)
 }
})
test('new pose samples survive JSON and old scores can still seek backwards',()=>{
 const s=S.begin(7,0,Array(8).fill('test'),4)
 S.write(s,4,zero);S.write(s,5,[1,...zero.slice(1)])
 const play=R.player(s,S,jointRig)
 const early=play(4.2);play(4.94);a.deepEqual(play(4.2),early)
 const p=jointRig()(0,zero);R.drag(p,2,[-.5,-.4])
 s.bones=[R.pack(p),R.pack(early)]
 const q=R.player(S.parse(JSON.stringify(s)),S,jointRig)(4)
 a.ok(R.distance(R.points(p)[2],R.points(q)[2])<.001)
 s.bones[0]=[0];a.throws(()=>S.parse(JSON.stringify(s)))
})
test('gravity changes the settling angle symmetrically',()=>{
 const run=gravity=>{
  const rig=jointRig()
  let p
  for(let i=0;i<60;i++)p=R.points(rig(i/60,[.55,.55,.4,0,.36,.36,0,0],{gravity}))
  return p
 }
 const free=run(0),heavy=run(2)
 a.ok(heavy[2][1]>free[2][1])
 a.ok(Math.abs(heavy[2][1]-heavy[5][1])<1e-6)
})
test('retargeting moves both knees and hands without stretching the destination',()=>{
 const rest=R.points(jointRig()(0,zero)),q=R.fit(rest,jointRig()(0,Array(8).fill(.7)))
 for(const j of [1,2,4,5,7,8,10,11]){
  a.ok(R.distance(rest[j],q[j])>.01)
  a.ok(Math.abs(R.distance(rest[j-1],rest[j])-R.distance(q[j-1],q[j]))<1e-6)
 }
})
test('drag with zoom and rotation reaches the recording and releases to the music',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),events={}
 const canvas={addEventListener:(k,fn)=>events[k]=fn,getBoundingClientRect:()=>({width:400,height:500,left:0,top:0})}
 const env={canvas,Retarget:R,jointRig,style:7,playing:true,redraw(){},performance:{now:()=>1},document:{body:{classList:{contains:()=>false}}}}
 const run=s=>vm.runInNewContext(s,env)
 run(fs.readFileSync(__dirname+'/../stage.js','utf8'))
 const target=run(`const m=Array(8).fill(0),p=liveDoll(0,0,m)
 const sc=dollScenes[0]=projectDoll(p,400,500,1.3,.52,-1)
 grabJoints(canvas,0)
 const [a,b,,,x,y]=sc.transform
 const at=([u,v])=>({pointerId:1,clientX:x+a*u-b*v,clientY:y+b*u+a*v})
 at(Retarget.points(p)[2])`)
 events.pointerdown(target);events.pointermove(run('at([-.42,-.45])'))
 const p=run('liveDoll(0,.1,m)')
 a.ok(R.distance(R.points(p)[2],[-.42,-.45])<1e-5)
 events.pointerup(target);env.performance.now=()=>500
 a.ok(R.distance(R.points(run('liveDoll(0,.2,m)'))[2],[-.42,-.45])>.1)
})
