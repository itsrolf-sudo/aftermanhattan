import {sofa,bed} from './flat-textiles.js'
import {kitchen} from './flat-kitchen.js'
import {table,chair,library} from './flat-joinery.js'
import * as T from 'three'
import {tiledFloor} from './ceramic.js'
import { oakFloor, drape, household, houseWorks } from './residential.js'
import { graffiti, posters, shopCanopy } from './stores.js'
import { item, coolerRow, chips, stockShelf, impulse, price } from './goods.js'
import { rolledEdge, finishStore, coolerDoors, shelfRails, checkout, counter, livedIn, paperCup, carryoutDetails } from './shopwork.js'

const PI=Math.PI, W=0xffffff, frame=0x584536, cream=0xe4cfa8, brass=0xa48553, steel=0x998e7a, soot=0x302c26
let prints, rects={}, glass, shade, cracks, tag, enamel
const packs=[0xb93e22,0xe4b144,0x485982,0x497046,0xa43628,0xd0b493,0x336985,0xb77630]
// Grease-pencil lettering. Strokes are in cap-height units with a shared baseline.
const hand={
 'a':'M6 4C2 0 -2 10 2 10Q6 9 6 3Q5 8 7 10',
 'b':'M1 0L1 10C3 -2 13 5 1 10',
 'B':'M1 11L1 0C10 -1 8 4 2 5C11 4 8 11 1 10',
 'C':'M7 2C4 -5 -4 10 3 10Q6 10 8 8',
 'd':'M6 4C1 -1 -2 11 2 10Q7 9 6 0L6 10',
 'e':'M1 7C8 6 6 0 2 4C-2 9 1 12 6 9',
 'E':'M7 0L1 0L1 10L7 10M1 5L6 5',
 'f':'M6 1Q2 -3 2 7L2 12M0 5L5 5',
 'g':'M5 4C1 -2 -3 13 3 9Q5 8 6 3Q8 18 0 13',
 'h':'M1 0L1 10Q5 -2 6 7L6 10',
 'i':'M1 1L1 1.4M1 4L1 10',
 'l':'M1 0L1 9L2 10',
 'L':'M1 0L1 10L7 10',
 'o':'M3 3C-2 4 0 12 4 10C7 8 7 3 3 3',
 'p':'M1 4L1 14M1 5C7 -2 9 9 1 9',
 's':'M6 4C3 0 -3 5 4 7C10 9 3 12 0 9',
 'S':'M6 1C0 -2 -3 4 4 5C12 7 4 13 0 9',
 'c':'M5 4C3 1 0 5 0 8Q1 12 6 9',
 'x':'M0 3L6 10M6 3L0 10',
 '0':'M3 0C-1 0 -1 11 3 10C7 10 7 0 3 0',
 '1':'M0 3L3 0L3 10M0 10L6 10',
 '4':'M4 0L0 7L7 7M5 3L5 10',
 '5':'M6 0L1 0L0 5C9 1 7 13 0 9',
 '6':'M6 0C1 -1 -2 9 2 10C6 12 9 2 1 6',
 '$':'M6 2C1 -2 -2 4 3 5C10 6 5 12 0 8M3 -1L3 11',
 '.':'M1 9L1 9.5'
}
function specials(c){
 let n=469,rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 c.save()
 c.fillStyle='#c69e69';c.fillRect(0,0,330,496)
 for(let j=0;j<94;j++){
   c.fillStyle=rnd()>.45?'rgba(63,24,8,.08)':'rgba(239,221,161,.09)'
   c.fillRect(rnd()*330,0,2+rnd()*8,496)
 }
 for(let [x,y,w,h,text] of [[38,42,240,48,'Bodega'],[27,114,276,44,'Specials'],[21,221,131,29,'Coffee'],[19,284,122,30,'B.E.C.'],[14,351,156,28,'Lox Bagel'],[13,416,202,24,'Chopped Cheese'],[202,220,99,29,'$1.00'],[199,283,99,29,'$4.50'],[202,350,101,28,'$6.50'],[228,414,75,24,'$6.00']]){
   let len=l=>l==='.'||l==='i'||l==='l'?4:l===' '?5:9
   let cursor=0
   c.save();c.translate(x,y);c.rotate(-.034+rnd()*.024)
   c.scale(w/Array.from(text).reduce((s,l)=>s+len(l),0),h/10)
   for(const l of text){
     if(hand[l]){
       c.save()
       c.translate(cursor,.46-rnd()*.9)
       c.transform(1,rnd()*.08-.04,-.095+rnd()*.12,.938+rnd()*.095,0,0)
       c.lineCap='round';c.lineJoin='round'
       c.strokeStyle='rgba(19,12,8,.99)';c.lineWidth=(h<32?1.34:1.01)+.23*rnd()
       c.stroke(new Path2D(hand[l]))
       c.restore()
     }
     cursor+=len(l)
   }
   c.restore()
 }
 c.strokeStyle='#443021';c.lineWidth=3;c.beginPath()
 c.moveTo(9,191);c.quadraticCurveTo(117,177,316,183);c.stroke()
 for(let i=0;i<270;i++){
   c.fillStyle='rgba(76,38,19,.21)'; c.fillRect(rnd()*330,454+rnd()*42,3,5)
 }
 c.restore()
}

