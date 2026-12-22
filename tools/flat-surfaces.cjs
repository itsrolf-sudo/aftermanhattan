#!/usr/bin/env node
// Run node tools/flat-surfaces.cjs with @napi-rs/canvas installed.
// Reuse mineral grain and fibre detail from the existing CC0 Poly Haven
// scans credited in dist/CREDITS.txt. Bake all wear and relief offline.
'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs')
const assets=path.join(__dirname,'../dist/assets')
const {min,max,abs,cos,sin,sqrt,floor,round,exp,PI}=Math
const tau=2*PI,lerp=(a,b,f)=>a+(b-a)*f,clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const gate=(x,a,b)=>smooth(clamp((x-a)/(b-a)))
let seed
function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const signed=()=>2*random()-1
const frac=x=>x-floor(x)
let n
const field=()=>new Float32Array(n*n)
const wrap=x=>(x%n+n)%n
const index=(x,y)=>wrap(y)*n+wrap(x)
function noise(w,h=w,octaves=1,decay=.55){
  const out=field()
  for(let a=0;a<octaves;a++){
    const tile=Float32Array.from({length:w*h},signed)
    for(let y=0;y<n;y++){
      const v=y*h/n,j=floor(v),mix=smooth(v-j)
      const top=j*w,bot=(j+1)%h*w
      for(let x=0;x<n;x++){
        const u=x*w/n,i=floor(u),r=(i+1)%w,f=smooth(u-i)
        out[y*n+x]+=lerp(lerp(tile[top+i],tile[top+r],f),lerp(tile[bot+i],tile[bot+r],f),mix)*decay**a
      }
    }
    w=min(n,2*w);h=min(n,2*h)
  }
  return out
}
// Soft high pass removes the board layout from the scans. Large
// contrasts get clipped so a scan seam can't turn into a dark groove.
async function detail(source,rotate){
  const image=await loadImage(path.join(assets,source+'.webp'))
  const c=createCanvas(n,n),ctx=c.getContext('2d')
  ctx.drawImage(image,0,0,n,n)
  const pixels=ctx.getImageData(0,0,n,n).data
  const luma=field(),smoothX=field()
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    luma[index(x,y)]=pixels[(rotate?index(y,x):index(x,y))*4+1]
  }
  const weights=[1,5,10,10,5,1]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let z=0
    for(let k=0;k<6;k++)z+=weights[k]*luma[index(x+k*4-10,y)]
    smoothX[index(x,y)]=z/32
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=index(x,y)
    let z=0
    for(let k=0;k<6;k++)z+=weights[k]*smoothX[index(x,y+k*4-10)]
    luma[i]=Math.tanh((luma[i]-z/32)/(rotate?19:10))
  }
  return luma
}
// Curved stroke with a cross section in units of half the tool width.
// Coordinates remain unwrapped until writing each pixel.
function arc(x,y,a,length,h,bend,fn){
  const c=cos(a),s=sin(a),extra=h*2+abs(bend)
  const hx=abs(c)*length+abs(s)*extra,hy=abs(s)*length+abs(c)*extra
  for(let j=floor(y-hy);j<=y+hy;j++)for(let i=floor(x-hx);i<=x+hx;i++){
    const u=((i-x)*c+(j-y)*s)/length
    if(abs(u)>=1)continue
    const v=((j-y)*c-(i-x)*s-bend*(1-u*u))/h
    if(abs(v)<2)fn(index(i,j),u,v)
  }
}
async function bake(name,size,make){
  n=size
  const c=createCanvas(n,n),ctx=c.getContext('2d')
  const rgb=ctx.createImageData(n,n),rg=ctx.createImageData(n,n),normal=ctx.createImageData(n,n)
  const relief=field()
  await make((i,r,g,b,depth,ao,rough,metal=0)=>{
    const j=i*4
    relief[i]=depth
    rgb.data[j]=r;rgb.data[j+1]=g;rgb.data[j+2]=b;rgb.data[j+3]=255
    rg.data[j]=ao*255;rg.data[j+1]=rough*255;rg.data[j+2]=metal*255;rg.data[j+3]=255
  })
  // Relief in texel units. Image rows count down, tangent Y points up.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=(relief[index(x-1,y)]-relief[index(x+1,y)])*.5
    const dy=(relief[index(x,y+1)]-relief[index(x,y-1)])*.5
    const k=127.5/sqrt(1+dx*dx+dy*dy),o=index(x,y)*4
    normal.data[o]=127.5+k*dx;normal.data[o+1]=127.5+k*dy
    normal.data[o+2]=127.5+k;normal.data[o+3]=255
  }
  for(const [suffix,data,quality] of [['',rgb,93],['_n',normal,94],['_r',rg,90]]){
    const pixels=data.data
    // Blend the shared chroma footprint across each repeat.
    for(let i=0;i<n;i++)for(let h=0;h<2;h++){
      for(const [u,v] of [[index(i,h),index(i,-1-h)],[index(h,i),index(-1-h,i)]]){
        for(let j=0;j<3;j++){
          const a=4*u+j,b=4*v+j,d=(pixels[a]-pixels[b])*.45
          pixels[a]-=d;pixels[b]+=d
        }
      }
    }
    ctx.putImageData(data,0,0)
    const out=c.toBuffer('image/webp',quality),file=name+suffix+'.webp'
    fs.writeFileSync(path.join(assets,file),out)
    console.log(file,round(out.length/1024),'KiB')
  }
}

