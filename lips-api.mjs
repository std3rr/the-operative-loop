// Fixed upstream and owner only. Never return credentials or upstream request bodies.
export async function lipsAPI(request,env,send=fetch){
 const reply=(status,data={ready:false})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 const user=request.headers.get('oai-authenticated-user-id')
 if(!user||user!==env.KLING_USER_ID||!env.KLING_ACCESS_KEY||!env.KLING_SECRET_KEY)return reply(403)
 if(request.method==='GET')return reply(200,{ready:true})
 if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin||request.headers.get('X-Studio-Action')!=='lip-sync')return reply(403)
 if(+request.headers.get('Content-Length')>6700000)return reply(413)
 const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,160}$/.test(s)
 let path='advanced-lip-sync',body
 try{
  const {video_id,task_id,session_id,face_id,sound_end_time:ms,sound_file}=await request.json()
  if(id(task_id))path+='/'+task_id
  else if(id(video_id)){path='identify-face';body={video_id}}
  else if(id(session_id)&&id(face_id)&&Number.isInteger(ms)&&ms>=2000&&ms<=60000&&typeof sound_file==='string'&&sound_file.length<=5200000&&/^UklGR[A-Za-z0-9+/]+=*$/.test(sound_file)){
   body={session_id,face_choose:[{face_id,sound_file,sound_start_time:0,sound_end_time:ms,sound_insert_time:0,sound_volume:1,original_audio_volume:0}]}
  }else return reply(400)
  const enc=new TextEncoder(),base=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  const part=obj=>base(enc.encode(JSON.stringify(obj)))
  const now=Math.floor(Date.now()/1000)
  const head=part({alg:'HS256',typ:'JWT'})+'.'+part({iss:env.KLING_ACCESS_KEY,exp:now+300,nbf:now-5})
  const key=await crypto.subtle.importKey('raw',enc.encode(env.KLING_SECRET_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const token=head+'.'+base(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(head))))
  const response=await send('https://api-singapore.klingai.com/v1/videos/'+path,{
   method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error'
  })
  const {code,data}=await response.json()
  if(!response.ok||code!==0||!data)return reply(502)
  if(body?.video_id)return reply(200,{session_id:data.session_id,faces:(data.face_data||[]).map(x=>String(x.face_id)).filter(id)})
  if(body)return reply(200,{task_id:data.task_id})
  const url=data.task_result?.videos?.[0]?.url
  return reply(200,{status:data.task_status,url:url?.startsWith('https://')?url:null})
 }catch{return reply(502)}
}
