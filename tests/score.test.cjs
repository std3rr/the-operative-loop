const test=require('node:test'),assert=require('node:assert/strict')
const S=require('../score.js')
function take(){
 const s=S.begin(12,1,['A','B','C','D','E','F','G','H'],2)
 const v=[0,.123456789,0,1,0,0,0,0]
 S.write(s,2,v)
 v[1]=0;v[2]=1
 S.write(s,2.1,v)
 S.write(s,2.1,v)
 return S.parse(JSON.stringify(s))
}
test('exact timestamps survive JSON, seek and replay without mutating earlier samples',()=>{
 const s=take()
 assert.equal(s.frames.length,2)
 assert.equal(S.read(s,1.9)[1],0)
 assert.equal(S.read(s,2.1)[2],1)
 assert.equal(S.read(s,2)[1],.123456789)
 assert.ok(Math.abs(S.read(s,2.05)[2]-.5)<1e-10)
 assert.equal(S.read(s,2.2)[2],0)
 assert.equal(S.write(s,0,Array(8).fill(0)),false)
})
test('screen sides, independent pupils, smile and manual remapping',()=>{
 const s=take()
 assert.deepEqual(S.face(s,2).slice(0,4),[.123456789,0,1,0])
 assert.equal(S.face(s,2.1)[1],1)
 s.map[11]=1;s.map[12]=2;assert.deepEqual(S.face(s,2.1).slice(11),[0,1])
 s.map[10]=2;assert.equal(S.face(s,2.1)[10],1)
 assert.deepEqual(S.mapping(9).slice(0,8),[0,1,2,3,4,5,6,7])
})
test('invalid take, time reversal, foreign schema and non-numeric signals fail before replay',()=>{
 for(const bad of [{version:42},{frames:[]},{map:Array(13).fill(8)},{frames:[[0,1]]},{frames:[[2,...Array(8).fill('1')]]}]){
  assert.throws(()=>S.parse(JSON.stringify({...take(),...bad})))
 }
 const s=take();s.frames.reverse();assert.throws(()=>S.parse(JSON.stringify(s)))
})
test('round trip the target clock and reject a malformed range',()=>{
 const s=take()
 s.transport={beats:4,bpm:120,bounce:true,ease:true,lo:.2,hi:.85}
 assert.deepEqual(S.parse(JSON.stringify(s)).transport,s.transport)
 s.transport.hi=.1
 assert.throws(()=>S.parse(JSON.stringify(s)))
})
test('choreography keeps reverse anchors and rejects decreasing times',()=>{
 const s=take()
 s.transport={beats:4,bpm:120,bounce:true,ease:false,lo:0,hi:1,knots:[[0,0],[2,1],[3,.35,2],[4,0]]}
 assert.deepEqual(S.parse(JSON.stringify(s)).transport,s.transport)
 s.transport.knots[2][0]=1
 assert.throws(()=>S.parse(JSON.stringify(s)))
})
