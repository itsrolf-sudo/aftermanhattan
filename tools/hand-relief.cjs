#!/usr/bin/env node
// Bake at 4 samples / mm, downfilter once before building the mip chain.
// The coordinates are the unflexed patterns of anatomy.js, in mm. Each
// half is a different finish on the same rig. No runtime canvas work.
'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {abs,sin,cos,exp,max,min,hypot,PI,round}=Math
let seed=71068
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const bell=x=>exp(-x*x)
const n=1024,S=4,h=new Float32Array(n*n),tone=h.slice(),id=h.slice()
const fingers=[[-30,91,39,23,20,20.8],[-9,95,43,26,21,21.1],[11.5,90,40,25,20,19.9],[30,81,32,18,17,17.4],[-58,38,31,29,22,24]]
const index=(u,v)=>v*n+u
// Bone contours and their neighbouring valleys. The blush channel runs
// cool over superficial veins, warm around the knuckles and nail folds.
for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const i=index(u,v),gear=u>=512,x=(u%512+.5)/S-76,y=196-(v+.5)/S
  const noise=random()-.5,jitter=.13*noise+.08*sin(.9*x+.3*y)+.2*cos(.54*x-.2*y)
  let a=.75+.012*noise,d=.022*noise,m=gear?.31:.57
  if(!gear){
    const back=smooth((89-y)/27)*smooth((x+44)/10)
    for(const [x0,y0,A,B,C,width] of fingers){
      const X=x-x0,Y=y-y0
      if(abs(X)>25)continue
      if(x0!==-58){
        const r=x-x0*(.55+.45*smooth((y-4)/81))+sin(.064*y+x0)*.48
        const strain=back*smooth((y+19+14*sin(x0))/44)*smooth((82-y)/16)
        const tendon=bell(r/(2.9+.56*cos(x0)))*strain,valley=bell((abs(r)-5.5)/3.4)*strain
        d+=.84*tendon-.134*valley
        a+=.048*tendon-.048*valley
      }
      if(Y< -22)continue
      const s=X/(width*.49)
      for(const joint of [0,A,A+B]){
        const J=Y-joint+(joint===0?3.2:0),scale=joint===0?1:joint===A?.82:.69
        const w=bell(s/scale),bend=sin(x0+joint)
        const head=bell(J/(9*scale))*w
        const hollow=bell((abs(s)-scale)/.45)*bell((J+6)/10)
        // The lateral ligaments pick up a warmer flush around the paler
        // summit of each joint. Keep the web soft where fingers meet.
        const crest=bell(J/(5*scale))*bell((s-.13*bend)/(.57*scale))
        a+=.028*head+.059*crest-.067*hollow
        d+=.46*head+.19*crest
        m+=.38*head-.19*crest+.078*hollow
        for(let f=-2;f<=2;f++){
          const curve=J-(2.08*f+.54*sin(f+x0+joint))*scale+jitter+(.72+.57*f)*s*s+.39*sin(s*4+f)+.58*bend*s
          const taper=bell((s-.19*cos(f+x0+joint))/(.76*scale))*(.78-.16*abs(f))
          const groove=bell(curve/(f===0?.58:.39))*taper
          const lip=bell((curve+.78)/.61)*taper
          d+=.11*lip-.37*groove
          a+=.083*lip-.37*groove
        }
      }
      // Paired nail folds around a pale, arched cuticle.
      const L=A+B+C,Y0=L-Y,fold=Y0-(14.6-3.45*s*s)*(x0===-58?1.09:x0===30?.86:1)
      const cut=(bell(fold/.61)*bell(s/.63)+bell((abs(s)-.58)/.081)*bell((Y0-8)/5))
      a-=.28*cut;d-=.32*cut;m+=.16*cut
    }
    // Broad, shallow folds over each metacarpal head with a few
    // oblique branches. Finger creases part around the lateral fold,
    // while the flexor retinaculum carries a pair of long wrist lines.
    const bend=y-68-.091*x+.014*x*x
    const transverse=bell(bend/1.03)*bell((x-8)/26)
    const root=bell((y-6-.17*x+.003*x*x+.65*sin(x*.18))/1.18)*bell((x-6)/23)
    const radial=bell((x+30-.007*(y-23)*(y-23)+jitter)/1.35)*bell((y-16)/19)
    d-=.074*transverse+.15*root+.13*radial
    a-=.044*transverse+.062*root+.068*radial
    // A small crescent of old scar tissue across the index metacarpal.
    // Cooler and smoother through the centre, with two interrupted edges.
    const line=y-51+.69*(x+21)+.054*(x+21)*(x+21)+jitter
    const run=bell((x+21)/6.8)*(.89+.11*sin(4.8*x))
    const healed=bell(line/.87)*run,margin=bell((abs(line)-1.51)/.39)*run
    m+=.102*margin-.051*healed
    a+=.188*healed-.09*margin
    d+=.217*healed-.104*margin
    const carpal=bell((y+2+.116*x+jitter)/1.07)+.48*bell((y+6+.122*x+jitter)/.84)
    a-=.074*carpal;d-=.24*carpal
    for(const [cx,cy,r] of [[-24,-18,1.12],[5,52,.82],[22,25,.66],[24,23,.46],[-8,11,.39],[12,-31,1.06]]){
      const p=bell((x-cx)/r)*bell((y-cy)/(.81*r))
      a-=.28*p;m+=.126*p
    }
  }else{
    // Waxed canvas with articulated, double-stitched goatskin overlays.
    const curl=.98*sin(.16*x)+.44*sin(.29*x+.16*y)
    const seam=(r,along,stitch=true)=>{
      const ridge=bell((r-1.15)/1.19),trough=bell(r/.73)
      const spacing=1.84*along+.17*sin(along*.41)
      const thread=stitch?bell((r-2.26-.09*sin(spacing))/.58)*smooth(.98+1.68*cos(spacing)):0
      const hole=stitch?bell((r-2.26)/.68)*smooth(-.81-1.69*cos(spacing)):0
      d+=.46*ridge-.74*trough+.53*thread-.46*hole
      a+=.093*ridge-.41*trough+.46*thread-.34*hole
      m+=.18*thread
    }
    const wrist=y+10+.09*x+.54*curl
    if(wrist<0)m=.16
    if(wrist> -22&&wrist<0)m=.26
    if(wrist< -17&&wrist> -20)m=.94
    seam(-wrist,x);seam(22+wrist,x)
    if(wrist< -23){d+=.22*cos(x*4);a+=.11*cos(x*4)}
    const patch=30-abs(x+.10*(y-37))-max(0,abs(y-39)-22)*.63
    if(x> -46&&y>2&&y<72){
      const signed=min(patch,y-12-.1*x,68-y-.18*x)
      if(signed>0)m=.665
      seam(signed,patch<4?y:x)
      if(signed>3){
        const pinch=y-28+2.36*sin(.126*x)+.18*x+1.2*curl
        const wrinkle=bell(pinch/1.94)+.57*bell((pinch-4.52+.11*x)/1.09)*bell((x-12)/17)
        d+=.29*bell((pinch+3.6)/2.8)-.64*wrinkle
        a+=.048*bell((pinch+3.6)/2.8)-.133*wrinkle
        // Reinforcement ribs pressed into the leather.
        for(const c of [-17,-5,7,19]){
          const r=(x-c+.13*(y-42)),w=bell((y-47+.18*x)/13)
          d+=.92*w*bell(r/3.72)
          a+=w*(.123*bell(r/2.56)-.17*bell((abs(r)-4.9)/1.21))
        }
      }
    }
    for(const [cx,cy,A,B,C,width] of fingers){
      const U=x-cx,V=y-cy
      if(abs(U)>width*.49||V< -15)continue
      const rim=width*.387-abs(U)-max(0,V-5)*.024
      const knuckle=min(rim,V+14-.045*U*U,13-V-.041*U*U)
      const finger=min(rim,V-16,A-5-V)
      const end=min(rim,V-A-5)
      const r=max(knuckle,finger,end)
      if(r>0)m=knuckle===r?.19:.65
      seam(r,abs(r-rim)<.01?y:x,knuckle!==r)
      for(const c of [0,A,A+B]){
        const t=V-c+.026*U*U
        const wrinkle=cos(t*(c===0?1.66:2.29))*bell(t/(c===0?8:4.5))
        d+=.24*wrinkle;a+=.12*wrinkle
      }
      if(V>A+B+4)m=.23
      if(V>16&&V<19&&rim>0&&cx!==-58)m=.92
    }
    const weave=sin(3.6*x+4.81*y),leather=m>.5&&m<.86
    a+=(leather?.021:.059)*weave+.072*noise+.036*cos(.43*x-.36*y)
    d+=(leather?.039:.104)*weave+.09*noise
  }
  h[i]=d;tone[i]=a;id[i]=m
}
// Cubic vein paths taper at branch ends. They share the same tangent
// plane as the extensor relief and never cross onto the palm. Store the
// vessel density separately to keep the underlying joint blush continuous.
const vessels=new Float32Array(n*n)
function vein(points,radius,amount){
  const [a,b,c,d]=points
  for(let k=0;k<400;k++){
    const t=k/399,s=1-t
    const curve=j=>s*s*s*a[j]+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*d[j]
    const x=(76+curve(0)+.32*sin(t*22))*S,y=(196-curve(1))*S
    const r=radius*(.74+.34*sin(t*PI)+.108*sin(t*38))*S
    const w=amount*smooth(9*t)*smooth(6*s)
    for(let v=max(0,round(y-2*r));v<=min(n-1,round(y+2*r));v++)
      for(let u=max(0,round(x-2*r));u<=min(511,round(x+2*r));u++){
        const i=index(u,v),edge=hypot(x-u,y-v)/r
        const p=w*bell(edge)
        vessels[i]=max(vessels[i],p)
      }
  }
}
vein([[-21,-56],[-7,8],[-24,29],[-19,74]],2.09,.82)
vein([[-16,13],[-13,39],[10,29],[4,77]],1.67,.72)
vein([[22,-48],[28,12],[4,30],[20,75]],2.25,.96)
vein([[24,-15],[20,8],[10,3],[6,47]],1.4,.75)
vein([[19,12],[34,19],[25,35],[34,50]],1.16,.57)
vein([[-18,34],[-23,43],[-31,39],[-32,58]],1.28,.59)
vein([[-16,29],[-6,42],[-12,54],[-6,69]],1.36,.53)
vein([[7,38],[7,51],[24,44],[22,64]],1.17,.49)
vein([[-17,-14],[-8,3],[-7,4],[9,13]],1.08,.48)
vein([[13,47],[1,57],[.8,61],[2,69]],.93,.52)
vein([[25,-28],[13,-18],[14,-11],[9,-3]],1.42,.54)
vein([[18,55],[10,52],[7,59],[3,70]],.96,.38)
vein([[11,42],[25,45],[25,58],[27,66]],1.14,.57)
vein([[-5,10],[-14,22],[-23,18],[-28,34]],1.25,.51)
vein([[-14,24],[-8,34],[-3,27],[2,37]],.91,.43)
for(let i=0;i<n*n;i++)if(i%n<512){
  const raised=vessels[i]
  // A subdermal vessel is broad and soft at the edges. Preserve
  // tone across its summit so it does not read as a dark painted line.
  h[i]+=.66*raised;tone[i]-=.021*raised
  id[i]-=.25*raised
}
// Pale, broken abrasions follow the direction of travel over the raised
// leather pads. The same scratches perturb the slope at the torn edges.
for(let j=0;j<146;j++){
  const x=(random()-.5)*56,y=18+random()*39
  const angle=.24+random()*1.24,len=(1.8+random()**2*9)*S
  const wear=.14+.29*random(),width=.5+random()
  for(let k=0;k<len;k++){
    const u=round((x+204)*S+k*cos(angle)),v=round((196-y)*S-k*sin(angle)+.47*sin(.21*k))
    const weight=wear*random()*sin(k*PI/len)
    for(let t=-2;t<=2;t++){
      const i=index(u+t,v)
      if(id[i]<.61||id[i]>.72)continue
      const scratch=weight*bell(t/width)
      h[i]-=.84*scratch;tone[i]+=scratch
    }
  }
}
const canvas=createCanvas(n/2,n/2),ctx=canvas.getContext('2d'),image=ctx.createImageData(n/2,n/2)
for(let y=0;y<n;y+=2)for(let x=0;x<n;x+=2){
  let dx=0,dy=0,value=0,key=0
  for(const j of [0,1,n,n+1]){
    const i=y*n+x+j
    dx+=(h[i-2]??0)-(h[i+2]??0);dy+=(h[i+2*n]??0)-(h[i-2*n]??0)
    value+=tone[i];key+=id[i]
  }
  const o=y*n+x*2
  image.data[o]=128+dx*28
  image.data[o+1]=128+dy*28
  image.data[o+2]=value*63.75
  image.data[o+3]=min(255,max(32,round(key*32)*2))
}
ctx.putImageData(image,0,0)
writeFileSync(join(__dirname,'../dist/assets/hand-relief.webp'),canvas.toBuffer('image/webp',96))
