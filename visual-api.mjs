// Only called by the authenticated Studio Worker. No request or image logging.
const waitUntil=new Map()
function answer(status,data){
 return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
}
export async function visualAPI(request,env,send=fetch){
 const user=request.headers.get('oai-authenticated-user-id')
 if(!user)return answer(401,{ready:false})
 if(!env.OPENAI_API_KEY)return answer(503,{ready:false})
 if(request.method==='GET')return answer(200,{ready:true})
 if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin||
    request.headers.get('X-Studio-Action')!=='generate-endpoint')return answer(403,{ready:false})
 const size=Number(request.headers.get('Content-Length'))
 if(!(size>0&&size<=4000000))return answer(413,{error:'size'})
 if(Date.now()<(waitUntil.get(user)||0))return answer(429,{error:'wait'})
 const data=await request.formData().catch(()=>null)
 const file=data?.get('image'),prompt=data?.get('prompt')
 if(!file||file.type!=='image/jpeg'||!file.size||typeof prompt!=='string'||prompt.length>1200||!prompt.trim())return answer(400,{error:'input'})
 const body=new FormData()
 body.set('model','gpt-image-2.5-flare')
 body.set('image[]',file,'subject.jpg')
 body.set('prompt',prompt)
 body.set('n','1')
 waitUntil.set(user,Date.now()+15000)
 try{
  const result=await send('https://api.openai.com/v1/images/edits',{
   method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY},body,
   signal:AbortSignal.timeout(150000)
  })
  if(!result.ok)return answer(result.status===429?429:502,{error:'generation'})
  const encoded=(await result.json()).data?.[0]?.b64_json
  if(!encoded)return answer(502,{error:'generation'})
  return answer(200,{image:encoded})
 }catch{return answer(502,{error:'generation'})}
}
