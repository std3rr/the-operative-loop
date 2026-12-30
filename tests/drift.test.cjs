const test=require('node:test'),assert=require('node:assert/strict')
const {danceTime,handSpan}=require('../footage.js')
const timing={beats:4,bpm:120,bounce:true,ease:false,lo:.2,hi:.8}
test('turn on four beats and reverse on alternate passes',()=>{
 for(const [t,pos] of [[0,2],[1,5],[2,8],[3,5],[4,2],[6,8]])
  assert.ok(Math.abs(danceTime(t,10,timing)-pos)<1e-8)
 assert.equal(danceTime(2,10,{...timing,bounce:false}),2)
 assert.ok(Math.abs(danceTime(13,10,{...timing,beats:0,bounce:false,lo:0,hi:1})-3)<1e-8)
})
test('ease slows down near the same endpoints and stays seekable',()=>{
 const f=t=>danceTime(t,10,{...timing,ease:true})
 assert.ok(f(.2)<2.3);assert.equal(f(2),8);assert.equal(f(.5),f(3.5))
})
test('estimate held extremes while ignoring one isolated spike',()=>{
 const path=[1,1,1,0,-8,0,-1,-1,-1].map((v,i)=>[i,v])
 assert.deepEqual(handSpan(path),[1,7])
 assert.equal(handSpan([[0,1],[1,1]]),null)
})
test('reverse still follows the beat when starting inside a crop',()=>{
 const t={...timing,beats:2,bpm:60}
 assert.equal(danceTime(3,10,t),5)
 assert.equal(danceTime(4,10,t),2)
})
