const test=require('node:test'),assert=require('node:assert/strict')
const {visualUV,visualStep,visualStates,visualPrompt,visualName}=require('../visual.js')
test('letterboxed portrait uses source coordinates, ignores margins',()=>{
 const box={left:10,top:15,width:400,height:300}
 assert.deepEqual(visualUV(box,.5,210,165),[.5,.5])
 assert.equal(visualUV(box,.5,40,30),null)
 assert.deepEqual(visualUV(box,2,210,65),[.5,0])
})
test('clip scrubs to both ends without overflow and reverses with sound',()=>{
 assert.deepEqual(visualStep(0),[0,1,0])
 assert.deepEqual(visualStep(.5),[7,8,.5])
 assert.deepEqual(visualStep(1),[15,15,0])
 assert.deepEqual(visualStep(-1),visualStep(0))
})
test('preview changes one independent value and leaves audio intact',()=>{
 const m=[.2,.7,.1]
 assert.deepEqual(visualStates(m,1,0),[.2,0,.1])
 assert.deepEqual(visualStates(m,1,null),[.2,.7,.1])
 assert.equal(m[1],.7)
})
test('custom labels stay text and each endpoint has its own direction',()=>{
 assert.equal(visualName('<x>|Y'),'x Y')
 const f={name:'Moon',x:.4,y:.32,rx:.12,ry:.2,notes:['ice','fire']}
 assert.match(visualPrompt(f,1),/fire/)
 assert.doesNotMatch(visualPrompt(f,0),/fire/)
})
test('endpoint generation checks viewer, secret, origin and sends one image',async()=>{
 const {visualAPI}=await import('../visual-api.mjs')
 const url='https://example.test/api/visual'
 const headers={'oai-authenticated-user-id':'test','Origin':'https://example.test','X-Studio-Action':'generate-endpoint','Content-Length':'512'}
 const env={OPENAI_API_KEY:'fake-for-test'}
 assert.equal((await visualAPI(new Request(url),env)).status,401)
 assert.equal((await visualAPI(new Request(url,{headers}),{})).status,503)
 const form=new FormData();form.set('image',new Blob(['fake'],{type:'image/jpeg'}),'input.jpg');form.set('prompt','Smile')
 const req=(h=headers)=>new Request(url,{method:'POST',headers:h,body:form})
 assert.equal((await visualAPI(req({...headers,Origin:'https://other.example'}),env)).status,403)
 let count=0
 const stub=async(url,{body})=>{
  count++;assert.equal(body.get('prompt'),'Smile');assert.equal(body.get('n'),'1')
  return Response.json({data:[{b64_json:'YQ=='}]})
 }
 const result=await visualAPI(req(),env,stub)
 assert.deepEqual(await result.json(),{image:'YQ=='})
 assert.equal((await visualAPI(req(),env,stub)).status,429)
 assert.equal(count,1)
})