function makePrints(k){
 const {canvas,rand:r}=k
 prints=canvas(2048,2048,c=>{
   function image(id,x,y,w,h,lines=[],bg='#d2bd93',age=1){
     c.save(); c.translate(x,y); c.beginPath();c.rect(0,0,w,h);c.clip()
     rects[id]=[x+2,y+2,w-4,h-4]
     c.fillStyle=bg;c.fillRect(0,0,w,h)
     c.strokeStyle='rgba(32,17,7,.54)';c.lineWidth=3;c.strokeRect(6,6,w-12,h-12)
     for(const [line,v,h1,col='#29221a',font='900 100px sans-serif',ww=.91] of lines){
       c.save()
       c.font=font;c.textAlign='center';c.fillStyle=col
       c.translate(w/2,h*v);c.scale(w*ww/c.measureText(line).width,h1*h/77); c.fillText(line,0,0);c.restore()
     }
     if(['grill','coffee','front','atm','lotto'].includes(id))rolledEdge(c,w,h)
     if(id==='special')specials(c)
     if(id==='read'){
       // Letterpress front page dated a day before the evacuation.
       // A halftone skyline cuts into the two-column report.
       c.fillStyle=ink;c.fillRect(16,77,364,3);c.fillRect(16,102,364,1)
       c.font='bold 12px serif'
       c.fillText('OCTOBER 13, 2031',18,95)
       c.fillText('LOWER EAST SIDE     •     75¢',215,95,162)
       c.fillText('Residents move supplies to the rooftops as river rises',19,190,354)
       c.fillRect(16,199,364,1)
       const sky=c.createLinearGradient(0,212,0,318)
       sky.addColorStop(0,'#9e9a8b');sky.addColorStop(.72,'#e2d5b9');sky.addColorStop(.73,'#746758');sky.addColorStop(1,'#a09884')
       c.fillStyle=sky;c.fillRect(17,210,362,121)
       for(let i=0;i<53;i++){
         const x=18+i*6.56,h=14+Math.floor(23+21*Math.sin(i*19.8))+9*Math.sin(i*6)
         c.fillStyle=i%2?'#68675c':'#383936';c.fillRect(x,302-h,10,h)
         c.fillRect(x+3,297-h,4,7)
         for(let j=0;j<5;j++)if(h>7*j+6){
           c.fillStyle='#d6bd9675';c.fillRect(x+1,298-7*j,2,2);c.fillRect(x+6,298-7*j,2,2)
         }
         c.fillStyle='#2f281e69';c.fillRect(x,306+8*Math.sin(i)**2,9+(i%12),2)
       }
       c.fillStyle=ink;c.fillRect(233,229,12,72);c.fillRect(238,211,2,28)
       c.fillRect(17,300,362,2)
       for(let y=211;y<328;y+=3)c.fillRect(17,y,362,.28)
       c.font='13px serif'
       const cols=[
         ['The last boats from Pier 36','will leave at sunset today.','Volunteers are meeting at','Mercer Coffee before the','crossing to deliver blankets','and powdered milk to the','families still on Orchard.','Water shuts off tomorrow.'],
         ['Essex Street is impassable','at the station entrance. A','new walkway connects the','two remaining food stores.','The tenant association will','broadcast an update from','the tanks at six each night.','Continued on page 4']]
       for(let j=0;j<2;j++)for(let i=0;i<8;i++)c.fillText(cols[j][i],18+j*188,356+i*16,171)
       c.fillRect(198,345,1,125)
       c.fillStyle='#61422838';c.fillRect(11,243,375,4)
       c.fillStyle='#ffe4b57d';c.fillRect(11,247,375,2)
     }
     let g=c.createLinearGradient(0,0,0,h)
     for(let [n,a] of [[0,.36],[.09,.02],[.74,.02],[1,.25]])g.addColorStop(n,'rgba(29,19,7,'+a+')')
     c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let n=0;n<w*h/64*age;n++){
       c.fillStyle=r()<.6?'rgba(20,5,0,.18)':'rgba(252,221,165,.4)'
       c.fillRect(r()*w,r()*h,r()*3+.2,r()*r()*6)
     }
     for(let n=0;n<w/3*age;n++){
       c.fillStyle='rgba(49,21,5,.065)'
       c.fillRect(r()*w,r()<.45?r()*h:0,1+r()*5,r()**3*h)
     }
     c.restore()
   }
   const bone='#efe1bc',red='#882b1c',ink='#20292d',marker='italic bold 100px serif'
   image('bodega',0,0,2048,190,[['★   B O D E G A   ★',.79,.57,bone,undefined,.7]],'#a74630',2)
   image('deli',0,190,2048,190,[['DELI   ·   GROCERY',.62,.47,bone,undefined,.62],['SANDWICHES    •    COFFEE    •    SODA    •    ATM    •    EBT',.89,.16,'#f8dcaa',undefined,.76]],'#9a403c',1.75)
   image('grill',0,380,1024,384,[['DELI · GRILL',.39,.29,red],['COLD BEER · SODA',.65,.2,ink],['LOTTO · ATM · EBT',.9,.19,ink]],'#d5c39b',1.5)
   image('coffee',1024,380,1024,384,[['HOT  COFFEE',.59,.44,bone,marker],['BAGELS      ·      BREAKFAST      ·      LUNCH',.87,.16,bone]],'#18565a')
   image('special',0,764,330,496,[['Bodega',.2,.125,ink,marker,.72],['Specials',.36,.135,ink,marker,.72],['––––––––––––––––',.4,.042],['Coffee       $1.00',.53,.069,ink,marker],['B. E. C.       $4.50',.655,.069,ink,marker],['Lox bagel   $6.50',.78,.069,ink,marker],['Chopped cheese $6',.9,.064,ink,marker]],'#cba06d')
   image('lotto',330,764,328,496,[['PLAY',.33,.25,'#e2c567'],['LOTTO',.66,.26,'#f2ebd9'],['NEW YORK',.91,.16,bone]],'#273a65')
   image('les',658,764,192,218,[['I  ♥',.52,.42,red,'bold 100px serif'],['LES',.9,.32,ink,'bold 100px serif']])
   image('atm',658,982,192,278,[['ATM',.59,.45,bone],['CASH HERE',.86,.17,'#ffa837']],'#952d23')
   image('menu',850,764,802,496,[['EAST BROADWAY',.23,.12,bone,marker,.72],['D E L I   &   G R O C E R Y',.4,.1,'#d6a765'],['PASTRAMI  $5.95       REUBEN  $6.50',.58,.07,bone],['BLT  $3.50              TURKEY  $4.95',.71,.07,bone],['BAGELS  $1.25           COFFEE  $1.00',.84,.07,bone]],'#22332d')
   image('read',1652,764,396,496,[['The Villager',.139,.09,ink,marker],['HIGH TIDE',.335,.112,ink]],'#d8c9aa',.2)
   // The old wrapper strip now holds the residential prints and store records.
   // Age the eight panels on the original press pass so later street seeds match.
   for(let i=0;i<8;i++){
     let data=[
       ['carpet',[],'#883727'],
       ['warp',[],'#883727'],
       ['books',[],'#3c3427'],
       ['dispatch',[],'#dbcfaa'],
       ['notice',[['CITY OF NEW YORK',.13,.077],['WATER',.37,.164,red],['SHUT OFF',.56,.139,red],['OCTOBER 14',.73,.083],['Contact superintendent',.83,.05],['for roof access',.91,.05]],'#ded3af'],
       ['note',[['Luis,',.2,.098,ink,marker,.39],['I took the kids',.41,.079,ink,marker],['up to the roof.',.55,.077,ink,marker],['Left your key',.73,.077,ink,marker],['with Rosa.',.86,.077,ink,marker]],'#edce7d'],
       ['ledger',[['ESSEX DISTRIBUTING',.1,.059],['RECEIVING RECORD',.2,.045],...Array.from({length:13},(_,j)=>['10 / '+(j+1)+'     '+['Coffee    5','Sugar    12','Tea         6','Rice       3','Oil          8'][j%5]+'     ____',.28+j*.052,.037,ink,'100px monospace'])],'#dacba7'],
       ['aid',[['MUTUAL AID',.136,.091],['FREE',.378,.187,bone],['WATER',.56,.14,bone],['ROOF • 6 PM',.73,.101],['Bring empty bottles',.867,.06,bone]],'#aa482f']
     ][i]
     image(data[0],i*256,1260,256,320,data[1],data[2],.16)
   }
   c.save();c.translate(0,1260)
   let seed=7016
   const fleck=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   // A worn kilim with two border bands, broken lozenges and warp streaks.
   rects.carpet=[3,1263,506,314]
   rects.coverlet=[5,1265,502,55]
   const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
   const diamond=(x,y,w,col)=>{
     c.fillStyle=col;c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-w)
     c.lineTo(x+w,y);c.lineTo(x,y+w);c.closePath();c.fill()
   }
   for(let [m,col] of [[0,'#552a20'],[6,'#db9a62'],[9,'#233433'],[22,'#ecae6b'],[26,'#682820'],[34,'#daa266'],[36,'#913424']])
     fill(m,m,512-m*2,320-m*2,col)
   const ochre='#eab778',petrol='#293c37'
   for(let j=0;j<19;j++)for(let i=0;i<31;i++){
     if(i*j&&(i<30&&j<18))continue
     diamond(16+i*16,16+j*16,6,ochre)
     diamond(16+i*16,16+j*16,3,'#984027')
   }
   for(let j=0;j<12;j++)for(let i=0;i<22;i++){
     let x=46+i*20,y=50+j*20
     diamond(x,y,8,(i+j)%2?petrol:'#663025')
     diamond(x,y,3,ochre)
   }
   for(let x of [124,256,388])for(let [d,col] of [[65,ochre],[62,petrol],[54,'#cf8c4f'],[48,'#973528'],[37,'#722420'],[34,ochre],[30,petrol],[13,ochre],[7,'#77322a']]){
     diamond(x,160,d,col)
     for(let a of [-1,1])for(let b of [-1,1])diamond(x+a*d*.43,160+b*d*.43,d*.23,col)
   }
   for(let n=0;n<4200;n++)fill(fleck()*510,fleck()*320,1+fleck()**6*40,1+fleck()*2,n%2?'#edc49063':'#2b17104a')
   for(let n=0;n<320;n+=2)fill(0,n,512,1,'#21170838')
   for(let j=0;j<8;j++){
     rects['spine'+j]=[515+j*32,1263,26,314]
     c.save();c.translate(512+j*32,0)
     fill(0,0,32,320,'#'+packs[j].toString(16))
     fill(0,0,8,320,'#20140550')
     for(let y of [20,26,252,290,294])fill(3,y,26,2,ochre)
     fill(7,259,18,22,'#fbedd6')
     c.translate(9,42);c.rotate(PI/2);c.fillStyle='#ffedb8';c.font='bold 18px serif'
     c.fillText(['CITY OF WATER','ATLANTIC','NEW YORK • 1976','THE HERB GARDEN','BOWERY','Street Atlas','TIDAL CHARTS','COCINA'][j],0,0,197)
     c.restore()
   }
   rects.dispatch=[772,1265,248,117]
   c.fillStyle=ink;c.font='bold 22px sans-serif';c.fillText('LES  •  10002     13 / B',778,34,230)
   for(let x=780;x<1014;){
     let w=1+Math.floor(fleck()*6);fill(x,44,w,66,ink);x+=w+1+fleck()*4
   }
   // A sepia waterfront photograph, cut down for a small picture frame.
   rects.harbour=[774,1401,244,169]
   fill(766,133,259,186,'#d4b68d')
   const sky=c.createLinearGradient(0,140,0,309)
   sky.addColorStop(0,'#51463e');sky.addColorStop(.56,'#f3c287');sky.addColorStop(1,'#463728')
   fill(771,139,251,173,sky)
   c.fillStyle='#f8d994';c.beginPath();c.arc(947,196,19,0,PI*2);c.fill()
   for(let j=0;j<68;j++){
     const x=773+fleck()*230,w=6+fleck()*15,h=11+fleck()**2*43,col=j<30?'#775041':'#321e19'
     fill(x,261-h,w,h,col)
     if(j%4===0)fill(x+w*.31,255-h,w*.47,7,col)
     for(let i=0;i<7;i++)fill(x+w*fleck(),261-h*fleck(),1.8,2,'#ffd989a6')
     fill(x,263+fleck()*47,w,1.75,col+'6a')
   }
   fill(852,176,26,84,'#37261d');fill(856,163,18,36,'#37261d');fill(864,144,2,35,'#37261d')
   fill(773,260,245,6,'#271b16')
   for(let j=0;j<21;j++)fill(861+j%3*6,184+Math.floor(j/3)*7,2,3,'#eda961')
   c.restore()
   image('front',0,1580,1024,468,[['FRESH',.53,.36,bone,marker],['FRUIT  &  VEGETABLES',.84,.19,'#f5cc6b']],'#305c44')
   image('address',1024,1580,512,234,[['127',.78,.58,bone,'bold 100px serif',.7]],'#2b3832')
   image('unit',1536,1580,256,234,[['1A',.78,.58,'#d5b477','bold 100px serif',.74]],'#392510')
   image('price',1792,1580,256,120,[['99¢',.83,.64,red]],'#ffda7d',.2)
   image('caution',1792,1700,256,114,[['WARNING',.45,.32,bone],['240V HIGH VOLTAGE',.83,.22,bone]],'#942817')
   image('mark',1024,1814,1024,234,[['≋     HIGH   WATER     •     OCT   2031      ≋',.66,.33,bone]],'#35494a')
 },{side:T.DoubleSide,roughness:.83})
 glass=canvas(512,768,(c,w,h)=>{
   c.fillStyle='rgba(142,155,138,.105)';c.fillRect(0,0,w,h)
   for(let i=0;i<310;i++){
     c.fillStyle='rgba(234,219,183,.028)';c.fillRect(r()*w,r()*h,r()**2*12,r()*300)
   }
   for(let i=0;i<11500;i++){
     const x=r()*w, y=r()*h
     c.fillStyle='rgba(211,196,161,'+(r()*.52)+')';c.fillRect(x,y,r()*2,r()**5*6+.3)
   }
   for(const l of [[0,0,w*.18,0],[w,0,w*.81,0],[0,h,0,h*.8]]){
     let g=c.createLinearGradient(...l);g.addColorStop(0,'rgba(142,113,85,.55)');g.addColorStop(1,'rgba(114,101,74,0)');c.fillStyle=g;c.fillRect(0,0,w,h)
   }
   let n=1435,rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
   c.lineCap='round'
   for(let i=0;i<172;i++){
     let x=rand()*w,y=rand()*h
     let R=rand()**2*69+8
     let g=c.createRadialGradient(x,y,0,x,y,R)
     g.addColorStop(0,'rgba(220,215,196,.139)');g.addColorStop(1,'rgba(201,196,177,0)')
     c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R)
     c.strokeStyle='rgba(192,161,110,.23)';c.lineWidth=rand()*4
     c.beginPath();c.moveTo(x,y);let H=rand()**4*243
     c.bezierCurveTo(x+6,y+.23*H,x-3,y+.53*H,x+5,y+H);c.stroke()
     c.fillStyle='rgba(241,221,175,.36)'
     for(let d=0;d<8;d++)c.fillRect(x+rand()*19,y+rand()*H,rand()*1.86,rand()*6)
   }
   for(let i=0;i<3700;i++){
     const x=rand()*w, y=h-rand()**2*h
     c.fillStyle=rand()<.46?'rgba(60,29,14,.36)':'rgba(229,196,136,.46)'
     c.fillRect(x,y,rand()*3.42,.4+rand()**2*3.5)
   }
   // Finger streaks and wiped patches with accumulated grime along the edges.
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<180;i++){
     c.lineWidth=rand()*2.3
     c.strokeStyle='rgba(20,20,20,.42)'
     c.beginPath();let r=rand()*156+160
     c.arc(18,560,r,4.85+rand()*.55,6.25-rand()*.19)
     c.stroke()
   }
   c.globalCompositeOperation='source-over'
   for(let i=0;i<16;i++){
     let dx=rand()*.12-.06
     let y=38+rand()*701,x=46+rand()*386
     c.lineWidth=.69;c.strokeStyle='rgba(248,240,217,.49)'
     c.beginPath();c.moveTo(x,y); c.lineTo(x+dx*154,y+rand()*154);c.stroke()
   }
 },{side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.38,metalness:.09})
 glass.forceSinglePass=true
 glass.normalMap=k.mats.metal.normalMap;glass.normalScale.set(.125,.085)
 shade=canvas(256,256,(c,w,h)=>{
   c.fillStyle='#100c07'
   for(let i=0;i<256;i++){
     c.globalAlpha=.58*(1-i/255)**4;c.fillRect(0,i,w,1)
   }
 },{transparent:true,depthWrite:false,side:T.DoubleSide})
 // Keep the dirt and the glass markings separate from the physical window material.
 let state=938
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 enamel=canvas(256,512,c=>{
   c.fillStyle='#e5dac5';c.fillRect(0,0,256,512)
   for(let i=0;i<200;i++){
     let x=random()*256,y=random()*512
     c.fillStyle=random()>.5?'rgba(255,241,197,.2)':'rgba(80,41,12,.09)'
     c.fillRect(x,y,3*random()+.1,random()*173)
   }
   for(let i=0;i<1700;i++){
     let x=random()*256,y=random()*512
     c.fillStyle=random()<.64?'rgba(58,29,8,.48)':'rgba(255,244,197,.66)'
     for(let j=0;j<5;j++)c.fillRect(x+random()*12,y+random()*11,.3+random()*6,random()**2*5+.4)
   }
   for(let a of [[0,0,52,0],[256,0,214,0],[0,512,0,442],[0,0,0,43]]){
     let g=c.createLinearGradient(...a)
     g.addColorStop(0,'rgba(36,24,12,.72)');g.addColorStop(.22,'rgba(83,58,32,.42)');g.addColorStop(1,'rgba(60,26,15,0)')
     c.fillStyle=g;c.fillRect(0,0,256,512)
   }
 },{metalness:.24,roughness:.63})
 tag=canvas(384,164,c=>{
   c.lineCap='round'
   c.strokeStyle='rgba(53,44,34,.89)'
   c.lineWidth=7
   c.beginPath();c.moveTo(21,105)
   for(let n=0;n<5;n++){
     const x=24+n*57
     c.bezierCurveTo(x-61,32,x-13,31,x+21,112)
     c.lineTo(x+6,19+n%3*16); c.quadraticCurveTo(x+56,122,x+57,95)
   }
   c.moveTo(333,19);c.lineTo(327,90)
   c.moveTo(351,14);c.lineTo(342,92)
   c.moveTo(307,57);c.lineTo(365,46)
   c.moveTo(21,131); c.quadraticCurveTo(342,111,359,123);c.lineTo(244,151)
   c.stroke()
   c.globalCompositeOperation='destination-out'
   for(let j=0;j<4100;j++)c.fillRect(random()*384,random()*164,random()*2+.2,random()*4+.3)
 },{side:T.DoubleSide,alphaTest:.37,roughness:.6})
 cracks=canvas(1024,1024,c=>{
   c.lineCap='round'
   for(let i=0;i<87;i++){
     let x=85+random()*854,y=35+random()*964
     let g=c.createRadialGradient(x,y,0,x,y,32)
     g.addColorStop(0,'rgba(39,23,12,.23)');g.addColorStop(1,'rgba(69,42,22,0)')
     c.fillStyle=g;c.fillRect(x-32,y-32,64,64)
     for(let j=0;j<63;j++){
       c.fillStyle='rgba(36,20,13,'+(.55*random())+')'
       c.fillRect(x+(random()-.5)*69,y+(random()-.5)*64,random()**3*6+.3,random()**3*5+.4)
     }
     if(i%3!==1)continue
     let a=random()*6
     c.beginPath();c.moveTo(x,y)
     c.lineWidth=.53+random()*2
     c.strokeStyle='rgba(31,24,14,.6)'
     for(let j=0;j<12;j++){
       x+=(Math.sin(a)+random()-.5)*5;y+=(Math.cos(a)+random()-.5)*5
       a+=(random()-.5)*1.22
       c.lineTo(x,y)
     }
     c.stroke()
   }
 },{transparent:true,depthWrite:false,roughness:.81})
}
function label(k,id,x,y,z,w,h,ry=0,rz=0,rx=0){
 let [u,v,du,dv]=rects[id],g=new T.PlaneGeometry(w,h),t=g.attributes.uv
 if(id==='special'&&rx===0){
   g=new T.PlaneGeometry(w,h,8,12)
   t=g.attributes.uv
   const a=g.attributes.position
   for(let i=0;i<a.count;i++){
     let s=t.getX(i),v=t.getY(i)
     let curl=(1.5-Math.cos(s*31+v*2)-Math.sin(v*13+s))*Math.pow((s-.5)*2,4)
     a.setXYZ(i,a.getX(i)+.006*Math.sin(i*23.4),a.getY(i)+.005*Math.sin(i*123.7),.005*curl+.0019*Math.sin(s*11+v*2))
   }
   g.computeVertexNormals()
 }
 for(let i=0;i<t.count;i++)t.setXY(i,(u+t.getX(i)*du)/2048,1-(v+(1-t.getY(i))*dv)/2048)
 k.mesh(g,x,y,z,W,prints,rx,ry,rz)
}
function fixed(k,x,y,z,w,h,d,c,m){
 k.box(x,y,z,w,h,d,c,m)
 const slab=k.wall(x,y,z,w,h,d)
 // These uninterrupted partitions run from the boards to the ceiling.
 // Keep transoms, glazing and moving doors out of the occluder set.
 if(m==='plaster'&&h>3.7&&Math.min(w,d)<.15)(k.flatWalls??=[]).push(slab)
}
export function shell(k,home){
 if(!k.interiorPrint){makePrints(k);k.interiorPrint=prints}
 const {box,floor,plane}=k
 box(0,.48,-5.5,11.98,1,10.99,0x96968d,'concrete')
 // The concrete foundation carries a single visible finish. A small
 // setback below the wear layer prevents depth fighting down the street.
 box(0,.982,-5.5,11.7,.018,10.98,home?0x4b321d:0x6a6357,'plain')
 if(home)oakFloor(k)
 else tiledFloor(k)
 floor(0,1,-5.48,11.76,11.06,home?'hardwood':'tile')
 fixed(k,0,4.905,-5.5,11.99,.2,10.98,home?0xcebca2:0xa89d86,home?'plaster':'concrete')
 fixed(k,0,-.74,-5.5,11.99,1.48,10.96,0x54635a,'brick2')
 for(let s of [-1,1]){
   fixed(k,s*5.862,2.9,-5.5,.266,3.84,10.98,s==1?0xd6c599:0xab9985,s===1?(home?'plaster':'concrete'):'brick2')
   box(s*5.68,1.123,-5.49,.1,.245,10.83,0x654c3c,'metal')
   box(s*5.713,2.08,-5.5,.038,1.94,10.84,0x918268,'wood')
   for(let y of [1.51,4.51])plane(s*5.68,y,-5.5,10.85,y<2?1:.57,W,shade,0,s*PI/2,y<2?PI:0)
 }
 fixed(k,0,2.895,-10.85,11.7,3.86,.28,home?0xdbc9b0:0xc9bb9e,home?'plaster':'concrete')
 for(let z of [-3.9,-7.4]){
   box(0,4.66,z,11.5,.31,.22,home?0x735036:0x907758,home?'walnut':'timber')
   for(let x of [-5.6,5.6])box(x,2.85,z,.2,3.7,.23,home?0x785541:0xc69e74,home?'walnut':'timber')
 }
 for(let s of [-1,1])box(s*5.787,2.87,-.072,.415,3.79,.315,W,'brick')
}
function tube(k,x,z,width=1.42,live=true){
 const {box,cyl,glow,light}=k
 for(let s of [-1,1]){
   cyl(x+s*width*.34,4.39,z,.012,.76,0x34332f,'metal')
   cyl(x,4.013,z+s*.05,.026,width,live?W:0x635c4a,live?glow(0xffefd8,2.6):'metal',8,0,0,PI/2)
   box(x+s*width*.5,4.03,z,.05,.132,.219,0x837b65,'metal')
 }
 box(x,4.085,z,width+.08,.051,.26,0xbdb294,'metal')
 for(const s of [-1,1]){
   box(x,4.061,z+s*.131,width+.08,.068,.016,0x9e9378,'metal',s*.288)
   box(x+s*width*.341,4.727,z,.082,.067,.085,steel,'metal')
   for(const a of [-1,1])cyl(x+s*(width*.5-.046),4.013,z+a*.05,.032,.059,soot,'metal',8,0,0,PI/2)
 }
 box(x,4.138,z,.284,.052,.136,0x766d58,'metal')
 k.rod([x,4.146,z],[x,4.783,z-.115],.011,soot,'metal',5)
 if(live)light(x,3.67,z,0xffe7c5,9.3,5.8)
}
function shopfront(k,deli){
 const {box,rod,plane,door}=k
 shopCanopy(k,deli)
 const c=deli?0x254844:frame
 for(const [l,r] of [[-5.64,-2.59],[-.61,5.64]]){
   let w=r-l,m=(l+r)/2
   fixed(k,m,1.42,-.092,w,.84,.216,0x826548,'wood')
   box(m,1.43,.035,w,.77,.04,0x827259,'concrete')
   box(m,1.844,-.087,w,.09,.48,0xa18b6c,enamel)
   for(let n=0;n<17;n++)box(m+w*(n-8)*.058,1.844,-.332,.038+.019*Math.sin(n*2),.021,.013,n%2?0xbcaa89:0x463828,'iron')
   k.wall(m,2.74,-.04,w,1.8,.095)
   let n=Math.ceil(w/1.57)
   for(let i=0;i<n;i++){
     let x=l+i*w/n
     plane(x+w/n*.5,2.73,-.075,w/n-.06,1.68,W,k.glazing('shop'))
     plane(x+w/n*.5,2.73,-.08,w/n-.06,1.68,W,glass)
     for(let side of [-1,1])box(x+w/n*.5,2.696,-.08+side*.021,w/n,.038,.021,c,'metal')
     if(i)box(x,2.73,-.07,.071,1.74,.138,c,enamel)
     box(x,1.418,.084,.075,.73,.06,c,'metal')
     if(i===n-1)box(r,1.418,.084,.073,.73,.06,c,'metal')
   }
 }
 for(let x of [-5.61,-2.601,-.601,5.61]){
   box(x,2.306,-.052,.114,2.62,.306,c,enamel)
   box(x+.034,2.316,.115,.02,2.62,.027,steel,'metal')
   box(x-.035,2.316,-.206,.019,2.62,.026,steel,'metal')
   for(let y of [1.17,1.59,2.48,3.22])box(x, y,.108,.048,.047,.017,brass,'metal')
 }
 fixed(k,0,4.211,-.098,11.52,1.3,.217,c,'wood')
 box(0,3.61,-.086,11.42,.119,.347,soot,'metal')
 box(-1.54,1.011,-.049,1.89,.024,.282,steel,'metal')
 door(-2.54,1.016,-.078,1.876,2.525,'store',!deli)
 plane(2.21,1.438,.126,4.48,1.123,W,graffiti(k,deli?2:1))
 plane(-4.93,2.406,.125,1.11,2.5,W,posters(k))
 label(k,deli?'coffee':'grill',3.46,3.147,-.012,3.46,.81)
 label(k,'lotto',4.93,2.604,-.041,.691,1.035,0,-.05)
 label(k,'read',4.93,2.604,-.118,.694,1.039,PI,.05)
 plane(.285,2.123,-.167,1.113,.356,W,tag,0,PI,-.02)
 label(k,'special',-.185,2.654,-.047,.532,.817,0,-.036)
 label(k,'les',.481,2.48,-.078,.21,.239,0,.035)
 plane(-1.38,1.004,-2.447,4.321,4.857,W,cracks,-PI/2)
 for(let x of [-2.609,-.591]){
   box(x,1.194,-.193,.143,.358,.053,0x9f8c63,'iron')
   box(x,3.404,-.237,.1,.251,.083,0x8e7959,'metal')
   for(let y of [1.327,3.483])k.cyl(x,y,y>2?-.28:-.222,.014,.015,brass,'metal',6,PI/2)
 }
 // A narrow projecting light box is readable walking down the dock.
 k.at(deli?5.19:-3.175,0,.563,deli?PI/2:-PI/2,()=>{
   for(let x of [-.209,.209])rod([x,3.571,0],[x,4.354,0],.014,soot,'metal')
   box(0,3.211,0,.631,.823,.103,0x6b5844,'metal')
   for(let s of [-1,1]){
     label(k,deli?'lotto':'atm',0,3.211,s*.054,.556,.749,s>0?0:PI)
     box(0,3.548,s*.06,.502,.014,.011,W,k.glow(0xffd58a,1.2))
   }
 })
 // Exposed storefront wireways, a loose flex and conduit clips.
 for(let y of [3.719,3.864]){
   rod([-5.38,y,-.284],[5.53,y,-.284],.026,0x756354,'metal')
   for(let x of [-4.761,-2.181,-.27,1.76,3.89])box(x,y,-.249,.059,.082,.152,0x584a3c,'iron')
 }
 for(let j=0;j<16;j++){
   const point=i=>[-2.62+i*.264,3.848-.204*Math.sin(i*PI/16),-.314-.047*Math.sin(i*PI/4)]
   rod(point(j),point(j+1),.013,0x221e1b,'plain',5)
 }
 // Two stepped channels protect the glazed opening and catch the afternoon light.
 for(const x of [-2.606,-.587]){
   const dir=x< -2?1:-1
   rod([x,1.277,-.226],[x,3.446,-.226],.017,0x8c7c6f,'iron',8)
   box(x+dir*.045,2.294,-.19,.017,2.53,.021,0xd1b687,'metal')
   box(x-dir*.044,2.294,-.215,.015,2.53,.037,0x43301e,'iron')
   for(let i=0;i<5;i++){
     const y=1.193+.548*i
     box(x,y,-.24,.097,.054,.028,0x6c513a,'iron')
     for(let q of [-1,1])k.cyl(x+.028*q,y,-.259,.008,.012,brass,'metal',7,PI/2)
   }
 }
 for(let x of [-.528,.921]){
   box(x,2.694,-.144,.018,1.681,.016,0x9b8e80,'metal')
   box(x+.012,2.694,-.134,.013,1.667,.015,0x2c261f,'metal')
   for(let y of [1.952,2.557,3.39])k.cyl(x,y,-.155,.009,.009,brass,'metal',6,PI/2)
 }
 for(let y of [1.897,3.512])box(.213,y,-.125,1.537,.019,.026,0x9f8b71,'metal')
 for(let y of [1.923,3.483])box(.204,y,-.146,1.491,.014,.023,0x564336,'iron')
 for(let j=0;j<9;j++)box(-.414+j*.152,1.933,-.153,.037,.021,.006,0x75603d,'metal')
 for(let x of [-.526,.827])box(x,1.387,-.304,.041,.717,.042,0x6c503d,'wood')
 for(let j=0;j<7;j++){
   const x=-.482+j*.237
   box(x,1.404,-.229,.228,.718,.062,j%3===0?0xa28168:0x90715a,'wood')
 }
 box(.174,1.718,-.285,1.546,.065,.077,0x967155,'wood')
 box(.174,1.079,-.28,1.546,.119,.076,0x66513e,'wood')
 plane(.214,1.584,-.277,1.533,.418,W,shade,0,PI)
 plane(.214,1.226,-.269,1.533,.33,W,shade,0,PI,PI)
 // The old junction and the fire pull just inside the entrance.
 box(-2.811,2.069,-.26,.218,.363,.161,0x4e392a,'iron')
 box(-2.811,2.069,-.347,.179,.315,.025,0x9f4024,'metal')
 box(-2.811,2.074,-.386,.137,.05,.077,0xac9c84,'metal')
 rod([-2.811,2.236,-.266],[-2.811,4.58,-.266],.021,0x816e58,'metal')
 box(-2.811,2.594,-.24,.101,.031,.099,brass,'metal')
 plane(-2.939,3.063,-.211,.597,.976,W,posters(k),0,PI)
 label(k,'atm',-3.081,2.962,-.041,.52,.71)
 label(k,'special',-.185,2.654,-.138,.532,.817,PI,.036)
 label(k,'les',.481,2.48,-.084,.217,.245,PI,-.035)
 label(k,'mark',-4.269,1.311,.089,1.52,.292)
 // Scuffed paper and brittle tape are left on the glass beside the specials.
 label(k,'price',-.405,1.974,-.146,.167,.09,PI,-.087)

 plane(.479,2.248,-.121,.191,.229,W,posters(k),0,PI,.117)
 for(let j=0;j<8;j++){
   const x=.111*j-.484
   const h=.049+.018*Math.sin(j*43.54)
   box(x,1.905+h*.5,-.109,.005,h,.003,j%2?0x726345:0x997553,'cloth',0,0,.074*Math.sin(j))
 }
 for(let yy of [2.281,3.023])for(let xx of [-.422,.059])box(xx,yy,-.166,.144,.043,.006,0xb29266,'cloth',0,0,(yy>2.6?1:-1)*(xx>0?.76:-.82))
 for(let x of [-5.29,5.42]){
   rod([x,1.036,.17],[x,4.79,.17],.03,0x453f36,'iron')
   box(x,2.07,.204,.22,.46,.136,0x686556,'metal')
   label(k,'caution',x,2.071,.276,.183,.076)
 }
}
// Crossbars terminate inside the moulded rims. Use only the four long
// faces for the welded spans, with UVs in metres along the steel.
const rails=new Map()
function rail(k,x,y,z,w,h,d,col,material,rx=0){
 const key=[w,h,d].join('/')
 let g=rails.get(key)
 if(!g){
   g=new T.BoxGeometry(w,h,d)
   const spans=w>h?[1,2]:[0,2]
   const {uv}=g.attributes,idx=[]
   for(const face of spans){
     const start=face*12
     for(let i=start;i<start+12;i++)idx.push(g.index.getX(i))
     for(let i=face*8;i<face*8+8;i++)
       uv.setXY(i,uv.getX(i)*(face===0?d:w),uv.getY(i)*(face===1?d:h))
   }
   g.setIndex(idx)
   rails.set(key,g)
 }
 k.mesh(g,x,y,z,col,material,rx)
}
function boxOf(k,x,y,z,w=.43,d=.32,h=.29){
 const {box,rand:r}=k
 box(x,y+h*.5,z,w,h,d,0xad8253,'cloth')
 const stain=.21+.08*Math.sin(17*x+y)
 // One unbroken strip of kraft tape over the lid and both flaps.
 const tape=new T.PlaneGeometry(.052,w,1,3),p=tape.attributes.position
 for(let i=0;i<p.count;i++){
   const j=i>>1,u=j<2?-1:1,fold=j===0||j===3
   p.setXYZ(i,u*(w*.5+.001),h+.001-(fold?h*stain:0),-p.getX(i))
 }
 tape.computeVertexNormals()
 k.mesh(tape,x,y,z,0xdcb579,'cloth')
 label(k,'dispatch',x,y+h*.8,z+d*.5+.002,.161,.078,0,.026*Math.sin(x*9+z))
 k.plane(x,y+h*.55,z+d*.5+.002,.022,.012,0x61391b,'cloth',0,0,.17)
 for(let n=0;n<9;n++)r() // keep the district seed independent of barcode geometry
}
function milk(k,x,y,z,col){
 const {box}=k
 box(x,y+.016,z,.39,.03,.39,col,'plain')
 for(let i=0;i<4;i++)k.at(x,y,z,i*PI/2,()=>{
   for(let yy of [.098,.201,.29,.319])rail(k,0,yy,.186,.39,.019,.017,col,'plain')
   for(let j=-2;j<=2;j++)rail(k,j*.092,.159,.186,.015,.313,.017,col,'plain')
 })
}
function mug(k,x,y,z){
 k.serving('coffee',()=>{
   // The dark coffee surface closes the vessel below its flared rim.
   const profile=[[.031,0],[.039,.005],[.044,.016],[.046,.097],[.045,.102],[.041,.101],[.04,.08]]
   const glaze=x<0?0xe3dabe:0x71958d
   k.mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),12),x,y,z,glaze,'metal')
   k.mesh(new T.TorusGeometry(.03,.006,5,9,PI),x+.041,y+.053,z,glaze,'metal',0,0,-PI/2)
   k.mesh(new T.CylinderGeometry(.0465,.0465,.005,12,1,true),x,y+.09,z,0x355061,'metal')
   const coffee=new T.CircleGeometry(.0405,12),tone=[.16,.12,.1]
   for(let i=0;i<=12;i++){
     const b=.58+.28*Math.sin(i*PI/3)
     tone.push(b,b*.55,b*.27)
   }
   coffee.setAttribute('color',new T.Float32BufferAttribute(tone,3))
   k.mesh(coffee,x,y+.081,z,0xa46a38,'metal',-PI/2)
   k.shadow(x,y,z,.139,.139,.63)
 })
}
function fridge(k,count,coffee=false){
 const {box,plane,glow,rand:r,shadow,wall}=k
 const d=.74,w=d*count,style=k.world(0,0,0).x<0?0:coffee?1:2
 coolerDoors(k,count)
 wall(0,2.082,-.356,w,2.16,.76)
 shadow(0,1.006,-.3,w+.96,1.16,.86)
 box(0,2.08,-.665,w,2.16,.118,0x454640,'metal')
 box(0,1.146,-.32,w,.27,.761,0x474640,'metal')
 box(0,3.154,-.32,w,.101,.76,0x605e55,'metal')
 for(let i=0;i<6;i++)box(0,1.07+i*.03,.064,w-.08,.014,.015,0x1b1a18,'metal')
 for(let j=0;j<=count;j++){
   const x=-w*.5+j*d
   box(x,2.193,-.285,.073,1.856,.69,0x3b3931,enamel)
   box(x,2.193,.055,.035,1.84,.026,0xb0ae9e,'metal')
   if(j===count)continue
   // Angled stainless pull with a phenolic insert and two retaining collars.
   const u=x+.641
   k.rod([u,1.863,.137],[u,2.455,.137],.019,0x51493f,'metal',8)
   for(let sign of [-1,1]){
     const y=2.159+sign*.299
     k.rod([u,y,.137],[u,y+sign*.022,.041],.019,0xd0c8b3,'metal',6)
     k.cyl(u,y-sign*.016,.137,.021,.043,steel,'metal',6)
     box(u,y+sign*.022,.043,.052,.068,.024,0x4e453a,'iron')
   }
   for(let level=0;level<6;level++){
     const y=1.309+level*.305
     box(x+d/2,y,-.26,.71,.019,.43,steel,'metal')
     box(x+d/2,y-.008,-.037,.675,.044,.015,0x766d5b,'metal')
     // Retain the existing neighborhood random stream. Drink selection
     // uses a separate seed, so stocking a shelf cannot move later streets.
     for(let n=0;n<5;n++)if(r()>=.47)r()
     r()
     coolerRow(k,x,y+.0095,j,level,style)
   }
 }
 box(0,3.554,-.305,w+.06,.742,.72,0x706359,enamel)
 label(k,coffee?'coffee':'grill',w*.237,3.449,.058,w*.481,.442)
 for(let i of [-1,1]){
   box(w*.237,3.449+i*.227,.062,w*.481,.024,.027,0xb19872,'iron')
   box(w*.237+i*w*.242,3.449,.062,.023,.473,.027,0xa7916f,'iron')
 }
 plane(w*.237,3.457,.081,w*.479,.436,W,cracks)
 for(let side of [-1,1]){
   box(w*.5*side,3.554,.061,.033,.781,.043,0xb29979,'iron')
   box(0,3.554+.351*side,.068,w+.025,.044,.048,0x86684b,'iron')
 }
 // Black plenum behind folded louvers, oil bloom around the exhaust.
 box(w*-.306,3.546,.061,w*.357,.354,.011,0x191a17,'iron')
 for(let j=0;j<5;j++)box(w*-.306,3.414+.066*j,.084,w*.344,.04,.061,0x8e7e66,'metal',.37)
 plane(w*-.306,3.546,.126,w*.329,.321,W,cracks)
 label(k,'caution',-.165,3.361,.058,.185,.082,0,-.018)
 for(let s of [-1,1])k.cyl(w*-.306+s*w*.171,3.72,.071,.009,.012,steel,'metal',6,PI/2)
 // Perforated stainless fascia. The divider tabs and the bottom
 // skirting trap mineral deposits on the dry side of the cooler.
 for(let j=0;j<count;j++){
   const x=-w*.5+j*d
   box(x+.017,1.147,.073,.029,.227,.012,0x907d68,'metal')
   box(x+.366,1.254,.073,.676,.013,.014,0x8b7461,'metal')
   box(x+.371,1.033,.068,.683,.026,.016,0x544135,'iron')
   box(x+.029,2.163,.071,.022,1.783,.008,0xb4997b,enamel)
   // Lamp sits inside the insulated case, behind the beveled hinge edge.
   box(x+.057,2.18,-.037,.026,1.726,.035,0x56655e,'metal')
   box(x+.061,2.18,-.017,.011,1.708,.008,W,k.glow(0xb9e5dd,.93))
   for(let l=0;l<6;l++){
     const y=1.309+l*.305
     box(x+d/2,y-.009,-.011,d-.094,.012,.019,0xa9a386,'metal')
     for(let m=0;m<4;m++)rail(k,x+.078+.194*m,y+.02,-.052,.008,.048,.009,0x927f64,'metal')
     box(x+d/2,y+.044,-.054,d-.09,.008,.009,0xa9a386,'metal')
   }
 }
}
function rack(k){
 // Keep later street blocks stable as the foil bags move to the retail atlas.
 for(let n=0;n<15*61;n++)k.rand()
 const {box,shadow,wall}=k
 wall(0,1.98,-.107,.58,1.94,.353)
 shadow(0,1.005,-.121,.89,.721,.79)
 const flavors=[[0,5,5],[3,3,7],[6,6,2],[1,1,7],[4,4,5]]
 // Exposed tubing and skids support an open stack of sprung baskets.
 for(let x of [-.296,.296]){
   box(x,1.94,-.24,.026,1.88,.026,0x786a56,'metal')
   box(x,1.023,-.064,.031,.044,.389,0x5a5146,'iron')
   box(x,1.144,-.048,.015,.293,.012,0x766752,'metal',-.413)
 }
 for(let i=0;i<5;i++){
   const y=1.222+i*.372
   box(0,y,-.086,.6,.012,.322,0x685744,'metal')
   for(let j=-1;j<=1;j++)chips(k,j*.197,y+.006,-.056+.035*Math.sin(i*7+j*3.47),flavors[i][j+1])
   for(let j=-4;j<=4;j++)rail(k,j*.067,y+.05,.078,.006,.099,.008,steel,'metal',.117)
   box(0,y+.102,.085,.61,.011,.013,steel,enamel)
   box(0,y+.042,.077,.601,.006,.009,0xae9173,'metal')
   box(0,y,.078,.605,.017,.016,0x938777,'metal')
   if(i===1||i===3){
     const x=i===1?.172:-.186
     box(x,y+.007,.092,.117,.056,.009,0x4b3929,'iron')
     price(k,x,y+.007,.098,3,.102,.046)
   }
   for(let x of [-.298,.298]){
     box(x,y+.104,-.079,.011,.011,.339,0x81796d,'metal')
     box(x,y+.053,.079,.013,.112,.014,0x91796a,'iron',.117)
   }
 }
}
// One compressed sheet for the bodega. The kitchen wall and the cans on
// the shelves use the same fictional brands printed on the shipping cases.
function provisions(k){
 const map=k.loader.load('assets/provisions.webp')
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshStandardMaterial({map,roughness:.87})
 function decal(i,x,y,z,w,h,ink=W){
   const u=i%2*512,v=i<2?0:368+((i-2)>>1)*200,d=i<2?368:200
   const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
   for(let j=0;j<4;j++)uv.setXY(j,(u+3+506*uv.getX(j))/1024,1-(v+3+(d-6)*(1-uv.getY(j)))/768)
   k.mesh(g,x,y,z,ink,material)
 }
 const {box,plane,at,shadow}=k
 for(let i=0;i<2;i++){
   const x=i?-2.578:-4.629,y=i?3.961:4.061
   box(x,y,-10.63,.923,.682,.127,0x453523,'wood')
   decal(i,x,y,-10.561,.884,.648)
   plane(x,y,-10.559,.881,.646,W,cracks)
   for(let s of [-1,1])box(x,y+.322*s,-10.544,.906,.017,.022,0x875a33,'iron')
 }
 function carton(x,y,z,w,h,d,i,a,open=false){
   at(x,y,z,a,()=>{
     const sides=0xa98256
     box(0,h*.5,0,w,h,d,sides,'cloth')
     decal(2+i,0,h*.5,d*.5+.002,w-.006,h-.002,open?0xd7cbad:W)
     for(let s of [-1,1]){
       box(s*w*.499,h*.5,0,.004,h-.005,.044,0xa78563,'cloth')
       if(open)box(s*w*.506,h+.029,0,.009,.091,d,0xaa895d,'cloth',0,0,-s*.28)
     }
     if(open){
       plane(0,h+.001,0,w-.011,d-.011,0x443221,'cloth',-PI/2)
       box(0,h+.026,-d*.47,w,.091,.008,sides,'cloth',.124)
       box(0,h+.033,d*.476,w,.084,.008,0x91734b,'cloth',-.18)
     }else{
       box(0,h+.002,0,w-.005,.004,.051,0xb49366,'cloth')
       box(0,h+.005,0,w-.006,.002,.004,0x5a482f,'plain')
     }
     shadow(0,0,0,w*1.26,d*1.19,.64)
   })
 }
 // Keep the reserve cases off the floor. End bays have additional
 // clearance for the newspaper rack, ties and triangular shelf braces.
 at(.916,2.6745,-5.943,-PI/2,()=>{
   carton(-1.425,0,-.133,.469,.201,.264,0,.019)
   carton(-.928,0,-.133,.451,.189,.253,0,-.042,true)
   carton(.458,0,-.141,.514,.222,.238,2,.065)
   carton(1.398,0,-.137,.462,.184,.247,1,-.042)
 })
 at(2.86,3.0245,-2.514,0,()=>{
   carton(-.373,0,-.137,.467,.194,.249,2,.013)
   carton(.17,0,-.124,.487,.215,.233,3,.041)
 })
}

