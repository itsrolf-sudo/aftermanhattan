#!/usr/bin/env node
// Bake the background blocks' masonry, metalwork and glazing in one UV space.
// Node + @napi-rs/canvas. One tile contains 8 bays by 8 stories. The origin
// of the atlas is the upper left. Only the two compressed maps ship at runtime.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const {min,max,round,floor,sin,abs,hypot,sqrt}=Math
const dest=path.resolve(process.argv[2]||path.join(__dirname,'../dist/assets'))
const N=512,S=2,W=N*S,L=W*W,span=64
const albedo=createCanvas(N*4,N*2),detail=createCanvas(N*4,N*2)
const ctx=albedo.getContext('2d'),nctx=detail.getContext('2d')
const paint=ctx.createImageData(N,N),normals=ctx.createImageData(N,N)
const ink=new Uint32Array(L),relief=new Float32Array(L),glass=new Float32Array(L)
const height=new Float32Array(N*N)
const clamp=x=>min(1,max(0,x))
let seed=1001
function r(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const mix=(a,b,t)=>a+(b-a)*t
const pick=a=>a[floor(r()*a.length)]
function shade(c,f){
  const ch=a=>min(255,round((a&255)*f))
  return ch(c>>16)<<16|ch(c>>8)<<8|ch(c)
}
// Generate fields with a separate period for downspout streaks, patchy
// efflorescence, and weathering where the topcoat is coming loose.
function noise(nx,ny,octaves=3){
  const a=new Float32Array(L)
  let power=1
  while(octaves--){
    const g=Float32Array.from({length:nx*ny},()=>(r()-.5)*power)
    for(let y=0;y<W;y++){
      const v=y*ny/W,j=floor(v),q=v-j
      const k=j*nx,m=((j+1)%ny)*nx
      for(let x=0,p=y*W;x<W;x++,p++){
        const u=x*nx/W,i=floor(u),t=u-i,l=(i+1)%nx
        a[p]+=mix(mix(g[k+i],g[k+l],t),mix(g[m+i],g[m+l],t),q)
      }
    }
    power*=.64;nx=min(W,nx*2);ny=min(W,ny*2)
  }
  return a
}
let ox=0,oy=0
function rect(x,y,w,h,c,z,a=0){
  const left=max(0,round((x+ox)*S)),right=min(W,round((x+w+ox)*S))
  const bottom=min(W,round((y+h+oy)*S))
  for(let j=max(0,round((y+oy)*S));j<bottom;j++){
    const i=j*W+left,k=j*W+right
    ink.fill(c,i,k);relief.fill(z,i,k);glass.fill(a,i,k)
  }
}
function line(x,y,xx,yy,c,z,width=.55,reflect=0){
  const n=max(1,round(hypot(xx-x,yy-y)*S))
  for(let i=0;i<=n;i++){
    rect(mix(x,xx,i/n)-width/2,mix(y,yy,i/n)-width/2,width,width,c,z,reflect)
  }
}
function disk(x,y,w,h,c,z){
  for(let k=-h+.25;k<h;k+=.5){
    const dx=w*sqrt(1-k*k/(h*h))
    rect(x-dx,y+k-.25,dx*2,.5,c,z)
  }
}

// Running bond and dry-set ashlar use different relief, oxide and mortar.
function masonry(style){
  const brick=style<2||style===3||style===7
  const c=[0x995b40,0xc29c71,0xa6a397,0x765246,0xbfb6a8,0x5b6d7e,0x493f38,0x7c4b38][style]
  rect(0,0,N,N,brick?shade(c,1.25):shade(c,.62),-.17)
  const rows=brick?256:40,cols=brick?84:16
  for(let j=0;j<rows;j++){
    const dy=N/rows,dx=N/cols
    for(let i=-1;i<cols;i++){
      const x=(i-(j%2)*.5)*dx,y=j*dy
      const wall=brick?shade(c,.75+r()*.42):shade(c,.94+.11*r())
      const h=r()*.22-.1
      rect(x,y,dx-.38,dy-.5,wall,h)
      if(brick&&r()<.11)rect(x,y,dx-.71,.44,shade(wall,1.18),h)
    }
  }
}

// Single or grouped lights behind a common sash. Closed shades differ
// by dwelling, while broken panes and the occasional open sash are dark.
function glazing(style,x,y,w,h,cols,rows,metal){
  const factory=style===3,office=style>=4&&style<=6
  const ribbon=style===5,div=factory||office?.84:1.14
  const choices=office?[0x3d5368,0x506170,0x45596c,0x697682,0x3c5361]:[0x32363a,0x414b51,0x2c3031,0x3c4144,0x303741]
  const base=shade(pick(choices),.89+.19*r())
  const z=-2.15,lip=z+.82
  rect(x-1.35,y-1.35,w+2.7,h+2.7,0x39322d,-1.35)
  rect(x-1,y-1,w+2,h+2,metal,lip)
  rect(x-.5,y-.5,w+1,h+1,0x292822,lip-.2)
  const curtain=!office&&!factory&&r()<.39
  const roller=!curtain&&r()<(factory?.09:ribbon?.16:office?.36:.39)
  const cloth=ribbon?pick([0x7c8c95,0x8c9696,0x919494]):pick([0xad9783,0x9b8b81,0xb4ab96,0x8b7c6b,0x80746c])
  const block=round(h*(.03+r()**1.4)*2)*.5
  const pulled=r()<.38
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=x+i*w/cols,b=y+j*h/rows,u=w/cols,v=h/rows
    const pane=shade(base,.79+.36*r())
    const missing=r()<(factory?.065:office?.005:.015)
    rect(a,b,u,v,pane,z,.72+.27*r())
    if(roller){
      const drop=min(v,block-j*v)
      if(drop>.3){
        rect(a,b,u,drop,shade(cloth,.76+r()*.2),z,.44)
        if(drop<v)rect(a,b+drop-.6,u,.65,0x645f56,z,.42)
        if(pulled)for(let k=1;k<drop-.3;k+=1.83)rect(a,b+k,u,.51,shade(cloth,.6),z,.4)
      }
    }
    if(missing){
      const split=r()*u,lower=r()*u
      for(let t=0;t<u;t+=.5){
        const edge=min(1,abs(split-t)/u)
        const tip=v*(.36+r()*.09)*edge
        const foot=v*(.25+r()*.06)*(abs(lower-t)/u)**2
        rect(a+t,b+tip,.5,v-tip-foot,0x1e1c1a,z-.44,0)
        if(foot>1)rect(a+t,b+v-foot,.5,.54,0x737d7d,z,.9)
        rect(a+t,b+tip,.5,.52,0x8b9898,z,.9)
      }
    }else if(!ribbon&&r()<.028){
      const cx=a+u*(.3+r()*.4),cy=b+v*(.2+r()*.56)
      line(cx,cy,a,b+v*r(),0x929d9c,z,.48,.5)
      line(cx,cy,a+u*r(),b+v,0x778483,z,.53,.5)
      line(cx,cy,a+u*r(),b,0x99a19d,z,.48,.5)
    }
  }
  if(curtain){
    for(let s=0;s<2;s++){
      const edge=r()*.36+.14,phase=r()*4
      for(let i=0;i<h;i+=.5){
        const t=sin(i/h*3)
        const size=edge*w*(1-t*(pulled?.61:.14))
        for(let j=0;j<size;j+=.5){
          const k=sin(j*1.41+t*1.6+phase)*.19+sin(j*.7-t)*.071
          rect(s?x+w-j-.5:x+j,y+i,.5,.5,shade(cloth,.81+k),z,.36)
        }
      }
    }
  }
  if(!office&&!factory&&!curtain&&r()<.1)rect(x,y+h*.5,w,h*.5,0x211f1c,z-.45)
  for(let i=1;i<cols;i++){
    const X=x+i*w/cols
    rect(X-div*.5,y,div,h,metal,lip)
    if(ribbon)rect(X-div*.5,y,.5,h,0x91a0a6,lip+.1)
  }
  for(let j=1;j<rows;j++){
    const Y=y+j*h/rows,l=office||factory?div:1.51
    rect(x,Y-l*.5,w,l,metal,lip+.1)
    rect(x,Y-l*.5,w,.5,shade(metal,1.43),lip+.25)
  }
}
// Small colonies of creepers growing out of cracks in the ledge.
function ivy(x,y){
  const n=3+floor(r()*4)
  for(let j=0;j<n;j++){
    const t=x+r()*6-3,a=y+2,m=4+floor(6*r())
    let u=t
    for(let i=0;i<m;i++){
      const v=u+.6*(r()-.5)
      line(u,a+i-1,v,a+i,0x443829,1.9)
      const w=v+(i%2?1:-1)*r()*1.65
      const green=pick([0x686937,0x525329,0x727338,0x3b4226])
      disk(w,a+i+.75,.97,.97,0x383421,1.9)
      disk(w,a+i,.99,.9,green,2.1+r()*.43)
      u=v
    }
  }
}
function airconditioner(x,y){
  const c=pick([0xaca89d,0x8e8b81,0xc3c0b7])
  rect(x-.5,y-7,17.5,7.5,0x373231,.07)
  rect(x,y-7,16,6.5,c,1.8)
  rect(x+1,y-6,11,4.5,0x363535,1.3)
  for(let i=0;i<6;i++)rect(x+1+i*1.8,y-6,.62,4.5,shade(c,.69),1.86)
  rect(x+14,y-5.5,1.5,1,0x65574e,1.88)
  line(x+1,y,x+1,y+3,0x594137,.34,1)
  line(x+15,y,x+15,y+3,0x483e37,.34,1)
}

