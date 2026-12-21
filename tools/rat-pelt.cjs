#!/usr/bin/env node
// Offline hair lay for the brown rat. Node and @napi-rs/canvas only.
// Both textures share one coat, down to each guard hair and its relief.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const out=path.resolve(process.argv[2]||path.join(__dirname,'../dist/assets'))
const {abs,min,max,floor,sin,cos,exp,sqrt}=Math
const S=1024,L=S*S,mask=S-1,tau=Math.PI*2
const field=()=>new Float32Array(L)
const r=field(),g=field(),b=field(),h=field(),flow=field(),skin=field()
const mix=(a,b,t)=>a+t*(b-a)
const clamp=x=>min(1,max(0,x))
const smooth=x=>x*x*(3-2*x)
const fade=(a,b,t)=>smooth(clamp((t-a)/(b-a)))
let seed=1160376
const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const gauss=()=>random()+random()+random()-1.5
function noise(nx,ny){
  const value=Float32Array.from({length:(nx+1)*ny},()=>gauss())
  const data=field()
  for(let y=0;y<S;y++){
    const v=y*ny/S,j=floor(v),t=smooth(v-j),top=j*(nx+1),bot=((j+1)%ny)*(nx+1)
    for(let x=0;x<S;x++){
      const u=x*nx/S,i=floor(u),s=smooth(u-i)
      data[y*S+x]=mix(mix(value[top+i],value[top+i+1],s),mix(value[bot+i],value[bot+i+1],s),t)
    }
  }
  return data
}
const wool=noise(12,19),grey=noise(9,10),grain=noise(31,75)
const clumps=noise(11,33),curl=noise(36,94)
const bell=(x,y)=>exp(-(x*x+y*y))
for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const i=y*S+x,u=x/S,v=y/S-.5,w=abs(v)
  const cheek=fade(.65,.89,u),muzzle=fade(.875,.97,u)
  // Eumelanin is strongest along the spine, with a progressively more
  // visible buff undercoat at the throat and along the lower flanks.
  const line=w+.021*wool[i]+.009*grain[i]-.01*sin(18*u)
  const p=fade(.014,.35,line)*.86+.14*fade(.32,.69,u)
  const bib=fade(.29-.055*cheek,.423-.056*cheek,line)
  const eye=bell((u-.822)/.034,(w-.198)/.072)
  const ear=bell((u-.708)/.029,(w-.125)/.042)
  const orb=fade(.39,.88,eye),rim=fade(.45,.86,ear)
  const whiskers=bell((u-.922)/.026,(w-.262)/.067)
  const bare=skin[i]=max(orb,rim*.61,fade(.924,.998,u))
  const speck=gauss(),patch=grey[i]*(1-bib),warm=clumps[i]*(1-bib)
  const lum=14*wool[i]+8*grain[i]+13*speck-23*eye-10*ear-7*whiskers
  const red=mix(77+45*p,173,bib)+6*patch+15*warm+lum
  const green=mix(61+30*p,151,bib)+10*patch+6*warm+lum
  const blue=mix(50+19*p,127,bib)+13*patch-3*warm+lum
  r[i]=mix(red,165-100*orb+14*speck,bare)
  g[i]=mix(green,113-68*orb+13*speck,bare)
  b[i]=mix(blue,101-57*orb+12*speck,bare)
  h[i]=speck*.10+grain[i]*.24+clumps[i]*.45+.32*wool[i]
  // Lie changes over the shoulder and haunch. The brow parts the hair
  // into two streams curving around the eye and down over the cheek.
  const side=Math.sign(v),lift=sin(tau*v)
  const flank=.29+.28*bell((u-.18)/.136,0)-.19*bell((u-.38)/.11,0)+.21*bell((u-.56)/.107,0)
  const brow=side*(w-.194)*13*bell((u-.838)/.075,(w-.195)/.098)
  flow[i]=flank*lift+.41*muzzle*lift+brow+.34*clumps[i]+.19*wool[i]+.103*curl[i]
}