function grocery(k,w,levels,back=false,extension=false){
 const {box,rand:r,wall,shadow}=k
 shelfRails(k,w,levels)
 const h=levels*.35+.23
 wall(0,1+h*.5,-.191,w,h,.39)
 shadow(0,1.008,-.201,w+.85,1.112,.71)
 box(0,1+.5*h,-.36,w,h,.061,0x4f4236,'metal')
 for(let i of [-1,1])box(w*i*.49,1+.5*h,-.171,.037,h,.358,0x675845,'metal')
 box(0,1.145,-.18,w-.022,.273,.362,0x776752,'metal')
 for(let j=0;j<levels;j++){
   let y=1.249+.35*j
   box(0,y,-.15,w,.051,.37,0xac9d87,'metal')
   box(0,y,.038,w,.041,.017,0x584f46,'metal')
   if(j===levels-1)continue
   stockShelf(k,w,y,j,back)
   // Preserve the shared street seed while aisles use their own stock patterns.
   if(extension)continue
   r()
   for(let x=-w*.5+.16;x<w*.5-.1;x+=.171){
     if(r()<(back?.51:.37))continue
     r();r();if(j%3)r();r()
   }
 }
}
function register(k){
 checkout(k)
 const {box,wall,shadow}=k
 wall(0,1.51,-.424,2.94,1.06,.84)
 shadow(0,1.006,-.41,3.69,1.55,.85)
 box(0,1.47,-.48,2.81,.93,.668,0xaa8964,'wood')
 for(let x of [-1.36,0,1.36])box(x,1.494,-.091,.082,.98,.232,0x896750,'wood')
 for(let i=0;i<3;i++){
   box(0,1.142+i*.259,-.086,2.76,.041,.23,0x86735c,'metal')
   for(let j=0;j<18;j++){
     if(k.rand()<.235)continue
     let x=-1.24+j*.14
     if(Math.abs(x)<.11)continue
     let y=1.234+i*.259,idx=(Math.floor(j/4)+i*3)%8
     impulse(k,x,y-.0715,-.076,idx)
   }
 }
 box(0,1.993,-.387,2.962,.114,.918,0x968776,'metal')
 box(0,2.057,-.387,2.95,.017,.9,0xb8af9b,'concrete')
 // Laminate edge on the customer side. Breaks between the three
 // strips show through to a darker, swollen wood backing.
 for(let j=0;j<3;j++){
   const x=(j-1)*.979
   box(x,2.043,.074,.976,.018,.01,j===1?0x957963:0xb69670,'iron')
   box(x,1.956,.075,.971,.016,.014,0x69482e,'wood')
 }
 // Cash drawer, till, receipt printer, terminal, cigarette packs
 box(.39,2.152,-.34,.445,.176,.428,0x3f3932,'metal')
 box(.39,2.309,-.328,.416,.177,.313,0x837461,'metal',-.154)
 box(.394,2.472,-.21,.359,.185,.09,0x353531,'metal',-.133)
 box(.394,2.472,-.158,.294,.128,.008,0x152320,'glass',-.133)
 box(.737,2.161,-.34,.185,.187,.25,0x45433d,'metal')
 box(.737,2.294,-.341,.121,.139,.009,cream,'cloth',-.323)
 box(.069,2.13,-.045,.152,.091,.226,0x332f29,'metal',.313)
 box(.069,2.183,-.058,.124,.01,.111,0x84a7a1,'metal',.313)
 for(let x of [0,.042,.084,.126])for(let z of [0,.034])box(x,2.18-z*.33,z,.024,.012,.019,x>.1?0x904532:0x898575,'metal',.313)
 paperCup(k,-.919,2.066,-.197,.13)
 box(-.541,2.083,-.237,.296,.033,.367,0xc5b9a3,'cloth',0,.12)
 label(k,'read',-.541,2.101,-.236,.288,.364,0,.118,-PI/2)
}
// The worn radius of a laminated counter, chip marks, two generations of paint,
// coffee rings and fine scoring under the varnish.
function laminate(k){
 let n=43883,r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 return k.canvas(768,384,(c,w,h)=>{
   c.fillStyle='#8b5142';c.fillRect(0,0,w,h)
   for(let i=0;i<250;i++){
     let x=r()*w,y=r()*h,s=12+r()*90
     let g=c.createRadialGradient(x,y,0,x,y,s)
     g.addColorStop(0,i%2?'rgba(29,14,6,.29)':'rgba(222,189,136,.15)')
     g.addColorStop(1,'rgba(107,59,41,0)')
     c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s)
   }
   for(let i=0;i<21;i++){
     let x=r()*w,y=r()*h
     c.strokeStyle=i%3?'rgba(60,24,11,.27)':'rgba(218,179,138,.18)'
     for(let j=0;j<7;j++){
       c.beginPath();c.lineWidth=r()*1.1;c.arc(x,y,29+r()*6,r()*PI,PI*(1+r()));c.stroke()
     }
   }
   for(let i=0;i<2000;i++){
     const x=r()*w,y=r()*h
     c.strokeStyle=i%3===1?'rgba(43,12,5,.32)':'rgba(197,159,123,.36)'
     c.lineWidth=.3+r()*.84;c.beginPath();c.moveTo(x,y)
     c.lineTo(x+(r()-.5)*174*r()**4,y+(r()-.5)*120*r()**4);c.stroke()
   }
   for(let i=0;i<550;i++){
     const x=r()*w,y=r()<.5?h:0,s=.33+r()**3*4
     for(let j=0;j<14;j++){
       c.fillStyle=j%4===0?'rgba(45,18,4,.52)':'rgba(206,167,127,.56)'
       c.fillRect(x+(r()-.5)*s*9,y+(r()-.5)*s*3,.7+r()*4,.8+r()*5)
     }
   }
   for(let i=0;i<13200;i++){
     c.fillStyle=i%2?'rgba(240,193,135,.26)':'rgba(29,13,2,.34)'
     c.fillRect(r()*w,r()*h,.41+r()*3,.18+r()*2)
   }
 },{roughness:.58,metalness:.08,normalMap:k.mats.iron.normalMap,normalScale:new T.Vector2(.46,.48),roughnessMap:k.mats.iron.roughnessMap})
}
function sack(k,x,y,z){
 // A flattened, folded bag. A few pinched lengthwise seams and local dents
 // deform the paper and the folded portion at the same time.
 const straw=0xceaa79
 const rows=14,cols=20
 const g=new T.PlaneGeometry(1,1,rows,cols)
 const p=g.attributes.position
 const crease=(u,v)=>.006*Math.sin(21*u+v*4)+.003*Math.sin(15*v+u*27)-.006*Math.exp(-((v-.41+u*.5)**2)*110)
 const curve=x=>Math.sign(x)*Math.abs(x)**.46
 for(let j=0;j<=cols;j++){
   for(let i=0;i<=rows;i++){
     const n=j*(rows+1)+i,u=i/rows,v=-j/cols*PI*2
     const side=curve(Math.cos(v)),elev=curve(Math.sin(v))
     const pinch=1-.52*u**4-.19*(1-u)**6
     const fold=crease(u,side),stain=Math.sin(49*u+37*side)
     p.setXYZ(n,.26*(u-.5)+fold*.36+.006*side*u,
       pinch*(.038*elev+.015)+elev*fold+stain*.002,
       .087*side*(1-.19*u**3)+fold*.52)
   }
 }
 const folded=g.toNonIndexed()
 folded.computeVertexNormals()
 k.mesh(folded,x,y,z,straw,'cloth',0,.141)
 for(let s of [-1,1]){
   k.box(x+.122*s,y+.009,z-.017*s,.009,s>0?.035:.055,.144,s>0?0xbb8956:0x91643f,'cloth',0,.136)
 }
 for(let i=0;i<2;i++){
   const flap=new T.BoxGeometry(.049,.009,.157,4,1,7)
   const p=flap.attributes.position
   for(let j=0;j<p.count;j++){
     const u=p.getX(j),v=p.getZ(j)
     p.setXYZ(j,u,p.getY(j)+.005*Math.cos(142*v+u*26+i*.47)-.172*u,v+.002*Math.sin(u*65))
   }
   flap.computeVertexNormals()
   k.mesh(flap,x+.113-i*.005,y+.049+i*.006,z-.015,0xbe8a56,'cloth',-.042,.142,-.12)
 }
}
function carryout(k){
 // Small coffee pickup bench beside the till. The open leaf and its sweep stay clear.
 const {box,shadow,wall,cyl}=k
 const x=-.824,z=-1.834
 box(x,1.491,z,.889,.972,.419,0xa3845d,'wood')
 box(x,1.998,z,.982,.076,.479,0x99705b,enamel)
 box(x,2.042,z,.979,.017,.476,W,laminate(k))
 for(let sx of [-1,1]){
   box(x+sx*.493,1.994,z,.013,.103,.484,0xc1a578,'iron')
   k.rod([x+sx*.482,2.044,z-.238],[x+sx*.482,2.044,z+.238],.009,0xcbab83,'metal',9)
   k.rod([x-.485,2.044,z+sx*.231],[x+.485,2.044,z+sx*.231],.009,0xb58973,'metal',9)
   box(x,1.984,z+sx*.242,.975,.041,.009,0xb89b71,'iron')
 }
 wall(x,1.524,z,.982,1.048,.479)
 shadow(x,1.006,z,1.648,.926,.62)
 for(const s of [-1,1]){
   for(const yy of [1.253,1.71])box(x,yy,z+s*.212,.789,.351,.017,0x987052,'wood')
   for(const xx of [-.428,.428])box(x+xx,1.473,z+s*.211,.036,.924,.028,0x765e4e,'iron')
   for(const n of [-2,-1,0,1,2])cyl(x+.206*n,1.993,z+s*.243,.009,.011,steel,'metal',6,PI/2)
 }
 carryoutDetails(k)
 paperCup(k,-.555,2.051,-1.729,PI-.27)
 // Folded brown-paper lunch sack and a scuffed card reader
 sack(k,-.844,2.083,-1.819)
 shadow(-.853,2.051,-1.819,.453,.319,.89)
 k.rod([-.531,2.182,-1.723],[-.5,2.254,-1.721],.0025,0xc4a379,'wood')
 // Receipt printer and payment terminal. Spring cover, strip of
 // rolled paper, illuminated plastic keys and a service indicator.
 box(-1.143,2.087,-1.818,.154,.074,.221,0x433d36,'metal')
 box(-1.143,2.143,-1.702,.16,.185,.071,0x4f463a,'metal')
 box(-1.143,2.212,-1.711,.147,.046,.081,0x605846,'metal')
 box(-1.143,2.24,-1.716,.145,.009,.017,0x27251e,'metal')
 const bill=new T.PlaneGeometry(.09,.092,4,8)
 const a=bill.attributes.position
 for(let i=0;i<a.count;i++){
   let t=(a.getY(i)+.046)/.092
   a.setXYZ(i,a.getX(i),.077*t,.047*t*t+a.getX(i)*t*.1)
 }
 bill.computeVertexNormals()
 k.mesh(bill,-1.143,2.241,-1.716,0xd7c9a7,'plain',0,PI)
 for(let i=0;i<7;i++){
   let t=(i+1)*.118
   box(-1.142,2.241+.077*t,-1.716-.047*t*t-.003,i%3===0?.067:.048,.0018,.0018,0x544a3b,'plain',-.046,0,.036*Math.sin(i))
 }
 box(-1.143,2.082,-1.94,.133,.053,.015,0x574f42,'metal')
 for(let i=0;i<4;i++)box(-1.196+i*.027,2.084,-1.95,.019,.006,.008,i===0?0xcc7033:0x241915)
 box(-1.193,2.212,-1.754,.011,.005,.004,W,k.glow(0xffe2bf,1.1))
 for(let i=0;i<3;i++)box(-1.171+.012*i,2.212,-1.754,.007,.005,.004,0x382a16)
 for(const s of [-1,1]){
   box(-1.143+.077*s,2.139,-1.815,.009,.032,.222,0x696055,'metal',-.2)
   box(-1.143+.077*s,2.082,-1.815,.009,.033,.222,0x3b3629,'metal')
 }
 box(-1.143,2.136,-1.818,.144,.047,.216,0x514b41,enamel,-.203)
 box(-1.143,2.172,-1.773,.12,.015,.086,0x282823,'metal',-.203)
 box(-1.143,2.181,-1.773,.104,.006,.067,0x719083,'metal',-.203)
 for(let i=0;i<4;i++)box(-1.171+.017*i,2.186,-1.77,.013,.008,.002,0x20302b,'metal',-.2)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(-1.179+j*.032,2.148+i*.006,-1.897+i*.028,.023,.012,.018,i===0&&j===0?0x8d4e2b:i===0&&j===2?0x405b3c:0x9a9287,'metal',-.203)
 box(-1.143,2.067,-1.933,.105,.011,.012,0x160f0c,'metal')
 for(let j=0;j<14;j++){
   const pt=i=>[-1.143+Math.sin(i*.54)*.036,2.066-.008*Math.sin(i*.274)-.011*Math.max(i-9,0),-1.712+i*.01357]
   k.rod(pt(j),pt(j+1),.0045,soot,'metal',5)
 }
 shadow(-1.143,2.051,-1.818,.256,.343,.89)
 for(let j=0;j<7;j++){
   let x=-.69+.076*Math.sin(j*2.41),z=-1.941+.05*Math.cos(j*4.52)
   cyl(x,2.052,z,.011,.0028,j%3?steel:brass,'metal',11)
   shadow(x,2.05,z,.039,.039,.67)
 }
}
// The old counter has a recessed wash station. Split the steel skins and
// carcass around the actual bowl so the drain remains visible from above.
function washStation(k){
 const {box,cyl,rod,plane}=k
 const edge=0xb8b3a1,patina=0x787365
 k.at(-4.978,1.994,-10.176,0,()=>{
   box(0,-.054,.333,.644,.108,.148,edge,'metal')
   box(0,-.054,-.367,.644,.108,.216,edge,'metal')
   for(let s of [-1,1]){
     box(s*.316,-.099,0,.012,.211,.526,patina,'metal')
     box(0,-.102,s*.259,.623,.208,.011,patina,'metal')
     box(s*.326,.009,0,.034,.018,.564,edge,'metal')
     box(0,.009,s*.27,.621,.018,.027,edge,'metal')
   }
   box(0,-.204,0,.631,.015,.511,0x75776d,'metal')
   k.shadow(0,-.196,0,.795,.632,.69)
   cyl(.071,-.193,-.084,.052,.008,edge,'metal',12)
   cyl(.071,-.187,-.084,.039,.006,0x292b27,'iron',10)
   for(let j=-1;j<2;j++)box(.071+j*.017,-.183,-.084,.004,.004,.066,patina,'metal')
   // Mixing valves, compression couplings, swan neck and brass aerator.
   rod([-.126,.101,-.349],[.126,.101,-.349],.022,patina,'metal',8)
   for(let s of [-1,1]){
     cyl(s*.108,.074,-.349,.026,.148,edge,'metal',7)
     cyl(s*.108,.015,-.349,.045,.032,patina,'metal')
     box(s*.141,.152,-.349,.101,.017,.026,edge,'metal')
     cyl(s*.108,.164,-.349,.014,.009,s>0?0x27546d:0x9c4330,'metal',6)
   }
   const tube=new T.CatmullRomCurve3([[.101,-.349],[.344,-.349],[.435,-.313],[.464,-.211],[.449,-.131],[.398,-.082],[.349,-.075]].map(([y,z])=>new T.Vector3(0,y,z)))
   k.mesh(new T.TubeGeometry(tube,13,.014,7,false),0,0,0,edge,'metal')
   cyl(0,.339,-.075,.019,.039,brass,'metal',8)
   cyl(0,.131,-.349,.021,.034,patina,'metal')
   // The water shutoff is directly above the last working tap.
   label(k,'notice',.083,.787,-.405,.227,.291,0,.025)
   for(let s of [-1,1])box(.082,.787+.142*s,-.403,.118,.028,.003,0xbda88a,'cloth',0,0,.04*s)
   plane(0,-.192,.084,.447,.265,W,cracks,-PI/2)
 })
}
function griddle(k,x){
 const {box,cyl,rod,plane}=k
 // Wall hooks shelter utensils under the hood. Offset the spoons and
 // spatulas from the tiles and grease guard behind the hot plate.
 rod([x-.829,2.954,-10.478],[x+.829,2.954,-10.478],.014,steel,'metal',7)
 for(let s of [-1,1])rod([x+s*.777,2.954,-10.478],[x+s*.777,2.954,-10.598],.016,steel,'metal')
 for(let i=0;i<5;i++){
   const u=x+[-.69,-.502,-.241,.482,.692][i]
   const y=2.563+.063*Math.sin(i*3.86),z=-10.435
   rod([u,2.968,-10.48],[u,2.927,z],.006,brass,'metal',5)
   cyl(u,2.852,z,.018,.171,i===3?0x803c20:0x4b3324,'wood',7)
   rod([u,2.797,z],[u,y+.024,z],.009,steel,'metal',5)
   if(i%2===0){
     // Bevel the spatula toe, taper its heel and cut real slots.
     const h=i===2?.081:.061,w=i===2?.042:.034
     const blade=new T.Shape()
     blade.moveTo(-w+.006,-h)
     for(const [a,b] of [[w-.006,-h],[w,.005-h],[w,.52*h],[.012,h],
       [-.012,h],[-w,.52*h],[-w,.005-h]])blade.lineTo(a,b)
     if(i===2)for(let j=-1;j<2;j++){
       const slot=new T.Path(),a=.019*j
       slot.moveTo(a-.004,-.055);slot.lineTo(a-.004,.034)
       slot.lineTo(a+.004,.034);slot.lineTo(a+.004,-.055)
       blade.holes.push(slot)
     }
     const g=new T.ExtrudeGeometry(blade,{depth:.002,steps:1,bevelEnabled:false})
     k.mesh(g,u,y,z,0xc7bfaa,'metal',-.064)
   }else{
     const bowl=new T.SphereGeometry(.061,12,4,0,PI*2,0,PI/2)
     bowl.scale(i===1?.68:.9,i===1?.32:.78,1)
     k.mesh(bowl,u,y,z,steel,'metal',PI/2+.1)
   }
 }
 // Discoloured cooking surfaces, pan on the front burner and side guards.
 for(let s of [-1,1]){
   plane(x+.444*s,2.241,-10.16,.804,.577,W,cracks,-PI/2,0,s===1?PI:0)
   box(x+.871*s,2.283,-10.201,.016,.129,.583,steel,'metal')
   box(x+.444*s,2.201,-9.828,.84,.014,.022,0xb7b4a6,'metal')
 }
 k.at(x-.329,2.24,-10.15,-.559,()=>{
   const section=[[.001,.001],[.123,.001],[.153,.027],[.16,.062],[.154,.062],[.148,.031],[.119,.009],[.001,.009]]
   const pan=new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),18)
   const seasoning=[]
   for(let i=0;i<pan.attributes.position.count;i++){
     const row=i%section.length,b=[.26,.45,.56,1,.97,.74,.47,.31][row]
     seasoning.push(b,b*(.89+.11*b),b*(.76+.24*b))
   }
   pan.setAttribute('color',new T.Float32BufferAttribute(seasoning,3))
   k.mesh(pan,0,0,0,0x544938,'iron')
   for(let s of [-1,1])cyl(.012*s,.065,.178,.0035,.004,steel,'metal',6)
   for(let i=0;i<2;i++)cyl(0,.087+.008*i,.282+.061*i,.005,.007,brass,'metal',6)
   box(0,.062,.224,.044,.019,.152,0x4a4538,'iron',-.128)
   box(0,.075,.312,.052,.032,.136,0x35291e,'wood',-.128)
   k.shadow(0,0,0,.415,.409,.82)
 })
 for(let i=0;i<8;i++){
   const u=x-.726+i*.21
   cyl(u,2.116,-9.831,.066,.013,steel,'metal',10,PI/2)
   box(u,2.116,-9.791,.018,.083,.017,0x453d34,'metal',0,0,.716-.21*i)
   box(u,2.16,-9.794,.006,.012,.004,cream,'plain')
 }
}

