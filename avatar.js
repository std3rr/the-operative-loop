// Parametric silhouette reconstruction. Local Y runs along each bone.
// The front is sampled in photo coordinates. Depth is an anatomical estimate.
const Avatar=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const sub=(a,b)=>a.map((v,i)=>v-b[i])
 const dist=(q,i,j)=>Math.hypot(...sub(q[i].slice(0,3),q[j]))
 const unit=p=>p.map(x=>x/(Math.hypot(...p)||1))
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 function build(rest,mask,w,h,world){
  const vertices=[],indices=[],parts=[],torso=dist(rest,13,14)
  if(!(torso>2))throw Error('Missing silhouette')
  const scale=.245/torso
  function measure(i,j,base){
   const image=dist(rest,i,j)*scale
   const metric=world?.length===15?dist(world,i,j)*.245/dist(world,13,14):image
   return clamp(Number.isFinite(metric)?.55*metric+.45*image:image,base*.76,base*1.19)
  }
  const both=(i,n)=>(measure(i,i+1,n)+measure(i+3,i+4,n))*.5
  const lengths={arm:both(0,.148),forearm:both(1,.139),thigh:both(6,.185),shin:both(7,.186),
   shoulder:measure(0,3,.198)/2,hip:measure(6,9,.13)/2,neck:measure(13,12,.112)}
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&mask.bytes[Math.floor(y*mask.height/h)*mask.width+Math.floor(x*mask.width/w)]>115
  function section(i,j,start,end,maxWidth,depth,rows,sides){
   const head=i===12,body=i===13,leg=i>=6&&i<12
   const [x,y]=rest[i],[dx,dy]=sub(rest[j],rest[i]),length=Math.hypot(dx,dy)
   if(length<1)throw Error('Degenerate bone')
   const u=dy/length,v=-dx/length
   if(mask&&head){
    let top=0
    while(top>start&&inside(x+top*dx,y+top*dy))top-=1/length
    if(top<-.28)start=top+2/length
   }
   const first=vertices.length/8,offset=indices.length,ring=[]
   for(let a=0;a<=rows;a++){
    const s=a/rows,t=start+s*(end-start),X=x+t*dx,Y=y+t*dy
    const cap=Math.sqrt(Math.min(1,s*9,(1-s)*9))
    const neck=head?clamp((t-.3)*4,0,1):0
    const limit=torso*maxWidth*(1-neck*.54)
    function edge(sign){
     if(!mask){
      const shape=head?Math.sqrt(Math.max(.04,1-((t+.055)/.815)**2)):body?.97-.17*s:leg?.86-.29*s:.83-.18*s
      return limit*shape
     }
     let r=0
     for(;r<limit;r++)if(!inside(X+r*u*sign,Y+r*v*sign))break
     return r
    }
    const l=edge(-1),r=edge(1)
    const center=clamp((r-l)*.5,-limit*.26,limit*.26)
    const radius=clamp((l+r)*.5,limit*(body?.62:.35),limit)
    ring.push({t,X,Y,center,radius,cap,l,r})
   }
   for(let a=0;a<=rows;a++){
    const {t,X,Y,cap}=ring[a],prev=ring[Math.max(0,a-1)],next=ring[Math.min(rows,a+1)]
    const smooth=k=>(prev[k]+2*ring[a][k]+next[k])/4
    const radius=smooth('radius')*cap,mid=smooth('center')
    const slope=(prev.radius*prev.cap-next.radius*next.cap)/((next.t-prev.t)*length)
    for(let b=0;b<sides;b++){
     const theta=b*2*Math.PI/sides,s=Math.sin(theta),c=Math.cos(theta)
     const lateral=radius*s
     const {l,r}=ring[a]
     const tx=clamp(mid+lateral*.93,-Math.max(0,l-2),Math.max(0,r-2))
     const foot=leg&&i%3===1&&t>1?clamp((t-1)*4,0,1):0
     const nose=head?.012*Math.exp(-32*t*t-35*s*s)*Math.max(0,c):0
     const z=radius*depth*c+(foot*.047+nose)/scale
     vertices.push((mid+lateral)*scale,t,z*scale,...unit([s,slope,c/depth]),clamp((X+u*tx)/w,0,1),clamp((Y+v*tx)/h,0,1))
     if(a<rows){
      const k=first+a*sides+b,l=first+a*sides+(b+1)%sides
      indices.push(k,l,k+sides,l,l+sides,k+sides)
     }
    }
   }
   parts.push({i,j,first,rows,sides,start:offset,count:indices.length-offset})
  }
  section(13,14,-.14,1.21,.43,.64,26,32)
  for(const a of [0,3,6,9]){
   section(a,a+1,-.16,1.14,a<6?.155:.238,a<6?.97:.9,16,20)
   section(a+1,a+2,-.12,a<6?1.57:1.39,a<6?.126:.18,.96,22,20)
  }
  section(12,13,-.86,1.04,.33,1.04,32,40)
  return {parts,lengths,vertices:new Float32Array(vertices),indices:new Uint16Array(indices)}
 }
 // The back view reverses both the limb order and the direction across a ring.
 function rearUV(front,back){
  const out=new Float32Array(front.vertices.length/4)
  for(const {i,first,rows,sides} of front.parts){
   const other=back.parts.find(p=>p.i===(i>=12?i:i%6<3?i+3:i-3))
   if(other?.rows!==rows||other.sides!==sides)throw Error('Different topology')
   for(let a=0;a<=rows;a++)for(let b=0;b<sides;b++){
    const j=8*(other.first+a*sides+(sides-b)%sides)+6,k=2*(first+a*sides+b)
    out[k]=back.vertices[j];out[k+1]=back.vertices[j+1]
   }
  }
  return out
 }
 function profileDepth(model,pts){
  const torso=dist(pts,0,1),chest=dist(pts,2,3)
  if(torso<8||chest<4)throw Error('Invalid profile')
  const {first,rows,sides}=model.parts[0]
  const radius=model.vertices[8*(first+Math.round(.36*rows)*sides)+2]
  return clamp(chest*.245/(2*torso*radius),.55,1.45)
 }
 function frame(q,i,j,angle){
  const y=unit(sub(q[j],q[i])),r=angle*Math.PI/180
  const x=unit(cross(y,[Math.sin(r),0,Math.cos(r)]))
  return [...x,...y,...cross(x,y)]
 }
 const vertex=`
 attribute vec3 position,normal;
 attribute vec2 coord,backCoord;
 uniform mat3 basis;
 uniform vec3 root,camera;
 uniform float span,depth;
 varying vec2 uv,rear;
 varying vec3 n;
 varying float front;
 void main(){
  vec3 p=root+basis*(position*vec3(1.,span,depth));
  float d=2.1-p.z;
  gl_Position=vec4(vec2(4.08*p.x,-3.06*p.y)*camera.z-camera.xy*d,-p.z,d);
  rear=backCoord;uv=coord;n=basis*normal;front=normal.z;
 }`
 const fragment=`
 precision highp float;
 uniform sampler2D skin,portrait,backSkin;
 uniform float hasBack;
 uniform vec4 crop;
 uniform float skull,liveFace;
 varying vec2 uv,rear;
 varying vec3 n;
 varying float front;
 void main(){
  vec3 col=texture2D(skin,uv).rgb;
  vec2 faceUV=(uv-crop.xy)/crop.zw;
  if(skull>.5){
   float mask=1.-smoothstep(.31,.43,length((faceUV-vec2(.5,.39))*vec2(1.,1.15)));
   if(liveFace>.5)col=mix(col,texture2D(portrait,faceUV).rgb,mask*smoothstep(.04,.44,front));
   vec3 hair=min(texture2D(skin,crop.xy+crop.zw*vec2(.5,.23)).rgb,vec3(.29,.215,.185));
   hair*=.69+.38*max(0.,n.y);
   col=mix(hair*.79,col,smoothstep(.02,.44,front));
  }else{
   col*=.77+.23*smoothstep(-.4,.4,front);
  }
  if(hasBack>.5)col=mix(col,texture2D(backSkin,rear).rgb,1.-smoothstep(-.42,.09,front));
  vec3 N=normalize(n);
  float light=dot(N,normalize(vec3(-.4,-.55,.8)));
  float edge=pow(1.-abs(N.z),3.);
  gl_FragColor=vec4(col*(.76+.31*light)+edge*vec3(.11,.23,.27),1.);
 }`
 function renderer(){
  const c=document.createElement('canvas');c.width=600;c.height=800
  const gl=c.getContext('webgl',{alpha:true,antialias:true})
  const prog=Actor.program(gl,vertex,fragment)
  const u=Object.fromEntries(['basis','root','camera','span','depth','skin','portrait','backSkin','hasBack','crop','skull','liveFace'].map(k=>[k,gl.getUniformLocation(prog,k)]))
  const main=gl.createBuffer(),back=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,main)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  for(const [key,n,offset] of [['position',3,0],['normal',3,12],['coord',2,24]]){
   const id=gl.getAttribLocation(prog,key)
   gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,32,offset)
  }
  const rearAttr=gl.getAttribLocation(prog,'backCoord')
  gl.bindBuffer(gl.ARRAY_BUFFER,back);gl.enableVertexAttribArray(rearAttr)
  gl.vertexAttribPointer(rearAttr,2,gl.FLOAT,false,0,0)
  for(const [i,key] of ['skin','portrait','backSkin'].entries()){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
   gl.uniform1i(u[key],i)
  }
  gl.enable(gl.DEPTH_TEST)
  let current
  return (f,q,yaw,twist,head,depth)=>{
   if(gl.isContextLost())throw Error('WebGL')
   const m=f.model
   if(f!==current){
    gl.bindBuffer(gl.ARRAY_BUFFER,back)
    gl.bufferData(gl.ARRAY_BUFFER,f.back?.uv||new Float32Array(m.vertices.length/4),gl.STATIC_DRAW)
    gl.uniform1f(u.hasBack,f.back?1:0)
    if(f.back){
     gl.activeTexture(gl.TEXTURE2)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,f.back.src)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,main)
    gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW)
    gl.activeTexture(gl.TEXTURE0)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,f.skin||f.src)
    gl.uniform4f(u.crop,f.x/f.src.width,f.y/f.src.height,f.w/f.src.width,f.h/f.src.height)
    current=f
   }
   gl.activeTexture(gl.TEXTURE1)
   if(head.image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,head.image)
   gl.uniform1f(u.liveFace,head.image?1:0)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   const z=head.zoom||1,k=z*Math.min(1,z-1)/(2.1-q[12][2])
   gl.uniform3f(u.camera,q[12][0]*4.08*k,-q[12][1]*3.06*k,z)
   gl.uniform1f(u.depth,depth*(f.profile||1))
   for(const {i,j,start,count} of m.parts){
    const angle=yaw+(i>=6&&i<12?0:twist)+(i===12?(head.values?.[3]||0)*13:0)
    gl.uniform3fv(u.root,q[i]);gl.uniform1f(u.span,dist(q,i,j))
    gl.uniformMatrix3fv(u.basis,false,frame(q,i,j,angle))
    gl.uniform1f(u.skull,i===12?1:0)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start*2)
   }
   return c
  }
 }
 let render
 function draw(g,w,h,f,p,yaw,twist,reach,lift,head,depth){
  if(!f?.model)return false
  try{
   render??=renderer()
   const q=Doll.pose(p,yaw,twist,reach,lift,f.model.lengths)
   const image=render(f,q,yaw,twist,head,depth)
   const bg=g.createRadialGradient(w/2,h*.33,3,w/2,h*.4,h*.75)
   bg.addColorStop(0,'#2c5357');bg.addColorStop(1,'#05101b')
   g.fillStyle=bg;g.fillRect(0,0,w,h)
   g.fillStyle='#061320';g.beginPath();g.ellipse(w*.5,h*.88,w*.26,h*.032,0,0,Math.PI*2);g.fill()
   g.drawImage(image,0,0,w,h)
   return true
  }catch{return false}
 }
 function centers(rest){
  for(const [a,b] of [[0,13],[6,14]])rest[b]=rest[a].map((x,i)=>(x+rest[a+3][i])/2)
  return rest
 }
 function template(w,h){
  const half=[[.39,.34],[.29,.43],[.225,.515],[.44,.55],[.414,.71],[.38,.856]]
  const mirror=pts=>pts.map(([x,y])=>[1-x,y])
  const arms=half.slice(0,3),legs=half.slice(3)
  return centers([...arms,...mirror(arms),...legs,...mirror(legs),[.5,.25]].map(([x,y])=>[x*w,y*h]))
 }
 function reframe(f,x,y,w,h){
  if(!f.anchors)return null
  const a=f.anchors.map((v,i)=>[1,3,5,7,9,13].includes(i)?(v*f.h+f.y-y)/h:
   [0,2,4,6,8,12].includes(i)?(v*f.w+f.x-x)/w:v*f.w/w)
  return [4,5,6,7,8,9].every(i=>a[i]>0&&a[i]<1)?a:null
 }
 function fitImage(f,points){
  const {src}=f,w=src.width,h=src.height,rest=centers(points)
  const model=build(rest,f.mask||null,w,h)
  const [nx,ny]=rest[12],size=dist(rest,12,13)
  const H=Math.min(h,Math.round(size*3.1)),W=Math.min(w,Math.round(H*.75))
  const x=clamp(Math.round(nx-W*.5),0,w-W),y=clamp(Math.round(ny-H*.39),0,h-H)
  const image=document.createElement('canvas');image.width=W;image.height=H
  image.getContext('2d').drawImage(f.skin||src,x,y,W,H,0,0,W,H)
  return {...f,model,manual:true,rest,image,x,y,w:W,h:H,anchors:reframe(f,x,y,W,H)}
 }
 function editor(canvas,f){
  const {width:w,height:h}=f.src
  const p=f.rest?.map(v=>v.slice())||template(w,h)
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')
  function show(){
   g.drawImage(f.src,0,0);g.fillStyle='#06132055';g.fillRect(0,0,w,h)
   g.lineWidth=w*.007;g.strokeStyle='#7affd6'
   for(const chain of [[2,1,0,3,4,5],[8,7,6,9,10,11],[12,13,14]]){
    g.beginPath();chain.forEach((j,k)=>k?g.lineTo(...p[j]):g.moveTo(...p[j]));g.stroke()
   }
   for(let i=0;i<13;i++){
    g.fillStyle=i===12?'#ffd77d':'#83f0cc';g.strokeStyle='#102536'
    g.beginPath();g.arc(...p[i],w*.02,0,Math.PI*2);g.fill();g.stroke()
   }
  }
  show()
  let selected=-1
  const point=e=>{
   const b=canvas.getBoundingClientRect()
   return [clamp((e.clientX-b.left)/b.width,0,1)*w,clamp((e.clientY-b.top)/b.height,0,1)*h]
  }
  canvas.onpointerdown=e=>{
   const [x,y]=point(e)
   let best=w*.095;selected=-1
   for(let j=0;j<13;j++){
    const d=Math.hypot(p[j][0]-x,p[j][1]-y)
    if(d<best){best=d;selected=j}
   }
   if(selected>=0)canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{if(selected>=0){p[selected]=point(e);centers(p);show()}}
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{selected=-1}
  return ()=>fitImage(f,p)
 }
 return {build,rearUV,profileDepth,reframe,frame,draw,vertex,fragment,template,editor,fitImage}
})()
if(typeof module!=='undefined')module.exports=Avatar
