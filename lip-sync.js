// Timeline is in song seconds. The worker emits one class per 256 samples at 16 kHz.
const LipSync=(()=>{
 const labels='aa E I O U PP SS TH DD FF kk nn RR CH sil'.split(' ')
 const forms=[[.96,.14],[.58,.72],[.27,.91],[.75,-.72],[.31,-.97],[0,-.08],[.14,.6],[.26,.21],[.33,.18],[.09,.27],[.47,.05],[.21,.2],[.35,-.35],[.22,-.57],[0,0]]
 function vocal(tracks){
  const valid=tracks.filter(t=>!/(instrumental|karaoke|(?:no|minus|without)[ _-]*(vocal|voice|vox|sång))/i.test(t.name)&&/vocal|vox|voice|sång|röst/i.test(t.name))
  const best=valid.find(t=>!/back|harmon|choir|kör/i.test(t.name))||valid[0]
  return best?tracks.indexOf(best):-1
 }
 function shape(stream,t){
  if(!stream)return null
  const x=t/.016+2,idx=Math.round(x)
  let open=0,wide=0,sum=0
  for(let j=idx-3;j<=idx+3;j++){
   const k=Math.max(0,3-Math.abs(x-j)),[a,b]=forms[stream[j]??14]
   open+=k*a;wide+=k*b;sum+=k
  }
  return {open:open/sum,wide:wide/sum,label:labels[stream[idx]??14]}
 }
 function start(track){
  if(!track?.buf||track.analysis)return track?.analysis
  track.analysis=new Promise(resolve=>{
   let worker
   function finish(stream){
    worker?.terminate();track.visemes=stream;track.failedLip=!stream;resolve()
   }
   try{
    worker=new Worker('head-audio-worker.js?v=340')
    worker.onmessage=e=>finish(e.data.stream)
    worker.onerror=()=>finish()
    const samples=track.buf.getChannelData(0).slice()
    worker.postMessage({samples,rate:track.buf.sampleRate},[samples.buffer])
   }catch{finish()}
  })
  return track.analysis
 }
 return {start,shape,vocal}
})()
if(typeof module!=='undefined')module.exports=LipSync
