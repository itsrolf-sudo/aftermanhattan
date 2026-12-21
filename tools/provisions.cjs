#!/usr/bin/env node
// Offline print run for shop signs, shipping cases and retail goods.
// Run with @napi-rs/canvas from a workstation with DejaVu.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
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

// A single preprinted 2048² sheet takes the place of the runtime stock
// canvas. All row boundaries and fold colours correspond to dist/goods.js.
function retail(){
  const TAU=Math.PI*2, paper='#fff0c8', ink='#261d18'
  function generator(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  }
  const rows=[0,384,704,928,1104,1312,1536,1632,1880,1944,2048]
  const names=[
    [
      ['WISECRACK','Sea salt','#203451','#e35c27'],['Cornstar','Nacho cheese','#a13319','#f5a82a'],
      ['BITE!','Sweet barbecue','#852135','#e7892d'],['El Faro','Chile limón','#1a6144','#ebb438'],
      ['DUSK','Salt & vinegar','#442739','#e79625'],['Skippers','Sour cream','#387c86','#163c54'],
      ['KETTLE 9','Cheddar','#d68919','#9e361c'],['Crackle','Extra hot','#cd3f15','#502533']
    ],
    [
      ['WHEATS','Toasted grains','#842d20','#dda545'],['HONEY','Oat rings','#d6972e','#8e391f'],
      ['Coco Mill','Cocoa cereal','#50271c','#d69452'],['STARS','Berry puffs','#145e80','#a62527'],
      ['RIVOLI','Rigatoni','#1c3856','#932617'],['GRAZIA','Penne rigate','#b63c1c','#882013'],
      ['Oats','Maple & pecan','#922023','#352e3f'],['Morning','Rice crisps','#3f5e3c','#b6672f']
    ],
    [
      ['Sunpop','Mandarin','#e57918','#db3920'],['Fizz','Lemon lime','#24723a','#d7aa2b'],
      ['Liberty','Cherry cola','#9c2025','#dc4534'],['East End','Root beer','#502821','#9a5b24'],
      ['MONO','Iced coffee','#29211e','#b47d51'],['SPRING','Mineral water','#e8e1cd','#185385'],
      ['ALTO','Seltzer','#4c8ea4','#153666'],['PALMA','Grapefruit','#b4374a','#e68944']
    ],
    [
      ['ROSA','Tomatoes','#a12918','#25543d'],['MONTE','Sweet corn','#638433','#e7aa2b'],
      ['Bridge','Black beans','#24405b','#97302a'],['Bay Catch','Albacore','#256a83','#133148'],
      ['MARKET','Crunchy dills','#40562b','#b13222'],['Orchard','Strawberry','#872542','#416537'],
      ['Spiga','Basil pesto','#345734','#c49a40'],['Nana','Almond butter','#dfad54','#84432b']
    ],
    [
      ['BLAZE','Hot sauce','#872b1c','#e47618'],['Rosso','Tomato ketchup','#942423','#1b5935'],
      ['Stanton','Deli mustard','#e3aa2e','#782427'],['Sabor','Salsa verde','#365733','#b33222'],
      ['Poppy','Shampoo','#627991','#22365d'],['CLEAR','Dish liquid','#0b666f','#289eb2'],
      ['Zinnia','Hand wash','#643452','#c47372'],['BARE','Conditioner','#cec7a3','#407373']
    ],
    [
      ['Hudson','Whole milk','#ecdcb3','#96282b'],['Hudson','Low fat milk','#e7decb','#1d5680'],
      ['Soleil','Orange juice','#e09e20','#c24827'],['Orchard','Apple nectar','#508047','#a33225'],
      ['BRISTLE','Scouring pads','#24503c','#ce8033'],['Bright','Laundry powder','#27638f','#b32428'],
      ['IVY','Bath soap','#327266','#af8a47'],['Evergreen','Tissues','#9e5063','#773449']
    ],
    [
      ['MALT','Dark cocoa','#542d21','#ba754f'],['Stix','Caramel','#164779','#a72d1d'],
      ['NOUGAT','Hazelnut','#982814','#bb871f'],['Spritz','Lemon drops','#d49822','#457735'],
      ['Pepper','Fresh mint','#14634c','#76aab3'],['COVE','Almond joy','#204573','#5c899c'],
      ['FUDGE','Cocoa wafer','#672c20','#af3130'],['RUSH','Energy bar','#74282a','#ddb24d']
    ]
  ]
  const prices=['1.29','1.49','1.99','2.29','2.49','2.79','2.99','3.49','3.79','3.99','4.29','4.49','4.79','4.99','5.49','5.99']
  const typefaces=['900 80px sans-serif','italic bold 80px serif','italic 900 80px sans-serif','bold 80px serif']

  function artwork(c){
    let r=generator(7353)
    function box(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
    function oval(x,y,w,h,col,a=0){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill()
    }
    function curve(shape,col){
      c.fillStyle=col;c.fill(new Path2D(shape))
    }
    function gradient(x,y,w,h,stops){
      const g=c.createLinearGradient(x,y,x+w,y+h)
      for(const [at,color] of stops)g.addColorStop(at,color)
      return g
    }
    function print(text,x,y,w,h,col=paper,face=0,stroke){
      c.save()
      c.textAlign='center';c.font=typefaces[face]
      c.translate(x,y);c.scale(w/c.measureText(text).width,h/58)
      if(stroke){c.lineJoin='round';c.lineWidth=6;c.strokeStyle=stroke;c.strokeText(text,0,1)}
      c.fillStyle=col;c.fillText(text,0,0)
      c.restore()
    }
    function barcode(x,y,w,h){
      box(x,y,w,h,'#eedec2')
      let v=x+4
      while(v<x+w-5){
        const size=r()<.38?3:1.2
        box(v,y+2,size,h-5,ink)
        v+=size+(r()<.23?2.8:1.25)
      }
    }
    function crop(x,y,w,h,work){
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
      c.translate(x,y);c.scale(w/256,h/320)
      work()
      c.restore()
    }
    // Chips are drawn as ridged slices with paprika specks and browned rims.
    function crisp(x,y,spicy){
      c.save();c.translate(x,y);c.rotate(r()*1.6-.8)
      oval(0,4,39,18,'#543116')
      oval(1,0,39,18,gradient(-16,-18,20,38,[[0,'#fff1ac'],[.45,spicy?'#f8a330':'#f7c459'],[1,spicy?'#9d3410':'#b16c2b']]))
      for(let j=-3;j<=3;j++){
        let t=15-j*j*.84
        box(j*9,-t,2,t*2,'rgba(255,237,152,.35)')
      }
      for(let j=0;j<30;j++)box(58*r()-29,18*r()-9,1+r(),1+r(),'rgba(85,32,5,.54)')
      c.restore()
    }
    function fruit(x,y,color,kind){
      c.save();c.translate(x,y);c.rotate((r()-.5)*.7)
      const g=c.createRadialGradient(-9,-14,2,4,7,39)
      g.addColorStop(0,'#fff299');g.addColorStop(.31,color);g.addColorStop(1,'#5c2313')
      oval(1,5,32,30,'#38160b55');oval(0,1,32,29,g)
      if(kind===0){
        for(let i=0;i<9;i++){
          c.rotate(TAU/9)
          curve('M0 0L-10 -22Q0 -27 10 -22Z','#fff3b07f')
        }
      }
      oval(-6,-26,18,6,'#26421c',-.7);oval(13,-23,18,6,'#517630',.4)
      oval(-14,-11,7,2,'#fffbd892',-.63)
      c.restore()
    }
    function reversePrint(i){
      if(i>=6){
        box(0,0,256,320,'#e7dec8')
        box(17,13,222,36,'#38251b')
        print('USE & CARE',128,41,152,20)
        print('STORE IN A COOL, DRY PLACE',128,76,190,12,ink)
        print('Avoid contact with eyes.',128,94,183,11,ink,3)
        for(let j=0;j<6;j++)for(let l=0;l<16;l++)box(22+l*13,102+j*10,3+9*r(),4,'#5e5442')
        curve('M128 163L92 215H164Z','#b2441c')
        print('!',128,207,8,26,paper)
        print('KEEP OUT OF REACH OF CHILDREN',128,231,212,12,ink)
        barcode(16,248,129,48)
        print('7  14365  10486  0',81,307,117,9,ink)
        print('NEW YORK',197,268,74,13,ink);print('NY 10002',197,285,68,10,ink)
        return
      }
      box(0,0,256,320,'#e0d5be');box(12,10,232,185,ink);box(15,13,226,179,'#efe4ce')
      print('Nutrition Facts',128,38,214,21,ink)
      print('Amount per serving',82,55,121,9,ink)
      box(21,61,214,9,ink)
      print('Calories',71,89,96,15,ink);print(String(75+15*i),214,89,35,15,ink)
      const names=['Total Fat','Sodium','Carbohydrate','Protein','Vitamin D','Calcium']
      for(let j=0;j<6;j++){
        let y=95+j*16
        box(21,y,213,1,ink)
        print(names[j],76,y+12,103,9,ink);print((i+j*3)%13+'%',216,y+12,28,9,ink)
      }
      print('INGREDIENTS',66,210,93,10,ink)
      for(let j=0;j<5;j++)for(let l=0;l<17;l++)box(16+l*13,214+j*6,3+9*r(),3,'#5e5442')
      barcode(15,248,137,49)
      print('7  18531  10'+(664+i)+'  1',84,308,122,9,ink)
      print('BEST BY',201,259,68,10,ink);print('10.24.31',201,276,68,11,ink)
      print('LOT  29'+(50+i),201,296,69,9,ink)
    }
    for(let row=0;row<7;row++)for(let i=0;i<8;i++){
      const [name,flavor,base,accent]=names[row][i]
      const dry=row===1,bag=row===0,can=row===2,wrap=row===6
      crop(i*256,rows[row],256,rows[row+1]-rows[row],()=>{
        box(0,0,256,320,base)
        // Vary the printing plates, label silhouettes and picture motifs.
        if(wrap){
          box(17,32,222,10,paper);box(17,277,222,10,paper)
          curve('M10 211L232 32L245 121L60 284Z',accent)
          print(name,129,191,196,135,paper,i%4,ink)
          print(flavor.toUpperCase(),128,257,100,40,paper)
          for(let n=0;n<4;n++)for(let x of [6+n*3,250-n*3])box(x,0,1,320,'#1b0b0661')
          return
        }
        box(0,0,256,320,gradient(12,10,158,287,[[0,'#fff8be33'],[.6,'#7c472700'],[1,'#150c0475']]))
        if(bag||dry){
          const rays=10+2*i
          for(let j=0;j<rays;j++){
            c.save();c.translate(131,184);c.rotate(j*TAU/rays)
            curve('M0 0L-27 -227L17 -223Z','#ffdb651c');c.restore()
          }
          print(dry?'S I N C E   1 9 3 9':'N E W   Y O R K   C I T Y',128,36,129,10)
          if(dry){
            oval(126,209,95,47,'#743214')
            oval(126,203,93,46,'#f0dda7')
            oval(126,198,85,37,'#572a13')
            for(let j=0;j<63;j++){
              const a=TAU*r(),d=Math.sqrt(r()),x=125+Math.cos(a)*d*75,y=196+Math.sin(a)*d*32
              const long=i===4||i===5
              oval(x,y,long?18:8,6,'#713813',a)
              oval(x,y-1,long?17:7,5,i===2?'#b5733f':i===3&&j%3===1?'#c4462a':'#efb949',a)
              if(!long)oval(x,y-1,3,2,'#8e4a28',a)
            }
          }else{
            for(let j=0;j<8;j++)crisp(58+(j%3)*56+r()*24,169+32*Math.floor(j/3)+r()*10,i%3===1)
            oval(205,152,22,22,paper);oval(205,152,19,19,'#ce4824')
            print('NY',205,158,29,16,paper)
          }
          c.save();c.translate(128,100);c.rotate(bag?-.12:.014)
          if(i%3===0){
            oval(0,0,115,52,paper);oval(0,0,111,48,accent)
          }else if(i%3===1){
            curve('M-121 -43Q-12 -63 118 -37L110 50Q0 24 -116 49Z',accent)
            curve('M-121 -43Q-12 -63 118 -37L118 -32Q0 -57 -121 -37Z',paper)
          }else{
            curve('M-117 -12L-86 -36L-64 -29L-27 -54L26 -32L73 -57L88 -23L120 -14L105 36L77 25L41 55L-8 30L-65 46L-83 26L-117 31Z',accent)
          }
          print(name,1,21,190,i===0?33:47,'#431507',i%4,'#431507')
          print(name,0,17,190,i===0?33:47,'#fff4c4',i%4,ink)
          c.restore()
          box(9,256,238,27,accent)
          print(flavor.toUpperCase(),128,276,154,14,paper,0,'#421a0e')
          print(dry?'NET WT 12 OZ  (340 g)':'NET WT 2.5 OZ  (70 g)',128,297,106,8)
        }else{
          const pale=row===5&&i<2||can&&i===5||row===4&&i===7
          const fg=pale?accent:paper
          if(can){
            if(i%2===1){
              curve('M-16 97L0 51Q134 1 245 44L266 81V259Q120 202 -1 275Z',accent)
              curve('M-12 264Q142 188 271 243V255Q133 201 -5 279Z',paper)
            }else{
              oval(127,144,132,125,accent)
              for(let j=0;j<38;j++)oval(239*r()+8,293*r()+8,r()*3,3,'#fffed740')
            }
            c.save();c.translate(127,117);c.rotate(i%2?.06:-.17)
            print(name,0,28,205,56,paper,(i+1)%4,ink)
            c.restore()
            print(flavor.toUpperCase(),128,191,142,16,paper,0,ink)
            if(i===5||i===6)curve('M45 249L105 195L138 218L167 188L218 245L163 211L136 237L103 216Z','#e0f9ff')
            else if(i!==4)fruit(129,246,i===0?'#e38a1c':i===1?'#75a936':'#bb251a',i<2?0:1)
            else print('48 HOUR BREW',128,244,142,13)
            print('12 FL OZ   ·   355 ml',128,297,126,11,fg)
          }else{
            box(8,9,240,6,fg);box(8,305,240,6,fg)
            print(row>=4&&i>=4?'DAILY ESSENTIALS':row===5?'SHELF STABLE':'M A N H A T T A N',128,41,147,12,fg)
            if(i%2===0){
              oval(128,111,118,57,accent)
              oval(128,111,113,53,paper)
              print(name,128,130,179,43,pale?accent:base,i%4,ink)
            }else{
              curve('M-12 45Q126 77 261 51L270 154Q134 181 -17 140Z',accent)
              print(name,128,130,196,52,paper,i%4,ink)
            }
            if(row===4&&i>=4||row===5&&i>3){
              for(let j=0;j<8;j++)oval(128+23*Math.sin(j*.78),204+23*Math.cos(j*.78),8,20,'#fcf1c8a9',-j*.78)
            }else if(row===5&&i<2){
              box(0,179,256,56,accent)
              print(i===0?'3.25%':'1%',128,225,119,35,paper)
            }else if(row===3&&i===3){
              oval(128,204,64,24,paper);oval(93,202,5,5,ink);curve('M173 207L222 177L217 231Z',paper)
            }else if(row===3&&(i===1||i===2||i===7)){
              oval(128,209,62,31,paper)
              for(let j=0;j<31;j++){
                const a=TAU*r(),d=Math.sqrt(r()),x=128+44*d*Math.cos(a),y=208+22*d*Math.sin(a)
                oval(x,y,12,9,i===1?'#b05f16':i===2?'#231116':'#87390d',a)
                oval(x-1,y-1,10,7,i===1?'#fbc32d':i===2?'#4d2920':'#d6842a',a)
                oval(x-4,y-3,3,1.5,'#ffe7bbac',a)
              }
            }else if(row===3&&(i===4||i===6)){
              for(let j=0;j<4;j++){
                const x=79+j*31,a=-.51+j*.37
                oval(x,204,16,34,'#25301c',a)
                oval(x-1,202,13,31,'#8f9e37',a)
                oval(x-5,198,3,18,'#d6d16c',a)
              }
            }else if(row===4&&(i===0||i===3)){
              curve('M66 231Q98 225 129 186C161 157 195 194 166 213Q124 234 66 231Z',i===0?'#e44118':'#acc749')
              curve('M87 226Q105 222 135 186L149 184Q119 216 87 226Z','#fff19b97')
              curve('M152 177L178 179L194 162L200 169L181 186L175 204Z','#bfd47d')
            }else if(row===4&&i===2){
              oval(128,206,64,32,'#b54522',-.12)
              print('NY',128,224,63,35,paper,1)
            }else{
              fruit(107,208,accent,1)
              fruit(147,202,i===1?'#e5b93c':i===6?'#768937':'#be4224',row===5?0:1)
            }
            print(flavor.toUpperCase(),128,269,179,21,fg)
            const quantity=row===5&&i>3?['6 PADS','1 LB  (454 g)','4 BARS','80 SHEETS'][i-4]
              :row===5?'32 FL OZ  (946 ml)':row===4?'8 FL OZ  (237 ml)':'NET WT 14 OZ  (397 g)'
            print(quantity,128,294,146,11,fg)
          }
        }
        // Kinney Foods' own cheaper paper sleeves. Two-colour printing,
        // vintage sale medallions and a separate hand-stamped lot number.
        if(row===1&&(i===4||i===5)){
          for(const x of [6,245])for(let y=16;y<285;y+=15){
            box(x,y,5,5,'#fff1c0');box(x,y+6,5,5,'#ffffff77')
          }
          oval(196,220,30,30,'#f5d08a')
          oval(196,220,26,26,'#ae4524')
          print('N° '+(i===4?25:14),196,226,40,12,paper,3)
        }
        if(row===4&&i>3){
          for(let j=0;j<17;j++){
            const x=21+(j*37)%208,y=158+j*5
            const d=2+j%6
            oval(x,y,d,d,'#cceeff3a')
            oval(x-d*.4,y-d*.45,d*.28,d*.21,'#fffefaac')
          }
        }
        if(row===3||can){
          // Thin streaks descending from a rusted double seam.
          for(let j=0;j<44;j++){
            const x=(83*j+i*13)%255
            box(x,311-(j%7)**2*.38,2+j%6,24,'#63280c28')
            box(x,0,1+j%5,3+j%13,'#23120721')
          }
        }
        // Rolled wrapper edges, hand-folded bag seals, shelf wear and print nicks.
        box(0,0,256,320,gradient(0,0,256,0,[[0,'#1e110b83'],[.08,'#10080311'],[.18,'#fff4c629'],[.32,'#ffffff00'],[.85,'#00000000'],[1,'#23170e85']]))
        if(bag){
          for(let j=0;j<48;j++){
            const x=r()*256,y=j%2?0:320
            c.save();c.translate(x,y);c.rotate((r()-.5)*.86)
            if(y)c.scale(1,-1)
            const t=24+r()*68
            c.beginPath();c.moveTo(0,0);c.lineTo(5+r()*9,0);c.lineTo(2,t);c.closePath()
            c.fillStyle=j%3===0?'#140b0838':'#fff7da2a';c.fill();c.restore()
          }
          for(let j=0;j<5;j++)for(let y of [4+j*3,316-j*3])box(0,y,256,1.4,'#2a16117d')
        }
        if(dry||row===5){
          // Fibre delamination starts at the corners and the glued seams.
          for(let x of [5,251]){
            box(x,0,1.2,320,'#fff1cb62')
            for(let j=0;j<33;j++)box(x+4*r()-2,r()*320,.6+r(),r()*14,'#c189616e')
          }
          for(let y of [4,315])box(0,y,256,2,'#3c230e72')
          for(let j=0;j<36;j++){
            const x=r()**2*65,y=r()**2*24
            box(j%2?x:247-x,314-y,2+r()*8,r()*3,'#dcc29683')
          }
        }
        for(let j=0;j<75;j++)box(r()*255,318*r(),.75+r(),2*r()+.4,j%2?'#ede4c865':'#37201137')
      })
    }

    for(let i=0;i<8;i++)crop(256*i,rows[7],256,248,()=>reversePrint(i))
    for(let i=0;i<16;i++)crop(128*i,rows[8],128,64,()=>{
      box(0,0,256,320,i%5?'#fff3c6':'#ffcf44')
      box(0,0,256,80,i%5?'#252226':'#b33218')
      print(i%5?'ORCHARD ST   •   DELI':'SPECIAL   •   SAVE',128,62,215,43,paper)
      barcode(12,110,74,126)
      print('$'+prices[i],168,234,135,116,ink)
      print('0 1122 '+(912+i)+'         EACH       NYC',125,286,220,32,ink)
    })
    for(let i=0;i<8;i++)crop(i*256,rows[9],256,104,()=>{
      box(0,0,256,320,i===4?'#f3ebdf':'#e3e2d9')
      if(i<=2){
        for(let d of (i===1?[127]:[127,116,106,95])){
          oval(128,160,d,d*1.25,'#716e68')
          oval(128,162,d-3,d*1.25-4,'#fbf9ed')
          oval(128,160,d-6,d*1.25-7,'#c6c1b6')
        }
        if(i===0){
          oval(128,207,53,44,'#766e66');oval(128,207,49,41,'#96928a')
          oval(128,138,31,71,'#615f5b');oval(128,137,29,67,'#fffeee')
          oval(128,111,20,26,'#8a857d')
          oval(128,158,8,9,'#b4aba0')
        }
      }else if(i===4){
        // Glued paperboard ends with folded side flaps and date stamps.
        for(let t of [12,18,158,164,302])box(0,t,256,3,'#3b210942')
        curve('M0 8L66 157L0 309ZM256 8L190 157L256 309Z','#42281730')
        print('OPEN HERE',128,142,78,22,'#4e3827')
        print('10.24.31    B042 L',139,209,96,18,'#59412a')
        for(let j=0;j<200;j++)box(r()*256,r()*319,.6+r(),r()*5,'#68432035')
      }else{
        const g=gradient(0,0,256,0,[[0,'#999794'],[.12,'#dad7cb'],[.19,'#fff'],[.25,'#dddcd9'],[.77,'#c4c3c0'],[.9,'#fefeff'],[1,'#b7b3b3']])
        box(0,0,256,320,g)
        if(i===3||i===5)for(let x=0;x<256;x+=6)box(x,0,1.5,320,'#3224144a')
        if(i===6)for(let y of [16,32,48,296])box(0,y,256,6,'#38302a54')
      }
    })
  }


  const sheet=createCanvas(2048,2048),ctx=sheet.getContext('2d')
  artwork(ctx)
  const pixels=ctx.getImageData(0,0,2048,2048),rgba=pixels.data
  const rnd=generator(61398)
  const grain=Float32Array.from({length:65536},()=>rnd()-.5)
  function noise2(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y)
    const k=(i+256*j)&65535
    return (1-y)*((1-x)*grain[k]+x*grain[(k+1)&65535])+y*((1-x)*grain[(k+256)&65535]+x*grain[(k+257)&65535])
  }
  const clamp=t=>Math.max(0,Math.min(1,t))
  for(let row=0;row<10;row++){
    const h=rows[row+1]-rows[row],w=row===8?128:256
    const foil=row===0||row===6,card=row===1||row===5||row===7
    for(let y=0;y<h;y++)for(let x=0;x<2048;x++){
      const u=x%w,v=Math.min(y,h-1-y),rim=Math.min(v,u,w-1-u)
      const i=4*((y+rows[row])*2048+x)
      // Overprinted screens, small spots of ink starvation and split fibres.
      const fibre=noise2(x*.25,y*.47)
      const mottled=noise2(x*.09,y*.11)+noise2(x*.31,y*.17)*.48
      const weave=Math.sin((x+y*.25)*2.1)*Math.sin((y-x*.25)*2.1)
      let value=1+fibre*.035+mottled*.055
      let glint=weave*4+(rnd()-.5)*8
      if(foil){
        // Fan-shaped folds converge at seal crimps, while the print
        // flattens out around the inflated belly of the packet.
        const b=Math.min(u,w-u)
        const tension=.11+.73*clamp(1-v/110)+.36*clamp(1-b/64)
        const t=x+.18*v*Math.sin(.048*x)+11*noise2(.028*x,.024*y)
        const wrinkle=noise2(t*.22,v*.044)+.6*noise2(t*.59,v*.11)
        const facet=Math.cos(.24*t+.061*v)
        value+=tension*(.47*wrinkle-.09*facet)
        glint+=tension*165*clamp(.85*wrinkle+.52*facet-.2)**2
        if(v<17)value*=.82+.14*Math.sin(x*2.4)
      }else if(card){
        const tide=clamp((y-h+18+mottled*21)/20)
        value-=.23*tide
        const rub=clamp((8-rim)*.17+.64*mottled)
        glint+=rub*41
        if(rub>.86)glint+=37
        if(u<15||u>w-16)value*=.87+.07*Math.sin(x*2.3)
      }else if(row===2||row===3){
        // Ring stains beginning at the underside of a can, and rust
        // dragged down the sleeve from the lid.
        const drip=noise2(.225*x,.024*y)*.5+noise2(.035*x,.091*y)*.38
        const oxide=clamp(1.2-v*.05+drip*3.5-fibre*.44)
        if(v<7)glint+=19*(1+Math.cos(v*.84))
        value-=.36*oxide
        rgba[i+2]*=1-.28*oxide
      }
      for(let j=0;j<3;j++)rgba[i+j]=rgba[i+j]*value+glint
    }
  }
  ctx.putImageData(pixels,0,0)
  fs.writeFileSync(__dirname+'/../dist/assets/goods.webp',sheet.toBuffer('image/webp',61))
}
retail()