// A separate cooking line under the old exhaust hood, behind the cold counter.
function kitchenLine(k){
 const {box,wall,cyl,rod,plane}=k
 const x=-3.59
 k.wall(x,1.445,-10.275,3.792,.879,.741)
 box(x,1.37,-10.275,3.792,.729,.741,0x807962,'metal')
 for(let [l,r] of [[-5.4985,-5.3],[-4.656,-1.6815]]){
   box((l+r)*.5,1.81,-10.275,r-l,.152,.741,0x807962,'metal')
   box((l+r)*.5,1.94,-10.21,r-l,.108,.882,0xa99f87,'metal')
 }
 washStation(k)
 griddle(k,x)
 box(x,2.491,-10.605,3.811,1.12,.036,0xbeb396,'tile')
 box(x,3.272,-10.256,3.815,.387,.908,0x686b66,'metal')
 box(x,3.387,-9.808,3.818,.068,.087,0x443e32,'iron')
 box(x,3.054,-9.796,3.799,.036,.077,0x9a8970,'metal')
 box(x,3.013,-9.899,2.387,.031,.068,W,k.glow(0xffefd8,2.6))
 k.light(x,2.812,-9.756,0xffd6a5,3.58,3.44)
 for(let i=0;i<3;i++){
   const u=x-.86+i*.83
   box(u,3.212,-9.781,.743,.148,.035,0x25261f,'iron')
   for(let j=0;j<11;j++)box(u-.316+j*.063,3.212,-9.751,.029,.149,.042,0x716659,'metal',0,0,.29)
 }
 for(let u of [-5.271,-1.871]){
   rod([u,2.061,-10.464],[u,4.805,-10.464],.037,0x944229,'iron')
   for(let y of [2.1,2.46,3.74,4.548])cyl(u,y,-10.464,.049,.075,0x9c9a79,'metal')
 }
 box(x,4.111,-10.318,.876,1.328,.721,0x83745e,'metal')
 for(let y of [3.596,4.612])box(x,y,-10.318,.923,.051,.758,0x5d5243,'iron')
 for(let j=0;j<5;j++){
   let u=x-1.483+j*.74
   box(u,1.485,-9.888,.71,.684,.035,0x999180,'metal')
   box(u,1.677,-9.851,.235,.041,.043,0x342e21,'metal')
   for(let m=0;m<3;m++)box(u,1.248+.041*m,-9.866,.384,.015,.014,0x292826,'plain')
 }
 // Twin griddle plates, grease guards, and a battered coffee urn
 box(x,2.109,-10.16,1.78,.231,.653,0x7c7769,'metal')
 for(let s of [-1,1]){
   box(x+s*.444,2.229,-10.16,.864,.021,.626,0x302c25,'iron')
   box(x+s*.444,2.209,-10.531,.878,.319,.047,steel,'metal')
 }
 for(let j=0;j<8;j++)cyl(x-.726+j*.21,2.116,-9.818,.057,.043,j===0?0x913f22:0x2a2520,'metal',8,PI/2)
 box(-2.266,2.061,-10.156,.508,.133,.51,0x2e2b27,'metal')
 cyl(-2.266,2.383,-10.156,.217,.521,0xb4a589,'metal',14)
 for(let y of [2.146,2.661])cyl(-2.266,y,-10.156,.233,.045,0x4c473e,'metal',14)
 box(-2.266,2.721,-10.156,.108,.089,.137,soot,'metal')
 rod([-2.266,2.253,-9.916],[-2.266,2.253,-9.826],.028,soot,'metal')
 box(-2.266,2.298,-9.828,.019,.106,.021,0x823622,'metal')
 label(k,'coffee',-2.266,2.456,-9.932,.25,.123)
 plane(-5.676,2.471,-6.215,1.273,2.273,W,posters(k),0,PI/2)
 label(k,'lotto',-5.652,2.867,-7.53,.762,1.267,PI/2)
 // A small brass scale left on the counter
 box(-3.681,2.306,-5.74,.359,.093,.254,0x929083,'metal')
 cyl(-3.681,2.482,-5.74,.141,.256,0x958879,'metal',12,PI/2)
 cyl(-3.681,2.482,-5.609,.123,.013,cream,'plain',14,PI/2)
 for(let i=0;i<11;i++){
   let a=i*.449-.667
   box(-3.681+.1*Math.cos(a),2.482+.1*Math.sin(a),-5.599,.018,.006,.004,0x54493e,'plain',0,0,a)
 }
 rod([-3.681,2.482,-5.592],[-3.767,2.454,-5.592],.005,0x7b2917,'plain',4)
 box(-3.681,2.635,-5.74,.371,.026,.292,steel,'metal')
}

