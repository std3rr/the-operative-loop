// Fixed-length, hierarchical 3D rig. A 2D pose supplies directions, not depth.
const Doll=(()=>{
 const rad=x=>x*Math.PI/180
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i])
 const mul=(a,k)=>a.map(x=>x*k)
 const unit=a=>mul(a,1/(Math.hypot(...a)||1))
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 function turn([x,y,z],yaw){return [x*Math.cos(yaw)+z*Math.sin(yaw),y,z*Math.cos(yaw)-x*Math.sin(yaw)]}
 function pose(p,angle,twist,reach,lift,fit={}){
  const q=[],yaw=rad(angle),upper=yaw+rad(twist)
  const hip=[(p[14][0]-.375)*.6,p[14][1]-.51,0]
  q[14]=hip
  function bone(i,j,length,z,r){
   const d=sub(p[j],p[i])
   const tilt=Math.asin(Math.max(-.98,Math.min(.98,z)))
   const phi=Math.atan2(d[0],d[1])
   const direction=[Math.sin(phi)*Math.cos(tilt),Math.cos(phi)*Math.cos(tilt),Math.sin(tilt)]
   q[j]=add(q[i],turn(mul(direction,length),r))
  }
  bone(14,13,.245,.09*reach,yaw);bone(13,12,fit.neck??.112,0,upper)
  for(const [a,s] of [[0,-1],[3,1]]){
   q[a]=add(q[13],turn([s*(fit.shoulder??.099),.009,0],upper))
   bone(a,a+1,fit.arm??.148,reach*.67,upper)
   bone(a+1,a+2,fit.forearm??.139,reach*.94,upper)
   const k=a+6
   q[k]=add(hip,turn([s*(fit.hip??.065),0,0],yaw))
   const bend=Math.max(0,Math.min(.95,lift*(s<0?.45:1)+(.89-p[k+2][1])*2.4))
   bone(k,k+1,fit.thigh??.185,bend,yaw)
   bone(k+1,k+2,fit.shin??.186,-bend*.66,yaw)
  }
  return q
 }
 const vertex=`
 attribute vec3 v;
 uniform vec3 center,camera;
 uniform mat3 basis;
 varying vec3 normal;
 varying vec3 point;
 void main(){
  point=center+basis*v;
  normal=normalize(basis*(v/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
  float d=2.1-point.z;
  gl_Position=vec4(vec2(point.x*4.08,-point.y*3.06)*camera.z-camera.xy*d,-point.z,d);
 }`
 const fragment=`
 precision highp float;
 varying vec3 normal;
 varying vec3 point;
 uniform vec3 tint;
 void main(){
  vec3 n=normalize(normal),v=normalize(vec3(0.,0.,2.1)-point);
  vec3 key=normalize(vec3(-.6,-.8,.7));
  float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
  float spec=pow(max(0.,dot(n,normalize(key+v))),32.);
  vec3 c=tint*(.20+.82*max(0.,dot(n,key)))+vec3(.69,.85,.85)*spec*.67;
  c+=rim*mix(vec3(.18,.79,.9),vec3(1.,.51,.19),smoothstep(-.4,.4,n.x))*.72;
  gl_FragColor=vec4(c,1.);
 }`
 function renderer(){
  const c=document.createElement('canvas');c.width=600;c.height=800
  const gl=c.getContext('webgl',{alpha:true,antialias:true})
  const program=Actor.program(gl,vertex,fragment)
  const pos=gl.getAttribLocation(program,'v'),loc=k=>gl.getUniformLocation(program,k)
  const center=loc('center'),basis=loc('basis'),tint=loc('tint')
  const pts=[],idx=[],N=24,M=16
  for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){
   const a=Math.PI*i/M,b=2*Math.PI*j/N,k=i*(N+1)+j
   pts.push(Math.sin(a)*Math.sin(b),Math.cos(a),Math.sin(a)*Math.cos(b))
   if(i<M&&j<N)idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
  const shell=[.96,.50,.23],onyx=[.044,.105,.15],mint=[.22,.95,.8],ice=[.81,.91,.94]
  function solid(at,r,color,up=[0,1,0],yaw=0){
   const y=unit(up),x=unit(cross(y,turn([0,0,1],yaw))),z=cross(x,y)
   gl.uniformMatrix3fv(basis,false,[...mul(x,r[0]),...mul(y,r[1]),...mul(z,r[2])])
   gl.uniform3fv(center,at);gl.uniform3fv(tint,color);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0)
  }
  const camera=loc('camera')
  return (q,yaw,twist,head)=>{
   const zoom=head?.zoom||1,k=zoom*Math.min(1,zoom-1)/(2.1-q[12][2])
   gl.uniform3f(camera,q[12][0]*4.08*k,-q[12][1]*3.06*k,zoom)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   const upper=rad(yaw+twist),base=rad(yaw)
   const beam=(i,j,r,col)=>{const d=sub(q[j],q[i]);solid(mul(add(q[i],q[j]),.5),[r,Math.hypot(...d)*.52,r],col,d)}
   for(const a of [0,3,6,9]){
    const leg=a>=6,r=leg?.036:.026
    beam(a,a+1,r,leg?onyx:shell);beam(a+1,a+2,r*.86,ice)
    for(const i of [a,a+1,a+2])solid(q[i],[r*.89,r*.89,r*.89],i===a+1?mint:onyx)
    if(leg)solid(add(q[a+2],turn([0,.021,.022],base)),[.032,.023,.06],onyx,undefined,base)
   }
   const d=sub(q[13],q[14])
   solid(q[14],[.091,.055,.061],onyx,undefined,base)
   solid(add(q[14],mul(d,.39)),[.070,.092,.057],onyx,d,upper)
   solid(add(q[14],mul(d,.76)),[.111,.108,.073],shell,d,upper)
   solid(add(add(q[14],mul(d,.78)),turn([0,0,.071],upper)),[.019,.019,.008],mint,d,upper)
   beam(13,12,.035,onyx)
   const [,eyes,left,nod,right]=head?.values||[0,0,0,0,0]
   const smile=head?.values?.[7]||0
   const face=upper+.22*nod
   solid(q[12],[.071,.088,.074],ice,undefined,face)
   solid(add(q[12],turn([0,0,.046],face)),[.069,.042,.042],onyx,undefined,face)
   solid(add(q[12],turn([0,.024,.081],face)),[.019+.006*(head?.wide||0),.002+.012*(head?.open||0),.005],mint,undefined,face)
   for(const s of [-1,1]){
    const lid=head?.values?.[s<0?5:6]||0
    if(smile)solid(add(q[12],turn([s*.018,.024-.006*smile,.079],face)),[.009,.002,.004],mint,turn([s*smile*.6,1,0],face),face)
    solid(add(q[12],turn([s*.026,-.023-.009*(s<0?left:right),.081],face)),[.014,.0025,.005],shell,undefined,face)
    solid(add(q[12],turn([s*.026,-.004,.085],face)),[.009+eyes*.004,Math.max(.001,(.013+eyes*.004)*(1-lid)),.005],mint,undefined,face)
    solid(add(q[12],turn([s*.071,0,0],face)),[.014,.042,.042],shell,undefined,face)
   }
   return c
  }
 }
 let render
 function draw(g,w,h,p,angle,twist,reach,lift,head){
  const q=pose(p,angle,twist,reach,lift)
  const bg=g.createRadialGradient(w/2,h*.33,3,w/2,h*.4,h*.75)
  bg.addColorStop(0,'#274753');bg.addColorStop(1,'#040c17')
  g.fillStyle=bg;g.fillRect(0,0,w,h)
  g.fillStyle='#061320';g.beginPath();g.ellipse(w*.5,h*.88,w*.26,h*.032,0,0,Math.PI*2);g.fill()
  try{render??=renderer();g.drawImage(render(q,angle,twist,head),0,0,w,h);return true}
  catch{render=()=>{throw Error('WebGL')};return false}
 }
 function motion(src,move,beat){
  const p=src.map(v=>v.slice()),a=beat*Math.PI,s=Math.sin(a),c=Math.cos(a)
  let yaw=0,twist=0,lift=0,reach=0
  function arm(j,r,t){
   for(const angle of [r,t]){
    const [x,y]=p[j];p[++j]=[x+.15*Math.sin(angle),y+.15*Math.cos(angle)]
   }
  }
  if(move==='wave'){
   arm(3,2.1+.4*c,3+.68*Math.sin(2*a));twist=14*s
  }else if(move==='lock'){
   const k=Math.tanh(7*Math.sin(2*a))
   arm(0,-1.45,-1.6-1.42*k);arm(3,1.45,1.6-1.42*k);twist=22*k
  }else if(move==='stomp'){
   lift=Math.max(0,Math.sin(2*a))**2;p[10][0]+=.09*lift
   p[11][1]-=.17*lift;arm(0,-.5,-1.65-lift)
  }else if(move==='swing'){
   // Keep the trailing elbow outside the rib cage while the leading arm opens.
   for(const [j,side] of [[0,-1],[3,1]]){
    arm(j,side*.77+.5*s,side*1.04+.64*s+.18*c)
   }
   yaw=26*s;twist=18*c
  }else if(move==='box'){
   arm(0,-.32,-2.62);arm(3,1.15-.6*c,1.7+.9*c)
   reach=.55*Math.max(0,s);twist=-37*s
  }else if(move==='turn'){
   yaw=beat*90;arm(0,-1.6+.5*c,-1.5+.6*s);arm(3,1.6-.5*c,1.5-.6*s)
  }
  return {p,yaw,twist,lift,reach}
 }
 return {motion,pose,draw,vertex,fragment}
})()
if(typeof module!=='undefined')module.exports=Doll
