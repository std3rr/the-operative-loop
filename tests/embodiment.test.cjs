const test=require('node:test'),assert=require('node:assert/strict')
const {learnGesture,forecastGesture}=require('../embodiment.js')
test('learns a periodic gesture on the first half, predicts 150 ms ahead on unseen cycles',()=>{
 const audio=Array.from({length:5},(_,k)=>Float32Array.from({length:1000},(_,i)=>k?0:.5+.45*Math.sin(i*Math.PI/30)))
 const samples=Array.from({length:360},(_,i)=>[i+100,audio[0][i+100]])
 const weights=learnGesture(audio,samples,15)
 const result=forecastGesture(audio,weights)
 const error=Array.from({length:360},(_,i)=>Math.abs(result[500+i]-audio[0][515+i]))
 assert.ok(error.reduce((s,x)=>s+x,0)/error.length<.05)
 audio[0].fill(0,700)
 const changed=forecastGesture(audio,weights)
 assert.deepEqual(result.slice(0,701),changed.slice(0,701))
 assert.notEqual(changed[805],result[805])
})
test('silent example has a finite bounded prediction',()=>{
 const x=Array.from({length:5},()=>new Float32Array(400))
 const samples=Array.from({length:200},(_,i)=>[i+50,.4])
 assert.ok(forecastGesture(x,learnGesture(x,samples,0)).every(y=>Math.abs(y-.4)<.001))
})
test('video FX follows the audio clock across playback, loop and pause',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 let plays=0,pauses=0
 const video={currentTime:0,duration:3,play(){plays++;return Promise.resolve()},pause(){pauses++}}
 const sandbox={$:()=>video,style:8,playing:true}
 vm.createContext(sandbox)
 vm.runInContext(fs.readFileSync(require.resolve('../footage.js'),'utf8')+'\nfilmReady=true;syncFilm(4.5);syncFilm(4.52)',sandbox)
 assert.equal(plays,1);assert.equal(video.currentTime,1.5)
 vm.runInContext('syncFilm(6.5);pauseFilm()',sandbox)
 assert.equal(video.currentTime,.5);assert.equal(pauses,1)
})
