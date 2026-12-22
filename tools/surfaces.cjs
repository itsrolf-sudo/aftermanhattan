#!/usr/bin/env node
// Bake two repeating finishes for the district. Run with Node and
// @napi-rs/canvas. The browser only needs the three WebPs per surface.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const size=512,count=size*size,tau=Math.PI*2
const out=path.resolve(process.argv[2]||path.join(__dirname,'../dist/assets'))
const {sin,cos,exp,abs,sqrt,floor,min,max,round}=Math
let seed=219369
function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
function smooth(k){return k*k*(3-2*k)}
function mask(k,lo,hi){return smooth(max(0,min(1,(k-lo)/(hi-lo))))}
function field(){return new Float32Array(count)}
function index(x,y){return (y&511)*size+(x&511)}
// Smooth multiscale periodic noise, with independent periods along each axis.
function noise(nx,ny=nx,octaves=1,persistence=.55){
  const data=field()
  let gain=1
  for(let o=0;o<octaves;o++){
    const lattice=Float32Array.from({length:nx*ny},()=>gain*(random()-.5))
    for(let y=0;y<size;y++){
      const v=y*ny/size,j=floor(v),dv=smooth(v-j)
      const a=j*nx,b=(j+1)%ny*nx
      for(let x=0;x<size;x++){
        const u=x*nx/size,i=floor(u),du=smooth(u-i),r=(i+1)%nx
        data[y*size+x]+=((1-du)*lattice[a+i]+du*lattice[a+r])*(1-dv)+
          ((1-du)*lattice[b+i]+du*lattice[b+r])*dv
      }
    }
    nx=min(size,nx*2);ny=min(size,ny*2);gain*=persistence
  }
  return data
}
// Rasterize a curved mark, including the part that wraps across a tile edge.
// u is the position along the mark, v is the cross section in half-widths.
function mark(x,y,angle,length,width,bend,draw){
  const c=cos(angle),s=sin(angle),spread=width*3+abs(bend)
  const dx=abs(c)*length+abs(s)*spread,dy=abs(s)*length+abs(c)*spread
  for(let j=floor(y-dy);j<=y+dy;j++)for(let i=floor(x-dx);i<=x+dx;i++){
    const u=((i-x)*c+(j-y)*s)/length
    if(abs(u)>=1)continue
    const v=((j-y)*c-(i-x)*s-bend*(1-u*u))/width
    if(abs(v)<3)draw(index(i,j),u,v)
  }
}
function bake(name,paint){
  const canvas=createCanvas(size,size),ctx=canvas.getContext('2d')
  const albedo=ctx.createImageData(size,size),orm=ctx.createImageData(size,size)
  const normal=ctx.createImageData(size,size),height=field()
  function sample(i,h,r,g,b,ao,roughness,metalness){
    height[i]=h
    const t=i*4,a=albedo.data,p=orm.data
    a[t]=r;a[t+1]=g;a[t+2]=b;a[t+3]=255
    p[t]=ao*255;p[t+1]=roughness*255;p[t+2]=metalness*255;p[t+3]=255
  }
  paint(sample)
  // Height in texels. The image rows are top-down and tangent Y points up.
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(height[index(x-1,y)]-height[index(x+1,y)])*.5
    const dy=(height[index(x,y+1)]-height[index(x,y-1)])*.5
    const nz=127.5/sqrt(1+dx*dx+dy*dy)
    const a=normal.data,t=4*(y*size+x)
    a[t]=127.5+dx*nz;a[t+1]=127.5+dy*nz;a[t+2]=127.5+nz;a[t+3]=255
  }
  function save(suffix,data,quality){
    const file=name+suffix+'.webp'
    // WebP subsamples chroma on each 2x2 footprint. Match the first and
    // last footprints at the boundary to suppress artificial tile seams.
    const a=data.data
    function blend(i,j){
      for(let k=0;k<3;k++){
        const delta=(a[j+k]-a[i+k])*.46
        a[i+k]+=delta;a[j+k]-=delta
      }
    }
    for(let i=0;i<size;i++)for(let j=0;j<2;j++){
      blend(4*index(i,j),4*index(i,-1-j))
      blend(4*index(j,i),4*index(-1-j,i))
    }
    ctx.putImageData(data,0,0)
    const bytes=canvas.toBuffer('image/webp',quality)
    fs.writeFileSync(path.join(out,file),bytes)
    console.log(file,round(bytes.length/1024)+' KiB')
  }
  save('',albedo,92)
  save('_n',normal,96)
  save('_r',orm,91)
}

