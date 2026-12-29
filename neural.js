// Runs in a dedicated worker. No audio is sent to the model host.
function resampled(channel,sourceRate,start,length){
 const a=new Float32Array(length),step=sourceRate/44100
 for(let i=0;i<length;i++){
  const t=(i+start)*step,j=Math.floor(t),u=t-j
  a[i]=(channel[j]||0)*(1-u)+(channel[j+1]||0)*u
 }
 return a
}
async function neuralTracks(model,left,right,rate,targetRate,report,stream){
 const total=stream?stream.total:left.length
 const n=Math.ceil(total*targetRate/rate)
 const tracks=Array.from({length:6},()=>new Int16Array(n))
 const block=targetRate*6,pad=39690
 let low=0,mid=0
 const c1=1-Math.exp(-2*Math.PI*155/targetRate),c2=1-Math.exp(-2*Math.PI*3450/targetRate)
 const pcm=v=>Math.round(32767*Math.max(-1,Math.min(1,v)))
 for(let start=0;start<n;start+=block){
  const count=Math.min(block,n-start),at=Math.round(start*44100/targetRate)-pad
  const len=Math.max(343980,Math.ceil(count*44100/targetRate)+2*pad)
  const first=stream?Math.max(0,Math.floor(at*rate/44100)):0
  const end=Math.min(total,Math.ceil((at+len)*rate/44100)+1)
  const src=stream?await stream.read(first,end):{left,right}
  const rel=at-first*44100/rate
  const result=await model.separate(resampled(src.left,rate,rel,len),resampled(src.right||src.left,rate,rel,len))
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
async function weights(file){
 if(file)return file.arrayBuffer()
 const response=await fetch('https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx')
 if(!response.ok)throw Error('HTTP '+response.status)
 // Avoid retaining a list of chunks alongside the assembled model.
 const size=Number(response.headers.get('content-length'))
 if(!response.body||!size||response.headers.get('content-encoding'))return response.arrayBuffer()
 const bytes=new Uint8Array(size),reader=response.body.getReader()
 let at=0,percent=0
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  bytes.set(value,at);at+=value.length
  if(at/size*100>=percent+1){
   percent=Math.floor(at/size*100);postMessage({stage:'download',progress:at/size})
  }
 }
 if(at!==size)throw Error('Incomplete file')
 return bytes.buffer
}
if(typeof self!=='undefined')self.onmessage=async({data:{total,rate,file}})=>{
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
  let bytes=await weights(file)
  postMessage({stage:'initializing'})
  await processor.loadModel(bytes)
  bytes=null
  stage='inference';postMessage({stage})
  const read=(first,end)=>new Promise(resolve=>{
   self.onmessage=e=>resolve(e.data)
   postMessage({stage:'read',first,end})
  })
  const tracks=await neuralTracks(processor,null,null,rate,22050,progress=>postMessage({stage,progress}),{total,read})
  await processor.session?.release()
  postMessage({tracks},tracks.map(a=>a.buffer))
 }catch(err){postMessage({error:stage,detail:String(err.message).slice(0,160)})}
}
