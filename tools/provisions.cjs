#!/usr/bin/env node
// Offline print run for window cards and the mixed delivery cases above
// the aisle. Run with @napi-rs/canvas from a workstation with DejaVu.
const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs')
const out=createCanvas(1024,768),c=out.getContext('2d')
let seed=19342
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const cream='#f9e4b4',burgundy='#922f20',ink='#2f2720'
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function type(str,x,y,max,size,color=ink,font='bold',face='DejaVu Sans'){
  c.fillStyle=color;c.font=font+' '+size+'px "'+face+'"'
  c.textAlign='center';c.fillText(str,x,y,max)
}
function aging(h){
  c.save()
  // Rainwater wicks into each oiled edge. Pigment breaks along the fold.
  for(let n=0;n<40;n++){
    const x=noise()*512,y=noise()<.5?0:h,r=15+noise()*68
    const spot=c.createRadialGradient(x,y,r*.2,x,y,r)
    spot.addColorStop(0,'#4a2c1261');spot.addColorStop(1,'#49291300')
    rect(x-r,y-r,r*2,r*2,spot)
  }
  for(let n=0;n<5200;n++){
    const x=noise()*512,edge=noise()**4*h*.5,y=n%2?edge:h-edge
    rect(x,y,.7+noise()**3*6,.4+noise()**3*7,n%5===0?'#3318025e':'#f5cb8a5e')
  }
  for(let j=0;j<6;j++)rect(512*noise(),0,.3+noise()*1.2,h,'#f7dc9b42')
  rect(0,h*.57,512,1,'#34210e44')
  rect(0,h*.57+1,512,2,'#f7e2bc32')
  c.restore()
}
c.save()
rect(0,0,512,368,burgundy)
rect(11,12,490,344,cream)
rect(17,18,478,332,'#af3623')
type('D R I N K    I C E   C O L D',256,64,427,24,cream)
c.save();c.translate(251,201);c.rotate(-.109)
type('Liberty',1,4,432,101,'#571f1d','italic bold','DejaVu Serif')
type('Liberty',0,-3,432,101,cream,'italic bold','DejaVu Serif')
c.restore()
type('CHERRY COLA',259,264,329,32,cream)
rect(88,281,340,3,cream)
type('BOTTLED IN NEW YORK • SINCE 1958',256,319,409,20,cream)
aging(368)
c.translate(512,0)
rect(0,0,512,368,'#ddd2ad')
rect(10,10,492,348,'#234247')
type('EAST BROADWAY',256,67,387,31,cream)
type('LUNCH',256,158,428,97,'#edbd68','bold','DejaVu Serif')
rect(43,182,426,2,cream)
type('Pastrami on rye       $5.95',256,226,414,31,cream)
type('Egg salad wrap        $4.50',256,274,414,31,cream)
type('SERVED UNTIL  3 PM',256,332,367,23,'#edbd68')
aging(368)
c.restore()
for(let i=0;i<4;i++){
  c.save()
  c.translate(512*(i%2),368+200*(i>>1))
  const col=[burgundy,'#304632','#493826','#343842'][i]
  rect(0,0,512,200,['#c59861','#b89267','#c29260','#bda381'][i])
  for(let x=0;x<510;x+=3)rect(x,0,.7,200,'#301f111f')
  rect(24,22,462,4,col);rect(24,171,462,5,col)
  rect(27,36,64,84,col)
  type(i===3?'06':'12',60,96,56,43,cream)
  type(['ROSA','MARKET','BRIDGE','HUDSON'][i],288,95,335,61,col,'bold','DejaVu Serif')
  type(['WHOLE TOMATOES','DILL PICKLES','BLACK BEANS','DRY MILK'][i],287,132,303,24,col)
  type('↑  ↑',55,157,68,29,col)
  type('EAST RIVER DISTRIBUTING    NY 10002',287,160,365,15,col)
  rect(379,0,49,200,'#c5a77377');rect(378,0,2,200,'#79543e55')
  aging(200)
  c.restore()
}
const pixels=c.getImageData(0,0,1024,768)
for(let j=0;j<pixels.data.length;j+=4){
  const fiber=(noise()-.5)*13
  for(let n=0;n<3;n++)pixels.data[j+n]+=fiber
}
c.putImageData(pixels,0,0)
fs.writeFileSync(__dirname+'/../dist/assets/provisions.webp',out.toBuffer('image/webp',77))
