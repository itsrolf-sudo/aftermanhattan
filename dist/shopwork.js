// Fixtures shared by the two corner stores. Units are metres above mean water.
// Surface wear and printed ephemera share a seed independent of the street.
import * as T from 'three'
import {food} from './food.js'
import {turning} from './turnings.js'
import {item,basket,price} from './goods.js'
import {posters,graffiti} from './stores.js'
const PI=Math.PI,W=0xffffff,iron=0x40372e,tin=0xb7a78e,wood=0x95704b,ivory=0xe1ccaa
let seed=59271
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}

// Oxidation travels down from fasteners. The lower rolled edge retains
// water and blisters first. Print once into the existing sign plates.
export function rolledEdge(c,w,h){
 c.save()
 const band=c.createLinearGradient(0,0,0,h)
 for(const [t,col] of [[0,'#281309a0'],[.047,'#63331426'],[.22,'#ffe4b410'],
                        [.67,'#34271806'],[.93,'#5629062c'],[1,'#281309bd']])band.addColorStop(t,col)
 c.fillStyle=band;c.fillRect(0,0,w,h)
 let seed=4319+17*w+113*h
 const dot=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=Math.min(w,h)*.014
 for(const x of [r*2.6,w-r*2.6])for(const y of [r*2.6,h-r*2.6]){
   for(let j=0;j<11;j++){
     c.fillStyle=j%3?'#6e270f22':'#32261942'
     c.fillRect(x+(dot()-.5)*2.8*r,y,r*.4,dot()**2*h*.53)
   }
   for(const [s,t,col] of [[1.48,.21,'#984721a5'],[1,0,'#251910'],[.74,-.25,'#b4a489']]){
     c.fillStyle=col;c.beginPath();c.arc(x,y+t*r,r*s,0,2*PI);c.fill()
   }
   c.fillStyle='#312117';c.fillRect(x-.57*r,y-.39*r,r*1.09,r*.28)
 }
 for(let n=0;n<62;n++){
   const x=w*dot(),y=n%4?h:0
   for(let j=0;j<11;j++){
     const a=x+r*(dot()-.5)*6,b=y+(n%4?-1:1)*r*(.4+dot()**3*5)
     c.fillStyle=j%3?'#56301ebd':'#fad59198'
     c.fillRect(a,b,r*dot()+.6,r*dot()+.6)
   }
 }
 c.restore()
}
let print
const cards={}
const printHeight=2048
function surfaces(k){
 // Keep the original press and stockroom seed after retiring the
 // separate linoleum sheet. The ceramic floor now uses shared PBR maps.
 seed=384348340
 // Small local press archive. One material covers signs, vinyl, paper, receipts
 // and the tide stain decal. Deliberately leave a bleed between cells.
 print=k.canvas(1024,printHeight,c=>{
   function rect(id,x,y,w,h,color){
     c.fillStyle=color;c.fillRect(x,y,w,h);cards[id]=[x+2,y+2,w-4,h-4]
   }
   function text(str,x,y,sz,color='#ffefda',font='bold',limit=1024){
     c.fillStyle=color;c.font=font+' '+sz+'px sans-serif';c.fillText(str,x,y,limit)
   }
   rect('essex',0,0,600,288,'#171717')
   c.fillStyle='#ded5bf';c.fillRect(12,10,576,5)
   c.textAlign='center'
   Array.from('FMJZ').forEach((a,i)=>{
     c.fillStyle=i<2?'#ce4719':'#87512f';c.beginPath();c.arc(74+99*i,79,45,0,2*PI);c.fill()
     text(a,74+99*i,104,67)
   })
   c.textAlign='left'
   text('Delancey St',28,194,64);text('Essex St',28,260,64)
   c.fillStyle='#f3ead4';c.beginPath();c.moveTo(449,64)
   for(const [x,y] of [[506,64],[480,35],[522,35],[567,78],[522,122],[480,122],[506,94],[449,94]])c.lineTo(x,y)
   c.closePath();c.fill()
   rect('deli',608,0,416,576,'#211f19')
   text('D E L I',707,76,57);c.fillStyle='#f2ddb0';c.fillRect(625,94,380,3)
   ;['Sandwiches','Bacon, Egg & Cheese','Chopped Cheese','Wraps','Salads','Coffee','Iced Coffee'].forEach((line,j)=>{
     text(line,630,151+j*62,37,'#f0d6aa','italic',242)
     text(['$9.50','$7.50','$11.00','$10.50','$12.00','$2.50','$3.50'][j],897,151+j*62,35,'#e5bf87','italic',98)
   })
   for(let m=0;m<2;m++){
     let left=m*300,y=302
     rect('sky'+m,left,y,294,195,'#3f3327')
     const g=c.createLinearGradient(0,y+15,0,y+172)
     g.addColorStop(0,'#78655a');g.addColorStop(.56,'#ebbc86');g.addColorStop(1,'#4a3a30')
     c.fillStyle=g;c.fillRect(left+9,y+10,276,168)
     for(let j=0;j<68;j++){
       let x=r()*248+left+10,h=Math.floor(9+(m?41:70)*r()**2),w=6+r()*17
       if(j===23)h=m?59:92
       c.fillStyle=j<25?'#6a4e3c':j<46?'#46362d':'#241f1c'
       c.fillRect(x,148+y-h,w,h)
       if(j%3===0||j===23){c.fillRect(x+w*.2,143+y-h,w*.6,9);c.fillRect(x+w*.47,125+y-h,1,24)}
       for(let n=0;n<8;n++){c.fillStyle='#efd1a577';c.fillRect(x+w*r(),y+148-r()*h,1.3,1.9)}
       c.fillStyle='#4836237a';c.fillRect(x,151+y+22*r(),w,1.6)
     }
     if(m){
       c.save()
       c.translate(left,y)
       c.fillStyle='#271f1a'
       c.fillRect(9,124,276,6)
       c.strokeStyle='#322619'
       for(let x of [63,223]){
         for(let s of [-1,1])c.fillRect(x+s*7-2,44,5,116)
         c.fillRect(x-12,54,25,7)
         c.fillRect(x-12,45,25,6)
       }
       c.beginPath();c.moveTo(10,98);c.lineTo(63,47);c.quadraticCurveTo(143,171,223,47);c.lineTo(283,107);c.stroke()
       c.lineWidth=.7
       for(let x=9;x<285;x+=7){
         c.beginPath();c.moveTo(x,125);c.lineTo(x,x<63?110-x:x>223?x-176:109-.009688*(x-143)**2);c.stroke()
       }
       c.restore()
     }
     text(m?'BROOKLYN    •    1958':'THE  LOWER  EAST  SIDE',left+69,y+191,10)
   }
   // Age the print edges and scratch the silver emulsion behind the frames.
   for(let i=0;i<2;i++){
     c.save();c.translate(i*300,302);c.beginPath();c.rect(0,0,294,195);c.clip()
     const sky=c.createLinearGradient(0,0,0,175)
     sky.addColorStop(0,'#3f3a3a47');sky.addColorStop(.47,'#d3cbb429');sky.addColorStop(1,'#19141951')
     c.fillStyle=sky;c.fillRect(0,0,294,175)
     for(let j=0;j<18;j++){
       c.fillStyle='#fce1b63d';c.fillRect((j*71+i*31)%294,j*83%131,.52,14+j%4*21)
     }
     c.restore()
   }
   rect('valencia',0,510,277,102,'#cdad79')
   text('VALENCIA',14,556,46,'#98431f','bold',243)
   text('FRESH  •  FLORIDA',20,594,27,'#364532','bold',239)
   rect('staff',291,510,301,102,'#752c1c')
   text('EMPLOYEES',306,558,47,'#f8e5be','bold',271)
   text('O N L Y',371,597,36)
   rect('till',604,593,324,142,'#101913')
   text('CASH   •   0018',617,636,22,'#8eb7aa')
   text('$  6.50',696,701,59,'#addeba')
   rect('receipt',0,632,113,201,'#e5d5b9')
   text('ORCHARD',10,656,18,'#544032')
   for(let i=0;i<13;i++){c.fillStyle='#594b3c';c.fillRect(10,675+i*8,r()*55+12,2);c.fillRect(86,675+i*8,17,2)}
   c.fillStyle='#e5d5b9';c.fillRect(4,667,104,116)
   ;['OCT 14    08:36','CASHIER    ROSA','----------------','2  BAGELS   3.50','1  COFFEE   2.50','   TAX      0.50','TOTAL       6.50','CASH       10.00','CHANGE      3.50'].forEach((s,i)=>{
     c.font='10px monospace';c.fillStyle='#4a3424';c.fillText(s,8,675+i*13,97)
   })
   for(let j=0;j<24;j++)c.fillRect(11+j*3.7,793,1+2*r(),26)
   rect('sandwich',128,626,458,202,'#832619')
   text('HEROES',152,739,103,'#f9d596','bold italic',405)
   text('FRESH   •   MADE TO ORDER',151,793,32,'#f4e7c7','bold',409)
   rect('hours',603,754,413,82,'#e0c395')
   c.strokeStyle='#93472e';c.lineWidth=2;c.strokeRect(610,761,398,68)
   text('PICK  UP  HERE',625,814,55,'#852719','bold',368)
   for(const x of [616,1001])for(let i=0;i<46;i++){
     c.fillStyle=i%2?'#60382367':'#81442d4c'
     c.fillRect(x+Math.cos(i*5)*7,795+Math.sin(i)*33,2,1+i%7)
   }
   for(let i=0;i<14000;i++){
     c.fillStyle=i%3?'#2a190d34':'#eee6bc39'
     c.fillRect(r()*1024,r()*829,1+2*r(),1+5*r())
   }
   cards.stain=[0,848,1024,174]
   for(let i=0;i<1024;i++){
     let t=868+Math.sin(i*.171)*2+Math.sin(i*.011)*4+8*r()
     c.fillStyle='#af967b';c.fillRect(i,t,1,156)
     c.fillStyle='#756048';c.fillRect(i,t+1+r()*4,1,160)
     c.fillStyle='#383324';c.fillRect(i,t+10+r()*42,1,160)
   }
   for(let i=0;i<4700;i++){
     c.fillStyle=i%3?'#44332562':'#f9ecd249';c.fillRect(r()*1024,876+r()*147,.7+r()*4,1+15*r())
   }
   c.save();c.translate(603,754);c.beginPath();c.rect(0,0,413,82);c.clip()
   rolledEdge(c,413,82);c.restore()
   // Cabinet cards, scratch tickets, bakery sleeves and emergency notices
   // ride on the same print sheet as the wall signs, in the same draw.
   let serial=3549
   const mark=()=>((serial=Math.imul(16807,serial)>>>0)/4294967296)
   c.save()
   c.textAlign='center'
   const bakery=['Sesame','Turkey Club','Rye Roll','Sold Out','Plain','Italian Hero','Chopped Cheese']
   for(let i=0;i<7;i++){
     const x=i*146
     rect('bakery'+i,x,1024,143,80,i===3?'#7a2b1e':'#f6deaa')
     const ink=i===3?'#f7dfb5':'#452314'
     c.save();c.translate(x+71,1056);c.rotate(.035*Math.sin(i*7.2))
     text(bakery[i],0,0,25,ink,'italic bold',129);c.restore()
     c.fillStyle=ink;c.fillRect(x+12,1064,119,2)
     text(['$1.75','$9.50','$1.25','TODAY','$1.75','$8.95','$11.00'][i],x+72,1094,26,ink)
   }
   for(let i=0;i<4;i++){
     let x=i*125
     rect('ticket'+i,x,1112,121,168,['#1b5146','#8a1224','#273574','#ba4f15'][i])
     c.save();c.translate(x+61,1180)
     for(let j=0;j<15;j++){
       c.rotate(PI*2/15);c.fillStyle='#f9c95347';c.fillRect(-2,0,5,54)
     }
     c.restore()
     text('$'+[1,2,5,10][i]+'   •   NY',x+61,1135,14)
     text(['777','CASH','5X','LUCKY'][i],x+60,1188,43,'#ffdf77','italic bold',108)
     text(['GOLD','RUSH','PAYOUT','NEW YORK'][i],x+60,1209,19)
     for(let n=0;n<6;n++){
       c.fillStyle='#b6ad97';c.fillRect(x+15+n%3*33,1218+Math.floor(n/3)*24,27,19)
     }
   }
   rect('play',503,1112,515,101,'#972c21')
   text('N E W   Y O R K',761,1142,22)
   text('PLAY LOTTO HERE',760,1197,54,'#ffde82','italic bold',474)
   rect('offline',503,1218,227,62,'#132419')
   text('OFFLINE',617,1264,41,'#a9cf9a','normal')
   rect('cold',739,1218,279,62,'#20231f')
   text('TEMP   38 °F',878,1264,41,'#df9c6a','bold')
   for(let i=0;i<3;i++){
     const x=254*i,id=['supply','ice','ration'][i]
     rect(id,x,1290,249,239,['#e3c991','#f7db80','#f4dbaf'][i])
     c.save();c.translate(x+124,1336);c.rotate(-.055)
     text(['WATER','NO ICE','LIMIT'][i],0,11,49,'#842b1d','italic bold',219)
     c.fillStyle='#972e1b';c.fillRect(-97,23,194,4)
     for(let j=0;j<3;j++)text([['on the roof','use the back','ladder ↑'],['until we get','power back','– Luis'],['2 per family','please leave','some for 4B']][i][j],
       0,70+43*j,33,'#192f37','italic',220)
     c.restore()
   }
   rect('thanks',766,1290,254,239,'#d9d5b8')
   text('THANK',893,1374,72,'#b1241b','bold',224)
   text('YOU',893,1459,98,'#a81f17','bold',222)
   c.fillStyle='#b1241b';c.fillRect(788,1475,209,3)
   text('HAVE A NICE DAY',895,1510,19,'#aa3125')
   for(let j=0;j<4900;j++){
     c.fillStyle=j%3?'#4538262e':'#f9ecd246'
     c.fillRect(mark()*1024,1024+mark()*512,1+mark()*2,.3+4*mark())
   }
   for(let i=0;i<3;i++){
     const left=132*i
     rect('liner'+i,left,1536,128,192,'#e2c69a')
     c.fillStyle=['#ae422382','#2a5c524f','#9c3c1e55'][i]
     for(let j=0;j<14;j++){
       if(j<9)c.fillRect(left+15*j,1536,7,192)
       c.fillRect(left,1536+15*j,128,7)
     }
     for(let j=0;j<28;j++){
       c.fillStyle='#72300b21';c.beginPath()
       c.arc(left+19+mark()*90,1557+mark()*145,mark()*16,0,2*PI);c.fill()
     }
   }
   // Dark mirrored interior behind the upper and lower vent rows.
   // Repeat the stamped cooling slots over a shorter run and give the
   // remaining 300 pixels to local farm labels and the kitchen's stamp.
   rect('coldback',401,1536,316,190,'#44413a')
   const g=c.createLinearGradient(0,1536,0,1726)
   g.addColorStop(0,'#998871');g.addColorStop(.14,'#665746')
   g.addColorStop(.56,'#3d372d');g.addColorStop(1,'#26251f')
   c.fillStyle=g;c.fillRect(405,1540,308,182)
   for(let j=0;j<280;j++){
     c.fillStyle=j%2?'#dbc3860e':'#1e181715';c.fillRect(406+mark()*300,1543,1+mark()*5,176)
   }
   for(let j=0;j<23;j++)for(let y of [1553,1660]){
     c.fillStyle='#b9a9886b';c.fillRect(424+j*12.5,y,6,46)
     c.fillStyle='#1e1b18';c.fillRect(424+j*12.5,y,5,45)
   }
   c.restore()
   c.save();c.textAlign='center'
   rect('market',721,1536,301,105,'#164538')
   c.strokeStyle='#e1b159';c.lineWidth=2;c.strokeRect(728,1543,287,91)
   text('FRESH',872,1596,54,'#f7e7bb','bold italic',246)
   text('FRUIT  &  VEGETABLES',872,1625,21,'#e7b966','bold',251)
   rect('orchard',721,1645,195,81,'#dfc192')
   c.fillStyle='#973321';c.fillRect(727,1651,183,26)
   text('HUDSON  VALLEY',819,1671,18,'#ead4a5','bold',165)
   text('JONAGOLD',819,1703,25,'#353b21','bold',159)
   text('U.S. No. 1    •    N.Y. STATE',819,1718,10,'#742d1a')
   rect('pack',921,1645,101,81,'#e2d4b8')
   text('ESSEX',971,1669,20,'#8d261d','bold',87)
   text('KITCHEN',971,1682,11,'#4c3629')
   c.fillStyle='#332718'
   for(let i=0;i<24;i++)c.fillRect(931+i*3.4,1687,1+(i*7)%3,15)
   text('KEEP COLD',971,1717,10,'#85351f')
   for(let j=0;j<600;j++){
     c.fillStyle=j%2?'#35211751':'#fad0995c'
     c.fillRect(722+mark()*295,1538+184*mark(),1+3*mark(),.8+5*mark())
   }
   c.restore()
   // Last shift on Orchard. The hot and cold counters became pick-up
   // stations for the same ferry route that serves the coffee house.
   c.save();c.textAlign='center'
   for(let n=0;n<3;n++){
     const x=n*341,ink=n===1?'#913b20':'#293d38'
     rect('shift'+n,x,1729,338,190,n===0?'#d8be77':'#ddd1aa')
     c.fillStyle=ink;c.fillRect(x+8,1737,322,41)
     text(['ORCHARD  /  NIGHT RUN','DELANCEY  /  DAY RUN','ESSEX    •    DRY STORE'][n],x+169,1765,20,'#ffebc1','bold',294)
     text(['Dry bags here','Soup at noon','HOLD FOR 1B'][n],x+169,1835,39,ink,n===2?'bold':'bold italic',304)
     text(['127 Orchard   •   Ask for Rosa','Bring your own bowl','Battery cells   /   MERCER'][n],x+169,1882,25,'#2b2822','italic',303)
     c.fillStyle='#62473569';c.fillRect(x+12,1850,315,2)
     for(let j=0;j<320;j++){
       c.fillStyle=j%2?'#64463538':'#f9d19d44'
       c.fillRect(x+mark()*330,1734+mark()*175,.3+mark()*4,.7+mark()*4)
     }
   }
   c.restore()
   // Common paper stock. The two thermos sleeves, brass scale face
   // and queue chits share the last strip of the store atlas.
   c.save();c.textAlign='center'
   for(let i=0;i<2;i++){
     let x=296*i
     rect('blend'+i,x,1921,292,126,i?'#833926':'#15405a')
     for(let y of [1929,2026])for(let j=0;j<19;j++){
       c.fillStyle='#ffe4a1';c.fillRect(x+15*j+6,y,11,11)
       c.fillStyle=i?'#833926':'#15405a';c.fillRect(x+15*j+9,y+3,5,5)
     }
     text(i?'ORCHARD  •  N.Y.':'LOWER EAST SIDE',x+147,1967,19,'#edd492')
     text(i?'DELI BLEND':'FIRST LIGHT',x+146,2001,35,'#fff5d2','italic bold',254)
     text('HOT   •   FRESH   •   DAILY',x+146,2019,13)
   }
   rect('dial',593,1921,125,126,'#c8b698')
   c.save();c.translate(655,1984)
   for(let j=0;j<60;j++){
     c.fillStyle=j%5?'#342c27':'#7c2417'
     c.fillRect(-1,-57,2,j%5?5:10)
     if(!(j%5)){
       c.save();c.translate(0,-40);c.rotate(-j*PI/30)
       text(j/5,0,4,13,'#1d1713');c.restore()
     }
     c.rotate(PI/30)
   }
   text('lb',0,26,12,'#7f230e')
   text('ESSEX',0,-14,10,'#37241e')
   c.restore()
   for(let i=0;i<3;i++){
     let x=723+i*100
     rect('order'+i,x,1921,97,126,i===2?'#d6a74f':'#ead2a1')
     text('PICK  UP',x+48,1941,14,'#4f3021')
     text(['47','48','49'][i],x+48,1992,52,'#813625')
     c.fillStyle='#714021';c.fillRect(x+7,2001,82,1)
     text(['1B   Rosa','Vega   1A','Roof'][i],x+48,2022,16,'#374152','italic bold',85)
     text(['2 plain','4 sesame','2 rye'][i],x+48,2038,11,'#374152')
   }
   for(let i=0;i<1150;i++){
     c.fillStyle=i%2?'#2b201537':'#ebc4854a'
     c.fillRect(mark()*1024,1921+126*mark(),2.4*mark(),.3+mark()*4)
   }
   c.restore()
 },{alphaTest:.4,normalMap:k.mats.cloth.normalMap,normalScale:new T.Vector2(.13,.1)})
}
function card(k,id,x,y,z,w,h,ry=0,rz=0,rx=0){
 const [a,b,c,d]=cards[id],g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,(a+c*uv.getX(i))/1024,1-(b+d*(1-uv.getY(i)))/printHeight)
 k.mesh(g,x,y,z,W,print,rx,ry,rz)
}
function framed(k,id,x,y,z,w,h){
 k.box(x,y,z,w+.069,h+.069,.09,iron,'wood')
 card(k,id,x,y,z+.048,w,h)
 for(let side of [-1,1])k.box(x,y+side*(h/2+.008),z+.049,w+.056,.012,.016,tin,'metal')
}
// Radiused paper cup with a heat-sealed seam, rolled rim and coffee meniscus.
export function paperCup(k,x,y,z,turn=0){
 const {cyl,mesh,at}=k
 const n=16
 const [a,b,w,h]=cards[k.world(0,0,0).x<0?'blend0':'blend1']
 // Repeat front and back with a separate UV seam on each side.
 const half=new T.CylinderGeometry(.048,.034,.128,n/2,1,true,-PI/2,PI)
 const t=half.attributes.uv
 for(let i=0;i<t.count;i++)t.setXY(i,(a+w*t.getX(i))/1024,1-(b+h*(1-t.getY(i)))/printHeight)
 k.serving('coffee',()=>at(x,y,z,turn,()=>{
   for(let s of [0,PI])mesh(half,0,.068,0,W,print,0,s)
   // The paper rolls over the lip and returns to the coffee line.
   // No opaque cap or floating disk above a sealed cup.
   const rim=[[.048,.129],[.05,.131],[.048,.134],[.046,.132],[.045,.116]]
   mesh(new T.LatheGeometry(rim.map(v=>new T.Vector2(...v)),n),0,0,0,0xfff0cc,'plain')
   mesh(new T.CircleGeometry(.0455,n),0,.118,0,0x432415,'metal',-PI/2)
   mesh(new T.CylinderGeometry(.034,.034,.005,n,1,true),0,.0025,0,ivory,'plain')
   k.shadow(0,0,0,.158,.146,.66)
 }),'Deli coffee')
}
function pickup(k){
 // The last three orders are linked to the radio rota in 127 Orchard.
 // The ticket spindle leans out of the window jamb, clear of the door.
 const {rod,box,cyl}=k
 for(const x of [-.505,.865]){
   box(x,3.34,-.161,.056,.128,.022,tin,'metal')
   rod([x,3.34,-.16],[x,3.34,-.324],.009,iron,'metal')
 }
 rod([-.514,3.34,-.324],[.875,3.34,-.324],.015,tin,'metal')
 for(let j=0;j<3;j++){
   const x=.582-.182*j,y=3.234-.016*Math.sin(11*j)
   card(k,'order'+j,x,y,-.325,.139,.181,PI,(1-j)*.083)
   box(x,3.314,-.34,.034,.072,.016,wood,'wood',0,0,.11*(j-1))
   cyl(x,3.317,-.35,.008,.003,tin,'metal',8,PI/2)
 }
}
export function carryoutDetails(k){
 // A refill tin with coffee stirrers, rubber-stamped claim check,
 // and the fare change a customer left on the counter.
 const {cyl,rod,shadow,box}=k
 k.at(-.441,2.051,-1.741,-.08,()=>{
   cyl(0,.052,0,.047,.104,0x826b59,'metal',12)
   cyl(0,.104,0,.048,.006,tin,'metal',12)
   cyl(0,.107,0,.044,.001,0x201812,'plain',12)
   for(let i=0;i<13;i++){
     const a=i*2.41,w=.036+.005*Math.sin(i)
     k.beam([.013*Math.sin(a),.052,.013*Math.cos(a)],
       [w*Math.sin(a),.186+.019*Math.cos(i*7),w*Math.cos(a)],.008,.0024,i%3?0xdabb83:0x987145,'wood')
   }
   shadow(0,0,0,.16,.16,.66)
 })
 k.at(-.474,2.051,-1.939,PI+.25,()=>{
   box(0,.005,0,.147,.01,.211,0x986d43,'timber')
   card(k,'receipt',0,.011,0,.108,.189,0,.031,-PI/2)
   box(0,.013,-.086,.092,.008,.027,tin,'metal')
   rod([.078,.004,-.053],[.08,.004,.1],.004,0x22455a,'plain')
   shadow(0,0,0,.213,.284,.66)
 })
 k.at(-.938,2.051,-1.992,PI+.1,()=>{
   for(let i=0;i<3;i++)card(k,'ticket'+i,.041*i,.001+.001*i,0,.079,.109,0,i*.18,-PI/2)
 })
}
export function finishStore(k,deli){
 // Each new district must begin with the same stockroom stream, including
 // when restoring after a renderer rebuild within the same JS context.
 if(!k.shopPrint){surfaces(k);k.shopPrint=print}
 if(!deli)pickup(k)
 const {box,rod}=k
 for(let s of [-1,1]){
   for(let z of [-2.81,-8.09])card(k,'stain',s*5.68,1.32,z,5.28,.601,-s*PI/2)
   card(k,'stain',s*2.85,1.32,-10.694,5.7,.601)
 }
 // Waterlogged ceiling panels, T-bar runners and a torn section exposing ductwork.
 for(let j=0;j<17;j++){
   const z=-.4-.608*j
   box(0,4.762,z,11.39,.024,.022,0x92836e,'metal')
   for(let i=0;i<9;i++){
     let x=(i-4)*1.244
     if(j===8&&i===4)continue
     const tint=r()<.09?0x927559:r()<.3?0xbfaa89:0xc9bca1
     // Runner flanges hide the four edges and the back of a seated tile.
     // Only panels adjacent to the torn section need their full profile.
     if(Math.abs(j-8)+Math.abs(i-4)===1)box(x,4.785,z-.304,1.233,.027,.598,tint,'concrete')
     else k.plane(x,4.7715,z-.304,1.233,.598,tint,'concrete',PI/2)
   }
 }
 for(let n=-4.5;n<5;n++)box(n*1.244,4.76,-5.57,.024,.035,10.39,0x786554,'metal')
 box(0,4.792,-5.568,1.219,.018,.575,0x2e2820,'iron')
 for(let s of [-1,1])rod([-.65,4.754,-5.557+s*.087],[.65,4.754,-5.557+s*.087],.042,tin,'metal')
 box(.025,4.668,-5.562,1.202,.036,.545,0x846c4b,'concrete',.31,0,.009)
 box(2.573,4.293,-5.51,.526,.37,10.59,0xb1af9e,'metal')
 for(let j=0;j<9;j++){
   let z=-.61-j*1.179
   box(2.573,4.293,z,.552,.392,.042,0x736858,'metal')
   for(let s of [-1,1])rod([2.573+s*.261,4.106,z],[2.573+s*.261,4.78,z],.013,tin,'metal')
   if(j%3===1){
     box(2.573,4.102,z-.52,.389,.025,.612,iron,'iron')
     for(let m=-4;m<=4;m++)box(2.573,4.086,z-.52+m*.06,.346,.018,.035,tin,'metal',.23)
   }
 }
 for(let j=0;j<13;j++){
   const line=i=>[-5.4+i*.81,4.45-.35*Math.abs(Math.sin(i*.72)),-3.757+.04*Math.sin(i)]
   rod(line(j),line(j+1),.015,iron,'plain')
 }
}
function pendant(k,x,y,z){
 const {rod,cyl,ball,glow}=k
 rod([x,4.793,z],[x,y+.17,z],.012,0x201e1c,'plain')
 cyl(x,4.732,z,.081,.063,iron,'metal',12)
 cyl(x,y+.204,z,.072,.119,0x45382d,'metal',12)
 const shape=[[.299,0],[.301,.013],[.253,.082],[.143,.121],[.103,.163],[.074,.162],[.074,.185],[.052,.185]]
 k.mesh(new T.LatheGeometry(shape.map(v=>new T.Vector2(...v)),20),x,y,z,0x56432f,'iron')
 cyl(x,y+.002,z,.297,.011,tin,'metal',20)
 cyl(x,y-.003,z,.268,.009,ivory,glow(0xffe2bf,1.1),20)
 ball(x,y-.034,z,.069,.082,.069,W,glow(0xffefd8,2.6),12)
 k.halo(x,y-.034,z,.54,.195)
 k.light(x,y-.186,z,0xffc17f,9.7,5.95)
}
function overhead(k,deli){
 const {box,cyl,rod,ball,at}=k
 pendant(k,-2.922,3.608,-2.99)
 pendant(k,deli?.711:-.329,3.57,deli?-4.308:-5.32)
 // Dusty, stopped fan hangs just below the bent runners.
 at(.627,0,-3.123,.22,()=>{
   cyl(0,4.736,0,.134,.058,iron,'metal',12)
   cyl(0,4.435,0,.028,.665,tin,'metal')
   cyl(0,4.09,0,.182,.114,iron,'iron',18)
   cyl(0,4.092,0,.184,.018,tin,'metal',18)
   ball(0,4.02,0,.127,.067,.127,tin,'metal',10)
   for(let j=0;j<5;j++)at(0,0,0,j*PI*.4,()=>{
     box(.212,4.055,0,.167,.024,.068,iron,'metal')
     box(.513,4.051,0,.539,.016,.153,0xb6a180,'wood',.124)
     for(let s of [-1,1])cyl(.278,4.036,.029*s,.009,.008,iron,'metal',6)
   })
   rod([.113,4.025,0],[.113,3.775,0],.003,iron,'metal',4)
   ball(.113,3.756,0,.011,.029,.011,wood,'wood',6)
 })
 at(-4.83,0,-1.094,.3,()=>{
   // Ceiling mount, yoke, hood and black dome lens watch the cash drawer.
   cyl(0,4.73,0,.11,.081,iron,'metal',10)
   cyl(0,4.36,0,.024,.718,tin,'metal')
   box(0,3.986,0,.172,.167,.417,ivory,'metal',-.427)
   box(0,4.059,-.03,.195,.03,.482,0x574335,'metal',-.427)
   cyl(0,3.896,-.207,.066,.067,iron,'metal',10,PI/2-.427)
   ball(0,3.883,-.24,.05,.043,.029,0x485a61,'glass')
   ball(.061,3.904,-.225,.009,.009,.012,W,k.glow(0xffe2bf,1.1),6)
 })
 at(-4.906,0,-6.95,.834,()=>{
   cyl(0,4.01,0,.028,1.512,iron,'metal')
   cyl(0,3.38,0,.397,.08,0x91421f,'metal',28,PI/2)
   cyl(0,3.38,.033,.364,.04,iron,'metal',28,PI/2)
   ball(0,3.38,.061,.355,.355,.098,0x7b8b8b,'glass',18)
   ball(-.208,3.526,.126,.063,.015,.008,ivory,'metal')
 })
 for(let x of [-4.138,3.878]){
   cyl(x,4.699,-2.391,.158,.107,ivory,'metal',14)
   cyl(x,4.646,-2.391,.124,.01,iron,'plain',14)
   for(let i=-4;i<=4;i++)box(x,4.633,-2.391+i*.025,Math.sqrt(.064-.0025*i*i),.009,.009,ivory,'metal')
 }
}
// Rails with individual slotted standards, shelf stops and back braces.
export function shelfRails(k,w,levels){
 const {box,rod}=k
 const location=k.world(0,0,0)
 const patina=Math.round(location.x*7+location.z*3)
 // The toe kick sat below the flood line. Residue is deepest near the
 // uprights. Thin adhesive stripes follow the labels ripped off above.
 card(k,'stain',0,1.109,.004,w-.064,.209)
 for(let s of [-1,1]){
   box((w*.5-.049)*s,1.122,.007,.045,.222,.014,0x72543a,'iron')
   box((w*.5-.049)*s,1.039,.015,.019,.018,.005,tin,'metal')
 }
 const cols=Math.ceil(w/1.13)
 for(let i=0;i<=cols;i++){
   let x=(w-.106)*(i/cols-.5)
   box(x,1.16+.175*levels,-.306,.041,.35*levels+.132,.049,0x8d806d,'metal')
   for(let j=0;j<levels;j++){
     let y=1.249+.35*j
     if(j>0)rod([x,y-.151,-.299],[x,y-.032,-.04],.012,tin,'metal',4)
     if(j<levels-1)for(let m=0;m<3;m++)k.plane(x,y+.072+m*.062,-.28,.011,.033,0x312b23)
   }
 }
 for(let j=0;j<levels-1;j++){
   let y=1.249+.35*j
   box(0,y+.021,.045,w,.008,.016,tin,'metal')
   box(0,y-.019,.045,w,.007,.017,tin,'metal')
   const x=(w-.343)*.47*Math.sin(patina+4*j)
   k.plane(x,y,.0475,.187,.027,j%3?0x816a50:0x534638,'cloth')
   if(j===2&&patina%3===0)notice(k,'ration',x,y-.095,.055,.188,.064)
 }
}
function notice(k,id,x,y,z,w,roll){
 k.at(x,y,z,0,()=>{
   card(k,id,0,0,0,w,w*.96,0,roll)
   for(let s of [-1,1]){
     k.box(w*s*.353,w*(.396+s*roll*.366),.001,w*.287,w*.079,.002,0xcab989,'cloth',0,0,-.43*s+roll)
   }
 })
}
export function coolerDoors(k,count){
 const {box,plane,rod}=k
 const p=k.world(0,0,0)
 for(let j=0;j<count;j++){
   let x=(j+.5-count*.5)*.74
   // Shelves are bolted to the two back strips. Condensate gathers in
   // the lower channel and rusts the lip beneath the lock side.
   box(x,1.288,.068,.643,.021,.022,0x7d502f,'iron')
   for(let a of [-1,1])box(x+a*.239,2.15,-.541,.024,1.7,.113,0x8a8b7b,'metal')
   if(j===(p.x<0?2:p.x>18?0:1)){
     notice(k,p.x<0?'supply':p.x>18?'ice':'ration',x-.071,2.511,.032,.294,p.x<0?-.083:.046)
   }
   // Rubber compression gaskets and corners, stainless hinge sleeves, lamp diffusers.
   for(let s of [-1,1]){
     box(x+s*.324,2.19,.038,.014,1.79,.027,0x252323,'plain')
     box(x,2.19+s*.888,.039,.658,.024,.021,0x2c2924,'plain')
     box(x,2.19+s*.913,.047,.67,.029,.054,tin,'metal')
     k.cyl(x-.353,2.19+s*.779,.093,.021,.106,tin,'metal')
     box(x,2.188+s*.584,-.589,.677,.033,.031,ivory,'metal')
   }
   // Folded shelf stops, mismatched runners and refitted lock plates.
   // Leave room for the prices on the return lip and the tallest cartons.
   for(let level=1;level<6;level++){
     const y=1.309+level*.305
     // The wide retention strip is part of the cabinet. Replace a
     // duplicate rod occupying the same space with the end clips.
     for(let s of [-1,1])box(x+s*.311,y+.027,-.053,.009,.048,.014,level===1?0x895330:tin,'metal')
   }
   box(x+.269,2.573,.045,.067,.084,.03,0x5b5951,'metal')
   k.cyl(x+.269,2.573,.068,.019,.019,tin,'metal',10,PI/2)
   box(x+.269,2.573,.079,.003,.02,.004,0x201717,'plain',0,0,-.18)
   for(const s of [-1,1]){
     box(x-.327,2.19+s*.779,.071,.059,.043,.025,0xb0ab9f,'metal')
     k.cyl(x-.313,2.19+s*.779,.085,.007,.006,iron,'metal',6,PI/2)
     box(x+.185*s,1.224,.075,.008,.071,.012,0x948873,'metal')
   }
   // Drink prices sit on the top channel below the gasket.
   if(j!==1){
     const u=x+(j===2?-.142:.073)
     box(u,3.017,.033,.161,.078,.006,0x855334,'wood',0,0,.016)
     price(k,u,3.017,.038,j===2?4:2,.148,.065,.016)
   }
   // Powder coat is brightest under the chiller light. Mineral
   // spotting accumulates on the bottom shelf and in the return.
   box(x,2.19,-.601,.669,1.815,.012,0x979d96,'metal')
   // Vent bands at the back of each chiller bay.
   for(let n=0;n<6;n++){
     const y=1.395+n*.305
     card(k,'coldback',x,y,-.591,.522,.104)
   }
   box(x,3.068,-.283,.594,.022,.06,W,k.glow(0xb9e5dd,.93))
   plane(x,2.188,.025,.649,1.783,W,k.glazing('cooler'))
   for(let n=0;n<3;n++){
     box(x+.238+n*.023,1.149,.068,.009,.187,.013,tin,'metal')
     plane(x-.132+n*.019,3.808,.072,.011,.039,iron,'plain')
   }
 }
 box(-.215,3.808,.075,.249,.075,.026,0x24322e,'plain')
 card(k,p.x>18?'offline':'cold',-.215,3.808,.091,.219,.056)
 rod([-.36*count,3.64,-.204],[-.36*count,4.677,-.204],.014,iron,'metal')
}
// The bag sits on its contents. Vertical pleats die away near the bottom
// gusset, leaving two thin straps pulled tight above the folded mouth.
function carryBag(k,x,y,z){
 k.at(x,y,z,.117,()=>{
   // Pleat one whole bag, then address the printed panel on its actual folds.
   // Shared positions avoid a floating rectangular label against the crinkles.
   const body=new T.CylinderGeometry(.113,.134,.289,24,8,true)
   const p=body.attributes.position,ink=new T.PlaneGeometry(1,1,6,4)
   const [u,v,w,h]=cards.thanks
   for(let j=0;j<p.count;j++){
     const t=1-Math.floor(j/25)/8,a=(j%25)*PI/12
     const f=.93+.074*Math.sin(a*7+t*2)+.049*Math.cos(a*11-t)
     const edge=Math.sin(a)**4
     p.setXYZ(j,p.getX(j)*f+.015*t*t,p.getY(j)+(.018*Math.sin(3*a)+.043*edge-.022)*t**3,
       p.getZ(j)*(.74-.39*t**4)*f)
   }
   for(let i=0;i<35;i++){
     const j=(2+Math.floor(i/7))*25+(i%7+21)%24
     ink.attributes.position.setXYZ(i,p.getX(j),p.getY(j),p.getZ(j)+.0014)
     ink.attributes.uv.setXY(i,(u+w*(i%7)/6)/1024,1-(v+h*Math.floor(i/7)/4)/printHeight)
   }
   body.computeVertexNormals();ink.computeVertexNormals()
   k.mesh(body,0,.145,0,0xe8e4ca,'cloth')
   k.mesh(ink,0,.145,0,W,print)
   // Dark interior of the gathered opening above the wrapped contents.
   body.setIndex(Array.from(body.index.array.slice(0,24*6)).reverse())
   body.computeVertexNormals()
   k.mesh(body,0,.145,0,0xa89c7d,'cloth')
   k.ball(0,.257,0,.103,.009,.043,0x827559,'cloth',8)
   for(let s of [-1,1]){
     const handle=new T.PlaneGeometry(1,1,1,10),p=handle.attributes.position
     for(let i=0;i<=10;i++)for(let side=0;side<2;side++){
       const a=i*PI/10
       p.setXYZ(2*i+side,s*.067+(.049-.024*side)*Math.cos(a)+.016,
         .264+(.152-.021*side)*Math.sin(a)+.007*Math.sin(a*3),
         .004*Math.sin(i*3)+s*.017*Math.sin(a))
     }
     handle.computeVertexNormals()
     k.mesh(handle,0,0,0,ivory,'cloth')
     // Reverse the strip for the staff side. The kit copies vertices on add.
     handle.index.array.reverse()
     handle.computeVertexNormals()
     k.mesh(handle,0,0,0,0xcdbb9b,'cloth')
   }
   k.shadow(0,0,0,.43,.31,.65)
 })
}
export function checkout(k){
 const {box,cyl,rod,shadow}=k
 // Chipped stainless nosing, plywood repairs, tabs where old ads were peeled away.
 for(let j=0;j<58;j++){
   const x=(r()-.5)*2.926,y=1.971+.058*r(),w=.005+r()*.037,h=.004+r()*.013
   // Keep adhesive flush with the laminate edge. Alternate paint losses
   // and primer scars.
   k.plane(x,y,.073+.0005*(j%3),w,h,j%3?0xb9aa8e:0x573825,'iron',0,0,.29*Math.sin(j*5))
 }
 for(let y of [1.941,2.043])box(0,y,.075,2.967,.015,.011,0xb79979,'metal')
 card(k,'till',.394,2.473,-.151,.29,.125,0,0,-.133)
 card(k,'receipt',.737,2.294,-.332,.108,.126,0,0,-.323)
 card(k,'receipt',-.278,2.067,-.391,.086,.15,0,.27,-PI/2)
 shadow(.416,2.067,-.32,.78,.683,.78)
 // The last clerk's pencil rests across the stock sheet. A denomination
 // tray below the till still holds loose change. Origins use the laminate top.
 const pencil=(a,b,r,c)=>rod([-.56+a,2.1065,-.25+a*.27],[-.56+b,2.1065,-.25+b*.27],r,c,'plain',6)
 pencil(-.081,.063,.0051,0xd09b36)
 pencil(.063,.075,.0057,tin)
 pencil(.075,.085,.0051,0xa45349)
 pencil(-.091,-.081,.0034,0xd5b880)
 pencil(-.095,-.09,.0015,iron)
 box(-.207,2.069,-.138,.244,.007,.163,0x373330,'metal')
 box(-.207,2.073,-.138,.22,.003,.143,0x3d594c,'plain')
 for(const dir of [-1,1]){
   box(-.207+.118*dir,2.077,-.138,.008,.012,.162,tin,'metal')
   box(-.207,2.077,-.138+.077*dir,.228,.012,.009,tin,'metal')
 }
 for(let [x,z,n,c] of [[-.276,-.131,3,tin],[-.177,-.109,1,tin],[-.217,-.144,2,0xb77552],[-.235,-.181,1,tin],[-.139,-.173,1,0xbe864c]]){
   for(let i=0;i<n;i++)cyl(x+i*.002,2.0756+i*.0022,z,c===tin?.012:.0095,.0022,c,'metal',12)
 }
 // The drawer lip, lock barrel and paper feed face the customer.
 box(.389,2.167,-.119,.408,.025,.021,0x211f1b,'metal')
 box(.389,2.169,-.105,.386,.006,.009,0xa28b6f,'metal')
 box(.384,2.119,-.106,.005,.021,.003,0x251a18,'plain')
 for(let j=0;j<5;j++)box(.392,2.285+j*.015,-.161,.304,.007,.013,0x413a33,'plain',-.154)
 box(.737,2.254,-.322,.152,.009,.028,0x191616,'plain')
 for(let i=0;i<2;i++)box(.69+.042*i,2.214,-.213,.027,.012,.005,i?0x4e9354:0xd69735,'plain')
 rod([.07,2.105,-.146],[.112,2.078,-.217],.005,iron,'plain')
 rod([.112,2.078,-.217],[.223,2.073,-.263],.005,iron,'plain')
 cyl(.384,2.119,-.115,.019,.016,tin,'metal',10,PI/2)
 for(let i=0;i<8;i++)for(let j=0;j<4;j++)box(.236+i*.043,2.379+j*.003,-.419-j*.03,.037,.032,.026,j===2&&i>4?0x8e482c:0x292824,'plain',-.14)
 // Holstered scan gun and coiled lead.
 box(.974,2.083,-.349,.125,.037,.197,iron,'metal')
 rod([.973,2.113,-.367],[.957,2.263,-.302],.026,0x302d29,'plain',8)
 box(.957,2.269,-.252,.093,.072,.114,iron,'metal',.13)
 box(.957,2.26,-.191,.077,.046,.011,0x591d16,'glass',.13)
 for(let i=0;i<19;i++){
   let p=n=>[.976-n*.021,2.071+.019*Math.sin(n*PI/19),-.425-.169*Math.sin(n*.163)+.012*Math.sin(n*2.45)]
   rod(p(i),p(i+1),.006,iron,'plain',5)
 }
 // Ceramic utensil crock and stacked cups.
 cyl(-1.162,2.157,-.336,.076,.182,ivory,'metal',12)
 cyl(-1.162,2.249,-.336,.069,.005,iron,'plain',12)
 for(let n=0;n<10;n++)rod([-1.162,2.117,-.336],[-1.162+r()*.118-.059,2.342+r()*.051,-.372+r()*.095],.006,n%2?tin:wood,'plain',5)
 for(let j=0;j<2;j++){
   let x=-1.224+j*.131
   cyl(x,2.157,-.579,.046,.179,ivory,'cloth',10,0,0,0,.056)
   for(let i=0;i<5+j*4;i++)cyl(x,2.222+i*.012,-.579,.059,.009,i===0?0x3c4950:ivory,'plain',10)
 }
 let below
 for(let n=0;n<3;n++){
   const unit=item(k,'bar',1.219,2.067+n*.046,-.184,n,.032+n*.17)
   if(below)below.above=unit
   below=unit
 }
 // Four rolls of scratch cards in a steel-edged countertop dispenser.
 k.at(-.54,2.067,-.579,0,()=>{
   box(0,.017,0,.562,.034,.245,iron,'metal')
   box(0,.139,-.031,.544,.238,.136,0x392e25,'iron')
   for(let j=0;j<4;j++){
     let x=(j-1.5)*.131
     card(k,'ticket'+j,x,.137,.058,.122,.17,0,0,-.119)
     box(x,.053,.075,.127,.012,.015,tin,'metal')
     box(x-.065,.135,.059,.009,.204,.021,0x585c54,'metal',-.119)
   }
   box(0,.299,0,.56,.127,.079,iron,'metal')
   card(k,'play',0,.299,.041,.536,.107)
   shadow(0,0,0,.69,.342,.66)
 })
 carryBag(k,1.263,2.067,-.531)
 card(k,'offline',.069,2.19,-.056,.109,.041,0,0,-PI/2+.313)
 for(let x of [.251,.534])k.cyl(x,2.472,-.14,.006,.007,tin,'metal',6,PI/2)
 // Chipped price tracks and the flattened bottom of a display carton.
 // The labels are on the timber edges below the individual candy bins.
 for(let j=0;j<3;j++){
   const y=1.142+.259*j
   for(let s of [-1,1]){
     box(s*.681,y,.037,1.246,.036,.017,0x73665a,'metal')
     for(let l=0;l<3;l++)price(k,s*(.211+.417*l),y,.047,(j*3+l)%6,.084,.032,.024*Math.sin(l+j))
   }
 }
 const side=k.world(0,0,0).x<0?-1:1
 k.at(.873*side,1.1625,.026,0,()=>{
   box(0,.033,.013,.475,.066,.012,0xb68246,'cloth')
   for(let s of [-1,1])box(s*.229,.032,-.072,.013,.064,.154,0x915532,'cloth')
   card(k,'play',0,.034,.021,.314,.059)
 })
 // Counter receipts under the register and a loose roll of thermal paper.
 k.cyl(.929,2.106,-.086,.038,.078,0xdfceac,'cloth',10)
 k.cyl(.929,2.146,-.086,.014,.003,0x423022,'plain',9)
 card(k,'receipt',.664,2.068,-.078,.09,.181,0,1.37,-PI/2)
}
// Sweep a cut roll, a pinched bagel or a scalloped filling into the
// same static batch. No caps or layers buried inside the bread. A coarser
// rear row uses the same profile and contact points as the front row.
function kitchenStrip(k,n,m,tile,col,point){
 const g=new T.PlaneGeometry(1,1,n,m),{position:p,uv}=g.attributes,c=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,b,u,v]=point(i,j,i/n,j/m),q=j*(n+1)+i
   p.setXYZ(q,x,y,z)
   uv.setXY(q,u,v)
   c.push(b,b*(.84+.16*b),b*(.75+.25*b))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.computeVertexNormals()
 // PlaneGeometry runs down rows, so reverse the radial winding.
 turning(g,n,Array.from({length:m+1},(_,i)=>m-i))
 food(k,g,tile,0,0,0,col)
}
const tomato=new T.CylinderGeometry(.044,.046,.009,8)
// Only skin and the cut face are exposed above the cheese.
tomato.setIndex(Array.from(tomato.index.array).slice(0,72))
function bakery(k,x,z,id,seed){
 const bagel=id===0||id===4,hero=id===1||id===5||id===6
 const near=z>-.34
 const label=['Bagel','Egg sandwich','Deli roll',null,'Toasted bagel','Ham sandwich','Pastrami hero'][id]
 k.serving(hero?'sandwich':'bread',()=>k.at(x,1.734,z,.067*Math.sin(seed),()=>{
   k.shadow(0,0,0,bagel?.186:.388,.157,.5)
   if(bagel){
     // The inside lip is a continuous return of the crust. Keep the
     // angular texture seam along the back edge, below the crown.
     const section=[[.74,0,.45],[1,.38,.98],[.84,.87,1],[.53,1,.91],
       [.24,.78,.82],[.17,.24,.43],[.29,0,.26]]
     kitchenStrip(k,near?14:10,6,id?'pastry':'roll',id?0xffeed3:W,(i,j,u,v)=>{
       const [r,h,b]=section[j],a=PI*(1-2*u),d=r*(1+.035*Math.cos(4*a+seed))
       return [.069*d*Math.sin(a),.057*h*(1+.044*Math.sin(a*3+seed)),.061*d*Math.cos(a),b,u,v]
     })
     return
   }
   if(hero){
     // Cut bottom, crushed where the sandwich is resting on its paper.
     const base=[[.83,0,.45],[1,.017,.9],[.98,.038,1]]
     kitchenStrip(k,near?12:10,2,'crumb',0xf8d19d,(i,j,u,v)=>{
       const [r,h,b]=base[j],a=PI*(1-2*u)
       const arc=q=>Math.sign(q)*Math.abs(q)**.6
       return [.145*arc(Math.sin(a))*r,h,.054*arc(Math.cos(a))*r,b,u,v*.52]
     })
     // Drape the slices over each other. The pleated lip of cold meat
     // is visible from below, the ruffled lettuce folds over the tomato.
     const meat=id===1?0xffefdc:id===5?0xf5b194:0x995438
     const folds=[[-.052,.066,.6],[.047,.069,.83],[.061,.059,1],[.052,.052,.55],[.058,.042,.9],[-.05,.04,.58]]
     const greens=[[-.048,.077,.67],[.043,.084,.81],[.065,.078,1],[.069,.067,.89]]
     for(const leaf of [false,true]){
       const profile=leaf?greens:folds
       kitchenStrip(k,near?14:10,profile.length-1,leaf?'lettuce':'ham',leaf?W:meat,(i,j,u,v)=>{
         const [d,h,b]=profile[j],a=u*2-1,s=Math.sin(7*i+seed+j*4.6)
         const depth=(d+.006*s)*(1-.98*a**8),lift=leaf?.007:.004
         return [.142*a,h+lift*Math.cos(i*4+seed+j),depth,b*(.9+.1*s),u,1-v]
       })
     }
     for(let j=-1;j<=1;j++){
       const roll=.17*Math.sin(seed+j*2)
       k.box(j*.085,.04,.001,.097,.006,.106,id===5?0xffe6b0:0xffc660,'cloth',.038,roll)
       food(k,tomato,'slice',j*.085,.071,j===0?.019:.01,W,.036,seed+j,.013)
     }
   }
   // Pull the upper crust down at both ends. The thin cut edge and
   // darker, baked shoulders follow the silhouette instead of decals.
   const section=[[-.88,0,.77],[-1,.34,.89],[-.75,.79,.99],[0,1,.87],
     [.75,.79,1],[1,.34,.96],[.88,0,.77]]
   kitchenStrip(k,near?10:8,6,id===5?'roll':'pastry',id===2?0xd4a26e:0xffe9cb,(i,j,u,v)=>{
     const [d,h,b]=section[j],a=u*2-1,r=Math.sqrt(Math.max(0,1-a**4))
     const mark=.5+.5*Math.cos(i*2.8+j*.61+seed)
     return [.148*a,(hero?.077-.014*a**8:0)+r*h*(hero?.046:.074)*(.92+.08*mark),
       d*.055*r*(1+.046*Math.sin(i+seed)),b*(.76+.24*mark),u,v]
   })
 }),label)
}
// A removable half shelf clips into the centre and end mouldings.
// Keep the other half empty so the glass retains its full sight line.
function takeaway(k,side,order){
 const {box,mesh,shadow}=k
 k.at(side*.844,1.94,-.457,0,()=>{
   const width=1.645
   for(let sign of [-1,1]){
     const u=sign*.819
     box(u,0,0,.018,.021,.633,tin,'metal')
     for(let j of [-1,1])box(u,-.013,j*.367,.023,.023,.193,iron,'metal')
   }
   box(0,-.008,0,width,.016,.613,0x796f61,'metal')
   box(0,.009,.304,width,.035,.019,tin,'metal')
   box(0,.003,.315,width-.056,.009,.003,iron,'metal')
   for(let i=0;i<2;i++){
     const x=(i===0?-.387:.387)*side
     if(i===1&&order!==2){
       for(let n=0;n<4;n++){
         const u=x-.256+n*.16,v=.132+.061*Math.sin(n*7+order)
         item(k,order?'jar':'can',u,0,v,n,.3*Math.cos(n*2+order),1,false,()=>shadow(u,0,v,.152,.141,.5))
       }
       price(k,x,.01,.318,order?3:2,.095,.034)
       continue
     }
     // Folded waxed-card deli boxes. Pressed corners, crimped seams
     // and numbered order labels sit on the same plane as the lid.
     const pack=new T.BoxGeometry(.272,.096,.201),p=pack.attributes.position
     for(let j=0;j<p.count;j++)if(p.getY(j)<0)p.setXYZ(j,p.getX(j)*.881,-.048,p.getZ(j)*.814)
     pack.computeVertexNormals()
     for(let j=0;j<2;j++){
       k.serving('sandwich',()=>k.at(x-.17+j*.342,0,j===order?-.087:.087,.074*Math.sin(3*i+j+order),()=>{
         mesh(pack,0,.048,0,j?0xcbaa6f:0xb08c5a,'cloth')
         box(0,.099,0,.281,.012,.213,ivory,'cloth')
         box(0,.079,.1,.053,.036,.006,0xf2d8a9,'cloth',.189)
         card(k,'pack',-.071,.055,.095,.092,.066,0,0,.191)
         card(k,'order'+((i+j+order)%3),.033,.106,.019,.085,.11,0,-.12,-PI/2)
         shadow(0,0,0,.394,.281,.5)
       }),'Deli takeaway')
     }
   }
 })
}
export function counter(k,deli){
 const {box,wall,shadow}=k
 // A bus tub of condiments and the bag that was never picked up.
 const side=deli?1:-1
 const cross=Math.abs(Math.cos(k.yaw()))>.5
 takeaway(k,side,cross?2:deli?1:0)
 if(deli&&!cross){
   // Nickel service bell on its weighted base, beside a spring-loaded
   // napkin dispenser. The last napkin curls out of the feed slot.
   k.at(-.116,2.262,-.516,-.16,()=>{
     box(0,.1,0,.141,.196,.105,0x835534,'metal')
     for(let s of [-1,1]){
       box(.069*s,.099,0,.011,.19,.11,tin,'metal')
       box(0,.009,.045*s,.146,.018,.025,iron,'metal')
     }
     box(0,.199,0,.137,.005,.104,tin,'metal')
     box(0,.125,.053,.117,.09,.004,iron,'metal')
     box(0,.125,.055,.102,.068,.003,ivory,'cloth')
     box(0,.117,.069,.093,.048,.003,0xfff7da,'cloth',-.59,0,.056)
     shadow(0,0,0,.212,.186,.61)
     k.cyl(.217,.01,0,.06,.02,0x292322,'metal',16)
     const dome=[[.055,.019],[.056,.024],[.051,.026],[.048,.044],[.036,.058],[.022,.066],[.007,.069]]
     k.mesh(new T.LatheGeometry(dome.map(v=>new T.Vector2(...v)),16),.217,0,0,0xe9d3ab,'metal')
     k.cyl(.217,.076,0,.005,.022,iron,'metal',8)
     k.cyl(.217,.088,0,.015,.007,tin,'metal',12)
     shadow(.217,0,0,.171,.171,.64)
   })
 }
 // Old orders under a spring-loaded aluminium bar. The outer counter
 // instead has a roll of sandwich paper and a toothed cutting strip.
 k.at(cross?-.738:side*(-1.304),2.262,-.623,0,()=>{
   if(cross){
     box(0,.018,0,.492,.036,.201,iron,'metal')
     for(let s of [-1,1])box(.223*s,.078,0,.018,.116,.178,tin,'metal')
     k.cyl(0,.103,-.01,.073,.423,0xd7c4a2,'cloth',12,0,0,PI/2)
     box(0,.121,.099,.484,.025,.018,tin,'metal')
     box(0,.146,.057,.404,.003,.1,ivory,'cloth',.331)
     box(0,.09,.108,.404,.073,.003,0xd9c59f,'cloth')
   }else{
     box(0,.019,0,.37,.036,.168,iron,'metal')
     for(let s of [-1,1])box(.132*s,.132,0,.019,.239,.021,tin,'metal')
     box(0,.253,0,.388,.048,.034,0xc6b499,'metal')
     for(let j=0;j<3;j++){
       const x=(j-1)*.103
       card(k,'receipt',x,.159+j*.011,.013,.089,.168,0,(j-1)*.05)
       box(x,.238,.021,.033,.024,.009,0x8c7457,'metal')
     }
   }
   shadow(0,0,0,.546,.328,.67)
 })
 k.at(side*.984,2.262,-.478,side*.14,()=>{
   box(0,.013,0,.383,.026,.211,tin,'metal')
   for(let s of [-1,1]){
     box(0,.042,.104*s,.385,.061,.011,iron,'metal')
     box(.186*s,.042,0,.013,.062,.194,iron,'metal')
   }
   for(let i=0;i<3;i++){
     let x=-.103+i*.101
     item(k,'sauce',x,.026,.032*Math.sin(7*i),[0,2,1][i],.283*Math.cos(i*3))
   }
   shadow(0,0,0,.595,.322,.66)
 })
 k.serving('sandwich',()=>k.at(side*1.442,2.262,-.583,-.162,()=>{
   box(0,.147,0,.221,.294,.156,0xb88d58,'cloth')
   box(0,.309,0,.216,.051,.141,0xc8a16b,'cloth',.229)
   box(0,.335,.034,.218,.052,.063,0xb48955,'cloth',-.231)
   box(0,.319,.084,.221,.039,.013,0xcfa36c,'cloth',-.136)
   card(k,'receipt',0,.193,.082,.092,.183,0,.06)
   box(0,.286,.085,.067,.022,.004,ivory,'cloth',0,0,.112)
   shadow(0,0,0,.372,.285,.66)
 }),'Bagged lunch')
 card(k,'receipt',side*.441,2.265,-.519,.118,.213,0,-.283,-PI/2)
 shadow(0,1.013,-.479,4.09,1.77,.86)
 wall(0,1.631,-.459,3.446,1.262,.919)
 // Chipped porcelain enamel and a shallow tide line below the service vents.
 box(0,1.321,-.465,3.44,.641,.912,deli?0x836757:0x68806a,'metal')
 card(k,'stain',0,1.126,-.006,3.424,.238)
 for(let side of [-1,1]){
   box(1.702*side,1.356,-.004,.047,.539,.024,0x8c7358,'metal')
   box(1.721*side,1.356,-.46,.009,.552,.891,0x493c2e,'iron')
   for(let j=0;j<6;j++)box(1.733*side,1.264+j*.043,-.479,.024,.021,.652,0x958472,'metal',0,0,side*.37)
   for(let y of [1.179,1.56])k.cyl(side*1.703,y,.012,.009,.012,iron,'metal',6,PI/2)
 }
 // Chips along the kick rail, clustered around the mounting holes.
 for(let i=0;i<72;i++){
   const x=1.676*Math.sin(i*1.877),h=.004+i%5*.003
   k.plane(x,i%3?1.59-h:1.162+h,-.004,.006+.006*(i%6),h*2,i%4?0x73391f:0xbb9070,'plain',0,0,.38*Math.cos(i))
 }
 box(0,1.101,-.017,3.455,.107,.08,iron,'iron')
 box(0,1.629,-.461,3.452,.06,.936,tin,'metal')
 box(0,2.227,-.602,3.49,.07,.627,0xb1a58e,'metal')
 box(0,1.607,.006,3.45,.017,.051,0x322f26,'metal')
 box(0,2.207,-.288,3.49,.024,.029,0x5c4d3f,'metal')
 box(0,2.182,-.357,3.36,.026,.09,iron,'metal')
 box(0,2.161,-.356,3.29,.016,.024,W,k.glow(0xffefd8,2.6))
 box(0,2.165,-.853,3.31,.018,.023,W,k.glow(0xffe2bf,1.1))
 // Curved glass sweep, with matching non-rectangular end panels and moulded rails.
 const profile=[[.001,1.652],[.001,1.927]]
 for(let i=1;i<=8;i++){const a=i*PI/16;profile.push([-.306+.307*Math.cos(a),1.927+.3*Math.sin(a)])}
 const g=new T.PlaneGeometry(3.402,1,1,profile.length-1)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){const [z,y]=profile[profile.length-1-(i>>1)];p.setXYZ(i,p.getX(i),y,z)}
 g.computeVertexNormals()
 k.mesh(g,0,0,0,W,k.glazing('cooler'))
 // Sweep the rubber gasket and rolled nickel moulding in a single
 // strip. The same profile trims the front and glass at either end.
 const section=[[-.027,-.015,.19],[-.027,.003,.19],[-.024,.005,.24],[-.021,.015,.75],
   [-.013,.019,1],[.014,.019,1],[.021,.015,.74],[.024,.005,.24],[.027,.003,.19],[.027,-.015,.19]]
 const strip=new T.PlaneGeometry(1,1,section.length-1,profile.length-1),tint=[]
 for(let i=0;i<strip.attributes.position.count;i++){
   const j=profile.length-1-Math.floor(i/section.length),a=Math.max(0,j-1)*PI/16
   const [z,y]=profile[j],[x,d,b]=section[i%section.length]
   strip.attributes.position.setXYZ(i,x,y+d*Math.sin(a),z+d*Math.cos(a))
   strip.attributes.uv.setXY(i,x/.69,y/.69-z/.69)
   tint.push(b,b,b)
 }
 strip.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 strip.computeVertexNormals()
 for(let x of [-1.701,0,1.701]){
   k.mesh(strip,x,0,0,x?0xeee2ca:0xb4a187,'metal')
   for(let y of [1.701,1.904])k.cyl(x,y,.022,.007,.007,iron,'metal',6,PI/2)
   if(!x)continue
   const shape=new T.Shape()
   shape.moveTo(.913,1.655)
   for(const [z,y] of profile)shape.lineTo(-z,y)
   shape.lineTo(.913,2.218)
   const panel=new T.ShapeGeometry(shape),uv=panel.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+.001)/.914,(uv.getY(i)-1.652)/.575)
   k.mesh(panel,x,0,0,W,k.glazing('cooler'),0,PI/2)
   box(x,1.936,-.909,.034,.557,.038,iron,'metal')
   box(x*.771,1.373,.018,.629,.274,.032,0x332c25,'iron')
   for(let j=0;j<7;j++)box(x*.771,1.275+.032*j,.038,.574,.014,.026,tin,'metal',.32)
 }
 // Sliding insulated rear doors block the view straight through to
 // the kitchen floor. Pulls and guide rails face the staff aisle.
 for(let s of [-1,1]){
   const x=s*.833,z=-.874+s*.017
   box(x,1.931,z,1.684,.499,.028,0x888473,'metal')
   card(k,'coldback',x,1.933,z+.016,1.623,.468)
   box(x+s*.658,1.934,z-.036,.031,.227,.021,iron,'metal')
   for(let y of [1.834,2.034])box(x+s*.658,y,z-.024,.03,.026,.039,tin,'metal')
 }
 for(let y of [1.676,2.183])box(0,y,-.871,3.38,.034,.085,0x907965,'metal')
 for(let i=0;i<7;i++){
   let x=-1.38+i*.46
   box(x,1.694,-.447,.429,.069,.633,0xd2c5ad,'metal')
   box(x,1.729,-.447,.396,.008,.59,0x473124,'iron')
   card(k,'liner'+((i+(cross?2:deli?0:1))%3),x,1.734,-.447,.376,.562,0,.017*Math.sin(i*4),-PI/2)
   for(let n=0;n<2;n++)box(x,1.726,-.146-.602*n,.432,.022,.036,tin,'metal')
   if(i!==3)for(let j=0;j<4;j++){
     if(r()<(i===1||i===5||i===6?.59:.24)&&j>0)continue
     let dx=x+.023*Math.sin(j+i),z=-.228-j*.146
     bakery(k,dx+(i===0||i===4?.063*Math.cos(j*5):0),z,i,i*9+j*5)
   }
   if(i===3){
     // A pair of scalloped service tongs and crumbs on an empty liner.
     k.at(x-.021,1.735,-.415,.29,()=>{
       for(let s of [-1,1]){
         k.beam([.013*s,.014,-.167],[.056*s,.014,.115],.014,.018,tin,'metal')
         k.cyl(.056*s,.014,.143,.029,.013,tin,'metal',7)
       }
       k.cyl(0,.013,-.164,.02,.019,iron,'metal',8)
     })
     for(let n=0;n<23;n++)k.plane(x+.158*Math.sin(n*31),1.735,-.441+.256*Math.cos(n*5),.008,.005,0xc49152,'cloth',-PI/2,0,n)
   }
   // Spring clips tip each card up to the eye line at the counter.
   const y=1.755+.003*Math.sin(i*5),tilt=-.47+.09*Math.sin(i)
   box(x,1.693,-.101,.039,.072,.016,tin,'metal')
   box(x,y,-.097,.185,.093,.013,iron,'metal',tilt)
   card(k,'bakery'+i,x,y-.009*Math.sin(tilt),-.097+.009*Math.cos(tilt),.173,.082,0,0,tilt)
 }
 // The service channel is folded around the steel kick board.
 for(let y of [1.161,1.589]){
   box(0,y,.004,3.384,.009,.011,0x937e65,'metal')
   box(0,y-.012,.002,3.384,.012,.009,0x342817,'iron')
 }
 const signHeight=deli?.4:.252
 box(0,1.382,-.002,1.41,signHeight+.018,.021,iron,'metal')
 card(k,deli?'sandwich':'hours',0,1.382,.013,1.394,signHeight)
 for(let side of [-1,1])for(let edge of [-1,1])
   k.cyl(.669*side,1.382+(signHeight*.5-.027)*edge,.016,.008,.011,iron,'metal',6,PI/2)
 if(!cross){
   // A clipped service change rests against the left of the old sign.
   const x=deli?.849:-.849
   box(x,1.423,.003,.277,.224,.023,0x8e673e,'wood')
   card(k,deli?'shift1':'shift0',x,1.424,.017,.266,.184,0,-.063)
   for(let s of [-1,1])box(x+s*.102,1.506-s*.009,.019,.051,.03,.004,0xa5936b,'cloth',0,0,s*.22)
 }
 k.light(0,2.047,-.171,0xffd09b,2.12,2.11)
}
// A suspended produce scale hangs over the crates. The loaded pan, bail
// and dial are fixed to one joist, inside the footprint of the island.
function marketScale(k,old){
 const {box,cyl,rod}=k
 k.at(.083,0,old?-.28:-.448,old?.339:-.29,()=>{
   box(0,4.729,0,.397,.072,.112,wood,'wood')
   rod([0,4.711,0],[0,3.508,0],.011,iron,'metal')
   cyl(0,3.556,0,.031,.081,tin,'metal')
   cyl(0,3.372,0,.178,.084,old?0x994432:0x42716d,'metal',32,PI/2)
   // The glazed plate is circular, so the faded numerals run right up
   // to the folded seam of the bezel.
   const g=new T.CircleGeometry(.15,32),uv=g.attributes.uv
   const [x,y,w,h]=cards.dial
   for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/1024,1-(y+(1-uv.getY(i))*h)/printHeight)
   for(let side of [-1,1])k.at(0,3.372,0,side<0?PI:0,()=>{
     cyl(0,0,.047,.165,.017,0x9e886f,'metal',32,PI/2)
     k.mesh(new T.TorusGeometry(.154,.0065,5,28),0,0,.058,0xb1a488,'metal')
     k.mesh(g,0,0,.057,0xd3c5ae,print)
     for(let s of [-1,1])cyl(s*.076,-.057,.06,.004,.006,iron,'metal',6,PI/2)
     rod([-.037,-.023,.061],[.112,.076,.061],.004,0xa62b18,'plain',4)
     cyl(0,0,.062,.013,.012,iron,'metal',8,PI/2)
   })
   rod([0,3.21,0],[0,3.103,0],.01,tin,'metal')
   cyl(0,3.17,0,.021,.058,0x9a4227,'metal',8)
   k.mesh(new T.TorusGeometry(.024,.006,5,12),0,3.083,0,iron,'metal')
   cyl(0,3.06,0,.015,.014,tin,'metal',8)
   for(let n=0;n<3;n++){
     let a=PI+n*PI*2/3
     const x=.217*Math.sin(a),z=.217*Math.cos(a)
     rod([0,3.063,0],[x,2.67,z],.005,iron,'metal',5)
     cyl(x,2.675,z,.009,.021,tin,'metal',6)
   }
   const profile=[[0,0],[.11,.009],[.2,.054],[.219,.074],[.224,.078],[.218,.087],[.204,.064],[.132,.026],[0,.012]]
   const pan=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),16)
   k.mesh(pan,0,2.593,0,0xbfbcb0,'metal')
   const ring=[]
   for(let n=0;n<6;n++){
     const a=n*PI/3
     ring.push(k.serving('orange',()=>k.ball(.102*Math.sin(a),2.668,.102*Math.cos(a),.049,.049,.049,n%3?0xe87a1b:0xcc6318,'cloth',7)))
   }
   const core=k.serving('orange',()=>k.ball(0,2.656,0,.05,.051,.05,0xc3611d,'cloth',7))
   for(let i=0;i<3;i++){
     const crown=k.serving('orange',()=>food(k,fruit(0),'orange',.061*Math.sin(i*2.094),2.745,.061*Math.cos(i*2.094),i===1?W:0xffddbe,0,i))
     ring[2*i].above=crown
     if(!i)core.above=crown
   }
 })
}
// Shallow stem wells, pleated shoulders and browned undersides. Reuse
// the same two profiles for the exposed fruit on the stand and scale.
const fruitProfiles=[]
function fruit(key){
 if(fruitProfiles[key])return fruitProfiles[key]
 const apple=key===2||key===3
 const rings=apple?[[.003,-.043],[.031,-.039],[.049,.012],[.036,.044],[.024,.047],[0,.033]]:
   [[.003,-.048],[.035,-.033],[.049,.005],[.038,.033],[.017,.046],[0,.042]]
 const g=new T.LatheGeometry(rings.map(v=>new T.Vector2(...v)),8)
 // The final ring closes to a point. Drop the collapsed halves of each quad.
 g.setIndex(Array.from(g.index.array).filter((_,i)=>i%30<27))
 const p=g.attributes.position,tint=[]
 for(let i=0;i<p.count;i++){
   const a=Math.floor(i/rings.length)*PI/4,j=i%rings.length
   // Lobes converge to a single indented calyx. Streaks of blush,
   // green shoulders and bruising below the core follow the fruit.
   const lobe=Math.cos(a*3+key),d=1+(apple?.046:.022)*lobe
   p.setXYZ(i,p.getX(i)*d,p.getY(i)+(apple&&j>0&&j<5?.003*lobe:0),p.getZ(i)*d)
   const b=[.26,.68,1,.96,.84,.31][j]*(.92+.08*lobe)
   tint.push(b,b*(.89+.11*Math.cos(a)),b*.82)
   g.attributes.uv.setXY(i,Math.floor(i/rings.length)/8,j*.2)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.computeVertexNormals()
 turning(g,8,[0,2,3],true)
 // End each coarse sector on the same pole vertex as its full-detail
 // triangle. The duplicate at the far side of the seam has no normal.
 const far=Array.from(g.userData.farIndex)
 for(let i=0;i<8;i+=2)far.push(i*6+3,(i+2)*6+3,i*6+5)
 g.userData.farIndex=new Uint16Array(far)
 fruitProfiles[key]=g
 return g
}
function plantains(k){
 // Six peel ribs sweep from the common green neck to the dry blossom.
 // Fan apart the tips and vary their height across the hand.
 const rings=[[-.157,.006,.19],[-.146,.009,.45],[-.121,.012,.65],[-.101,.023,.92],
   [-.064,.028,1],[.003,.029,1],[.076,.026,1],[.119,.02,.86],[.14,.01,.62],[.147,.006,.16],[.151,0,.14]]
 for(let j=-2;j<=2;j++){
   const g=new T.PlaneGeometry(1,1,6,rings.length-1),p=g.attributes.position,tint=[]
   for(let i=0;i<p.count;i++){
     const [z,r,b]=rings[Math.floor(i/7)],a=(i%7)*PI/3+.32*j
     const t=z/.15
     const x=j*(.059+.008*t-.017*Math.max(0,-t)**3)
     const y=.192+.067*t*t-.027*t+.011*Math.sin(j*3+t*2)+.003*(2-Math.abs(j))
     const slope=Math.atan((.134*t-.027)/.15)
     const d=r*Math.cos(a)
     p.setXYZ(i,x+r*Math.sin(a),y+d*Math.cos(slope),z-d*Math.sin(slope))
     g.attributes.uv.setXY(i,(i%7)*.058,(z+.16)*2.1)
     const shade=b*(.78+.18*Math.cos(3*a+j)+.04*Math.sin(5*t+j))
     tint.push(shade*(t<-.7?.66:1),shade*(t>.82?.67:1),shade*.64)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
   g.computeVertexNormals()
   turning(g,6,[0,2,4,5,7,9,10].reverse())
   k.serving('banana',()=>{
     k.mesh(g,0,0,0,[0xedb727,0xffdc36,0xffc02a,0xf6ce28,0xd7b629][j+2],'cloth')
     if(j===2)k.rod([-.076,.284,-.155],[.076,.284,-.155],.014,0x817432,'cloth',7)
   },'Plantain')
 }
}
const halfBuried=new T.SphereGeometry(.049,6,2,0,PI*2,0,PI*.57)
function produce(k,old){
 const {box,rod,shadow}=k
 k.wall(0,1.515,0,1.018,1.03,1.42)
 marketScale(k,old)
 // A grocer's old two-sided enamel board fastened to the back pair
 // of crate stiles. Only the western stand kept its sign.
 if(old){
   for(let s of [-1,1])box(s*.399,2.189,-.711,.03,1.028,.034,wood,'wood')
   box(0,2.552,-.683,.881,.322,.021,0x764024,'wood',0,0,-.026)
   for(let s of [-1,1])card(k,'market',0,2.552,-.683+s*.012,.85,.296,s<0?PI:0,-.026*s)
   for(let s of [-1,1])for(let j of [-1,1])k.plane(.396*s,2.552-.011*s+.131*j,-.669,.011,.011,iron,'metal')
 }
 shadow(0,1.005,0,1.749,2.434,.91)
 box(0,1.798,0,1.02,.049,1.39,wood,'timber')
 box(0,1.182,0,1.017,.046,1.39,wood,'timber')
 for(let s of [-1,1]){
   for(let side of [-1,1])box(side*.459,1.39,.637*s,.084,.78,.076,0xb58b5d,'wood')
   box(0,1.725,s*.647,1.012,.124,.05,0x6b4733,'wood')
   box(s*.47,1.725,0,.051,.124,1.37,0x705133,'wood')
 }
 for(let i=0;i<6;i++){
   let x=i%2?.247:-.247,z=.459-Math.floor(i*.5)*.452
   k.at(x,1.823,z,.032*Math.sin(9*i),()=>{
     box(0,.027,0,.47,.048,.423,0x7b522e,'wood')
     for(let s of [-1,1]){
       for(let y of [.085,.161]){
         box(0,y,.201*s,.465,.059,.027,0xc59c67,'wood')
         box(s*.223,y,0,.024,.064,.393,0xac7b51,'wood')
       }
       for(let j of [-1,1])box(s*.196,.113,.169*j,.031,.167,.039,wood,'wood')
     }
     if(i===0)card(k,'valencia',0,.121,.216,.293,.108)
     if(i===2||i===3){
       card(k,'orchard',i===2?-.238:.238,.117,0,.248,.098,i===2?-PI/2:PI/2,.037)
     }
     if(i<2){
       for(let x of [-.198,.198])for(let y of [.085,.162])k.cyl(x,y,.217,.006,.008,iron,'metal',6,PI/2)
       box(.109,.192,.217,.138,.058,.008,0x8f723f,'wood')
       price(k,.109,.195,.224,3+i,.133,.053)
     }
     if(i===1){
       // Folded packing paper lifts the last hand of plantains to the rim.
       box(0,.107,0,.365,.111,.29,0x987449,'cloth')
       plantains(k)
       return
     }
     const color=[0xff871e,0xffca28,0xb5ce42,0xae281a,0xdb9d28,0x69854c][i]
     // Slatted crates have a brown-paper packing layer. Omit fruit below it.
     const full=i===0||i===2
     box(0,full?.103:.075,0,.385,full?.094:.05,.346,0x745337,'cloth')
     const lower=[],kind=i===0||i===4?'orange':i===5?'vegetable':'apple'
     for(let a=0;a<4;a++)for(let j=0;j<3;j++){
       let x=(a-1.5)*.094+.011*Math.sin(j*7+a),z=(j-1)*.111+.01*Math.sin(i*4+a)
       let c=i===4&&old?0x775835:color-[0x140606,0,0x081508,0x040808][(i+3*a+j)%4]
       const base=full?null:k.serving(kind,()=>k.mesh(halfBuried,x,.103,z,c,'cloth'))
       if(i===4)continue
       // Keep the shop's independent scatter sequence unchanged when
       // filling out the two front piles.
       const gap=r()<(old?.44:.25)
       if(gap&&!full)continue
       x+=gap?0:r()*.012-.006;z+=gap?0:r()*.025-.012
       const h=.198+.004*Math.cos(a*2+j)
       const apple=i===2||i===3
       const bruised=!gap&&r()<.42
       const unit=k.serving(kind,()=>{
         if(i===0||i===3){
           const tone=i===3?(bruised?0xac7142:0xf0cc8f):(bruised?0xe8be87:W)
           food(k,fruit(i),i===3?'tomato':'orange',x,h,z,tone,.07*Math.sin(j+a),a*6+j)
         }else k.mesh(fruit(i),x,h,z,bruised?c-0x251609:c,'cloth',0,a*6+j)
         if(apple)rod([x,h+.033,z],[x+.007,h+.057,z],.0035,0x454121,'plain',4)
         if(apple&&(i+a+j)%3===1)k.plane(x+.019,h+.057,z,.028,.052,0x899845,'leaf',-1.423,j*.724,.183)
       })
       if(base)base.above=unit
       if(full)lower.push(unit)
     }
     if(full)for(let n=0;n<3;n++){
       const dx=(n-1)*.094,dz=n===1?.051:-.054
       const crown=k.serving(kind,()=>{
         if(i===0)food(k,fruit(0),'orange',dx,.265,dz,n===2?0xf9ddb8:W,0,n*5)
         else k.mesh(fruit(i),dx,.265,dz,n===2?color-0x120603:color,'cloth',0,n*5)
         if(i===2)rod([dx,.298,dz],[dx-.005,.327,dz],.003,0x503421,'plain',4)
       })
       const row=n===1?2:0
       for(const index of [n*3+row,(n+1)*3+row])lower[index].above=crown
     }
   })
 }
 for(let i=0;i<2;i++){
   let x=.236-i*.477
   box(x,1.404,.324,.441,.392,.54,0xbc8e60,'cloth',0,.012)
   box(x,1.59,.246,.051,.029,.715,0xe0be8e,'cloth')
   card(k,i===(old?1:0)?'orchard':'valencia',x,1.41,.6,.27,.112,0,.05)
   for(let s of [-1,1])box(x+s*.211,1.41,.592,.017,.351,.007,0x8b6746,'cloth')
   box(x,1.552,.595,.047,.085,.007,0xc09a63,'cloth',0,0,.07)
   shadow(x,1.204,.326,.599,.697,.67)
 }
}
// A gravity-feed slicer and a panini press share the same mounting space
// in the two shops. Keep the carriage, switch and plug facing the staff aisle.
function prep(k,deli){
 const {box,cyl,beam,rod}=k
 k.at(-.545,1.995,-10.402,.034,()=>{
   k.shadow(0,0,0,.818,.603,.66)
   for(let s of [-1,1])for(let t of [-1,1])cyl(.247*s,.018,.135*t,.027,.036,iron,'plain',6)
   box(0,.083,0,.582,.094,.368,0x989588,'metal')
   for(let i=0;i<6;i++)box(-.234+i*.025,.078,.186,.016,.048,.009,0x34342b,'iron')
   cyl(.207,.082,.192,.033,.023,iron,'metal',10,PI/2)
   box(.207,.099,.206,.006,.024,.004,ivory,'plain',0,0,.17)
   for(let i=0;i<2;i++)box(.023+i*.048,.081,.188,.031,.044,.017,i?0x913921:0x31533f,'metal')
   if(deli){
     box(-.109,.259,-.105,.276,.261,.141,0x736d5e,'metal')
     // Sharp steel rim, recessed guard, drive spindle and blade cover.
     for(const [z,r,h,c] of [[-.039,.189,.086,0x4f4b41],[.012,.177,.019,0xcdd0c8],[.024,.153,.008,0x847e73],[.041,.034,.026,iron]]){
       cyl(-.082,.327,z,r,h,c,'metal',20,PI/2)
     }
     rod([.131,.142,.127],[.131,.421,.083],.012,tin,'metal')
     box(.147,.22,.1,.194,.023,.212,0x888477,'metal',.073,0,-.16)
     box(.218,.295,.091,.019,.164,.206,0x949486,'metal',0,0,-.16)
     rod([.218,.335,.119],[.287,.338,.189],.017,tin,'metal')
     cyl(.287,.355,.189,.029,.141,0x39332e,'plain',9)
     rod([-.229,.494,.024],[.043,.494,.024],.024,tin,'metal')
     cyl(-.082,.531,.001,.066,.051,iron,'metal',8)
   }else{
     // Lid propped open with the ridged iron plates exposed.
     box(0,.147,0,.57,.034,.359,0x292721,'iron')
     for(let i=-5;i<=5;i++)box(i*.044,.166,0,.023,.009,.336,0x625541,'iron')
     for(let s of [-1,1]){
       cyl(s*.216,.183,-.158,.048,.071,tin,'metal',8,0,0,PI/2)
       beam([s*.212,.268,.085],[s*.212,.365,.183],.023,.023,tin,'metal')
     }
     box(0,.244,0,.568,.059,.347,0x867f6f,'metal',-.347)
     box(0,.214,.011,.548,.026,.33,0x312b21,'iron',-.347)
     rod([-.234,.365,.183],[.234,.365,.183],.024,iron,'plain',9)
   }
   rod([-.24,.072,-.161],[-.366,.026,-.196],.009,iron,'plain')
   rod([-.366,.026,-.196],[.147,.028,-.224],.009,iron,'plain')
   rod([.147,.028,-.224],[.147,.243,-.204],.009,iron,'plain')
   box(.147,.239,-.218,.052,.046,.053,0x595243,'plain')
 })
}
function espresso(k){
 const {box,rod,cyl,shadow}=k
 shadow(0,0,0,1.23,.932,.86)
 box(0,.056,0,.893,.103,.617,0x656052,'metal')
 box(0,.31,-.16,.882,.516,.296,iron,'iron')
 box(0,.535,0,.93,.256,.575,0xa29784,'metal')
 box(0,.681,-.049,.961,.047,.528,0x433c34,'metal')
 for(let j=-5;j<=5;j++)box(.068*j,.107,.167,.019,.008,.264,tin,'metal')
 for(let s of [-1,1]){
   let x=s*.192
   cyl(x,.366,.147,.09,.11,tin,'metal',12)
   cyl(x,.308,.147,.069,.019,iron,'metal',12)
   rod([x,.328,.138],[x-.108,.365,.397],.023,iron,'metal',8)
   for(let n=0;n<4;n++)box(x-.073+.052*n,.535,.301,.038,.036,.017,n===1?0x853521:0x302821,'plain')
   for(let a=0;a<2;a++){
     cyl(x+a*.134,.761,.029,.05,.114,ivory,'metal',10,0,0,0,.061)
     cyl(x+a*.134,.819,.029,.05,.005,0x665c48,'plain',10)
   }
 }
 rod([-.401,.434,.242],[-.391,.337,.381],.016,tin,'metal')
 rod([-.391,.337,.381],[-.39,.182,.37],.016,tin,'metal')
 cyl(0,.546,.304,.073,.026,iron,'metal',14,PI/2)
 cyl(0,.546,.32,.063,.009,ivory,'metal',14,PI/2)
 rod([0,.546,.326],[.037,.582,.326],.004,0x872714,'plain')
}
function hangingPlant(k,x,y,z){
 const {rod,cyl,plane}=k
 cyl(x,y,z,.118,.194,0x9b5733,'iron',11,0,0,0,.154)
 cyl(x,y+.099,z,.144,.009,iron,'wood',11)
 for(let j=0;j<6;j++){
   const a=PI/3*j+.4
   rod([x+.147*Math.cos(a),y+.079,z+.147*Math.sin(a)],[x,y+.57,z],.005,tin,'rope',4)
   const p=m=>[x+(.083+m*.026)*Math.cos(a)+.029*Math.sin(m*2),y+.112-.067*m+.158*Math.sin(.304*m),z+(.091+m*.026)*Math.sin(a)]
   for(let m=0;m<9+j;m++){
     rod(p(m),p(m+1),.004,0x455122,'plain',4)
     let [u,v,w]=p(m)
     plane(u,v-.049,w,.073+r()*.064,.152,m%3?0x95ac63:0xf3ec8c,'leaf',.37,r()*PI,PI+r()*2.4-1.2)
   }
 }
 rod([x,y+.566,z],[x,4.816,z],.009,iron,'metal')
}
// A side stockroom keeps the aisle through to the till free. The broken rack
// against its side wall and the dropped cartons stop short of the doorway.
function storeroom(k,deli){
 const {box,plane,wall,shadow,at}=k
 const partition=(x,y,z,w,h,d,m='concrete')=>{
   box(x,y,z,w,h,d,deli?0xa19e86:0xb3a086,m)
   wall(x,y,z,w,h,d)
 }
 partition(2.016,2.898,-9.072,.149,3.793,3.254)
 partition(2.579,2.898,-7.383,1.287,3.793,.182)
 partition(5.061,2.898,-7.383,1.31,3.793,.182)
 partition(3.814,4.031,-7.383,1.209,1.517,.182)
 for(let x of [3.219,4.403]){
   box(x,2.167,-7.37,.127,2.336,.285,iron,'wood')
   box(x,2.17,-7.211,.042,2.327,.028,tin,'metal')
 }
 box(3.813,3.258,-7.367,1.263,.14,.295,wood,'wood')
 box(3.813,1.011,-7.367,1.21,.021,.259,tin,'metal')
 card(k,'staff',3.817,3.253,-7.213,.381,.117)
 framed(k,deli?'hours':'essex',4.009,3.906,-7.244,2.063,deli?.435:.998)
 plane(2.634,2.242,-7.279,.948,2.215,W,posters(k))
 plane(5.095,2.361,-7.256,1.12,1.773,W,graffiti(k,5))
 for(let x of [2.542,5.089])card(k,'stain',x,1.331,-7.266,1.104,.633)
 // Open utility shelving and stock that never made it onto the shop floor.
 for(let x of [5.231,5.576])for(let z of [-9.623,-7.773])box(x,2.032,z,.031,2.064,.033,0x70644e,'metal')
 for(let i=0;i<5;i++){
   let y=1.158+.441*i
   box(5.402,y,-8.698,.389,.042,1.89,tin,'metal')
   if(i<2)continue
   for(let j=0;j<6;j++)if(r()<.7)item(k,j%2?'soap':'carton',5.34,y+.021,-7.985-j*.28,i+j,-1.56)
 }
 wall(5.402,2.053,-8.698,.39,2.104,1.898)
 box(4.45,4.147,-8.538,.917,.076,.285,tin,'metal')
 box(4.45,4.102,-8.538,.813,.029,.064,W,k.glow(0xffe2bf,1.1))
 for(let x of [4.101,4.798])k.cyl(x,4.453,-8.538,.009,.631,tin,'metal')
 // A narrow toppled shelf, bent brackets, displaced cans and an abandoned basket.
 at(4.955,0,deli?-4.032:-5.209,.084,()=>{
   box(0,1.221,0,.443,.049,1.791,0x8f8571,'metal',.218,0,-.031)
   wall(0,1.205,0,.556,.421,1.85)
   for(let x of [-.172,.172])box(x,1.201,-.801,.039,.403,.037,iron,'metal')
   shadow(0,1.007,0,.944,2.483,.8)
   for(let m=0;m<3;m++){
     const x=.091*Math.sin(m*7),z=-.59+m*.241
     card(k,'receipt',x,1.251-.222*z-.031*x,z,.11,.197,0,.221*m,-PI/2+.218)
   }
   for(let m=0;m<6;m++){
     let x=-.41-.163*m,z=.29+r()*.701
     const contact=()=>shadow(x,1.003,z,.227,.181,.65)
     if(m%3===0)item(k,'tin',x,1.002,z,m,-.68,1,false,contact)
     else k.serving('soda',()=>{
       k.cyl(x,1.039,z,.036,.137,m%2?0x962719:0xd8a259,'metal',8,PI/2,0,.47*m)
       contact()
     },'Canned soda')
   }
 })
}
export function livedIn(k,deli){
 const {at,box,plane,rod,shadow}=k
 overhead(k,deli)
 hangingPlant(k,-3.412,3.427,-.603)
 hangingPlant(k,.549,3.927,-.603)
 at(deli?.994:-.242,0,deli?-4.315:-5.896,0,()=>produce(k,!deli))
 at(-5.55,0,-2.957,PI/2,()=>{
   framed(k,'deli',0,3.993,.028,1.098,1.363)
   framed(k,'sky0',1.381,3.905,.028,1.324,.869)
 })
 // Reclaimed station pointer above the deli's preparation line. The
 // bodega keeps a pair of framed neighbourhood photos here instead.
 if(deli)framed(k,'essex',.221,3.681,-10.617,2.628,1.249)
 else{
   framed(k,'sky1',-.674,3.751,-10.617,1.484,.971)
   framed(k,'sky0',.967,3.747,-10.617,1.458,.953)
 }
 box(.152,2.783,-10.573,3.222,.053,.266,0x835e3e,'wood')
 for(let x of [-1.312,.125,1.618]){
   rod([x,2.493,-10.68],[x,2.757,-10.461],.014,tin,'metal')
   box(x,2.611,-10.68,.043,.287,.032,iron,'metal')
 }
 for(let i=0;i<21;i++){
   if(r()<.19)continue
   item(k,i<10?'sauce':'jar',-1.363+i*.143,2.81,-10.567+r()*.043,i>>1,.21*Math.sin(i*4))
 }
 // A few bruised oranges rolled off the display.
 for(let i=0;i<3;i++){
   let x=(deli?.924:-.14)+.421*Math.sin(i*5.73),z=(deli?-3.5:-5.217)+i*.216
   k.serving('orange',()=>{
     k.ball(x,1.049,z,.049,.048,.051,[0xc97926,0xea942d,0x916025][i],'cloth',7)
     shadow(x,1.002,z,.165,.161,.66)
   },'Bruised orange')
 }
 // Grease-stained flood cutoff, painted coving and scarred masonry between studs.
 box(.127,4.544,-10.611,3.493,.1,.119,0x69503e,'timber')
 for(let x of [-1.484,1.824]){
   box(x,3.233,-10.623,.117,2.418,.127,wood,'wood')
   plane(x,3.235,-10.554,.161,1.976,W,posters(k))
 }
 box(.078,4.416,-10.423,2.393,.069,.112,tin,'metal')
 box(.078,4.368,-10.409,2.279,.036,.041,W,k.glow(0xffe2bf,1.1))
 for(let x of [-.907,1.017])rod([x,4.385,-10.421],[x,4.575,-10.694],.022,iron,'metal')
 plane(5.663,2.718,-3.188,2.273,2.848,W,posters(k),0,-PI/2)
 plane(5.662,3.566,-1.161,2.301,1.25,W,graffiti(k,1),0,-PI/2)
 at(-2.381,0,-4.838,.013,()=>{
   // Store service pendant, shade and cable sit behind the frontmost fixtures.
   for(let x of [-.753,.753])rod([x,4.763,0],[x,3.682,0],.009,iron,'metal')
   box(0,3.701,0,1.762,.079,.244,iron,'metal')
   for(let z of [-.062,.062])k.cyl(0,3.643,z,.019,1.713,W,k.glow(0xffefd8,2.6),8,0,0,PI/2)
   k.light(0,3.259,0,0xffdfa6,5.91,4.361)
 })
 storeroom(k,deli)
 // Countertop machine on the preparation bench with syrup bottles and paper bags.
 prep(k,deli)
 at(.619,1.995,-10.272,0,()=>espresso(k))
 // Backsplash, scorched enamel pan rack and the remains of a flooded carton.
 box(.119,2.348,-10.682,3.298,.689,.039,0xc5c1a4,'tile')
 box(.119,2.053,-10.638,3.304,.134,.031,tin,'metal')
 box(.119,2.679,-10.647,3.314,.039,.035,tin,'metal')
 for(let x of [-1.31,-.412,1.376]){
   box(x,2.266,-10.641,.108,.164,.028,0xdfcfaf,'metal')
   for(let y of [2.228,2.3])for(let i of [-1,1])box(x+i*.016,y,-10.624,.007,.022,.006,iron,'plain')
 }
 at(1.925,0,-8.379,-PI/2,()=>{
   rod([-.775,3.167,.089],[.736,3.167,.089],.018,tin,'metal')
   for(let x of [-.761,.716])box(x,3.167,.053,.054,.055,.122,iron,'metal')
   for(let i=0;i<4;i++){
     const x=-.574+.343*i,v=2.683+.082*Math.sin(i)
     rod([x,3.188,.094],[x,v,.089],.025,i%2?wood:iron,'metal')
     k.cyl(x,v,.124,.134,.089,0x826d59,'metal',14,PI/2,0,0,.149)
     k.cyl(x,v,.178,.126,.026,0x403931,'iron',14,PI/2)
   }
   plane(0,1.872,.008,1.331,1.224,W,graffiti(k,5))
 })
 at(4.287,0,-9.827,.247,()=>{
   box(0,1.016,0,.653,.027,.496,0x936c47,'cloth')
   for(let s of [-1,1]){
     box(.307*s,1.184,0,.021,.329,.471,0x896047,'cloth')
     box(.374*s,1.401,0,.021,.169,.447,0x967450,'cloth',0,0,-s*.898)
     box(0,1.184,.229*s,.598,.312,.012,0x996e41,'cloth')
     box(0,1.369,.309*s,.593,.164,.012,0xa78053,'cloth',1.174*s)
   }
   card(k,'shift2',0,1.191,.238,.287,.16)
   shadow(0,1.002,0,.873,.78,.85)
   for(let n=0;n<4;n++)item(k,'carton',-.168+n*.115,1.029,-.084+r()*.187,n,r()*.3,1,true)
 })
 for(let x of [1.268,1.411,1.544])item(k,'sauce',x,1.997,-10.171,Math.floor(x*9),x-.91)
 for(let i=0;i<5;i++)box(-1.288,2.005+i*.016,-10.201,.311,.016,.341,0xb68752,'cloth',0,r()*.16)
 for(let i=0;i<5;i++)box(-1.163+i*.668,1.749,-9.908,.164,.032,.069,iron,'metal')
 at(-4.036,1.004,-3.439,.73,()=>basket(k,0,0,0))

 at(deli?-3.888:3.25,1.004,deli?-5.373:-5.934,-.763,()=>basket(k,0,0,0,false))
 for(let j=0;j<5;j++){
   let x=-2.089+.142*j,z=-4.927+.31*Math.sin(8*j)
   card(k,'receipt',x,1.006+j*.0008,z,.103,.192,0,.84*j,-PI/2)
 }
 if(deli){
   at(-4.82,0,-7.019,PI/2,()=>{
     box(0,1.451,-.379,2.393,.884,.74,0xab8a59,'wood')
     box(0,1.912,-.366,2.465,.065,.746,ivory,'metal')
     k.wall(0,1.472,-.371,2.417,.946,.738)
     at(-.581,1.945,-.37,0,()=>espresso(k))
     for(let n=0;n<7;n++)item(k,n%2?'bottle':'jar',.231+n*.118,1.945,-.256-r()*.121,n,.23)
     framed(k,'deli',-.373,3.096,-.798,1.143,1.55)
   })
   plane(-5.681,2.428,-8.951,1.421,2.345,W,posters(k),0,PI/2)
 }
}
