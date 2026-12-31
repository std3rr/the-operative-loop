;(()=>{
 if(typeof window==='undefined'||!document.querySelector)return
 const menu=document.querySelector('[data-studio-nav]')
 if(!menu)return
 const page=location.pathname.split('/').pop()
 function show(scroll){
  const key=page+location.hash
  menu.value=[...menu.options].some(o=>o.value===key)?key:page
  if(scroll){
   const el=document.getElementById(location.hash.slice(1))
   if(el?.tagName==='DETAILS')el.open=true
   if(page==='memory.html'&&['#canvas','#anticipation','#sections'].includes(location.hash))window.dispatchEvent(new Event('studio-view'))
   else if(el)el.scrollIntoView({block:'start'})
   else window.scrollTo(0,0)
  }
 }
 menu.onchange=()=>{
  const dest=menu.value
  if(dest.split('#')[0]===page){
   history.pushState(null,'',dest);show(true);return
  }
  if(page==='director.html'&&dest==='memory.html#canvas')document.getElementById('openMemory').click()
  else location.assign(dest)
  show(false)
 }
 window.addEventListener('hashchange',()=>show(true))
 window.addEventListener('pageshow',()=>show(false))
 show(false)
 if(location.hash&&menu.value.endsWith(location.hash))window.addEventListener('load',()=>show(true))
})()

// Normalize transport buttons after each editor updates its localized label.
// Render paths in the button's foreground color, independent of emoji fonts.
;(()=>{
 if(typeof MutationObserver==='undefined'||!document.createElementNS)return
 const ns='http://www.w3.org/2000/svg'
 function render(b){
  const match=/^(▶|⏸|Ⅱ)\s*(.*)$/.exec(b.textContent)
  if(!match)return
  const pause=match[1]!=='▶',label=match[2]
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('width','19');svg.setAttribute('height','19')
  svg.setAttribute('aria-hidden','true')
  svg.style.cssText='display:inline-block;vertical-align:middle;pointer-events:none;flex:none'
  path.setAttribute('fill','currentColor')
  path.setAttribute('d',pause?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3.5v17L21 12z')
  svg.append(path)
  b.replaceChildren(svg)
  if(label)b.append(' '+label)
  else{
   b.style.minWidth='44px';b.style.minHeight='44px'
   b.setAttribute('aria-label',document.documentElement.lang==='en'?(pause?'Pause':'Play'):(pause?'Pausa':'Spela'))
  }
 }
 const observer=new MutationObserver(records=>{for(const r of records)render(r.target)})
 for(const id of ['play','miniPlay','bigPlay','flowPlay','previewCue','pgo','vcue','audible']){
  const b=document.getElementById(id)
  if(b){render(b);observer.observe(b,{childList:true})}
 }
})()