// Thin irregular fractures with tapered edges and shorter branches.
function fissures(){
  const strength=field()
  function branch(x,y,heading,length,width,depth){
    let a=heading
    for(let t=0;t<length;){
      a=lerp(a,heading,.22)+signed()*.52
      const d=min(length-t,2+random()*13),r=width*(1-t/length)**.52
      arc(x+cos(a)*d/2,y+sin(a)*d/2,a,d*.5+.55,max(.5,r),signed()*.7,(i,u,v)=>{
        strength[i]=max(strength[i],exp(-v*v*2)*min(1,r*1.5))
      })
      x+=d*cos(a);y+=d*sin(a);t+=d
      if(depth&&random()<.11)branch(x,y,a+(signed()<0?-1:1)*1.1,length*.34,.68*width,depth-1)
    }
  }
  for(let i=0;i<13;i++){
    const x=random()*n,y=random()*n,a=signed()*PI
    const len=26+random()**2*196
    branch(x,y,a,len,1.24,2)
    branch(x,y,a+PI+signed()*.48,len*.69,.98,1)
  }
  return strength
}

async function lime(sample){
  seed=185
  const mineral=await detail('concrete_wall_007',false)
  const coat=noise(7,9,7,.61),lime=noise(4,4,6,.6),oxide=noise(12,5,4)
  const chalk=noise(45,45,5,.72),pores=noise(270,270,3,.78)
  const scratch=fissures(),lap=field(),pits=field(),lift=field()
  // Overlapping lime skim passes. A loaded blade leaves a narrow lip
  // on one edge and a thinning layer on the other.
  for(let j=0;j<365;j++){
    const a=random()*PI,len=35+random()*91,h=5+random()*23
    arc(n*random(),n*random(),a,len,h,signed()*12,(i,u,v)=>{
      const profile=v+chalk[i]*.088+pores[i]*.049
      const taper=clamp(1-u*u+chalk[i]*.09)
      lap[i]+=(gate(profile,-1.1,.35)*gate(profile,1,.83)+.49*exp(-((profile-.88)**2)*73))*taper
    })
  }
  for(let j=0;j<2430;j++){
    const h=.42+random()**4*2.62
    arc(n*random(),n*random(),random()*PI,h*(1+random()),h,0,(i,u,v)=>{
      pits[i]=max(pits[i],clamp(.93-u*u-v*v+.32*mineral[i]))
    })
  }
  // Chips cluster along cracks and among failing patches, with ragged
  // delaminations at each scale. No gravity stains baked across corners.
  for(let j=0;j<45;j++){
    const x=n*random(),y=n*random(),a=PI*random(),r=2+random()**3*54
    for(let m=0;m<12;m++){
      const h=r*(.05+random()**2*.52)
      arc(x+signed()*r,y+signed()*r,a,h*1.8,h,signed()*h*.31,(i,u,v)=>{
        lift[i]=max(lift[i],clamp(1.14-.93*u*u-.88*v*v-.3*abs(u+v)))
      })
    }
  }
  const warpU=noise(27,25,4,.57),warpV=noise(29,25,4,.57)
  for(let i=0;i<n*n;i++){
    const x=i%n,y=floor(i/n)
    const chip=lift[index(x+round(7*warpU[i]),y+round(7*warpV[i]))]
    const g=mineral[i],p=pores[i],d=chalk[i],a=scratch[i]
    const wear=coat[i]+.221*d+.132*p+.157*g+1.06*a+chip*(.95+.48*oxide[i])
    const gap=gate(wear,1.13,1.29),sand=gate(wear,1.36,1.62),lip=gate(wear,.935,1.14)*(1-gap)
    const wet=gate(oxide[i]+.15*d,-.18,1.2)
    const pit=pits[i],spot=gate(p+g*.5,1.28,1.73)
    const cloud=lime[i]*16+d*8+g*20+p*5+lap[i]*3.5-oxide[i]*5+signed()*4
    const limeLine=gate(oxide[i]+.49*chip+.18*d+.17*g,.64,1.06)
    const tone=cloud+lip*16-gap*21-sand*(23+17*p+13*warpU[i])-a*104-pit*51-spot*37-16*limeLine
    const h=1.24*lime[i]+.39*lap[i]+.147*g+.06*p+.13*d-.57*gap-.53*sand+.196*lip-.59*pit-.48*a-.29*spot
    const ao=.996-.115*gap-.13*sand-.43*a-.26*pit-.17*spot
    sample(i,177+tone-5*wet,174+tone-10*wet-7*gap,169+tone-18*wet-13*gap-10*limeLine,h*1.26,ao,
      .839+d*.027+g*.031+gap*.067-.04*wet+.056*pit)
  }
}

