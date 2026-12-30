const test=require('node:test'),assert=require('node:assert/strict')
const {clock,pose}=require('../transfer.js')
test('fit both endpoints, cap playback rates and loop short clips',()=>{
 assert.deepEqual(clock(0,10,8),[0,.8])
 assert.deepEqual(clock(5,10,8),[4,.8])
 assert.deepEqual(clock(10,10,8),[8,.8])
 assert.deepEqual(clock(5,10,2),[1,1])
})
test('follow roll and preserve eye spacing, reject missing points',()=>{
 assert.equal(pose([],100,100),null)
 const p=Array(478).fill({x:.5,y:.5})
 p[33]=p[133]={x:.3,y:.4}
 p[263]=p[362]={x:.7,y:.6}
 const a=pose(p,200,100)
 assert.deepEqual(a.centers,[[60,40],[140,60],[100,50]])
 assert.equal(a.angle,Math.atan2(20,80))
 assert.equal(a.unit,Math.hypot(80,20))
})
test('motion-only never imports source pixels or moves beyond the face',()=>{
 const {warp}=require('../transfer.js')
 const original=Uint8ClampedArray.from({length:64*64*4},(_,i)=>i%4===3?255:Math.floor(i/256)*3)
 const moved=warp(original,64,64,[[32,32,12,16,0,4]])
 assert.equal(moved[32*64*4+32*4],28*3)
 assert.deepEqual(moved.slice(0,512),original.slice(0,512))
 assert.deepEqual(warp(original,64,64,[]),original)
})
