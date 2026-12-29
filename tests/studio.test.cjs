const test=require('node:test'),assert=require('node:assert/strict')
const {trace,plan,demo}=require('../motion.js')
test('predict a missing pulse using only previous repetitions',()=>{
 const x=Float32Array.from({length:500},(_,i)=>i%50===0&&i!==400?1:0)
 const p=plan(x,50,12)
 assert.equal(p.expect[38],0)
 assert.ok(p.expect[388]>.9 && p.error[400]>.9)
 assert.equal(p.error[350],0)
 x.fill(0,390)
 assert.equal(plan(x,50,12).expect[388],p.expect[388])
})
test('silent input stays still and bass is distinct from treble',()=>{
 const x=new Float32Array(48000), s=trace(x,48000)
 assert.ok(s.every(a=>a.every(v=>!v)))
 for(let i=0;i<x.length;i++)x[i]=Math.sin(i*2*Math.PI*65/48000)*.6
 const y=trace(x,48000)
 assert.ok(y[1][80]>y[4][80]+.5)
})
const {response}=require('../motion.js')
test('demo omission at 7.5s differentiates prediction from advance access and reflex',()=>{
 const x=trace(demo(24000),24000)[1],p=plan(x,50,12)
 assert.ok(p.error[750]>.9)
 assert.ok(response(x,p,738,1,12,34)>.7)
 assert.ok(response(x,p,738,2,12,34)<.05)
 assert.ok(response(x,p,738,0,12,34)<.05)
})
test('memory decays and resets on replay',()=>{
 const x=new Float32Array([1,0,0,0]),p=plan(x,50,12)
 assert.ok(response(x,p,1,0,12,2)>0)
 assert.equal(response(x,p,3,0,12,2),0)
 assert.equal(response(x,p,0,0,12,2),1)
})
const {attention,interpolate,easing}=require('../motion.js')
test('attention prefers a new event over a sustained loud band, then releases into silence',()=>{
 const x=Array.from({length:8},()=>new Float32Array(400))
 x[1].fill(.87,0,180);x[4].fill(.6,120,128)
 const a=attention(x,50)
 assert.equal(a.focus[90],1)
 assert.equal(a.focus[126],4)
 assert.equal(a.focus[399],0)
 x[4].fill(1,140)
 assert.deepEqual(attention(x,50).focus.slice(0,140),a.focus.slice(0,140))
})
test('easing curves reach targets and causal interpolation ignores future data',()=>{
 for(let c=0;c<4;c++){
  assert.equal(easing(0,c),0);assert.equal(easing(1,c),1)
  assert.equal(interpolate(i=>+(i>=20),30,10,c,false),1)
  assert.equal(interpolate(i=>+(i>=20),19,10,c,false),0)
 }
 assert.ok(interpolate(i=>+(i>=20),15,10,1,true)<interpolate(i=>+(i>=20),15,10,2,true))
})
test('demo highlights the new high tone and registers the missing pulse',()=>{
 const x=trace(demo(24000),24000)
 x.push(new Float32Array(1200),new Float32Array(1200))
 const a=attention(x,50)
 assert.notEqual(a.focus[410],4)
 assert.equal(a.focus[430],4)
 assert.equal(a.reason[430],1)
 assert.equal(a.reason[750],2)
 assert.equal(a.signal[430],x[4][430])
})
test('an isolated instrument wins and interpolation follows the selected direction',()=>{
 const x=Array.from({length:8},()=>new Float32Array(200))
 x[7].fill(.9,10,50)
 assert.equal(attention(x,50).focus[20],7)
 for(let c=0;c<4;c++){
  const read=i=>+(i>=20)
  assert.equal(interpolate(read,25,10,c,false),easing(.5,c))
  assert.equal(interpolate(read,20,10,c,true),1)
  assert.equal(interpolate(read,20,10,4,false),1)
 }
})
const {listener,learn}=require('../motion.js')
test('equal experience yields equal preferences, selective experience changes later choices',()=>{
 const x=Array.from({length:8},()=>new Float32Array(500))
 x[1].fill(.75);x[4].fill(.75)
 const s=attention(x,50).scores
 const a=listener(),b=listener(),c=listener()
 for(let i=0;i<500;i++){
  learn(a,x,s,i,i<300?1:0);learn(b,x,s,i,i<300?4:0);learn(c,x,s,i,i<300?1:0)
 }
 assert.deepEqual(a,c);assert.equal(a.focus,1);assert.equal(b.focus,4)
 assert.ok(a.weights[1]>.5&&b.weights[4]>.5)
 const before=a.weights.slice()
 learn(a,x,s,20,4,true);assert.deepEqual(a.weights,before)
})
test('silent training creates no preference and an unexpected loud band can break focus',()=>{
 const x=Array.from({length:8},()=>new Float32Array(500))
 x[1].fill(.3,100);x[4].fill(1,450)
 const s=attention(x,50).scores,l=listener()
 for(let i=0;i<100;i++)learn(l,x,s,i,4)
 assert.ok(l.weights.every(v=>v===0))
 for(let i=100;i<450;i++)learn(l,x,s,i,1)
 learn(l,x,s,450,0)
 assert.equal(l.focus,4)
})
test('demo diverges after guidance but a new high tone briefly reunites both listeners',()=>{
 const x=trace(demo(24000),24000)
 x.push(new Float32Array(1200),new Float32Array(1200))
 const s=attention(x,50).scores,a=listener(),b=listener()
 let different=0
 for(let i=0;i<1200;i++){
  learn(a,x,s,i,i<300?1:0);learn(b,x,s,i,i<300?4:0)
  if(i>=300&&a.focus!==b.focus)different++
  if(i===430){assert.equal(a.focus,4);assert.equal(b.focus,4)}
 }
 assert.equal(different,760)
 assert.equal(a.trail.length,120)
})
