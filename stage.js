let dollGravity=1
const motors=[],grabs=new Map()
function liveDoll(z,t,m){
 const motor=motors[z]??=jointRig(),pose=motor(t,m,{gravity:dollGravity})
 for(const [key,g] of grabs){
  if(g.z!==z||!g.moved)continue
  const f=g.release==null?0:Math.min(1,(performance.now()-g.release)/360)
  if(f>=1){grabs.delete(key);continue}
  const rest=Retarget.points(pose)[g.j],a=f*f*(3-2*f)
  Retarget.drag(pose,g.j,g.xy.map((x,i)=>x+(rest[i]-x)*a))
  if(f>0&&!playing)redraw()
 }
 return pose
}
function grabJoints(canvas,z){
 let ignore=false
 function locate(e,scene){
  const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/scene.w,r.height/scene.h)
  const [a,b,,,x,y]=scene.transform,u=(e.clientX-r.left-r.width/2)/scale+scene.w/2-x,v=(e.clientY-r.top-r.height/2)/scale+scene.h/2-y
  return {xy:[(a*u+b*v)/(a*a+b*b),(a*v-b*u)/(a*a+b*b)],unit:scale*Math.hypot(a,b)}
 }
 canvas.addEventListener?.('pointerdown',e=>{
  ignore=false
  const scene=dollScenes[z]
  if(style!==7||!scene||document.body.classList.contains('pinned'))return
  const {xy,unit}=locate(e,scene)
  let j=-1,best=32
  Retarget.points(scene.pose).forEach((p,i)=>{
   const d=unit*Retarget.distance(p,xy)
   if(d<best){best=d;j=i}
  })
  if(j<0)return
  grabs.set(e.pointerId,{z,j,xy,scene,start:xy})
  canvas.setPointerCapture?.(e.pointerId)
 })
 canvas.addEventListener?.('pointermove',e=>{
  const g=grabs.get(e.pointerId)
  if(!g||g.z!==z||g.release!=null)return
  const {xy,unit}=locate(e,g.scene)
  if(!g.moved&&unit*Retarget.distance(xy,g.start)<4)return
  g.xy=xy;g.moved=ignore=true;redraw()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener?.(event,e=>{
  const g=grabs.get(e.pointerId)
  if(!g||g.release!=null)return
  grabs.delete(e.pointerId)
  if(g.moved){g.release=performance.now();grabs.set(Symbol(),g);redraw()}
 })
 return ()=>ignore
}
let soloView='0',dollZoom=1,dollRotation=0,dollFocus=-1
const stomp=[false,false],dollScenes=[]
function stampLeg(socket,side,drive){
 // Solve the two bone chain for a hanging foot which strikes on a strong input.
 const dx=side*.035,dy=.4+.217*Math.min(1,Math.max(0,drive*1.35))
 const leg=Math.hypot(dx,dy),bend=Math.sqrt(Math.max(0,.31**2-leg**2/4))
 const [x,y]=socket
 return [[x+dx/2+side*dy/leg*bend,y+dy/2-side*dx/leg*bend],[x+dx,y+dy]]
}
function projectDoll(pose,w,h,zoom,angle,focus){
 const points=[[2,pose.head],[3,pose.hip],[5,pose.neck],[4,[(pose.neck[0]+pose.hip[0])/2,pose.neck[1]+.17]]]
 pose.limbs.forEach(([s,e,p,b,k,f],side)=>points.push([side,e],[side,p],[side,s],[6+side,k],[6+side,f]))
 const center=points.find(([j])=>j===focus)?.[1]||[0,0]
 const amount=Math.min(1,zoom-1),k=Math.min(w,h)*.54*zoom,a=k*Math.cos(angle),b=k*Math.sin(angle)
 const x=w/2-amount*(a*center[0]-b*center[1]),y=h/2-amount*(b*center[0]+a*center[1])
 const targets=points.map(([part,[u,v]])=>({part,x:x+a*u-b*v,y:y+b*u+a*v}))
 return {pose,transform:[a,b,-b,a,x,y],targets,w,h}
}
function nearestPart(scene,x,y,max){
 let index=-1
 for(const target of scene.targets){
  const d=Math.hypot(target.x-x,target.y-y)
  if(d<max){max=d;index=target.part}
 }
 return index
}
function stageControls(){
 morphControls();visualControls()
 const pose=style===10,body=style===7||pose,face=style===9
 $('puppet').hidden=style!==7
 $('stage').dataset.pose=String(pose)
 for(const id of ['hairLabel','faceHint','trackPreset'])$(id).hidden=!face
 $('poseHint').hidden=!pose
 $('kickBind').hidden=!pose||teachJoint<6
 $('kneeNote').hidden=!pose
 $('kneeNote').textContent=pose?$('lessonNote').textContent:''
 for(const id of ['bones0','bones1'])$(id).hidden=true
 $('trackPanel').hidden=!face&&!pose
 $('patch').hidden=!body&&!face
 $('stage').dataset.cast=soloView
 $('stage').dataset.body=String(body)
 $('sceneCast').value=soloView
 $('sceneCast').disabled=!!movie
 $('stamp').hidden=!body||teachJoint<6
 $('stamp').setAttribute('aria-pressed',String(!!stomp[teachJoint-6]))
 opts($('targetPart'),labels,teachJoint)
 opts($('targetSound'),signals,routes[teachJoint])
 Array.from($('targetSound').options).forEach((o,k)=>{
  if(k===6||k===7)o.disabled=!userTracks[k-6]
  if(k>=11)o.disabled=k<=17?!partIds().includes(k):!graph[k]
 })
 $('cameraValue').textContent=dollZoom.toFixed(1)+'× · '+Math.round(dollRotation*180/Math.PI)+'°'
}
function selectPartOnStage(j){
 if(j<0)return
 $('joint').onchange({target:{value:String(j)}})
 dollFocus=j;stageControls();redraw()
}
function wireStage(){
 $('gravity').oninput=e=>{
  dollGravity=e.target.value/100
  $('gravityValue').textContent=dollGravity.toFixed(2)+' g';redraw()
 }
 $('sceneCast').onchange=e=>{
  soloView=e.target.value;$('cast').value=soloView
  if(soloView!=='both')who=+soloView
  ui()
 }
 $('targetPart').onchange=e=>selectPartOnStage(+e.target.value)
 $('targetSound').onchange=e=>{
  routes[teachJoint]=+e.target.value
  inverted[teachJoint]=false;strength[teachJoint]=100
  ui()
 }
 $('stamp').onclick=()=>{
  const i=teachJoint-6
  if(i<0)return
  stomp[i]=!stomp[i];stageControls();redraw()
 }
 $('cameraZoom').oninput=e=>{dollZoom=e.target.value/100;stageControls();redraw()}
 $('cameraRotate').oninput=e=>{dollRotation=+e.target.value*Math.PI/180;stageControls();redraw()}
 $('cameraReset').onclick=()=>{
  dollZoom=1;dollRotation=0;dollFocus=-1
  $('cameraZoom').value=100;$('cameraRotate').value=0;stageControls();redraw()
 }
 for(const [z,id] of ['view','twin'].entries()){
  const dragged=grabJoints($(id),z)
  $(id).onclick=e=>{
   if(dragged())return
   if(style!==7||!dollScenes[z]||document.body.classList.contains('pinned'))return
   const scene=dollScenes[z],r=$(id).getBoundingClientRect()
   const scale=Math.min(r.width/scene.w,r.height/scene.h)
   const x=(e.clientX-r.left-r.width/2)/scale+scene.w/2,y=(e.clientY-r.top-r.height/2)/scale+scene.h/2
   selectPartOnStage(nearestPart(scene,x,y,32/scale))
  }
 }
 $('cast').value=soloView
}
if(typeof module!=='undefined')module.exports={stampLeg,projectDoll,nearestPart}
