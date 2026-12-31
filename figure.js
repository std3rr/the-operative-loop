// Local still image. One segmentation pass, then rigid 2D layers driven by Retarget.
var Figure=(()=>{
 function surface(w,h){
  return Object.assign(document.createElement('canvas'),{width:w,height:h})
 }
 function fullPose(pose){
  return !!pose&&pose.coords.slice(0,13).every(([x,y,,v])=>v>.36&&x>=0&&x<=1&&y>=0&&y<=1)&&pose.coords[14][1]-pose.coords[13][1]>.09
 }
 function* partition(src,pose,mask){
  const w=src.width,h=src.height,rest=pose.coords.map(([x,y])=>[x*w,y*h])
  const pixels=src.getContext('2d').getImageData(0,0,w,h).data
  const size=Retarget.distance(rest[13],rest[14])
  const bones=[[7,8,.21],[10,11,.21],[6,7,.26],[9,10,.26],[14,13,.44],[13,12,.31],[0,1,.18],[3,4,.18],[1,2,.16],[4,5,.16]].map(([i,j,r])=>{
   const [x,y]=rest[i],dx=rest[j][0]-x,dy=rest[j][1]-y
   return {i,j,x,y,dx,dy,len:Math.max(1,dx*dx+dy*dy),weight:1/(r*r),x0:w,x1:0,y0:h,y1:0}
  })
  const owners=new Uint16Array(w*h),scores=new Float32Array(bones.length)
  for(let y=0;y<h;y++){
   if(!(y%8))yield
   for(let x=0;x<w;x++){
    const k=y*w+x,a=mask.bytes[Math.floor(y*mask.height/h)*mask.width+Math.floor(x*mask.width/w)]
    if(a<70)continue
    pixels[k*4+3]*=Math.min(1,(a-70)/120)
    let min=Infinity
    for(let b=0;b<bones.length;b++){
     const {x:u,y:v,dx,dy,len,weight,i}=bones[b],X=x-u,Y=y-v
     const f=Math.max(i===13?.36:0,Math.min(1,(X*dx+Y*dy)/len))
     scores[b]=((X-dx*f)**2+(Y-dy*f)**2)*weight
     min=Math.min(min,scores[b])
    }
    for(let b=0;b<bones.length;b++)if(scores[b]<=min+size*size*.0625){
     const l=bones[b]
     owners[k]|=1<<b
     l.x0=Math.min(l.x0,x);l.y0=Math.min(l.y0,y);l.x1=Math.max(l.x1,x);l.y1=Math.max(l.y1,y)
    }
   }
  }
  for(const [b,l] of bones.entries()){
   yield
   if(l.x1<=l.x0||l.y1<=l.y0)return null
   const c=l.img=surface(l.x1-l.x0+1,l.y1-l.y0+1),g=c.getContext('2d'),d=g.createImageData(c.width,c.height)
   for(let y=0;y<c.height;y++){
    if(!(y%16))yield
    for(let x=0;x<c.width;x++){
     const k=(y+l.y0)*w+x+l.x0
     if(owners[k]&(1<<b))d.data.set(pixels.subarray(k*4,k*4+4),(y*c.width+x)*4)
    }
   }
   g.putImageData(d,0,0)
  }
  return {rest,bones}
 }
 function compose(src,parts,face){
  const {rest,bones}=parts
  return (g,w,h,p,id,head)=>{
   const q=Retarget.fit(rest,p),z=head?.zoom||1,f=Math.min(1,z-1)
   const scale=Math.min(h*.84/src.height,w*.9/src.width)*z
   g.save();g.fillStyle='#102630';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(scale,scale)
   g.translate(-src.width/2*(1-f)-q[12][0]*f,-src.height/2*(1-f)-q[12][1]*f)
   for(const {i,j,x,y,x0,y0,dx,dy,img} of bones){
    g.save();g.translate(...q[i])
    g.rotate(Math.atan2(q[j][1]-q[i][1],q[j][0]-q[i][0])-Math.atan2(dy,dx))
    g.translate(-x,-y);g.drawImage(img,x0,y0)
    if(i===13&&head?.image&&face.anchors){
     const {x,y,w,h,anchors:a}=face
     g.beginPath();g.ellipse(x+a[12]*w,y+a[13]*h,a[14]*w*.94,a[15]*w*.96,Math.atan2((a[7]-a[5])*h,(a[6]-a[4])*w),0,Math.PI*2);g.clip()
     g.drawImage(head.image,x,y,w,h)
    }
    g.restore()
   }
   g.restore()
  }
 }
 function pieces(...args){
  const job=partition(...args)
  let step
  do{step=job.next()}while(!step.done)
  return step.value
 }
 function check(signal){
  if(signal?.aborted)throw signal.reason||new DOMException('Cancelled','AbortError')
 }
 async function split(src,pose,mask,signal,measure){
  const job=partition(src,pose,mask)
  for(;;){
   check(signal)
   const start=performance.now()
   let step
   do{
    step=job.next()
    if(step.done)return step.value
   }while(performance.now()-start<5)
   measure?.(performance.now()-start)
   await new Promise(resolve=>setTimeout(resolve,0))
  }
 }
 // Bound every asynchronous step. A blocked inference can be killed off-thread.
 function bounded(signal,ms,start){
  return new Promise((resolve,reject)=>{
   check(signal)
   let ended=false,cleanup
   function finish(error,value){
    if(ended)return
    ended=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel)
    if(error)reject(error);else resolve(value)
    cleanup?.()
   }
   const cancel=()=>finish(signal.reason||new DOMException('Cancelled','AbortError'))
   const timer=setTimeout(()=>finish(Error('timeout')),ms)
   signal?.addEventListener('abort',cancel,{once:true})
   try{start(finish,fn=>{cleanup=fn},()=>ended)}catch(err){finish(err)}
  })
 }
 function detect(image,body,signal,ms=20000){
  return bounded(signal,ms,(finish,cleanup,ended)=>{
   const worker=new Worker('vision.js?v=3130')
   cleanup(()=>worker.terminate())
   worker.onerror=worker.onmessageerror=()=>finish(Error('worker'))
   worker.onmessage=async({data})=>{
    if(data.failed)return finish(Error('model'))
    if(!data.ready)return finish(null,data)
    try{
     const frame=await createImageBitmap(image)
     if(ended()){frame.close();return}
     worker.postMessage({frame,hair:false},[frame])
    }catch(error){finish(error)}
   }
   worker.postMessage({init:true,body,hair:false,quality:'lite'})
  })
 }
 async function load(file,{signal,progress=()=>{}}={}){
  const url=URL.createObjectURL(file),img=new Image()
  let src
  try{
   img.src=url
   await bounded(signal,10000,finish=>img.decode().then(()=>finish(),finish))
   check(signal)
   const scale=Math.min(1,768/Math.max(img.naturalWidth,img.naturalHeight))
   src=surface(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)))
   src.getContext('2d').drawImage(img,0,0,src.width,src.height)
  }finally{URL.revokeObjectURL(url);img.removeAttribute('src')}
  let pose,parts,issue,model,skin,mask
  const still={src,image:src,x:0,y:0,w:src.width,h:src.height,draw:null,anchors:null}
  progress('body',still)
  try{
   const result=await detect(src,true,signal)
   pose=readBody(result.points)
   if(result.mask&&typeof Turn!=='undefined'){
    try{skin=Turn.texture(src,result.mask);mask=result.mask;Object.assign(still,{mask,skin})}catch{}
   }
   if(fullPose(pose)&&result.mask){
    progress('layers',still)
    parts=await split(src,pose,result.mask,signal)
    check(signal)
    const rest=parts?.rest||pose.coords.map(([x,y])=>[x*src.width,y*src.height])
    const world=readBody(result.world,pose.left)?.coords
    if(typeof Avatar!=='undefined')model=Avatar.build(rest,result.mask,src.width,src.height,world)
   }
  }catch(error){
   check(signal)
   issue=error.message
   if(issue==='timeout'||issue==='worker')return {...still,issue}
  }
  check(signal)
  let x=0,y=0,w=src.width,h=src.height
  if(parts){
   const [nx,ny]=parts.rest[12],size=Retarget.distance(parts.rest[12],parts.rest[13])
   h=Math.min(src.height,Math.max(1,Math.round(size*3.1)));w=Math.min(src.width,Math.round(h*.75))
   x=Math.round(Math.max(0,Math.min(src.width-w,nx-w*.5)))
   y=Math.round(Math.max(0,Math.min(src.height-h,ny-h*.39)))
  }
  const image=parts?surface(w,h):src
  if(parts)image.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h)
  const face={image,anchors:null,x,y,w,h,src,model,skin,mask}
  if(parts){face.redrawFor=f=>compose(src,parts,f);face.draw=face.redrawFor(face);face.rest=parts.rest}
  progress('face',face)
  try{
   const result=await detect(image,false,signal,15000)
   check(signal)
   face.anchors=readFace(result.points,w/h)
  }catch(error){check(signal);issue=error.message}
  face.issue=issue
  return face
 }
 return {load,fullPose,pieces,compose,detect,split}
})()
if(typeof module!=='undefined')module.exports=Figure
