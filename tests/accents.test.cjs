const test=require('node:test'),assert=require('node:assert/strict')
const {accentTrace,faceFit,transformPoint}=require('../accents.js')
test('alternating detected hits ignore rests and keep a double peak together',()=>{
 const x=new Float32Array(220)
 for(const i of [0,50,150,200])x.set([.7,1,.6,1,.4,.1],i)
 const a=accentTrace(x,2,0,'hit',120),b=accentTrace(x,2,1,'hit',120)
 assert.deepEqual([0,3,50,150,200].map(i=>a[i]>0),[true,true,false,true,false])
 assert.ok(x.every((v,i)=>a[i]+b[i]===v))
 assert.equal(accentTrace(x,2,0,'grid',120)[150],0)
 assert.equal(accentTrace(x,3,1,'hit',120)[50],x[50])
})
test('tempo switch uses absolute frames at fractional periods without phase drift',()=>{
 const x=new Float32Array(60001).fill(1)
 for(const i of [0,47,48,60000,1234])assert.equal(accentTrace(x,4,2,'grid',127)[i],+(Math.floor(i*127/6000)%4===2))
})
test('fit recovers translation, scale and roll without skew',()=>{
 const b=[[30,31],[50,32],[44,54],[24,75]]
 const a=b.map(([x,y])=>[2*x-y+12,x+2*y-34])
 const t=faceFit(a,b)
 b.forEach((v,i)=>transformPoint(t,v).forEach((q,j)=>assert.ok(Math.abs(q-a[i][j])<1e-6)))
 assert.throws(()=>faceFit([],[]))
})

test('the missing demo kick changes hit parity, independent of seek order',()=>{
 const {trace,demo}=require('../motion.js')
 const env=trace(demo(24000),24000)[1]
 const hit=accentTrace(env,2,0,'hit',120)
 const grid=accentTrace(env,2,0,'grid',120)
 for(const j of [16,3,14,17,0,19,21,6]){
  assert.equal(hit[j*50+3]>.3,j%2===+(j>15))
  assert.equal(grid[j*50+3]>.3,j%2===0)
 }
})
