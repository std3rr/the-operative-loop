// One video-only AVC track. WebCodecs supplies length-prefixed access units and avcC.
// Reject reordered output instead of writing misleading presentation timestamps.
const ElasticMP4=(()=>{
 const be=x=>Uint8Array.of(x>>>24,x>>>16,x>>>8,x)
 const half=x=>Uint8Array.of(x>>>8,x)
 const zero=n=>new Uint8Array(n)
 const str=s=>Uint8Array.from(s,c=>c.charCodeAt(0))
 function join(...parts){
  const out=zero(parts.reduce((n,x)=>n+x.length,0))
  let p=0
  for(const a of parts){out.set(a,p);p+=a.length}
  return out
 }
 function box(type,...parts){
  const data=join(str(type),...parts)
  return join(be(data.length+4),data)
 }
 function mux(width,height,seconds,config,frames){
  const n=frames.length,rate=90000,total=Math.round(rate*seconds)
  if(!config?.length||!n||frames[0].type!=='key'||frames.some((x,i)=>i&&x.timestamp<=frames[i-1].timestamp))throw Error('AVC')
  const sync=[],sizes=[],runs=[]
  frames.forEach((f,i)=>{
   if(f.type==='key')sync.push(be(i+1))
   sizes.push(be(f.data.length))
   const delta=Math.round(total*(i+1)/n)-Math.round(total*i/n)
   if(runs.at(-1)?.delta===delta)runs.at(-1).count++
   else runs.push({count:1,delta})
  })
  const matrix=join(be(65536),zero(12),be(65536),zero(12),be(0x40000000))
  const ftyp=box('ftyp',str('isom'),be(512),str('isomiso2avc1mp41'))
  const mvhd=box('mvhd',zero(12),be(rate),be(total),be(65536),half(256),zero(10),matrix,zero(24),be(2))
  const tkhd=box('tkhd',be(7),zero(8),be(1),zero(4),be(total),zero(16),matrix,be(width*65536),be(height*65536))
  const mdhd=box('mdhd',zero(12),be(rate),be(total),half(0x55c4),zero(2))
  const hdlr=box('hdlr',zero(8),str('vide'),zero(12),str('Video'),zero(1))
  const dinf=box('dinf',box('dref',zero(4),be(1),box('url ',be(1))))
  const avc=box('avc1',zero(6),half(1),zero(16),half(width),half(height),be(72<<16),be(72<<16),zero(4),half(1),zero(32),half(24),half(65535),box('avcC',config))
  const tables=join(box('stsd',zero(4),be(1),avc),
   box('stts',zero(4),be(runs.length),...runs.map(r=>join(be(r.count),be(r.delta)))),
   box('stss',zero(4),be(sync.length),...sync),
   box('stsc',zero(4),be(1),be(1),be(n),be(1)),
   box('stsz',zero(8),be(n),...sizes))
  function header(offset){
   const stbl=box('stbl',tables,box('stco',zero(4),be(1),be(offset)))
   const minf=box('minf',box('vmhd',be(1),zero(8)),dinf,stbl)
   return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)))
  }
  const moov=header(ftyp.length+header(0).length+8)
  const data=frames.map(x=>x.data)
  return new Blob([ftyp,moov,be(8+data.reduce((s,x)=>s+x.length,0)),str('mdat'),...data],{type:'video/mp4'})
 }
 async function encode(canvas,seconds,draw){
  if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')throw Error('AVC')
  const {width,height}=canvas,frames=[],n=Math.round(seconds*30)
  let settings
  for(const codec of ['avc1.42E028','avc1.420028','avc1.42E01F','avc1.4D4028']){
   const candidate={codec,width,height,framerate:30,bitrate:5200000,latencyMode:'realtime',avc:{format:'avc'}}
   try{if((await VideoEncoder.isConfigSupported(candidate)).supported){settings=candidate;break}}catch{}
  }
  if(!settings)throw Error('AVC')
  let config,failure
  const encoder=new VideoEncoder({error:e=>{failure=e},output(chunk,metadata){
   const desc=metadata?.decoderConfig?.description
   if(desc){
    const c=new Uint8Array(desc)
    if(config&&(config.length!==c.length||config.some((v,i)=>c[i]!==v)))failure=Error('AVC')
    config=c.slice()
   }
   const data=zero(chunk.byteLength);chunk.copyTo(data)
   frames.push({data,type:chunk.type,timestamp:chunk.timestamp})
  }})
  try{
   encoder.configure(settings)
   for(let i=0;i<n;i++){
    await draw((i+.5)*seconds/n,i/n)
    if(failure)throw failure
    const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6*seconds/n),duration:Math.round(1e6*seconds/n)})
    try{encoder.encode(frame,{keyFrame:i%30===0})}finally{frame.close()}
    if(encoder.encodeQueueSize>5)await encoder.flush()
   }
   await encoder.flush()
   if(failure||frames.length!==n)throw Error('AVC')
   return mux(width,height,seconds,config,frames)
  }finally{if(encoder.state!=='closed')encoder.close()}
 }
 return {mux,encode}
})()
if(typeof module!=='undefined')module.exports=ElasticMP4
