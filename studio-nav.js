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
