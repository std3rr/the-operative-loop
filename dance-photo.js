// Split the bundled dancer once. Attach cropped textures to the retargeted bones.
function photoRig(image,make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})){
 const rest=readBody(dancerData.joints).coords.map(([x,y])=>[x*720,y*960])
 const matte=new Uint8Array(360*480)
 for(let i=0;i<dancerData.runs.length;i+=2)matte.fill(1,dancerData.runs[i],dancerData.runs[i+1])
 const full=make(720,960),g=full.getContext('2d')
 g.drawImage(image,0,0,720,960)
 const pixels=g.getImageData(0,0,720,960),d=pixels.data
 for(let y=0;y<960;y++)for(let x=0;x<720;x++){
  if(!matte[(y>>1)*360+(x>>1)])d[4*(y*720+x)+3]=0
 }
 g.putImageData(pixels,0,0)
 const pieces=[]
 function piece(i,j,outline){
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys)
  const part=make(Math.max(...xs)-x,Math.max(...ys)-y),c=part.getContext('2d')
  c.translate(-x,-y);c.beginPath()
  outline.forEach(([u,v],k)=>k?c.lineTo(u,v):c.moveTo(u,v))
  c.closePath();c.clip();c.drawImage(full,0,0)
  const angle=q=>Math.atan2(q[j][1]-q[i][1],q[j][0]-q[i][0])
  pieces.push((ctx,q,head)=>{
   ctx.save();ctx.translate(...q[i]);ctx.rotate(angle(q)-angle(rest))
   ctx.drawImage(part,x-rest[i][0],y-rest[i][1])
   if(i===13&&head){
    // Use the same source coordinates as the portrait shader, before bone rotation.
    ctx.translate(-rest[i][0],-rest[i][1]);ctx.scale(720/1086,720/1086)
    if(head.image){
     ctx.beginPath();ctx.ellipse(530,178,54,67,-.05,0,Math.PI*2);ctx.clip()
     ctx.drawImage(head.image,405,74,234,312)
    }else if(head.open>.04){
     ctx.fillStyle='#341719';ctx.beginPath()
     ctx.ellipse(532,207,14+4*head.wide,7*head.open,-.05,0,Math.PI*2);ctx.fill()
    }
   }
   ctx.restore()
  })
 }
 piece(7,8,[[155,553],[258,585],[191,875],[90,875]])
 piece(10,11,[[415,585],[500,556],[595,845],[450,845]])
 piece(6,7,[[246,429],[351,442],[350,500],[236,642],[151,620]])
 piece(9,10,[[347,442],[440,423],[505,613],[433,636],[345,492]])
 piece(14,13,[[240,196],[346,150],[447,203],[434,375],[467,482],[350,501],[220,481],[248,320]])
 piece(13,12,[[275,20],[422,20],[404,174],[371,214],[327,203],[290,170]])
 piece(0,1,[[258,193],[281,235],[241,331],[190,371],[147,321],[220,203]])
 piece(3,4,[[413,198],[480,225],[513,346],[469,384],[433,356],[411,244]])
 piece(1,2,[[37,350],[119,374],[195,304],[222,347],[143,399],[112,462],[30,438]])
 piece(4,5,[[457,363],[487,315],[558,388],[623,361],[649,456],[573,470]])
 return (ctx,w,h,p,id,head)=>{
  const q=Retarget.fit(rest,p),scale=Math.min(w/900,h/1200)
  ctx.save();ctx.setTransform(1,0,0,1,0,0)
  const bg=ctx.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,Math.max(w,h)*.69)
  bg.addColorStop(0,'#305256');bg.addColorStop(1,'#03141c')
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  ctx.translate(w/2,h/2);const z=head?.zoom||1
  ctx.scale(scale*z,scale*z)
  const follow=Math.min(1,z-1)
  ctx.translate(-360-(q[12][0]-360)*follow,-433-(q[12][1]-433)*follow)
  ctx.fillStyle='#06131675';ctx.beginPath();ctx.ellipse(q[14][0],891,214,21,0,0,Math.PI*2);ctx.fill()
  for(const draw of pieces)draw(ctx,q,head)
  ctx.restore()
  if(id!=null)bodyScenes[id]=bodyProjection({next:q.map(([x,y])=>[(x+90)/1200,(y+167)/1200]),visible:q.map(()=>true)},w,h,.75)
 }
}
let cachedDancer
function drawScoreDancer(ctx,w,h,p,id){
 const image=prepareDancer()
 if(!image.naturalWidth)return
 cachedDancer??=photoRig(image)
 cachedDancer(ctx,w,h,p,id)
}