// The sill line is at 0.22 floor height. Building courses return at the
// same line at each tile edge, including the shallow rail below each pane.
function bay(style){
  const trim=pick([0x655045,0x88796c,0x48433e,0x594c42,0x2d302d,0x5c5547])
  const rock=shade([0xafa08c,0xd4bda0,0x9ba09c,0x87796c,0xc9bfab,0x708294,0x615048,0x997362][style],.87+r()*.24)
  switch(style){
    case 0: { // Orchard Street. Sandstone lintel, bracket-anchored exterior AC.
      rect(15.5,7.25,33,5.6,rock,1.5)
      rect(15.5,7.25,33,.84,shade(rock,1.24),1.61)
      rect(16,11.4,32,.9,shade(rock,.75),1.24)
      rect(15,50,34,2.65,shade(rock,1.09),2.3)
      rect(15,52,34,.61,shade(rock,.66),1.9)
      glazing(style,19,14,26,35,1,2,trim)
      if(r()<.17)airconditioner(23,50)
      else if(r()<.08)ivy(r()<.5?18:46,50)
      if(r()<.15)disk(7,13,1.4,1.5,0x47352a,.42)
      break
    }
    case 1: { // Buff brick. Paired six-over-one windows and a keyed architrave.
      rect(10,8,44,5.5,rock,.61)
      for(let i=0;i<8;i++)rect(10.5+5.5*i,8,4.91,4,shade(rock,.95+r()*.16),1.2)
      rect(8,6,48,2.2,shade(rock,1.11),1.9)
      rect(29,5,6,9,shade(rock,1.06),2.12)
      rect(10,13,44,37,shade(rock,.79),.39)
      for(const x of [11,31,51])rect(x,13,2.1,37,rock,.69)
      for(const x of [14,34]){
        glazing(style,x,14,16,35,1,2,trim)
        rect(x+7.5,14,1,17,trim,-1.25)
        rect(x,20,16,1,trim,-1.25)
        rect(x,25.5,16,1,trim,-1.25)
      }
      rect(8,50,48,2.85,rock,1.99)
      rect(8,50,48,.57,shade(rock,1.18),2.14)
      for(const x of [12,48])rect(x,53,4,3,shade(rock,.83),1.08)
      if(r()<.13)airconditioner(r()<.5?14:34,50)
      else if(r()<.04)ivy(r()<.5?12:53,50)
      break
    }
    case 2: { // SoHo foundry frontage. Fluted iron colonettes and segmental head.
      const iron=0x8c9189
      rect(0,0,64,64,shade(iron,.77),.27)
      rect(3,6,58,48,0x3f4846,-.65)
      glazing(style,9,8,46,43,3,2,0x484f50)
      for(let x=5;x<59;x+=.5){
        const t=(x-32)/27,arc=7*(1-sqrt(1-t*t))
        rect(x,5,.5,arc+2,rock,.87)
        rect(x,6.5+arc,.5,1.42,0x697068,.61)
        rect(x,5.5+arc,.5,1,shade(rock,1.13),1.49)
      }
      rect(30,5,4,4,rock,1.74)
      for(const x of [0,56]){
        rect(x,5,8,47,rock,1.9)
        for(let i=0;i<4;i++)rect(x+i*2,14,.9,32,shade(rock,.76),1.41)
        for(let y of [7,11,46,49])rect(x,y,8,1.46,shade(rock,1.07),2.56)
        disk(x+4,9,2,2,shade(rock,.62),1.94)
      }
      rect(0,51,64,3,rock,2.23)
      rect(0,54,64,8,iron,.42)
      for(const x of [4,24,44]){
        rect(x,55,16,6,shade(rock,.73),.2)
        rect(x+1,56,14,4,rock,.55)
      }
      rect(0,62,64,2,rock,1.71)
      rect(0,0,64,2.1,shade(rock,.94),2.11)
      for(let i=0;i<8;i++)rect(i*8+2,2,4,3,rock,1.72)
      break
    }
    case 3: { // Steel factory sash, vent section and riveted concrete spandrel.
      rect(0,3,64,4.5,rock,.6)
      rect(3,7,58,45,0x443731,-.73)
      const steel=pick([0x272622,0x483831,0x2c2925,0x403730])
      glazing(style,6,9,52,41,6,4,steel)
      if(r()<.18){
        const x=6+52/6*(r()<.5?1:3)
        rect(x,19,17.33,10.25,0x272421,-1.4)
        for(let i=0;i<4;i++)rect(x,19+i*2,17.33,1,shade(rock,.77),-.44)
      }
      rect(3,51,58,2.9,shade(rock,.9),1.44)
      rect(0,57,64,3.5,0x50423a,.37)
      for(const x of [5,9,55,59])disk(x,58.75,.75,.75,rock,.8)
      break
    }
    case 4: { // Limestone high-rise. Deep fluted piers and copper chevrons.
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const x=s===1?60-i*4:i*4
        rect(x,0,4,64,shade(rock,1.07-i*.062),2.65-i*.74)
        rect(x,32,4,.55,shade(rock,.85),2.42-i*.74)
      }
      rect(16,0,32,64,0x70675b,-.4)
      glazing(style,18,7,28,42,2,2,0x514741)
      for(let i=0;i<3;i++){
        const y=50+i*2.5
        line(19,y,32,y+7.5,rock,.67,1.15)
        line(45,y,32,y+7.5,rock,.67,1.15)
      }
      rect(16,0,32,3,rock,.4)
      break
    }
    case 5: { // Gray-blue curtain wall. Ceramic frit and narrow cover caps.
      rect(0,0,64,64,0x455664,-.4,.33)
      glazing(style,1.5,3,61,48,2,1,0x73808e)
      rect(0,51,64,1.45,0x93a1aa,-.3)
      rect(0,52.5,64,1.19,0x1f3240,-.88,.55)
      for(let x=0;x<2;x++){
        const v=shade(0x405667,.88+r()*.21)
        rect(x*32,54,32,9,v,-1.04,.5)
        rect(x*32,0,1.5,64,0x8d999e,.02)
      }
      rect(0,1,64,.89,0xa1aaa7,-.16)
      break
    }
    case 6: { // Bronze curtain wall with projecting fins.
      rect(0,0,64,64,0x453f3b,-1.27)
      glazing(style,4,9,56,41,2,1,0x282628)
      rect(0,52,64,1.08,0x231e1a,-1.43)
      for(let i=0;i<3;i++){
        const x=i*32
        rect(x-3,0,6,64,0x352b26,-.54)
        rect(x-1.5,0,3,64,rock,1.4)
        rect(x-.75,0,1.5,64,shade(rock,1.3),1.77)
      }
      break
    }
    case 7: { // Rusticated brownstone. Heavy surrounds and pediment shelf.
      rect(12,10,40,43,rock,.71)
      rect(14,10,36,41,shade(rock,.77),.53)
      rect(9,7,46,3.1,rock,2.26)
      rect(7,6,50,1.1,shade(rock,1.23),2.49)
      for(let i=0;i<3;i++){
        rect(13+13*i,11,12,2,rock,1.21)
        rect(13+13*i,53,12,2,rock,1.24)
      }
      rect(10,49,44,3.4,rock,1.6)
      for(const x of [13,48]){
        rect(x,14,3,35,shade(rock,1.09),1.11)
        rect(x-.5,53,4,3,shade(rock,.85),.84)
      }
      glazing(style,18,14,28,34,1,2,trim)
      if(r()<.12)airconditioner(24,49)
      else if(r()<.11)ivy(r()<.5?16:48,49)
      break
    }
  }
}