bake('cotton_duck',sample=>{
  // Compact groups of warp and weft yarns cross alternately. Vary tension
  // slowly along each yarn so that the weave follows the cloth's folds.
  const u= noise(11,5,4),v=noise(6,12,4),warp=noise(128,8,3),weft=noise(8,128,3)
  const dye=noise(5,6,6,.64),water=noise(9,12,6,.7),fibre=noise(212,197,2)
  const crease=field(),fray=field()
  for(let j=0;j<49;j++){
    const length=random()**2*69+15,width=1.6+.06*length
    const fold=(random()>.5?1:-1)*width*(.15+random()*.33)
    mark(random()*size,random()*size,random()*tau,length,width,length*(random()-.5)*.34,(i,u,v)=>{
      const d=v+.32*fibre[i],weight=1-u*u
      crease[i]+=weight*weight*fold*d*exp(-d*d)
    })
  }
  for(let j=0;j<395;j++){
    const angle=round(random()*2)*tau/4+(random()-.5)*.4
    const value=random()-.4
    mark(random()*size,random()*size,angle,1+random()**2*12,.65,random()-.5,(i,u,v)=>{
      fray[i]+=value*exp(-v*v)*(1-u*u)
    })
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x
    const a=tau*(x*60/size+.125*u[i]+.055*crease[i])
    const b=tau*(y*58/size+.115*v[i]+.055*crease[i])
    const over=.5+.5*cos(a)*cos(b)
    const yarn=over*(cos(2*a)+warp[i])+(1-over)*(cos(2*b)+weft[i])
    const trough=max(0,-crease[i]),scuff=abs(crease[i])
    const stain=mask(water[i],.29,.69),tide=mask(abs(water[i]-.47),.105,.008)
    const lint=fibre[i]+fray[i]
    const h=crease[i]+yarn*.181+lint*.115+dye[i]*.26
    const fold=mask(trough,.025,.53)
    const f=yarn*13+lint*17+dye[i]*30+scuff*9-trough*17-stain*17-tide*11-9*fold
    sample(i,h,140+f,134+f-3*stain,121+f-9*stain,
      .74+yarn*.106+.068*lint-.16*trough,.89-.04*yarn+.06*lint-.096*stain,0)
  }
})

bake('worn_enamel',sample=>{
  const scale=noise(8,9,6,.71),peel=noise(53,56,4,.7)
  const streak=noise(42,4,4),brush=noise(14,379,2)
  const scuff=noise(5,4,6),pore=noise(229,211,2)
  const score=field(),rim=field(),dent=field(),oil=field()
  // Scrapes travel in small groups with a raised burr along the gouge.
  for(let i=0;i<118;i++){
    const x=random()*size,y=random()*size,dir=random()*tau
    const length=3+random()**3*37,drift=.12*length*(random()-.5),power=.19+random()*.76
    const tracks=1+floor(random()**2*5)
    for(let j=0;j<tracks;j++){
      mark(x+random()*6,y+random()*6,dir+.085*random(),length*(.53+random()*.6),
        .43+.66*random(),drift,(k,u,v)=>{
          const wear=power*(1-u*u)*(.94+.55*pore[k])
          score[k]=max(score[k],wear*exp(-v*v))
          rim[k]=max(rim[k],wear*exp(-3*(abs(v)-1.35)**2))
        })
    }
  }
  // Hammer marks, shallow dents and rubbed patches with finger ridges.
  for(let j=0;j<51;j++){
    const w=2+random()**3*17
    mark(random()*size,random()*size,random()*tau,w,w*(.16+random()*.19),w*(.15*random()-.075),(i,u,v)=>{
      const r=9*u*u+v*v
      dent[i]+=w*.079*(.24*exp(-.54*(r-3)**2)-exp(-r))
    })
  }
  for(let j=0;j<7;j++){
    mark(random()*size,random()*size,random()*tau,24,6.5,3,(i,u,v)=>{
      const r=sqrt((u*2.4)**2+v*v)
      oil[i]+=mask(r,2.62,.6)*(.66+.34*cos(16*r))*(.55+peel[i])
    })
  }
  for(let i=0;i<count;i++){
    const pit=mask(scale[i]+.31*peel[i]+.21*pore[i],.56,.82)
    const oxide=mask(scale[i]+.24*peel[i]+.29*streak[i],.48,.77)
    const abrasion=mask(scuff[i]+.3*brush[i],.05,.51)
    const rubbed=abrasion*(1-oxide)
    const exposed=max(score[i],pit)*(1-oxide*.89)
    const h=dent[i]+.139*peel[i]+.10*brush[i]+.11*pore[i]-.454*score[i]+.188*rim[i]-.36*pit+.062*oxide
    const g=16*streak[i]+16*brush[i]+12*pore[i]+21*scuff[i]+9*peel[i]
      -pit*51+rim[i]*41-49*score[i]+29*exposed-22*oil[i]
    sample(i,h,181+g-39*oxide,172+g-74*oxide,158+g-93*oxide,
      .75-.28*pit-.19*score[i]+.042*rim[i]-.12*oxide+.085*pore[i],
      .472-.17*rubbed-.151*exposed+.39*oxide+.073*brush[i]-.19*oil[i]+.123*streak[i],
      .311+.088*rubbed-.259*oxide+.559*exposed+.09*brush[i])
  }
})
