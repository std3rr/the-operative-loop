// Body coordinates use height as the unit so distance is independent of aspect.
let observedPose=null,personMask=null,poseDemoImage,preparedPose,poseSide=null
const bodyScenes=[]
function readBody(points,side){
 if(!points||points.length!==33)return null
 const a=points.map(p=>Array.isArray(p)?p:[p.x,p.y,p.z,p.visibility??1])
 if(a.some(p=>!p.every(Number.isFinite)))return null
 const left=side??(a[23][0]<a[24][0]?0:1)
 const order=[11+left,13+left,15+left,12-left,14-left,16-left,23+left,25+left,27+left,24-left,26-left,28-left,0]
 const coords=order.map(i=>a[i])
 const mid=(p,q)=>p.map((x,i)=>(x+q[i])*.5)
 coords.push(mid(coords[0],coords[3]),mid(coords[6],coords[9]))
 if(coords[13][3]<.4||coords[14][3]<.4)return null
 return {coords,left}
}
function prepareDancer(){
 if(!poseDemoImage){
  poseDemoImage=new Image();poseDemoImage.onload=redraw
  poseDemoImage.src='assets/images/dancer.webp'
  const bytes=new Uint8Array(360*480)
  for(let i=0;i<dancerData.runs.length;i+=2)bytes.fill(255,dancerData.runs[i],dancerData.runs[i+1])
  preparedPose={pose:readBody(dancerData.joints),mask:{width:360,height:480,bytes}}
 }
 return poseDemoImage
}
function articulate(pose,m,aspect,stamp){
 const rest=pose.coords.map(([x,y,z])=>[aspect*x,y,z*aspect])
 const next=rest.map(p=>p.slice())
 const visible=pose.coords.map(([x,y,z,v])=>v>=.5&&x>=0&&x<=1&&y>=0&&y<=1)
 const size=Math.hypot(rest[13][0]-rest[14][0],rest[13][1]-rest[14][1])
 const turn=(p,o,r,axis=0)=>{
  const a=p[axis]-o[axis],b=p[1]-o[1],out=p.slice()
  out[axis]=o[axis]+a*Math.cos(r)-b*Math.sin(r)
  out[1]=o[1]+a*Math.sin(r)+b*Math.cos(r)
  return out
 }
 for(let side=0;side<2;side++){
  const arm=side*3,hip=arm+6,sign=side?1:-1
  if(visible[arm]&&visible[arm+1]&&visible[arm+2]){
   next[arm+1]=turn(rest[arm+1],rest[arm],-sign*m[side]*.25)
   const tip=turn(rest[arm+2],rest[arm],-sign*m[side]*.25)
   next[arm+2]=turn(tip,next[arm+1],-sign*m[side]*.36)
  }
  if(!visible[hip]||!visible[hip+1]||!visible[hip+2])continue
  const lift=stamp[side]?1-Math.min(1,m[6+side]*1.35):m[6+side]
  // Flex at hip and knee in depth, then abduct slightly in the image plane.
  const bend=p=>turn(turn(p,rest[hip],.23*lift,2),rest[hip],-sign*.075*lift)
  next[hip+1]=bend(rest[hip+1])
  next[hip+2]=turn(bend(rest[hip+2]),next[hip+1],-.43*lift,2)
 }
 if(visible[12])next[12]=turn(next[12],rest[13],-.185*m[2])
 for(let i=0;i<next.length;i++){
  if(i<6||i===12||i===13)next[i]=turn(next[i],rest[14],m[5]*.09)
  next[i][0]+=size*.18*m[4];next[i][1]-=size*.14*m[3]
 }
 return {rest,next:m.skeleton?Retarget.fit(rest,m.skeleton):next,visible,size}
}
function bodyProjection(rig,w,h,aspect){
 const scale=Math.min(w/aspect,h),targets=[]
 const parts=[0,0,0,1,1,1,4,6,6,4,7,7,2,5,3]
 rig.next.forEach(([x,y],i)=>{
  if(!rig.visible[i]||((i===8||i===11)&&!rig.visible[i-1]))return
  targets.push({x:w/2+scale*(x-aspect/2),y:h/2+scale*(y-.5),part:parts[i],index:i})
 })
 return {w,h,targets}
}
function resetBody(){
 observedPose=personMask=poseSide=null;bodyScenes.length=0
}
function poseGuides(z,canvas){
 const marker=$(z?'bones1':'bones0'),scene=bodyScenes[z]
 if(style!==10||!scene||!$('showBones').checked||(+soloView!==z&&soloView!=='both')){
  marker.hidden=true;return
 }
 const scale=Math.min(canvas.clientWidth/scene.w,canvas.clientHeight/scene.h)
 marker.hidden=false
 marker.style.left=canvas.offsetLeft+(canvas.clientWidth-scene.w*scale)/2+'px'
 marker.style.top=canvas.offsetTop+(canvas.clientHeight-scene.h*scale)/2+'px'
 marker.style.width=scene.w*scale+'px';marker.style.height=scene.h*scale+'px'
 marker.innerHTML=scene.targets.map(({x,y,part,index})=>'<i class="'+(part===teachJoint?'chosen':'')+'" style="left:'+100*x/scene.w+'%;top:'+100*y/scene.h+'%"></i>').join('')
}
function kickIndex(){
 const ids=partIds()
 return ids.find(k=>/kick|bastrumma|bass drum/i.test(signals[k]))??ids.find(k=>/drum|trummor/i.test(signals[k]))??1
}
function bindKick(){
 if(teachJoint<6)teachJoint=6
 const k=kickIndex()
 routes[teachJoint]=k;stomp[teachJoint-6]=true
 strength[teachJoint]=100;inverted[teachJoint]=false
 if(lessons[teachJoint])lessons[teachJoint].horizon=0
 $('ahead').value=0
 ui()
 $('kneeNote').textContent=$('lessonNote').textContent=tr(k===1?'Basband används tills du väljer ett trumspår.|Using bass band until you choose a drum stem.':'Aktiv källa · |Active input · ')+(k===1?'':tr(signals[k]))
}
function bodyOnStage(canvas,z,e){
 const scene=bodyScenes[z]
 if(!scene)return -1
 const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/scene.w,r.height/scene.h)
 return nearestPart(scene,(e.clientX-r.left-r.width/2)/scale+scene.w/2,(e.clientY-r.top-r.height/2)/scale+scene.h/2,30/scale)
}
function wireBody(){
 $('showBones').onchange=redraw
 $('kickBind').onclick=bindKick
 $('trackBody').onclick=()=>{
  if(style!==10){endStroke(true);stopTracking();style=10;teachJoint=6;ui()}
  if(!trackEngine&&(filmReady||stillImage))startTracking()
 }
 for(const [z,id] of ['view','twin'].entries()){
  const canvas=$(id)
  let drag=null
  canvas.onpointerdown=e=>{
   if(drag||style!==10||e.button!==0||stroke||document.body.classList.contains('pinned'))return
   const j=bodyOnStage(canvas,z,e)
   if(j<0)return
   selectPartOnStage(j)
   canvas.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,j,y:e.clientY}
  }
  canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||style!==10)return
   const d=e.clientY-drag.y
   if(!stroke&&Math.abs(d)>5)beginGesture(e.pointerId,.5)
   if(stroke?.id===drag.id){
    const reversed=drag.j>=6&&stomp[drag.j-6]
    const v=.5+(reversed?1:-1)*d/Math.max(56,canvas.clientHeight*.2)
    addPoint(gestureIndex(),Math.max(0,Math.min(1,v)))
   }
  }
  function finish(e){
   if(!drag||drag.id!==e.pointerId)return
   if(stroke?.id===drag.id)endStroke(e.type!=='pointerup')
   $('kneeNote').textContent=$('lessonNote').textContent
   drag=null
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish
 }
}
if(typeof module!=='undefined')module.exports={readBody,articulate,bodyProjection}
