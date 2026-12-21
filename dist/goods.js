import * as T from 'three'

// All shops draw from one print run. RGB artwork, two small linear surface
// maps and a mesh cache are shared across every cabinet, gondola and loose item.
// Shelf stocking never consumes the building generator's random sequence.
const TAU=Math.PI*2, paper='#fff0c8', ink='#261d18'
const installations=new WeakMap()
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

// Roughness, metalness and micro-normal response follow substrate boundaries
// across the atlas. Small dents in foil, paper grain and ribbed caps have
// different profiles even on adjacent labels.
function makeMaterial(k){
  const mat=k.canvas(2048,2048,artwork,{roughness:1,metalness:1})
  const N=512,surface=new Uint8Array(N*N*4),normal=new Uint8Array(surface.length)
  const random=generator(313)
  const roughness=[99,191,79,114,112,160,88,154,202,76,92,87,119,180,92,49,65]
  const metalness=[35,0,70,10,0,0,12,0,0,171,117,147,0,0,139,0,15]
  for(let y=0;y<N;y++){
    const row=rows.findIndex(v=>v>2046-y*4)-1
    for(let x=0;x<N;x++){
      const i=(y*N+x)*4,t=x>>6
      const substrate=row===9?row+t:row
      const grain=random()-.5
      surface[i]=surface[i+3]=255
      surface[i+1]=roughness[substrate]+grain*28;surface[i+2]=metalness[substrate]
      let dx=0,dy=0
      if(row===0||row===6){
        const crease=x*.71+y*.19+2*Math.sin(x*.58+y*.7)
        dx=18*Math.sin(crease);dy=12*Math.cos(crease+.18*y)
        // Heat-sealed ends scatter the foil highlights across the crimp.
        const v=(2046-4*y-rows[row])/(rows[row+1]-rows[row])
        const edge=Math.max(0,1-Math.min(v,1-v)*8)
        dx+=edge*33*Math.sin(2.65*x)
        dy+=edge*21*Math.cos(2.2*y)
        surface[i+1]+=edge*58
      }else if(row===9&&(t===0||t===2)){
        // Stamped lid channels follow the elliptical artwork cell, which
        // expands to a circle at the top of each can.
        const u=(x%64-31.5)/32,v=(y-12.5)/13,r=Math.hypot(u,v)
        const rib=Math.sin((r-.74)*72)*Math.min(1,Math.max(0,(r-.66)*18))
        dx=47*rib*u;dy=47*rib*v
        surface[i+1]+=rib*28
      }else if(row===9&&t===3)dx=44*Math.cos(x*2.8)
      else if(row===9&&t===6){
        // Blow-mould seam, reinforcing rings and subtle waviness of PET.
        const u=x%64,v=y/26
        dx=11*Math.sin(u*.63)+29*Math.exp(-((u-5)**2)*.54)
        dy=31*Math.cos(v*23)*Math.max(0,1-v*2.3)+7*Math.sin(v*9+u*.39)
        surface[i+1]=62+grain*41
      }
      else if(row===3||row===2){
        // Double seams on food tins and the rolled lip of the drink cans.
        const f=(2046-4*y-rows[row])/(rows[row+1]-rows[row])
        const seam=Math.max(0,1-Math.min(f,1-f)*12)
        dy=seam*33*Math.sin(f*81)+3*Math.sin(f*67)
        surface[i+1]-=seam*29
        surface[i+2]+=seam*63
      }else if(row===1||row===5){
        const edge=Math.min(x%64,63-x%64)
        if(edge<4)dx=(x%64<32?-1:1)*(4-edge)*5
        surface[i+1]=Math.min(249,surface[i+1]+18*(1-edge/32))
      }
      normal[i]=128+dx+grain*9
      normal[i+1]=128+dy+(random()-.5)*8
      normal[i+2]=normal[i+3]=255
    }
  }
  // Stipple condensation in the existing linear maps. The glass shoulders,
  // foil and keyline of each upper drink label pick up the same point lights.
  for(const [row,left,right] of [[2,0,512],[9,384,448]]){
    const y0=(2048-rows[row+1])/4,y1=(2048-rows[row])/4
    const count=row===2?470:21
    for(let n=0;n<count;n++){
      const a=left+2+Math.floor(random()*(right-left-4)),b=y0+2+Math.floor(random()*(y1-y0-4))
      for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
        if(x*x+y*y>1)continue
        const i=((b+y)*N+a+x)*4
        normal[i]=128+x*34;normal[i+1]=128+y*41
        surface[i+1]=38
      }
    }
  }
  function texture(data){
    const map=new T.DataTexture(data,N,N)
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter;map.needsUpdate=true
    return map
  }
  mat.roughnessMap=mat.metalnessMap=texture(surface)
  mat.normalMap=texture(normal)
  mat.name='Corner store • printed stock'
  return mat
}