function bake(style){
  seed=34241+style*96631
  ox=oy=0
  masonry(style)
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    ox=col*span;oy=row*span
    bay(style)
  }
  const stain=noise(8,8,5),run=noise(150,11),chip=noise(80,80,4)
  const amount=[1,.87,.91,1.18,.58,.28,.43,1][style]
  const index=(x,y)=>(x&(W-1))+W*(y&(W-1))
  // Run a leachate front down each column at bake resolution. Revisit
  // the top rows so the stain crosses the vertical atlas wrap. A recess
  // sheds runoff at its lip while the seams below a sill stay saturated.
  const wash=new Float32Array(L)
  for(let x=0;x<W;x++){
    let flow=0
    for(let y=-128;y<W;y++){
      const p=index(x,y),q=index(x,y-2),drop=relief[q]-relief[p]
      const runoff=clamp((drop-.37)*.8)*clamp(relief[q]*.59)
      const catchment=Math.abs(relief[index(x-3,y-2)]-relief[index(x+3,y-2)])
      flow=max(flow*.97,runoff*clamp(.32+run[q]+.56*catchment))
      if(glass[p]||drop<-.53)flow*=.29
      wash[p]=flow
    }
  }
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){
    const p=y*W+x,rough=(r()-.5)*.24
    relief[p]+=amount*(.33*chip[p]+rough)*(1-glass[p])
  }
  // Ambient recess darkening at three distances. Deposit iron oxide on
  // exposed edges and dark streaks below window ledges. Avoid painting
  // the direction or colour of the sun into any of the materials.
  const offsets=[[-2,0],[2,0],[0,-2],[0,2],[-5,0],[5,0],[0,-5],[0,5],[-9,-8],[9,-8],[-9,8],[9,8]]
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const pos=y*N+x
    let red=0,green=0,blue=0,mask=0,z=0
    for(let j=y*S;j<(y+1)*S;j++)for(let i=x*S;i<(x+1)*S;i++){
      const p=j*W+i,c=ink[p],h=relief[p],a=glass[p]
      let cavity=0
      for(let k=0;k<offsets.length;k++){
        const [dx,dy]=offsets[k]
        cavity+=clamp((relief[index(i+dx,j+dy)]-h)*(k<4?1:k<8?.46:.21))
      }
      const dirt=clamp((stain[p]+run[p]*.38+chip[p]*.14-.22)*2.86)
      const salt=clamp((stain[p]*-.81-chip[p]*.52-.31)*4)
      const iron=clamp((run[p]+chip[p]*.31+stain[p]*.23-.35)*5)
      const wear=amount*(1-.82*a)
      const streak=wash[p]*wear
      const oxide=iron*wear*(style===2||style===3?1:.16+.84*wash[p])
      const speck=(r()-.5)
      // Shadow the deep reveals using the angular height of surrounding
      // masonry beyond the local relief filter. Preserve fine reflections
      // in the uncovered portion above the grime at the sill.
      const upper=clamp((relief[index(i,j-14)]-h)*.34)
      const ledge=clamp((relief[index(i,j+10)]-h)*.42)
      const dust=a*ledge*clamp(.68+chip[p]+run[p])
      const shelter=1-cavity*.061-.126*upper-.062*ledge
      const light=shelter*(1+wear*(chip[p]*.18+run[p]*.081+stain[p]*.22-.31*dirt)-.41*streak)+speck*.09
      const deposit=shelter*(33*salt*wear+run[p]*11*a)+.8*speck
      red+=((c>>16)&255)*light+deposit+oxide*5+dust*34
      green+=((c>>8)&255)*light+deposit-oxide*18+dust*25
      blue+=(c&255)*light+deposit-oxide*28+dust*15
      mask+=a*(1-dirt*.47-.25*dust);z+=h
    }
    const t=pos*4,n=S*S
    const al=paint.data,no=normals.data
    al[t]=red/n;al[t+1]=green/n;al[t+2]=blue/n;al[t+3]=255
    no[t+2]=255*mask/n;no[t+3]=255
    height[pos]=z/n
  }
  const get=(x,y)=>height[(x&(N-1))+N*(y&(N-1))]
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const dx=(get(x-1,y)-get(x+1,y))*.68
    const dy=(get(x,y+1)-get(x,y-1))*.68
    const scale=127.5/sqrt(1+dx*dx+dy*dy)
    const t=(y*N+x)*4
    normals.data[t]=127.5+dx*scale
    normals.data[t+1]=127.5+dy*scale
  }
  const left=(style%4)*N,top=floor(style/4)*N
  ctx.putImageData(paint,left,top)
  nctx.putImageData(normals,left,top)
}
for(let style=0;style<8;style++)bake(style)
// Keep the RGB printing at full resolution and prefilter the relief
// and glass field to half size. Each mask sample averages four source
// texels to suppress bright pinholes at the leading edges of mullions.
const low=createCanvas(2*N,N)
low.getContext('2d').drawImage(detail,0,0,2*N,N)
for(const [name,map,quality] of [['frontages',albedo,87],['frontages_n',low,95]]){
  const bytes=map.toBuffer('image/webp',quality)
  fs.writeFileSync(path.join(dest,name+'.webp'),bytes)
  console.log(name,round(bytes.length/1024)+' KiB')
}