// Keep an immutable undercoat. Adjacent follicles inherit its tone,
// but a single shaft includes a dark root, buff band and tapered tip.
const rr=r.slice(),gg=g.slice(),bb=b.slice()
function hairs(count,guard){
  for(let n=0;n<count;n++){
    const x=random()*(S+4),y=random()*S,j=(floor(y)&mask)*S+min(mask,floor(x))
    if(random()<skin[j])continue
    const u=x/S,belly=fade(.27,.48,abs(y/S-.5))
    const short=max(fade(.66,.89,u),fade(.112,0,u))
    const length=(guard?49:28)*(.58+.74*random())*(1-.56*short)*(1-.23*belly)*(1-.82*skin[j])
    const width=(guard?1.04:.87)*(.78+.41*random())*(1+.2*short)
    const kink=gauss()*.33,drift=gauss()*(guard?.255:.18)
    const crease=gauss()*.15
    const grey=guard&&random()<.104
    const offset=gauss()*(guard?74:47)+(grey?53:0)-5
    const warm=(1-belly)*(grey?-32:gauss()*22)
    const red=rr[j]+offset+warm,green=gg[j]+offset+warm*.31,blue=bb[j]+offset-warm*.22
    const bleach=(1-belly*.45)*(guard?44:28)*random(),place=.52+.27*random()
    const raised=.21+random()*.33+(guard?.2:0)
    const steps=Math.ceil(length*1.24),stride=length/steps
    let a=x,d=y,angle=flow[j]+drift
    for(let k=0;k<=steps;k++){
      if(a<0)break
      const t=k/steps,f=(floor(d)&mask)*S+min(mask,floor(a))
      const comb=flow[f]+drift+kink*(t-.38)+crease*sin(t*7.3)
      angle=mix(angle,comb,.26)
      const band=fade(place-.31,place,t)*(1-fade(place,place+.19,t))
      const tip=fade(.82,1,t),tone=bleach*band-(1-t)*(guard?24:17)-18*tip
      const q=.8*width*(1-.47*tip)
      const opacity=(guard?.935:.72)*(1-.64*tip)*(.46+.54*fade(0,.085,t))
      const xx=floor(a),yy=floor(d)
      for(let py=yy;py<=yy+1;py++)for(let px=xx;px<=xx+1;px++){
        if(px>=S)continue
        const i=(py&mask)*S+px,dx=px-a,dy=py-d
        const cover=opacity*clamp((q+.29-sqrt(dx*dx+dy*dy))/.85)
        r[i]=mix(r[i],red+tone,cover)
        g[i]=mix(g[i],green+tone*.86,cover)
        b[i]=mix(b[i],blue+tone*.62,cover)
        h[i]+=raised*cover*(1-.41*tip)
      }
      a-=stride*cos(angle)
      d+=stride*sin(angle)
    }
  }
}
hairs(163000,false)
hairs(30400,true)

// The whisker pads are shorter and sparser than the cheek fur. The dark
// stipples follow three offset rows on each side of the muzzle.
for(let side of [-1,1])for(let row=0;row<3;row++)for(let x=0;x<5;x++){
  const u=.963-row*.004-.012*x+.004*random()
  const w=.206+.034*row+.005*x+.013*random()
  const cy=(.5+w*side)*S,cx=u*S
  for(let y=floor(cy)-10;y<=cy+10;y++)for(let j=floor(cx)-5;j<=cx+5;j++){
    const weight=bell((j-cx)/1.88,(y-cy)/4.1)
    const i=y*S+j
    r[i]*=1-.43*weight
    g[i]*=1-.50*weight
    b[i]*=1-.50*weight
    h[i]-=weight*2.8
  }
}

function save(name,size,quality,texel){
  const image=createCanvas(size,size),ctx=image.getContext('2d')
  const buf=ctx.createImageData(size,size),a=buf.data
  for(let i=0;i<size*size;i++){
    const offset=4*i
    texel(i,offset,a)
    a[offset+3]=255
  }
  ctx.putImageData(buf,0,0)
  const bytes=image.toBuffer('image/webp',quality)
  fs.writeFileSync(path.join(out,'rat_agouti'+name+'.webp'),bytes)
  console.log(name||'colour',bytes.length,'bytes')
}
save('',S,84,(i,j,a)=>{
  a[j]=r[i];a[j+1]=g[i];a[j+2]=b[i]
})
// A normal represents a tuft. Prefilter the relief before differencing
// in tangent space to suppress shimmer from submillimetre fibres.
const N=S>>1,T=N*N,low=new Float32Array(T)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const j=2*y*S+2*x
  low[y*N+x]=(h[j]+h[j+1]+h[j+S]+h[j+S+1])*.25
}
save('_n',N,85,(i,j,a)=>{
  // Texture V runs up the mesh. Image rows increase down the page.
  const dx=(low[i%N===0?i:i-1]-low[i%N===N-1?i:i+1])*.19
  const dy=(low[(i+N)%T]-low[(i+T-N)%T])*.19
  const scale=127/sqrt(dx*dx+dy*dy+1)
  a[j]=128+dx*scale;a[j+1]=128+dy*scale;a[j+2]=128+scale
})
