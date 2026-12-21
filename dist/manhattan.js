import * as T from 'three'
import {perimeter,plantroom} from './perimeter.js'
import {serviceWindows} from './facade.js'
import {landmarks} from './landmarks.js'
import {horizon} from './skyline.js'

const pi=Math.PI
// The rear walls of the existing streets are part of the layout. Keep the
// original survey, down to the non-integer plot offsets, and advance the
// existing district stream to exactly the same point before placing debris.
// The new city's surface choices and roof fittings never use this stream.
function streetLots(k,add){
  const skip=n=>{for(let i=0;i<n;i++)k.rand()}
  skip(6632) // retired frontage canvas and its variation table
  let id=0
  for(let side of [-1,1]){
    function plot(x,z,w,d,h,service=-1){
      skip(7)
      x*=side
      k.wall(x,h*.5-1,z,w,h+2,d)
      if(z>=-148)add({x,z,w,d,h,service,side,id})
      id++
    }
    for(let i=0;i<8;i++)plot(31,6-12*i-(i>3?14:0),12,11.94,13+Math.floor(k.rand()*6)*3.1,i+(side>0?8:0))
    for(let i=0;i<13;i++)plot(10+k.rand()*2+6.5,-109-13*i,13,12.91,12+Math.floor(k.rand()*6)*3.1)
    for(let j=0;j<6;j++)plot(16,22+j*12,12,11.97,15+k.rand()*9,j<3?16+j+(side>0?3:0):-1)
    for(let j=0;j<6;j++)for(let s of [-1,1])plot(44+14*j,-43+s*14,13.9,13,16+k.rand()*11)
    skip(side<0?600:914) // retired remote lots
  }
}
const palette=[0xfaf2e4,0xfbfafa,0xf6d9c1,0xdad3ca,0xe5dbbd,0xd4d4d0,0xf5e7dc,0xceb39b]
const wards=[
  [0,7,0,1,0,3,1,7, 0,2,1,0, 7,1,3,2,7,1,0,3,7, 7,0,2,1,7,3, 0,2,7,3,1,0,2,1,7,3,7,0],
  [7,0,1,0,3,1,7,0, 7,0,3,1, 0,7,1,2,3,1,2,1,0, 0,1,3,7,0,2, 3,7,0,1,2,7,0,3,3,1,0,2]
]

