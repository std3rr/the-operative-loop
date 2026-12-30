// Alternate actual attacks or tempo divisions. Both are anchored to track start.
function accentTrace(x,every,phase,clock,bpm){
 if(every<=1)return x
 const out=new Float32Array(x.length)
 let hit=-1,last=-99,peak=0,valley=1,level=0
 for(let i=0;i<x.length;i++){
  const v=x[i]
  if(clock==='grid')hit=Math.floor(i*bpm/6000)
  else{
   valley=Math.min(valley,v)
   if(i-last>=10&&v>=.09&&(hit<0||v-valley>=.09&&v>level*1.35&&valley<peak*.65)){
    hit++;last=i;peak=valley=v
   }
   peak=Math.max(peak,v);level=.76*level+.24*v
  }
  if(hit>=0&&hit%every===phase)out[i]=v
 }
 return out
}
const accentMemo=new WeakMap()
function accentInput(f,x,p){
 const {every=1,phase=0,countBy='hit'}=f
 if(every===1)return [x,p]
 const key=[every,phase,countBy,bpm,lead].join('/')
 let item=accentMemo.get(p)
 if(!item||item.x!==x){item={x,map:new Map()};accentMemo.set(p,item)}
 if(!item.map.has(key)){
  const y=accentTrace(x,every,phase,countBy,bpm)
  if(item.map.size>=8)item.map.delete(item.map.keys().next().value)
  item.map.set(key,[y,plan(y,Math.max(1,Math.round(6000/bpm)*every),lead)])
 }
 return item.map.get(key)
}
function transformPoint([a,b,c,d,tx,ty],[x,y]){return [a*x+c*y+tx,b*x+d*y+ty]}
// Least-squares similarity transform, B to A. Keep mouth and brow motion out of the fit.
function faceFit(a,b){
 if(a.length!==b.length||a.length<3)throw Error('points')
 const mean=p=>p.reduce(([x,y],[u,v])=>[x+u/p.length,y+v/p.length],[0,0])
 const [ax,ay]=mean(a),[bx,by]=mean(b)
 let dot=0,cross=0,d=0
 b.forEach(([x,y],i)=>{
  const u=x-bx,v=y-by,h=a[i][0]-ax,k=a[i][1]-ay
  d+=u*u+v*v;dot+=h*u+k*v;cross+=k*u-h*v
 })
 const c=dot/d,s=cross/d
 if(!Number.isFinite(c+s)||Math.hypot(c,s)<.02||Math.hypot(c,s)>40)throw Error('points')
 return [c,s,-s,c,ax-c*bx+s*by,ay-s*bx-c*by]
}
const faceMemory=new WeakMap()
let faceQueue=Promise.resolve()
async function facePair(a,b){
 const needs=[...new Set([a,b])].filter(img=>!faceMemory.has(img))
 if(needs.length){
  const frames=needs.map(img=>{
   const k=Math.min(1,512/Math.max(img.width,img.height))
   const c=mCanvas(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k)))
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height)
   return ctx.getImageData(0,0,c.width,c.height)
  })
  let result
  if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined')try{
   result=await new Promise((resolve,reject)=>{
    const w=new Worker('vision.js?v=130')
    const stop=()=>{clearTimeout(timer);w.terminate()}
    const timer=setTimeout(()=>{stop();reject(Error('timeout'))},30000)
    w.onerror=()=>{stop();reject(Error('worker'))}
    w.onmessage=({data})=>{stop();data.pair?resolve(data.pair):reject(Error('model'))}
    w.postMessage({stills:frames})
   })
  }catch{ /* iOS may need the main-thread resolver. */ }
  result??=await stillLandmarks(frames)
  needs.forEach((img,i)=>{
   if(result[i]?.length)faceMemory.set(img,result[i].map(([x,y])=>[x*img.width,y*img.height]))
  })
 }
 if(!faceMemory.has(a)||!faceMemory.has(b))throw Error('missing')
 return faceFit(faceMemory.get(a),faceMemory.get(b))
}
function bImage(f){return f.aligned||f.ends[1]}
function redrawB(f){
 const a=f.ends[0]||visualBase,b=f.ends[1]
 f.aligned=null
 if(!b||!a)return
 const {x=0,y=0,zoom=100,angle=0}=f.trim||{}
 if(!f.fit&&!x&&!y&&zoom===100&&!angle)return
 const scale=Math.min(1,960/Math.max(a.width,a.height))
 const c=mCanvas(Math.max(1,Math.round(a.width*scale)),Math.max(1,Math.round(a.height*scale)))
 const ctx=c.getContext('2d')
 ctx.scale(c.width/a.width,c.height/a.height)
 ctx.drawImage(a,0,0)
 ctx.translate(a.width*(.5+x/100),a.height*(.5+y/100))
 ctx.rotate(angle*Math.PI/180);ctx.scale(zoom/100,zoom/100);ctx.translate(-a.width/2,-a.height/2)
 if(f.fit)ctx.transform(...f.fit)
 else ctx.scale(a.width/b.width,a.height/b.height)
 ctx.drawImage(b,0,0)
 f.aligned=c
}
function pairChanged(f,auto=true){
 f.fit=null;f.trim={};f.aligned=null;f.fitState=''
 const token=f.fitToken=(f.fitToken||0)+1
 if(!auto||!f.ends[1]||f.autoFit===false)return
 f.fitPending=token
 f.fitState='Passar in ansikten …|Matching faces …'
 const a=f.ends[0]||visualBase,b=f.ends[1]
 faceQueue=faceQueue.then(async()=>{
  if(f.fitToken!==token||!visuals.includes(f))return
  try{
   const fit=await facePair(a,b)
   if(f.fitToken!==token||!visuals.includes(f))return
   f.fit=fit;f.fitState='B inpassad efter A|B aligned to A'
  }catch(e){
   if(f.fitToken!==token)return
   f.fitState=e.message==='missing'?'Hittade inte två ansikten. Justera B för hand.|No face pair. Adjust B manually.':'Inpassning saknas. Prova igen eller justera B för hand.|Alignment unavailable. Retry or adjust B manually.'
  }
  f.fitPending=null;redrawB(f)
  if(visuals[visualIndex]===f&&style===12){accentControls(f);redraw()}
 }).catch(()=>{})
}
let thumbs,thumbFrame=0
function scheduleThumbs(){
 if(thumbFrame||!visualBase||style!==12||typeof makeVisual!=='function')return
 thumbFrame=requestAnimationFrame(()=>{
  thumbFrame=0
  if(style!==12||!visualBase)return
  const f=visuals[visualIndex],w=visualBase.width,h=visualBase.height
  const ratio=1.5,sw=Math.min(Math.max(2.6*f.rx*w,2.6*f.ry*h*ratio,.17*w),Math.max(w,h*ratio)),sh=sw/ratio
  const center=(v,s)=>s>=1?.5:Math.min(1-s/2,Math.max(s/2,v))
  const crop=[center(f.x,sw/w),center(f.y,sh/h),sw/w,sh/h]
  if(!thumbs){
   const c=mCanvas(300,200),gl=c.getContext('webgl',{preserveDrawingBuffer:true,alpha:false})
   let draw
   if(gl)try{
    draw=makeVisual(gl,(type,source)=>{
     const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);return shader
    })
    c.addEventListener('webglcontextlost',()=>{thumbs=null})
   }catch{}
   thumbs={c,draw}
  }
  for(const k of [0,1]){
   const ctx=$('viThumb'+k).getContext('2d')
   ctx.fillStyle='#061116';ctx.fillRect(0,0,300,200)
   if(thumbs.draw){
    thumbs.draw(300,200,Array(8).fill(k),visualIndex,crop)
    ctx.drawImage(thumbs.c,0,0)
   }else{
    if(f.kind===9&&f.clip){
     const w=f.clip.width/4,h=f.clip.height/4
     ctx.drawImage(f.clip,(k*3+crop[0]-crop[2]/2)*w,(k*3+crop[1]-crop[3]/2)*h,crop[2]*w,crop[3]*h,0,0,300,200)
     continue
    }
    const img=f.kind===8?(k?bImage(f):f.ends[0])||visualBase:visualBase
    ctx.drawImage(img,(crop[0]-crop[2]/2)*img.width,(crop[1]-crop[3]/2)*img.height,crop[2]*img.width,crop[3]*img.height,0,0,300,200)
   }
  }
 })
}
function accentControls(f){
 const n=f.every||1
 $('viRate').hidden=n===1||f.countBy!=='grid'
 $('viRateValue').textContent=bpm+' bpm';$('viBpm').value=bpm
 $('viEvery').value=n
 $('viCount').value=f.countBy||'hit'
 $('viCount').disabled=$('viPhase').disabled=n===1
 opts($('viPhase'),Array.from({length:n},(_,j)=>[j+1,j+1+n,j+1+n*2].join(', ')+' …'),f.phase||0)
 $('viAdjust').hidden=f.kind!==8||!f.ends[1]
 $('viFit').checked=f.autoFit!==false
 $('viFitState').textContent=tr(f.fitState||'')
 for(const k of ['x','y','zoom','angle'])$('viB'+k).value=f.trim?.[k]??(k==='zoom'?100:0)
 scheduleThumbs()
}
function wireAccents(){
 const current=()=>visuals[visualIndex]
 $('viBpm').oninput=e=>{
  bpm=+e.target.value;$('viRateValue').textContent=bpm+' bpm';controls();queuePlan();updateTiming()
 }
 for(const [id,key] of [['viEvery','every'],['viCount','countBy'],['viPhase','phase']]){
  $(id).onchange=e=>{
   const f=current()
   f[key]=key==='countBy'?e.target.value:+e.target.value
   if(key==='every')f.phase=0
   visualManual=null;visualControls();redraw()
  }
 }
 for(const k of [0,1])$('viPick'+k).onclick=()=>{visualManual=k;visualControls();redraw()}
 $('viFit').onchange=e=>{const f=current();f.autoFit=e.target.checked;pairChanged(f);accentControls(f);redraw()}
 $('viRealign').onclick=()=>{const f=current();f.autoFit=true;pairChanged(f);accentControls(f);redraw()}
 $('viBReset').onclick=()=>{const f=current();f.trim={};redrawB(f);accentControls(f);redraw()}
 for(const k of ['x','y','zoom','angle'])$('viB'+k).oninput=e=>{
  const f=current();f.trim??={};f.trim[k]=+e.target.value
  visualManual=1;$('viAuto').setAttribute('aria-pressed','false')
  redrawB(f);scheduleThumbs();redraw()
 }
}
if(typeof module!=='undefined')module.exports={accentTrace,faceFit,transformPoint}
