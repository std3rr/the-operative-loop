const test=require('node:test'),assert=require('node:assert/strict')
const {shareRecording}=require('../video-save.js')
const file=new File(['video'],'clip.mp4',{type:'video/mp4'})
test('share the actual file in the tap handler',async()=>{
 let called=false
 const task=shareRecording({canShare:()=>true,share({files}){called=true;assert.equal(files[0],file)}},file)
 assert.ok(called);assert.equal(await task,'shared')
})
test('unavailable, rejected and cancelled share keep the preview',async()=>{
 for(const nav of [{},{share(){throw Error()}},{canShare(){return false},share(){throw Error()}}])
  assert.equal(await shareRecording(nav,file),'fallback')
 assert.equal(await shareRecording({share(){throw new DOMException('cancel','AbortError')}},file),'cancel')
})
