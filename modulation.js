// Take one measurement per spectrogram frame, then smooth at the motion rate.
function sweepTone(rate=24000){
 let phase=0
 return Float32Array.from({length:rate*12},(_,i)=>{
  const t=i/rate,frequency=120*2**(2-2*Math.cos(Math.PI*t/6))
  phase+=2*Math.PI*frequency/rate
  return .075*Math.sin(phase)*Math.min(1,t*20,(12-t)*20)*Math.min(1,Math.sqrt(360/frequency))
 })
}
function sweepTrace(field,count,kind,lo,hi,ms,period){
 const trace=new Float32Array(count),hz=new Float32Array(count)
 if(kind==='lfo'){
  for(let i=0;i<count;i++)trace[i]=.5-.5*Math.cos(2*Math.PI*i/(100*period))
  return {trace,hz}
 }
 const bins=[]
 for(let b=0;b<specBands;b++){
  const h=specHz(b+.5)
  if(h>=lo&&h<=hi)bins.push([b,h])
 }
 const alpha=ms?1-Math.exp(-10/ms):1
 let prev=0
 for(let j=0;j<field.frames&&2*j<count;j++){
  let peak=0,total=0,sum=0,f=0
  for(const [b,h] of bins){
   const v=field.data[j*specBands+b],power=v*v
   if(power>peak){peak=power;f=h}
   total+=power;sum+=h*power
  }
  if(kind==='center'&&total)f=sum/total
  if(peak<1e-8)f=0
  const target=f?Math.log(f/lo)/Math.log(hi/lo):0
  for(let i=2*j;i<Math.min(count,2*j+2);i++){
   prev+=alpha*(target-prev);trace[i]=prev;hz[i]=f
  }
 }
 return {trace,hz}
}
let currentSweep=null
const sweepSlots=new Set()
function refreshSweep(){
 const kind=$('followType').value||'peak',lfo=kind==='lfo'
 const lo=+$('lowHz').value,hi=+$('highHz').value
 $('sweepBand').hidden=lfo;$('sweepPeriod').hidden=!lfo
 $('lagValue').textContent=$('lag').value+' ms'
 $('periodValue').textContent=$('period').value+' s'
 const invalid=!(lo>=32&&hi<=10240&&hi>lo&&specBin(hi)-specBin(lo)>=1)
 currentSweep=null
 if(lfo||(!invalid&&field)){
  currentSweep=sweepTrace(field,graph[0].length,kind,lo,hi,+$('lag').value,+$('period').value)
 }
 $('follow').disabled=!currentSweep
 $('flowNote').textContent=currentSweep?'':tr(invalid?'Välj ett bredare intervall inom 32–10240 Hz.|Choose a wider range between 32 and 10240 Hz.':'Analyserar …|Analyzing …')
 const points=[]
 if(currentSweep){
  const a=currentSweep.trace
  for(let i=0;i<=480;i++)points.push((i?'L':'M')+i+' '+(57-54*a[Math.floor(i*(a.length-1)/480)]).toFixed(1))
 }
 $('flowPath').setAttribute('d',points.join(' '))
 redraw()
}
function sweepTick(t,i){
 if(!currentSweep){$('flowValue').textContent='';return}
 const {trace,hz}=currentSweep
 $('flowValue').textContent=(hz[i]?Math.round(hz[i])+' Hz · ':'')+Math.round(100*trace[i])+' %'
 $('flowCursor').setAttribute('transform','translate('+480*t/duration+' 0)')
}
function wireSweep(){
 for(const id of ['lowHz','highHz','followType','lag','period'])$(id).oninput=refreshSweep
 $('bandFromBox').onclick=()=>{
  $('lowHz').value=Math.max(32,mark.low);$('highHz').value=Math.min(10240,mark.high);refreshSweep()
 }
 $('follow').onclick=()=>{
  if(!currentSweep)return
  const j=+$('flowTarget').value,slot=signals.length
  const kind=$('followType').value
  const name=kind==='lfo'?'LFO '+$('period').value+' s':(kind==='center'?'◇ ':'∿ ')+$('lowHz').value+'–'+$('highHz').value+' Hz · '+signals[scanSource]
  signals[slot]=name
  graph[slot]=currentSweep.trace;plans[slot]=plan(graph[slot],Math.round(6000/bpm),lead)
  sweepSlots.add(slot);routes[j]=slot;ui()
  $('flowNote').textContent=tr(name)+' · '+tr(labels[j])
 }
}
function initSweepDemo(actor){
 restartLearning();repeat=true;offset=0;duration=12
 style=actor==='body'?7:6
 const rate=24000,mono=sweepTone(rate)
 buffer=new AudioBuffer({numberOfChannels:1,length:mono.length,sampleRate:rate})
 buffer.copyToChannel(mono,0)
 title='120 – 1920 – 120 Hz'
 graph=trace(mono,rate);graph.push(new Float32Array(1200),new Float32Array(1200))
 $('lowHz').value=100;$('highHz').value=2050
 isolate(mono,rate)
 const sweep=sweepTrace(analyze(mono,rate),1200,'peak',100,2050,240,8)
 graph[18]=sweep.trace;sweepSlots.add(18);signals[18]='∿ 100–2050 Hz · Mix'
 routes=[18,18,18,9,18,9,9,18];inverted[1]=true
 strength[4]=56;strength[7]=72
 rebuild()
}

