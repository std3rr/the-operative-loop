// Graph coordinates stay in song space. Only the viewport changes on pinch.
const Flow=(()=>{
 function zoom(v,x,y,f,u=x,w=y){
  const k=Math.max(.08,Math.min(3,v.k*f))
  return {x:u-(x-v.x)*k/v.k,y:w-(y-v.y)*k/v.k,k}
 }
 function route(row,i,l,count,n){
  const link=row.links?.[i]||{}
  let method=link.method||row.method||(l.learn?'learn':l.repeat?'repeat':'sync')
  if((method==='learn'&&l.family.length<2)||(method==='repeat'&&!count))method='sync'
  return {method,track:link.track>=0&&link.track<n?link.track:l.select.selectedIndex}
 }
 function mount($,pick,edit){
  const box=$('flowPort'),layer=$('flowMap'),method=$('flowMethod'),instrument=$('flowTrack')
  let v={x:0,y:0,k:1},model,index=-1,part=-1,open=true,width,height,lastTap=0
  const pointers=new Map()
  function apply(){layer.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.k+')';$('flowScale').textContent=Math.round(100*v.k)+'%'}
  function center(all=false){
   const w=box.clientWidth,h=box.clientHeight
   if(!w)return
   const k=Math.max(.08,Math.min(1.15,(w-14)/(all?width:324),(h-10)/height))
   v={x:w/2-k*(all?width/2:index*146+168),y:(h-k*height)/2,k};apply()
  }
  function scale(f,x=box.clientWidth/2,y=box.clientHeight/2){v=zoom(v,x,y,f);apply()}
  $('flowFit').onclick=()=>center(true);$('flowHere').onclick=()=>center()
  $('flowPlus').onclick=()=>scale(1.3);$('flowMinus').onclick=()=>scale(1/1.3)
  box.onwheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const r=box.getBoundingClientRect();scale(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top)}}
  const point=e=>{const r=box.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  function measure(){
   const [a,b=a]=pointers.values()
   return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]
  }
  let drag=false,start
  box.onpointerdown=e=>{
   if(!pointers.size){start=point(e);drag=false}else drag=true
   pointers.set(e.pointerId,point(e));e.target.setPointerCapture(e.pointerId)
  }
  box.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   const [x,y,d]=measure(),p=point(e)
   if(!drag&&Math.hypot(p[0]-start[0],p[1]-start[1])<5)return
   drag=true;pointers.set(e.pointerId,p)
   const [u,w,r]=measure();v=zoom(v,x,y,r/d,u,w);apply()
  }
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>pointers.delete(e.pointerId)
  box.addEventListener('click',e=>{
   if(drag&&e.detail){e.stopPropagation();return}
   if(e.target!==box&&e.target!==layer)return
   if(Date.now()-lastTap<320)center()
   lastTap=Date.now()
  },true)
  function node(x,y,w,label,tone,action,selected){
   const b=document.createElement('button')
   Object.assign(b.style,{left:(x-w/2)+'px',top:y+'px',width:w+'px',borderColor:tone})
   b.textContent=label;b.onclick=action;b.setAttribute('aria-pressed',String(selected));layer.append(b)
  }
  function draw(focus){
   if(!model||index<0)return
   const {rows,names,tracks,tr,labels,colors,routes}=model,row=rows[index],cx=index*146+168
   const modes={'':part<0?tr('Globala val|Global settings'):tr('Ärv sektion|Inherit section'),sync:tr('Synka|Sync'),still:tr('Original|Original'),repeat:tr('Repetera|Repeat'),learn:tr('Variera|Vary')}
   width=336+(rows.length-1)*146;height=open?318:146
   layer.replaceChildren()
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('width',width);svg.setAttribute('height',height)
   const edge=document.createElementNS(svg.namespaceURI,'path')
   let path='M168 34H'+(width-168)+' M'+cx+' 60V86'
   if(open){
    path+=' M'+cx+' 138V158h-82v18 M'+cx+' 158h82v18 M'+cx+' 158V242h-108v16 M'+cx+' 242v16 M'+cx+' 242h108v16'
   }
   edge.setAttribute('d',path);edge.setAttribute('stroke','#68bcaf');edge.setAttribute('stroke-width',2);edge.setAttribute('fill','none')
   svg.append(edge);layer.append(svg)
   rows.forEach((s,i)=>node(i*146+168,8,122,labels[i]+'\n'+s.start.toFixed(1)+' s'+(s.scene?' · '+Scenes.label(s,tr):''),colors[i],()=>{part=-1;pick(i);draw(true)},i===index))
   node(cx,86,174,(open?'▾ ':'▸ ')+(row.method?modes[row.method]:tr('Kroppsdelar|Body parts')),'#89ead0',()=>{if(part<0)open=!open;else open=true;part=-1;draw(true)},part<0)
   if(open)names.forEach((name,j)=>{
    const r=routes[index][j]
    node(cx+(j<2?j*164-82:(j-3)*108),j<2?176:258,j<2?150:104,name+'\n'+modes[r.method]+' · '+(r.track+1),'#7389af',()=>{part=j;draw(false)},part===j)
   })
   $('flowLabel').textContent=labels[index]+(part<0?'':' → '+names[part])
   method.replaceChildren(...Object.entries(modes).map(([v,n])=>new Option(n,v)))
   const link=part<0?row:row.links?.[part]||{}
   method.value=link.method||''
   instrument.hidden=part<0
   instrument.replaceChildren(new Option(tr('Ärv spår|Inherit track'),'-1'),...tracks.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
   instrument.value=String(link.track??-1)
   $('flowHint').textContent=part<0?tr('Välj en kroppsdel för att styra den separat.|Pick a body part to route it separately.'):tracks[routes[index][part].track].name+' · '+modes[routes[index][part].method]
   if(focus)center()
  }
  method.onchange=()=>edit(index,part,'method',method.value)
  instrument.onchange=()=>edit(index,part,'track',+instrument.value)
  window.addEventListener('resize',()=>{if(model)center()})
  return (data,i)=>{
   const focus=index!==i||model?.rows!==data.rows
   model=data;index=i
   if(focus)part=-1
   draw(focus)
  }
 }
 return {zoom,route,mount}
})()
if(typeof module!=='undefined')module.exports=Flow
