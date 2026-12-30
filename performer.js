// Texture the articulated shoulder/elbow rig with the bundled fictional performer.
// Coordinates are on a 720 x 960 image. Shortening accounts for the arm swinging in depth.
function performer(image,make){
 function layer(){
  const c=make(720,960),g=c.getContext('2d')
  g.drawImage(image,0,0,720,960)
  return [c,g]
 }
 const [base,g]=layer()
 const arms=[
 [[251,239],[201,329],[114,399],[[259,201],[235,204],[213,243],[182,286],[160,322],[108,357],[72,350],[42,440],[113,458],[140,409],[216,360],[244,327],[263,288],[270,242]]],
 [[441,246],[475,348],[559,410],[[435,209],[474,225],[483,277],[501,334],[561,388],[613,365],[645,444],[579,477],[538,422],[462,384],[440,365],[434,299]]]
 ]
 const [original]=layer()
 const pieces=arms.map(([[x,y],[ex,ey],w,outline],i)=>{
  const [cut,h]=layer(),p=new Path2D()
  outline.forEach(([a,b],n)=>n?p.lineTo(a,b):p.moveTo(a,b));p.closePath()
  h.globalCompositeOperation='destination-in';h.fill(p)
  g.save();g.clip(p)
  const [clean,cc]=layer(),pixels=cc.getImageData(0,0,720,960),d=pixels.data
  for(let y=175;y<478;y++)for(let x=0;x<720;x++){
   const f=(y-175)/303,xx=i?Math.max(535,x):Math.min(180,x)
   for(let ch=0;ch<3;ch++)d[(720*y+x)*4+ch]=Math.round((1-f)*d[(720*174+xx)*4+ch]+f*d[(720*478+xx)*4+ch])
  }
  cc.putImageData(pixels,0,0);g.drawImage(clean,0,0)
  g.restore()
  function part(upper){
   const [c,d]=layer()
   d.clearRect(0,0,720,960)
   d.save();d.translate(ex,ey);d.rotate(i?-.52:.54);d.beginPath()
   d.rect(-300,upper?-300:0,600,300);d.arc(0,0,23,0,Math.PI*2);d.clip('nonzero')
   d.rotate(i?.52:-.54);d.translate(-ex,-ey);d.drawImage(cut,0,0);d.restore()
   return c
  }
  return [part(true),part(false)]
 })
 return (ctx,t,settings)=>{
  const r=Director.pose(t,settings)
  ctx.save();ctx.scale(ctx.canvas.width/840,ctx.canvas.height/1120);ctx.translate(60,85)
  ctx.drawImage(base,0,0)
  ctx.drawImage(base,0,0,1,960,-60,0,60,960);ctx.drawImage(base,719,0,1,960,720,0,60,960)
  ctx.drawImage(base,0,0,720,1,0,-85,720,85);ctx.drawImage(base,0,959,720,1,0,960,720,75)
  for(const x of [-60,720])for(const y of [-85,960])ctx.drawImage(base,x<0?0:719,y<0?0:959,1,1,x,y,60,85)
  arms.forEach(([[x,y],[ex,ey]],i)=>{
   const sign=i?1:-1,[u,v]=r.elbows[i],[a,b]=r.shoulders[i]
   const q=(Math.atan2(sign*(u-a),v-b)-.56)/.84
   ctx.save();ctx.translate(x,y);ctx.rotate(-sign*.86*q);ctx.scale(1,1-.08*Math.sin(q*Math.PI))
   ctx.drawImage(pieces[i][0],-x,-y);ctx.translate(ex-x,ey-y);ctx.rotate(-sign*.66*q)
   ctx.drawImage(pieces[i][1],-ex,-ey);ctx.restore()
   ctx.save();ctx.beginPath();ctx.ellipse(x,y+3,23,26,0,0,Math.PI*2);ctx.clip();ctx.drawImage(original,0,0);ctx.restore()
  })
  ctx.restore()
 }
}
if(typeof module!=='undefined')module.exports=performer
