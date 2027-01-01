const test=require('node:test'),a=require('node:assert/strict')
const {group,segment}=require('../director318.js')
const rows=[{start:0},{start:8}]
const parts=[{section:1,tick:120,frames:120,file:'b.mp4',camera:'head'},{section:1,tick:0,frames:120,file:'a.mp4',camera:'head'}]
test('Out of order cuts follow the song, including the exact seam and reverse seeks',()=>{
 const list=group(parts,'head',rows,12).get(0)
 a.equal(segment(list,4).file,'b.mp4')
 a.equal(segment(list,3.98).file,'a.mp4')
 a.equal(segment(list,-1).file,'a.mp4')
})
test('No accidental relinking of a different layout, incomplete pass or missing camera',()=>{
 for(const bad of [parts.slice(1),[...parts,...parts],parts.map(x=>({...x,tick:x.tick+1}))])a.throws(()=>group(bad,'head',rows,12))
 a.throws(()=>group(parts,'front',rows,12))
})
