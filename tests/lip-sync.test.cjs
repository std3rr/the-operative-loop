const test=require('node:test'),a=require('node:assert/strict')
const Lip=require('../lip-sync'),Cuts=require('../section-export'),D=require('../canvas-doll')
test('local HeadAudio model, silence, sound and repeatable seeking',()=>{
 const {analyse}=require('../head-audio-worker')
 const silence=analyse(new Float32Array(16000))
 a.ok(silence.every(x=>x===14));a.equal(Lip.shape(silence,.5).open,0)
 const stream=analyse(Float32Array.from({length:16000},(_,i)=>.3*Math.sin(i*i/64000)))
 a.ok(new Set(stream).size>3)
 const first=Lip.shape(stream,.48);Lip.shape(stream,.7);a.deepEqual(first,Lip.shape(stream,.48))
 a.equal(Lip.vocal([{name:'No Vocals.wav'},{name:'Sång.wav'}]),1)
})
test('section handles and even duration-limited subdivisions',()=>{
 const rows=[{start:0},{start:8},{start:27}]
 const jobs=Cuts.plan(rows,32,400,500,10)
 a.equal(jobs.length,5);a.equal(jobs[0].from,0);a.equal(jobs[1].from,7.6);a.equal(jobs.at(-1).to,32)
 a.ok(jobs.every(x=>x.to-x.from<=10&&x.to>x.from))
 a.equal(jobs[1].end,jobs[2].start);a.equal(jobs[2].index,1)
})
test('presets keep their source pose immutable',()=>{
 const p=Array.from({length:15},()=>[.4,.4])
 for(const move of ['wave','lock','stomp','swing','box','turn']){
  const q=D.motion(p,move,1.34)
  a.notDeepEqual(q.p,p);a.ok(q.p.flat().every(Number.isFinite))
 }
 a.equal(p[0][0],.4)
})
test('millisecond handles preserve exact trims up to five seconds each',()=>{
 const rows=[{start:0},{start:7},{start:15}]
 const j=Cuts.plan(rows,24,5001,1234)[1]
 a.equal(j.from,2);a.equal(j.to,16.234)
 a.equal(Cuts.plan(rows,24,5000,5000,8).length,3)
 a.match(Cuts.prompt({...j,scene:'possess'}),/mouth/)
 a.match(Cuts.prompt({...j,scene:'doll'}),/full-body/)
})
