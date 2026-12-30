const test=require('node:test'),assert=require('node:assert/strict')
const P=require('../perform.js')
test('monotonic grid with collisions, endpoints and bypass',()=>{
 const points=[.39,.41,.92,1.98]
 for(const strength of [0,.5,1]){
 const map=P.tune(points,2,.5,strength)
 assert.equal(map(0),0);assert.equal(map(2),2)
 for(let i=1;i<=200;i++)assert(map(i/100)>map((i-1)/100))
 if(!strength)assert.equal(map(.39),.39)
 }
 assert.equal(P.tune([.39],2,.5,1)(.5),.39)
})
test('silent input stays still, voiced input opens jaw',()=>{
 const a=new Float32Array(32000)
 assert(!P.analyse(a).some(x=>x[0]||x[1]))
 for(let i=0;i<a.length;i++)a[i]=.2*Math.sin(i*Math.PI/80)
 assert(P.analyse(a)[3][0]>.8)
})
test('voice clips keep silence and short tails',()=>{
 assert.deepEqual(P.voicePlan(9,null,0).map(x=>x.duration),[7,2])
 assert.throws(()=>P.voicePlan(3,[],0))
})
test('private voice route defaults off and limits signed requests',async()=>{
 const {lipsAPI}=await import('../lips-api.mjs')
 const env={KLING_USER_ID:'owner',KLING_ACCESS_KEY:'test',KLING_SECRET_KEY:'dummy'}
 const req=data=>new Request('https://local/api/lips',{method:'POST',headers:{Origin:'https://local','X-Studio-Action':'lip-sync','oai-authenticated-user-id':'owner'},body:JSON.stringify(data)})
 assert.equal((await lipsAPI(req({}),{})).status,403)
 assert.equal((await lipsAPI(req({task_id:'../'}),env)).status,400)
 const response=await lipsAPI(req({video_id:'vid'}),env,async(url,o)=>{
  assert.match(url,/identify-face$/);assert.match(o.headers.Authorization,/^Bearer /)
  return Response.json({code:0,data:{session_id:'s',face_data:[{face_id:0}]}})
 })
 assert.deepEqual(await response.json(),{session_id:'s',faces:['0']})
})
