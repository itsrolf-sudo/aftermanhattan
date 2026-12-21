import * as T from 'three'
import {turning} from './turnings.js'

const pi=Math.PI,H=pi/2,steel='galvanized',enamel='haul'
const zinc=0xfff9e9,alloy=0xddd9cd,black=0x292926,gun=0x6a6259,ox=0x996248
const sides=[-1,1]
const point=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function surface(p,u,i,n,c){
  const g=new T.BufferGeometry()
  const attr=(key,data,stride=3)=>g.setAttribute(key,new T.Float32BufferAttribute(data,stride))
  attr('position',p);attr('uv',u,2);g.setIndex(i)
  if(n)attr('normal',n)
  else g.computeVertexNormals()
  if(c)attr('color',c)
  return g
}

// Turn the bead, rounded road tread and rolled rim around a common axle.
// Keep the tyre mould the same size all the way around the contact strip.
function hoop(tire){
  const profile=tire?[
    [.298,-.012,.008,.54],[.312,-.021,.043,.89],[.326,-.017,.196,1],
    [.334,-.009,.33,1],[.336,.002,.524,1],[.332,.012,.714,1],
    [.326,.017,.804,1],[.312,.021,.956,.89],[.298,.012,.994,.54]
  ]:[
    [.303,.014,0,.7],[.291,.014,.012,1],[.281,.005,.026,.79],
    [.281,-.005,.036,.79],[.291,-.014,.05,1],[.303,-.014,.062,.7]
  ]
  const p=[],n=[],u=[],i=[],c=[],stride=profile.length
  for(let j=0;j<=44;j++){
    const a=j*2*pi/44,x=Math.cos(a),y=Math.sin(a)
    for(let l=0;l<stride;l++){
      const [r,z,s,v]=profile[l],b=profile[Math.max(l-1,0)],e=profile[Math.min(l+1,stride-1)]
      const dr=e[0]-b[0],dz=e[1]-b[1],len=Math.hypot(dr,dz)
      n.push(x*dz/len,y*dz/len,-dr/len)
      p.push(r*x,r*y,z);c.push(v,v,v)
      if(tire)u.push(s,j)
      else u.push(s/.7,j*2.58/44)
      const f=j*stride+l
      if(j<44&&l<stride-1)i.push(f,f+stride,f+1,f+1,f+stride,f+stride+1)
    }
  }
  return turning(surface(p,u,i,n,c),44,tire?[0,2,4,6,8]:[0,1,4,5],true)
}
let tyre,rim
function wheel(k,rear,stripped){
  const {mesh,cyl,rod}=k
  mesh(tyre??=hoop(true),0,0,0,stripped?0x413d39:0x363532,'tire')
  mesh(rim??=hoop(false),0,0,0,stripped?0xb9a895:zinc,steel)
  cyl(0,0,0,.012,.161,gun,steel,8,H)
  cyl(0,0,0,.017,.078,alloy,steel,8,H)
  for(let s of sides){
    cyl(0,0,s*.036,.029,.009,alloy,steel,9,H)
    cyl(0,0,s*.073,.015,.013,alloy,steel,6,H)
  }
  // Two-cross lacing on alternating flanges, individual steel wires.
  const spokes=rear?32:28
  for(let j=0;j<spokes;j++){
    const a=2*pi*j/spokes+(rear?.168:.043),b=a+(j%4<2?-1:1)*8*pi/spokes
    rod([.024*Math.cos(b),.024*Math.sin(b),j%2?.036:-.036],
      [.285*Math.cos(a),.285*Math.sin(a),0],.00145,(j*7)%5?0xc7b198:ox,steel,3)
  }
  const a=rear?.168-pi/spokes:.043+pi/spokes
  rod([.26*Math.cos(a),.26*Math.sin(a),0],[.282*Math.cos(a),.282*Math.sin(a),0],.0045,black,steel,5)
}

