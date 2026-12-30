// Call navigator.share before yielding the user activation from the tap.
async function shareRecording(nav,file){
 try{
  const payload={files:[file]}
  if(!file||!nav.share||(nav.canShare&&!nav.canShare(payload)))return 'fallback'
  await nav.share(payload)
  return 'shared'
 }catch(error){return error.name==='AbortError'?'cancel':'fallback'}
}
function offerRecording(link,blob,tr){
 link.clearPreview?.()
 const url=link.href,name=link.download
 let file
 try{file=new File([blob],name,{type:name.endsWith('.mp4')?'video/mp4':'video/webm'})}catch{}
 const panel=document.createElement('div')
 panel.style.cssText='padding:10px 0;line-height:1.55'
 panel.innerHTML='<video controls playsinline preload="metadata" style="width:100%;height:auto;max-height:34vh;object-fit:contain;display:block;background:black;border-radius:10px"></video><p role="status"></p><a target="_blank" rel="noopener"></a><a style="margin-left:18px"></a>'
 const video=panel.querySelector('video'),msg=panel.querySelector('p')
 const [open,download]=panel.querySelectorAll('a')
 const label=(node,text)=>{node.dataset.t=text;node.textContent=tr(text)}
 open.href=download.href=url;download.download=name
 label(open,'Öppna film ↗|Open video ↗')
 label(download,'Hämta fil ↓|Download file ↓')
 const help='På iPhone kan du välja Spara video eller Spara i Filer i delningsmenyn.|On iPhone choose Save Video or Save to Files in the share sheet.'
 label(msg,help)
 video.src=url
 link.closest('section,details').append(panel)
 link.clearPreview=()=>{video.pause();video.removeAttribute('src');video.load();panel.remove();link.onclick=null;link.clearPreview=null}
 link.onclick=async event=>{
  event.preventDefault()
  video.pause()
  const result=await shareRecording(navigator,file)
  if(!panel.isConnected)return
  if(result==='shared')label(msg,'Delningen är klar.|Sharing finished.')
  else{
   label(msg,result==='cancel'?'Avbrutet. Filmen finns kvar här.|Cancelled. The recording is still here.':
    'Välj Öppna film och sedan Dela, eller Hämta fil. Om inget händer, öppna studion i Safari före inspelning.|Choose Open video then Share, or Download file. If blocked, open Studio in Safari before recording.')
   panel.scrollIntoView({block:'nearest'})
  }
 }
}
if(typeof module!=='undefined')module.exports={shareRecording}