// Each main terminates in the service ceiling. Hangers reach the deck
// above the acoustic tiles and the stop valve faces the prep aisle.
function serviceFittings(k,deli){
 const {box,cyl,rod,plane}=k
 const main=deli?0x456155:0x933b26
 // Mineral blooms spread across the tiles around two leaking unions.
 for(let [x,z,angle] of [[-1.87,-4.894,.35],[-2.37,-9.62,-1.66],[2.96,-2.91,2.76]]){
   plane(x,4.75,z,1.637,1.331,W,cracks,PI/2,0,angle)
 }
 for(let z of [-1.716,-4.894,-7.248,-9.664]){
   box(-1.922,4.396,z,.572,.028,.067,steel,'metal')
   for(let x of [-2.19,-1.658]){
     cyl(x,4.585,z,.008,.389,steel,'metal',5)
     cyl(x,4.391,z,.015,.041,brass,'metal',6)
   }
   for(let j=0;j<3;j++){
     const x=-2.05+j*.135
     cyl(x,4.477,z,j===0?.076:.046,.054,0x645846,'iron',7,PI/2)
   }
 }
 const z=deli?-6.491:-8.16
 cyl(-2.05,4.477,z,.097,.217,main,'metal',9,PI/2)
 for(let s of [-1,1])cyl(-2.05,4.477,z+s*.114,.111,.046,steel,'metal',10,PI/2)
 cyl(-2.05,4.32,z,.028,.23,brass,'metal')
 cyl(-2.05,4.214,z,.045,.067,main,'metal')
 const ring=t=>[-2.05+.166*Math.cos(t*PI/6),4.212,z+.166*Math.sin(t*PI/6)]
 for(let i=0;i<12;i++){
   rod(ring(i),ring(i+1),.013,main,'metal',5)
   if(i%4===0)rod([-2.05,4.212,z],ring(i),.009,main,'metal',5)
 }
 // Folding drawer pulls, individual catches and a scuffed lower kick.
 box(.167,1.136,-9.942,3.378,.244,.033,0x635a4c,'iron')
 plane(.167,1.168,-9.921,3.364,.268,W,cracks)
 for(let i=0;i<5;i++){
   const x=-1.163+i*.668
   box(x,1.71,-9.934,.248,.086,.008,0x494640,'iron')
   for(const s of [-1,1]){
     box(x+s*.094,1.713,-9.911,.016,.039,.051,steel,'metal')
     cyl(x+.26,1.589+s*.136,-9.927,.011,.018,brass,'metal',6,PI/2)
   }
   box(x,1.717,-9.881,.232,.023,.022,0xb8a68e,'metal')
   plane(x,1.484,-9.931,.583,.234,W,shade,0,0,PI)
 }
 // The wraparound kick flashing stops on either side of the threshold.
 // Its backing boards show through the mineral line at the old flood level.
 for(const [x,w] of [[-4.127,2.871],[2.523,6.116]]){
   box(x,1.094,-.228,w,.171,.041,0x605343,'iron')
   plane(x,1.408,-.21,w,.758,W,cracks,0,PI)
   plane(x,1.284,-.216,w,.453,0xb78a5e,shade,0,PI,PI)
   for(let i=1;i<5;i++)box(x+w*(i*.2-.5),1.361,-.217,.029,.383,.034,0x75583c,'wood')
 }
 // A lockout tag on the fuse box is tied through the clasp.
 box(3.334,2.561,-10.492,.071,.154,.041,0x564736,'iron')
 cyl(3.343,2.569,-10.467,.021,.034,brass,'metal',8,PI/2)
 rod([3.343,2.565,-10.444],[3.367,2.445,-10.44],.004,0xab966c,'rope',4)
 label(k,'caution',3.367,2.401,-10.44,.177,.085,0,.113)
 plane(3.181,3.503,-10.691,.866,.917,W,cracks)
}