// A leather saddle drawn over a sprung steel cantle. The wide, depressed
// back narrows to a pommel and has a lip under the rolled edge.
function saddle(k,sweep){
  const {mesh,rod,cyl}=k
  const p=[],u=[],i=[],c=[]
  const sections=[[-.391,.918,.043,.014],[-.374,.919,.077,.022],[-.339,.918,.086,.023],
    [-.293,.915,.074,.022],[-.26,.914,.047,.019],[-.215,.918,.032,.018],
    [-.134,.925,.03,.016],[-.118,.926,.022,.014],[-.111,.926,.008,.006]]
  for(const [x,y,w,h] of sections){
    const base=p.length/3
    for(let j=0;j<12;j++){
      const a=j*pi/6,s=Math.sin(a),v=Math.cos(a)
      const z=w*Math.sign(v)*Math.pow(Math.abs(v),.73),dy=h*Math.sign(s)*Math.pow(Math.abs(s),.72)
      const shade=s<-.2?.38:1
      p.push(x,y+dy-(s>0&&w>.05?.005*s**6:0),z)
      u.push((x+.4)*3.6,j/12);c.push(shade,shade,shade)
      const f=base+j,e=base+(j+1)%12
      if(base)i.push(f-12,f,e,e,e-12,f-12)
    }
  }
  const end=p.length/3-12
  for(let j=1;j<11;j++)i.push(0,j,j+1,end,end+j+1,end+j)
  mesh(surface(p,u,i,null,c),0,0,0,0x8a4933,'saddle')
  for(const s of sides){
    sweep(sections.map(([x,y,w,h])=>[x,y-.52*h,.91*w*s]),.0026,0xcd9770,11,4,'metal')
    for(let j of [1,3,6]){
      const [x,y,w]=sections[j]
      cyl(x,y+.002,w*s,.0055,.005,zinc,steel,6,H)
    }
    const spring=[]
    for(let j=0;j<=21;j++){
      const a=j*pi*6/21
      spring.push([-.343+.016*Math.cos(a),.854+.048*j/21,.052*s+.016*Math.sin(a)])
    }
    sweep(spring,.0036,alloy,21,3)
    sweep([[-.346,.857,.052*s],[-.314,.857,.022*s],[-.221,.858,.021*s],[-.153,.915,.005*s]],.005,gun,6)
  }
  cyl(-.256,.863,0,.016,.069,alloy,steel,7,H)
}

