// Fixed 10 ms control frames. No renderer or playback state.
function trace(x,rate){
 const n=Math.ceil(x.length*100/rate),out=Array.from({length:6},()=>new Float32Array(n))
 const k=[150,550,3000].map(f=>1-Math.exp(-2*Math.PI*f/rate))
 let a=0,b=0,c=0,d=0,e=0,f=0
 for(let j=0,i=0;j<n;j++){
  const end=Math.min(x.length,Math.floor((j+1)*rate/100)), m=end-i
  let sum=0,l=0,h=0,u=0,v=0
  for(;i<end;i++){
   const z=x[i];a+=(z-a)*k[0];b+=(a-b)*k[0];c+=(z-c)*k[1];d+=(c-d)*k[1];e+=(z-e)*k[2];f+=(e-f)*k[2]
   sum+=z*z;l+=b*b;h+=(d-b)**2;u+=(f-d)**2;v+=(z-e)**2
  }
  ;[sum,l,h,u,v].forEach((s,t)=>out[t][j]=Math.sqrt(s/m))
 }
 for(let t=0;t<5;t++){
  const arr=out[t],sorted=arr.slice().sort(), peak=Math.max(.012,t?out[0].reduce((a,b)=>Math.max(a,b),0)*.06:0,sorted[Math.floor(.99*n)])
  for(let j=n-1;j>=0;j--){
   arr[j]=Math.min(1,arr[j]/peak)
   out[5][j]=Math.min(1,out[5][j]+Math.max(0,arr[j]-(arr[j-3]||0)/peak)*.6)
  }
 }
 return out
}
function plan(x,period,lead){
 const expect=new Float32Array(x.length),error=expect.slice()
 for(let i=period*3;i<x.length;i++){
  const a=x[i-period],b=x[i-2*period],c=x[i-3*period]
  const guess=Math.min(a,b,c)*.65+(a+b+c)*.35/3
  expect[i-lead]=guess
  error[i]=Math.abs(x[i]-guess)
 }
 return {expect,error}
}
// Original percussion calibration loop. One expected low pulse is absent at 7.5 s.
function demo(rate){
 let x=new Float32Array(rate*12),seed=1
 for(let i=0;i<x.length;i++){
  const t=i/rate,j=Math.floor(t*2),q=t%.5,r=t%.25
  const noise=2*((seed=seed*16807%2147483647)/2147483647)-1
  const kick=j===15?0:.72*Math.sin(6.283*(53*q+1.6*(1-Math.exp(-35*q))))*Math.exp(-14*q)
  const hat=j===15?0:noise*Math.exp(-105*r)*(r===q?.09:.26)
  const snare=j%2&&j!==15?noise*.28*Math.exp(-24*q):0
  x[i]=kick+hat+snare
 }
 return x
}
if(typeof module!=='undefined')module.exports={trace,plan,demo}
function response(x,p,i,mode,lead,memory){
 let v=0
 for(let j=0;j<=memory && j<=i;j++){
  const k=i-j
  let y=x[k]||0
  if(mode===1)y=Math.max(y,.77*(p.expect[k]||0))
  if(mode===2)y=Math.max(y,.77*(x[k+lead]||0))
  v=Math.max(v,y*(1-j/(memory+1))**2)
 }
 return v
}
if(typeof module!=='undefined')module.exports.response=response
