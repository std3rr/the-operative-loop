// Monitor only. Onset and section measurements use the original decoded stems.
const StudioMix=(()=>{
 function mono(pcm){
  const out=new Float32Array(pcm.length)
  let strongest=0,best=0,sum=0
  for(let j=0;j<pcm.numberOfChannels;j++){
   const data=pcm.getChannelData(j)
   let power=0
   for(let i=0;i<out.length;i++){
    const v=data[i]||0
    out[i]+=v/pcm.numberOfChannels;power+=v*v
   }
   if(power>strongest){strongest=power;best=j}
  }
  for(const x of out)sum+=x*x
  if(sum<strongest*.0025)out.set(pcm.getChannelData(best))
  return out
 }
 function mix(stems){
  const rate=stems[0].buf.sampleRate
  const samples=new Float32Array(Math.max(...stems.map(s=>s.buf.length)))
  let loudest=null,best=0
  for(const s of stems){
   if(!s.on)continue
   const ch=s.buf.getChannelData(0)
   let power=0
   for(let i=0;i<ch.length;i++){samples[i]+=ch[i];power+=ch[i]*ch[i]}
   if(power>best){best=power;loudest=ch}
  }
  let energy=0,peak=0
  for(let i=0;i<samples.length;i++){const x=samples[i];energy+=x*x;peak=Math.max(peak,Math.abs(x))}
  const cancelled=energy<best*.0025
  if(cancelled){
   samples.fill(0);samples.set(loudest);peak=0
   for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]))
  }
  const gain=peak?Math.min(4,.86/peak):1,block=Math.max(1,Math.round(rate/20))
  const levels=new Float32Array(Math.ceil(samples.length/block))
  for(let i=0;i<samples.length;i++){
   samples[i]*=gain
   const k=Math.floor(i/block)
   levels[k]=Math.max(levels[k],Math.abs(samples[i]))
  }
  return {samples,rate,levels,peak:peak*gain,cancelled}
 }
 function wav({samples,rate}){
  const bytes=new ArrayBuffer(44+samples.length*2),view=new DataView(bytes)
  const str=(i,s)=>[...s].forEach((ch,j)=>view.setUint8(i+j,ch.charCodeAt(0)))
  str(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);str(8,'WAVEfmt ')
  for(const [i,n] of [[16,16],[24,rate],[28,rate*2],[40,samples.length*2]])view.setUint32(i,n,true)
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true)
  str(36,'data')
  for(let i=0;i<samples.length;i++)view.setInt16(44+2*i,Math.round(32767*samples[i]),true)
  return new Blob([bytes],{type:'audio/wav'})
 }
 // Locate a cue for explicit audition without removing any timeline silence.
 function cue(m){
  if(!m?.peak)return null
  const i=m.levels.findIndex(v=>v>=Math.min(m.peak,Math.max(.002,m.peak*.04)))
  return i<0?null:Math.max(0,(i-2)/20)
 }
 function tap(context){
  if(!context.createAnalyser)return null
  const node=context.createAnalyser()
  node.fftSize=2048
  const data=new Float32Array(node.fftSize)
  return {node,level(){
   node.getFloatTimeDomainData(data)
   let peak=0
   for(const v of data)peak=Math.max(peak,Math.abs(v))
   return peak
  }}
 }
 function playback(){
  try{if(globalThis.navigator?.audioSession)navigator.audioSession.type='playback'}catch{}
 }
 return {mono,mix,wav,cue,tap,playback}
})()
if(typeof module!=='undefined')module.exports=StudioMix