// For each shell pack the exterior faces into the existing static city
// buffers. Every segment of a landmark shares its transform with its crown.
// The first UV coordinate encodes the frontage tile in its upper bits.
function frontage(k,material,survey){
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(60),3)
  const n=new T.BufferAttribute(new Float32Array(60),3),uv=new T.BufferAttribute(new Float32Array(40),2)
  const color=new T.BufferAttribute(new Float32Array(60),3)
  const tint=new T.Color(),a=new T.Vector3(),b=new T.Vector3()
  g.setAttribute('position',p).setAttribute('normal',n).setAttribute('uv',uv).setAttribute('color',color)
  const tris=new T.Uint16BufferAttribute([0,1,2],1)
  const quads=Array.from({length:6},(_,i)=>new T.Uint16BufferAttribute(
    Array.from({length:i*6},(_,j)=>4*Math.floor(j/6)+[0,1,2,0,2,3][j%6]),1))
  let m=0,number=0
  function face(points,tex,style,base){
    tint.set(base)
    a.fromArray(points[1]);b.fromArray(points[2])
    const start=points[0]
    a.x-=start[0];a.y-=start[1];a.z-=start[2]
    b.x-=start[0];b.y-=start[1];b.z-=start[2]
    a.cross(b).normalize()
    const u0=256*style+number%8,v0=(number*5>>2)%8
    for(let j=0;j<points.length;j++){
      p.setXYZ(m,...points[j]);n.setXYZ(m,a.x,a.y,a.z)
      uv.setXY(m,u0+tex[j][0],v0+tex[j][1])
      const v=j<2&&style<8?.76:1
      color.setXYZ(m++,tint.r*v,tint.g*v,tint.b*v)
    }
    number++
  }
  function flush(x=0,y=0,z=0){
    for(const attr of [p,n,uv,color])attr.count=m
    g.index=m===3?tris:quads[m/4]
    k.mesh(g,x,y,z,0xffffff,material)
    m=0
  }
  function panel(points,tex,style,base=0xffffff){
    face(points,tex,style,base);flush()
  }
  function slab(x,y,z,w,d,height,style,base=0xffffff,floors,colsX,colsZ,cap=true){
    const pitch=style===5?1.54:style===3?3.06:style===6?1.87:2.33
    const rows=floors||Math.max(1,Math.round(height/3.26))
    const W=w*.5,D=d*.5
    const lo=[[-W,0,D],[W,0,D],[W,0,-D],[-W,0,-D]]
    const hi=lo.map(([s,,t])=>[s,height,t])
    for(let j=0;j<4;j++){
      const a=(j+1)%4
      const cols=(j%2?colsZ:colsX)||Math.max(2,Math.round((j%2?d:w)/pitch))
      face([lo[j],lo[a],hi[a],hi[j]],[[0,0],[cols,0],[cols,rows],[0,rows]],style,base)
    }
    if(cap)face(hi,[[0,0],[1,0],[1,1],[0,1]],8,style>7?base:0x534f4a)
    flush(x,y,z)
    if(height>1.9){
      const mid=k.world(x,y+height,z)
      survey(mid.x,mid.z,w,d,mid.y)
    }
  }
  return {slab,panel}
}
function edge(k,b,slab){
  const {x,z,w,d,h,id,service,side}=b
  const levels=Math.max(3,Math.round(h/3.2)),style=wards[side>0?1:0][id%39]
  const corner=z===22||z===-30||z===-92?-1:z===6||z===-56?1:0
  if(service>=0){
    // Recess the core behind the open sashes. At the exposed ends, a
    // short return closes the reveal where the two jambs meet.
    const D=d-(corner?.408:0)
    k.box(x+side*.204,h/2-1,z-corner*.204,w-.408,h+1.96,D,0x594738,'brick')
    if(corner){
      k.at(x,0,z+corner*d*.5,corner>0?0:pi,()=>serviceWindows(k,h,w,service+24))
      k.box(x-side*(w*.5-.218),h*.5-1,z+corner*(d*.5-.218),.407,h+2,.407,0xb69c84,'brick')
    }
    k.at(x-side*w*.5,0,z,-side*pi/2,()=>serviceWindows(k,h,d,service))
    k.box(x,h-.055,z,w,.105,d,0x857968,'concrete')
  }else{
    slab(x,0,z,w,d,h,style,palette[(id*3+5)%8],levels,5,5,false)
    k.box(x,-1.05,z,w,2.1,d,0x474337)
  }
  k.plane(x,h,z,w,d,0xafa89d,'roof',-pi/2)
  perimeter(k,{...b,levels,style,corner})
}

