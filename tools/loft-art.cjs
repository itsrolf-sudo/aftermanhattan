#!/usr/bin/env node
// Paint the house print shop atlas offline with @napi-rs/canvas.
const {createCanvas}=require('@napi-rs/canvas')
const {sin,cos,PI}=Math,H=PI/2
let seed=907705
const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const canvas=createCanvas(1536,1024),c=canvas.getContext('2d')
c.textAlign='center'
function rect(x,y,w,h,q){c.fillStyle=q;c.fillRect(x,y,w,h)}
function type(t,x,y,w,h,col,font='bold sans-serif'){
  c.fillStyle=col;c.font=font.replace(' ',' '+h+'px ');c.fillText(t,x,y,w)
}
const paper='#e6d5ab',navy='#263937',oxide='#8a3527',ink='#272324'
const signs=[
  ['ORCHARD  •  NIGHT SHIFT','BUNKS   01   +   02','Leave the lamp for the next watch.',navy],
  ['ORCHARD HOUSE   /   2','FIRST AID','Nurse on call at the dock',oxide],
  ['C.  RAMOS   /   SINCE 1987','REPAIRS','Boats • pumps • small motors',navy],
  ['ORCHARD STREET  •  4','LENDING LIBRARY','Bring a book, borrow a book.', '#493a30'],
  ['WARD C   /   LOCKER 2','CLEAN LINEN','Keep this shelf dry.', '#375755'],
  ['HOUSTON ST.  /  EAST','PIER   36','RETURN EMPTIES TO DEPOT', '#40312c'],
  ['FRAGILE     ↑      ↑','VALVES','4   •   FLOAT ASSEMBLIES', '#71452c'],
  ['L. E. S.   /   MUTUAL AID','DRESSINGS','STERILE    •    24 PCS.',oxide]
]
for(let i=0;i<8;i++){
  const [a,b,d,col]=signs[i],x=(i%2)*512,y=(i>>1)*144
  rect(x,y,512,144,col);rect(x+9,y+9,494,126,paper);rect(x+11,y+11,490,122,col)
  type(a,x+256,y+39,467,21,paper)
  type(b,x+256,y+93,463,54,paper,i===3?'bold serif':'bold sans-serif')
  type(d,x+256,y+119,462,19,paper,i<5?'italic serif':'bold monospace')
  for(const a of [21,490])for(const b of [22,123])rect(x+a,y+b,5,5,ink)
}
// Individually titled spines with raised headbands and gilt tooling.
rect(0,576,1024,224,navy)
const tones=['#66352d','#393640','#284141','#6a6545','#874e2d','#2e322b','#a7804e','#824737']
;['ESSEX','MOBY DICK','TRIANGLE','Orchard','MOTORS','NEW YORK','TIDES','Signal','Keats','HISTORY','LUTZ','REEDS','RHYMES','LES','FLOOD','BROOKLYN','WEATHER','POEMS','LIFE','REPAIR','BIKES','FIRE','OCEAN','ORIGINS','RUN','FERRIES','POWER','LIGHT','WATER','THE CITY','RIVERS','SEEDS'].forEach((title,i)=>{
  const x=i*32
  rect(x,576,32,224,tones[i%8])
  for(const n of [9,16,177,201,206])rect(x+3,576+n,26,1.5,paper)
  rect(x,576,3,224,'#0005');rect(x+28,576,3,224,'#0005')
  c.save();c.translate(x+10,677);c.rotate(-H)
  type(title,0,0,132,15,paper,'bold serif');c.restore()
  type(32-i,x+16,772,20,12,paper)
})
rect(0,800,1024,224,paper)
for(let row=0;row<14;row++)for(let col=0;col<22;col++){
  rect(12+col*22,837+row*12,19*roll()+2,2,navy)
}
type('DAILY NEWS',257,832,475,32,ink,'bold serif')
rect(48,869,167,103,'#736252')
for(let i=0;i<18;i++)rect(55+8*i,950-roll()*77,8,18+74*roll(),'#24353077')
type('STORM SURGE',344,893,209,29,oxide)
rect(0,1005,512,19,navy)
rect(512,800,512,224,'#26434a')
for(let i=0;i<500;i+=16)rect(515+i,800,1,223,'#bce5e035')
for(let i=0;i<224;i+=16)rect(513,803+i,511,1,'#bce5e035')
type('BILGE PUMP     /     24 V    •    PORT',763,831,466,21,paper,'bold monospace')
{
  const x=641
  for(let r of [16,27,60,69]){
    c.beginPath();c.arc(x,922,r,0,2*PI);c.strokeStyle=paper;c.lineWidth=1.25;c.stroke()
  }
  for(let n=0;n<6;n++){
    c.save();c.translate(x,922);c.rotate(n*PI/3)
    c.beginPath();c.moveTo(25,0);c.quadraticCurveTo(35,26,56,11);c.stroke()
    rect(64,0,3,3,paper);c.restore()
  }
}
// Dimensioned side elevation accompanying the port impeller section.
function outline(x,y,w,h,stroke=paper,width=1.2){
  c.lineWidth=width;c.strokeStyle=stroke;c.strokeRect(x,y,w,h)
}
function path(color,w,...pts){
  c.strokeStyle=color;c.lineWidth=w
  c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
for(const a of [[760,884,26,79],[766,903,14,41],[786,883,19,83],[805,896,21,54],[826,871,119,101],[945,878,26,87],[971,913,25,14],[846,857,46,14],[762,973,192,6]])outline(...a)
for(let j=0;j<10;j++)outline(830,874+j*9.8,109,4)
for(let i=0;i<6;i++)outline(763,889+13*i,20,4)
for(const x of [760,971])path(paper,1,x,885,x,845)
path(paper,1,760,859,765,856,760,853,760,856,971,856,965,852,971,856,965,859)
type('740 mm',862,852,100,12,paper,'normal monospace')
type('A — VOLUTE',640,1011,170,12,paper)
type('B — ARMATURE   /   3:10',863,1005,180,13,paper)
c.setLineDash([8,4,2,4]);path('#edc578',1,540,921,1007,921);c.setLineDash([])
// A folded, annotated navigation chart of the East River.
c.save();c.translate(1024,0)
rect(0,0,512,338,'#4e716f')
function blocks(pts){
  c.save();c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.clip()
  rect(0,0,512,338,'#dfc9a0')
  c.translate(157,125);c.rotate(-.54)
  for(let i=-19;i<19;i++)for(let j=-34;j<34;j++){
    const x=i*23,y=j*10
    rect(x,y,21,8,roll()>.1?'#98795d':'#64704b')
    rect(x+1,y+1,19,6,'#c6a378')
    for(let b=0;b<6;b++)rect(x+3*b,y,1,8,'#927d63')
  }
  c.restore()
}
blocks([0,0,356,0,358,63,337,85,325,119,263,175,177,213,131,267,83,302,30,304,0,274])
blocks([512,11,423,42,383,109,320,168,246,217,196,236,162,268,146,319,142,338,512,338])
for(let i=0;i<4;i++)path(ink,2,130+i*49,172-i*30,184+i*50,263-i*33)
path(oxide,3,10,263,216,90,314,84,406,117)
for(let i=0;i<6;i++){
  const x=106+i*22,y=180-i*18
  c.beginPath();c.arc(x,y,7,0,2*PI);c.stroke()
}
for(let i=1;i<8;i++){rect(i*64,0,1,338,'#64462688');rect(i*64+1,0,2,338,'#fff3')}
for(let i=1;i<=3;i++)rect(0,i*84,512,2,'#401a1244')
outline(8,8,496,322,ink,2)
rect(14,14,180,56,paper);outline(17,17,174,50,ink)
type('LOWER MANHATTAN',104,39,159,17,ink,'bold serif')
type('COAST SURVEY    /    1934',104,57,166,11,oxide)
type('BROOKLYN',402,277,170,17,ink,'bold serif')
c.restore()
// An old skyline print and the latest watch list.
rect(1024,338,512,166,paper)
rect(1036,349,232,134,'#bda384')
for(let i=0;i<50;i++){
  const x=1036+i*4.4,h=roll()**2*63+19
  rect(x,450-h,12,h,'#47372c')
  rect(x+3,443-h,1,11,ink)
  for(let j=0;j<h;j+=5)rect(x+4,450-j,2,2,'#debb88')
  rect(x,451,9,roll()*32,'#30221a74')
}
for(let i=0;i<160;i++)rect(1036+roll()*220,451+30*roll(),12,1,'#ffebbc55')
type('EAST RIVER   •   1961',1152,497,205,10,ink,'bold serif')
type('TIDE WATCH',1408,375,205,27,oxide)
for(const [j,s] of ['05.10    W. HUANG','12.30    C. RAMOS','17.45    A. DIAZ','23.15    G. MORRIS'].entries()){
  rect(1299,404+23*j,215,1,ink)
  type(s,1408,401+j*23,200,19,ink,'italic monospace')
}
for(let i=0;i<8;i++){
  const x=1024+(i%4)*128,y=504+(i>>2)*62
  rect(x,y,128,62,i%2?'#413732':'#3a443e')
  outline(x+6,y+6,116,50,paper)
  type('B – '+(12+i),x+64,y+44,96,35,paper,'bold monospace')
}
// Faded indigo, madder and saffron flatweave. Yarn breaks follow the weft.
c.save();c.translate(1024,628)
const dyes=['#6c2d21','#ad5432','#353e41','#cc986c','#ddddaf','#553932','#29373b']
rect(0,0,512,396,dyes[0])
function lozenge(x,y,r,j){
  c.beginPath();c.moveTo(x,y+r);c.lineTo(x+r,y);c.lineTo(x,y-r);c.lineTo(x-r,y);c.closePath();c.fillStyle=dyes[j];c.fill()
}
for(let i=0;i<11;i++)for(let j=0;j<8;j++){
  const x=56+40*i,y=59+40*j
  lozenge(x,y,20,2);lozenge(x,y,17,3);lozenge(x,y,15,1)
  for(let k=0;k<4;k++)lozenge(x+8*sin(k*H),y+8*cos(k*H),5,6)
  lozenge(x,y,4,4)
  if(i!==10&&j!==7){lozenge(x+20,y+20,12,3);lozenge(x+20,y+20,9,6);lozenge(x+20,y+20,4,1)}
}
for(let i=0;i<8;i++)outline(4+i*5,4+i*5,504-i*10,388-i*10,dyes[[2,1,3,2,2,2,3,6][i]],5)
for(let i=0;i<2;i++){
  for(let x=22;x<499;x+=14)lozenge(x,22+352*i,6,x%4?1:4)
  for(let y=38;y<371;y+=14)lozenge(22+468*i,y,6,y%4?3:1)
}
for(let i=0;i<39000;i++)rect(roll()*511,roll()*395,roll()*7,1,roll()<.45?'#13090842':'#f5e2c624')
c.restore()
for(let i=0;i<72000;i++)rect(roll()*1536,roll()*1024,1+roll()**3*4,roll()*3,roll()<.5?'#e9dbb634':'#29120f48')
require('node:fs').writeFileSync(require('node:path').join(__dirname,'../dist/assets/loft-art.webp'),canvas.toBuffer('image/webp',89))
