// Run once with @napi-rs/canvas. The three linear channels encode
// the vane's colour variation and a pair of directional micro-slopes.
const {createCanvas}=require('@napi-rs/canvas')
const path=require('node:path')
const fs=require('node:fs')
const w=512,h=768,ctx=createCanvas(w,h).getContext('2d')
const pic=ctx.createImageData(w,h),data=pic.data,relief=new Float32Array(w*h)
let seed=433350
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {sin,cos,abs,exp,max,min}=Math
const rays=Array.from({length:350},()=>random())
for(let i=0;i<h;i++)for(let j=0;j<w;j++){
  const y=1-i/h,x=2*(j/w-.5)+.011*sin(y*6.28)
  const a=abs(x),r=w*i+j
  const t=130*(y-(.221+.171*y)*a-.173*a*a+.012*sin(y*7+a*3))+112+(x>0?0:24)
  const k=t|0,b=rays[k],f=t-k
  const catchLight=sin(f*6.2832)*.5+.5
  const damage=(b>.953?1:0)*max(0,a+b*.6-.95)
  const ridge=exp(-((x*68/(1.59-.79*y))**2))
  const furrow=exp(-((x*25)**2))
  const grain=random()-.5
  // Group fine barbs into larger tufts so their grain survives the
  // transition from a close portrait to the first few mip levels.
  const tufts=rays[k>>3]-.5
  const barbs=(catchLight-.5)*.37+(b-.5)*.47+.12*sin(t*.75)+.78*tufts+.15*sin(t*.93)
  const base=.57-.096*(1-y)**3+.094*max(0,1-abs(y-.96)*36)
  const color=base+.217*barbs+.127*grain-.41*damage+.264*ridge-.101*furrow
  relief[r]=.43*barbs+.12*grain+.64*ridge-.09*furrow-.53*damage
  data[4*r]=color*255
  data[4*r+3]=255
}
for(let i=0;i<h;i++)for(let j=0;j<w;j++){
  const p=i*w+j
  data[p*4+1]=128+(relief[p+1]-relief[p-1])*242||128
  data[p*4+2]=128+(relief[p+w]-relief[p-w])*242||128
}
ctx.putImageData(pic,0,0)
fs.writeFileSync(path.join(__dirname,'../dist/assets/pigeon_vane.webp'),ctx.canvas.toBuffer('image/webp',97))
