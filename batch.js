// Plan in source seconds. Short tails borrow time from the previous segment.
const Batch=(()=>{
 const prompt='Keep the identity and clothing from the image. Copy the full-body movement and timing from this clip. Preserve abrupt stops, asymmetric accents and mechanical reversals. Fixed camera, one continuous shot. No added gestures.'
 function split(duration,limit=8){
  if(!Number.isFinite(duration)||duration<3||![6,8].includes(limit))throw Error('duration')
  const rows=[]
  let start=0
  while(duration-start>limit){
   const end=Math.min(start+limit,duration-3)
   rows.push({start,end});start=end
  }
  rows.push({start,end:duration})
  return rows
 }
 function check({duration,width,height},direction,omni=false){
  if(!Number.isFinite(duration)||duration<3)return 'duration'
  if(duration>(direction==='image_direction'?10:30))return 'long'
  if(!(Math.min(width,height)>=(omni?700:340)&&Math.max(width,height)<=3850))return 'size'
  return ''
 }
 function dimensions(w,h,omni){
  const scale=Math.max(omni?720/Math.min(w,h):0,Math.min(1,1280/Math.max(w,h)))
  return [w,h].map(x=>2*Math.round(x*scale/2))
 }
 function plan(mode,instruction){
  return (mode==='abc'?['A','B','C']:[mode||'A']).map(method=>{
   if(method==='A')return {method,model:'kling-video-v3_0',tool:'motion_control',prompt:instruction}
   const role=method==='C'?'Edit 视频1. Replace the performer with the subject in 图片1. Keep the camera and background of 视频1.':'Follow 视频1 for movement only. Preserve the subject and setting of 图片1.'
   return {method,model:method==='F'?'kling-video-v4_0_flash':'kling-video-v4_0',tool:'omni_ref_video',prompt:role+' '+instruction}
  })
 }
 function job(index,source,span,movie,direction){
  return {file:'motion-'+String(index).padStart(3,'0')+'.mp4',source,start:span.start,end:span.end,
   duration:movie.duration,width:movie.width,height:movie.height,model:'kling-video-v3_0',motionDirection:direction,resolution:'720p',keepOriginalSound:false,prompt}
 }
 // Store already-compressed video without a second compression pass. ZIP32, ASCII paths.
 async function zip(entries){
  let offset=0
  const files=[],directory=[],table=Array.from({length:256},(_,c)=>{
   for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
   return c
  })
  for(const [name,file] of entries){
   if(!/^[a-zA-Z0-9._-]+$/.test(name)||offset+file.size>0xffff0000)throw Error('size')
   const crcBytes=new Uint8Array(await file.arrayBuffer())
   let c=-1
   for(let i=0;i<crcBytes.length;i++)c=table[(c^crcBytes[i])&255]^(c>>>8)
   const head=new Uint8Array(30+name.length),v=new DataView(head.buffer)
   v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true)
   v.setUint32(14,~c,true);v.setUint32(18,file.size,true);v.setUint32(22,file.size,true);v.setUint16(26,name.length,true)
   head.set(new TextEncoder().encode(name),30)
   const central=new Uint8Array(46+name.length),u=new DataView(central.buffer)
   u.setUint32(0,0x02014b50,true);u.setUint16(4,20,true)
   central.set(head.subarray(4,30),6);u.setUint32(42,offset,true);central.set(head.subarray(30),46)
   files.push(head,file);directory.push(central);offset+=head.length+file.size
  }
  const end=new Uint8Array(22),v=new DataView(end.buffer)
  v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true)
  v.setUint32(12,directory.reduce((s,x)=>s+x.length,0),true);v.setUint32(16,offset,true)
  return new Blob([...files,...directory,end],{type:'application/zip'})
 }
 return {split,check,job,zip,prompt,dimensions,plan}
})()
if(typeof module!=='undefined')module.exports=Batch
