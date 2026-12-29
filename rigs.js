// Motor-driven planar ragdoll. Angles are measured from gravity, in radians.
function jointRig(){
 let last=null,state=[]
 return (t,m)=>{
  const desired=[(m[4]-.36)*.32,(m[5]-.36)*.65,(m[2]-.4)*.85]
  for(let j=0;j<2;j++){
   const k=j?1:-1
   desired.push(k*(.24+2.18*m[j]),k*(.12+1.6*m[j]),k*(.13+.97*m[6+j]),k*(.16+.38*m[6+j]))
  }
  if(last===null||t<last||t-last>.4){
   state=desired.map(x=>[x,0]);last=t
  }
  const elapsed=t-last,n=Math.ceil(elapsed*120),dt=elapsed/n
  for(let step=0;step<n;step++){
   state.forEach((s,i)=>{
    const distal=i>=3&&i%2===0
    const gravity=i>=3?9.81/(i<7?.29:.4):0
    const stiffness=distal?68:i<3?125:198
    const torque=stiffness*(desired[i]-s[0])-gravity*Math.sin(s[0])-(distal?8:16)*s[1]
    s[1]+=dt*(torque+(distal?6*state[i-1][1]:0));s[0]+=dt*s[1]
    const limit=i<3?.69:distal?2.45:2.7
    if(Math.abs(s[0])>limit){s[0]=Math.sign(s[0])*limit;s[1]*=-.18}
   })
  }
  last=t
  const a=state.map(s=>s[0]),point=([x,y],l,r)=>[x+l*Math.sin(r),y+l*Math.cos(r)]
  const hip=[a[0]*.68,.084-.17*m[3]],neck=point(hip,-.36,a[1]),head=point(neck,-.162,a[1]+a[2])
  const limbs=[]
  for(let j=0;j<2;j++){
   const k=j?1:-1,i=3+4*j
   const shoulder=point(neck,k*.145,Math.PI/2+a[1]),elbow=point(shoulder,.232,a[i])
   const socket=point(hip,k*.083,Math.PI/2+a[1]*.3),knee=point(socket,.31,a[i+2])
   limbs.push([shoulder,elbow,point(elbow,.235,a[i+1]),socket,knee,point(knee,.31,a[i+3])])
  }
  return {hip,neck,head,limbs,angle:a[1]+a[2]}
 }
}
function drawDoll(c,w,h,pose,tint,id){
 const {hip,neck,head,limbs,angle}=pose
 const k=Math.min(w,h)*.54
 const accent=id?'#ffb27b':'#6ff6de'
 c.setTransform(1,0,0,1,0,0)
 const bg=c.createRadialGradient(w*.52,h*.39,1,w*.5,h*.45,Math.max(w,h)*.68)
 bg.addColorStop(0,id?'#3d2837':'#163849');bg.addColorStop(1,'#060910')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.setTransform(k,0,0,k,w/2,h/2)
 function line(a,b,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
 }
 function bead([x,y],r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 c.lineCap='round'
 for(let i=-9;i<=9;i++)line([i*.18,.81],[i*.33,1.3],.002,'#a1cce31f')
 line([-4,.81],[4,.81],.002,'#d7f0ff35')
 c.save();c.scale(1,.08);bead([hip[0],10.25],.4,'#0007');c.restore()
 function bone(a,b,r){
  const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1,dx=y*r/l,dy=-x*r/l
  const g=c.createLinearGradient(a[0]-dx,a[1]-dy,a[0]+dx,a[1]+dy)
  g.addColorStop(0,'#506270');g.addColorStop(.24,'#fbfff7');g.addColorStop(.58,'#bfcace');g.addColorStop(1,'#30404c')
  line(a,b,2*r+.012,'#08101b');line(a,b,2*r,g)
 }
 function joint(a,r){bead(a,r,'#0b1421');bead(a,r*.62,accent);bead(a,r*.32,'#162533')}
 for(const [s,e,p,b,l,f] of limbs){
  line([p[0],-3],p,.0025,accent+'65')
  bone(neck,s,.036);bone(s,e,.04);bone(e,p,.031)
  bone(hip,b,.05);bone(b,l,.054);bone(l,f,.042)
  joint(e,.041);joint(s,.047);joint(l,.05);joint(b,.041)
  bead(p,.044,accent);bone(f,[f[0]+(f[0]>hip[0]?1:-1)*.067,f[1]+.015],.031)
 }
 bone(neck,hip,.075);bone(neck,[neck[0]*.5+hip[0]*.5,neck[1]+.13],.103)
 const chest=[neck[0],neck[1]+.071]
 joint(chest,.048);bead(chest,.024,'rgb('+tint.slice(0,3).map(v=>Math.round(v*255)).join(',')+')')
 line([head[0],-3],head,.002,'#ffffff50')
 line(neck,head,.062,'#0a1422')
 c.save();c.translate(...head);c.rotate(-angle)
 bone([0,-.028],[0,.024],.106);line([-.067,.005],[.067,.005],.072,'#0b1421')
 for(const x of [-.04,.04])line([x,-.004],[x,.014],.014,accent)
 c.restore()
}
let irisImage
function faceAsset(){
 if(!irisImage){
  irisImage=new Image()
  irisImage.onload=()=>redraw()
  irisImage.onerror=()=>{document.getElementById('renderer').textContent='Portrait unavailable'}
  irisImage.src='assets/images/iris.webp'
 }
 return irisImage
}
// A relief mesh with sockets, cheeks, chin, nasal bridge and separate facial muscles.
const rigVertex=`
precision highp float;
attribute vec2 coord;
uniform vec2 res;
uniform vec4 face,body;
uniform float actor;
varying vec2 uv;
varying float shade;
float bell(vec2 p,vec2 size){vec2 q=p/size;return exp(-dot(q,q));}
void main(){
 uv=coord;shade=1.;
 vec2 p=coord-.5;
 if(actor>6.5){gl_Position=vec4(2.*p.x,-2.*p.y,0.,1.);return;}
 vec2 q=coord-vec2(.51,.46);
 float side=step(0.,q.x);
 vec2 eye=vec2(abs(q.x)-.117,q.y+.057);
 float mask=1.-smoothstep(.82,1.24,length(q/vec2(.275,.382)));
 float z=.187*sqrt(max(0.,1.-dot(q/vec2(.302,.411),q/vec2(.302,.411))));
 z+=.051*bell(q-vec2(0.,.078),vec2(.038,.046))+.034*bell(q,vec2(.03,.12));
 z-=.026*bell(eye,vec2(.07,.05));
 z+=.023*bell(eye-vec2(.012,.091),vec2(.069,.065));
 z+=.03*bell(q-vec2(0.,.29),vec2(.105,.068));
 float brow=bell(eye+vec2(.008,.065),vec2(.078,.039));
 p.y-=.03*mix(face.x,face.y,side)*brow;
 vec2 lip=vec2(abs(q.x)-.085,q.y-.205);
 float smile=bell(lip,vec2(.054,.045))*body.w;
 p.y-=.021*smile;p.x+=sign(q.x)*.012*smile;
 float cheek=bell(eye-vec2(.022,.111),vec2(.066,.06))*body.z;
 p.y-=.013*cheek;z+=.012*cheek;
 vec2 angle=vec2(.21*body.x,.17*body.y);
 vec3 v=vec3(p.x,p.y,z-.078);
 v.xz=mat2(cos(angle.x),-sin(angle.x),sin(angle.x),cos(angle.x))*v.xz;
 v.yz=mat2(cos(angle.y),-sin(angle.y),sin(angle.y),cos(angle.y))*v.yz;
 float tilt=face.w*.135;
 v.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*v.xy;
 p=mix(p,v.xy*(1.+.21*(v.z-z+.078)),mask);
 shade=1.+mask*(.46*(v.z-z+.078)+.11*cheek-.07*brow*mix(face.x,face.y,side));
 gl_Position=vec4(2.*p*vec2(1.,-1.)*min(res.x,res.y)/res,-v.z,1.);
}`
const rigFragment=`
precision highp float;
uniform sampler2D skin;
uniform vec2 res,filmSize;
uniform float filmTime;
uniform vec4 face,body,light;
uniform float actor,identity;
varying vec2 uv;
varying float shade;
void main(){
 if(actor>7.5){
  vec2 q=uv-.5;
  float aspect=(res.x/res.y)/(filmSize.x/filmSize.y);
  q*=vec2(min(1.,aspect),min(1.,1./aspect));
  float r=length(q);
  float twist=(1.-2.*identity)*face.x*2.7*exp(-r*r*14.);
  q=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*q;
  q/=1.+.62*face.w;
  q.x+=.048*face.y*sin(36.*q.y-filmTime*5.);
  q+=.1*body.xy;
  q.x=mix(q.x,abs(q.x),body.z);
  vec2 pos=1.-abs(mod(q+.5,2.)-1.);
  vec2 split=.037*face.z*normalize(q+vec2(.0001));
  vec3 c=vec3(texture2D(skin,pos+split).r,texture2D(skin,pos).g,texture2D(skin,pos-split).b);
  c+=body.w*(.14+.52*c)*light.rgb;
  gl_FragColor=vec4(c,1.);return;
 }
 if(actor>6.5){gl_FragColor=texture2D(skin,uv);return;}
 vec2 iris=uv.x<.51?vec2(.394,.404):vec2(.625,.403);
 vec2 d=uv-iris;
 float r=length(d);
 float pupil=.007+.008*face.z;
 float src=r<pupil?r*.007/pupil:.007+(r-pupil)*.014/(.021-pupil);
 vec2 tex=r<.021?iris+d*src/max(.00001,r):uv;
 vec3 col=texture2D(skin,tex).rgb*shade;
 col+=light.rgb*.048*smoothstep(.15,.43,abs(uv.x-.5));
 col*=mix(vec3(1.),vec3(.92,.98,1.08),identity);
 float fade=smoothstep(.0,.09,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 gl_FragColor=vec4(mix(vec3(.023,.055,.067),col,fade),1.);
}`
function makeRig(gl,shader){
 const rig=jointRig(),layer=document.createElement('canvas'),c=layer.getContext('2d')
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,rigVertex))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,rigFragment))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const pos=gl.getAttribLocation(program,'coord'),buf=gl.createBuffer(),indices=gl.createBuffer()
 const loc=name=>gl.getUniformLocation(program,name)
 const u=['res','actor','face','body','light','identity'].map(loc)
 const n=144,v=[],idx=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  v.push(i/n,j/n)
  const k=j*(n+1)+i
  if(j<n&&i<n)idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
 }
 idx.push(0,n,n*(n+1),n,(n+1)**2-1,n*(n+1))
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW)
 const textures=[gl.createTexture(),gl.createTexture(),gl.createTexture()]
 const filmSize=loc('filmSize'),filmTime=loc('filmTime')
 for(const tex of textures){
  gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 }
 let loaded=false
 return (w,h,t,style,m,tint,id)=>{
  gl.useProgram(program);gl.viewport(0,0,w,h)
  gl.clearColor(.023,.055,.067,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.bindTexture(gl.TEXTURE_2D,textures[style-6])
  if(style===8){
   const video=$('footage')
   if(video.readyState<2)return
   gl.uniform2f(filmSize,video.videoWidth,video.videoHeight);gl.uniform1f(filmTime,t)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
  }else if(style===7){
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   drawDoll(c,w,h,rig(t,m),tint,id)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer)
  }else if(!loaded){
   const image=faceAsset()
   if(!image.complete||!image.naturalWidth)return
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);loaded=true
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  gl.uniform2f(u[0],w,h);gl.uniform1f(u[1],style)
  gl.uniform4fv(u[2],m.slice(0,4));gl.uniform4fv(u[3],m.slice(4));gl.uniform4fv(u[4],tint);gl.uniform1f(u[5],id)
  gl.enable(gl.DEPTH_TEST)
  gl.drawElements(gl.TRIANGLES,style>=7?6:idx.length-6,gl.UNSIGNED_SHORT,style>=7?2*(idx.length-6):0)
  gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(pos)
 }
}
if(typeof module!=='undefined')module.exports={jointRig,drawDoll}
