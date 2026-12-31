// Fixed-time speech colour features. The window depends on song time, never FPS.
const Actor=(()=>{
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
 function mouth(data,rate,t,level){
  if(!data)return {open:level,wide:0}
  const i=Math.round(rate*t),a=Math.max(0,i-Math.round(.043*rate)),b=Math.min(data.length,i+Math.round(.032*rate))
  if(a>=b)return {open:0,wide:0}
  const energy=[0,0,0,0]
  // Four octave-spaced resonators measure spectral balance, including fricatives.
  for(const [j,hz] of [300,850,2400,5000].entries()){
   const angle=2*Math.PI*hz/rate,alpha=Math.sin(angle)/2.3
   const c=alpha/(1+alpha),f=2*Math.cos(angle)/(1+alpha),q=(1-alpha)/(1+alpha)
   let one=0,two=0
   for(let k=a;k<b;k++){
    const y=c*(data[k]-(k>a+1?data[k-2]:0))+f*one-q*two
    two=one;one=y;energy[j]+=y*y
   }
  }
  const [low,mid,high,air]=energy,sum=low+mid+high+air
  if(sum<1e-8)return {open:0,wide:0}
  const power=Math.min(1,Math.sqrt(sum/(b-a))*10)
  const open=power*(.53*low+mid+.42*high+.12*air)/sum
  return {open,wide:power*clamp((high+air*.45-low)/sum,-1,1)}
 }
 // Anchors on the existing dancer texture in a 234 x 312 portrait crop.
 const portrait=[103,76,144,74,104,91,148,89,127,132,42,13,125,103,50,67,5,5].map((x,i)=>x/([1,3,5,7,9,13].includes(i)?312:234))
 const vertex='attribute vec2 point;varying vec2 uv;varying float shade;void main(){uv=vec2(point.x,1.-point.y);shade=1.;gl_Position=vec4(point*2.-1.,0.,1.);}'
 function program(gl,vs,fs){
  const prog=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog);return prog
 }
 function renderer(){
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:false,antialias:false})
  if(!gl)throw Error('WebGL')
  const prog=program(gl,vertex,rigFragment),loc=id=>gl.getUniformLocation(prog,id)
  const u=Object.fromEntries(['actor','skin','hairTex','res','filmSize','brows','eyes','lips','oval','irisInfo','face','body','voiceShape','eyeScore','expressionScore','sneer'].map(k=>[k,loc(k)]))
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,2,0,0,2]),gl.STATIC_DRAW)
  const attr=gl.getAttribLocation(prog,'point')
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.uniform1f(u.actor,9)
  let previous
  return (src,w,h,anchors,values,shape,amount)=>{
   if(gl.isContextLost())throw Error('WebGL')
   const k=Math.min(1,960/Math.max(w,h)),W=Math.round(w*k),H=Math.round(h*k)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   gl.viewport(0,0,W,H)
   gl.uniform2f(u.res,W,H);gl.uniform2f(u.filmSize,w,h)
   if(previous!==src||src.videoWidth||w>960||h>960)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
   previous=src
   for(const [j,key] of ['brows','eyes','lips','oval'].entries())gl.uniform4fv(u[key],anchors.slice(j*4,j*4+4))
   gl.uniform4f(u.irisInfo,anchors[16],anchors[17],0,1)
   const [,eye,left,head,right]=values
   gl.uniform4f(u.face,left*amount,right*amount,eye*amount,eye*amount)
   const l=(values[5]||0)*amount,r=(values[6]||0)*amount
   gl.uniform2f(u.eyeScore,Math.max(0,-l),Math.max(0,-r))
   gl.uniform3f(u.expressionScore,Math.max(0,l),Math.max(0,r),(values[7]||0)*amount)
   gl.uniform1f(u.sneer,(values[8]||0)*amount)
   gl.uniform4f(u.body,0,0,0,0)
   gl.uniform3f(u.voiceShape,shape.open*amount,shape.wide*amount,head*amount)
   gl.drawArrays(gl.TRIANGLES,0,3)
   return canvas
  }
 }
 return {mouth,portrait,vertex,renderer,program}
})()
if(typeof module!=='undefined')module.exports=Actor