// Blocks follow the continuation of the two streets. Each frontage
// schedule pairs a material family with its roof height in metres. Street
// widths are kept open across adjoining runs, including the service alleys.
// r brick, a apartment, c cast iron, w warehouse, l limestone, g glass,
// b bronze and t brownstone. Slender towers are grouped around the two
// distant centres, leaving clear views down the canal in both directions.
const downtown=[
  [-113,18,'t20 w16 r25 c19 a29 r16','a19 w25 w21 c23 t16 r17'],
  [-139,21,'c23 r22 l33 w20 b34 r24 a27','r16 t21 r24 a27 c20 r29 w25'],
  [-170,21,'w16 t23 r21 g34 a33 t18 c24 w26','t21 r15 a23 c20 l29 t25 w17'],
  [-196,19,'a28 b31 l36 w22 g42 a27 r35 g24','l29 a26 w24 b36 t27 r21 g35 a31']
]
const uptown=[
  [26,16,'a25 w19 r16 c23 r21 t24','r22 t26 r16 w19 w21 a28 c16'],
  [49,20,'l30 t15 r19 a24 w17 g32 a25','c18 a23 t18 r16 w24 w19 c15'],
  [76,21,'a24 w20 l27 t19 c26 r23 r17','w19 c20 b32 a26 r21 r24 t19'],
  [105,19,'a20 r16 t19 t25 w25 b32 c19 l32','r19 l21 c23 r18 t21 a24 c20 g27'],
  [135,24,'t21 b31 l29 r21 g33 c25 w29 a23','a24 t28 l33 r29 w17 c26 b37 a21'],
  [166,20,'l35 t26 w28 g34 b39 r24 a29 b36','r24 w27 l31 a26 g38 a29 w23 c28'],
  [195,18,'b28 a30 g41 r23 t30 l42 c33 g32','a26 g33 w29 b39 l35 r28 c31 l29']
]
const west=[
  [49,'w19 r24 c19 t21','r23 c18 w17 a21'],
  [66,'c25 a18 r18 w23','t18 c20 g26 w19'],
  [84,'l34 w20 c24 r21','w22 t18 c26 b28'],
  [103,'t24 a29 b31 t18','a26 w23 r21 c25'],
  [123,'r16 g38 l34 c23','t27 r24 w19 a17']
]
const east=[
  [49,'r22 c17 a25 t19','w17 w19 c25 r16'],
  [66,'t26 w17 w25 c19','c24 t23 r21 t17'],
  [84,'a18 a27 c23 w18','r19 c17 w22 a26'],
  [103,'w19 g34 r28 a24','w18 r24 t26 b36'],
  [123,'r25 t22 b23 w25','a21 a29 w16 r22']
]
// Position the ridges of the skyline individually. The block heights of
// the mechanical floors are included in these envelopes.
const ridges=[
  // civic centre, financial district and Tribeca
  [-10,-162,16,14,'w13'],[6,-178,15,15,'r18'],[15,-162,10,10,'c16'],
  [-7,-207,18,17,'l24'],[11,-218,12,14,'b30'],[25,-222,12,16,'a32'],
  [-23,-215,11,13,'r32'],[-49,-221,13,16,'b42'],[-63,-215,13,12,'l38'],
  [-89,-220,18,17,'g49'],[-110,-217,12,20,'a37'],[-130,-219,16,14,'w23'],
  [-54,-244,12,16,'l47'],[-8,-243,14,16,'g35'],[12,-239,16,17,'a31'],
  [35,-246,11,13,'g53'],[47,-219,15,16,'l34'],[65,-224,18,19,'w29'],
  [84,-217,14,17,'a37'],[100,-222,15,14,'c31'],[116,-216,11,14,'b46'],
  [93,-249,22,17,'g45'],[117,-248,14,20,'a29'],[143,-228,14,15,'l49'],
  [-34,-264,14,17,'b43'],[-56,-276,17,16,'g58'],[-83,-271,14,15,'b54'],
  [-98,-245,19,19,'a32'],[-116,-260,11,15,'l64'],[-140,-250,16,23,'g45'],
  [34,-275,12,10,'l42'],[48,-283,10,18,'b52'],[70,-289,17,22,'g40'],
  [98,-276,13,20,'b46'],[127,-282,18,16,'g58'],
  // lower Broadway and the staggered Midtown spine
  [3,99,19,16,'w17'],[-10,118,15,17,'r18'],[7,142,19,17,'a26'],
  [-7,167,12,16,'b24'],[10,189,15,18,'t28'],
  [-18,220,22,19,'a36'],[2,223,13,15,'l31'],[18,218,15,20,'a42'],
  [43,216,20,17,'b35'],[64,226,15,16,'l48'],[82,218,16,22,'g35'],
  [-46,227,18,20,'l39'],[-68,217,19,17,'b36'],[-89,223,17,22,'g56'],
  [0,253,13,18,'g51'],[-61,256,16,23,'b63'],[72,258,18,18,'b43'],
  [93,252,18,24,'l59'],[-86,265,15,17,'l45'],[-103,252,14,22,'a33'],
  [-125,238,19,20,'g48'],[111,229,17,19,'b36'],[-122,277,12,19,'g51'],
  [134,243,21,18,'g47'],[120,268,15,11,'l58'],[-49,291,9,10,'g73'],
  [48,282,11,13,'b57'],[23,279,8,11,'g68'],[-16,282,11,12,'l43'],
  // ends of the cross street
  [-135,-50,19,14,'w18'],[-141,-31,14,16,'c23'],[136,-37,17,18,'a22'],
  [138,-58,12,12,'r25'],[151,-16,14,17,'t23'],[-151,-70,13,22,'b31']
]
export function outerLots(add){
  for(let rows of [west,east])for(const [X,south,north] of rows){
    const side=rows===west?-1:1
    for(const run of [north,south]){
      let z=run===south?-99:-21
      const lengths=run===south?[8,9,8,9]:X%2?[10,9,8,9]:[8,10,9,9]
      for(const [j,v] of run.split(' ').entries()){
        const d=lengths[j]
        add(side*X,z+d/2,X===49?16:15,d-.16,v)
        z+=d
      }
    }
  }
  for(let block of [downtown,uptown])for(const [z,d,l,r] of block){
    for(let side of [-1,1]){
      let x=Math.abs(z)<100?23:Math.abs(z)<150&&z<0?26:21
      const row=(side<0?l:r).split(' ')
      for(const [j,v] of row.entries()){
        const width=[15,12,18,14,17,13,14,16,12][(j*5+Math.abs(z)+(side>0?2:0))%9]
        add(side*(x+width*.5),z,width-.18,d,v)
        x+=width+(j===3?6:0)
      }
    }
  }
  for(const a of ridges)add(...a)
  // The high-rise ribbon beyond the side streets has its own spacing,
  // with a wider band of residential slabs toward the river.
  for(let side of [-1,1]){
    const spine=side<0?'g38 a32 a45 l29 b47 a32 r28 g49 b36 a42 c25 t27 w31 a37 g45 b41':
      'a26 r28 w35 t27 l38 r25 t30 l44 w28 w35 b27 r21 l47 a29 g38 a28'
    const bank=side<0?'b37 g62 l41 b52 l49 l40 a46 g57 r27 l46 a35 g42 b52 r28 a42':
      'w33 l42 b36 l37 a47 g52 b34 w40 g55 a42 b36 g38 a40 r39 l43'
    for(const [i,v] of spine.split(' ').entries())
      add(side*(167+i*7%12),-219+i*29,15+i*7%6,16+i*3%9,v)
    for(const [i,v] of bank.split(' ').entries())
      add(side*(209+i*13%17),-238+i*33,16+i*5%9,19+i*7%11,v)
  }
}

