const test=require('node:test'),a=require('node:assert/strict')
const {detect,hits,align,warp}=require('../choreography.js')
const path=Array.from({length:121},(_,i)=>[i/20,Math.sin(i*.25),Math.cos(i*.25)*.08])
test('flat and occluded observations do not invent accents',()=>{
 a.deepEqual(detect(path.map(([t])=>[t,0,0])),[])
 a.deepEqual(detect([[0,0,0],[.1,0,0],[3,2,2],[3.1,2,2]]),[])
})
test('top, bottom, acceleration and reversal detected',()=>{
 const events=detect(path)
 for(const kind of [0,1,2,3])a.ok(events.some(e=>e.kind===kind),kind)
})
test('transients, silence and alternating beats',()=>{
 const s=new Float32Array(400)
 s.fill(.8,50,87);s[150]=1
 a.deepEqual(hits(s),[.5,1.5]);a.deepEqual(hits(new Float32Array(200)),[])
})
test('snap, preserve order, return on reverse and interpolate',()=>{
 const m=align([{time:.44,kind:0},{time:1.04,kind:1}],[[.5,3.5],[1,3]],0,2,2,4,true)
 a.equal(warp(m,.5),.22);a.equal(warp(m,1),.52)
 a.equal(warp(m,2),1);a.equal(warp(m,3),.52);a.equal(warp(m,4),0)
 a.equal(warp(m,.25),.11)
})