function shop(k,deli){
 const {box,at,rod,rand:r}=k
 shopfront(k,deli)
 finishStore(k,deli)
 serviceFittings(k,deli)
 for(let j=0;j<3;j++){
   let x=-2.05+j*.135
   rod([x,4.477,-.081],[x,4.477,-10.89],j===0?.067:.039,j===0?0x8e442a:steel,'metal')
   for(let z of [-.48,-4.12,-7.98])rod([x,4.477,z],[x,4.477,z-.17],j===0?.081:.051,frame,'metal')
 }
 // Fixtures mounted on the underside of the low window header
 if(!deli){
   k.at(.647,0,-.531,-.416,()=>{
     for(let x of [-.543,.543])rod([x,3.786,0],[x,4.81,0],.009,steel,'metal')
     for(let a of [-1,1]){
       box(.649*a,3.778,0,.041,.117,.174,0x97866b,'iron')
       k.cyl(0,3.768,.041*a,.019,1.261,W,k.glow(0xffefd8,2.6),10,0,0,PI/2)
     }
     box(0,3.837,0,1.291,.045,.189,steel,'metal')
   })
   k.light(.318,3.535,-1.137,0xffdfb3,4.07,4.28)
 } else tube(k,.461,-1.142,1.502)
 tube(k,3.574,-4.153,1.193,!deli)
 tube(k,-2.833,-6.283,1.662,deli)
 tube(k,1.111,-8.928,1.53)
 at(-2.745,0,-1.96,PI/2,()=>register(k))
 at(-5.297,0,-2.88,PI/2,()=>grocery(k,3.792,7,true))
 // The camera looks past products, through real windows to the same dock outside.
 if(!deli){
   at(-.979,0,-1.921,-.105,()=>at(.824,0,1.834,0,()=>carryout(k)))
   at(1.179,0,-1.517,-PI/2,()=>fridge(k,3))
   at(.766,0,-1.852,-PI/2+.061,()=>rack(k))
   for(let x of [2.86,4.64])at(x,0,-2.514,0,()=>grocery(k,1.76,6))
   for(let x of [2.86,4.64])at(x,0,-3.292,PI,()=>grocery(k,1.76,5,true))
   at(-3.245,0,-5.287,0,()=>counter(k,deli))
   kitchenLine(k)
   provisions(k)
   at(.916,0,-5.943,-PI/2,()=>grocery(k,3.591,5))
   at(1.705,0,-5.943,PI/2,()=>grocery(k,3.591,5))
   // High-tide broadsheet rack on the otherwise bare end of the produce aisle.
   box(1.312,2.175,-4.139,.639,1.39,.049,0x685238,'timber')
   for(let side of [-1,1])box(1.312+side*.269,2.088,-4.107,.017,.861,.052,steel,'metal')
   for(let j=0;j<2;j++){
     let y=1.556+j*.441
     box(1.312,y,-4.05,.57,.029,.179,0x695541,'metal')
     for(let x of [1.187,1.439]){
       box(x,y+.178,-4.052,.239,.334,.026,0xceaf83,'cloth',.257)
       label(k,j?'read':'lotto',x,y+.178,-4.034,.237,.332,0,0,.257)
     }
     for(let yy of [y+.065,y+.137])box(1.312,yy,-3.962,.57,.018,.012,steel,'metal')
   }
   label(k,'front',1.312,2.671,-4.111,.688,.303)
   box(-2.689,1.734,-.69,.056,.192,.171,0x6c4934,'wood')
   label(k,'les',-2.659,1.734,-.69,.154,.171,PI/2,-.087)
 }else{
   at(-1.46,0,-5.251,0,()=>counter(k,deli))
   at(2.756,0,-3.938,-PI/2,()=>counter(k,deli))
   at(4.92,0,-1.953,-PI/2,()=>fridge(k,3,true))
   at(-3.469,0,-9.878,0,()=>fridge(k,3))
   at(.914,0,-1.53,-PI/2,()=>rack(k))
   // One order by the ticket stand, another clear of the sauce caddy.
   paperCup(k,-2.37,2.262,-5.67,-.18)
   paperCup(k,-2.215,2.262,-5.745,.624)
   paperCup(k,3.24,2.262,-3.816,-PI/2)
 }
 if(deli){
   at(5.258,0,-6.188,-PI/2,()=>grocery(k,2.068,6,false,true))
   at(-5.299,0,-5.419,PI/2,()=>grocery(k,1.209,5,true,true))
 }
 livedIn(k,deli)
 records(k,deli)
 // Rear preparation bench, chalk board, stacked cartons
 fixed(k,.169,1.473,-10.301,3.426,.941,.687,0x7f7567,'metal')
 box(.169,1.962,-10.282,3.467,.065,.784,0xbfb7a5,'metal')
 for(let i=0;i<5;i++)box(-1.163+i*.668,1.592,-9.95,.612,.491,.027,0x9c8c73,'metal')
 at(deli?5.583:-5.558,0,deli?-5.447:-8.963,deli?-PI/2:PI/2,()=>{
   box(0,3.873,0,2.399,1.303,.108,0x4a382b,'wood')
   label(k,'menu',0,3.873,.058,2.317,1.211)
 })
 for(let x of [-.927,-.578,-.22,-.083])mug(k,x,1.996,-10.084)
 for(let i=0;i<8;i++){
   let x=4.4+(i%2)*.481,y=1+Math.floor(i/4)*.32,z=-8.524-Math.floor(i%4/2)*.402
   boxOf(k,x,y,z,.443,.373,.32)
 }
 k.wall(4.64,1.323,-8.723,.936,.643,.801)
 for(let j=0;j<3;j++){
   const h=.318*j
   at(.078,1+h,-.482,(j-1)*.075,()=>milk(k,0,0,0,j===1?0x713122:0x363433))
   k.shadow(.078,1+h,-.482,.718,.694,.83)
 }
 for(let j=0;j<5;j++){
   box(.065,2.002+j*.026,-.476,.319,.027,.252,j%2?0xb39e7d:0x8c8066,'cloth',0,.121*Math.sin(j*2))
   label(k,'read',.065,2.017+j*.026,-.476,.313,.245,0,.121*Math.sin(j*2),-PI/2)
 }
 // A board bridges the opening of the top crate and carries the papers.
 box(.078,1.975,-.482,.398,.026,.387,0x8b775d,'timber',0,.071)
 box(.638,1.899,-.244,.337,.018,.18,0x9a8253,'cloth',0,-.105)
 for(let i=0;i<5;i++)box(.638+.008*Math.sin(i),1.91+.003*i,-.239,.33-.021*Math.sin(i),.002,.179,i%2?0x887759:0xbaa884,'cloth',0,.082*Math.cos(i))
 label(k,'read',.638,1.925,-.242,.332,.174,0,-.077,-PI/2)
 for(let i=0;i<2;i++){
   const x=.979+i*.112
   item(k,'can',x,1.89,-.233,i+2,PI-.25*i)
 }
 k.wall(.078,1.483,-.482,.412,.968,.412)
 for(let i=0;i<6;i++){
   let x=r()*3.51-1.68,z=-3.4-r()*5.216
   label(k,i%3===0?'read':i%2?'ledger':'aid',x,1.007+i*.0005,z,.224,.283,0,r()*PI,-PI/2)
 }
}
function entry(k){
 const {box,door,wall,floor,ramp,cyl,rod,plane,light,glow}=k
 // Ground-floor entrance, mail and flood-lifted hall
 fixed(k,-5.383,2.9,-.071,.586,3.81,.252,W,'brick')
 fixed(k,-3.635,2.9,-.071,.67,3.81,.252,W,'brick')
 fixed(k,-4.524,4.162,-.071,1.19,1.288,.255,W,'brick')
 door(-5.091,1.016,-.044,1.125,2.466,'store')
 for(let x of [-5.146,-3.916])box(x,2.286,.046,.114,2.575,.165,0x30443f,'metal')
 box(-4.529,3.534,.097,1.46,.133,.218,0x34433a,'metal')
 box(-4.529,3.972,.122,1.216,.493,.134,brass,'metal')
 label(k,'address',-4.529,3.967,.193,1.123,.429)
 box(-4.524,4.532,.506,2.248,.19,1.446,0x28483f,'metal')
 for(let x of [-5.444,-3.594])rod([x,3.626,.128],[x,4.45,1.107],.035,0x28362b,'iron')
 box(-3.662,2.262,.108,.238,.546,.101,0x776d5b,'metal')
 for(let i=0;i<7;i++){
   box(-3.69,2.099+i*.052,.167,.12,.03,.016,cream)
   cyl(-3.589,2.099+i*.052,.17,.017,.023,brass,'metal',7,PI/2)
 }
 box(-3.652,2.446,.167,.124,.051,.019,0x201712,'metal')
 fixed(k,-3.55,2.896,-1.288,.14,3.8,2.57,0xc3af97,'plaster')
 fixed(k,-3.55,2.896,-7.157,.14,3.8,7.154,0xc3af97,'plaster')
 fixed(k,-3.55,3.999,-3.076,.14,1.602,1.031,0xc3af97,'plaster')
 k.at(-3.55,0,-3.579,-PI/2,()=>{
   door(0,1.012,0,1,2.179,'walnut',true)
   for(let x of [-.043,1.043])box(x,2.108,0,.086,2.219,.227,0xc4a77a,'walnut')
   box(.5,3.229,0,1.287,.112,.235,0xc4a77a,'walnut')
   box(1.037,2.057,.123,.071,.171,.018,brass,'metal')
   box(1.037,2.051,.133,.025,.093,.01,soot,'metal')
 })
 // A stamped brass mailbox grid, individual slots, labels and locks
 k.at(-5.528,0,-2.86,PI/2,()=>{
   box(0,2.113,-.129,1.638,1.108,.095,0x735133,'walnut')
   fixed(k,0,2.113,0,1.584,1.064,.177,soot,'metal')
   for(let j=0;j<5;j++)for(let i=0;i<3;i++){
     let x=-.624+j*.312,y=1.783+i*.33
     box(x,y,.104,.302,.318,.042,brass,'metal')
     box(x,y+.087,.128,.216,.024,.015,soot)
     box(x,y+.105,.138,.221,.016,.033,0xb39770,'metal',-.14)
     if((i+j)%3===1){
       box(x,y+.058,.153,.173,.075,.007,0xc5b48b,'cloth',-.472,.016,.051)
       box(x,y+.054,.162,.089,.006,.006,0x544430,'cloth',-.472,.016,.051)
     }
     box(x-.02,y,.128,.124,.043,.013,cream)
     if(j===0&&i===2)label(k,'unit',x-.02,y,.136,.073,.038)
     else box(x-.026,y,.137,.049+.021*Math.sin(i+j),.004,.005,0x615143,'plain')
     cyl(x+.093,y-.036,.127,.025,.027,0x514a3e,'metal',8,PI/2)
   }
 })
 // A short iron stair to the dry storage mezzanine at the end of the hall.
 for(let i=0;i<8;i++){
   let z=-5.925-i*.298,y=1.18+.18*i
   box(-4.657,(1+y)*.5,z,2.04,y-1,.296,0x96724f,'walnut')
   box(-4.657,y-.018,z+.135,2.05,.036,.047,brass,'metal')
   box(-4.657,y+.002,z-.03,1.931,.008,.091,0x46392d,'iron')
   for(let x of [-5.417,-3.897])cyl(x,y+.004,z+.133,.012,.009,steel,'metal',6)
   for(let x of [-5.498,-3.798]){
     cyl(x,y+.451,z,.017,.903,0x29241c,'metal')
     cyl(x,y+.397,z,.041,.171,0x42382a,'metal')
   }
 }
 for(let x of [-5.498,-3.798]){
   rod([x,1.999,-5.77],[x,3.42,-8.11],.043,0x8c644a,'timber',8)
   wall(x,2.32,-6.96,.063,2.4,2.41)
 }
 ramp(-4.657,1,-5.77,-4.657,2.44,-8.162,2,'hardwood')
 box(-4.651,1.72,-9.404,2.049,1.44,2.501,0xb08c64,'walnut')
 floor(-4.652,2.44,-9.419,2.09,2.519,'hardwood')
 for(let j=0;j<4;j++)boxOf(k,-5.037+j%2*.574,2.44+Math.floor(j/2)*.341,-10.232,.544,.654,.341)
 wall(-4.747,2.78,-10.232,1.11,.683,.66)
 box(-4.681,4.762,-9.548,1.53,.1,1.426,0x554c36,'metal')
 for(let z of [-2.318,-7.359]){
   cyl(-4.676,4.396,z,.012,.841,soot,'metal')
   cyl(-4.676,3.961,z,.229,.137,0x71543c,'metal',12,0,0,0,.06)
   k.ball(-4.676,3.901,z,.123,.088,.123,W,glow(0xffd496,1.56))
   light(-4.676,3.72,z,0xffc082,7,5.27)
 }
}
function windows(k){
 const {box,wall,plane,cyl}=k
 const trim=0x505140
 fixed(k,1.186,1.501,-.11,8.989,1.012,.32,W,'brick')
 fixed(k,1.186,4.327,-.11,8.989,.952,.32,W,'brick')
 for(let x of [-1.826,1.165,4.156]){
   wall(x,2.911,-.11,2.995,1.837,.094)
   for(let s of [-1,1])box(x+1.122*s,2.933,-.11,.754,1.873,.32,W,'brick')
   for(let side of [-1,1]){
     box(x+side*.727,2.931,-.128,.068,1.909,.232,trim,'metal')
     box(x+side*.692,2.931,-.134,.01,1.879,.039,soot,'iron')
     box(x+side*.739,2.931,-.243,.109,1.917,.038,0x96816b,'walnut')
   }
   for(let upper of [false,true]){
     const depth=upper?-.083:-.173,mid=upper?3.378:2.488
     plane(x,mid,depth,1.316,.846,W,k.glazing('sash'))
     for(let s of [-1,1]){
       box(x+s*.666,mid,depth,.051,.906,.073,trim,'metal')
       box(x+s*.634,mid,depth,.018,.858,.051,0x675942,'metal')
       box(x,mid+s*.435,depth,1.328,.048,.067,trim,'metal')
     }
     box(x,mid,depth,.032,.865,.061,trim,'metal')
   }
   for(let y of [2.043,3.857])box(x,y,-.137,1.491,.083,.209,trim,'metal')
   box(x,2.959,-.153,.102,.025,.137,brass,'metal')
   cyl(x,2.979,-.173,.028,.022,brass,'metal',10)
   box(x+.056,2.992,-.193,.135,.014,.027,brass,'metal',0,.265)
   for(let s of [-1,1]){
     for(let i of [-1,1])cyl(x+.371*s+i*.062,2.111,-.208,.009,.045,brass,'metal',6,PI/2)
     box(x+.371*s,2.111,-.231,.141,.015,.017,brass,'metal')
   }
   for(let y of [1.976,3.944])box(x,y,.076,1.827,.155,.24,0xb6b09c,'concrete')
   for(let i=-3;i<=3;i++)cyl(x+i*.203,2.919,.088,.022,1.79,0x453d32,'iron',6)
   for(let y of [2.413,3.436])box(x,y,.087,1.494,.053,.047,0x422f27,'iron')
   box(x,4.054,-.31,2.31,.032,.039,brass,'metal')
   for(let s of [-1,1]){
     const xx=x+s*1.023
     k.rod([xx,4.054,-.318],[xx,4.054,-.257],.021,brass,'metal')
     k.ball(x+s*1.153,4.054,-.31,.041,.041,.041,brass,'metal')
     drape(k,x+s*.678,4.041,-.333,.69,2.177+.056*Math.cos(3*x+s),s,x>3?0xccb889:0xd5b883,x+s)
   }
 }
 plane(.04,1.475,.085,4.58,1.191,W,graffiti(k,5))
 plane(-2.933,2.399,.079,.759,1.722,W,posters(k))
 for(let x of [-1.826,1.165]){
   for(let i=0;i<15;i++){
     box(x-.552+i*.079,1.487,-.457,.052,.647,.229,0x968875,'metal')
   }
   for(let y of [1.197,1.761])box(x,y,-.42,1.429,.088,.089,0x736250,'metal')
   cyl(x+.646,1.373,-.427,.041,.75,brass,'iron')
   for(let s of [-1,1]){
     cyl(x+.46*s,1.087,-.459,.036,.164,steel,'iron')
     cyl(x+.46*s,1.017,-.459,.069,.031,soot,'iron')
   }
   cyl(x+.645,1.784,-.427,.028,.101,brass,'metal')
   cyl(x+.645,1.846,-.427,.058,.032,0x833820,'metal',9)
   cyl(x+.645,1.864,-.427,.017,.009,steel,'metal',6)
   wall(x,1.443,-.457,1.399,.892,.229)
 }
}
function records(k,deli){
 const {box,at,shadow,rod}=k
 // Last delivery on a clipboard beside the empty shelves.
 at(2.107,0,-8.494,PI/2,()=>{
   box(0,2.419,0,.386,.534,.035,0x875738,'walnut')
   label(k,'ledger',0,2.408,.021,.313,.419,0,-.039)
   box(0,2.644,.033,.141,.054,.028,steel,'metal')
   label(k,deli?'notice':'aid',.511,2.382,.006,.441,.556,0,.059)
   box(.523,2.649,.011,.146,.042,.004,cream,'cloth',0,0,.126)
 })
 // Breaker panel and three conduits to the service ceiling.
 box(3.145,2.608,-10.625,.602,.823,.162,0x97998a,'metal')
 box(3.145,2.61,-10.527,.568,.783,.036,0x706d57,'metal')
 label(k,'caution',3.13,2.78,-10.506,.38,.159)
 for(let x of [2.967,3.113,3.259]){
   rod([x,3.012,-10.582],[x,4.5,-10.582],.021,steel,'metal')
   for(let y of [2.467,2.531])box(x,y,-10.492,.084,.036,.044,soot,'plain')
 }
 // Emergency rations sit on the lid of the salvage carton.
 const x=deli?4.88:4.392
 item(k,'tin',x,1.644,-8.52,deli?3:2,.47)
 item(k,'bottle',x+.106,1.644,-8.61,5,-.713)
 shadow(x,1.643,-8.52,.172,.174,.5)
 label(k,'ledger',4.404,1.645,-8.931,.245,.31,0,-.128,-PI/2)
 // Tape and flyers next to the staff entrance, a marked-up delivery docket.
 label(k,deli?'aid':'notice',2.574,2.389,-7.258,.439,.568,0,.059)
 label(k,'ledger',-.389,1.998,-10.38,.21,.289,0,-.129,-PI/2)
 k.light(4.45,3.916,-8.538,0xffdfad,5.82,4.17)
}

