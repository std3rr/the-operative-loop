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
test('streamed inference requests bounded slices and keeps duration at the final partial block',async()=>{
 const {neuralTracks}=require('../neural.js')
 const pulls=[]
 const model={async separate(l,r){
  const pair={left:l,right:r}
  return {vocals:pair,other:pair,bass:pair,drums:pair}
 }}
 const rate=48000,total=rate*13
 const out=await neuralTracks(model,null,null,rate,22050,()=>{},{
  total,async read(first,end){
   pulls.push([first,end]);return {left:new Float32Array(end-first).fill(.25)}
  }
 })
 assert.ok(pulls.length>1&&pulls.every(([a,b])=>a>=0&&b<=total&&b-a<=8*rate))
 assert.equal(out[4].length,13*22050)
 assert.ok(out[4].every(v=>Math.abs(v-8192)<=1))
})
test('losing WebGL replaces the canvas and paints the next pose in 2D',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 let lost,draws=0,replaced=0,repaint=0
 const label={}
 const gl=new Proxy({isContextLost:()=>false},{get:(obj,key)=>obj[key]||(()=>true)})
 const flat=new Proxy({fill(){draws++},createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})})
 const replacement={getContext:kind=>{assert.equal(kind,'2d');return flat}}
 const canvas={getContext:()=>gl,cloneNode:()=>replacement,replaceWith(el){assert.equal(el,replacement);replaced++},
  addEventListener(type,cb){assert.equal(type,'webglcontextlost');lost=cb}}
 const draw=vm.runInNewContext(fs.readFileSync(__dirname+'/../render.js','utf8')+';makeRenderer(canvas)',{canvas,document:{getElementById:()=>label},redraw(){repaint++}})
 lost()
 draw(350,320,1,0,Array(8).fill(0),[1,1,1,0],0)
 assert.equal(label.textContent,'2D');assert.equal(replaced,1);assert.equal(repaint,1);assert.ok(draws>0)
})
