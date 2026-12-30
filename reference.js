// Motor peaks describe input cues. They need not be the physical endpoints of a joint.
const Reference=(()=>{
 const parts=['screen-left arm','screen-right arm','head','body lift','sway','torso','screen-left knee','screen-right knee']
 function accents(frames=[]){
  const out=[]
  parts.forEach((label,k)=>{
   const at=i=>frames[i][k+1]
   let last=-1
   for(let i=1;i<frames.length-1;i++){
    const t=frames[i][0],v=at(i)
    if(v>.28&&v>at(i-1)&&v>=at(i+1)&&t-last>.18){
     let low=v
     for(let j=i-1;j>=0&&t-frames[j][0]<.35;j--)low=Math.min(low,at(j))
     if(v-low>=.15){out.push({t,label});last=t}
    }
   }
  })
  return out.sort((a,b)=>a.t-b.t)
 }
 function prompt({duration,frames,markers=[],bpm,observed=[]}){
  const lines=[
   'Use the subject image for identity, clothing and setting. Use the motion video only for movement and timing.',
   'Match the entire '+duration.toFixed(2)+' second performance at its original speed. Preserve the framing and the relative timing of the head, torso, feet and each arm. Keep sudden stops, asymmetry and small accents exactly as performed. Do not smooth out intentional mechanical movement or add gestures, cuts or camera moves.'
  ]
  if(bpm)lines.push('Studio timing grid: '+bpm+' BPM. Follow the actual motion even off the grid.')
  const list=(name,items)=>{
   if(items.length)lines.push(name+': '+items.slice(0,12).map(m=>m.t.toFixed(2)+'s '+m.label).join(', ')+'.')
  }
  list('Priority cues',markers)
  list('Approximate control accents',accents(frames))
  list('Estimated arm lifts',observed)
  return lines.join('\n')
 }
 return {accents,prompt}
})()
if(typeof module!=='undefined')module.exports=Reference