function readingLamp(k,x,y,z,h){
 const {cyl,light,glow}=k
 cyl(x,y+.021,z,.154,.042,brass,'metal',10,0,0,0,.118)
 cyl(x,y+h*.5,z,.019,h,brass,'metal')
 cyl(x,y+h-.162,z,.046,.132,frame,'walnut',10)
 const shadeGeo=new T.CylinderGeometry(.169,.272,.297,64,4,true)
 const pleats=[],p=shadeGeo.attributes.position
 for(let i=0;i<p.count;i++){
   const fold=(i%65)%2,relief=1+.021*fold
   p.setXYZ(i,p.getX(i)*relief,p.getY(i),p.getZ(i)*relief)
   const light=[.43,.84,1,.86,.52][Math.floor(i/65)]*(1-.32*fold)
   pleats.push(light,light*.91,light*.86)
 }
 shadeGeo.setAttribute('color',new T.Float32BufferAttribute(pleats,3))
 k.mesh(shadeGeo,x,y+h,z,W,glow(0xffcc88,1.96))
 const ids=shadeGeo.index.array
 for(let i=0;i<ids.length;i+=3){const a=ids[i];ids[i]=ids[i+1];ids[i+1]=a}
 shadeGeo.computeVertexNormals()
 k.mesh(shadeGeo,x,y+h,z,W,glow(0xffd496,1.56))
 for(const s of [-1,1])k.mesh(new T.TorusGeometry(s<0?.272:.169,.007,5,22),x,y+h+s*.147,z,frame,'metal',PI/2)
 for(let i=0;i<3;i++){
   const a=i*PI*2/3
   k.rod([x,y+h+.079,z],[x+.17*Math.cos(a),y+h+.147,z+.17*Math.sin(a)],.004,brass,'metal',5)
 }
 cyl(x,y+h+.101,z,.011,.088,brass,'metal',8)
 k.ball(x,y+h+.147,z,.02,.031,.02,brass,'metal',8)
 k.ball(x,y+h-.013,z,.08,.101,.08,W,glow(0xffebc7,1.56),10)
 k.shadow(x,y,z,.52,.52,.66)
 light(x,y+h-.195,z,0xffc27e,h>1?13.4:4.92,h>1?7.14:4.37)
}
function tenement(k){
 const {box,at,shadow,rod,cyl}=k
 // The posted cutoff date leads to a personal note on the refrigerator.
 at(-3.633,0,-4.772,-PI/2,()=>{
   box(0,2.692,0,1.48,1.022,.054,frame,'walnut')
   box(0,2.692,.032,1.401,.941,.019,0xa17646,'cloth')
   for(let [id,x,y,w,a] of [['notice',-.386,2.729,.438,.04],['aid',.078,2.738,.389,-.05],['mark',.435,2.794,.356,.037],['ledger',.435,2.485,.304,-.091]]){
     label(k,id,x,y,.048,w,id==='mark'?.094:w*1.293,0,a)
     cyl(x,y+(id==='mark'?.038:w*.57),.054,.013,.023,0xb7452b,'metal',6,PI/2)
   }
 })
 label(k,'notice',-4.638,3.798,-10.699,.661,.867,0,-.012)
 for(let x of [-5.426,-5.265]){
   rod([x,2.441,-10.611],[x,4.763,-10.611],.047,0x775339,'iron')
   for(let y of [2.652,3.49,4.221])cyl(x,y,-10.611,.059,.07,steel,'metal')
 }
 for(let i=0;i<4;i++)label(k,i===2?'notice':'ledger',-5.081+.133*i,1.007+.002*i,-2.659+.239*Math.sin(i),.177,.238,0,i*1.32,-PI/2)
 // Hall runner is clear of the stair and the swing of the inner door.
 at(-4.621,0,-3.65,PI/2,()=>label(k,'carpet',0,1.006,0,3.867,1.179,0,0,-PI/2))
 for(let z of [-1.19,-4.687,-8.582]){
   box(-5.616,3.961,z,.108,1.625,.075,0x674734,'iron')
   box(-5.592,3.16,z,.181,.091,.136,steel,'metal')
 }
 // The kitchen has been left mid-pack, with a saucepan still on the range.
 label(k,'note',.683,1.979,-9.615,.266,.362,0,-.108)
 cyl(.694,2.126,-9.604,.024,.023,0x7d271a,'metal',8,PI/2)
 cyl(-2.861,2.087,-10.023,.14,.164,0x856a42,'metal',14,0,0,0,.154)
 cyl(-2.861,2.169,-10.023,.144,.006,soot,'iron',14)
 rod([-2.727,2.127,-10.023],[-2.451,2.154,-9.942],.021,frame,'walnut')
 for(let i=0;i<5;i++){
   let x=-2.029+i*.112
   item(k,i===0?'bottle':i===1?'sauce':'jar',x,1.972,-10.487+.053*Math.sin(i),i+1,.39*Math.cos(i))
 }
 item(k,'soap',-.324,1.972,-10.388,4,-.224)
 item(k,'carton',-1.827,1.815,-7.948,2,.68)
 item(k,'jar',-1.632,1.815,-7.971,4,.57)
 shadow(-1.761,1.815,-7.962,.497,.221,.66)
 for(let z of [-8.307,-7.86,-7.421]){
   at(-3.462,0,z,PI/2,()=>{
     box(0,3.217,0,.394,.486,.059,frame,'walnut')
     label(k,z< -8?'read':z< -7.6?'les':'aid',0,3.217,.033,.333,.427)
   })
 }
 // The sofa and bedside lamps still run off the roof supply.
 readingLamp(k,4.538,1,-4.683,1.719)
 k.wall(4.538,1.864,-4.683,.323,1.728,.323)
 readingLamp(k,2.495,1.551,-10.184,.529)
 for(let i=0;i<3;i++){
   let x=3.12+i*.026,y=1.483+i*.038
   box(x,y,-3.099,.217,.037,.28,packs[i+2],'cloth',0,.133*i)
   box(x,y,-3.099,.218,.027,.281,cream,'cloth',0,.133*i)
 }
 for(let x of [2.539,3.918,4.597])shadow(x,1.014,-9.431,1.451,2.913,.66)
 box(4.013,3.173,-10.649,1.831,1.289,.068,0x603c28,'walnut')
 box(4.013,3.173,-10.611,1.728,1.189,.022,cream,'cloth')
 label(k,'harbour',4.013,3.173,-10.596,1.562,1.064)
 // A weathered light switch plate and a taped aid notice at the bedside.
 box(1.572,2.299,-7.102,.027,.159,.104,cream,'metal')
 box(1.591,2.308,-7.102,.018,.056,.032,soot,'metal',0,0,-.209)
 label(k,'aid',2.324,2.367,-10.698,.203,.279,0,.112)
 box(2.311,2.499,-10.692,.072,.022,.003,cream,'cloth',0,0,.036)
 // The curtain cord and a row of hooks hold up a patched drape.
 rod([3.574,4.04,-6.344],[5.59,4.04,-6.344],.024,brass,'metal')
 for(let x of [3.635,5.526])rod([x,4.04,-6.344],[x,4.04,-6.215],.027,brass,'metal')
 for(let j=0;j<2;j++)drape(k,4.123+.887*j,4.022,-6.346,.894,2.608,2*j-1,j?0x925c46:0x865640,j*47)
}

