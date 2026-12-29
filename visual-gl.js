const visualVertex=`
attribute vec2 point;
uniform vec2 fit;
uniform vec4 crop;
uniform vec4 region;
varying vec2 uv;
varying vec2 local;
void main(){
 local=point*vec2(1.,-1.);
 uv=region.xy+local*region.zw;
 gl_Position=vec4((uv-crop.xy)/crop.zw*vec2(2.,-2.)*fit,0.,1.);
}`
const visualFragment=`
precision highp float;
varying vec2 uv;
varying vec2 local;
uniform sampler2D original,lowImg,highImg;
uniform vec4 region;
uniform vec3 frames;
uniform vec2 atlasInset;
uniform float kind,amount;
vec2 cell(float i){
 return (vec2(mod(i,4.),floor(i/4.))+mix(atlasInset,1.-atlasInset,uv))*.25;
}
void main(){
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)discard;
 vec3 base=texture2D(original,uv).rgb;
 if(kind<-.5){gl_FragColor=vec4(base,1.);return;}
 float r=length(local);
 if(r>=1.)discard;
 float alpha=1.-smoothstep(.59,1.,r);
 vec2 p=local;
 float v=amount*(1.-smoothstep(.15,1.,r));
 if(kind<.5)p.y+=.38*v*(1.-smoothstep(.10,.74,p.y));
 else if(kind<1.5)p*=1.-.56*v;
 else if(kind<2.5)p.y+=.48*v*(2.*smoothstep(-.25,.25,p.y)-1.);
 else if(kind<3.5)p.y+=v*(1.7*p.x*p.x-.12);
 else if(kind<4.5)p=mat2(cos(v),sin(v),-sin(v),cos(v))*p;
 else if(kind<5.5)p.x-=.48*v;
 vec3 c=texture2D(original,region.xy+p*region.zw).rgb;
 if(kind>8.5)c=mix(texture2D(lowImg,cell(frames.x)).rgb,texture2D(lowImg,cell(frames.y)).rgb,frames.z);
 else if(kind>7.5)c=mix(texture2D(lowImg,uv).rgb,texture2D(highImg,uv).rgb,amount);
 else if(kind>6.5)c=mix(base,base.gbr,amount);
 else if(kind>5.5)c+=vec3(.11,.42,.33)*v;
 gl_FragColor=vec4(c,alpha);
}`
function makeVisual(gl,shader){
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,visualVertex))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,visualFragment))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const pos=gl.getAttribLocation(program,'point'),buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 const u={}
 gl.useProgram(program)
 for(const name of ['region','crop','fit','amount','kind','frames','atlasInset'])u[name]=gl.getUniformLocation(program,name)
 ;['original','lowImg','highImg'].forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(program,name),i))
 const cache=new Map()
 function bind(i,img){
  gl.activeTexture(gl.TEXTURE0+i)
  if(cache.has(img)){gl.bindTexture(gl.TEXTURE_2D,cache.get(img));return}
  const tex=gl.createTexture();cache.set(img,tex)
  gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 }
 return (w,h,m,solo=-1,crop=null)=>{
  const base=visualBase
  gl.viewport(0,0,w,h);gl.clearColor(.023,.055,.067,1);gl.clear(gl.COLOR_BUFFER_BIT)
  if(!base)return
  const keep=new Set([base,...visuals.flatMap(f=>f.kind===9?[f.clip]:f.kind===8?[f.ends[0],bImage(f)]:[])])
  for(const [img,tex] of cache)if(!keep.has(img)){gl.deleteTexture(tex);cache.delete(img)}
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  gl.uniform4fv(u.crop,crop||[.5,.5,1,1])
  const ratio=crop?1:base.width/base.height*h/w
  gl.uniform2f(u.fit,Math.min(1,ratio),Math.min(1,1/ratio))
  for(let i=0;i<3;i++)bind(i,base)
  gl.uniform4f(u.region,.5,.5,.5,.5);gl.uniform1f(u.kind,-1)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  visuals.forEach((f,j)=>{
   if(solo===-1?f.disabled:j!==solo)return
   const x=m[j]
   if(!x&&!(f.kind===8&&f.ends[0]||f.kind===9||f.kind<8&&f.low))return
   if(f.kind===8){bind(1,f.ends[0]||base);bind(2,bImage(f)||base)}
   if(f.kind===9){
    if(!f.clip)return
    bind(1,f.clip)
    gl.uniform3fv(u.frames,visualStep(x));gl.uniform2f(u.atlasInset,2/f.clip.width,2/f.clip.height)
   }
   gl.uniform1f(u.kind,f.kind);gl.uniform1f(u.amount,f.kind<8?(f.low+(f.high-f.low)*x)/100:x)
   gl.uniform4f(u.region,f.x,f.y,f.rx,f.ry)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  })
  gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0)
 }
}
