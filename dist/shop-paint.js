// The two groceries and Mercer have their own indoor graphics, leaving
// three 384 px squares in the window transfer sheet for these fittings.
// The UV cut lines leave a small gutter inside each surround.
import * as T from 'three'
const pizza=[384,0], spin=[768,768], thrift=[0,1152]
// Mercer has its own press. Fill its vacant service line strip with the
// other trades' artwork. Keep four pixels between the inks for mip bleed.
const service=[1536,1536]
const stock={
  pie:[service,3,3,124,122],sleeve:[service,131,3,122,122],
  flash:[service,257,3,119,122],rinse:[service,380,3,129,122],
  menu:[pizza,3,3,378,154],carton:[pizza,3,164,208,208],vent:[pizza,219,164,161,63],
  tab:[pizza,219,233,161,43],dial:[pizza,219,282,98,98],char:[pizza,322,282,58,98],
  drum:[spin,3,3,214,214],dry:[spin,223,3,157,94],label:[spin,223,103,157,64],
  soap:[spin,223,173,86,131],coin:[spin,315,173,65,131],
  cycle:[spin,3,312,377,68],grate:[spin,3,224,214,80],
  shirt:[thrift,3,3,202,182],price:[thrift,211,3,83,128],tag:[thrift,300,3,80,128],
  pocket:[thrift,3,193,201,187],cloth:[thrift,211,138,170,84],alter:[thrift,211,229,170,151]
}
const bone='#edddba', red='#932e24',ink='#1d2425',teal='#19505a',gold='#e5a548'
export function printShop(g,line){
  function card(key,color,draw){
    const [[a,b],x,y,w,h]=stock[key]
    g.save();g.translate(a+x,b+y);g.beginPath();g.rect(0,0,w,h);g.clip()
    if(color){g.fillStyle=color;g.fillRect(0,0,w,h)}
    draw(w,h)
    g.restore()
  }
  function strip(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function edge(x,y,w,h,c,n=2){g.strokeStyle=c;g.lineWidth=n;g.strokeRect(x,y,w,h)}
  function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
  card('pie','#c35f24',()=>{
    for(let j=0;j<192;j++){
      const x=2+(j*31+j*j*7)%119,y=(j*89+Math.floor(j/11)*17)%114
      disc(x,y,2+(j*17)%9,['#ffe8989e','#bf3712a9','#f2bd64bd','#63290951'][j%4])
    }
    for(const [x,y] of [[21,31],[83,18],[51,79],[112,72]]){
      disc(x,y,16,'#903016');disc(x,y-1,13,'#c4411e')
      for(let j=0;j<11;j++)disc(x+8*Math.cos(j*4),y+9*Math.sin(j*7),.91+j%3,'#7c1a0f99')
    }
    for(let j=0;j<86;j++)strip(j*63%123,j*41%121,1+j%3,1+j%4,j%2?'#553914b9':'#fcd69797')
  })
  card('sleeve','#cbad79',()=>{
    strip(5,5,112,112,ink)
    disc(61,56,35,'#d85734')
    for(let i=0;i<15;i++){
      const y=39+23*Math.sin(i*.5)
      strip(12+7*i,y,6,84-y,i%3?'#c8be9a':'#429999')
      strip(12+7*i,y,6,4,ink)
    }
    strip(15,25,90,2,bone)
    line(g,'LOW SUN',61,100,89,19,bone,'italic 900','serif')
    for(let i=0;i<86;i++)strip(13+63*i%92,9+41*i%103,1,3+i%4,'#dcb7864e')
  })
  card('flash','#dfcc9b',()=>{
    edge(4,4,111,114,ink,1)
    line(g,'BLACKFIN',59,15,79,12,ink,'900','serif')
    g.save();g.translate(59,58)
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6)
      g.beginPath();g.moveTo(-4,-22);g.lineTo(0,-36-(i%2)*7);g.lineTo(5,-21)
      g.fillStyle=i%2?ink:teal;g.fill()
    }
    for(let j=0;j<14;j++){
      const r=21-j,d=14-.71*j
      g.rotate(2.39);disc(0,r,d,ink);disc(0,r,d-2,j%3?'#943721':'#a54e38')
      disc(-1,r+3,d*.45,'#cc674386')
    }
    disc(0,0,6,ink);disc(0,0,4,gold)
    g.restore()
    line(g,'ORCHARD   •   NYC',59,109,87,7,ink)
  })
  card('rinse','#dfd9b0',()=>{
    edge(4,4,121,114,teal,3)
    line(g,'RINSE',64,24,101,24,teal,'900')
    for(let j=0;j<15;j++)disc(11+j*7.5,56+16*Math.sin(j*.43),8-j*.23,j%4?teal:gold)
    line(g,'HAND WASH',64,89,101,15,teal,'italic 900')
    line(g,'5 LB    /    1 SACHET',64,106,96,8,red)
  })
  card('menu',ink,(w,h)=>{
    edge(5,5,w-10,h-10,bone)
    line(g,'ORCHARD',97,33,150,24,bone,'italic 900','serif')
    line(g,'P I Z Z A   •   S I N C E   1 9 6 2',97,58,149,9,gold)
    line(g,'WHOLE PIES',281,33,149,20,bone)
    line(g,'1 8 ”    /    E I G H T    S L I C E S',281,57,145,9,gold)
    strip(17,70,344,2,red);strip(186,14,2,126,bone)
    const rows=['Plain slice','White slice','Garlic knots','Margherita','Sausage','The Orchard']
    rows.forEach((s,i)=>{
      const x=i>2?201:19,y=87+22*(i%3)
      line(g,s,x+49,y,98,12,bone,'bold','serif')
      line(g,['2.50','3.25','1.50','14.00','17.00','19.00'][i],x+133,y,37,11,gold)
    })
    for(let i=4;i<h;i+=5)strip(4,i,w-8,2,'#ece4d00d')
    for(const x of [10,w-10])for(const y of [10,h-10]){
      disc(x,y,3,'#ae8258');strip(x-2,y,4,1,ink)
      for(let j=0;j<8;j++)strip(x+Math.cos(j*5)*5,y+(y<80?2:-2),1,Math.sin(j*6)*18,'#96502b63')
    }
  })
  card('carton','#ead4ab',(w,h)=>{
    edge(10,10,w-20,h-20,red,3)
    for(const y of [14,h-36])for(let i=0;i<18;i++)strip(14+i*10,y+10*(i%2),10,10,red)
    disc(104,101,65,red);disc(104,101,60,bone);disc(104,101,56,red)
    line(g,'ORCHARD',104,81,113,20,bone,'bold','serif')
    line(g,'Pizza',104,113,106,27,bone,'italic 900','serif')
    line(g,'1 9 6 2',104,138,39,10,bone)
    disc(183,154,23,'#86451441');disc(171,161,16,'#804e1a2c')
  })
  card('tab',bone,()=>line(g,'212 555 0129  •  HOT PIZZA',80,22,145,17,red))
  card('vent','#a29884',()=>{
    for(let i=7;i<58;i+=8){
      strip(5,i,150,5,'#292722');strip(6,i+5,148,1,bone)
    }
    for(let x=20;x<160;x+=41){
      strip(x,0,3,64,'#6c6558')
      for(const y of [4,59]){disc(x+1,y,2,bone);strip(x-.5,y,3,1,ink)}
    }
    for(let j=0;j<70;j++)strip(3+71*j%154,58-(j*13)%10,1+1.3*(j%4),3+j%10,'#77330b7f')
  })
  card('dial',ink,()=>{
    g.translate(49,49)
    for(let i=-12;i<=12;i++){
      g.save();g.rotate(i*.19);strip(-1,-44,2,i%4?4:9,i>7?red:bone);g.restore()
    }
    line(g,'°F',0,30,19,11,bone)
  })
  card('char',null,()=>{
    for(let i=0;i<32;i++){
      const x=3+(i*11)%49,y=3+(i*37)%35
      strip(x,y,1+i%5,6+(i*31)%53,'#64371db1')
      disc(x,6+y+(i*31)%53,1+i%4,'#5c352597')
    }
  })
  card('drum',ink,()=>{
    const light=g.createRadialGradient(107,88,14,107,112,109)
    light.addColorStop(0,'#656d70');light.addColorStop(.59,'#323838')
    light.addColorStop(.8,'#aebcb9');light.addColorStop(1,'#202628')
    disc(107,107,106,light)
    g.save();g.translate(107,107)
    for(let r=14;r<=100;r+=9){
      const n=Math.floor(r*.7)
      for(let j=0;j<n;j++){
        const a=(j+r%2*.5)*Math.PI*2/n
        const x=Math.cos(a)*r,y=Math.sin(a)*r
        disc(x,y+1.4,2.6,'#efead383');disc(x,y,2.5,'#13191b')
      }
    }
    for(let i=0;i<3;i++){
      g.rotate(2*Math.PI/3);strip(-6,-99,12,28,'#7f8986');strip(-6,-99,3,28,'#c9c8ae')
    }
    disc(0,0,14,'#1b1f20');disc(0,0,11,'#727c79')
    g.restore()
  })
  card('dry',teal,()=>{
    edge(4,4,149,86,bone)
    line(g,'NO HEAT',78,31,130,27,bone)
    line(g,'RINSE ONLY',78,68,116,15,gold)
  })
  card('label','#cf9e58',()=>{
    edge(5,5,147,54,ink);line(g,'OUT OF ORDER',78,23,132,16,ink)
    line(g,'LOST IN THE FLOOD',78,46,120,10,ink)
  })
  card('soap','#ac4325',()=>{
    for(let i=0;i<10;i++)disc((i*39)%86,(i*31)%131,4+i,'#ead7a271')
    disc(43,60,40,'#e6ac37');disc(43,60,29,bone)
    line(g,'SURGE',43,58,75,17,teal,'italic 900')
    line(g,'FRESH',43,78,40,8,teal)
    line(g,'32 WASHES',43,114,65,10,bone)
  })
  card('coin','#a2a298',()=>{
    edge(5,5,55,121,ink);line(g,'25¢',33,21,40,14,ink)
    strip(16,41,34,9,ink);strip(17,50,32,2,bone)
    strip(9,78,46,28,ink);line(g,'RETURN',32,115,41,8,ink)
  })
  card('cycle','#1e393c',(w,h)=>{
    edge(3,3,w-6,h-6,'#939a8d')
    line(g,'Spin Cycle',67,25,104,21,bone,'italic 900','serif')
    line(g,'E S S E X   S T .',67,49,78,8,gold)
    strip(129,7,2,53,'#889e9a')
    for(let i=0;i<4;i++)line(g,['HOT','WARM','COLD','START'][i],157+42*i,17,32,8,bone)
    for(let j=0;j<4;j++){
      strip(140+j*42,29,34,26,'#101817');strip(143+j*42,52,28,2,'#d8c7a084')
    }
    strip(309,11,57,28,ink)
    line(g,'2.75',337,25,47,14,'#938d70')
    line(g,'MINIMUM',337,51,51,8,bone)
  })
  card('grate','#85837b',()=>{
    for(let i=0;i<33;i++)strip(10+6*i,9,3,61,'#282622')
    strip(9,36,197,3,'#aba998')
  })
  card('shirt',null,()=>{
    disc(101,91,82,bone);disc(101,91,76,ink)
    line(g,'ORCHARD',101,47,113,17,bone,'900','serif')
    line(g,'NYC',101,88,138,41,bone,'900','serif')
    line(g,'L O W E R   E A S T',101,123,114,10,bone)
    line(g,'S I D E',101,142,51,10,bone)
    for(let i=0;i<64;i++)g.clearRect((i*41)%200,(i*35)%175,1+i%9,2)
  })
  for(const key of ['price','tag'])card(key,bone,()=>{
    disc(41,15,6,'#413d30');strip(6,29,68,25,key==='tag'?teal:red)
    line(g,'REPAIR',40,42,57,14,bone)
    line(g,key==='tag'?'107':'091',41,77,57,24,ink)
    for(let i=0;i<20;i++)strip(10+3*i,101,1+i%2,15,ink)
  })
  card('pocket',null,()=>{
    for(const dx of [4,10]){
      g.strokeStyle=gold;g.lineWidth=2
      g.beginPath();g.moveTo(dx,7);g.lineTo(dx,137);g.lineTo(100,184-dx)
      g.lineTo(201-dx,137);g.lineTo(201-dx,7);g.stroke()
    }
    for(let y of [6,18])strip(2,y,197,3,gold)
    for(let x of [7,194])disc(x,11,5,'#b47642')
    strip(187,33,13,42,red)
  })
  card('cloth',null,()=>{
    for(let y of [11,17,66,72])for(let x=3;x<164;x+=7)strip(x,y,4,2,bone)
    strip(117,7,41,69,red);line(g,'L',137,40,21,22,bone)
  })
  card('alter',bone,()=>{
    edge(5,5,160,141,ink)
    line(g,'ALTERATIONS',85,27,138,16,ink)
    line(g,'REPAIRS',85,61,137,28,red,'900','serif')
    line(g,'Bring a spool',85,96,121,13,ink,'italic 700','serif')
    line(g,'of your own thread',85,119,133,13,ink,'italic 700','serif')
  })
}
export function cutSheet(k,material){
  return (key,x,y,z,w,h,rz=0,rx=0,pattern)=>{
    const [[a,b],u,v,s,t]=stock[key]
    const geom=pattern||(key==='drum'?new T.CircleGeometry(w*.5,24):new T.PlaneGeometry(w,h))
    const {uv}=geom.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,(a+u+1+(s-2)*uv.getX(i))/2048,1-(b+v+1+(t-2)*(1-uv.getY(i)))/2048)
    k.mesh(geom,x,y,z,0xffffff,material,rx,0,rz)
  }
}
