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
  type(['ROSA','MARKET','BRIDGE','HUDSON'][i],246,95,282,58,col,'bold','DejaVu Serif')
  type(['WHOLE TOMATOES','DILL PICKLES','BLACK BEANS','DRY MILK'][i],245,132,268,24,col)
  type('↑  ↑',55,157,68,29,col)
  type('EAST RIVER DISTRIBUTING    NY 10002',245,160,279,15,col)
  rect(392,0,36,200,'#c5a77377');rect(390,0,2,200,'#79543e55')
  // Flutes and scuffed tape around the handling marks. The print sits
  // underneath the shipping label, the stretch tape runs over both.
  for(let j=0;j<17;j++){
    const y=noise()*200
    rect(3,y,508,noise()*2,'#704f242d')
  }
  rect(405,45,66,89,'#e2d7b8')
  rect(407,47,62,15,col)
  type('LES  •  '+(14+i),438,58,54,11,cream)
  type('ORCHARD',438,76,55,9,col)
  for(let x=411;x<462;x+=2+2*noise())rect(x,82,1+noise(),28,col)
  type('7342'+i+'-09',438,124,52,9,col)
  rect(449,0,24,200,'#ae835958')
  rect(449,0,2,200,'#f5dda34a')
  for(let j=0;j<6;j++)rect(450,noise()*193,22,noise()*4,'#95663e73')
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
      ['Pepper','Fresh mint','#14634c','#76aab3'],['COVE','Sea salt almond','#204573','#5c899c'],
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
    // Print plates are authored in a 256 x 320 frame. The can sleeves
    // wrap a half-turn, so their logotypes occupy a smaller central arc.
    function line(x,y,w,color=paper,h=2){box(x-w/2,y,w,h,color)}
    function rays(x,y,count,col){
      c.save();c.translate(x,y)
      for(let i=0;i<count;i++){
        c.rotate(TAU/count)
        curve('M0 0L-25 -374L30 -374Z',col)
      }
      c.restore()
    }
    function emblem(x,y,d,body,code,fg=paper){
      oval(x+1,y+2,d,d,'#260d095c');oval(x,y,d,d,fg)
      oval(x,y,d-1.5,d-1.5,body)
      oval(x,y,d-4,d-4,fg);oval(x,y,d-5,d-5,body)
      print(code,x,y+.2*d,1.43*d,.46*d,fg,0)
    }
    function title(name,x,y,w,h,face,angle,color=paper,key=ink){
      c.save();c.translate(x,y);c.rotate(angle)
      print(name,2,4,w,h,key,face,key)
      print(name,0,0,w,h,color,face,key)
      c.restore()
    }
    function skyline(y,height,col){
      for(let x=-3;x<263;){
        const w=8+r()*15,h=(.22+r()*.78)*height
        box(x,y-h,w,h,col)
        if(r()<.5){
          box(x+w*.2,y-h-4,w*.6,6,col)
          box(x+w*.36,y-h-8,1,7,col)
        }
        for(let j=0;j<4;j++)if(h>5*j+7)box(x+4,y-h+3+5*j,w*.38,1.6,'#ffe6aa34')
        x+=w-.5
      }
    }
    function patina(x,y,w,h,light,dark,count=30){
      for(let n=0;n<count;n++){
        const a=r()*TAU,d=Math.sqrt(r())
        const u=x+Math.cos(a)*d*w,v=y+Math.sin(a)*d*h,t=.5+1.3*r()
        oval(u,v,t,.65*t,dark,a)
        oval(u,v+.8,t,.44*t,light,a)
      }
    }
    function crisp(x,y,i,index){
      const tortilla=i===1||i===3,spicy=tortilla||i===2||i===6||i===7
      c.save();c.translate(x,y);c.rotate((r()-.5)*1.66)
      const scale=.72+r()*.34
      c.scale(scale,scale*(.78+r()*.45))
      // Blistered tortilla wedges and saddle-shaped potato chips. A
      // darker curled lip catches the reflected gold from the next chip.
      const shape=new Path2D(tortilla?
        'M-45 18Q-23 -9 -8 -32Q-4 -37 5 -28Q21 -13 42 10Q51 18 38 19Q20 23 -38 24Q-46 24 -45 18Z':
        index%2?'M-46 -12Q-39 -26 -16 -23C17 -18 5 -5 42 -9C55 1 28 26 2 23Q-36 19 -46 -12Z':
          'M-39 -13C-21 -25 -3 -19 12 -17Q32 -13 48 -25Q44 1 24 15C-6 32 -43 21 -44 5Q-45 -7 -39 -13')
      c.fillStyle='#3415048a';c.translate(1,5);c.fill(shape);c.translate(-1,-5)
      const g=gradient(-19,-21,19,48,[[0,'#fff2b1'],[.2,spicy?'#ffb941':'#ffe397'],[.66,spicy?'#dd5f0f':'#e9a92d'],[1,spicy?'#842709':'#995014']])
      c.fillStyle=g;c.strokeStyle='#98431b';c.lineWidth=2.7;c.stroke(shape);c.fill(shape)
      c.clip(shape)
      if(i===0||i===2||i===5)for(let t=-53;t<52;t+=7){
        c.save();c.translate(t,0)
        curve('M-2 -26 Q-5 0 1 30 L3 30 Q-2 1 0 -26Z','#89410a66')
        curve('M-5 -26 Q-8 0 -2 30 L0 30 Q-5 1 -3 -26Z','#fff4b87d')
        c.restore()
      }
      patina(0,0,48,32,'#ffe498a1',spicy?'#701b07b0':i===5?'#556616bf':'#99580db0',173)
      c.lineWidth=5;c.strokeStyle='#fff38f94';c.stroke(shape)
      if(!tortilla)curve('M-46 -16Q-22 8 -8 -1Q23 -10 42 -15Q27 -4 11 -3Q-5 2 -24 1Z','#ffef9497')
      c.restore()
    }
    function chipBag(i,name,flavor,base,accent){
      if(i===0||i===3||i===7)rays(128,174,22,'#ffde7b27')
      if(i===0||i===4)skyline(169,63,'#100d1d92')
      if(i===6||i===5)for(let j=0;j<17;j++)box(j*16,0,7,320,'#fff7c22e')
      if(i===1||i===7)curve('M-4 112 Q76 8 258 78L256 104Q96 39 -4 196Z',accent)
      if(i===3){
        for(let j=0;j<10;j++)for(const y of [30,279]){
          c.save();c.translate(j*28,y);curve('M0 0L13 -8L26 0L13 8Z','#df521e');c.restore()
        }
      }else print(['CONEY ISLAND • N.Y.','STONE GROUND','BROOKLYN  •  1987','','SMALL BATCH','SINCE 1966','HAND COOKED','FIRE ROASTED'][i],128,37,145,11)
      if(i===0||i===6){
        oval(128,96,113,50,paper,-.095)
        oval(128,96,110,47,accent,-.095)
      }
      if(i===2||i===7){
        curve('M11 47L75 64L98 39L131 65L207 34L182 72L238 59L211 99L241 127L181 119L164 158L116 128L44 154L58 122L12 120L31 89Z',accent)
      }
      if(i===5)curve('M0 52Q84 81 268 39L261 125Q63 164 0 133Z',accent)
      title(name,126,i===3?113:110,195,[32,51,58,47,60,44,41,46][i],i%4,[-.11,-.17,-.21,.04,-.036,-.12,-.08,-.2][i])
      print(i===1||i===3?'TORTILLA CHIPS':'POTATO CHIPS',128,140,101,10,paper,0,ink)
      for(let j=0;j<10;j++)crisp(51+j%4*49+r()*22,168+Math.floor(j/4)*30+r()*11,i,j)
      emblem(i%2?48:205,i%3===0?164:221,22,i===2?'#2c1f21':'#9c2419',i===7?'HOT':i%2?'NY':'99¢')
      c.save();c.translate(128,266);c.rotate((i%3-1)*.052)
      box(-135,-17,270,34,accent)
      line(0,-17,260);line(0,16,260)
      print(flavor.toUpperCase(),0,8,174,19,paper,0,'#492517')
      c.restore()
      print('NET WT 2.5 OZ  (70 g)',128,298,122,9)
    }
    function breakfast(i,name,flavor,base,accent){
      const pasta=i===4||i===5
      if(!pasta){
        if(i===0||i===3||i===7)rays(181,238,28,'#ffd56528')
        if(i===1||i===7)curve('M-10 11Q68 61 261 31L248 103Q70 160 -6 101Z',accent)
        if(i===6)curve('M-7 0H260V157Q148 129 -4 169Z','#fcdda0')
        print(['GOOD GRAIN CO.','CLOVER FARM','EAST RIVER MILLS','GALAXY FOODS','','','STONE GROUND','CLOVER FARM'][i],128,27,138,11,i===6?base:paper)
        title(name,124,89,208,i===2?45:54,i%4,i===3?-.197:-.064,i===6?base:paper,i===6?'#fff9d5':ink)
        print(flavor.toUpperCase(),128,126,152,14,i===6?base:paper,0,i===6?'#fff9d5':ink)
        oval(130,236,103,54,'#24110f70')
        const china=gradient(42,166,177,69,[[0,'#ad8d71'],[.36,'#fff3db'],[.7,'#e0b482'],[1,'#ae7347']])
        curve('M27 201Q46 281 121 282Q213 283 229 203Z',china)
        oval(128,204,101,52,paper);oval(128,203,95,46,'#9f7e60');oval(128,209,90,41,'#f6e9ca')
        const pieces=[]
        for(let j=0;j<110;j++){
          const a=TAU*r(),d=Math.sqrt(r())
          pieces.push([128+78*Math.cos(a)*d,198+38*Math.sin(a)*d])
        }
        for(const [x,y] of pieces.sort((a,b)=>a[1]-b[1])){
          c.save();c.translate(x,y);c.rotate((r()-.5)*1.54);c.scale(.7+r()*.58,.8+r()*.4)
          const cocoa=i===2||i===6&&r()<.38
          const flour=cocoa?'#85431b':i===3&&r()<.3?'#ab2b33':i===6?'#e2af6d':'#dda020'
          oval(0,2,11,7,'#491f0a91')
          if(i===3){
            curve('M0 -10L3 -3L11 -2L5 3L7 10L0 6L-8 10L-5 2L-11 -3L-3 -4Z',flour)
            oval(-1,1,3,2,'#6e3729')
          }else{
            oval(0,0,11,7,gradient(-4,-6,2,13,[[0,'#fff1bc'],[.4,flour],[1,cocoa?'#421c0b':'#933c16']]))
            if(i===1||i===2)oval(0,0,5,3,cocoa?'#421e12':'#743411')
            patina(0,0,9,5,'#fffbba61','#49170864',17)
          }
          c.restore()
        }
        emblem(204,158,26,accent,i%2?'NY':'100%')
        print('NET WT 12 OZ  (340 g)',128,300,124,10)
      }else{
        for(let j=-1;j<16;j++)box(3+j*18,0,6,320,'#ffffff13')
        print('P A S T I F I C I O',128,34,124,11)
        if(i===4){
          oval(128,81,117,42,paper);oval(128,81,114,39,accent)
        }else curve('M12 52Q125 23 243 52L232 113Q112 102 27 116Z',paper)
        title(name,127,99,188,43,3,0,i===4?paper:base,i===4?ink:'#efbc82')
        print(flavor.toUpperCase(),128,144,149,17)
        box(25,156,206,104,paper)
        c.save();c.beginPath();c.rect(28,159,200,98);c.clip()
        box(26,157,207,109,'#704320')
        for(let j=0;j<76;j++){
          c.save();c.translate(25+r()*203,151+r()*110);c.rotate(3*r())
          const h=i===4?12:7,w=i===4?44:55
          const g=gradient(0,-h,0,2*h,[[0,'#c58228'],[.31,'#ffda7a'],[1,'#813e13']])
          box(-w*.5,-h+4,w,h*2,'#572b10');box(-w*.5,-h,w,h*2,g)
          for(let k=-h;k<h;k+=4)box(-w*.5,k,w,1,'#6a331956')
          oval(w*.5,0,6,h,'#efaa4b');oval(w*.5,0,4,h-2,'#56250e')
          c.restore()
        }
        curve('M34 257L124 158L166 158L70 257ZM102 258L188 158L202 158L110 258Z','#fff0bc2c');c.restore()
        print('DURUM WHEAT SEMOLINA',128,283,169,12)
        print('1 LB  (454 g)',128,301,83,10)
      }
    }
    function drinkLabel(i,name,flavor,base,accent){
      // Bottle shops, a coffee roaster, the soda distributor and an
      // upstate spring each use their own dies and lettering proportions.
      if(i===0||i===1||i===7){
        if(i===0)rays(128,98,16,'#fff0b344')
        if(i===7)for(let j=0;j<7;j++){
          c.save();c.translate(j*43-8,0);c.rotate(.115)
          curve('M0 -12H20Q-1 100 24 204V352H8Q-16 191 0 -12Z','#ffd77333')
          c.restore()
        }
        if(i===1)for(let j=0;j<72;j++){
          const x=10+r()*236,y=10+r()*300,d=2+r()*8
          oval(x,y,d,d,'#ffffdf73');oval(x+1,y+2,d*.82,d*.82,base)
        }
        fruit(123,219,i===0?'#ef7522':i===1?'#96b626':'#e05238',0)
        if(i!==7)fruit(156,241,i===0?'#f4ac28':'#ebcc35',0)
        curve('M-4 89Q78 24 261 42L260 141Q171 114 -6 186Z',accent)
        curve('M-4 175Q169 105 260 132V143Q168 115 -6 187Z',paper)
        title(name,127,124,i===1?145:179,i===1?74:55,i===1?2:i===0?1:0,i===7?-.09:-.19)
        print(flavor.toUpperCase(),128,180,133,17,paper,0,'#552213')
      }else if(i===2){
        skyline(279,83,'#4a1113')
        print('BOTTLED IN NEW YORK',128,48,135,12)
        curve('M-2 186Q61 135 161 152Q221 157 260 121V139Q211 179 138 167Q46 163 -3 219Z','#f9dac9')
        title(name,123,135,195,62,1,-.184)
        print('CHERRY COLA',128,198,134,17)
        line(128,206,125);print('S I N C E   1 9 5 8',128,222,96,10)
      }else if(i===3){
        for(let j=0;j<20;j++)box(13*j,0,3,320,'#13070642')
        oval(128,148,117,126,'#b47938');oval(128,148,110,120,paper)
        oval(128,148,107,117,base)
        print('★    ★    ★',128,81,72,16)
        title(name,127,139,182,47,3,-.039)
        line(128,156,151,'#efb76a')
        print('ROOT BEER',128,193,140,24)
        print('BREWED AND BOTTLED',128,219,114,11)
        print('NEW YORK',128,237,80,12)
      }else if(i===4){
        for(let j=0;j<17;j++)line(128,24+j*3,130-Math.abs(8-j)*9,'#e6c694',1)
        print('MONO',128,134,177,59,paper,0)
        print('I C E D   C O F F E E',128,167,158,17,'#e4ae75')
        line(128,183,156,accent,3)
        print('48 HOUR BREW',128,205,129,13)
        print('UNSWEETENED',128,227,112,13)
        skyline(281,36,'#67503b')
      }else{
        if(i===5)box(0,0,256,320,gradient(0,0,0,292,[[0,'#fffef4'],[.49,'#a8cee1'],[1,'#1c6188']]))
        curve('M-6 169L17 118L62 73L83 79L121 31L140 60L164 48L210 104L232 75L260 125V179Z','#335a80')
        curve('M5 131L62 73L83 79L121 31L140 60L164 48L202 98L168 79L145 86L116 53L93 106L68 90Z','#ffeee2')
        for(let j=0;j<9;j++){
          c.save();c.translate(0,12*j+134)
          curve('M-7 10Q52 -9 117 3Q207 19 265 1V25H-7Z',j%2?accent:'#ffffff52')
          c.restore()
        }
        title(name,125,178,183,i===5?46:61,i===5?0:3,-.08,paper,'#142943')
        print(flavor.toUpperCase(),128,220,146,17,paper,0,'#143350')
        print('CATSKILL MOUNTAINS',128,260,123,13)
      }
      print('12 FL OZ   ·   355 ml',128,297,111,12,paper)
    }
    function produceLabel(i,name,flavor,base,accent){
      if(i===0){
        box(0,0,256,277,'#f8e6bb')
        for(let j=0;j<36;j++)box(5+j*7,0,2,275,'#7e422716')
        for(let j=0;j<8;j++)fruit(58+45*(j%4)+r()*9,157+Math.floor(j/4)*31+r()*9,'#d93b1a',1)
        oval(128,77,103,56,accent);oval(128,77,99,52,base)
        title(name,128,98,164,48,3,.014)
        box(0,227,256,52,accent)
        print('WHOLE TOMATOES',128,258,177,19)
      }else if(i===3){
        for(let j=0;j<18;j++){
          c.save();c.translate(0,18*j)
          curve('M-11 12Q27 -6 70 6Q116 17 156 6Q206 -7 271 12V24H-11Z',j%2?'#ffffff31':accent)
          c.restore()
        }
        print('W I L D    C A U G H T',128,37,148,13)
        title(name,127,101,189,47,1,-.084)
        curve('M32 174Q78 119 173 161L211 130L201 172L217 205L171 182Q88 220 32 174Z',paper)
        curve('M34 173Q85 139 174 162Q103 119 34 173Z','#8f9aae')
        curve('M88 169L119 171L100 190Z','#8f9aae')
        oval(57,166,6,5,accent)
        box(0,222,256,49,burgundy);print('ALBACORE',128,256,154,27)
      }else{
        const light=i===7
        if(i===1||i===7)rays(132,163,25,'#f2b34247')
        if(i===4||i===5)for(let j=0;j<17;j++)for(let k=0;k<4;k++){
          box(j*16,k*102,9,13,'#fff9bc63')
          box(j*16+9,k*102+13,7,13,'#fff9bc63')
        }
        if(i===2)skyline(113,94,'#061526a3')
        if(i===6)for(let [x,col] of [[85,'#157447'],[126,paper],[167,'#af2b18']])line(x,20,41,col,9)
        else print(['','FARM SELECT','D R Y   G O O D S','','NEW YORK','PRESERVES','','SLOW ROASTED'][i],128,42,130,13,light?ink:paper)
        if(i===1||i===4||i===7)oval(128,93,106,49,accent)
        title(name,128,111,171,43,i%4,i%2?-.091:0)
        if(i===4||i===6){
          for(let j=0;j<4;j++){
            const x=78+j*32,a=-.51+j*.37
            oval(x,184,16,36,'#25301c',a)
            oval(x-1,182,13,34,'#91a23c',a)
            patina(x,185,12,29,'#ecd7887c','#314010be')
            oval(x-4,177,3,22,'#d6d16c83',a)
          }
        }else if(i===5){
          for(let j=0;j<4;j++){
            fruit(68+j*39,173+r()*15,'#cb2520',1)
            patina(68+j*39,183,26,23,'#ffdc89a6','#685012bc')
          }
        }else{
          oval(128,180,78,39,'#643c25')
          oval(128,176,78,39,paper)
          for(let j=0;j<73;j++){
            const a=TAU*r(),d=Math.sqrt(r()),x=128+62*d*Math.cos(a),y=173+29*d*Math.sin(a)
            oval(x,y,12,9,i===1?'#b05f16':i===2?'#231116':'#87390d',a)
            oval(x-1,y-2,10,7,i===1?'#fbc32d':i===2?'#4d2920':'#d6842a',a)
            oval(x-4,y-4,4,1.5,'#ffe7bbac',a)
          }
        }
        if(i%2===0)box(0,223,256,49,accent)
        print(flavor.toUpperCase(),128,256,158,24,paper,0,'#45260f')
      }
      print(i===3?'NET WT 5 OZ  (142 g)':i===6?'NET WT 8 OZ  (227 g)':'NET WT 14 OZ  (397 g)',128,298,149,12,i===7?ink:paper)
    }
    function household(i,name,flavor,base,accent,boxed){
      if(i===4||i===6){
        for(let j=0;j<7;j++){
          c.save();c.translate(113+65*Math.cos(j*2.4),165+76*Math.sin(j*2.4))
          for(let k=0;k<12;k++){
            c.rotate(TAU/12);oval(0,25,7,26,'#fff4ce43')
          }
          c.restore()
        }
        box(0,68,256,61,'#291e293e')
      }else{
        curve('M-13 233Q140 195 266 25V145Q75 240 0 297Z',accent)
        curve('M-13 224Q140 184 266 20V32Q88 219 0 237Z',paper)
      }
      print(boxed?'H O M E':i===5?'D E G R E A S E R':'B O D Y   C A R E',128,39,133,13,i===7?ink:paper)
      title(name,126,116,boxed?197:182,51,i%4,i===5?-.226:0)
      for(let j=0;j<32;j++){
        const x=27+r()*202,y=145+r()*88,d=2+r()*10
        oval(x,y,d,d,'#cceeff3a')
        oval(x-d*.4,y-d*.45,d*.28,d*.21,'#fffefaac')
      }
      if(i===7||boxed)box(0,230,256,44,accent)
      print(flavor.toUpperCase(),128,264,169,22,paper,0,'#453328')
      print(boxed?['6 PADS','1 LB  (454 g)','4 BARS','80 SHEETS'][i-4]:'8 FL OZ  (237 ml)',128,297,133,12,i===7?ink:paper)
    }
    function pantry(i,name,flavor,base,accent){
      if(i===0||i===3){
        curve('M18 18L238 18L225 195Q128 347 31 195Z',paper)
        curve('M23 24L233 24L220 194Q128 338 36 194Z',accent)
        title(name,128,97,167,47,0,-.049)
        curve('M57 190Q96 188 129 135C161 106 203 135 166 168Q114 212 57 190Z',base)
        curve('M72 190Q103 182 135 136L149 133Q119 184 72 190Z','#fff19b97')
        curve('M155 124L178 124L194 109L200 117L181 136L175 158Z','#75a749')
        print(flavor.toUpperCase(),128,235,133,15,paper,0,ink)
      }else{
        oval(128,150,116,136,i===1?'#f2dfb3':'#ac4628')
        oval(128,150,112,132,i===1?'#374921':'#ddb354')
        oval(128,150,108,128,i===1?'#f8efd8':'#912d1e')
        print('O R I G I N A L',128,58,102,12,i===1?ink:paper)
        title(name,126,125,166,54,1,-.146,i===1?base:paper,i===1?'#fff':ink)
        if(i===1){
          fruit(108,182,'#cd311b',1);fruit(145,178,'#de2f1e',1)
        }else{skyline(208,62,'#461d12');print('N Y',128,197,61,26)}
        print(flavor.toUpperCase(),128,241,136,17,i===1?ink:paper)
      }
      print('8 FL OZ  (237 ml)',128,299,121,13,i===2?ink:paper)
    }
    function dairy(i,name,flavor,base,accent){
      if(i<2){
        box(0,0,256,126,accent)
        line(128,108,256,paper);line(128,18,256,paper)
        print('HUDSON VALLEY',128,43,175,16)
        print('MILK',128,96,153,41,paper,3)
        curve('M0 186Q36 138 117 185Q196 214 260 140V230H0Z',accent)
        curve('M121 193V151L159 141L183 163V205Z',accent)
        box(96,141,18,48,accent);oval(105,141,9,4,accent)
        box(141,167,18,28,paper);box(144,171,12,26,accent)
        for(let j=0;j<10;j++)line(128,204+j*3,245,base,1)
        box(0,231,256,52,base)
        print((i===0?'3.25% ':'1% ')+flavor.toUpperCase(),128,264,195,23,accent)
      }else{
        if(i===2)rays(58,56,17,'#ffff9943')
        print('P U R E    F R U I T',128,37,141,13)
        title(name,127,112,208,47,1,-.118)
        for(let j=0;j<3;j++)fruit(74+j*50,168+r()*33,i===2?'#f88111':'#c63e1e',i===2?0:1)
        box(0,227,256,54,accent)
        print(flavor.toUpperCase(),128,263,182,23)
      }
      print('32 FL OZ  (946 ml)',128,299,140,12,i<2?accent:paper)
    }
    function candy(i,name,flavor,base,accent){
      if(i%2)curve('M-2 207L218 8L264 18L257 110L41 297Z',accent)
      else{
        for(let j=0;j<9;j++)box(14+j*28,0,8,320,'#fffadd18')
        box(7,50,241,170,accent)
      }
      if(i===1||i===3||i===7)curve('M11 129Q43 15 223 59L247 198L62 231Z',base)
      line(128,17,230,paper,6);line(128,300,230,paper,5)
      title(name,128,179,i===1?145:196,i%2?111:101,i%4,i===2?.08:-.174,i===3?'#fff08a':paper)
      print(flavor.toUpperCase(),128,267,116,35,paper,0,ink)
      for(let n=0;n<4;n++)for(let x of [6+n*3,250-n*3])box(x,0,1,320,'#1b0b0661')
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
        const care=i===6?
          ['Apply a small amount to damp skin.', 'Massage gently and rinse thoroughly.', 'Stop using if irritation occurs.', 'Distributed by Mercer House, New York.']:
          ['Keep away from direct sunlight.', 'Recycle outer packaging.', 'For household use only.', 'Distributed by Stanton Supply, NY.']
        care.forEach((s,n)=>print(s,128,114+13*n,184,8,ink,3))
        curve('M128 163L92 215H164Z','#b2441c')
        print('!',128,207,8,26,paper)
        print('KEEP OUT OF REACH OF CHILDREN',128,231,212,12,ink)
        barcode(16,248,129,48)
        print('7  14365  1048'+i+'  0',81,307,117,9,ink)
        print('NEW YORK',197,268,74,13,ink);print('NY 10002',197,285,68,10,ink)
        return
      }
      box(0,0,256,320,'#e0d5be');box(12,10,232,185,ink);box(15,13,226,179,'#efe4ce')
      print('Nutrition Facts',128,38,214,21,ink)
      print('Amount per serving',82,55,121,9,ink)
      box(21,61,214,9,ink)
      print('Calories',71,89,96,15,ink);print(String([140,210,160,95,120,0][i]),214,89,35,15,ink)
      const names=['Total Fat','Sodium','Carbohydrate','Protein','Vitamin D','Calcium']
      for(let j=0;j<6;j++){
        let y=95+j*16
        box(21,y,213,1,ink)
        print(names[j],76,y+12,103,9,ink);print((i===5?0:(i+j*3)%13)+'%',216,y+12,28,9,ink)
      }
      print('STORAGE',54,210,68,10,ink)
      const panels=[
        'Store in a cool, dry place. Reseal after use.', 'Protect from light and moisture.',
        'Serve chilled. Do not freeze.', 'Refrigerate unused portion after opening.',
        'Keep refrigerated after opening.', 'Store away from direct sunlight.']
      print(panels[i],124,224,205,8,ink,3)
      print('Distributed by East River Foods, New York',124,238,205,8,ink,3)
      barcode(15,248,137,49)
      print('7  18531  10'+(664+i)+'  1',84,308,122,9,ink)
      print('BEST BY',201,259,68,10,ink);print(['02.10.31','08.24.31','11.13.31','02.08.32','04.27.32','01.14.32'][i],201,276,68,11,ink)
      print('LOT  29'+(50+i),201,296,69,9,ink)
    }
    for(let row=0;row<7;row++)for(let i=0;i<8;i++){
      const [name,flavor,base,accent]=names[row][i]
      const dry=row===1,bag=row===0,can=row===2,wrap=row===6
      crop(i*256,rows[row],256,rows[row+1]-rows[row],()=>{
        box(0,0,256,320,base)
        box(0,0,256,320,gradient(12,10,158,287,[[0,'#fff8be33'],[.6,'#7c472700'],[1,'#150c0475']]))
        const design=[chipBag,breakfast,drinkLabel,produceLabel,pantry,dairy,candy][row]
        if(i>=4&&(row===4||row===5))household(i,name,flavor,base,accent,row===5)
        else design(i,name,flavor,base,accent)
        if(wrap)return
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
        if(i===6){
          // Bottle glass and the translucent ribbing at the foot.
          // Liquid reaches the meniscus just below the bare neck.
          box(0,0,256,111,gradient(0,0,0,111,[[0,'#1c202d95'],[.25,'#ffffff15'],[.92,'#6f533221'],[1,'#36211585']]))
          box(0,110,256,5,'#fffbdacc')
          for(let j=0;j<8;j++){
            const x=j*32
            box(x,222,29,98,gradient(x,212,26,0,[[0,'#28271d55'],[.48,'#52463304'],[.88,'#ffffdb66'],[1,'#33271433']]))
          }
          for(let y of [23,39,213,226,294]){
            box(0,y,256,6,'#38302a54');box(0,y+6,256,4,'#fffcdd7f')
          }
          for(let n=0;n<43;n++){
            const x=r()*256,y=r()*320,d=1+r()**2*3
            oval(x,y,d,2.5*d,'#33273431')
            oval(x-.3*d,y+d,d*.66,d*.94,'#ffffffae')
          }
        }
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
        const oxide=clamp((row===2?.87:1.12)-v*.061+drip*2.6-fibre*.39)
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
