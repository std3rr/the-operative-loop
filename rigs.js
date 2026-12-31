// Motor-driven planar ragdoll. Angles are measured from gravity, in radians.
function jointRig(){
 let last=null,state=[]
 return (t,m,opts={})=>{
  const flags=opts.stamp??(typeof stomp==='undefined'?[false,false]:stomp)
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
    const gravity=i>=3?(opts.gravity??1)*9.81/((i-3)%4<2?.29:.4):0
    const stiffness=distal?68:i<3?125:198
    const torque=stiffness*(desired[i]-s[0])-gravity*Math.sin(s[0])-(distal?8:16)*s[1]
    s[1]+=dt*(torque+(distal?6*state[i-1][1]:0));s[0]+=dt*s[1]
    const limit=i<3?.69:distal?2.45:2.7
    if(Math.abs(s[0])>limit){s[0]=Math.sign(s[0])*limit;s[1]*=-.18}
   })
  }
  last=t
  const a=state.map(s=>s[0]),point=([x,y],l,r)=>[x+l*Math.sin(r),y+l*Math.cos(r)]
  const hip=[a[0]*.68,flags.some(Boolean) ? .149+.006*m[3]:.084-.17*m[3]],neck=point(hip,-.36,a[1]),head=point(neck,-.162,a[1]+a[2])
  const limbs=[]
  for(let j=0;j<2;j++){
   const k=j?1:-1,i=3+4*j
   const shoulder=point(neck,k*.145,Math.PI/2+a[1]),elbow=point(shoulder,.232,a[i])
   const socket=point(hip,k*.083,Math.PI/2+a[1]*.3),knee=point(socket,.31,a[i+2])
   const leg=flags[j]?stampLeg(socket,k,m[6+j]):[knee,point(knee,.31,a[i+3])]
   limbs.push([shoulder,elbow,point(elbow,.235,a[i+1]),socket,...leg])
  }
  return {hip,neck,head,limbs,angle:a[1]+a[2]}
 }
}
function drawDoll(c,w,h,pose,tint,id){
 const {hip,neck,head,limbs,angle}=pose
 const scene=dollScenes[id]=projectDoll(pose,w,h,dollZoom,dollRotation,dollFocus)
 const accent=id?'#ffb27b':'#6ff6de'
 c.setTransform(1,0,0,1,0,0)
 const bg=c.createRadialGradient(w*.52,h*.39,1,w*.5,h*.45,Math.max(w,h)*.68)
 bg.addColorStop(0,id?'#3d2837':'#163849');bg.addColorStop(1,'#060910')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.setTransform(...scene.transform)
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
 for(const [side,[s,e,p,b,l,f]] of limbs.entries()){
  if(stomp[side]&&f[1]>.71){
   c.save();c.globalAlpha=Math.min(1,(f[1]-.71)*20)
   line([f[0]-.135,.81],[f[0]+.135,.81],.014,accent);c.restore()
  }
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
uniform sampler2D skin,hairTex;
uniform vec4 brows,eyes,lips,oval,irisInfo;
uniform vec3 expressionScore,voiceShape;
uniform vec2 eyeScore;
uniform float sneer;
uniform vec2 res,filmSize;
uniform float filmTime;
uniform vec4 face,body,light;
uniform float actor,identity;
varying vec2 uv;
varying float shade;
float spot(vec2 d,vec2 size){
 vec2 p=d/max(size,vec2(.0002));
 return exp(-dot(p,p));
}
vec2 dilate(vec2 p,vec2 center,float rad,float energy){
 vec2 d=p-center;
 float r=length(d)/max(rad,.0001);
 return p-d*energy*.68*(1.-smoothstep(.19,1.,r));
}
vec3 perform(vec2 st){
 vec2 scale=vec2(1.,filmSize.y/filmSize.x);
 vec2 p=st*scale;
 vec2 center=oval.xy*scale;
 vec2 axis=normalize((eyes.zw-eyes.xy)*scale+vec2(.00001,0.));
 vec2 down=vec2(-axis.y,axis.x);
 mat2 toLocal=mat2(axis.x,down.x,axis.y,down.y);
 float w=oval.z,h=oval.w;
 vec2 loc=toLocal*(p-center);
 // Additional Canvas controls default to zero in the original Possession renderer.
 float nod=voiceShape.z*spot(loc,oval.zw)*.09;
 p+=w*down*nod;
 vec2 b1=toLocal*(p-brows.xy*scale);
 vec2 b2=toLocal*(p-brows.zw*scale);
 float left=spot(b1-vec2(0.,-.061*w*face.x),w*vec2(.33,.155));
 float right=spot(b2-vec2(0.,-.061*w*face.y),w*vec2(.33,.155));
 vec2 q=p+down*w*.119*(left*face.x+right*face.y);
 q=dilate(q,eyes.xy*scale,irisInfo.x,face.z);
 q=dilate(q,eyes.zw*scale,irisInfo.y,face.w);
 vec2 mouth=toLocal*(p-lips.xy*scale);
 float lip=spot(mouth,vec2(lips.z*.67,max(lips.w,.16*w)));
 q-=body.x*lip*(mouth.y*down*.58+mouth.x*axis*.32);
 float aperture=voiceShape.x;
 float spread=voiceShape.y;
 q-=lip*(mouth.y*down*.58*aperture+mouth.x*axis*.37*spread);
 vec2 eyeL=toLocal*(p-eyes.xy*scale),eyeR=toLocal*(p-eyes.zw*scale);
 vec2 eyeSize=w*vec2(.32,.23);
 q-=.48*(eyeScore.x*(p-eyes.xy*scale)*spot(eyeL,eyeSize)+eyeScore.y*(p-eyes.zw*scale)*spot(eyeR,eyeSize));
 vec2 lidSize=w*vec2(.24,.115);
 q+=down*2.6*(expressionScore.x*eyeL.y*spot(eyeL,lidSize)+expressionScore.y*eyeR.y*spot(eyeR,lidSize));
 float corner=spot(vec2(abs(mouth.x)-.48*lips.z,mouth.y+.055*w),w*vec2(.245,.235));
 q+=expressionScore.z*corner*w*(.113*down-.046*sign(mouth.x)*axis);
 float wrinkle=spot(mouth-vec2(-.085*w,-.24*w),w*vec2(.34,.24));
 q+=down*.092*w*sneer*wrinkle;
 vec3 c=texture2D(skin,q/scale).rgb;
 if(aperture>.001){
  float rx=lips.z*(.33+.10*spread);
  float ry=lips.z*.16*aperture;
  vec2 opening=(mouth-vec2(0.,ry*.28))/max(vec2(rx,ry),vec2(.0001));
  float cavity=1.-smoothstep(.76,1.12,length(opening));
  vec3 inside=mix(vec3(.085,.028,.027),vec3(.29,.094,.084),smoothstep(.26,.9,opening.y));
  c=mix(c,inside,cavity*smoothstep(.03,.24,aperture)*.88);
 }
 float zone=1.-smoothstep(.72,1.,length(loc/oval.zw));
 float sockets=spot(toLocal*(p-eyes.xy*scale),w*vec2(.33,.16))+spot(toLocal*(p-eyes.zw*scale),w*vec2(.33,.16));
 float luma=dot(c,vec3(.3,.59,.11));
 float relief=dot(loc/oval.zw,loc/oval.zw);
 vec3 shine=.66+.32*cos(3.2*luma+filmTime*1.25+relief*5.+loc.y/h*3.+vec3(.1,2.1,3.8));
 shine+=.27*pow(luma,3.);
 c=mix(c,shine*(.15+1.12*luma),body.y*zone*clamp(1.-sockets-lip-left-right,0.,1.));
 if(irisInfo.z>.5){
  vec2 root=center+down*h*.08;
  vec2 delta=toLocal*(p-root);
  float sway=body.w*w*.24*sin(delta.y/h*7.+filmTime*4.)*smoothstep(.36,1.3,length(delta/oval.zw));
  float locks=smoothstep(.43,1.,abs(delta.x)/w)*smoothstep(-.36,.74,delta.y/h);
  vec2 hp=root+axis*(delta.x-sway)/(1.+(.53-.36*locks)*body.z)+down*(delta.y-h*.53*locks*body.z)/(1.+body.z*.72);
  vec2 huv=hp/scale;
  vec2 edgeStep=vec2(.004,.003);
  float mask=.4*texture2D(hairTex,huv).r+.15*(texture2D(hairTex,huv+edgeStep).r+texture2D(hairTex,huv-edgeStep).r+texture2D(hairTex,huv+vec2(-edgeStep.x,edgeStep.y)).r+texture2D(hairTex,huv+vec2(edgeStep.x,-edgeStep.y)).r);
  float localMask=texture2D(hairTex,st).r;
  float guard=1.-smoothstep(1.4,2.4,length(loc/oval.zw));
  float opacity=mask*guard*smoothstep(0.,.12,body.z+body.w);
  c=mix(c,texture2D(skin,huv).rgb,opacity*(1.-zone*(1.-localMask)));
 }
 return c;
}
void main(){
 if(actor>8.5){
  vec2 q=uv-.5;
  float ratio=(res.x/res.y)/(filmSize.x/filmSize.y);
  q*=vec2(max(1.,ratio),max(1.,1./ratio));
  if(max(abs(q.x),abs(q.y))>.5){gl_FragColor=vec4(.023,.055,.067,1.);return;}
  gl_FragColor=vec4(irisInfo.w>.5?perform(q+.5):texture2D(skin,q+.5).rgb,1.);return;
 }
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
 const textures=Array.from({length:5},()=>gl.createTexture())
 const anchors=['brows','eyes','lips','oval','irisInfo'].map(loc)
 const maskTexture=textures[4]
 let previousMask
 const filmSize=loc('filmSize'),filmTime=loc('filmTime'),expressionScore=loc('expressionScore'),eyeScore=loc('eyeScore')
 for(const tex of textures){
  gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 }
 gl.useProgram(program)
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maskTexture)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([0]))
 gl.uniform1i(loc('hairTex'),1)
 gl.activeTexture(gl.TEXTURE0)
 let loaded=false
 return (w,h,t,style,m,tint,id)=>{
  gl.useProgram(program);gl.viewport(0,0,w,h)
  gl.clearColor(.023,.055,.067,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.bindTexture(gl.TEXTURE_2D,textures[style-6])
  if(style===9){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maskTexture);gl.activeTexture(gl.TEXTURE0)
   const src=mediaSource()
   if(filmReady?src.readyState<2:!src.naturalWidth)return
   gl.uniform2f(filmSize,filmReady?src.videoWidth:src.naturalWidth,filmReady?src.videoHeight:src.naturalHeight)
   gl.uniform1f(filmTime,t)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
   gl.uniform2fv(eyeScore,m.eyes||[0,0])
   gl.uniform3fv(expressionScore,m.extra||[0,0,0])
   const f=faceCoords||(!filmReady&&!stillImage?portraitPoints:null)
   if(f)for(let j=0;j<4;j++)gl.uniform4fv(anchors[j],f.slice(4*j,4*j+4))
   gl.uniform4f(anchors[4],f?.[16]||0,f?.[17]||0,hairMask?1:0,f?1:0)
   if(hairMask&&hairMask!==previousMask){
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maskTexture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,hairMask.width,hairMask.height,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,hairMask.bytes)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0)
    previousMask=hairMask
   }
  }else if(style===8){
   const video=mediaSource()
   if(video.readyState<2)return
   gl.uniform2f(filmSize,(video.videoWidth||video.naturalWidth),(video.videoHeight||video.naturalHeight));gl.uniform1f(filmTime,t)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
  }else if(style===7){
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   if(m.dancer)drawScoreDancer(c,w,h,m.skeleton,id)
   else drawDoll(c,w,h,m.skeleton||rig(t,m),tint,id)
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
