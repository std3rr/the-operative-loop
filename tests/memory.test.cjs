const test=require('node:test'),a=require('node:assert/strict')
const M=require('../memory')
test('one target per accent, monotone and bounded',()=>{
 const f=M.clock([.38,.42,1.18,1.8],[.5,1.1],2,1)
 a.equal(f(.5),.42);a.equal(f(1.1),1.18);a.equal(f(0),0);a.equal(f(2),2)
 for(let i=1;i<=200;i++)a.ok(f(i/100)>f((i-1)/100))
 a.equal(M.clock([.38],[.5],2,0)(.5),.5)
})
test('real peaks, silent tracks and stationary bodies',()=>{
 const wave=new Float32Array(16000);wave.fill(.5,8000,8500)
 a.deepEqual(M.hits(wave,16000),[.5]);a.deepEqual(M.hits(new Float32Array(16000),16000),[])
 const frames=M.demo()
 a.ok(M.library(frames).every(x=>x.length))
 a.deepEqual(M.library(frames.map(([t])=>[t,frames[0][1]])).flat(),[])
})
test('a change to one arm leaves the head and other arm untouched',()=>{
 const f=M.demo(),p=M.sample(f,1),q=M.pose(f,1,[.65,1,1,1,1])
 a.notDeepEqual(q[2],p[2])
 for(const i of [0,3,4,5,6,7,8,9,10,11,12,13,14])a.deepEqual(q[i],p[i])
})
test('repeat puts remembered peak on every onset and returns to base in silence',()=>{
 const e={start:.2,time:.4,end:.65},beats=[0,.12,.8,1.35]
 for(const t of beats)a.deepEqual(M.repeat(t,e,beats),[.4,1])
 a.equal(M.repeat(.06,e,beats)[1],0)
 a.equal(M.repeat(2,e,beats)[1],0)
 a.deepEqual(M.repeat(.8,e,[]),[.8,0])
})
test('unseen wrist is not reported as a gesture',()=>{
 const f=M.demo().map(([t,q])=>[t,q,q.map((_,j)=>j===2?0:1)])
 const bank=M.library(f)
 a.equal(bank[0].length,0);a.ok(bank[1].length)
})