function apartment(k){
 const {box,wall,shadow}=k
 entry(k)
 windows(k)
 kitchen(k,label)
 houseWorks(k,shade,cracks)
 table(k,-1.348,-7.683,1.705,.861,.815)
 mug(k,-.856,1.815,-7.561)
 label(k,'read',-1.61,1.819,-7.687,.319,.443,0,.244,-PI/2)
 for(let s of [-1,1])chair(k,s)
 fixed(k,1.502,2.887,-8.415,.121,3.778,4.611,0xdac8b0,'plaster')
 fixed(k,4.485,2.887,-6.163,2.496,3.778,.134,0xdac8b0,'plaster')
 fixed(k,1.803,2.887,-6.163,.603,3.778,.134,0xdac8b0,'plaster')
 fixed(k,2.673,4.026,-6.163,1.155,1.501,.134,0xdac8b0,'plaster')
 k.door(2.112,1.013,-6.163,1.108,2.237,'walnut',true)
 for(let x of [2.054,3.271])box(x,2.144,-6.163,.101,2.298,.217,0xc49a6d,'walnut')
 box(2.673,3.291,-6.163,1.377,.091,.222,0xc49a6d,'walnut')
 bed(k)
 table(k,2.603,-10.07,.612,.617,.551)
 mug(k,2.731,1.551,-9.922)
 tenement(k)
 // Hand-me-down sofa, low reading table, rugs and storage
 sofa(k)
 shadow(2.675,1.014,-4.687,3.743,1.648,.667)
 box(2.721,1.006,-3.115,3.509,.012,2.562,0x864034,'cloth')
 k.plane(2.721,1.015,-3.115,3.482,2.544,0xffeae4,'pile',-PI/2)
 // The loose wool binding follows the two short ends of the runner.
 for(const s of [-1,1])for(let i=0;i<154;i++){
   const fringe=.052+.012*Math.sin(i*17+s)+.011*Math.sin(i*.32)
   k.plane(2.721+s*(1.75+fringe*.5),1.005,-4.371+i*.0164,fringe,.011,
     i%3?0xc2a888:0x97795c,'cloth',-PI/2,0,.125*Math.sin(i*.81+s))
 }
 table(k,2.72,-3.013,1.48,.732,.466)
 mug(k,2.244,1.466,-2.969)
 label(k,'read',2.832,1.471,-2.967,.353,.429,0,.177,-PI/2)
 library(k,label)
 for(let i=0;i<3;i++)boxOf(k,-2.949,1+i*.377,-.726,.576,.469,.376)
 wall(-2.949,1.569,-.726,.576,1.141,.469)
 household(k,shade)
}
// One rigid frame and one pane share the hinge. Group the moving details by
// material, preserving every handle, stop, lock and edge inside the local frame.
export function fitDoor(k,d){
 if(!k.interiorPrint){makePrints(k);k.interiorPrint=prints}
 const {root,w,h}=d
 const geom=new T.BufferGeometry(),positions=[],normals=[],colors=[],uv=[],index=[]
 const point=new T.Vector3(),c=new T.Color()
 function join(g,x,y,z,col){
   const offset=positions.length/3
   let a=g.attributes
   if(g===d.handle.geometry){
     // Keep the cast metal's wear and the moving spindle within this draw.
     d.handle.bind(geom,positions.length)
     positions.push(...a.position.array);colors.push(...a.color.array)
     normals.push(...a.normal.array);uv.push(...a.uv.array)
     for(let i of g.index.array)index.push(i+offset)
     g.dispose()
     return
   }
   c.set(col)
   for(let i=0;i<a.position.count;i++){
     point.fromBufferAttribute(a.position,i)
     positions.push(point.x+x,point.y+y,point.z+z)
     const u=a.uv.getX(i),v=a.uv.getY(i)
     uv.push(.02+.96*u,.019+.962*v)
     const dy=Math.min(1,Math.max(.52,(point.y+y)*1.5+.51))
     colors.push(c.r*dy,c.g*dy,c.b*dy)
     normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
   }
   for(let i of g.index.array)index.push(i+offset)
   g.dispose()
 }
 function part(x,y,z,a,b,c,col){join(new T.BoxGeometry(a,b,c),x,y,z,col)}
 function bolt(x,y,z,r,c){join(new T.CylinderGeometry(r,r,.012,8).rotateX(PI/2),x,y,z,c)}
 for(const child of [...root.children]){
   const {x,y,z}=child.position
   if(child.material.transparent){child.geometry.dispose();child.material.dispose()}
   else join(child.geometry,x,y,z,Math.abs(z)>.047?0xd3b998:d.glass?0x856649:0x805940)
   root.remove(child)
 }
 for(const sign of [-1,1]){
   for(const x of [.071,w-.071]){
     part(x,h*.5,.037*sign,.021,h-.188,.016,0xa58d68)
     part(x,h*.5,.047*sign,.007,h-.161,.006,0xdbc599)
     for(let y of [.09,.306,1.108,h-.31,h-.066])bolt(x,y,.055*sign,.0096,steel)
   }
   if(d.glass){
     for(let y of [.17,1.054,1.149,h-.131])part(.5*w,y,.038*sign,w-.148,.019,.009,0xc4ae8b)
     part(w*.5,.094,.036*sign,w-.174,.119,.006,0x947963)
   }else{
     // Bolection moulding follows each raised field on both faces.
     for(const y of [.56,h-.67]){
       for(let side of [-1,1]){
         part(w*.5+side*(w*.352),y,.035*sign,.019,.719,.016,0x684831)
         part(w*.5,y+side*.354,.035*sign,w*.715,.019,.016,0xac835e)
         part(w*.5+side*(w*.334),y,.033*sign,.012,.675,.009,0xc89e6d)
       }
     }
     bolt(w*.5,h-.587,.038*sign,.024,brass)
     bolt(w*.5,h-.587,.044*sign,.011,soot)
   }
 }
 // The rubber weatherstrip sits just proud of the latch edge.
 part(w-.006,h*.5,0,.012,h,.071,0x353328)
 part(.5*w,.018,0,w,.026,.079,0x262321)
 if(d.glass){
   for(const x of [.082,w-.082])part(x,h*.5,0,.014,h-.268,.026,0x302d28)
   part(.184,h-.072,-.064,.231,.075,.064,steel)
   part(.178,h-.088,-.098,.2,.021,.006,0x504840)
   for(const x of [.091,.272])bolt(x,h-.052,-.098,.008,brass)
   join(new T.CylinderGeometry(.017,.017,.062,10),.23,h-.037,-.076,steel)
   // Overhead closer with a sliding shoe on the lintel.
   const arm=new T.Mesh(new T.BoxGeometry(1,.014,.021),k.mats.metal.clone())
   arm.material.vertexColors=false;arm.material.color.set(0x655747)
   root.add(arm)
   k.tick(()=>{
     const delta=root.rotation.y-d.angle
     const x=.32*Math.cos(delta)+.065*Math.sin(delta),z=.32*Math.sin(delta)-.065*Math.cos(delta)
     arm.position.set((x+.23)*.5,h-.008,(z-.076)*.5)
     arm.scale.x=Math.hypot(x-.23,z+.076)
     arm.rotation.y=-Math.atan2(z+.076,x-.23)
   })
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(index)
 enamel.vertexColors=true
 // Hide each independently hinged door with its matching distant interior.
 k.tick((t,dt,wind,player)=>{root.visible=root.position.distanceToSquared(player)<64*64})
 const metal=new T.Mesh(geom,enamel)
 metal.receiveShadow=metal.castShadow=true;root.add(metal)
 if(d.glass){
   const pane=new T.PlaneGeometry(w-.146,h-.286)
   pane.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(.77),3))
   const moving=new T.Mesh(pane,k.glazing('shop'))
   moving.position.set(w*.5,h*.5+.033,0)
   moving.receiveShadow=true
   root.add(moving)
 }
}

export function interior(k,b){
 const start=k.doors.length
 const home=b.kind==='apartment'
 shell(k,home)
 if(home)apartment(k)
 else shop(k,b.kind==='deli')
 for(let i=start;i<k.doors.length;i++)fitDoor(k,k.doors[i])
}
