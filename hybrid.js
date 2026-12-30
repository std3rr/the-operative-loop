'use strict'
const Hybrid=(()=>{
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 const aperture=(gap,k)=>smooth((gap-.022)/.065)*k
 // A deterministic 2 -> 6 -> 3 network. Fit log exposure per channel
 // on corresponding facial patches, independently for each frame.
 function fitLight(rows){
  if(rows.length<5)return ()=>[1,1,1]
  const weights=Array.from({length:6},(_,i)=>[Math.cos(i*1.04),Math.sin(i*1.04),.35,0,0,0])
  const bias=[0,0,0]
  const hidden=(x,y)=>weights.map(([a,b,c])=>Math.tanh(a*x+b*y+c))
  const output=h=>bias.map((v,k)=>weights.reduce((sum,w,j)=>sum+w[k+3]*h[j],v))
  for(let epoch=0;epoch<16;epoch++){
   const grad=weights.map(w=>w.map(()=>0)),db=[0,0,0]
   for(const [x,y,target] of rows){
    const h=hidden(x,y),err=output(h).map((v,k)=>clamp(v-target[k],-.32,.32))
    for(let k=0;k<3;k++)db[k]+=err[k]
    weights.forEach((w,j)=>{
     let d=0
     for(let k=0;k<3;k++){
      grad[j][k+3]+=err[k]*h[j]
      d+=err[k]*w[k+3]
     }
     d*=1-h[j]*h[j]
     grad[j][0]+=d*x;grad[j][1]+=d*y;grad[j][2]+=d
    })
   }
   const rate=.32/rows.length
   weights.forEach((w,j)=>w.forEach((v,k)=>w[k]-=rate*grad[j][k]))
   db.forEach((d,k)=>bias[k]-=rate*d)
  }
  return (x,y)=>output(hidden(x,y)).map(v=>Math.exp(clamp(v,-.85,.38)))
 }
 const upper=[78,191,80,81,82,13,312,311,310,415,308]
 const lower=[78,95,88,178,87,14,317,402,318,324,308]
 const skin=[50,280,101,330,118,347,119,348,120,349,121,350,123,352,205,425,36,266,206,426,187,411,4,5,195]
 function geometry(points,w,h,p,dx=0,dy=0){
  const at=i=>[points[i].x*w+dx,points[i].y*h+dy]
  p.mouth={top:upper.map(at),bottom:lower.map(at),samples:skin.map(at)}
 }
 function pixel(img,x,y){
  const {data,width:w,height:h}=img
  if(x<0||y<0||x>=w-1||y>=h-1)return null
  const i=4*(Math.floor(y)*w+Math.floor(x)),u=x%1,v=y%1
  if(data[i+3]<255)return null
  return [0,1,2].map(k=>{
   const a=i+k,b=a+4*w
   return (1-v)*((1-u)*data[a]+u*data[a+4])+v*((1-u)*data[b]+u*data[b+4])
  })
 }
 function mean(img,[x,y],r){
  const total=[0,0,0]
  for(const a of [-r,0,r])for(const b of [-r,0,r]){
   const rgb=pixel(img,x+a,y+b)
   if(!rgb)return null
   rgb.forEach((v,k)=>total[k]+=v/9)
  }
  return total
 }
 // Inputs use the source and destination image coordinate systems.
 function interior(out,src,s,t,strength,pins=[]){
  const alpha=aperture(s.features.gap,strength)
  if(!alpha||!s.mouth||!t.mouth)return
  const unit=t.unit,[cx,cy]=t.centers[2],co=Math.cos(t.angle),si=Math.sin(t.angle)
  const local=([x,y])=>[((x-cx)*co+(y-cy)*si)/unit,((y-cy)*co-(x-cx)*si)/unit]
  const rows=[]
  t.mouth.samples.forEach((pt,i)=>{
   const a=mean(src,s.mouth.samples[i],s.unit*.035),b=mean(out,pt,unit*.035)
   if(!a||!b||Math.min(...a,...b)<9)return
   rows.push([...local(pt),a.map((v,k)=>Math.log((b[k]+8)/(v+8)))])
  })
  if(rows.length<5)return
  const predict=fitLight(rows)
  // Find the displaced seam by inverting the same compact field as warp().
  function project([x,y]){
   let a=x,b=y
   for(let iter=0;iter<4;iter++){
    let dx=0,dy=0
    for(const [px,py,rx,ry,u,v,c,q] of pins){
     const m=((a-px)*c+(b-py)*q)/rx,n=((b-py)*c-(a-px)*q)/ry
     const f=Math.max(0,1-m*m-n*n)**2
     dx+=u*f;dy+=v*f
    }
    a=x+dx;b=y+dy
   }
   return local([a,b])
  }
  const columns=t.mouth.top.map((point,i)=>{
   const a=project(point),b=project(t.mouth.bottom[i])
   const up=s.mouth.top[i],lo=s.mouth.bottom[i]
   const opening=clamp(((lo[1]-up[1])*Math.cos(s.angle)-(lo[0]-up[0])*Math.sin(s.angle))/s.unit,0,.32)
   const gap=(1-strength)*Math.max(0,b[1]-a[1])+strength*opening*.94
   const middle=(a[1]+b[1])/2
   return {x:(a[0]+b[0])/2,y:middle-gap*.46,z:middle+gap*.54,up,lo}
  })
  if(columns.some((p,i)=>i&&p.x<=columns[i-1].x))return
  // Teeth sit on the jaw. Do not bend the whole tooth row along the
  // deformed target lip seam. Use the driver contour between both corners.
  const left=columns[0],right=columns[10]
  const tilt=Math.sin(s.angle),cosine=Math.cos(s.angle)
  const vertical=([x,y])=>(y*cosine-x*tilt)/s.unit
  for(let i=1;i<10;i++){
   const col=columns[i],f=(col.x-left.x)/(right.x-left.x)
   const arc=vertical(col.up)-(1-f)*vertical(left.up)-f*vertical(right.up)
   const base=left.y+(right.y-left.y)*f
   const offset=clamp(base+arc-col.y,-.072,.072)*alpha*.86
   col.y+=offset;col.z+=offset
  }
  const light=columns.map(p=>predict(p.x,p.y))
  const w=out.width,r=unit*.85
  for(let j=Math.max(0,Math.floor(cy-r));j<Math.min(out.height,cy+r);j++){
   for(let i=Math.max(0,Math.floor(cx-r));i<Math.min(w,cx+r);i++){
    const x=((i-cx)*co+(j-cy)*si)/unit,y=((j-cy)*co-(i-cx)*si)/unit
    if(x<=columns[0].x||x>=columns[10].x||Math.abs(y)>.49)continue
    let l=0
    while(columns[l+1].x<x)l++
    const a=columns[l],b=columns[l+1],u=(x-a.x)/(b.x-a.x)
    const mix=(p,q)=>p+(q-p)*u
    const top=mix(a.y,b.y),bottom=mix(a.z,b.z)
    if(y<=top||y>=bottom||bottom-top<.004)continue
    const v=(y-top)/(bottom-top)
    const coord=k=>(1-v)*mix(a.up[k],b.up[k])+v*mix(a.lo[k],b.lo[k])
    const rgb=pixel(src,coord(0),coord(1))
    if(!rgb)continue
    const edge=smooth(Math.min(y-top,bottom-y)/.019)
    for(let k=0;k<3;k++){
     const idx=4*(j*w+i)+k
     const shade=.94-.14*(2*v-1)**2-.18*(2*(x-left.x)/(right.x-left.x)-1)**2
     const value=shade*rgb[k]*mix(light[l][k],light[l+1][k])
     out.data[idx]+=alpha*edge*(value-out.data[idx])
    }
   }
  }
 }
 return {fitLight,aperture,interior,geometry}
})()
if(typeof module!=='undefined')module.exports=Hybrid
