function makeRenderer(canvas,flat=false){
 const gl=!flat&&canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true})
 let shaderProgram
 if(gl){
  function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   return s
  }
  try{
   shaderProgram=gl.createProgram()
   gl.attachShader(shaderProgram,shader(gl.VERTEX_SHADER,'attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}'))
   gl.attachShader(shaderProgram,shader(gl.FRAGMENT_SHADER,`
precision highp float;
uniform vec2 res;
uniform float time,style;
uniform vec4 face,body,attentionLight;
uniform float identity;
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(41.3,289.1)))*15731.74);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float disk(float d,float r){return 1.-smoothstep(r-.004,r+.004,d);}
float edge(float d,float w){return exp(-abs(d)*w);}
vec3 eye(vec3 col,vec2 p,float side,float brow){
 vec2 q=p-vec2(.222*side,.044);
 float r=length(q);
 float angle=atan(q.y,q.x+.00001);
 float irisDist=length(q-vec2(.031*attentionLight.w,0.));
 float ir=.105, pup=.047+.043*face.z;
 vec3 lens=mix(vec3(.18,.39,.39),vec3(.94,1.,.88),clamp(1.-r*4.+q.y*2.,0.,1.));
 float grain=noise(vec2(38.*angle,45.*r));
 vec3 amber=mix(vec3(.25,.095,.025),vec3(1.,.73,.27),grain*.74+.28);
 amber*=.67+edge(irisDist-pup,55.)*.75+sin(95.*angle)*.105;
 lens=mix(lens,amber,disk(irisDist,ir));
 lens=mix(lens,vec3(.015,.028,.052),disk(irisDist,pup));
 lens+=vec3(.15,.32,.44)*edge(r-.127,110.);
 lens+=vec3(.95,1.,1.)*disk(length(q-vec2(-.036,.05)),.023);
 lens+=.7*disk(length(q-vec2(-.003,.068)),.009);
 lens+=.24*edge(length(q-vec2(.01,.012))-.102,190.)*smoothstep(.0,.08,-q.y);
 col*=1.-.7*disk(length(q+vec2(0.,.012)),.152);
 col=mix(col,lens,disk(r,.14));
 vec2 b=q-vec2(0.,.217+.113*brow);
 b.y+=2.2*b.x*b.x+side*b.x*(.12-.45*brow);
 float line=length(vec2(max(0.,abs(b.x)-.101),b.y));
 col=mix(col,vec3(.025,.073,.093),disk(line,.031));
 col+=vec3(.33,.9,.73)*disk(length(vec2(max(0.,abs(b.x)-.10),b.y-.012)),.009);
 return col;
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/min(res.x,res.y)*2.;
 float t=time;
 vec3 col=vec3(.014,.039,.065)+vec3(.01,.096,.106)*exp(-dot(uv,uv)*.8);
 col+=vec3(.012,.065,.09)*noise(uv*2.+t*.08);
 for(int j=0;j<3;j++){
  float i=float(j);
  vec2 grid=uv*(3.+i*3.)+vec2(sin(t*.2+i)*.3,-t*(.09+i*.07));
  vec2 id=floor(grid);
  float seed=hash(id+i), dist=length(fract(grid)-.15-.7*vec2(seed,hash(id+8.)));
  col+=mix(vec3(.22,.85,.82),vec3(1.,.64,.25),step(.8,seed))*step(.59,seed)*(.45*edge(dist,32.)+.29*disk(dist,.022+.012*i));
 }
 vec2 p=uv-vec2(.11*body.x*sin(4.*t),-.045-.115*body.y+.035*sin(2.2*t));
 float rot=.08*sin(t*1.5)+body.x*.18;
 p=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;
 p*=vec2(1.-.104*face.w,1.+.145*face.w);
 float a=atan(p.y,p.x+.00001),r=length(p);
 float radius=.686+.063*sin(a*5.+t*1.7)+.032*sin(3.*a-2.*t)+(.026+body.z*.068)*cos(a*8.+t*2.7)+.022*sin(2.*a+t);
 float d=r-radius;
 float z=sqrt(max(0.,1.-pow(min(1.,r/radius),2.)));
 vec2 st=p*(3.6+1.6*z)+vec2(.34*t,-.19*t);
 float n=noise(st)+.49*noise(st*2.4-t*.15)+.25*noise(st*5.7);
 float folds=pow(max(0.,1.-abs(n-.83)),9.);
 vec3 normal=normalize(vec3(p+.035*vec2(sin(n*15.),cos(12.*n)),.64*z+.001));
 vec3 light=normalize(vec3(-.65,.85,.5));
 float spec=pow(max(0.,dot(normal,normalize(light+vec3(0,0,.7)))),22.);
 float diff=max(0.,dot(normal,light));
 vec3 mint=vec3(.21,.98,.79),blue=vec3(.07,.38,.55);
 vec3 gel=mix(blue,mint,.28+.36*diff+.12*sin(5.*n));
 gel*=.43+.4*z+.25*diff;
 gel+=vec3(.1,.26,.22)*folds+mint*edge(d+.045,47.)*.39;
 gel+=spec*vec3(.65,.94,1.)*(.54+.52*folds);
 gel+=vec3(.43,.64,.98)*edge(d+.10,85.)*max(0.,-normal.y);
 vec2 bubble=st*3.;
 float rad=length(fract(bubble)-.5);
 float h=hash(floor(bubble));
 gel+=step(.71,h)*edge(rad-.14*h,52.)*vec3(.39,.68,.53);
 if(style>4.5){
   // Two independently excited half-rings around a pulsating aperture.
   float side=smoothstep(-.14,.14,p.x);
   float lift=mix(face.x,face.y,side);
   float rr=.51+.145*lift+.052*body.z*sin(9.*a-3.*t);
   vec3 ice=mix(vec3(.21,.89,1.),vec3(1.,.44,.19),side);
   ice=mix(ice,attentionLight.rgb,.26);
   if(identity>.5)ice=ice.brg;
   col*=.36;
   for(int j=0;j<9;j++){
    float u=float(j)/8.;
    float wave=.085*sin(3.*a+t*1.3+u*3.1)+.038*sin(6.*a-t+u*4.);
    float ring=r-rr-wave-.16*(u-.5);
    float strand=.32+.68*pow(.5+.5*cos(2.*a-u*4.+t),2.);
    col+=mix(ice,vec3(.85,.65,1.),u*.53)*strand*(.52*edge(ring,260.)+.053*edge(ring,31.))*(.8+body.w);
   }
   float core=r-.115-.165*face.z;
   col+=ice*(.82*edge(core,180.)+.2*edge(core,19.));
   col+=vec3(.8,.92,1.)*edge(core+.023,260.);
   col+=ice*.3*edge(r-.82,280.)*step(.22,cos(90.*a));
   gl_FragColor=vec4(col,1.);return;
 }else if(style>3.5){
   // Iridescence follows the local surface normal and thickness.
   float phase=13.*normal.z+3.4*n+2.*body.w;
   vec3 pearl=.54+.36*cos(phase+vec3(.0,2.1,4.2));
   mint=vec3(.95,.83,.68);
   gel=mix(pearl,vec3(.94,.83,.77),.48)*(.34+.68*diff+.27*z);
   gel+=.48*pow(1.-normal.z,3.)*pearl+vec3(1.,.92,.8)*spec;
   gel+=.27*vec3(.62,.85,1.)*edge(normal.y+.48,18.);
 }else if(style>2.5){
   // Transmitted light, a double membrane, granules and a drifting nucleus.
   vec2 local=p+normal.xy*.05*z;
   vec2 nucleus=local-vec2(.068*sin(.85*t),-.065+.045*cos(t));
   float cell=length(nucleus*vec2(1.,1.16))-.215-.085*face.z+.04*(n-.8);
   float micro=noise(local*92.+n*1.3);
   vec3 tissue=mix(vec3(.08,.16,.13),vec3(.68,.75,.49),clamp(.19+.22*n+.32*diff+.16*micro,0.,1.));
   gel=mix(col,tissue,.43+.45*z);
   gel*=1.-.45*disk(cell,0.);
   gel+=vec3(.94,.71,.36)*(.52*edge(cell,110.)+.23*edge(cell+.035,80.));
   gel+=vec3(.48,.66,.48)*(.55*edge(d+.056,98.)+.21*folds);
   for(int j=0;j<2;j++){
    float index=float(j),stim=j==0?face.x:face.y;
    vec2 vac=local-vec2((index-.5)*.71,.12+.17*stim);
    float vd=length(vac)-.09-.02*sin(t+index*3.);
    gel*=1.-.27*disk(vd,0.);
    gel+=vec3(.88,.97,.69)*edge(vd,122.)*(.44+vac.y*3.);
   }
   gel+=step(.43,h)*edge(rad-.22*h,32.)*vec3(.4,.35,.18);
   gel+=spec*.55+body.w*.15*vec3(1.,.59,.18);
   mint=vec3(.68,.79,.48);
 }else if(style>1.5){
   gel=mix(vec3(.40,.16,.76),vec3(.97,.43,.77),z*.7+diff*.3);
   gel+=.24*step(.6,diff)+.4*step(.81,spec);
   mint=vec3(1.,.68,.96);
 }else if(style>.5){
   mint=vec3(.29,.83,1.);
   gel=col+mint*(.08+.36*folds+.13*edge(sin(d*67.),6.)+.4*edge(d+.075,80.));
   gel+=vec3(.6,.21,.6)*edge(sin(a*17.+r*8.+time),14.)*r;
 }
 col+=mint*.23*edge(d,9.);
 col=mix(col,gel,disk(d,0.));
 col+=mint*(.72*edge(d,125.)+.38*edge(d+.02,190.));
 col+=vec3(.49,.24,.055)*body.w*edge(d,14.);
 col+=attentionLight.rgb*(.33*edge(d,5.)+.28*edge(d+.082,34.));
 col=mix(col,col.brg,identity*.67*disk(d,.018));
 if(style<2.5||style>3.5){
 col=eye(col,p,-1.,face.x);
 col=eye(col,p,1.,face.y);
 float smile=length(vec2(max(abs(p.x)-.076,0.),p.y+.174-2.8*p.x*p.x));
 col=mix(col,vec3(.018,.083,.101),disk(smile,.014+.021*body.w));
 }
 col+=.026*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
}`))
   gl.linkProgram(shaderProgram)
   if(!gl.getProgramParameter(shaderProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shaderProgram))
   gl.useProgram(shaderProgram)
   const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf)
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
   const pos=gl.getAttribLocation(shaderProgram,'point')
   gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
   const loc=name=>gl.getUniformLocation(shaderProgram,name)
   const u=['res','time','style','face','body','attentionLight','identity'].map(loc)
   let fallback,rigRenderer,skinRenderer,morphRenderer,viRenderer
   function recover(){
    if(fallback)return
    const replacement=canvas.cloneNode()
    canvas.replaceWith(replacement)
    fallback=makeRenderer(replacement,true)
    redraw()
   }
   canvas.addEventListener('webglcontextlost',recover,{once:true})
   return (w,h,t,style,m,tint,identity)=>{
    if(!fallback&&gl.isContextLost())recover()
    if(fallback)return fallback(w,h,t,style,m,tint,identity)
    if(style>=6){
     try{
      if(style===12){viRenderer??=makeVisual(gl,shader);return viRenderer(w,h,m)}
      if(style===11){morphRenderer??=makeMorph(gl,shader);return morphRenderer(w,h,t,m)}
      if(style===10&&m.skeleton&&!filmReady&&!stillImage){
       rigRenderer??=makeRig(gl,shader);m.dancer=true
       return rigRenderer(w,h,t,7,m,tint,identity)
      }
      if(style===10){skinRenderer??=bodyRenderer(gl,shader);return skinRenderer(w,h,m,identity)}
      rigRenderer??=makeRig(gl,shader)
      return rigRenderer(w,h,t,style,m,tint,identity)
     }catch(e){console.error(e);recover();return fallback(w,h,t,style,m,tint,identity)}
    }
    gl.useProgram(shaderProgram);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
    gl.viewport(0,0,w,h);gl.uniform2f(u[0],w,h);gl.uniform1f(u[1],t);gl.uniform1f(u[2],style)
    gl.uniform4fv(u[3],m.slice(0,4));gl.uniform4fv(u[4],m.slice(4));gl.uniform4fv(u[5],tint);gl.uniform1f(u[6],identity);gl.drawArrays(gl.TRIANGLES,0,3)
   }
  }catch(e){console.error(e);let alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt}
 }
 document.getElementById('renderer').textContent='2D'
 const c=canvas.getContext('2d')
 let puppet
 return (w,h,t,s,m,tint,identity)=>{
  if(s===10&&m.skeleton&&!filmReady&&!stillImage)return drawScoreDancer(c,w,h,m.skeleton,identity)
  if(s===12){
   $('renderer').textContent=tr('2D · WebGL krävs för lokala rörelser|2D · WebGL required for local motion')
   if(!visualBase)return
   const k=Math.min(w/visualBase.width,h/visualBase.height)
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#061116';c.fillRect(0,0,w,h)
   c.setTransform(k,0,0,k,(w-k*visualBase.width)/2,(h-k*visualBase.height)/2)
   c.drawImage(visualBase,0,0)
   visuals.forEach((f,j)=>{
    if(f.disabled||f.kind<8)return
    const W=visualBase.width,H=visualBase.height
    c.save();c.beginPath();c.ellipse(f.x*W,f.y*H,f.rx*W,f.ry*H,0,0,Math.PI*2);c.clip()
    if(f.kind===8){
     if(f.ends[0])c.drawImage(f.ends[0],0,0,W,H)
     c.globalAlpha=m[j];c.drawImage(bImage(f)||visualBase,0,0,W,H)
    }else if(f.clip){
     const n=Math.round(15*m[j]),u=f.clip.width/4,v=f.clip.height/4
     c.drawImage(f.clip,n%4*u,Math.floor(n/4)*v,u,v,0,0,W,H)
    }
    c.restore()
   })
   c.setTransform(1,0,0,1,0,0);return
  }
  if(s===11){
   $('renderer').textContent=tr('2D · övertoning, WebGL krävs för hår|2D · dissolve, WebGL required for hair')
   if(!morphPair)return
   const {a,b}=morphPair,k=Math.min(w/a.width,h/a.height)
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#061116';c.fillRect(0,0,w,h)
   for(const img of [a,b]){
    c.globalAlpha=img===a?1:m[0];c.drawImage(img,(w-k*a.width)/2,(h-k*a.height)/2,k*a.width,k*a.height)
   }
   c.globalAlpha=1;return
  }
  if(s===9||s===10){
   const image=mediaSource(),iw=filmReady?image.videoWidth:image.naturalWidth,ih=filmReady?image.videoHeight:image.naturalHeight
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#061116';c.fillRect(0,0,w,h)
   const scale=Math.min(w/iw,h/ih)
   if(iw&&ih)c.drawImage(image,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale)
   $('renderer').textContent='2D · WebGL required for tracking effects'
   return
  }
  if(s===8){
   const video=mediaSource()
   if(video.readyState<2)return
   const scale=Math.max(w/(video.videoWidth||video.naturalWidth),h/(video.videoHeight||video.naturalHeight))*(1+.5*m[3])
   c.setTransform(1,0,0,1,0,0);c.save();c.translate(w/2,h/2);c.rotate(.22*m[0])
   c.scale(scale,scale);c.drawImage(video,-(video.videoWidth||video.naturalWidth)/2,-(video.videoHeight||video.naturalHeight)/2);c.restore()
   $('renderer').textContent='2D · Zoom + rotation'
   return
  }
  if(s===7){
   puppet??=jointRig()
   return drawDoll(c,w,h,m.skeleton||puppet(t,m),tint,identity)
  }
  if(s===6){
   const image=faceAsset(),size=Math.min(w,h)
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#061116';c.fillRect(0,0,w,h)
   if(image.complete&&image.naturalWidth)c.drawImage(image,(w-size)/2,(h-size)/2,size,size)
   document.getElementById('renderer').textContent='2D · WebGL required for facial motion'
   return
  }
  const k=Math.min(w,h)/2,color=(identity?['#d8a1ff','#efa7c9','#84dffa','#d5aa80','#a7cafb','#f2a4ff']:['#73f8cc','#70d7ff','#ef93ff','#afc78d','#ffe4db','#85e3ff'])[s]
  c.setTransform(k,0,0,k,w/2,h/2);c.clearRect(-10,-10,20,20)
  c.save();c.translate(.11*m[4]*Math.sin(t*4),.045+.115*m[5]);c.rotate(.17*m[4]+.08*Math.sin(t*1.5));c.scale(1+.1*m[3],1-.11*m[3])
  if(s===5){
   for(let j=0;j<9;j++){
    c.strokeStyle=j%2?color:'#ffbd8b';c.lineWidth=.003+.003*m[7];c.beginPath()
    for(let i=0;i<=240;i++){
     const a=i*Math.PI/120,lift=(1+Math.tanh(Math.cos(a)*7))/2
     const r=.51+.145*(m[1]*lift+m[0]*(1-lift))+.052*m[6]*Math.sin(9*a+t*3)+.085*Math.sin(3*a-t*1.3+j*.39)+.02*(j-4)
     c.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    c.stroke()
   }
   c.beginPath();c.arc(0,0,.115+.165*m[2],0,7);c.stroke();c.restore();return
  }
  c.beginPath()
  for(let i=0;i<241;i++){let a=i*Math.PI/120,r=.69+.066*Math.sin(a*5+t*1.7)+(.03+.07*m[6])*Math.cos(8*a+t);c.lineTo(r*Math.cos(a),r*Math.sin(a))}
  let g=c.createRadialGradient(-.2,-.37,.02,0,0,.8);g.addColorStop(0,'white');g.addColorStop(.29,color);g.addColorStop(.87,s===1?'#102342':'#135665');g.addColorStop(1,color)
  c.fillStyle=g;c.shadowColor=identity?"#e1a3ff":color;c.shadowBlur=27;c.fill();c.strokeStyle="rgb("+tint.slice(0,3).map(v=>Math.round(255*v)).join(",")+")";c.lineWidth=.018;c.stroke();c.shadowBlur=0
  function dot(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  if(s===3){
   dot(.05*Math.sin(t),.06,.21+.085*m[2],'#443728aa')
   for(let i=0;i<2;i++)dot(i?.33:-.33,-.12-.17*m[i],.09,'#f8ffdaa0')
   for(let j=0;j<65;j++)dot(.55*Math.cos(j+t*.05)*Math.sin(j*17),.54*Math.sin(j+t*.05)*Math.sin(j*17),.012,'#f8ffd866')
   c.restore();return
  }
  for(let i=0;i<2;i++){let x=i?.22:-.22,y=-.27-.115*m[i];dot(x,-.04,.14,'#dcfff7');dot(x+.031*tint[3],-.04,.106,'#ffb34e');dot(x+.031*tint[3],-.04,.046+.044*m[2],'#081a21');dot(x-.04,-.09,.025,'white');c.strokeStyle='#072831';c.lineWidth=.044;c.lineCap='round';c.beginPath();c.moveTo(x-.108,y);c.quadraticCurveTo(x,y-.07,x+.108,y);c.stroke()}
  c.lineWidth=.024+.046*m[7];c.beginPath();c.arc(0,.08,.105,.76,2.38);c.stroke();c.restore()
 }
}
