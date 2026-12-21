#!/usr/bin/env node
// Offline contact-scale detail. Reuse both the relief baker and the CC0
// steel scan credited in CREDITS.txt. No scene noise is sampled at runtime.
const {bake,noise,field,arc,index,detail,random,signed,gate,clamp,frac,lerp,seed}=require('./flat-surfaces.cjs')
const {min,max,sin,cos,abs,exp,pow,sqrt,PI}=Math
const tau=2*PI
async function carting(put){
  const n=896
  seed(12789)
  const patina=noise(7,6,6),runs=noise(128,3,3),frost=noise(87,69,4)
  const grit=await detail('rusty_metal_04'),dent=field(),bare=field(),bloom=field(),wick=field()
  // Corrosion advances radially under the paint film. A rivulet starts at
  // each breach and drains down. Hard impacts leave a hollow and raised lip.
  for(let j=0;j<1660;j++){
    const x=random()*n,y=random()*n,r=.55+5.8*pow(random(),5)
    const l=r*(.5+random()),h=r*(.37+.72*random())
    arc(x,y,signed()*PI,l*1.8,h*1.96,.1,(i,u,v)=>{
      const d=sqrt(u*u+v*v)
      const q=d+.142*frost[i]+.113*grit[i]
      bloom[i]=max(bloom[i],gate(q,1,.34))
      bare[i]=max(bare[i],gate(q,.62,.24))
      dent[i]+=r*.11*(.42*gate(abs(d-.73),.2,0)-gate(d,.68,.28))
    })
    if(j%4===0)continue
    const length=4+random()*r*7
    arc(x,y+length*.86,PI*.5,length,.7+r*.4,signed()*.73,(i,u,v)=>{
      wick[i]=max(wick[i],gate(abs(v),1,.03)*(.53-.47*u))
    })
  }
  for(let j=0;j<188;j++){
    const a=PI*.5*(j%3?1:0)+signed()*.53,x=random()*n,y=random()*n
    for(let f=0;f<1+j%3;f++)arc(x+signed()*3,y+signed()*4,a,2+random()*33,.39+random()*.65,signed()*.52,(i,u,v)=>{
      const score=gate(abs(v),1,.4)*gate(abs(u),1,.34)*(.86+grit[i]*.35)
      bare[i]=max(bare[i],score)
      dent[i]-=.52*score
    })
  }
  for(let i=0;i<n*n;i++){
    const p=patina[i],f=frost[i],g=grit[i],r=runs[i],d=dent[i]
    const flake=gate(p*.9+f*.54+g*.25+r*.21,1.084,1.53)
    const chip=clamp(bare[i]+flake),rust=clamp(.66*bloom[i]+.61*wick[i]+.75*flake)
    const raw=gate(g+.53*f-.3*p,.21,.98)*chip
    const L=224+p*22+r*15+g*21+f*8+signed()*7+d*24
    const tone=153+57*f+31*g-19*p+25*signed()
    const cut=clamp(chip+rust*.95)
    const black=61*wick[i]
    const oxide=lerp(tone,205,raw)
    put(i,lerp(L,oxide,cut)-black,lerp(L,oxide*(.53+.4*raw),cut)-black,lerp(L+1,oxide*(.24+.64*raw),cut)-black,
      g*.095+f*.068+.154*r+.91*d+.42*rust-.49*chip+signed()*.053,
      .98+.04*g-.21*chip-.08*rust+.29*d,.43+.09*f+.07*r+.052*p+rust*.36-raw*.38,.25-.17*rust+raw*.69)
  }
}
function film(put){
  const n=384
  seed(1957)
  const p=noise(8,4,3),q=noise(59,22,3),crease=field()
  for(let j=0;j<96;j++){
    const y=random()*n,w=1+pow(random(),2)*7
    arc(random()*n,y,PI*.5+signed()*(.21+y/n),12+random()*68,w,signed()*9,(i,x,t)=>{
      crease[i]+=w*gate(abs(x),1,.21)*(.39*exp(-3*t*t)-.55*exp(-5*(t-.74)**2))
    })
  }
  for(let i=0;i<n*n;i++){
    const u=i%n/n,v=Math.floor(i/n)/n
    const wrinkle=abs(sin(PI*(41*u+.53*p[i]+.13*q[i]))),pleat=1/(1+18*wrinkle**2)
    const pull=(1-v)*1.32+.28
    const c=crease[i],g=q[i],value=192+21*p[i]+9*g-63*pleat+18*c
    put(i,value,value+1,value+3,c*1.31+.18*g+.67*p[i]-pleat*pull+signed()*.04,.98-.26*pleat+.14*min(0,c),.27-.07*pleat+.053*g+.037*p[i])
  }
}
function tread(put){
  const n=128
  seed(1517)
  for(let i=0;i<n*n;i++){
    const u=i%n/n-.5,d=abs(u),v=Math.floor(i/n)/n
    const chevron=abs(frac(v*3-d*1.73+(u<0?.14:0))-.5)
    const gap=max(gate(chevron,.34,.43),gate(abs(d-.163),.025,.012))*gate(d,.31,.276)
    const wire=gate(abs(d-.334),.018,.005)+gate(abs(d-.423),.014,.006)
    const g=signed(),value=215+26*g-39*gap+wire*19
    put(i,value,value-1,value-1,.23*g-3.6*gap+.79*wire,1-.44*gap,.67+.11*g+.11*gap)
  }
}
function fibre(put){
  const n=256
  seed(7451)
  const leather=noise(7,5,5),pore=noise(46,56,3),straw=field()
  for(let j=0;j<1803;j++)arc(random()*n,random()*n,signed()*PI,1+random()*7,.33+random(),0,(i,u,v)=>{
    straw[i]+=(j%2?1:-1)*gate(abs(v),1,.04)*gate(abs(u),1,.2)
  })
  for(let i=0;i<n*n;i++){
    const p=leather[i],a=straw[i],g=pore[i],L=220+21*p+13*g+22*a+signed()*10
    put(i,L+2,L,L-4,.115*a+.23*g+.43*p+signed()*.061,.99+.1*g-.02*abs(a),.74+.1*p+.084*g)
  }
}
async function main(){
  await bake('carting',896,carting)
  await bake('polyfilm',384,film)
  await bake('retread',128,tread)
  await bake('hide',256,fibre)
}
main().catch(e=>{console.error(e);process.exitCode=1})