function state(k){
  if(!installations.has(k))installations.set(k,{
    mat:makeMaterial(k),random:generator(491315),rack:-1,models:new Map()
  })
  return installations.get(k)
}

const sizes={
  chips:[.181,.263,.107],bar:[.128,.046,.032],
  cereal:[.163,.253,.068],carton:[.094,.225,.094],box:[.147,.216,.083],
  can:[.067,.131],bottle:[.084,.233],tin:[.087,.117],
  jar:[.096,.139],sauce:[.074,.231],soap:[.086,.222]
}
const white=0xffffff
function packageMesh(type,i,size,damage=false,rear=false){
  const [width,height,depth]=size
  const p=[],uv=[],colors=[],indices=[],seams=[],color=new T.Color()
  function vertex(point,[row,cell],u,v,tint=white){
    const w=row===8?128:256
    uv.push((cell*w+4+u*(w-8))/2048,1-(rows[row]+4+(1-v)*(rows[row+1]-rows[row]-8))/2048)
    color.set(tint)
    const shade=type==='price'?1:(.55+.45*Math.min(1,point[1]/.045))*(rear?.79:1)
    const damp=damage?1-Math.min(1,point[1]/.045):0
    colors.push(color.r*shade*(1-.3*damp),color.g*shade*(1-.5*damp),color.b*shade*(1-.62*damp))
    p.push(...point)
    return p.length/3-1
  }
  function connect(a,b,c,d){indices.push(a,b,c,c,d,a)}
  function quad(A,B,C,D,cell,tint){
    connect(vertex(A,cell,0,0,tint),vertex(B,cell,1,0,tint),vertex(C,cell,1,1,tint),vertex(D,cell,0,1,tint))
  }
  // All package origins rest flush on a solid shelf, basket or another
  // package. Skip the hidden base caps but keep the rims on every tin.
  const household=type==='soap'||type==='box'
  const x=width/2,z=depth/2,h=height,back=[7,household?6+(i&1):i%6],plain=[9,4]
  const fold=[9,7]
  if(type==='price'){
    quad([-x,-h/2,0],[x,-h/2,0],[x,h/2,0],[-x,h/2,0],[8,i])
  }else if(type==='chips'){
    // Pinched ends and pleated foil around a puffed, asymmetric chamber.
    const rng=generator(3265+i*33)
    for(let side of [1,-1]){
      const levels=[0,.051,.21,.54,.79,.945,1]
      for(let j=0;j<levels.length;j++)for(let l=0;l<=6;l++){
        const u=l/6,v=levels[j],a=Math.sin(Math.PI*u)
        const flex=a*Math.min(1,Math.sin(Math.PI*v)*2.6)
        const t=(2*u-1)*side,crush=damage?Math.max(0,v-.34):0
        // Seal lines bend as one across both faces. Keep the four long
        // edges welded even where the lower half collapses into a fold.
        const seal=(j===0||j===6)?Math.sin(t*7.4+i):0
        const point=[
          x*t*(1-.127*Math.sin(Math.PI*v))+.007*Math.sin(v*6+i)+crush*.015,
          v*h+flex*(rng()-.5)*.013-crush*(.084+.044*t)+(j===6?.003*seal:0),
          z*side*flex*(.84+.24*rng())+.007*Math.sin(t*4+i)+.009*Math.sin(v*7+i)-.081*crush+.004*seal
        ]
        const n=vertex(point,side===1?[0,i]:back,u,v)
        if(l&&j)connect(n-8,n-7,n,n-1)
      }
    }
  }else if(type==='bar'){
    const b=x-.013,label=[6,i],tint=names[6][i][2]
    const A=[-b,0,z],B=[b,0,z],C=[b,0,-z],D=[-b,0,-z]
    const E=[-b,h,z],F=[b,h,z],G=[b,h,-z],H=[-b,h,-z]
    quad(A,B,F,E,label);quad(C,D,H,G,back)
    quad(E,F,G,H,label)
    // Both crimped ends wrap down to a seam thinner than the bar.
    for(const side of [-1,1]){
      const [a,b,c,d]=side===1?[B,C,G,F]:[D,A,E,H]
      const lo=[side*x,.002,0],hi=[side*x,h-.002,0]
      quad(a,lo,hi,d,[9,5],tint);quad(lo,b,c,hi,[9,5],tint)
      for(const [u,v,w] of [[a,b,lo],[c,d,hi]])
        indices.push(vertex(u,fold,0,0,tint),vertex(v,fold,1,0,tint),vertex(w,fold,.5,1,tint))
    }
  }else if(depth){
    const row=type==='cereal'?1:5
    const carton=type==='carton',v=carton?h-.048:h
    const label=[row,i],tint=names[row][i][2]
    const A=[-x,0,z],B=[x,0,z],C=[x,0,-z],D=[-x,0,-z]
    const E=damage?[-x+.016,v-.043,z*.35]:[-x,v,z],F=[x,v,z]
    const G=[x,v,-z],H=[-x,v,-z]
    quad(A,B,F,E,label);quad(B,C,G,F,back);quad(C,D,H,G,back)
    quad(D,A,E,H,fold,tint)
    if(carton){
      const M=[-x,h-.011,0],N=[x,h-.011,0],O=[-x,h,0],P=[x,h,0]
      quad(E,F,N,M,fold,tint);quad(G,H,M,N,fold,tint)
      quad(M,N,P,O,fold);quad(N,M,O,P,fold)
      for(let [a,b,c] of [[F,G,N],[H,E,M]])indices.push(vertex(a,fold,0,0),vertex(b,fold,1,0),vertex(c,fold,.5,1))
    }else if(damage){
      // Wet glue fails at the folded end. Leave the crushed flap open,
      // with a dark inner liner just below the rip.
      const L=[-x+.008,h-.014,z*.09],R=[x,h+.021,z*.24]
      const l=[-x,h+.016,-z*.26],r=[x,h+.011,-z*.29]
      quad(E,F,R,L,plain,tint)
      quad(G,H,l,r,fold,0xa98054)
      quad([-x,h-.048,z],[x,h-.048,z],[x,h-.048,-z],[-x,h-.048,-z],plain,0x362215)
    }else quad(E,F,G,H,plain,tint)
  }else{
    // Lower tessellation only deep in the second row. Profiles stay full
    // size so missing front stock reveals the right silhouettes.
    const n=rear?6:8
    function circle(y,r,a){
      const bend=damage?Math.max(0,1-y/h)*Math.max(0,Math.cos(a+i))**4:0
      return [r*Math.sin(a),y,r*Math.cos(a)*(1-.39*bend)*(type==='soap'?.71:1)]
    }
    function band(y,r,y2,r2,cell,tint,reverse=cell){
      const a=p.length/3
      seams.push(a,a+2*n+2,a+n,a+n+2)
      for(let half=0;half<2;half++)for(let j=0;j<=n/2;j++){
        const u=j*2/n,a=(half-.5+u)*Math.PI,face=half?reverse:cell
        const b=vertex(circle(y,r,a),face,u,0,tint)
        vertex(circle(y2,r2,a),face,u,1,tint)
        if(j)connect(b-2,b,b+1,b-1)
      }
    }
    function lid(y,r,slot,tint){
      let first
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const b=vertex(circle(y,r,a),[9,slot],.5+.5*Math.sin(a),.5-.5*Math.cos(a),tint)
        if(!j)first=b
        if(j>1)indices.push(first,b-1,b)
      }
    }
    const metal=[9,7],cap=[9,3],glass=[9,6],jar=type==='jar'
    if(type==='can'||type==='tin'){
      const drink=type==='can',r=drink?x*.84:x*.97
      // A straight-sided tin rests flush on its folded seam. Its lower
      // ring is in the label normal map. Reserve geometry for can waists.
      const raised=drink&&!rear
      if(raised)band(0,r,.005,x,metal)
      const t=h-(drink?.011:.005)
      band(raised?.005:0,x,t,x,[drink?2:3,i],white,back)
      band(t,x,h,r,metal)
      lid(h,r,drink?0:2)
    }else{
      const drink=type==='bottle',soap=type==='soap',row=jar?3:drink?2:4
      const fluid=drink?[0xe98a28,0x759247,0x5a2919,0x452215,0x744b28,0xc9e2ea,0x85a9b2,0xd06136][i]
        :jar?[0x6a622e,0x610f0d,0x43542c,0xb17039][i-4]:names[row][i][2]
      const top=jar?[0x8d3618,0xc4a95e,0x45472a,0x931916][i-4]:soap?0xf4e2cb:names[row][i][3]
      const ring=x*(jar?.93:soap?.64:drink?[.393,.399,.362,.334,.4,.393,.384,.448][i]:[.35,.64,.58,.43][i])
      const shoulder=h*(jar?.78:drink?[.63,.59,.55,.57,.65,.702,.65,.675][i]:soap?.74:[.54,.66,.6,.63][i])
      const pump=soap&&i===6
      const finish=h-(jar?.014:pump?.049:soap?.03:drink?.018:[.032,.029,.038,.021][i])
      const lower=h*(jar?.15:drink?.225:.094)
      const foot=x*(row===4&&i===2?.77:.89)
      band(0,foot,lower,x,glass,fluid)
      band(lower,x,shoulder,x,[row,i],white,back)
      if(jar||rear)band(shoulder,x,finish,ring,glass,fluid)
      else{
        const neck=finish-(soap?.009:drink?[.026,.032,.051,.057,.026,.021,.026,.018][i]:[.045,.012,.011,.029][i])
        const taper=shoulder+(neck-shoulder)*.27
        band(shoulder,x,taper,x*.965,glass,fluid)
        band(taper,x*.965,neck,ring*.89,glass,fluid)
        band(neck,ring*.89,finish,ring,glass,fluid)
      }
      if(pump){
        band(finish,ring,h-.034,ring,cap,top)
        lid(h-.034,ring,1,top)
        band(h-.034,.007,h-.011,.007,metal,top)
        const a=[-.052,h-.016,.008],b=[.014,h-.011,.008],c=[.014,h-.011,-.008],d=[-.052,h-.016,-.008]
        const A=[-.052,h-.006,.008],B=[.014,h,.008],C=[.014,h,-.008],D=[-.052,h-.006,-.008]
        quad(A,B,C,D,fold,top);quad(a,b,B,A,fold,top);quad(c,d,D,C,fold,top)
        quad(d,a,A,D,fold,top);quad(b,c,C,B,fold,top)
      }else if(type==='sauce'&&i===2){
        band(finish,ring,h-.025,ring,cap,top)
        band(h-.025,ring,h,.006,metal,top)
        lid(h,.006,1,top)
      }else{
        band(finish,ring,h,ring,cap,top)
        lid(h,ring,1,top)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  // A printed sleeve needs a UV split, but no crease in the cylinder.
  // Join only the two half-rings; the lip and shoulder remain sharp.
  if(seams.length){
    const normals=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
    for(let j=0;j<seams.length;j+=2)for(let t=0;t<2;t++){
      const x=seams[j]+t,y=seams[j+1]+t
      a.fromBufferAttribute(normals,x).add(b.fromBufferAttribute(normals,y)).normalize()
      normals.setXYZ(x,a.x,a.y,a.z);normals.setXYZ(y,a.x,a.y,a.z)
    }
  }
  return g
}

function put(k,key,make,x,y,z,yaw,roll=0,tint=white){
  const {mat,models}=state(k)
  if(!models.has(key))models.set(key,make())
  k.mesh(models.get(key),x,y,z,tint,mat,0,yaw,roll)
}

export function item(k,type,x,y,z,variant=0,yaw=0,scale=1,damage=false){
  stock(k,type,x,y,z,variant,yaw,scale,damage,false)
}
function stock(k,type,x,y,z,variant,yaw,scale,damage,rear){
  if(type==='soda')type='can'
  let i=variant&7
  if(type==='jar'||type==='soap'||type==='box')i|=4
  if(type==='tin'||type==='carton'||type==='sauce')i&=3
  const key=[type,i,scale,damage,rear].join('/')
  put(k,key,()=>packageMesh(type,i,sizes[type],damage,rear).scale(scale,scale,scale),
    x,y,z,yaw,0,damage?0xd8c6ac:Math.sin(x*45+z*19+y*9)>.41?0xf4e8d2:white)
}

export function price(k,x,y,z,i=0,w=.084,h=.038,roll=0){
  const slot=i&15
  put(k,'ticket/'+slot+'/'+w+'/'+h,()=>packageMesh('price',slot,[w,h]),x,y,z,0,roll)
}

// Sequence by door, bottom up. Each letter is a carton, digits are
// different drink labels. Empty slots expose the condenser and price rail.
const coldRows=[
  ['66 64',' 7722','2211 ','0033 ','00555','5  55'],
  ['A  BB','44 66','C CDD','11000','22 33','3 222'],
  ['2  33','77  7','55 55','0   1','C  CD','661 1']
]
export function coolerRow(k,left,y,bay,level,style){
  const r=generator(16953+bay*991+level*781+style*33287)
  const row=coldRows[(bay+style)%3][level]
  let first=true
  for(let n=0;n<5;n++){
    const code=row[n]
    if(code===' ')continue
    const carton=code>='A',i=carton?code.charCodeAt(0)-65:Number(code)
    const can=!carton&&(i===4||i===6)
    const type=carton?'carton':can?'can':'bottle'
    const scale=carton||can?1:[1.01,.96,1.08,1.12,1,1.125,1,.95][i]
    const x=left+.133+n*.118+(r()-.5)*.009
    const z=-.13-.207*r()**3
    const turned=r()<.105?Math.PI:0
    const angle=(r()-.5)*(carton?.18:.82)+turned
    stock(k,type,x,y,z,i,angle,scale,!level&&n===3,z<-.247)
    if(can&&r()<.46)stock(k,type,x,y+.131,z,i,r()-.5,1,false,false)
    k.shadow(x,y+.001,z,.157,.151,.5)
    if(first||row[n-1]!==code&&r()<.61){
      price(k,x,y-.017,-.028,carton?7:can?1:2+i%3,.092,.038,.03*(r()-.5))
      first=false
    }
  }
}
export function chips(k,x,y,z,i){
  const r=state(k).random
  const crushed=(i+Math.round(x*5))%4===1
  const yaw=(r()-.5)*.31
  // Different leans cast uneven shadows across the wire basket.
  const lean=crushed?-.203:-.036-Math.floor(r()*3)*.07
  const key='bag/'+i+'/'+lean
  put(k,key,()=>packageMesh('chips',i,sizes.chips,crushed)
    .rotateX(lean),x,y+.002,z,yaw)
  k.shadow(x,y,z,.205,.123,.47)
}
export function impulse(k,x,y,z,i){
  const r=state(k).random
  const type=['bar','can','jar','cereal','tin','bar','can','carton'][i&7]
  const scale={bar:.774,cereal:.60,carton:.69}[type]||1
  const n=type==='bar'?2+Math.floor(r()*3):1
  for(let j=0;j<n;j++)item(k,type,x,y+j*sizes[type][1]*scale,z,i+j,(r()-.5)*.195,scale)
  k.shadow(x,y,z,.137,.124,.5)
}

// Distinct runs for breakfast, staples, condiments, household and deli.
// A gap runs through consecutive facings as if the last stock was pulled
// forward, while products at the back are left further inside the cabinet.
const aisles=[
  ['carton','cereal','cereal','jar','cereal','box'],
  ['tin','jar','sauce','cereal','carton','tin'],
  ['box','soap','box','soap','box','box'],
  ['carton','can','bottle','carton','cereal','can'],
  ['cereal','tin','jar','sauce','cereal','carton']
]
const tickets={chips:2,cereal:10,box:8,carton:6,tin:0,sauce:3,soap:9,can:0,bottle:1,jar:8}
export function stockShelf(k,w,y,j,back=false){
  const s=state(k)
  if(!j)s.rack++
  // Restocking one shelf must not scramble another shop.
  const r=generator(235199+s.rack*31749+j*301)
  const tall=back&&w>3.7&&k.world(0,0,0).x<0
  const aisle=tall?['carton','cereal','tin','jar','box','tin']:aisles[s.rack%aisles.length]
  const type=aisle[j%aisle.length]
  const [width,height,d]=sizes[type],depth=d||width
  const bound=w*.49-.031,top=y+.0255
  const gap=d?.024:.018
  const count=Math.max(1,Math.floor((bound*2)/(width+gap)))
  const spacing=bound*2/count
  let start=0,i=Math.floor(r()*8)
  const sparse=r()<(tall?.17:back?.36:.18)
  while(start<count){
    const stop=Math.min(count,start+2+Math.floor(r()*(tall?2:4)))
    const scarcity=sparse?.45+r()*.43:tall?.15+r()*.27:back?.23+r()*.36:.08+r()*.25
    const retreat=r()**2*.094
    const tag=tickets[type]+(i&3)
    if(r()<.91)price(k,(start+stop)*.5*spacing-bound,y,.048,tag,.084,.038,(r()-.5)*.066)
    for(let l=start;l<stop;l++){
      if(r()<scarcity){
        // At the tall checkout rack a handful of dry goods survive
        // behind the missing front facings. The last family-size boxes
        // are turned sideways or left facing the wrong way.
        if(back&&w>3.7&&(l+2*j)%3!==0&&(type==='box'||type==='cereal')){
          const turn=l%3===0?Math.PI:Math.sin(l*4)*.17
          stock(k,type,(l+.5)*spacing-bound,top,-.228,i,turn,.97,j===1&&l%4===0,true)
        }
        continue
      }
      const x=(l+.5)*spacing-bound+(r()-.5)*gap*.45
      const z=-.5*depth-retreat-r()**3*.082
      const turn=r()<(sparse?.135:.052)?Math.PI:0
      const yaw=turn+(r()-.5)*(d?.255:1.24)
      const damage=d&&type!=='carton'?r()<(j===0?.36:.097):j===0&&(i+l)%6===1
      const scale=type==='box'?[.86,1.03,.71,.81][i&3]:type==='sauce'?[.84,1.09,.92,.81][i&3]:
        type==='bottle'?[.9,1.05,1.11,.96][i&3]:type==='tin'&&(i&3)===3?.85:1
      const tipped=(type==='tin'||type==='can')&&j<=2&&(l+i+j)%7===1
      if(tipped){
        const slot=type==='tin'?i&3:i
        put(k,'rolled/'+type+slot,()=>packageMesh(type,slot,sizes[type],true)
          .rotateY(Math.PI).rotateX(Math.PI/2).translate(0,width/2,-height/2),
          x,top,Math.max(-.182,z),yaw*.041)
      }else stock(k,type,x,top,z,i,yaw,scale,damage,z<-.182)
      k.shadow(x,top,z,width*1.58,depth*1.57,.5)
      const rear=z-depth*Math.max(1,scale)-.031
      if(!sparse&&rear-depth*.5>-.281&&r()<(back?.18:.32)){
        const turn=(r()-.5)*.15
        if(!tipped)stock(k,type,x,top,rear,i,turn,scale,false,true)
      }
      if(height<.14&&r()<(sparse?.08:.35)){
        const turn=(r()-.5)*1.62
        if(!tipped)item(k,type,x,top+height*scale,z,i,turn,scale)
      }
    }
    start=stop;i=(i+1+Math.floor(r()*3))%8
  }
}

export function basket(k,x,y,z,filled=true){
  const red=0x98281e,edge=0xb83a28,handle=0x342d26
  k.at(x,y,z,0,()=>{
    k.shadow(0,0,0,.591,.406,.66)
    k.box(0,.007,0,.369,.014,.234,red,'plain')
    for(let s of [-1,1]){
      for(let j=-7;j<=7;j++)k.beam([j*.025,.01,s*.111],[j*.028,.207,s*.134],.011,.011,red,'plain')
      for(let j=-4;j<=4;j++)k.beam([s*.18,.01,j*.025],[s*.203,.207,j*.03],.011,.011,red,'plain')
      for(let [h,w,d,b] of [[.024,.367,.233,.033],[.108,.392,.249,.014],[.204,.423,.279,.033]]){
        k.box(0,h,s*(d-.014)*.5,w,b,.014,h>.2?edge:red,'plain')
        k.box(s*(w-.014)*.5,h,0,.014,b,d,h>.2?edge:red,'plain')
      }
      k.box(0,.227,.126*s,.408,.014,.016,handle,'plain')
      for(let t of [-1,1]){
        k.box(s*.201,.227,t*.07,.017,.014,.121,handle,'plain')
        k.cyl(s*.201,.228,t*.016,.007,.016,0x625b4b,'metal',6)
      }
    }
    if(filled){
      item(k,'cereal',-.078,.014,-.063,2,-.12)
      item(k,'tin',-.111,.014,.045,0,.35)
      item(k,'carton',.109,.014,-.054,3,.14)
      item(k,'sauce',.03,.014,.054,2,.18)
      item(k,'jar',.124,.014,.057,6,-.26)
    }
  })
}
