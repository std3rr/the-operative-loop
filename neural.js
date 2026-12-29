// Runs in a dedicated worker. No audio is sent to the model host.
function resampled(channel,sourceRate,start,length){
 const a=new Float32Array(length),step=sourceRate/44100
 for(let i=0;i<length;i++){
  const t=(i+start)*step,j=Math.floor(t),u=t-j
  a[i]=(channel[j]||0)*(1-u)+(channel[j+1]||0)*u
 }
 return a
}
async function neuralTracks(model,left,right,rate,targetRate,report){
 const n=Math.ceil(left.length*targetRate/rate)
 const tracks=Array.from({length:6},()=>new Int16Array(n))
 const block=targetRate*18,pad=44100
 let low=0,mid=0
 const c1=1-Math.exp(-2*Math.PI*155/targetRate),c2=1-Math.exp(-2*Math.PI*3450/targetRate)
 const pcm=v=>Math.round(32767*Math.max(-1,Math.min(1,v)))
 for(let start=0;start<n;start+=block){
  const count=Math.min(block,n-start),at=Math.round(start*44100/targetRate)-pad
  const len=Math.max(343980,Math.ceil(count*44100/targetRate)+2*pad)
  const result=await model.separate(resampled(left,rate,at,len),resampled(right,rate,at,len))
  for(const key of ['drums','bass','other','vocals']){
   if(result[key]?.left?.length!==len||result[key]?.right?.length!==len)throw Error('output')
  }
  function mono(pair,i){return (pair.left[i]+pair.right[i]+pair.left[i+1]+pair.right[i+1])*.25}
  for(let i=0;i<count;i++){
   const j=start+i,k=pad+Math.floor(i*44100/targetRate),drum=mono(result.drums,k)
   low+=c1*(drum-low);mid+=c2*(drum-mid)
   tracks[0][j]=pcm(low);tracks[1][j]=pcm(mid-low);tracks[2][j]=pcm(drum-mid)
   tracks[3][j]=pcm(mono(result.bass,k));tracks[4][j]=pcm(mono(result.vocals,k));tracks[5][j]=pcm(mono(result.other,k))
  }
  report((start+count)/n)
 }
 return tracks
}
if(typeof module!=='undefined')module.exports={neuralTracks}
if(typeof self!=='undefined')self.onmessage=async({data:{left,right,rate,file}})=>{
 let stage='runtime'
 try{
  const path='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
  const [ort,{DemucsProcessor}]=await Promise.all([
   import(path+'ort.bundle.min.mjs'),
   import('https://cdn.jsdelivr.net/npm/demucs-web@1.0.2/src/processor.js')
  ])
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths=path
  stage='download';postMessage({stage})
  const processor=new DemucsProcessor({ort,sessionOptions:{executionProviders:['wasm']},
   onDownloadProgress:(n,total)=>postMessage({stage,progress:n/total}),
   onProgress:({currentSegment,totalSegments})=>postMessage({stage:'segment',currentSegment,totalSegments})})
  await processor.loadModel(file?await file.arrayBuffer():'https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx')
  stage='inference';postMessage({stage})
  const tracks=await neuralTracks(processor,left,right||left,rate,22050,progress=>postMessage({stage,progress}))
  postMessage({tracks},tracks.map(a=>a.buffer))
 }catch(err){postMessage({error:stage,detail:String(err.message).slice(0,160)})}
}
