// Fixed-camera, front-to-front turn. Keep masks for scoring, decode only selected textures again.
const Turn=(()=>{
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
 function fill(data,w,h,mask){
  const n=w*h,queue=new Int32Array(n),ok=new Uint8Array(n)
  let count=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x
   ok[k]=+(mask.bytes[Math.floor(y*mask.height/h)*mask.width+Math.floor(x*mask.width/w)]>=195)
  }
  // Erode by one pixel to keep mixed room/skin pixels out of the donor set.
  const seen=new Uint8Array(n)
  for(let k=w+1;k<n-w-1;k++)if(ok[k]&&ok[k-w]&&ok[k+w]&&ok[k-1]&&ok[k+1]&&k%w&&k%w!==w-1){
   seen[k]=1;queue[count++]=k
  }
  if(count<n*.01)throw Error('mask')
  function copy(i,k){
   if(i<0||i>=n||seen[i])return
   seen[i]=1;queue[count++]=i
   for(let j=0;j<4;j++)data[4*i+j]=data[4*k+j]
  }
  for(let j=0;j<count;j++){
   const k=queue[j]
   if(k%w)copy(k-1,k)
   if(k%w!==w-1)copy(k+1,k)
   copy(k+w,k);copy(k-w,k)
  }
  return data
 }
 function texture(src,mask){
  const c=document.createElement('canvas'),w=c.width=src.width,h=c.height=src.height
  const g=c.getContext('2d')
  g.drawImage(src,0,0)
  const im=g.getImageData(0,0,w,h)
  fill(im.data,w,h,mask);g.putImageData(im,0,0)
  return c
 }
 function choose(frames){
  const best=(f,rank)=>f.reduce((a,b)=>!a||rank(b)>rank(a)?b:a,null)
  const front=best(frames.filter(f=>f.full&&(f.t<=.18||f.t>=.82)),f=>f.score+f.width*.7-Math.min(f.t,1-f.t))
  if(!front||front.width<.28)throw Error('front')
  const middle=frames.filter(f=>f.t>.2&&f.t<.8)
  const reverse=best(middle.filter(f=>f.full&&f.width>front.width*.58),
   f=>f.score+f.width*.6-Math.abs(.5-f.t)+(f.sign!==front.sign?.4:0))
  const pivot=reverse?.t??.5
  const sides=[-1,1].map(s=>best(frames.filter(f=>f.t>=.1&&f.t<=.9&&
    (f.t-pivot)*s>0&&f.width<front.width*.58),f=>-f.width+.05*f.score)).filter(Boolean)
  if(!sides.length)throw Error('turn')
  const back=reverse&&(reverse.sign!==front.sign||sides.length===2)?reverse:null
  return {front,back,sides}
 }
 function measure(result,t,w,h){
  const pose=readBody(result.points)
  if(!pose||!result.mask)return
  const rest=pose.coords.map(([x,y])=>[x*w,y*h])
  const torso=rest[14][1]-rest[13][1]
  if(torso<h*.105||rest[12][1]<0)return
  const sign=Math.sign(result.points[11].x-result.points[12].x)
  const width=Math.abs(rest[0][0]-rest[3][0])/torso
  return {pose,rest,torso,width,t,sign,result,w,h,full:Figure.fullPose(pose),
   score:pose.coords.slice(0,13).reduce((a,p)=>a+p[3],0)/13}
 }
 // Each cross section uses the contiguous span near the projected spine.
 function span(f,t){
  const {rest,torso,result:{mask},w,h}=f
  const y=Math.round((rest[13][1]+t*torso)*mask.height/h)
  if(y<0||y>=mask.height)return 0
  const W=mask.width,x=Math.round((rest[13][0]+clamp(t,0,1)*(rest[14][0]-rest[13][0]))*W/w)
  const hit=u=>u>=0&&u<W&&mask.bytes[y*W+u]>145
  let k=x
  for(let d=0;!hit(k)&&d<torso*.16*W/w;d++)k=hit(x-d)?x-d:x+d
  if(!hit(k))return 0
  let l=k,r=k
  while(hit(l-1))l--
  while(hit(r+1))r++
  return (r-l+1)*w/W/torso
 }
 function refine(model,front,sides,reverse,face,landmarks){
  const V=model.vertices
  for(const {i,first,rows,sides:n} of model.parts){
   const head=i===12
   for(let row=1;row<rows;row++){
    const base=first+row*n,mid=8*base,t=V[mid+1]
    let depth=1
    if(head||i===13){
     const height=head?(t-1)*(front.rest[13][1]-front.rest[12][1])/front.torso:t
     const samples=sides.flatMap(f=>[-.015,0,.015].map(d=>span(f,height+d))).filter(v=>v>.08&&v<1.04).sort((a,b)=>a-b)
     const raw=V[mid+2]
     if(samples.length&&raw>.009){
      const target=clamp(samples[Math.floor(samples.length/2)]*.1225/raw,.68,1.42)
      const confidence=Math.min(1,row/4,(rows-row)/4)*(head?.7:.85)
      depth+=confidence*(target-1)
     }
    }
    const rear=reverse?.parts.find(p=>p.i===(i>=12?i:i%6<3?i+3:i-3))
    for(let b=0;b<n;b++){
     const k=8*(base+b),cos=Math.cos(b*2*Math.PI/n)
     V[k+2]*=depth
     if(rear&&cos<0){
      const other=8*(rear.first+row*n+(n-b)%n)
      const delta=-reverse.vertices[other]-V[k]
      V[k]+=clamp(delta,-.018,.018)*(-cos)
     }
     if(!head||cos<.2||!landmarks?.length||!face?.anchors)continue
     const x=(V[k+6]*front.w-face.x)/face.w,y=(V[k+7]*front.h-face.y)/face.w
     let sum=0,z=0
     for(const p of landmarks){
      const d=(p.x-x)**2+(p.y*face.h/face.w-y)**2
      if(d>.0025||!Number.isFinite(p.z))continue
      const weight=1/(.00007+d)
      sum+=weight;z-=p.z*weight
     }
     if(sum)V[k+2]+=clamp(z/sum*face.w*.245/front.torso,-.009,.013)*cos
    }
   }
  }
  return model
 }
 async function scan(v,sample,signal,progress){
  function wait(start,ms=12000){
   return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const abort=()=>end(Error('aborted')),timer=setTimeout(()=>end(Error('timeout')),ms)
    signal.addEventListener('abort',abort,{once:true})
    function end(err,val){
     clearTimeout(timer);signal.removeEventListener('abort',abort)
     v.removeEventListener('seeked',seek)
     err?reject(err):resolve(val)
    }
    function seek(){end()}
    try{start(end,seek)}catch(e){end(e)}
   })
  }
  const last=Math.max(0,v.duration-.06)
  async function frame(t){
   signal.throwIfAborted()
   const at=Math.max(.001,t*last)
   if(v.seeking||v.readyState<2||Math.abs(v.currentTime-at)>.0005)
    await wait((end,seek)=>{v.addEventListener('seeked',seek,{once:true});v.currentTime=at})
   signal.throwIfAborted()
   return sample(v,v.videoWidth,v.videoHeight)
  }
  const frames=[],worker=new Worker('vision.js?v=3130')
  function request(data,transfer){
   return wait(end=>{
    worker.onerror=worker.onmessageerror=()=>end(Error('worker'))
    worker.onmessage=e=>e.data.failed?end(Error('model')):end(null,e.data)
    worker.postMessage(data,transfer)
   },25000)
  }
  try{
   progress(0)
   await request({init:true,body:true,quality:'lite',independent:true})
   for(let j=0;j<=16;j++){
    const src=await frame(j/16),bitmap=await createImageBitmap(src)
    const result=await request({frame:bitmap},[bitmap])
    const f=measure(result,j/16,src.width,src.height)
    if(f)frames.push(f)
    src.width=1;progress(j+1)
   }
  }finally{worker.terminate()}
  const {front,back,sides}=choose(frames)
  const src=await frame(front.t),f=Avatar.fitImage({src},front.rest)
  f.manual=false;f.skin=texture(src,front.result.mask);f.mask=front.result.mask
  const make=a=>Avatar.build(a.rest,a.result.mask,a.w,a.h,readBody(a.result.world,a.pose.left)?.coords)
  const model=make(front)
  let rear,points
  if(back){
   const rev=await frame(back.t)
   try{
    const candidate=make(back)
    f.back={src:texture(rev,back.result.mask),rest:back.rest,uv:Avatar.rearUV(model,candidate)}
    rear=candidate
   }catch{ /* A clipped rear view must not discard the front. */ }
  }
  progress(18)
  try{
   points=(await Figure.detect(f.image,false,signal,15000)).points
   f.anchors=readFace(points,f.w/f.h)
  }catch{f.anchors=null}
  signal.throwIfAborted()
  f.image.getContext('2d').drawImage(f.skin,f.x,f.y,f.w,f.h,0,0,f.w,f.h)
  f.model=refine(model,front,sides,rear,f,points)
  f.scan={front:front.t*last,back:rear?back.t*last:null,profiles:sides.map(a=>a.t*last)}
  return f
 }
 return {scan,choose,measure,span,refine,fill,texture}
})()
if(typeof module!=='undefined')module.exports=Turn
