const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {analyze}=require('../recognition.js'),{jointRig}=require('../rigs.js')
const {sweepTrace,sweepTone}=vm.runInNewContext(['recognition.js','modulation.js'].map(x=>fs.readFileSync(__dirname+'/../'+x,'utf8')).join('\n')+'\n;({sweepTrace,sweepTone})')
test('Peak follows a logarithmic sweep independently of level',()=>{
 const x=sweepTone(),measure=x=>sweepTrace(analyze(x,24000),1200,'peak',100,2050,240,8)
 const a=measure(x),b=measure(x.map(v=>.125*v))
 assert.ok(a.trace[40]<.14&&a.trace[600]>.93&&a.trace[1190]<.16)
 assert.ok(Math.abs(a.hz[600]-1920)<90)
 assert.ok(a.trace.every((v,i)=>Math.abs(v-b.trace[i])<.001))
})
test('Spectral centre differs from dominant peak and silence decays',()=>{
 const x=Float32Array.from({length:48000},(_,i)=>i>=24000?0:Math.sin(2*Math.PI*300*i/24000)+.8*Math.sin(2*Math.PI*1400*i/24000))
 const field=analyze(x,24000)
 const read=k=>sweepTrace(field,200,k,100,2000,110,8)
 assert.ok(read('peak').hz[50]<340)
 const b=read('center')
 assert.ok(b.hz[50]>600&&b.hz[50]<900&&b.trace[195]<.001)
})
test('LFO uses audio position and returns to zero at the period',()=>{
 const {trace}=sweepTrace(null,810,'lfo',0,0,0,8)
 assert.equal(trace[0],0);assert.equal(trace[400],1);assert.equal(trace[800],0)
})
test('Ragdoll preserves limb lengths and inertia, freezes on pause and resets on seek',()=>{
 const pose=jointRig(),idle=Array(8).fill(0),hit=[1,0,0,0,0,0,0,0]
 const control=jointRig();control(0,idle)
 const p=pose(0,idle)
 const raised=pose(.18,hit)
 assert.ok(raised.limbs[0][2][1]<p.limbs[0][2][1])
 assert.deepEqual(raised.limbs[1],control(.18,idle).limbs[1])
 assert.deepEqual(pose(.18,idle),raised)
 const tail=pose(.20,idle)
 assert.notDeepEqual(tail,raised);assert.notDeepEqual(tail,p)
 for(let i=21;i<520;i++){
  const q=pose(i/100,Array(8).fill(i%2))
  for(const [a,b,c,d,e,f] of q.limbs){
   const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
   assert.ok(Math.abs(dist(a,b)-.232)<1e-8&&Math.abs(dist(b,c)-.235)<1e-8)
   assert.ok(Math.abs(dist(d,e)-.31)<1e-8&&Math.abs(dist(e,f)-.31)<1e-8)
  }
 }
 assert.deepEqual(pose(0,idle),p)
})
