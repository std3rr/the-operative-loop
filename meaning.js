// Timeline units are seconds. Audio stays in the browser.
const Meaning=(()=>{
 const clock=s=>s.replace(',','.').split(':').reduce((n,x)=>60*n+Number(x),0)
 function parse(input){
  if(input.length>100000)throw Error('size')
  const src=input.replace(/^\uFEFF/,'').replace(/\r/g,'').trim(),lines=[]
  if(src.includes('-->')){
   for(const block of src.split(/\n[ \t]*\n/)){
    const match=block.match(/([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/)
    if(!match)continue
    const text=match[3].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
    if(text)lines.push({text,start:clock(match[1]),end:clock(match[2])})
   }
  }else for(const raw of src.split('\n')){
   const tags=[...raw.matchAll(/\[(\d+:\d\d(?:[.,]\d+)?)\]/g)]
   const text=raw.replace(/\[[^\]]*\]/g,'').trim()
   if(!text)continue
   if(tags.length)for(const m of tags)lines.push({text,start:clock(m[1])})
   else lines.push({text})
  }
  if(!lines.length||lines.length>240)throw Error('size')
  if(lines.some(x=>x.start!=null)){
   lines.sort((a,b)=>a.start-b.start)
   if(lines.some((x,i)=>!Number.isFinite(x.start)||i&&x.start===lines[i-1].start||x.end!=null&&!(x.end>x.start)))throw Error('time')
  }
  return lines
 }
 // Broad mouth shapes for optional HeadAudio matching, not a pronunciation dictionary.
 const groups=['aä','eé','iy','oåö','uü','bmp','sz','θ','dt','fv','kgcq','nl','r','j']
 function shapes(s){
  const hist=groups.map(()=>0)
  for(const c of s.toLowerCase()){
   const i=groups.findIndex(g=>g.includes(c))
   if(i>=0)hist[i]++
  }
  return hist
 }
 function align(lines,samples,rate,stream){
  const hop=Math.max(1,Math.round(rate*.04)),dt=hop/rate,levels=[]
  for(let i=0;i<samples.length;i+=hop){
   let sum=0
   for(let j=i;j<Math.min(samples.length,i+hop);j++)sum+=samples[j]**2
   levels.push(Math.sqrt(sum/hop))
  }
  const sorted=levels.slice().sort((a,b)=>a-b),hi=sorted[Math.floor(sorted.length*.98)]||sorted.at(-1)
  if(!(hi>.00001))throw Error('silence')
  const gate=Math.max(hi*.045,Math.min(hi*.32,sorted[Math.floor(sorted.length*.1)]*2.7))
  const frames=[],hist=[groups.map(()=>0)]
  levels.forEach((v,i)=>{
   if(v<gate||!(levels[i-1]>=gate||levels[i+1]>=gate))return
   const h=hist.at(-1).slice()
   if(stream)for(let k=Math.round(i*dt/.016);k<Math.round((i+1)*dt/.016);k++)if(stream[k]<14)h[stream[k]]++
   hist.push(h);frames.push(i)
  })
  const n=frames.length,m=lines.length
  if(n<m*3)throw Error('silence')
  const weight=lines.map(r=>Math.sqrt(1+r.text.replace(/[^\p{L}\p{N}]/gu,'').length))
  const total=weight.reduce((a,b)=>a+b),path=[]
  let prev=[{j:0,cost:0}],center=0
  for(let i=0;i<m;i++){
   const expect=n*weight[i]/total,goal=shapes(lines[i].text)
   center+=expect
   const radius=Math.min(n,Math.max(32,n/m*2.5,n*.055)),options=[]
   if(i===m-1)options.push({j:n,cut:0})
   else for(let j=Math.max((i+1)*3,Math.floor(center-radius));j<=Math.min(n-3*(m-i-1),center+radius);j++){
    const gap=frames[j]-frames[j-1]-1,valley=Math.min(levels[frames[j-1]],levels[frames[j]])/hi
    const cut=.55*Math.min(1,valley)-Math.min(2.6,.32*gap)+.18*Math.abs(j-center)/radius
    options.push({j,cut})
   }
   const best=options.slice().sort((a,b)=>a.cut-b.cut).slice(0,42)
   for(let k=0;k<32&&options.length;k++)best.push(options[Math.floor(k*options.length/32)])
   const next=[]
   for(const {j,cut} of new Map(best.map(o=>[o.j,o])).values()){
    let cost=Infinity,parent
    for(const p of prev){
     if(j-p.j<3)continue
     let score=p.cost+cut+1.6*Math.log((j-p.j)/expect)**2
     if(stream){
      let dot=0,aa=0,bb=0
      for(let k=0;k<14;k++){
       const v=hist[j][k]-hist[p.j][k]
       dot+=v*goal[k];aa+=v*v;bb+=goal[k]**2
      }
      if(aa*bb)score-=.8*dot/Math.sqrt(aa*bb)
     }
     if(score<cost){cost=score;parent=p}
    }
    if(parent)next.push({j,cost,parent})
   }
   prev=next
  }
  let node=prev[0]
  if(!node)throw Error('silence')
  while(node.parent){
   path.unshift({text:lines[m-path.length-1].text,start:frames[node.parent.j]*dt,end:Math.min(samples.length/rate,(frames[node.j-1]+1)*dt)})
   node=node.parent
  }
  return path
 }
 const rules=[
  [/\b(stop|freeze|still|stanna|stopp|frys)\b/,'lock',1,'curious','Tvärstopp med armarna|Snap the arms into position'],
  [/mouth|sing|hey|voice|lips|throat|munnen|sjung|sång|röst|hej/,'lock',4.6,'curious','Följ rösten med mun och bryn|Follow the voice with lips and brows'],
  [/foot|feet|shoe|floor|down|deep|stamp|fötter|fot|golv|djup/,'stomp',1,'stink','Markera med knä och fot|Accent with knee and foot'],
  [/spin|spun|turn|snurr|vänd/,'turn',1,'neutral','Vrid kroppen på pulsen|Turn to the pulse'],
  [/smil|laugh|happy|sweet|skratt|leende|glad/,'swing',4,'delight','Låt leendet svara|Answer with a smile'],
  [/wrong|angry|growl|dirty|arg|vrål/,'box',3.3,'stink','Spänn käken och skjut fram axeln|Tense the jaw and thrust a shoulder'],
  [/hand|arm|fly|sky|high|up high|hög|himmel|flyg/,'wave',1,'delight','Lyft armen mot tonen|Reach up with the note'],
  [/dance|dancing|dans|sideways|fall|glid|sida/,'swing',1,'neutral','Pendla i sidled|Sway from side to side']
 ]
 function suggest(text,i=0){
  const normalized=text.toLowerCase()
  const [,move,zoom,mood,tip]=rules.find(([re])=>re.test(normalized))||
   (i%2?[null,'wave',3.5,'curious','Svar i närbild|Close-up response']:[null,'lock',1,'neutral','Markera pulsen|Mark the pulse'])
  return {move,zoom,mood,tip}
 }
 return {parse,align,suggest}
})()
if(typeof module!=='undefined')module.exports=Meaning
