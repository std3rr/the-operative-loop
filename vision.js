// Loaded only on request, in a classic worker or a throttled main-thread fallback.
async function openVision(withHair){
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
 const models='https://storage.googleapis.com/mediapipe-models/'
 const {FilesetResolver,FaceLandmarker,ImageSegmenter}=await import(base+'/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(base+'/wasm')
 const face=await FaceLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:models+'face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},
  runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.45,minTrackingConfidence:.45
 })
 let hair=null
 if(withHair){
  try{
   hair=await ImageSegmenter.createFromOptions(files,{
    baseOptions:{modelAssetPath:models+'image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite',delegate:'CPU'},
    runningMode:'VIDEO',outputCategoryMask:true,outputConfidenceMasks:false
   })
  }catch{ /* face tracking can continue without segmentation */ }
 }
 let last=0
 return {
  hair:!!hair,
  close(){face.close();hair?.close()},
  detect(input,needHair){
   const time=last=Math.max(last+1,Math.floor(performance.now()))
   const points=face.detectForVideo(input,time).faceLandmarks[0]
   let mask=null
   if(points&&hair&&needHair)try{hair.segmentForVideo(input,time,result=>{
    const m=result.categoryMask
    if(m)mask={width:m.width,height:m.height,bytes:Uint8Array.from(m.getAsUint8Array(),v=>v===1?255:0)}
   })}catch{hair.close();hair=null}
   return {points,mask,hasHair:!!hair}
  }
 }
}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 let engine
 self.onmessage=async({data})=>{
  try{
   if(data.init){
    engine=await openVision(data.hair)
    self.postMessage({ready:true,hair:engine.hair});return
   }
   const result=engine.detect(data.frame,data.hair)
   self.postMessage(result,result.mask?[result.mask.bytes.buffer]:[])
  }catch{self.postMessage({failed:true})}
 }
}
