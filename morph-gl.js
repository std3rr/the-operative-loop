const morphVertex=`
attribute vec2 point;
varying vec2 uv;
uniform vec2 fit;
void main(){
 uv=.5+point*vec2(.5,-.5);
 gl_Position=vec4(point*fit,0.,1.);
}`
const morphFragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D first,second,matte,edges;
uniform vec4 eye,drive,light;
uniform vec2 pixel;
uniform float time;
vec2 hair(vec2 p){
 vec2 a=texture2D(matte,p).rg*.32;
 for(int i=1;i<=2;i++){
  vec2 s=float(i)*pixel;
  a+=.085*(texture2D(matte,p+s).rg+texture2D(matte,p-s).rg+
     texture2D(matte,p+vec2(-s.x,s.y)).rg+texture2D(matte,p+vec2(s.x,-s.y)).rg);
 }
 return smoothstep(.08,.92,a);
}
void main(){
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)discard;
 vec3 base=texture2D(first,uv).rgb;
 float mixAB=drive.x;
 vec2 p=(uv-eye.xy)/(eye.z*vec2(1.,eye.w));
 float side=sign(p.x);
 float root=smoothstep(-1.26,.52,p.y);
 float freeEnd=smoothstep(-.4,2.4,p.y);
 float guard=smoothstep(.70,1.04,abs(p.x)+.31*smoothstep(.65,1.7,p.y));
 float cap=1.-smoothstep(-1.34,-.88,p.y);
 float gate=max(guard,cap);
 // A rounded cross section gives locks in front stronger parallax than the back layer.
 float lateral=abs(p.x)-1.21;
 float z=sqrt(max(0.,1.-lateral*lateral*1.35))*(.75+.25*cos(18.*lateral+p.y*2.));
 float swing=sin(time*4.-p.y*2.2+side*.65);
 float wind=drive.y*.23*swing*root+drive.z*.22*freeEnd*sin(time*6.-p.y*2.);
 wind+=.055*light.x*sin(9.*p.y-time*5.)*root;
 float zoom=1.+z*(drive.w*.17*root+mixAB*(1.-mixAB)*.1*freeEnd);
 vec2 q=vec2((p.x-wind*(.45+.55*z))/zoom,p.y-.035*wind*z);
 vec2 st=eye.xy+q*eye.z*vec2(1.,eye.w);
 vec4 f=texture2D(edges,vec2(.5,st.y));
 vec2 widths=(side<0.?f.rb:f.ga)/eye.z;
 float anchor=.83;
 widths=max(widths,vec2(1.02));
 float radius=mix(widths.x,widths.y,mixAB);
 float u=clamp((abs(q.x)-anchor)/(radius-anchor),0.,1.15);
 vec2 dx=clamp(widths-vec2(radius),-.85,.85)*side*u*root*eye.z;
 vec2 a=st+vec2(dx.x,0.),b=st+vec2(dx.y,0.);
 vec2 mask=vec2(hair(a).r,hair(b).g);
 float inside=1.-smoothstep(.0,.017,max(max(-b.x,b.x-1.),max(-b.y,b.y-1.)));
 mask.g*=inside;
 vec3 ca=texture2D(first,a).rgb,cb=texture2D(second,b).rgb;
 float amount=smoothstep(.0,1.,mixAB);
 float blend=mix(amount,smoothstep(.02,.58,amount),mask.g*(1.-mask.r));
 blend=mix(blend,smoothstep(.42,.98,amount),mask.r*(1.-mask.g));
 vec3 rgb=mix(ca,cb,blend*inside);
 float strength=max(mask.r,mask.g);
 float prior=texture2D(matte,uv).r;
 float coverage=max(strength,prior);
 float sheen=pow(max(0.,z),5.);
 rgb*=1.+vec3(.32,.08,-.24)*light.z*strength;
 rgb+=strength*(light.y*.22*sheen+light.w*vec3(.07,.24,.25)*(1.-z));
 gl_FragColor=vec4(mix(base,rgb,coverage*gate),1.);
}`
function makeMorph(gl,shader){
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,morphVertex))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,morphFragment))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const pos=gl.getAttribLocation(program,'point'),buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const loc=k=>gl.getUniformLocation(program,k)
 gl.useProgram(program)
 const textures=['first','second','matte','edges'].map((name,i)=>{
  gl.uniform1i(loc(name),i)
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  return tex
 })
 let previous
 return (w,h,t,m)=>{
  const pair=morphPair
  gl.viewport(0,0,w,h);gl.clearColor(.023,.055,.067,1);gl.clear(gl.COLOR_BUFFER_BIT)
  if(!pair)return
  gl.useProgram(program)
  for(const [i,tex] of textures.entries()){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex)
   if(previous===pair)continue
   if(i<2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i?pair.b:pair.a)
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,i===2?pair.mw:1,pair.mh,0,gl.RGBA,gl.UNSIGNED_BYTE,i===2?pair.mask:pair.field)
  }
  previous=pair;gl.activeTexture(gl.TEXTURE0)
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  const ratio=pair.eye[3]*h/w
  gl.uniform2f(loc('fit'),Math.min(1,ratio),Math.min(1,1/ratio))
  gl.uniform2f(loc('pixel'),1/pair.mw,1/pair.mh)
  gl.uniform4fv(loc('eye'),pair.eye);gl.uniform1f(loc('time'),t)
  gl.uniform4fv(loc('drive'),m.slice(0,4));gl.uniform4fv(loc('light'),m.slice(4))
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
