#!/usr/bin/env node
// Screen printing, etched freight plates and local newspaper editions.
// Downsample the old crate stencils into the one shared, mipmapped atlas.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const assets=path.resolve(__dirname,'../dist/assets')
const {labels}=require('../dist/wharf.js')
const {random,seed}=require('./flat-surfaces.cjs')
seed(361711)
const c=createCanvas(1536,1024),g=c.getContext('2d')
const cream='#eedbb8',ink='#2b241d',blue='#203c48',red='#9b3926',green='#204438'
const sans='DejaVu Sans',serif='DejaVu Serif'
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function barcode(x,y,w,h){
  rect(x,y,w,h,cream)
  for(let j=x+4;j<x+w-6;){
    const a=1+Math.floor(3*random())
    rect(j,y+4,a,h-8,ink)
    j+=a+1+Math.floor(random()*2)
  }
}
function paper(n,w,h,scan){
  const mag=n===2
  const dark=mag?cream:ink
  function set(t,y,size,face=serif,col=dark,x=w/2,length=w-42){
    g.font='bold '+size+'px "'+face+'"';g.fillStyle=col;g.textAlign='center';g.fillText(t,x,y,length)
  }
  rect(0,0,w,h,mag?blue:'#dbc69f')
  if(mag){
    set('THE LOCAL',84,66)
    set('M U S I C     /     C U L T U R E     /     N Y C',115,15,sans)
    set('NIGHT SHIFT',419,59,sans,'#f6a45d')
    set('The last sets on Ludlow Street',448,17,serif)
    set('SUMMER ISSUE   /   $4.95',481,11,sans,cream,107)
    barcode(262,454,91,36)
  }else{
    set(n?'East Side Press':'The Bowery News',63,44)
    rect(19,70,w-38,3,dark)
    set('VOL. LXXII    •    LOWER EAST SIDE, NEW YORK    •    FINAL EDITION    $1.50',87,10,sans)
    rect(19,92,w-38,1,dark)
    set(n?'ESSEX LINE CLOSES':'TIDE TAKES THE F',140,43,sans,red)
    set(n?'New ferry service from Pier 36':'Local crews search flooded stations',163,16)
    set(n?'The crossing at dusk. Details inside, page 4':'The flood line reached the second floor on Tuesday.',329,11)
    rect(17,338,w-34,1,ink)
    set(n?'Volunteers on the waterfront':'Dispatch from Delancey',367,21)
    for(let column=0;column<4;column++)for(let l=0;l<26;l++){
      const x=18+column*89
      let u=0
      const span=l%9===8?35:78
      while(u<span){
        const b=Math.min(span-u,2+random()*12)
        rect(x+u,378+l*4.13,b,1.58+random(),random()>.52?'#5d5245':'#453a2c')
        u+=b+1.4
      }
    }
  }
  // Duplex the facade photograph onto warm newsprint with a broken
  // dot screen and a little bleed across the darkest part of the image.
  const top=mag?137:175,bottom=mag?363:311
  const f=createCanvas(w-36,bottom-top),a=f.getContext('2d')
  a.drawImage(scan,scan.width*(n===0?.05:.43),scan.height*(n===1?.5:.055),scan.width*.48,scan.height*.433,0,0,f.width,f.height)
  const bitmap=a.getImageData(0,0,f.width,f.height),p=bitmap.data
  for(let i=0;i<p.length;i+=4){
    const line=Math.sin(i/4*2.9)*Math.cos(Math.floor(i/4/f.width)*2.7)
    const v=Math.max(0,Math.min(1,(p[i]+p[i+1]+p[i+2])/508+.063*line+random()*.085))
    p[i]=32+v*194;p[i+1]=28+v*169;p[i+2]=25+v*128
  }
  g.putImageData(bitmap,n*384+18,top)
}
async function main(){
  const scan=await loadImage(path.join(assets,'canyon.webp'))
  rect(0,0,1536,1024,'#aa9471')
  const plate={
    essex:['#18413c',cream,'PROPERTY OF','ESSEX','WASTE SOLUTIONS'],
    supply:['#a93422',cream,'LOWER EAST SIDE','SUPPLY','FOOD  •  GOODS  •  HARDWARE'],
    market:['#154838',cream,'HOUSTON ST.  •  NYC','MARKET','ORCHARD  &  SONS'],
    serial:['#483a2b',cream,'NEW YORK CITY','D S   3 1 0 9 4','CARTING     01-66'],
    card:[blue,cream,'L.E.S.    /    RELIEF','DRINKING WATER','24 x 500 ml      •      STATION  06'],
    fruit:['#cba066',red,'RIVER  •  PRODUCE  CO.','VALENCIA','FLORIDA    /    NET WT.  24 LB'],
    lid:['#e4a32a',ink,'','KEEP LID','CLOSED'],
    caution:['#d99f35',ink,'CAUTION','KEEP OUT','NO  HOT  ASHES'],
    recycle:['#2b655b',cream,'MIXED','NYC','RECYCLING'],
    bin:['#41604a',cream,'PROPERTY OF','N Y C','SANITATION'],
    water:['#38606b',cream,'UPSTATE  •  NY','RIDGE','SPARKLING'],
    slice:['#d3b284',red,'44 ORCHARD ST','HOT PIE','PIZZA   •   NEW YORK']
  }
  for(const [id,[x,y,w,h]] of Object.entries(labels)){
    g.save();g.translate(x,y)
    g.beginPath();g.rect(0,0,w,h);g.clip()
    if(['times','tide','magazine'].includes(id))paper(x/384,w,h,scan)
    else if(id==='barcode'){
      rect(0,0,w,h,'#e9d8b5')
      barcode(17,44,w-34,77);g.fillStyle=ink;g.textAlign='center';g.font='bold 15px "'+sans+'"'
      g.fillText('ORCHARD    /    10002',w/2,35)
      g.fillText('MHT  -  017    420  11',w/2,144)
    }else{
      const [base,col,key,title,foot]=plate[id]
      rect(0,0,w,h,base)
      const b=10
      g.strokeStyle=col;g.lineWidth=3;g.strokeRect(b,b,w-2*b,h-2*b)
      const type=(s,f,baseline,k)=>{
        g.font='bold '+Math.floor(k*h)+'px "'+f+'"'
        g.fillStyle=col;g.textAlign='center'
        g.fillText(s,w*.5,h*baseline,w-43)
      }
      type(key,sans,.278,.121)
      type(title,id==='lid'||id==='caution'?sans:serif,id==='lid'?.464:.661,id==='lid'?.284:.363)
      type(foot,sans,.846,id==='lid'?.285:.12)
    }
    g.restore()
  }
  // Older crate faces still use integer page IDs. Their UVs stay aligned
  // even on the six faces of the irregular newspaper signatures.
  g.save();g.translate(1024,512);g.scale(.5,.5)
  press({canvas(w,h,draw){draw(g)}},random)
  g.restore()
  const px=g.getImageData(0,0,c.width,c.height)
  for(const [key,[x,y,w,h]] of Object.entries(labels)){
    const sheet=y===0&&x<1152
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=((y+j)*c.width+x+i)*4
      const d=Math.min(i,w-i-1,j,h-1-j)
      const stain=Math.sin(i*.049+j*.059)+Math.cos(i*.043-j*.022)
      const fold=sheet&&Math.abs(j-h*.5+stain*.5)<3
      const scuff=d<8+stain*3||random()<.012
      const delta=(random()-.52)*22+stain*4-(fold?18:0)-(d<12?13:0)-(j>h-24+8*stain?18:0)
      for(let m=0;m<3;m++)px.data[o+m]+=delta+(scuff?(random()-.57)*107:0)
    }
  }
  g.putImageData(px,0,0)
  fs.writeFileSync(path.join(assets,'wharf.webp'),c.toBuffer('image/webp',91))
}
main().catch(e=>{console.error(e);process.exitCode=1})
function press(k,random){
  return k.canvas(1024,1024,c=>{
    const ink='#29231d',blue='#294250',red='#833828',paper='#d3bd96'
    function inkBox(x,y,w,h,color){
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    function caption(text,x,y,w,size,face='Arial',color=ink){
      c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px '+face
      c.fillText(text,x,y,w)
    }
    function city(water){
      inkBox(12,94,232,102,water?'#98a097':'#b59775')
      for(let i=0;i<28;i++){
        const x=12+random()*212,y=106+50*random()
        inkBox(x,y,17,177-y,i%3?'#51493e':'#78644e')
        if(i%7===5)inkBox(x+8,y-10,1,12,ink)
        for(let t=y+4;t<167;t+=6)
          for(let j=0;j<3;j++)inkBox(x+2+j*5,t,2,3,random()<.45?'#bfa783':ink)
      }
      for(let j=0;j<90;j++)inkBox(12+213*random(),177+18*random(),10*random()+1,1.5,random()<.5?'#614e42':'#dac495')
    }
    function scan(x,y,w,h){
      inkBox(x,y,w,h,'#e0ceac')
      for(let j=4;j<w-6;){
        const a=1+Math.floor(3*random())
        inkBox(x+j,y+4,a,h-10,ink)
        j+=a+1+Math.floor(random()*3)
      }
    }
    function draw(n){
      if(n<3){
        const magazine=n===2
        inkBox(0,0,256,256,magazine?blue:paper)
        city(!n)
        if(magazine){
          caption('THE LOCAL',128,49,234,40,'serif','#dfb77f')
          caption('NIGHT  SHIFT',128,82,219,23,'Arial','#cfbea0')
          caption('FOOD   /   MUSIC   /   ART',110,229,175,13,'Arial',paper)
          scan(204,208,38,36)
        }else{
          caption(n?'East Side Press':'The Bowery News',128,37,229,28,'serif')
          inkBox(12,42,232,2,ink)
          caption(n?'NO TRAINS PAST ESSEX':'TIDE TAKES THE F',128,76,231,29,'Arial',n?red:ink)
          caption(n?'Emergency ferry routes inside':'Local crews search the platforms',128,91,220,12,'serif')
          for(let j=0;j<4;j++)for(let i=0;i<12;i++)
            inkBox(12+59*j,201+3.6*i,43+random()*11,1.8,'#473b31')
        }
        return
      }
      if(n===3){
        inkBox(0,0,256,256,'#a89576')
        for(let i=0;i<98;i++)inkBox(0,random()*256,256,1+random()*2,random()<.5?'#7a6953':'#cbb995')
        return
      }
      if(n===4||n===5||n===6||n===7){
        inkBox(0,0,256,256,n===5?'#ceaa71':n===6?'#a17c54':'#bf945f')
        for(let i=0;i<18;i++)inkBox(i*14,0,2,256,'#94663722')
        if(n===4){
          caption('RIVER   •   FOOD CO.',128,89,202,26,'serif',red)
          caption('ORANGES',128,149,212,41,'Arial','#46452b')
          caption('NET WT.  24 LB',128,181,179,15)
        }else if(n===5){
          inkBox(12,62,231,129,blue)
          caption('DRINKING WATER',128,118,217,31,'Arial',paper)
          caption('L.E.S.   /   RELIEF',128,163,196,21,'Arial',paper)
        }else if(n===6){
          inkBox(47,28,162,193,'#cabb99')
          caption('LOT   17    -    091',128,60,137,15,'monospace')
          scan(60,70,136,71)
          caption('MHT  10002',128,172,135,21,'monospace')
          caption('ORCHARD & DELANCEY',128,199,143,11,'Arial')
        }else{
          for(const x of [87,159]){
            inkBox(x,73,10,85,ink)
            for(let i=0;i<27;i++)inkBox(x+5-i,65+1.4*i,1+2*i,2,ink)
          }
          inkBox(58,163,137,8,ink)
          caption('KEEP  DRY',128,193,170,17)
        }
        let gr=c.createLinearGradient(0,0,0,256)
        gr.addColorStop(0,'#49291556');gr.addColorStop(.06,'#49291500')
        gr.addColorStop(.58,'#49291500');gr.addColorStop(1,'#281c10cd')
        inkBox(0,0,256,256,gr)
        for(let i=0;i<90;i++)inkBox(random()*256,256,random()*14+3,-(18+35*random()),'#43321b16')
        return
      }
      const [back,front,key,title,sub]=[
        ['#275144',paper,'PRIVATE CARTING','ESSEX','NO  HOT  ASHES'],
        ['#a27826',ink,'CAUTION','KEEP OUT','NO HAZARDOUS WASTE'],
        [paper,red,'44  ORCHARD','HOT PIE','PIZZA   •   NEW YORK'],
        ['#c6b89c',blue,'RETURN TO','FULTON','FRESH   •   DAIRY'],
        [red,paper,'L.E.S.','SUPPLY','NO  4   /   EAST'],
        [paper,red,'COMMUNITY','+','MEDICAL'],
        ['#d9c291',blue,'ORCHARD ST','PUMPS','NO. 306    /   24 V'],
        [blue,'#e2bb7b','LOWER EAST SIDE','JAVA','COFFEE ROASTERS']
      ][n-8]
      inkBox(0,0,256,256,back)
      c.strokeStyle=front;c.lineWidth=6;c.strokeRect(12,12,232,232)
      caption(key,128,66,192,23,'Arial',front)
      caption(title,128,157,210,n===13?132:65,'serif',front)
      caption(sub,128,211,217,20,'Arial',front)
    }
    let seed=9371
    const dot=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<16;i++){
      c.save();c.translate((i%4)*256,Math.floor(i/4)*256)
      draw(i)
      for(let j=0;j<1010;j++){
        const x=dot()*254,y=dot()*254
        const edge=Math.min(x,256-x,y,256-y)<12
        inkBox(x,y,(1+dot()*3)*(edge?1.8:1),dot()*2+1,dot()<.4?'#decca554':'#452f262e')
      }
      c.restore()
    }
  },{roughness:.85})
}
