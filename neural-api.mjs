// Server-only. The token is sealed to one signed-in viewer for one hour.
const neuralStarts=new Set()
const neuralHost='https://huggingface.co/api'
const neuralSetup='https://huggingface.co/settings/tokens/new?tokenType=fineGrained&displayName=Operative-Studio&ownUserPermissions=job.read&ownUserPermissions=job.write'
const neuralImage='registry.hf.space/3daigc-lhm@sha256:28e82c4c3eded577c5ffdb55924138a2f33786c564292bdfcf75ad4fa61d8bc5'
const neuralCookie='__Secure-studio-hf'
const neuralForm=(message,proof)=>`<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Neural Engine · Hugging Face</title>
<style>body{background:#07141e;color:#eef8fc;max-width:31rem;margin:6vh auto;padding:20px;font:16px/1.5 system-ui}a,small{color:#8ef0d2}h1{line-height:1.15}input,button{box-sizing:border-box;width:100%;margin:12px 0;padding:14px;border:1px solid #396276;border-radius:12px;font:inherit;color:white;background:#102634}button{background:#9df5d9;color:#102637;font-weight:650}strong{color:#ffcb8c}</style>
<small>THE OPERATIVE STUDIO · 3.17</small><h1>Anslut Hugging Face</h1>
<p>1. <a target="_blank" rel="noreferrer" href="${neuralSetup}">Skapa en Fine-grained-token</a> på ditt personliga konto.</p>
<p>2. Välj <b>Custom</b> under Presets. Under <b>Jobs</b>, välj att starta och hantera egna jobb och läsåtkomst om den visas separat. Kontrollera att endast Jobs är valt. Inga repo- eller organisationsrättigheter behövs för anslutningstestet.</p>
<strong>${message}</strong>
<form method="post" action="/api/neural/connect" autocomplete="off"><input type="hidden" name="proof" value="${proof}"><label>3. Hugging Face-token<input type="password" name="token" autocomplete="off" placeholder="hf_…" required maxlength="200"></label><button>Kontrollera och anslut · 0 USD</button></form>
<p>Studions server kontrollerar kontot. Webbläsaren får en krypterad HttpOnly-cookie i en timme. Nyckeln i Hugging Face fortsätter att gälla tills du återkallar den. Inget GPU-jobb startar här.</p>
<p>För att avbryta, stäng denna flik och återgå till studion.</p></html>`
export async function neuralAPI(request,env,send=fetch,runner=''){
 const url=new URL(request.url),op=url.pathname.slice('/api/neural/'.length),user=request.headers.get('oai-authenticated-user-id')
 const headers={'Cache-Control':'private, no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
 const reply=(status,data)=>Response.json(data,{status,headers})
 if(!user)return reply(401,{error:'login'})
 if(!env.NEURAL_SESSION_KEY)return reply(503,{error:'config'})
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(env.NEURAL_SESSION_KEY)),'AES-GCM',false,['encrypt','decrypt'])
 // Native form navigations can lose Origin under a restrictive referrer policy.
 // Only the connect form may recover, using a short-lived, viewer-bound proof.
 const aad=enc.encode(JSON.stringify(['connect',user,url.origin]))
 async function form(msg='',status=200){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(String(Date.now()+900000)))
  const proof=btoa(String.fromCharCode(...iv,...new Uint8Array(sealed)))
  return new Response(neuralForm(msg,proof),{status,headers:{...headers,'Content-Type':'text/html;charset=UTF-8'}})
 }
 const receipt=request.method==='GET'&&op==='connected'
 if(request.method==='GET'&&op==='connect')return form()
 const origin=request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site')
 if(!receipt&&(request.method!=='POST'||(op!=='connect'&&(origin!==url.origin||request.headers.get('X-Studio-Action')!=='neural'))))return reply(403,{error:'origin'})
 let input
 if(op==='connect'){
  const blocked=()=>form('Formuläret kunde inte verifieras. Öppna anslutningssidan på nytt i Safari. Behåll samma nyckel.',403)
  if(site&&site!=='same-origin'||origin&&origin!=='null'&&origin!==url.origin)return blocked()
  if(+request.headers.get('content-length')>1024)return form('Kontrollera nyckeln.')
  input=new URLSearchParams(await request.text())
  if(origin!==url.origin){
   if(site!=='same-origin')return blocked()
   try{
    const b=Uint8Array.from(atob(input.get('proof')||''),c=>c.charCodeAt(0))
    const expiry=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:aad},key,b.slice(12))
    if(!(Number(new TextDecoder().decode(expiry))>Date.now()))return blocked()
   }catch{return blocked()}
  }
 }
 async function save(s){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(user)},key,enc.encode(JSON.stringify(s)))
  const data=btoa(String.fromCharCode(...iv,...new Uint8Array(sealed)))
  headers['Set-Cookie']=neuralCookie+'='+data+'; Max-Age='+Math.max(0,Math.floor(((s?.until||0)-Date.now())/1000))+'; Path=/api/neural; HttpOnly; Secure; SameSite=Strict'
 }
 let s
 try{
  const value=request.headers.get('Cookie').split(';').map(x=>x.trim()).find(x=>x.startsWith(neuralCookie+'=')).slice(neuralCookie.length+1)
  const b=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
  s=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(user)},key,b.slice(12))))
  if(s.until<=Date.now())s=null
 }catch{s=null}
 if(receipt){
  if(!s)return form('Anslutningen saknas. Kontrollera att båda flikarna är i samma webbläsare.')
  return new Response(`<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hugging Face · Ansluten</title>
<style>body{background:#07141e;color:#eef8fc;max-width:31rem;margin:10vh auto;padding:24px;font:17px/1.5 system-ui}h1{color:#9df5d9;line-height:1.2}p[lang]{color:#b4cad8}</style>
<main><small>THE OPERATIVE STUDIO</small><h1>Hugging Face är anslutet</h1>
<p>Stäng den här fliken och gå tillbaka till fliken med din dans. Om kontot inte syns, tryck på <b>Kontrollera · 0 USD</b>. Inget GPU-jobb har startats.</p>
<p lang="en">Connected. Close this tab and return to your original Studio tab. Tap Check if your account is missing. No GPU job started.</p></main></html>`,{headers:{...headers,'Content-Type':'text/html;charset=UTF-8'}})
 }
 const call=(target,method='GET',body,extra={})=>send(target,{method,headers:{Authorization:'Bearer '+s.token,...body?{'Content-Type':'application/json'}:{},...extra},redirect:'error',body,signal:AbortSignal.timeout(25000)})
 const active=()=>neuralHost+'/jobs/'+s.name+'?label=app%3Doperative315&stage=RUNNING&stage=SCHEDULING'
 const job=()=>neuralHost+'/jobs/'+s.name+'/'+s.id
 const proxy=(action,body)=>call('https://'+s.id+'--7861.hf.jobs/'+action,'POST',body,{'X-Run-Key':s.secret})
 const fail=r=>reply(502,{error:[401,403].includes(r.status)?'scope':r.status===402?'balance':r.status===429?'rate':'provider',status:r.status})
 try{
  if(op==='connect'){
   if(s?.id)return form('Avsluta aktivt jobb först.')
   const token=input.get('token')?.trim()
   if(!/^hf_[a-zA-Z0-9]{12,190}$/.test(token||''))return form('Kontrollera nyckeln.')
   s={token,until:Date.now()+3600000}
   const r=await call(neuralHost+'/whoami-v2')
   if(!r.ok)return form('Hugging Face kunde inte bekräfta nyckeln.')
   const info=await r.json(),auth=info.auth?.accessToken
   const scopes=auth?.fineGrained?.scoped||[]
   if(auth?.role!=='fineGrained'||!scopes.some(t=>t.entity.type==='user'&&(t.entity.name===info.name||t.entity._id===info.id)&&t.permissions.includes('job.write'))||
     scopes.some(t=>t.entity.type!=='user'||t.permissions.some(p=>!['job.read','job.write'].includes(p)))||
     auth.fineGrained.global?.length||auth.fineGrained.canReadGatedRepos||!/^[a-zA-Z0-9_-]+$/.test(info.name))
    return form('Använd en separat nyckel med enbart Jobs för ditt eget konto. Välj starta och hantera jobb.')
   s.name=info.name
   const check=await call(active())
   if(!check.ok)return form('Kontrollera läsbehörigheten för egna Jobs.')
   await save(s)
   return new Response(null,{status:303,headers:{...headers,Location:'/api/neural/connected'}})
  }
  if(op==='session')return reply(200,s?{name:s.name,until:s.until,id:s.id}:{})
  if(!s)return reply(401,{error:'session'})
  if(op==='disconnect'){
   if(s.id)return reply(409,{error:'active'})
   await save(null);return reply(200,{})
  }
  if(op==='start'){
   if(!runner||s.until-Date.now()<15*60000)return reply(400,{error:'renew'})
   if(s.id||neuralStarts.has(s.name))return reply(409,{error:'active'})
   if((await request.text())!=='confirm-rtx-6000-600')return reply(400,{error:'confirm'})
   neuralStarts.add(s.name)
   try{
    const list=await call(active())
    if(!list.ok)return fail(list)
    if((await list.json()).length)return reply(409,{error:'active'})
    const hw=await call(neuralHost+'/jobs/hardware')
    if(!hw.ok)return fail(hw)
    const gpu=(await hw.json()).find(x=>x.name==='rtx-pro-6000')
    if(!(gpu?.unitCostUSD>0&&gpu.unitLabel==='minute'&&gpu.unitCostUSD<=.046))return reply(409,{error:'price'})
    s.secret=crypto.randomUUID()+crypto.randomUUID()
    const spec={dockerImage:neuralImage,command:['python','-u','-c',runner],arguments:[],flavor:gpu.name,
     labels:{app:'operative315',name:'studio-lhm'},environment:{},secrets:{STUDIO_RUN_KEY:s.secret},
     expose:{ports:[7861],portsPublic:[]},attempts:1,timeoutSeconds:600,schedulingTimeoutSeconds:180}
    const result=await call(neuralHost+'/jobs/'+s.name,'POST',JSON.stringify(spec))
    if(!result.ok)return fail(result)
    const {id}=await result.json()
    if(!/^[a-f0-9]{24}$/i.test(id))return reply(502,{error:'unknown'})
    s.id=id;await save(s);return reply(200,{id})
   }finally{neuralStarts.delete(s.name)}
  }
  if(!s.id||request.headers.get('X-Job-Id')!==s.id)return reply(409,{error:'job'})
  const done=async phase=>{delete s.id;delete s.secret;await save(s);return reply(200,{phase,ended:true})}
  if(op==='cancel'){
   const r=await call(job()+'/cancel','POST')
   if(!r.ok)return fail(r)
   return done('CANCELED')
  }
  if(op==='status'){
   const r=await call(job())
   if(!r.ok)return fail(r)
   const phase=(await r.json()).status?.stage
   if(['COMPLETED','CANCELED','ERROR','DELETED'].includes(phase))return done(phase)
   if(phase!=='RUNNING')return reply(200,{phase:'SCHEDULING'})
   const status=await proxy('status').catch(()=>null)
   if(!status||[404,502,503,504].includes(status.status))return reply(200,{phase:'STARTING'})
   if(!status.ok)return fail(status)
   const {phase:stage,completed,total,model}=await status.json()
   const progress=Number.isInteger(total)&&total>0&&total<=800&&Number.isInteger(completed)&&completed>=0&&completed<=total?{total,completed,model:model===true}:{}
   return reply(200,{phase:/^[A-Z_]{1,28}$/.test(stage)?stage:'STARTING',...progress})
  }
  if(op==='weights'){
   const size=+request.headers.get('Content-Length')
   if(!size||size>64000000)return reply(413,{error:'size'})
   const r=await proxy('weights',await request.arrayBuffer())
   return r.ok?reply(200,{phase:'READY'}):fail(r)
  }
  if(op==='input'){
   const size=+request.headers.get('Content-Length')
   if(!size||size>6000000)return reply(413,{error:'size'})
   const body=await request.text(),data=JSON.parse(body)
   if(body.length>6000000||!(data.reuse===true||/^\/9j\/[a-zA-Z0-9+/=]+$/.test(data.photo)))return reply(400,{error:'input'})
   if('cuts' in data){
    const {cuts,cameras}=data
    if(!Array.isArray(cameras)||!cameras.length||cameras.length>4||new Set(cameras).size!==cameras.length||
       !cameras.every(c=>['left','right','front','head'].includes(c))||!Array.isArray(cuts)||!cuts.length||cuts.length>200||
       !cuts.every(x=>Number.isSafeInteger(x.tick)&&x.tick>=0&&Number.isSafeInteger(x.section)&&x.section>=0&&Array.isArray(x.frames)&&x.frames.length&&x.frames.length<=180&&
       x.frames.every(f=>Array.isArray(f)&&f.length===37&&f.every(v=>Number.isFinite(v)&&Math.abs(v)<=12)))||
       cuts.reduce((n,x)=>n+x.frames.length,0)*cameras.length>18000)return reply(400,{error:'input'})
   }else if(!Array.isArray(data.poses)||!data.poses.length||data.poses.length>180||!data.poses.every(f=>f.body_pose?.length===21))return reply(400,{error:'input'})
   const r=await proxy('input',body)
   return r.ok?reply(200,{phase:'ACCEPTED'}):fail(r)
  }
  if(op==='result'||op==='model'){
   const r=await proxy(op),type=r.headers.get('Content-Type')
   if(!r.ok||!(op==='model'?type==='application/octet-stream':['video/mp4','application/zip'].includes(type)))return fail(r)
   return new Response(r.body,{headers:{...headers,'Content-Type':type}})
  }
  if(op==='finish'){
   const r=await proxy('finish')
   if(!r.ok)return fail(r)
   return done('COMPLETED')
  }
  return reply(404,{error:'route'})
 }catch{return op==='connect'?form('Kunde inte nå Hugging Face. Försök igen.'):reply(502,{error:'network'})}
}
