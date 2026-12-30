// Canonical order matches readBody. Positions are normalized by the height of the puppet.
const Retarget=(()=>{
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const points=p=>[...p.limbs[0].slice(0,3),...p.limbs[1].slice(0,3),...p.limbs[0].slice(3),...p.limbs[1].slice(3),p.head,p.neck,p.hip]
 const pack=p=>points(p).flat().map(x=>Math.round(x*10000)/10000)
 function unpack(row){
  const q=Array.from({length:15},(_,j)=>row.slice(j*2,j*2+2))
  return {limbs:[0,3].map(i=>[...q.slice(i,i+3),...q.slice(i+6,i+9)]),hip:q[14],neck:q[13],head:q[12],angle:Math.atan2(q[13][0]-q[12][0],q[13][1]-q[12][1])}
 }
 function drag(p,j,target){
  const q=points(p),move=(a,b)=>{a[0]=b[0];a[1]=b[1]}
  const along=(a,b,l)=>{const f=l/Math.max(.00001,distance(a,b));return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
  if(j===12){move(q[12],along(q[13],target,.162));p.angle=Math.atan2(q[13][0]-q[12][0],q[13][1]-q[12][1]);return}
  if(j===14||j===6||j===9){
   const dx=Math.max(-.35,Math.min(.35,target[0]-q[j][0])),dy=Math.max(-.4,Math.min(.27,target[1]-q[j][1]))
   for(const v of q){v[0]+=dx;v[1]+=dy}
   return
  }
  if(j===13||j%3===0){
   const a=q[14],b=q[j],u=Math.atan2(target[1]-a[1],target[0]-a[0])-Math.atan2(b[1]-a[1],b[0]-a[0])
   const ang=Math.max(-1,Math.min(1,Math.atan2(Math.sin(u),Math.cos(u)))),c=Math.cos(ang),s=Math.sin(ang)
   for(const i of [0,1,2,3,4,5,12,13]){
    const x=q[i][0]-a[0],y=q[i][1]-a[1];move(q[i],[a[0]+x*c-y*s,a[1]+x*s+y*c])
   }
   p.angle-=ang;return
  }
  const i=j-j%3,[a,b,d]=q.slice(i,i+3),l=distance(a,b),r=distance(b,d)
  if(j%3===1){
   if(distance(a,target)<.00001)return
   const next=along(a,target,l)
   move(d,[d[0]+next[0]-b[0],d[1]+next[1]-b[1]]);move(b,next);return
  }
  const span=Math.min(l+r,Math.max(Math.abs(l-r)+.001,distance(a,target)))
  if(distance(a,target)<.00001)return
  const to=along(a,target,span),x=(to[0]-a[0])/span,y=(to[1]-a[1])/span
  const u=(l*l-r*r+span*span)/(2*span),h=Math.sqrt(Math.max(0,l*l-u*u))*(i%6?-1:1)
  move(b,[a[0]+x*u-y*h,a[1]+y*u+x*h]);move(d,to)
 }
 function player(s,S,makeRig){
  const start=s.start,end=s.frames.at(-1)[0]
  let times,rows
  if(s.bones){times=s.frames.map(r=>r[0]);rows=s.bones}
  else{
   const sim=makeRig();times=[];rows=[]
   for(let i=0;i<=Math.ceil((end-start)*60);i++){
    const t=Math.min(end,start+i/60)
    times.push(t);rows.push(pack(sim(t,S.read(s,t),{gravity:s.gravity??1,stamp:s.stomp||[false,false]})))
   }
  }
  return t=>{
   if(t<=times[0])return unpack(rows[0])
   if(t>=end)return unpack(rows.at(-1))
   let a=0,b=times.length-1
   while(b-a>1){const mid=(a+b)>>1;if(times[mid]<=t)a=mid;else b=mid}
   const f=(t-times[a])/(times[b]-times[a])
   return unpack(rows[a].map((x,i)=>x+f*(rows[b][i]-x)))
  }
 }
 // Preserve segment lengths of the destination body while transferring joint directions.
 function fit(rest,p){
  const q=points(p),out=rest.map(v=>v.slice()),size=distance(rest[13],rest[14])
  const hip=out[14]
  hip[0]+=size*q[14][0]*2.1;hip[1]+=size*(q[14][1]-.084)*1.8
  const orient=(i,j,blend=1)=>{
   const A=Math.atan2(q[j][1]-q[i][1],q[j][0]-q[i][0]),B=Math.atan2(rest[j][1]-rest[i][1],rest[j][0]-rest[i][0])
   const angle=B+blend*Math.atan2(Math.sin(A-B),Math.cos(A-B)),len=distance(rest[i],rest[j])
   out[j][0]=out[i][0]+len*Math.cos(angle);out[j][1]=out[i][1]+len*Math.sin(angle)
  }
  orient(14,13,.85);orient(13,12,.9)
  for(const j of [0,3,6,9]){
   orient(j<6?13:14,j,.85);orient(j,j+1,j<6?.9:.78);orient(j+1,j+2,j<6?.9:.75)
  }
  return out
 }
 return {points,pack,unpack,distance,drag,player,fit}
})()
if(typeof module!=='undefined')module.exports=Retarget