export function cycle(k,frame,stripped){
  const {at,mesh,box,cyl,rod,beam,shadow}=k
  function sweep(path,width,color,steps=7,seg=5,m=steel){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const g=new T.TubeGeometry(curve,steps,width,seg)
    const uv=g.attributes.uv,scale=m===enamel?1.2:.7,length=curve.getLength()/scale
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*2*pi*width/scale+.35,uv.getX(j)*length)
    mesh(g,0,0,0,color,m)
  }
  // The inboard edge of the old shelf is .284 m from the centreline.
  // Four through-bolts per shoe and a fillet collar take the rack load.
  for(let side of sides){
    const x=.402*side,c=stripped?0xc99937:0xd6cdbb,z=-.199
    sweep([[x-.155,.019,z],[x-.155,.612,z],[x-.133,.693,z],[x-.082,.718,z],
      [x+.081,.718,z],[x+.135,.693,z],[x+.155,.612,z],[x+.155,.019,z]],.0215,c,16,7,enamel)
    for(let s of sides){
      const a=x+.155*s
      box(a,.008,z,.141,.016,.124,gun,enamel)
      cyl(a,.029,z,.037,.031,ox,steel,8,0,0,0,.027)
      for(let t of sides)for(let e of sides)cyl(a+.049*t,.022,z+.041*e,.009,.014,alloy,steel,6)
      shadow(a,0,z,.231,.192,.51)
    }
  }
  for(let s of sides){
    if(stripped&&s>0)continue
    at(s*.54,.336,0,s>0?.055:0,()=>wheel(k,s<0,stripped))
    shadow(s*.54,0,0,.282,.1,.66)
  }
  const crank=[-.096,.285,0],seat=[-.237,.818,0],head=[.302,.811,0],foot=[.347,.663,0]
  const accent=stripped?0x204449:0xe09339
  const tube=(a,b,r,c=frame)=>rod(a,b,r,c,enamel,9)
  const band=(a,b,t,w,r,c=alloy)=>rod(point(a,b,t),point(a,b,t+w),r,c,steel,8)
  tube(seat,crank,.016)
  tube(head,foot,.0235)
  tube(point(seat,crank,.04),point(head,foot,.18),.015)
  const lug=point(foot,head,.095)
  tube(lug,crank,.021)
  for(let t of [.12,.16,.646,.681])band(lug,crank,t,.014,.022,0xffdc93)
  band(seat,crank,-.017,.043,.019,gun)
  band(head,foot,-.044,.094,.026)
  band(head,foot,.96,.108,.026,gun)
  band(head,foot,.91,.036,.0246,zinc)
  // Head badge, pressed fork crown, dropouts and tapering stays.
  cyl(.348,.74,0,.013,.004,0xe9c582,steel,6,0,0,-1.28)
  cyl(.347,.738,0,.007,.009,0x933721,enamel,6,0,0,-1.28)
  cyl(...foot,.02,.087,frame,enamel,8,H)
  for(let s of sides){
    const rear=[-.54,.336,.061*s]
    const end=stripped?[.461,.163,s*.069]:[.54+.0034*s,.336,s*.059]
    sweep([[seat[0],.803,.007*s],[-.284,.737,.031*s],[-.38,.586,.053*s],rear],.009,accent,5,6,enamel)
    sweep([[crank[0],crank[1],.024*s],[-.178,.295,.041*s],[-.387,.317,.058*s],rear],.011,frame,4,5,enamel)
    sweep([[foot[0],foot[1],.034*s],[.372,.589,.05*s],[.451,.398,.059*s],end],.0135,frame,6,7,enamel)
    for(const pos of [rear,end])cyl(...pos,.021,.014,stripped?ox:gun,steel,7,H)
    if(!stripped||s<0)cyl(end[0],end[1],end[2]+s*.012,.013,.015,alloy,steel,6,H)
  }
  // Seized single speed. Narrow chainline clears the crank, tyre and
  // right stays. The stripped bike has thrown the chain off its ring.
  cyl(...crank,.03,.089,gun,steel,7,H)
  cyl(...crank,.017,.187,alloy,steel,7,H)
  cyl(-.54,.336,.05,.047,.012,gun,steel,15,H)
  mesh(new T.TorusGeometry(.087,.007,5,28),-.096,.285,.057,alloy,steel)
  for(let j=0;j<5;j++){
    const a=j*2*pi/5
    beam([-.096,.285,.057],[-.096+.087*Math.cos(a),.285+.087*Math.sin(a),.057],.017,.008,gun,steel)
  }
  const chain=[[-.54,.385,.05],[-.276,.382,.053],[-.096,.38,.057],[-.03,.352,.057],
    [-.001,.285,.057],[-.028,.218,.057],[-.09,.19,.057],
    [-.34,stripped?.123:.222,.051],[-.54,.287,.05],[-.59,.335,.05],[-.54,.385,.05]]
  if(stripped)chain.splice(1,6,[-.237,.275,.071],[-.098,.299,.078],[-.074,.27,.078],[-.135,.173,.073])
  sweep(chain,.0064,0x57402c,30,4)
  for(let s of sides){
    const x=-.096+.139*s,y=.285+.098*s,z=.134*s
    beam([-.096,.285,.083*s],[x,y,.089*s],.022,.016,alloy,steel)
    cyl(x,y,z,.009,.11,gun,steel,5,H)
    for(let t of sides){
      box(x+.035*t,y,z,.013,.021,.09,black,'metal')
      box(x+.042*t,y,z,.003,.011,.061,0xf29830,'metal')
      box(x,y,z+.041*t,.072,.018,.008,gun,steel)
    }
  }
  if(!stripped){
    rod(seat,[-.255,.864,0],.014,alloy,steel,8)
    saddle(k,sweep)
  }else cyl(...seat,.013,.02,black,'metal',7,0,0,.255)

  // Swept-back bars, separate brake levers, lined housings and calliper.
  rod(head,[.268,.912,0],.016,zinc,steel,9)
  rod([.268,.912,0],[.387,.938,0],.016,alloy,steel,9)
  cyl(.387,.938,0,.022,.047,gun,steel,9,H)
  for(let s of sides){
    const a=[.324,.975,.19*s],b=[.201,.988,.247*s]
    sweep([[.387,.938,0],[.393,.948,.121*s],[.381,.966,.165*s],a,b],.0125,zinc,9,7)
    rod(a,b,.0197,black,'metal',9)
    band(a,b,.022,.032,.0205,alloy)
    band(a,b,.94,.065,.021,black)
    rod(a,[.33,.937,.151*s],.01,alloy,steel,6)
    sweep([[.33,.937,.151*s],[.326,.929,.178*s],[.224,.939,.225*s]],.0058,zinc,4)
  }
  const brake=stripped?[.508,.404,.099]:[.398,.659,.022]
  sweep([[.33,.937,.151],[.543,.847,.155],[.563,.712,.087],[.492,.686,.041],brake],.0046,black,12,5,'metal')
  sweep([[.33,.937,-.151],[.442,.866,-.141],[.438,.814,-.087],[.303,.775,-.036],[-.185,.78,-.027],[-.314,.702,-.029]],.004,black,20,4,'metal')
  for(const x of stripped?[-.34]:[-.34,.397]){
    const y=x<0?.662:.66
    sweep([[x,y-.06,-.033],[x,y,-.034],[x,y+.002,.034],[x,y-.06,.033]],.009,alloy,6)
    rod([x,y,0],x<0?[-.313,.703,0]:foot,.008,gun,steel)
    if(x<0)cyl(-.313,.702,0,.007,.068,gun,steel,6,H)
  }
  // Padlock across the seat stays and rear hoop.
  sweep([[-.279,.601,-.224],[-.279,.776,-.235],[-.279,.829,-.156],[-.279,.825,.046],
    [-.279,.783,.082],[-.279,.601,.083]],.011,0xba8b38,13,6,enamel)
  cyl(-.279,.618,-.069,.022,.368,black,'metal',8,H)
  cyl(-.279,.618,-.255,.014,.011,alloy,steel,8,H)
  box(-.279,.618,-.262,.004,.013,.005,black,'metal')
}
