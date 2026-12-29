const test=require('node:test'),assert=require('node:assert/strict')
const {analyze,match,extract}=require('../recognition.js')
const rate=24000
function fixture(){
 return Float32Array.from({length:rate*3},(_,i)=>{
 const t=i/rate,q=t%1
 return q>.2&&q<.46?Math.sin(2*Math.PI*(t>1&&t<2?3000:440)*t)*(t>=2?.2:.7):0
 })
}
test('same sound at lower gain is found, different pitch is rejected',()=>{
 const data=analyze(fixture(),rate),hits=match(data,9,16,300,640,.83)
 assert.equal(hits.length,2)
 assert.ok(hits.some(h=>Math.abs(h.frame-109)<=1))
})
test('silent selection yields no hits',()=>assert.deepEqual(match(analyze(fixture(),rate),30,8,50,900,.7),[]))
test('preview keeps selected tone and suppresses other frequencies',()=>{
 const x=Float32Array.from({length:rate},(_,i)=>.3*Math.sin(2*Math.PI*440*i/rate)+.4*Math.sin(2*Math.PI*2900*i/rate))
 const y=extract(x,rate,0,1,320,580)
 const project=f=>Math.abs(y.reduce((s,v,i)=>s+v*Math.sin(2*Math.PI*f*i/rate),0)/rate)
 assert.ok(project(440)>.12&&project(2900)<.01)
})
test('stereo model adapter resamples, orders outputs and preserves the drum parent',async()=>{
 const {neuralTracks}=require('../neural.js')
 const model={async separate(l,r){
  assert.equal(l.length,r.length)
  const pair=v=>({left:new Float32Array(l.length).fill(v),right:new Float32Array(l.length).fill(v)})
  return {vocals:pair(.4),other:pair(.3),bass:pair(.2),drums:pair(.1)}
 }}
 const x=new Float32Array(48000),r=await neuralTracks(model,x,x,48000,22050,()=>{})
 assert.equal(r[4].length,22050)
 assert.ok(Math.abs((r[0][0]+r[1][0]+r[2][0])/32767-.1)<.001)
 assert.ok(r[4][11]>r[5][11]&&r[5][11]>r[3][11])
})
