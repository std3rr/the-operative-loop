const test=require('node:test'),a=require('node:assert/strict')
const A=require('../anticipation'),M=require('../memory')
const song=[{start:0,type:'verse'},{start:8,type:'chorus',visit:0},{start:14,type:'break'},{start:15,type:'chorus',visit:1}]
test('lead is clipped to the preceding section, can be disabled or require a return',()=>{
 a.equal(A.cue(song,5.9,2),null);a.equal(A.cue(song,6,2).progress,0)
 a.equal(A.cue(song,7,2).progress,.5);a.equal(A.cue(song,8,2),null)
 a.equal(A.cue(song,7,2,true),null);a.equal(A.cue(song,7,0),null)
 a.equal(A.cue(song,14.5,6,true).progress,.5)
})
test('continuous target pose, deterministic preparation, source untouched',()=>{
 const f=M.demo(),p=M.sample(f,1),q=M.sample(f,3),v=M.sample(f,3.2),original=structuredClone(p)
 a.deepEqual(A.prepare(p,q,v,0),p);a.deepEqual(A.prepare(p,q,v,1),q)
 const r=A.prepare(p,q,v,.5)
 a.deepEqual(A.prepare(p,q,v,.5),r);a.notDeepEqual(r,p);a.deepEqual(p,original)
 a.ok(r[14][1]>(p[14][1]+q[14][1])/2)
})
