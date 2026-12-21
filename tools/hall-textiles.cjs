#!/usr/bin/env node
// Rebuild the lounge's three compressed textures with @napi-rs/canvas.
'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const {sin,cos,round,floor,exp,abs,min,max,sqrt,PI}=Math
let seed=86711
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
function save(canvas,label,q=91){
  fs.writeFileSync(path.join(__dirname,'../dist/assets/hall-'+label+'.webp'),canvas.toBuffer('image/webp',q))
}
function field(n){
  const a=Array.from({length:n*n},()=>rand()-.5)
  return (x,y)=>{
    x=n*(x-floor(x));y=n*(y-floor(y))
    let i=floor(x),j=floor(y)
    x-=i;y-=j
    x=x*x*(3-2*x);y=y*y*(3-2*y)
    const k=(i+1)%n,b=j*n,t=(j+1)%n*n
    return (a[i+b]*(1-x)+a[k+b]*x)*(1-y)+(a[i+t]*(1-x)+a[k+t]*x)*y
  }
}
function hide(){
  const w=512,h=createCanvas(w,w),c=h.getContext('2d'),surface=c.createImageData(w,w)
  const height=new Float32Array(w*w)
  const big=field(4),warm=field(16),grain=field(79),pebble=field(156),rough=field(236)
  const valleys=n=>exp(-n*n)
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const x=i/w,y=j/w
    const weight=big(x,y),nick=grain(x,y),oil=warm(x,y),f=rough(x,y),g=pebble(x,y)
    // Dark veins follow the tension of the cover. Separate wear on rounded
    // corners from compression folds near the edge of the upholstery.
    const d=min(x,y,1-x,1-y),seam=valleys((d-.034)*147)
    const u=x*4+sin(6*y)+weight*1.6,v=y*6+sin(5*x)
    const crease=valleys((warm(u,v)+.13*nick)*13)*(.42+.4*oil)
    const pores=valleys((g+f*.28)*9)
    const crack=valleys((nick+f*.121)*14)
    // Compression furrows start irregularly at the welt and flatten
    // towards the middle of each panel. Pigment lifts on the ridges.
    const along=(min(x,1-x)<min(y,1-y)?y:x)
    const tension=along*19+d*6+weight*1.7+.1*oil+sin(24*along+d*7)
    const bend=sin(tension*PI)
    const envelope=exp(-10*abs(.058-d))*max(0,.66+.82*weight+oil)
    const furrow=(valleys(bend*4.8)-.37*valleys((abs(bend)-.29)*5.1))*envelope
    const wear=exp(-7*d)*(.84+.37*sin(x*18+y*25))
    const scuff=max(0,oil*.6+nick+f*.5+wear*.44-.41)
    const l=159+weight*80+oil*40+nick*15+f*12+wear*62-seam*54-crease*43-crack*24-pores*25-furrow*51+scuff*72
    const p=j*w+i
    height[p]=-3.5*seam-1.65*crease-.33*pores-.66*crack+nick*.32+f*.26-furrow*5.8-.9*scuff
    surface.data.set([l+18,l*.96+wear*12+scuff*54,l*.91+wear*10+scuff*68,255],p*4)
  }
  c.putImageData(surface,0,0)
  for(let i=0;i<4;i++){
    c.translate(w,0);c.rotate(PI*.5)
    for(let j=25;j<487;j+=6){
      c.fillStyle='#44261aa0';c.fillRect(j,20,5,2.3)
      c.fillStyle='#edd2a6bb';c.fillRect(j,20,4,1.4)
    }
  }
  save(h,'saddle',91)
  const z=(x,y)=>height[(y&511)*w+(x&511)]
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const x=(z(i-1,j)-z(i+1,j))*.5,y=(z(i,j+1)-z(i,j-1))*.5
    const l=127/sqrt(1+x*x+y*y)
    surface.data.set([128+x*l,128+y*l,128+l,255],4*(i+w*j))
  }
  c.putImageData(surface,0,0)
  save(h,'saddle-n',90)
}
function carpet(){
  const w=1024,h=768,r=createCanvas(w,h),c=r.getContext('2d')
  const navy='#162528',red='#832e22',warm='#b54a28',sand='#e3b080',cream='#f6e0b6',dark='#411f18',teal='#3e6464'
  function star(x,y,R,n,fill,ratio=.78,angle=0){
    c.beginPath()
    for(let i=0;i<n*2;i++){
      let a=angle+i*PI/n,len=i%2?R*ratio:R
      c.lineTo(round(x+cos(a)*len),round(y+sin(a)*len))
    }
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function flower(x,y,R,a,b){
    star(x,y,R+2,8,navy,.7)
    star(x,y,R,8,a,.68)
    star(x,y,R*.56,8,b,.65)
    star(x,y,R*.29,4,cream)
  }
  function vine(x,y,d){
    for(const i of [-1,1]){
      c.save();c.translate(x,y);c.rotate(d);c.scale(1,i)
      c.beginPath();c.moveTo(0,0);c.lineTo(10,13);c.lineTo(25,13);c.lineTo(30,20)
      c.strokeStyle=sand;c.lineWidth=1.8;c.stroke()
      star(14,13,6,4,teal,.49);star(30,20,6,4,cream,.41)
      c.restore()
    }
  }
  function diamond(x,y,R){
    c.save();c.translate(x,y);c.scale(R/149,R/149)
    for(const [a,n,col,ratio] of [[149,8,dark,.69],[145,8,sand,.69],[140,8,red,.69],[136,8,navy,.69],[91,4,warm,.82],[87,4,sand,.82],[82,4,teal,.8],[77,4,dark,.78],[62,8,warm,.75],[57,8,cream,.69],[50,8,navy,.71]])star(0,0,a,n,col,ratio)
    for(let i=0;i<8;i++){
      c.rotate(PI/4)
      flower(105,0,14,i%2?cream:warm,teal)
      vine(101,0,PI)
      star(126,0,7,4,cream,.48)
      star(72,30,8,4,i%2?sand:teal,.49)
      star(44,0,4,4,red)
      star(51,21,7,4,red,.54)
    }
    flower(0,0,31,sand,red)
    c.restore()
  }
  let edge=0
  for(const [gap,col] of [[4,dark],[3,red],[4,sand],[14,navy],[3,sand],[3,red],[5,dark],[3,cream],[56,navy],[3,cream],[3,dark],[2,warm],[12,teal],[3,sand],[3,red],[6,navy],[2,sand],[0,red]]){
    c.fillStyle=col;c.fillRect(edge,edge,w-edge*2,h-edge*2);edge+=gap
  }
  for(let s=0;s<4;s++){
    c.save()
    c.translate(s===0||s===3?0:w,s<2?0:h);c.rotate(s*PI/2)
    const width=s%2?h:w
    for(const [y,n] of [[18,20],[109,17]])for(let j=y;j<width-y;j+=n){
      star(j,y,6,4,warm,.75);star(j,y,4,4,j%3===0?cream:sand,.55)
    }
    for(let j=67;j<width-68;j+=62){
      flower(j,67,23,j%4===1?sand:warm,teal)
      vine(j+1,67,0);vine(j+60,67,PI)
      star(j+31,67,10,4,j%4===1?red:sand,.62)
    }
    c.restore()
  }
  c.save()
  c.beginPath();c.rect(edge,edge,w-edge*2,h-edge*2);c.clip()
  for(let x=92;x<w;x+=42)for(let y=90;y<h;y+=44){
    const X=x+(y%88===2?21:0)
    flower(X,y,10,X%3?sand:warm,navy)
    vine(X-4,y+6,PI*.33)
    star(X+21,y,5,4,navy,.55)
  }
  for(let x of [119,905])for(let y of [128,640])diamond(x,y,160)
  for(let x of [247,777])diamond(x,384,126)
  for(let x of [328,696])for(let y of [215,553])diamond(x,y,76)
  diamond(512,384,226)
  c.restore()
  const image=c.getImageData(0,0,w,h),src=image.data.slice(),f=field(6),stain=field(25),wear=field(122)
  const weft=field(178)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const X=x/w,Y=y/h,n=f(X,Y),dust=stain(X,Y),grain=wear(X,Y)
    const dx=round(n*4+dust*1.7+rand()-.5),dy=round(dust*3+grain*1.5+rand()-.5)
    const p=(min(h-1,max(0,y+dy))*w+min(w-1,max(0,x+dx)))*4
    // A worn selvage and broken wool let the flax foundation show through.
    const pile=weft(X*.33,Y*1.86)
    const rubbed=exp(-min(x,w-x,y,h-y)*.026)
    const loss=min(.81,max(.015,n*.42+dust*.51+.11+(grain+.34)*.29+rand()*.24-.14+rubbed*.21+pile*.37))
    const falloff=.94+.19*n+.12*dust-.16*(y%2)+.035*(x%3)+.18*(rand()-.5)+grain*.29+pile*.34
    for(let a=0;a<3;a++){
      const col=src[p+a]*(1-loss)+(161-a*29)*loss
      image.data[(y*w+x)*4+a]=col*falloff
    }
  }
  c.putImageData(image,0,0);save(r,'pile',85)
}
hide();carpet()
