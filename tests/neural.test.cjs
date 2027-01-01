const test=require('node:test'),a=require('node:assert/strict')
const env={NEURAL_SESSION_KEY:'ab'.repeat(32)},root='https://studio.example',token='hf_'+'a'.repeat(35)
const req=(op,body,cookie='',user='owner')=>new Request(root+'/api/neural/'+op,{method:body?'POST':'GET',body,headers:{'oai-authenticated-user-id':user,Origin:root,Cookie:cookie,'X-Studio-Action':'neural'}})
test('Neural Engine has no anonymous, cross-site, or plaintext credential path',async()=>{
 const {neuralAPI:api}=await import('../neural-api.mjs')
 a.equal((await api(req('connect',null,'',''),env)).status,401)
 const r=req('start','{}');r.headers.set('Origin','https://other.invalid')
 a.equal((await api(r,env)).status,403)
 a.equal((await api(req('start','{}'),env)).status,401)
})
test('HF connection, explicit paid action, private input, result and shutdown stay separated',async()=>{
 const {neuralAPI:api}=await import('../neural-api.mjs')
 const id='1'.repeat(24),calls=[]
 let price=.045833,scope='job.write'
 const send=async(url,o)=>{
  calls.push([url,o])
  if(url.endsWith('whoami-v2'))return Response.json({name:'artist',auth:{accessToken:{role:'fineGrained',fineGrained:{scoped:[{entity:{type:'user',name:'artist'},permissions:['job.read',scope]}]}}}})
  if(url.includes('?label'))return Response.json([])
  if(url.endsWith('hardware'))return Response.json([{name:'rtx-pro-6000',unitLabel:'minute',unitCostUSD:price}])
  if(url.endsWith('/artist'))return Response.json({id})
  if(url.endsWith('/'+id))return Response.json({status:{stage:'RUNNING'}})
  if(url.endsWith('/result'))return new Response('mp4',{headers:{'Content-Type':'video/mp4'}})
  return Response.json({phase:'READY'})
 }
 const call=(op,body,c='',u='owner')=>{
  const r=req(op,body,c,u)
  if(body)r.headers.set('Content-Length',String(body.length))
  r.headers.set('X-Job-Id',id)
  return api(r,env,send,'print(1)')
 }
 scope='repo.write'
 a.equal((await call('connect','token='+token)).headers.has('set-cookie'),false)
 scope='job.write'
 const login=await call('connect','token='+token)
 a.equal(login.status,303)
 a.equal(login.headers.get('location'),'/api/neural/connected')
 const sealed=login.headers.get('set-cookie')
 a.match(sealed,/HttpOnly; Secure; SameSite=Strict/)
 a.ok(!sealed.includes(token))
 const cookie=sealed.split(';')[0],ok='confirm-rtx-6000-600'
 const receipt=await (await api(req('connected',null,cookie),env,send)).text()
 a.match(receipt,/Stäng den här fliken/)
 a.ok(!receipt.includes(token)&&!receipt.includes('memory.html'))
 a.equal((await call('start',ok,cookie,'another')).status,401)
 a.equal((await call('start',ok,cookie.replace(/=./,'=!'))).status,401)
 a.equal((await call('start','{}',cookie)).status,400)
 price=1;a.equal((await call('start',ok,cookie)).status,409)
 a.ok(!calls.some(([,o])=>o.method==='POST'))
 price=.045833
 const r=await call('start',ok,cookie)
 const spec=JSON.parse(calls.at(-1)[1].body)
 a.equal(spec.timeoutSeconds,600);a.equal(spec.attempts,1);a.deepEqual(spec.expose.portsPublic,[])
 a.ok(!JSON.stringify(spec).includes(token))
 const jobCookie=r.headers.get('set-cookie').split(';')[0]
 a.equal((await call('start',ok,jobCookie)).status,409)
 a.equal((await (await call('status','{}',jobCookie)).json()).phase,'READY')
 a.equal((await call('input',JSON.stringify({photo:'/9j/AAAA',poses:[{body_pose:Array(21)}]}),jobCookie)).status,200)
 a.equal(calls.at(-1)[0],'https://'+id+'--7861.hf.jobs/input')
 a.equal(calls.at(-1)[1].headers['X-Run-Key'],spec.secrets.STUDIO_RUN_KEY)
 const batch={reuse:true,cameras:['front','head'],cuts:[{tick:0,section:2,frames:[Array(37).fill(0)]}]}
 a.equal((await call('input',JSON.stringify(batch),jobCookie)).status,200)
 a.equal((await call('input',JSON.stringify({...batch,cameras:['front','front']}),jobCookie)).status,400)
 a.equal((await call('weights','sample',jobCookie,'another')).status,401)
 a.equal((await call('model','{}',jobCookie,'another')).status,401)
 a.equal(await (await call('result','{}',jobCookie)).text(),'mp4')
 a.equal((await (await call('finish','{}',jobCookie)).json()).ended,true)
 a.equal((await (await call('cancel','{}',jobCookie)).json()).phase,'CANCELED')
})
test('connection forms keep the same-origin signal and validate private-browser submissions',async()=>{
 const {neuralAPI:api}=await import('../neural-api.mjs')
 const page=await api(req('connect'),env)
 a.equal(page.headers.get('Referrer-Policy'),'same-origin')
 const proof=(await page.text()).match(/name="proof" value="([^"]+)"/)[1]
 let calls=0
 const send=async url=>{
  calls++
  return Response.json(url.endsWith('whoami-v2')?{name:'artist',auth:{accessToken:{role:'fineGrained',fineGrained:{scoped:[{entity:{type:'user',name:'artist'},permissions:['job.write']}]}}}}:[])
 }
 const post=(origin,site,p=proof,user='owner',op='connect')=>{
  const r=req(op,new URLSearchParams({proof:p,token}).toString(),'',user)
  if(origin)r.headers.set('Origin',origin);else r.headers.delete('Origin')
  r.headers.set('Sec-Fetch-Site',site)
  return api(r,env,send)
 }
 for(const args of [['null','cross-site'],['https://evil.invalid','same-origin'],['null','same-origin','bad'],[null,'same-origin',proof,'other'],['null','same-origin',proof,'owner','start']]){
  a.equal((await post(...args)).status,403)
 }
 a.equal(calls,0)
 for(const origin of ['null',null])a.equal((await post(origin,'same-origin')).status,303)
 a.equal(calls,4)
})
test('a late HF terminal state preserves the render failure and the job link',async()=>{
 const nodes={},queue=[],responses=[{name:'tester',id:'abc'},{phase:'ERROR_ANIMATE_OOM'},{phase:'ERROR',ended:true}]
 const get=k=>nodes[k]??={}
 require('node:vm').runInNewContext(require('node:fs').readFileSync('jobs-ui.js','utf8')+';Neural(get,s=>s.split("|")[0])',
 {get,clearTimeout(){},setTimeout:f=>queue.push(f),fetch:async()=>({ok:true,json:async()=>responses.shift()})})
 await get('hfCheck').onclick()
 await new Promise(resolve=>setImmediate(resolve))
 await queue.shift()()
 a.match(get('hfState').textContent,/ERROR_ANIMATE_OOM/)
 a.match(get('hfJobs').href,/tester\/abc$/)
 a.equal(get('hfStart').disabled,true)
 a.equal(queue.length,0)
})
test('connect leaves the studio tab intact and refreshes only the session on return',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),nodes={},events={},calls=[]
 const link=fs.readFileSync('memory.html','utf8').match(/<a [^>]+id="hfConnect"[^>]*>/)[0]
 a.match(link,/target="_blank"/)
 a.match(link,/rel="noopener/)
 const get=k=>nodes[k]??={}
 vm.runInNewContext(fs.readFileSync('jobs-ui.js','utf8')+';Neural(get,s=>s.split("|")[0])',
 {get,clearTimeout,document:{hidden:false,addEventListener:(k,f)=>events[k]=f},
 fetch:async url=>{calls.push(url);return {ok:true,json:async()=>({name:'artist'})}}})
 get('hfPanel').open=true
 get('hfConnect').onclick()
 await events.visibilitychange()
 a.deepEqual(calls,['/api/neural/session'])
 a.equal(get('hfName').textContent,'@artist')
 a.equal(get('hfStart').disabled,true)
})
