const test=require('node:test'),a=require('node:assert/strict'),E=require('../elastic')
test('motion from a short local burst gets time on both sides, a hold stays unchanged',()=>{
 const x=new Uint8Array(64*80),y=x.slice();y.fill(255,500,1300)
 a.equal(E.energy(x,x,64),0)
 const scores=Array(180).fill(0);scores[90]=E.energy(x,y,64)
 const m=E.plan(scores,6,2.5,10)
 a.ok(m.clock[91]-m.clock[90]>.07)
 a.ok(m.clock[89]-m.clock[88]>.034)
 a.equal(m.clock[10],10/30)
 a.equal(E.plan(Array(180).fill(0),6,2,10).duration,6)
})
test('elastic map survives JSON and both directions with duration normalization',()=>{
 for(const seconds of [3.13,5.533333,9.96,15]){
  const values=Array.from({length:Math.round(seconds*30)},(_,i)=>i%24===4?1:.01)
  const m=E.read(JSON.parse(JSON.stringify(E.plan(values,seconds,3,seconds>10?30:10))))
  a.ok(m.duration>=seconds&&m.duration<=(seconds>10?30:10))
  for(let i=0;i<2000;i++){
   const t=i*seconds/2000
   a.ok(Math.abs(E.inverse(m,E.forward(m,t))-t)<1e-8)
  }
  a.equal(E.sample(m,0,false,seconds),0)
  a.equal(E.sample(m,seconds,true,m.duration+.2),m.duration+.2)
 }
})
test('reject malformed or incompatible timing maps, invalid duration and insufficient room',()=>{
 const m=E.plan([0,1,2,0,1],.17,2,10)
 for(const clock of [[0,2,1],[0,NaN],[0,999],[]])a.throws(()=>E.read({...m,clock}))
 a.throws(()=>E.plan(Array(310).fill(.3),10.3,2,10))
 a.throws(()=>E.read({...m,source:0}))
})
test('the 30 Hz round trip keeps every source pose including an isolated spike',()=>{
 const n=166,m=E.plan(Array.from({length:n},(_,i)=>i%17===2?10:.1),n/30,2.5,10)
 const count=Math.round(m.duration*30)
 for(let i=0;i<n;i++){
  const ref=Math.floor(E.sample(m,(i+.5)/30,true,m.duration)*count/m.duration)
  const src=Math.floor(E.sample(m,(ref+.5)*m.duration/count,false,m.source)*30)
  a.equal(src,i)
 }
})
test('silent AVC writer stores all access units and rejects reordering',async()=>{
 const {mux}=require('../elastic-mp4')
 const frames=[0,1,2].map(i=>({timestamp:i,type:i?'delta':'key',data:Uint8Array.of(0,0,0,1,65+i)}))
 const bytes=Buffer.from(await mux(720,960,.1,Uint8Array.of(1,2),frames).arrayBuffer())
 a.ok(bytes.indexOf('moov')<bytes.indexOf('mdat'))
 a.equal(bytes.readUInt32BE(bytes.indexOf('stco')+12),bytes.indexOf('mdat')+4)
 a.equal(bytes.readUInt32BE(bytes.indexOf('stsz')+12),3)
 a.throws(()=>mux(720,960,.1,Uint8Array.of(1),[frames[0],frames[2],frames[1]]))
})
test('Kling constant mode undoes a shortened return, even when it lost a frame',()=>{
 const m=E.uniform(166/30,1.5,30)
 a.equal(m.duration,8.3)
 a.ok(Math.abs(E.sample(m,83/30,true,248/30)-124/30)<1e-8)
 a.equal(E.uniform(24,1.5,30).duration,30)
 a.throws(()=>E.uniform(31,1.5,30))
})
