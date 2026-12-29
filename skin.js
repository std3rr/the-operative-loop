// A regular UV mesh with bone-local skinning in projected camera coordinates.
const skinVertex=`
precision highp float;
attribute vec2 point;
uniform vec2 fit;
uniform float aspect,torso,layer;
uniform vec4 joint[15];
uniform vec2 depth[15];
varying vec2 uv;
varying float shade;
vec2 p=vec2(0.),offset=vec2(0.);
float weight=.001,z=0.;
void bone(int ia,int ib,float radius){
 vec4 a=joint[ia],b=joint[ib];
 vec2 d=b.xy-a.xy,e=b.zw-a.zw;
 float len2=max(.00001,dot(d,d));
 float t=clamp(dot(p-a.xy,d)/len2,0.,1.);
 vec2 r=p-a.xy-t*d;
 float rel=dot(r,r)/(torso*torso);
 float k=1./(.004+rel*rel*150.);
 k*=1.-smoothstep(.0,radius*radius,rel);
 vec2 rot=vec2(dot(d,e),d.x*e.y-d.y*e.x)/sqrt(len2*max(.00001,dot(e,e)));
 vec2 local=mat2(rot.x,rot.y,-rot.y,rot.x)*r;
 vec2 dz=mix(depth[ia],depth[ib],t);
 offset+=(mix(a.zw,b.zw,t)-mix(a.xy,b.xy,t)+local*(1.+.32*(dz.x-dz.y))-r)*k;
 weight+=k;z+=dz.y*k;
}
void main(){
 uv=point;shade=1.;
 vec2 scale=vec2(aspect,1.);
 p=uv*scale;offset=vec2(0.);weight=.001;z=0.;
 if(layer>.5&&layer<1.5){
  bone(0,1,.48);bone(1,2,.61);bone(3,4,.48);bone(4,5,.61);
  bone(6,7,.54);bone(7,8,.68);bone(9,10,.54);bone(10,11,.68);
  bone(12,13,.75);bone(13,14,.86);bone(0,3,.6);bone(6,9,.55);
  bone(0,6,.45);bone(3,9,.45);
  shade=1.+clamp(-offset.y/weight*.45,-.08,.08);
 }
 vec2 xy=(uv+offset/weight/scale-.5)*fit*vec2(2.,-2.);
 gl_Position=vec4(xy,clamp(z/weight,-.9,.9),1.);
}`
const skinFragment=`
precision highp float;
uniform sampler2D photo,matte;
uniform float layer;
varying vec2 uv;
varying float shade;
void main(){
 float a=texture2D(matte,uv).r;
 if(layer>1.5){gl_FragColor=texture2D(photo,uv);return;}
 if(layer>.5){
  if(a<.25)discard;
  gl_FragColor=vec4(texture2D(photo,uv).rgb*shade,smoothstep(.25,.78,a));return;
 }
 vec3 c=texture2D(photo,uv).rgb;
 // Estimate the exposed background from nearby unmasked samples.
 if(a>.16){
  vec3 sum=vec3(0.);float n=0.;
  for(int j=1;j<=10;j++){
   float stepX=float(j)*.023;
   vec2 l=uv-vec2(stepX,0.),r=uv+vec2(stepX,0.);
   float wl=1.-step(.1,texture2D(matte,l).r);
   float wr=1.-step(.1,texture2D(matte,r).r);
   sum+=wl*texture2D(photo,l).rgb+wr*texture2D(photo,r).rgb;n+=wl+wr;
   if(n>=2.)break;
  }
  if(n>0.)c=sum/n;
 }
 gl_FragColor=vec4(c,1.);
}`
function bodyRenderer(gl,shader){
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,skinVertex))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,skinFragment))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const loc=k=>gl.getUniformLocation(program,k)
 const u=['fit','aspect','torso','layer','joint[0]','depth[0]','matte'].map(loc)
 const pos=gl.getAttribLocation(program,'point')
 const vertex=gl.createBuffer(),index=gl.createBuffer(),v=[],indices=[],n=112
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  v.push(x/n,y/n)
  const k=y*(n+1)+x
  if(x<n&&y<n)indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
 }
 indices.push(0,n,n*(n+1),n,(n+1)**2-1,n*(n+1))
 gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 const tex=[gl.createTexture(),gl.createTexture()]
 for(const t of tex){
  gl.bindTexture(gl.TEXTURE_2D,t)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 }
 let previous,previousMask
 return (w,h,m,id)=>{
  const src=filmReady&&observedPose&&poseFrame||mediaSource(),sw=src.videoWidth||src.naturalWidth,sh=src.videoHeight||src.naturalHeight
  gl.viewport(0,0,w,h);gl.clearColor(.023,.055,.067,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  bodyScenes[id]=null
  if(!sw||!sh||src.readyState<2)return
  const demo=!filmReady&&!stillImage&&!trackReady
  const pose=demo?preparedPose.pose:observedPose,mask=demo?preparedPose.mask:personMask
  const aspect=sw/sh,scale=Math.min(w/aspect,h)
  gl.useProgram(program)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[0])
  if(src.videoWidth||previous!==src||filmReady&&previousMask!==personMask){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);previous=src
  }
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[1])
  if(mask!==previousMask||!previousMask){
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,mask?.width||1,mask?.height||1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,mask?.bytes||new Uint8Array(1))
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);previousMask=mask
  }
  gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u[6],1)
  gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  gl.uniform2f(u[0],scale*aspect/w,scale/h);gl.uniform1f(u[1],aspect)
  gl.uniform1f(u[3],pose&&mask?0:2)
  gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,2*(indices.length-6))
  if(pose&&mask){
   const rig=articulate(pose,m,aspect,stomp.map((v,i)=>v&&routes[6+i]!==9))
   bodyScenes[id]=bodyProjection(rig,w,h,aspect)
   const xy=[],depth=[]
   rig.rest.forEach(([x,y,z],i)=>{
    xy.push(x,y,rig.next[i][0],rig.next[i][1]);depth.push(z,rig.next[i][2])
   })
   gl.uniform1f(u[2],Math.max(.04,rig.size));gl.uniform1f(u[3],1)
   gl.uniform4fv(u[4],xy);gl.uniform2fv(u[5],depth)
   gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawElements(gl.TRIANGLES,indices.length-6,gl.UNSIGNED_SHORT,0)
   gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
  }
  gl.disableVertexAttribArray(pos)
 }
}
