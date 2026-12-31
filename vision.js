// Loaded only on request, in a classic worker or a throttled main-thread fallback.
async function openVision(withHair,body=false,quality="lite",maskEnabled=true,independent=false){
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
 const models='https://storage.googleapis.com/mediapipe-models/'
 const {FilesetResolver,PoseLandmarker,FaceLandmarker,ImageSegmenter}=await import(base+'/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(base+'/wasm')
 if(body){
  const tier=['lite','full','heavy'].includes(quality)?quality:'lite'
  const pose=await PoseLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetPath:models+'pose_landmarker/pose_landmarker_'+tier+'/float16/1/pose_landmarker_'+tier+'.task',delegate:'CPU'},
   runningMode:independent?'IMAGE':'VIDEO',numPoses:1,outputSegmentationMasks:maskEnabled,minPoseDetectionConfidence:.45,minPosePresenceConfidence:.45,minTrackingConfidence:.45
  })
  let last=0
  return {hair:false,close:()=>pose.close(),detect(input,hair,timestamp){
   const result=independent?pose.detect(input):pose.detectForVideo(input,last=Math.max(last+1,timestamp??Math.floor(performance.now())))
   try{
    const seg=result.segmentationMasks?.[0]
    const mask=seg?{width:seg.width,height:seg.height,bytes:Uint8Array.from(seg.getAsFloat32Array(),v=>Math.round(v*255))}:null
    return {points:result.landmarks[0],world:result.worldLandmarks?.[0],mask}
   }finally{result.close?.()}
  }}
 }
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
// Independent stills must not inherit tracking state from each other.
async function stillLandmarks(frames){
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
 const {FilesetResolver,FaceLandmarker}=await import(base+'/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(base+'/wasm')
 const model=await FaceLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},
  runningMode:'IMAGE',numFaces:1,minFaceDetectionConfidence:.45
 })
 try{
  return frames.map(frame=>{
   const points=model.detect(frame).faceLandmarks[0]
   return points?[33,133,362,263,168,6,197,195,4,234,454].map(i=>[points[i].x,points[i].y]):null
  })
 }finally{model.close()}
}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 let engine
 self.onmessage=async({data})=>{
  try{
   if(data.stills){self.postMessage({pair:await stillLandmarks(data.stills)});return}
   if(data.init){
    engine=await openVision(data.hair,data.body,data.quality,true,!!data.independent)
    self.postMessage({ready:true,hair:engine.hair});return
   }
   const result=engine.detect(data.frame,data.hair)
   self.postMessage(result,result.mask?[result.mask.bytes.buffer]:[])
  }catch{self.postMessage({failed:true})}finally{data.frame?.close?.()}
 }
}