export function manhattan(k,{material,survey}){
  const {slab,panel}=frontage(k,material,survey)
  for(const o of k.walls)if(o.dy>3&&o.dx>3&&o.dz>3)survey(o.x,o.z,o.dx*2,o.dz*2,o.y+o.dy)
  streetLots(k,b=>edge(k,b,slab))
  let id=0
  outerLots((x,z,w,d,code)=>{
    const style='racwlgbt'.indexOf(code[0]),top=+code.slice(1),r=Math.hypot(x,z+42)
    const tone=palette[(id*3+Math.floor(w)+top)%palette.length]
    const metal=style===5||style===6
    const tint=metal?[0xc6d5de,0xe8f4ff,0xa1b7ba,0xb8ccdf,0xeeeae6][id%5]:tone
    const story=(style===3?3.69:style===5?3.45:3.14)*(1-.43*T.MathUtils.smoothstep(r,96,300))
    const steps=top>=43&&style!==5?2:top>=25&&style!==3||style===4?1:0
    let y=-2
    for(let j=0;j<=steps;j++){
      const high=j===steps?top:Math.round(top*(j===1?.847:.50+.062*(id%4)))
      const rows=Math.max(1,Math.round((high-y)/story))
      slab(x,y,z,w,d,high-y,style,tint,rows)
      // Projecting sill course, parapet coping, and a dark cap below
      // office machinery. No inner slabs or redundant back ceilings.
      if(j<steps||r<157||style===4)slab(x,high-.39,z,w+.12,d+.12,.49,8,style===4?0xc0b39e:metal?0x434b52:0x675b50)
      y=high
      if(j<steps){
        x+=w*((id+j)%3-1)*.068; z+=d*(id%2?.056:-.053)
        w*=style===5?.812:.69+.061*(id%3)
        d*=.68+.027*((id+j)%5)
      }
    }
    const hub=1.61+.34*(id%5)
    const tintTop=[0x63524a,0x93908a,0x7a6550,0x4a5255][id%4]
    const crown=id%6!==1||top>42
    const cw=w*(.26+.051*(id%5)),cd=d*(.29+.038*(id%4))
    if(crown)slab(x-w*.09,top,z+d*.08,cw,cd,hub,9,tintTop)
    if(r<172)plantroom(k,x,z,top,w,d,cw,cd,hub,crown,id,r)
    if(id%6===3||top>42){
      const mast=1.45+id*37%5
      k.box(x,top+hub+mast*.5,z,.18,mast,.18,0x44464a)
      if(id%3===2)k.box(x,top+hub+mast*.78,z,1.32,.12,.14,0x514438)
    }
    if(id%5===4||r<107&&id%2){
      slab(x+w*.33,top,z-d*.16,.84,1.38,hub*1.27,8,0x754d3e)
    }
    id++
  })
  landmarks(k,slab,panel)
  horizon(k,material)
}
