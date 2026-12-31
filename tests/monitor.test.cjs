const test=require('node:test'),a=require('node:assert/strict')
const Mix=require('../monitor')
const pcm=(...channels)=>({numberOfChannels:channels.length,length:channels[0].length,sampleRate:16000,getChannelData:j=>channels[j]})
const track=ch=>({buf:pcm(Float32Array.from(ch)),on:true})
test('silent stems do not divide the active signal and clipping is bounded',()=>{
 const x=track([0,.6,-.1]),s=track([0,0,0])
 a.deepEqual(Mix.mix([x,s,s,s]).samples,Mix.mix([x]).samples)
 const y=Mix.mix([x,x,x,x]).samples
 a.ok(y[1]>.6&&y[1]<1)
})
test('opposite stereo channels and cancelled stems remain audible',()=>{
 const a1=Float32Array.from([0,.2,-.4]),a2=a1.map(x=>-x)
 a.ok(Mix.mono(pcm(a1,a2))[1]>.1)
 a.ok(Mix.mix([track(a1),track(a2)]).peak>.2)
})
test('rendered PCM includes leading silence, audible samples and correct WAV size',async()=>{
 const x=Mix.mix([track([0,.5,-.4,0])])
 const v=new DataView(await Mix.wav(x).arrayBuffer())
 a.equal(v.byteLength,52);a.equal(v.getUint32(24,true),16000)
 a.equal(v.getInt16(44,true),0);a.ok(v.getInt16(46,true)>10000)
})
test('locates an audible passage past quiet count-in and never invents sound',()=>{
 const levels=new Float32Array(400)
 levels[1]=.003
 levels[205]=.6
 a.equal(Mix.cue({levels,peak:.6}),10.15)
 a.equal(Mix.cue({levels:new Float32Array(40),peak:0}),null)
})
test('actual audio graph output is measured separately from file peaks',()=>{
 const tap=Mix.tap({createAnalyser(){return {getFloatTimeDomainData(b){b.fill(0);b[0]=-.25}}}})
 a.equal(tap.level(),.25)
})