// Quarter-sawn hardwood. The long axis is +U to follow the planks.
// Rings turn around knot collars. Drier growth exposes denser vessels.
// Polished wear changes roughness more strongly than colour.
async function walnut(sample){
  seed=285694
  const fibre=await detail('rough_wood',true)
  const grain=noise(4,71,4,.52),tone=noise(3,11,4,.5)
  const rolls=noise(3,4,4,.41),creases=noise(15,206,2,.62),pores=noise(78,654,2,.46)
  const old=noise(12,21,5,.76),glaze=noise(4,4,5,.59),lacquer=noise(56,68,4,.59)
  const knots=field(),bend=field(),checks=field(),scuffs=field(),dent=field()
  for(let j=0;j<14;j++){
    const x=n*random(),y=n*random(),size=3+random()**2*14
    arc(x,y,signed()*.045,8*size,5*size,signed()*3,(i,u,v)=>{
      const r=sqrt(u*u*11.8+v*v*6.25)
      const core=r+.036*grain[i]+.009*pores[i]
      bend[i]+=size*8.1*v*exp(-2.45*r*r)
      knots[i]+=gate(core,.45,.26)*(.7+.21*sin(core*34)+.16*fibre[i])+gate(core,.24,.026)*.34+
        gate(core,.61,.43)*gate(core,.43,.47)*.42
    })
    arc(x,y,signed()*.076,size*1.65,size*.084,signed()*size*.17,
      (i,u,v)=>{checks[i]+=gate(v*v+u*u,1,.15)})
  }
  for(let j=0;j<200;j++){
    const x=n*random(),y=n*random(),len=3+random()**5*88
    arc(x,y,signed()*.06,len,.49+random()*.73,signed()*len*.025,(i,u,v)=>{
      checks[i]=max(checks[i],exp(-v*v*1.5)*(1-u*u)*clamp(.45+.33*fibre[i]+.27*grain[i]))
    })
  }
  for(let j=0;j<284;j++){
    const x=n*random(),y=n*random(),h=.42+random()*.8,len=4+random()**3*49
    const a=signed()*PI,b=signed()*len*.07,weight=.16+random()**2*.69
    arc(x,y,a,len,h,b,(i,u,v)=>{
      const f=clamp(1-u*u-v*v+.18*pores[i])*weight
      scuffs[i]+=f
      dent[i]+=f*(.3+v)
    })
  }
  for(let i=0;i<n*n;i++){
    const x=i%n,y=floor(i/n),u=x/n,v=y/n
    const k=knots[i],p=pores[i],a=creases[i],f=fibre[i],g=grain[i],cut=checks[i],s=scuffs[i]
    // Integer count across V keeps every ring continuous across the tile.
    const radial=tau*(v*12+.68*rolls[i]+.12*cos(tau*(2*u-v)))
    const phase=178*v+3.81*rolls[i]+.195*g+.161*a+.17*bend[i]+.737*tone[i]+.57*sin(radial)
    const line=frac(phase)
    const dense=gate(line,.68,.88)*gate(line,1,.93)
    const vessels=gate(p+.46*a+.43*f,.44,1.41)*(.27+dense*.42+gate(g,-.2,1.3)*.53)
    const growth=sin(phase*tau)*4.5+cos(phase*tau*.5+sin(radial))*3.4
    const raw=gate(old[i]+.46*lacquer[i]+glaze[i]*.51,.88,1.52)
    const variation=tone[i]*13+g*12+a*6+p*5+f*36+growth-dense*14+s*104-cut*107-k*78-62*vessels+signed()*4
    const h=.083*f+.036*p+.04*g+.061*a+.016*growth-.039*dense-.41*cut-.17*k-.24*vessels-.42*dent[i]+.075*lacquer[i]+.071*raw
    const ao=.991-.28*vessels-.135*k-.39*cut-.084*dense
    const roughness=.374+.102*glaze[i]+.068*lacquer[i]+.032*g+.34*raw+.175*cut+.09*vessels+.145*s
    sample(i,148+variation+raw*10,151+variation+raw*11-k*5,152+variation+raw*19-k*6,h*1.23,ao,roughness)
  }
}
async function main(){
  await bake('flatwalls',1280,lime)
  await bake('flatwood',1024,walnut)
}
module.exports={bake,noise,field,arc,index,detail,random,signed,gate,clamp,frac,lerp,seed:v=>{seed=v}}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
