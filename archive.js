// Read only the directory and selected entries. No path is written to disk.
function zip64Number(view,pos){
 const n=view.getUint32(pos,true)+view.getUint32(pos+4,true)*0x100000000
 if(!Number.isSafeInteger(n))throw Error('size')
 return n
}
// Only fields with a sentinel have a corresponding value in the ZIP64 extra.
function zipFields(dir,pos,end,size,packed,at,disk){
 const max=0xffffffff
 if(size!==max&&packed!==max&&at!==max&&!disk)return {size,packed,at}
 while(pos+4<=end){
  const tag=dir.getUint16(pos,true),len=dir.getUint16(pos+2,true)
  pos+=4
  if(pos+len>end)throw Error('zip')
  if(tag===1){
   const extra=new DataView(dir.buffer,dir.byteOffset+pos,len)
   let cursor=0
   function read(value){
    if(value!==max)return value
    const n=zip64Number(extra,cursor);cursor+=8
    return n
   }
   const fields={size:read(size),packed:read(packed),at:read(at)}
   if(disk===65535)disk=extra.getUint32(cursor,true)
   if(disk)throw Error('zip')
   return fields
  }
  pos+=len
 }
 throw Error('zip')
}
async function zipEntries(file,manifest=false,lyrics=false){
 const tail=new DataView(await file.slice(-65577).arrayBuffer())
 let i=tail.byteLength-22
 while(i>=0&&(tail.getUint32(i,true)!==0x06054b50||i+22+tail.getUint16(i+20,true)!==tail.byteLength))i--
 if(i<0)throw Error('zip')
 let count=tail.getUint16(i+10,true),length=tail.getUint32(i+12,true),start=tail.getUint32(i+16,true)
 let boundary=file.size-tail.byteLength+i
 if(i>=20&&tail.getUint32(i-20,true)===0x07064b50){
  if(tail.getUint32(i-16,true)||tail.getUint32(i-4,true)!==1)throw Error('zip')
  const at=zip64Number(tail,i-12)
  if(at>boundary-76)throw Error('zip')
  const end=new DataView(await file.slice(at,at+56).arrayBuffer())
  if(end.getUint32(0,true)!==0x06064b50||zip64Number(end,4)<44||end.getUint32(16,true)||end.getUint32(20,true))throw Error('zip')
  count=zip64Number(end,32);length=zip64Number(end,40);start=zip64Number(end,48)
  if(count!==zip64Number(end,24))throw Error('zip')
  boundary=at
 }else if(tail.getUint32(i+4,true)||tail.getUint16(i+8,true)!==count)throw Error('zip')
 if(count>2000||length>4000000||start>boundary-length)throw Error('size')
 const dir=new DataView(await file.slice(start,start+length).arrayBuffer()),entries=[]
 for(let j=0,p=0;j<count;j++){
  if(dir.getUint32(p,true)!==0x02014b50)throw Error('zip')
  const u=n=>dir.getUint16(p+n,true),v=n=>dir.getUint32(p+n,true)
  const extra=p+46+u(28)
  if(extra+u(30)+u(32)>dir.byteLength)throw Error('zip')
  const name=new TextDecoder().decode(new Uint8Array(dir.buffer,p+46,u(28)))
  if(manifest&&name==="edit.json"||(/\.(wav|mp3|m4a|aac|ogg|flac|aiff?|opus|mp4)$/i.test(name)||lyrics&&/\.(lrc|srt|txt)$/i.test(name))&&!/(^|\/)__MACOSX\/|(^|\/)\./.test(name)){
   entries.push({name,flags:u(8),method:u(10),crc:v(16),...zipFields(dir,extra,extra+u(30),v(24),v(20),v(42),u(34))})
  }
  p+=46+u(28)+u(30)+u(32)
 }
 return entries
}
const zipTable=Uint32Array.from({length:256},(_,i)=>{
 for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0)
 return i
})
function zipCRC(bytes){
 let c=-1
 for(let j=0;j<bytes.length;j++)c=(c>>>8)^zipTable[(c^bytes[j])&255]
 return (~c)>>>0
}
async function zipBytes(file,e){
 if(e.size>120*1024*1024||e.packed>125*1024*1024)throw Error('size')
 if(e.flags&1||![0,8].includes(e.method))throw Error('zip')
 const h=new DataView(await file.slice(e.at,e.at+30).arrayBuffer())
 if(h.getUint32(0,true)!==0x04034b50)throw Error('zip')
 const start=e.at+30+h.getUint16(26,true)+h.getUint16(28,true)
 let stream=file.slice(start,start+e.packed).stream()
 if(e.method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
 const reader=stream.getReader(),out=new Uint8Array(e.size)
 let j=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(j+value.length>e.size){await reader.cancel();throw Error('size')}
  out.set(value,j);j+=value.length
 }
 if(j!==out.length||zipCRC(out)!==e.crc)throw Error('crc')
 return out.buffer
}
async function zipPCM(file,e,decoder){
 const a=await decoder.decodeAudioData(await zipBytes(file,e))
 if(a.duration<.1||a.duration>300)throw Error('size')
 const l=a.getChannelData(0),r=a.getChannelData(Math.min(1,a.numberOfChannels-1))
 const pcm=new Int16Array(l.length)
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.round(32767*Math.max(-1,Math.min(1,(l[i]+r[i])*.5)))
 return pcm
}
function zipMix(tracks){
 const n=Math.max(...tracks.map(a=>a.length)),mix=new Float32Array(n)
 for(const a of tracks)for(let i=0;i<a.length;i++)mix[i]+=a[i]/32767
 let peak=1
 for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(mix[i]))
 for(let i=0;i<n;i++)mix[i]/=peak
 return mix
}
function wireArchive(){
 let file,choices=[]
 const note=$('zipNote'),panel=$('zipPanel')
 function clear(){panel.hidden=true;choices=[];file=null;$('zipList').replaceChildren();note.textContent=''}
 $('zipCancel').onclick=clear
 $('zipFile').onchange=async e=>{
  const selected=e.target.files[0];e.target.value=''
  if(!selected||busy)return
  clear();file=selected
  try{
   const entries=await zipEntries(file)
   if(file!==selected)return
   if(entries.length<2)throw Error('few')
   let n=0
   for(const entry of entries){
    const row=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox'
    box.checked=!/(^|[\W_])(mix|master|original|full mix)([\W_]|$)/i.test(entry.name.split('/').pop())&&n++<7
    row.append(box,document.createTextNode(entry.name));$('zipList').append(row)
    choices.push({box,entry})
   }
   panel.hidden=false
  }catch{note.textContent=tr('Välj en vanlig ZIP med minst två ljudfiler.|Choose a standard ZIP with at least two audio files.')}
 }
 $('zipGo').onclick=async()=>{
  if(busy)return
  const entries=choices.filter(c=>c.box.checked).map(c=>c.entry)
  if(entries.length<2||entries.length>7){note.textContent=tr('Välj 2–7 spår.|Choose 2–7 stems.');return}
  stop();busy=true
  const lock=document.querySelectorAll('input[type=file],#demoBtn,#zipPanel button,#zipList input')
  lock.forEach(b=>b.disabled=true)
  try{
   const rate=24000,decoder=new OfflineAudioContext(1,1,rate),tracks=[],names=[]
   for(const entry of entries){
    note.textContent=tr('Läser |Reading ')+(tracks.length+1)+' / '+entries.length
    const a=await zipPCM(file,entry,decoder)
    if(tracks.length&&Math.abs(tracks[0].length-a.length)>rate*.25)throw Error('sync')
    tracks.push(a)
    names.push(entry.name.split('/').pop().replace(/\.[^.]+$/,'').replace(/[|<>]/g,' ').slice(-48)||String(tracks.length))
   }
   const mix=zipMix(tracks)
   for(let j=0;j<tracks.length;j++)if(tracks[j].length<mix.length){
    const padded=new Int16Array(mix.length);padded.set(tracks[j]);tracks[j]=padded
   }
   const b=decoder.createBuffer(1,mix.length,rate);b.copyToChannel(mix,0)
   const analysis=trace(mix,rate)
   analysis.push(new Float32Array(analysis[0].length),new Float32Array(analysis[0].length))
   restartLearning();title=file.name;buffer=b;offset=0;duration=b.duration;repeat=false;graph=analysis;stems=['','']
   routes=routes.map((r,j)=>r===6||r===7?initial[j]:r)
   isolate(mix,rate,false,{tracks,names})
   rebuild();ui();clear();$('status').textContent=''
   note.textContent=tr('Spåren finns nu i ljudträdet.|Stems are ready in the sound tree.')
  }catch(err){
   note.textContent=tr(err.message==='sync'?'Spåren behöver vara lika långa.|Choose tracks with matching lengths.':err.message==='size'?'Max 5 min och 120 MB per spår.|Max 5 min and 120 MB per stem.':'Kunde inte läsa spåren. Prova WAV eller MP3 i en okrypterad ZIP.|Cannot read stems. Try WAV or MP3 in an unencrypted ZIP.')
  }finally{busy=false;lock.forEach(b=>b.disabled=false)}
 }
}
if(typeof module!=='undefined')module.exports={zipEntries,zipBytes,zipMix,zipCRC}
