function voicePlan(seconds,jobs,offset){
 const seen=new Set(),rows=[]
 if(!Number.isFinite(seconds)||!Number.isFinite(offset)||offset<0||seconds-offset>4000)throw Error('Kontrollera tiderna.')
 if(!jobs){
  jobs=[]
  const total=seconds-offset
  for(let start=0;start<total;){
   const end=total-start<=8?total:Math.min(start+8,total-2)
   jobs.push({file:'motion-'+String(jobs.length+1).padStart(3,'0')+'.mp4',start,end,source:1})
   start=end
  }
 }
 if(!Array.isArray(jobs)||!jobs.length||jobs.length>500||new Set(jobs.map(x=>x.source)).size>1)throw Error('Välj en tidslinje per körning.')
 for(const j of jobs){
  if(!/^[a-zA-Z0-9._-]+\.mp4$/i.test(j.file)||![j.start,j.end].every(Number.isFinite)||j.start<0)throw Error('Ogiltigt manifest.')
  if(seen.has(j.file))continue
  seen.add(j.file)
  const start=j.start+offset,duration=Math.floor((j.end-j.start)*1000+.0001)/1000
  if(start<0||start+duration>seconds+.001)throw Error('Rösten täcker inte klippen. Kontrollera starttiden.')
  if(duration<2||duration>60)throw Error('Klippen måste vara 2–60 sekunder.')
  rows.push({video:j.file,audio:j.file.replace(/\.mp4$/i,'-voice.wav'),sourceStart:start,duration,sound_insert_time:0,sound_start_time:0,sound_end_time:Math.round(duration*1000)})
 }
 return rows
}
function voiceWave(buffer,part){
 const rate=buffer.sampleRate,n=Math.round(rate*part.duration),start=Math.round(rate*part.sourceStart)
 if(rate!==32000)throw Error('Oväntad samplingsfrekvens.')
 const bytes=new Uint8Array(44+n*2),v=new DataView(bytes.buffer)
 const chars=(i,s)=>[...s].forEach((c,j)=>bytes[i+j]=c.charCodeAt(0))
 chars(0,'RIFF');v.setUint32(4,36+n*2,true);chars(8,'WAVEfmt ');v.setUint32(16,16,true)
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true)
 v.setUint16(32,2,true);v.setUint16(34,16,true);chars(36,'data');v.setUint32(40,n*2,true)
 const channels=Array.from({length:buffer.numberOfChannels},(_,j)=>buffer.getChannelData(j))
 for(let i=0;i<n;i++){
  let a=0
  for(const ch of channels)a+=ch[start+i]||0
  v.setInt16(44+2*i,Math.round(32767*Math.min(1,Math.max(-1,a/channels.length))),true)
 }
 return new Blob([bytes],{type:'audio/wav'})
}
// Invert beat positions to source time. Competing markers keep the closest take.
function tune(points,end,step,amount){
 const picks=new Map()
 for(const x of points){
  const y=Math.round(x/step)*step
  if(x>0&&x<end&&y>0&&y<end&&(!picks.has(y)||Math.abs(y-x)<Math.abs(y-picks.get(y))))picks.set(y,x)
 }
 const knots=[[0,0],...[...picks].sort((a,b)=>a[0]-b[0]).map(([y,x])=>[x+(y-x)*amount,x]),[end,end]]
 return time=>{
  if(!amount||time<=0||time>=end)return time
  const i=knots.findIndex(p=>p[0]>=time),[x,a]=knots[i-1],[y,b]=knots[i]
  return a+(b-a)*(time-x)/(y-x)
 }
}
// 50 Hz control trace. Bounded autocorrelation on downsampled mono.
function analyse(a){
 const out=[]
 let peak=.003
 for(let i=0;i<a.length;i+=640){
  let e=0,best=.55,pitch=0
  for(let j=0;j<160;j++){const v=a[i+j*4]||0;e+=v*v}
  const rms=Math.sqrt(e/160)
  if(rms>.003)for(let k=16;k<=100;k++){
   let c=0,b=0
   for(let j=0;j<160;j+=2){
    const u=a[i+j*4]||0,v=a[i+(j+k)*4]||0
    c+=2*u*v;b+=u*u+v*v
   }
   if(c/b>best+.015){best=c/b;pitch=8000/k}
  }
  peak=Math.max(peak,rms);out.push([rms,pitch])
 }
 let last=0
 return out.map(([r,p])=>{
  const level=r<.002?0:Math.sqrt(r/peak),attack=Math.max(0,level-last)
  last=level
  return [level,p?Math.min(1,p/400)*level:0,attack]
 })
}
if(typeof module!=='undefined')module.exports={tune,analyse,voicePlan,voiceWave}
