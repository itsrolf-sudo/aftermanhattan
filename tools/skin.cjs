#!/usr/bin/env node
// Two seamless data maps for dist/skin.js. Rebuild with Node and
// @napi-rs/canvas. Each tile represents 85 mm in the neutral hand pose.
'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const {min,max,sin,cos,floor,ceil,sqrt,PI}=Math
let seed=3147182
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const size=512,px=size/85,field=()=>new Float32Array(size*size)
const index=(x,y)=>(x&(size-1))+size*(y&(size-1))
const smooth=x=>x*x*(3-2*x)
function noise(n){
  const values=Float32Array.from({length:n*n},()=>rnd()*2-1)
  return (x,y)=>{
    x*=n/size;y*=n/size
    const ix=floor(x),iy=floor(y),a=smooth(x-ix),b=smooth(y-iy)
    const i=(ix+n)%n,j=(iy+n)%n*n,k=(i+1)%n,h=(j+n)%(n*n)
    return (1-b)*((1-a)*values[j+i]+a*values[j+k])+b*((1-a)*values[h+i]+a*values[h+k])
  }
}
const light=field(),blush=field(),cavity=field(),height=field(),oil=field(),hair=field()
const large=noise(4),flow=noise(7),medium=noise(18),tint=noise(35),fine=noise(84),grain=noise(157)
// The short creases between keratin islands follow an irregular network.
// A displaced, periodic Voronoi distance difference gives branching furrows
// rather than an orthogonal cell grid. Long wrinkles come from the mesh.
function islands(nx,ny){
  const table=Array.from({length:nx*ny},()=>[rnd(),rnd()])
  return (x,y)=>{
    x*=nx/size;y*=ny/size
    const a=floor(x),b=floor(y)
    let first=8,second=8
    for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
      const u=table[(i+nx)%nx+nx*((j+ny)%ny)]
      const d=(x-i-u[0])**2+(y-j-u[1])**2
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    return max(0,1-(sqrt(second)-sqrt(first))*4.7)**2
  }
}
const network=islands(48,82),micro=islands(116,155)
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=index(x,y),u=x+flow(x,y)*17+2*tint(x,y),v=y+large(x,y)*12.5+1.7*medium(y,x)
  const a=medium(u,v),b=tint(u,v),c=fine(u,v),d=grain(x,y),e=rnd()-.5
  const cut=network(u,v)*(.8+.38*a)+.5*micro(u,v)
  light[i]=.506+.109*large(y,x)+.078*a+.072*b+.045*c+.043*d+.066*e
  blush[i]=.492+.13*flow(y,x)+.126*medium(v,u)+.093*tint(y,x)+.039*d
  cavity[i]=.131*cut
  height[i]=.39*a+.162*b+.104*c+.053*d+.072*e-.229*cut
  oil[i]=.531+.069*a-.049*flow(x,y)-.049*b+.037*d+.075*cut
}
// Elliptical falloff in sample space with periodic writes.
function dab(x,y,w,h,angle,fn){
  const c=cos(angle),s=sin(angle),r=max(w,h)
  for(let j=floor(y-r);j<=ceil(y+r);j++)for(let i=floor(x-r);i<=ceil(x+r);i++){
    const u=((i-x)*c+(j-y)*s)/w,v=((j-y)*c-(i-x)*s)/h
    const d=u*u+v*v
    if(d<1)fn(index(i,j),1-d)
  }
}
// Capillaries run just beneath the papillary surface. The optical blur
// is wider than the vessel. Allow a few cool subsurface traces too.
for(let j=0;j<29;j++){
  let x=rnd()*size,y=rnd()*size,dir=rnd()*2*PI
  const cool=rnd()<.23,n=roundLength(7,32),width=(cool?8:4)+6*rnd()
  for(let k=0;k<n;k++){
    const shape=sin(PI*k/n)
    dab(x,y,width*.73,width,dir,(i,w)=>{
      blush[i]+=shape*(cool?-.054:.035)*w*w
      light[i]-=shape*(cool?.028:.01)*w*w
    })
    x+=3*cos(dir);y+=3*sin(dir)
    dir+=(rnd()-.5)*.46
  }
}
function roundLength(a,b){return Math.round(px*(a+(b-a)*rnd()))}
// Sparse solar lentigines with broken edges and pigment satellites.
for(let j=0;j<146;j++){
  const x=rnd()*size,y=rnd()*size,r=1.3+6.1*rnd()**3,density=.073+.29*rnd()
  dab(x,y,r,r*(.87+.68*rnd()),rnd()*PI,(i,w)=>{
    const m=density*w*(.81+.34*rnd())
    light[i]-=m;blush[i]+=.24*m
  })
}
// Pores interrupt the grain. Their slightly raised rims can catch the
// sun at grazing angles while the depression stays darker and rougher.
for(let j=0;j<8360;j++){
  const x=rnd()*size,y=rnd()*size,r=.86+1.24*rnd()**2,d=.12+.53*rnd()
  dab(x,y,r,r*(.88+.55*rnd()),rnd()*PI,(i,w)=>{
    height[i]+=d*(.63*w-1.58*w*w)
    cavity[i]+=d*w*w
    light[i]-=.23*d*w*w
    oil[i]+=.138*w*w
  })
}
// Fine creases bend, taper and vary in depth. Their material coordinates
// stay fixed as the palm compresses or opens.
for(let j=0;j<340;j++){
  let x=rnd()*size,y=rnd()*size,a=(rnd()-.5)*2.1
  const n=roundLength(1.8,12),depth=.026+.15*rnd(),curvature=(rnd()-.5)*.028
  for(let k=0;k<n;k++){
    const d=depth*sin(k*PI/n)
    dab(x,y,1.3,1.13,a,(i,w)=>{
      height[i]-=d*w*w
      cavity[i]+=d*w*.49
      light[i]-=d*w*.2
    })
    a+=curvature+.13*(rnd()-.5)
    x+=cos(a);y+=sin(a)
  }
}
// Short broken cross-furrows at the edge of sweat pores. Vary the
// surface oil along the groove and put a lip on the stretched side.
for(let j=0;j<1080;j++){
  const x=rnd()*size,y=rnd()*size,angle=(j%3?.34:-.87)+.58*medium(x,y)+rnd()*.49
  const r=2.3+10*rnd()**2,W=.68+.74*rnd()
  const dx=sin(angle)*1.32,dy=-cos(angle)*1.32
  const amount=.044+.13*rnd()
  dab(x,y,r,W,angle,(i,w)=>{
    height[i]-=amount*w*w
    oil[i]+=amount*.58*w
    cavity[i]+=.49*amount*w
  })
  dab(x+dx,y+dy,r*.78,W,angle,(i,w)=>{height[i]+=.58*amount*w})
}
// Pre-filter vellus hairs and their roots into the spare alpha channel.
// Only the forearm reads this coverage. Fragments remain fully opaque.
for(let j=0;j<412;j++){
  let x=rnd()*size,y=rnd()*size,dir=PI*.5+.87*flow(x,y)+.63*(rnd()-.5)
  const len=roundLength(1.2,6.8),curve=.048*(rnd()-.5),weight=.2+.39*rnd()
  dab(x,y,1.26,1.52,dir,(i,w)=>{hair[i]=max(hair[i],w*weight)})
  for(let k=0;k<len;k++){
    const d=weight*(1-(k/len)**2)
    dab(x,y,.99,.79,dir,(i,w)=>{hair[i]=max(hair[i],d*w)})
    dir+=curve+.036*(rnd()-.5)
    x+=.82*cos(dir);y+=.82*sin(dir)
  }
}
function write(file,paint,quality){
  const c=createCanvas(size,size),ctx=c.getContext('2d'),im=ctx.createImageData(size,size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=index(x,y),values=paint(i,x,y)
    for(let j=0;j<4;j++)im.data[4*i+j]=255*values[j]
  }
  ctx.putImageData(im,0,0)
  const bytes=c.toBuffer('image/webp',quality)
  fs.writeFileSync(path.join(__dirname,'../dist/assets/'+file+'.webp'),bytes)
  console.log(file,bytes.length)
}
write('skin',i=>[light[i],blush[i],1-cavity[i],1-Math.round(hair[i]*32)/32],88)
// Height of retained water, in the unused alpha channel. Large beads
// merge with their smaller satellites. A few leave a thin trailing neck.
// Keep the rest opaque, including gutters, so WebP preserves dry detail.
const water=field()
function bead(x,y,r,ratio,dir,depth){
  dab(x,y,r*px,r*px*ratio,dir,(i,w)=>{
    water[i]=max(water[i],depth*w*(1.33-.33*w))
  })
}
for(let j=0;j<263;j++){
  const x=rnd()*size,y=rnd()*size,dir=.68*flow(x,y)+.42*(rnd()-.5)
  const r=.28+1.59*rnd()**3,ratio=.92+.48*rnd()**2
  const depth=min(.69,r*(.37+.17*rnd()))
  bead(x,y,r,ratio,dir,depth)
  if(r<.93)continue
  const side=rnd()<.5?-1:1,offset=side*r*(1.6+1.2*rnd())*px
  bead(x+offset,y-offset*rnd(),r*.3,ratio,-dir,depth*.34)
  if(rnd()>.32)continue
  const len=(1.7+4.2*rnd())*r*px
  for(let k=0;k<len;k++){
    const t=k/len
    bead(x-k*sin(dir)+sin(t*PI)*side,y+k*cos(dir),r*(.68-.56*t),1.3,dir,depth*(.73-.62*t))
  }
}
// Three flips WebP rows on upload. Reverse the tangent Y derivative only.
write('skin-n',(i,x,y)=>[
  .5+.72*(height[index(x-1,y)]-height[index(x+1,y)]),
  .5+.72*(height[index(x,y+1)]-height[index(x,y-1)]),
  min(.77,max(.34,oil[i])),1-Math.round(water[i]*128)/128],92)
