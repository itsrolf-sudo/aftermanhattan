import * as T from 'three';
import {inventory,stockroom} from './shop-display.js';
import {printShop,cutSheet} from './shop-paint.js';

// Painted shutters, old awnings and layers of wheatpaste in the ground-floor arcade.
const PI=Math.PI, W=0xffffff;
const cache=new Map();
function once(key,fn){
  if(!cache.has(key))cache.set(key,fn());
  return cache.get(key);
}
function seed(n){
  let s=(n+137)*437;
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
}
function fade(ctx,w,h,n,loss=.36){
  // A shared chip-and-dust mask, offset at each print.
  const mask=once('wear',()=>{
    const c=document.createElement('canvas');
    c.width=1024; c.height=512;
    const g=c.getContext('2d'),r=seed(918),data=g.createImageData(c.width,c.height);
    for(let i=3;i<data.data.length;i+=4)data.data[i]=Math.pow(r(),2)*82;
    g.putImageData(data,0,0);
    for(let i=0;i<920;i++){
      const x=r()*c.width,y=r()*c.height,sz=1+Math.pow(r(),4)*16;
      g.globalAlpha=.34+r()*.5;
      for(let j=0;j<11;j++){
        g.fillRect(x+(r()-.5)*sz*2,y+(r()-.5)*sz,1+r()*sz*.45,1+r()*sz*.4);
      }
      if(i%13===1)g.fillRect(x,y,.4+r()*2,15+r()*60);
    }
    return c;
  });
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  ctx.globalAlpha=loss;
  const X=(n*.353%1)*w,Y=(n*.381%1)*h;
  for(let x=-1;x<=0;x++)for(let y=-1;y<=0;y++)ctx.drawImage(mask,X+x*w,Y+y*h,w+1,h+1);
  ctx.restore();
}
function patina(g,w,h,key) {
  // Patches collect at folded seams, old fasteners and the upper hem.
  const r=seed(key*901);
  g.save();
  for(let j=0;j<43;j++) {
    const x=r()*w,y=(j%3?r()*.12:.9+r()*.1)*h,l=r()*h*.7;
    let stain=g.createLinearGradient(0,y,0,y+l);
    stain.addColorStop(0,j%3?'#381f1688':'#e4d29c55');
    stain.addColorStop(1,'#27120d00');g.fillStyle=stain;
    for(let q=0;q<6;q++)g.fillRect(x+r()*29,y-r()*10,2+r()*7,l*(.13+.86*r()));
  }
  // Uneven peeling on the folds. Paired strokes leave a dark undercoat
  // and a pale exposed edge. Keep the central wording comparatively clean.
  const gate=h>w*.4;
  for(let i=0;i<138;i++){
    const wet=gate?i%3!==0:i%4===0;
    const x=r()*w,y=h*(wet?1-r()**3*.58:r()**3),size=2+r()**3*21;
    const length=gate?1.5:.8,paper=r()<.55?'#efdcb988':'#8a502667';
    for(let j=0;j<12;j++){
      const u=x+size*r()*length,v=y+size*r(),dx=1+size*r()*.34,dy=1+size*r()*.37;
      g.fillStyle='#1c100c66';g.fillRect(u,v,dx,dy);
      g.fillStyle=paper;g.fillRect(u,v+1.2,dx,dy*.75);
    }
  }
  for(let i=0;i<Math.round(w*h/130);i++){
    g.fillStyle=i%2?'#27180f30':'#efe7df31';g.fillRect(r()*w,r()*h,1+r()*2,r()*5);
  }
  g.restore();
}
function line(ctx,label,x,y,w,h,color,spec='900',family='Arial, sans-serif',stroke=0,edge='#1e1d1b'){
  ctx.save();
  ctx.font=spec+' 100px '+family;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.translate(x,y+h*.5); ctx.scale(w/(ctx.measureText(label).width||1),h/72);
  if(stroke){
    ctx.strokeStyle=edge;ctx.lineWidth=stroke;ctx.lineJoin='round';ctx.strokeText(label,0,0);
  }
  ctx.fillStyle=color;ctx.fillText(label,0,0);ctx.restore();
}
// Hand-built throw-up letters. Their silhouettes overlap the next letter's outline.
const glyphs={
  S:'M86 14 Q45 -12 15 12 Q-20 45 28 74 Q-9 67 2 106 Q24 141 73 121 Q112 93 61 55 Q104 65 86 14Z M30 85Q57 105 50 84 M57 34Q36 23 39 41',
  O:'M44 4 Q-4 -1 0 65 Q-5 138 54 128 Q105 122 91 52 Q88 0 44 4Z M42 46 Q36 87 49 85 Q55 59 42 46Z',
  E:'M7 20 Q43 -10 93 9 Q106 45 61 46 Q112 57 66 81 Q115 76 93 114 Q73 131 4 123 Q-9 67 7 20Z',
  M:'M6 127 Q-13 -27 29 7 L51 36 Q85 -19 94 14 Q117 144 73 127 L68 85 Q48 136 37 85 L36 123Z',
  H:'M0 119 L0 17 Q18 -18 43 14 L40 52 L52 47 Q44 -14 90 11 Q115 135 67 129 L57 91 L42 96 Q44 143 0 119Z',
  U:'M0 15 Q26 -18 42 13 Q35 107 50 76 L58 10 Q85 -18 95 20 Q112 132 55 126 Q-9 142 0 15Z',
  L:'M6 8 Q70 -11 49 76 Q111 61 92 117 Q77 134 1 121Z',
  R:'M0 122 Q-8 10 12 5 Q86 -13 96 35 Q98 63 77 69 Q124 139 62 122 L46 93 Q42 141 0 122Z M43 35 Q76 36 45 58Z',
  T:'M2 11 Q70 -8 105 10 Q118 53 76 51 Q88 139 33 128 Q16 117 23 53 Q-16 55 2 11Z',
  K:'M4 7 Q49 -6 41 38 Q76 -24 99 19 Q105 30 74 67 Q131 124 79 128 L45 93 Q49 135 6 124Z',
  A:'M-2 118 Q0 56 26 7 Q77 -16 92 55 Q116 148 63 125 L55 106 L36 109 Q25 148 -2 118Z M41 78 L51 46 L58 74Z',
  B:'M5 6 Q128 -15 84 61 Q140 139 8 125 Q-11 97 5 6Z M44 32 Q74 37 44 51Z M45 78 Q78 83 45 100Z'
};
function marker(g,x,y,scale,ink,r){
  g.save();g.translate(x,y);g.rotate((r()-.62)*.47);g.scale(scale,scale);
  g.strokeStyle=ink;g.lineWidth=2+r()*2;g.lineJoin='round';g.lineCap='round';
  g.beginPath();g.moveTo(-8,21);
  for(let i=0;i<6;i++){
    const a=i*13;
    g.bezierCurveTo(a-32*r(),-27*r(),a+32*r(),-28*r(),a+4*r(),18+r()*13);
    if(r()>.43)g.lineTo(a+r()*18,-12+r()*35);
  }
  g.quadraticCurveTo(97,6,80,24); g.lineTo(0,36);g.lineTo(63,33);g.stroke();
  if(r()>.45){g.beginPath();g.ellipse(18,-18,21,5,-.15,0,PI*2);g.stroke();}
  g.restore();
}
export function graffiti(k,idx=0){
  const i=idx%7;
  return once('spray'+i,()=>k.composite(768,384,(g,w,h)=>{
    const r=seed(31+i),label=['SOUL','HUSH','LES','MOLE','RUSH','RAKE','BOK'][i],
      [ink,top,bottom,edge]=[
        ['#211b20','#e4e0d9','#827e7a','#b04930'],
        ['#191927','#b9ccce','#618185','#e8b65c'],
        ['#251727','#efc2be','#ac6b8b','#dad1b9'],
        ['#292321','#ece1be','#a3905e','#a7423d'],
        ['#191920','#bcc0b9','#87817b','#6ca4a0'],
        ['#292529','#c66653','#a74337','#ccc09a'],
        ['#1c232b','#a5c5dc','#50678f','#c69852']
      ][i];
    for(let j=0;j<6;j++)marker(g,r()*w,r()*h,1+r()*1.4,ink+'c8',r);
    g.save();
    g.translate(58,70);g.scale(630/(label.length*82+17),2.06);
    g.transform(1,-.03,-.075,1,6,4);
    const letters=Array.from(label,(s,j)=>({p:new Path2D(glyphs[s]),x:82*j,y:r()*16-8,a:r()*.12-.06}));
    const paint=g.createLinearGradient(0,0,0,125);
    paint.addColorStop(0,top);paint.addColorStop(.42,top);paint.addColorStop(.54,bottom);paint.addColorStop(1,top);
    g.lineJoin='round';g.lineCap='round';
    for(const [sz,col,dx,dy,last] of [[23,edge,6,5],[15,ink,5,6],[10,ink,0,0],[4,ink,0,0,true]]){
      for(const {p,x,y,a} of letters){
        g.save();g.translate(x+dx,y+dy);g.rotate(a);
        g.strokeStyle=col;g.lineWidth=sz;g.stroke(p);
        g.fillStyle=last?paint:col;g.fill(p,'evenodd');
        if(last){
          g.strokeStyle='#f9edd6bc';g.lineWidth=2;
          g.beginPath();g.moveTo(12,33);g.quadraticCurveTo(9,15,25,14);g.stroke();
          g.fillStyle='#fff0d4da';g.beginPath();g.arc(13,39,1.5,0,PI*2);g.fill();
          g.fillStyle=ink+'80';for(let j=0;j<12;j++)g.fillRect(8+r()*78,39+r()*65,1+r()*2,1+r()*1.8);
          g.fillStyle=ink;
          for(let j=0;j<5;j++){
            const cx=10+r()*63, cy=128+r()*24;
            g.fillRect(cx,119,.45+r()*.7,cy-119);
            g.beginPath();g.arc(cx,cy,1,0,PI*2);g.fill();
          }
        }
        g.restore();
      }
    }
    g.restore();
    // Crossed-out signatures and overspray obscure the oldest paint.
    g.save();g.globalCompositeOperation='source-atop';
    patina(g,w,h,71+i);g.restore();
    for(let a=0;a<7;a++){
      const x=r()*w,y=r()>.54?291+r()*62:28+r()*111;
      const col=a%2?'#c7ad87':'#261b18';
      g.fillStyle=col+'64';
      for(let j=0;j<88;j++)g.fillRect(x+(r()-.5)*86,y+(r()-.5)*41,1+r()*4,1+r()*3);
    }
    marker(g,518,302,1.93,i%2?'#f7ecde':ink,r);
    marker(g,61,297,1.29,i%2?ink:'#e1ceb0',r);
    if(i===5||i===2||i===0){
      g.lineWidth=7;g.strokeStyle=ink;g.beginPath();
      g.moveTo(225,64);g.lineTo(211,16);g.lineTo(250,40);g.lineTo(267,6);g.lineTo(292,38);g.lineTo(335,11);g.lineTo(314,59);g.stroke();
    }
    fade(g,w,h,i+1,.86);
    // Transparent gutters keep painted edges clean on nonstandard shutter widths.
    g.clearRect(0,0,w,5);g.clearRect(0,h-5,w,5);
    g.clearRect(0,0,5,h);g.clearRect(w-5,0,5,h);
  },{roughness:.74,alphaTest:.4}));
}
export function posters(k,variant=0){
  return once('flyers'+variant,()=>k.canvas(384,768,(g,w,h)=>{
    const r=seed(328+variant*113);
    const bands=['NIGHT SHIFT','EAST RIVER','NOISE','ALIVE','DOWN LOW','STEREO','ECHOES','WET INK','SOUND','FURY'];
    const paper=['#d9cdaf','#c7934f','#e3dccc','#b34236','#c9c3a6','#373131','#eee1c4','#d19a96'];
    for(let j=0;j<32;j++){
      const x=50+r()*(w-100),y=67+r()*(h-134),s=.55+r()*.7,
        bg=paper[j%8],ink=j%8===5||j%8===3?'#ded6c1':'#231f1c';
      g.save();g.translate(x,y);g.rotate(r()*.5-.25);g.scale(s,s);
      g.beginPath();g.moveTo(-61,-84);g.lineTo(61,-84);g.lineTo(61,79);
      for(let t=0;t<19;t++)g.lineTo(60-6.5*t,62+r()*22);
      g.closePath();g.fillStyle=bg;g.fill();g.clip();
      line(g,bands[j%10],0,-59,111,27,ink);
      line(g,'AT THE CELLAR  /  NEW YORK',0,-37,109,7,ink);
      g.fillStyle=ink;g.fillRect(-54,-28,108,61);
      g.fillStyle=bg;
      for(let t=0;t<40;t++)g.fillRect(-52+r()*100,-15+r()*47,r()*3,r()*24);
      g.beginPath();g.arc((j%4)*12-30,-6,15,0,PI*2);g.fill();
      line(g,'FRI  7/2   •   9 PM',0,47,110,14,ink);
      line(g,'$5    AT    THE    DOOR',0,63,105,7,ink);
      if(r()>.65)marker(g,-50,-6,1.2,'#2d2934d8',r);
      g.restore();
    }
    // A surviving paste-up from the last block party. Tear through
    // the bottom of it to reveal the previous week's print underneath.
    const trim=seed(551+variant*177);
    g.save();g.translate(variant?231:141,variant?226:491);g.rotate(variant?.052:-.061);
    g.beginPath();g.moveTo(-112,-157);g.lineTo(112,-157);
    for(let j=0;j<=39;j++)g.lineTo(112-224*j/39,107+Math.sin(j*.117)*27+trim()*13);
    g.closePath();g.clip();
    const ink=variant?'#823828':'#263633',sheet=variant?'#e2cc9e':'#d8cda4';
    g.fillStyle=sheet;g.fillRect(-112,-157,224,319);
    g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(-104,-150,208,289);
    line(g,variant?'ESSEX MARKET':'ORCHARD ST.',0,-118,191,41,ink,'900','serif');
    line(g,variant?'FREE EVERY SUNDAY':'THE LAST SUMMER',0,-81,185,15,ink);
    g.fillStyle=ink;g.fillRect(-96,-61,192,119);
    g.fillStyle=sheet;g.beginPath();g.arc(26,-6,40,0,PI*2);g.fill();
    for(let j=0;j<16;j++){
      const h=trim()*47+12,x=-95+12*j;
      g.fillStyle=ink;g.fillRect(x,55-h,11,h);
      g.fillStyle=sheet;
      for(let t=0;t<h-5;t+=6)if(trim()<.4)g.fillRect(x+4,51-t,3,3);
    }
    line(g,variant?'MEET OUR GROWERS':'BLOCK PARTY',0,82,186,33,ink);
    g.fillStyle='#cdab737c';g.fillRect(-99,-157,31,16);g.fillRect(47,-157,53,18);
    g.fillStyle='#fff6d447';g.fillRect(-1,-157,2,300);
    g.restore();
    for(let j=0;j<24;j++) {
      const x=r()*w,y=r()*h;
      g.save();g.translate(x,y);g.rotate((r()-.5)*.44);
      const hue=paper[Math.floor(r()*8)];
      g.fillStyle=hue;
      if(j%3===0) {
        g.beginPath();g.arc(0,0,32,0,Math.PI*2);g.fill();
        g.lineWidth=2;g.strokeStyle='#352418';g.beginPath();g.arc(0,0,27,0,Math.PI*2);g.stroke();
        line(g,['LES','NO.5','UHF'][j%5%3],0,0,48,21,'#201c1b');
      } else {
        g.fillRect(-45,-17,90,34);g.fillStyle='#7a2417';g.fillRect(-42,-14,84,12);
        line(g,j%4?'WARNING':'NOTICE',0,-8,75,8,'#e6d6b4');
        line(g,j%4?'KEEP GATE CLEAR':'NO DUMPING',0,7,76,9,'#191312');
      }
      g.restore();
    }
    g.save();g.globalCompositeOperation='source-atop';
    patina(g,w,h,6+variant);
    marker(g,135,405,2.19,'#251f1e',r);
    g.restore();
    fade(g,w,h,6,.95);
  },{alphaTest:.42}));
}

// Color, lettering, subline, blade, frontage type, door, typography.
const localShops=[
  [0x7e3424,'#eee2bc','BY THE SLICE    •    HEROES    •    DINNER','PIZZA',2,1,'serif'],
  [0x973930,'#f3e6ca','COLD  BEER   •   SODA   •   LOTTO   •   ATM   •   EBT','ATM',1,-1.54],
  null,
  [0xcd973d,'#4a2b22','COCINA DOMINICANA    •    POLLO ASADO    •    CAFÉ','CAFÉ',1,-1,'serif'],
  [0x325c4a,'#e4dabe','PRESCRIPTIONS    •    PHOTO    •    GIFTS','Rx',0,3.8],
  [0x4c5658,'#dccbb1','HARDWARE   •   ELECTRIC   •   PLUMBING','KEYS',0,-3.8],
  [0x402c30,'#ceb78e','CUSTOM INK    •    OPEN LATE','INK',2,-1.6,'serif'],
  [0x2d404b,'#e1cea1','WINE  &  LIQUOR    •    EST.  1968','BAR',1,2.5,'serif'],
  [0x4b4f40,'#eadcba','VINTAGE  CLOTHING   •   BUY    SELL    TRADE','THRIFT',0,-1.5,'serif'],
  [0x923a31,'#f4ddb2','CHINESE  TAKE  OUT     •     FREE  DELIVERY     •     212  555  0140','WOK',1,1.05,'serif'],
  [0x953e36,'#f5e7c7','SANDWICHES    •    COFFEE    •    BEER    •    ATM    •    EBT','DELI',2,-1.54],
  [0x32616b,'#edddba','COIN  LAUNDRY    •    WASH  AND  FOLD    •    24  HRS','WASH',1,-2.72],
  [0x4c382c,'#f4dfb1','ROASTED IN NEW YORK    •    EST. 1992','BREW',2,2.5,'serif'],
  [0xa75430,'#e0c79c','VINYL  •  TAPES  •  TURNTABLES','LP',0,-.9],
  [0x545860,'#e2d1b5','HAIRCUTS    •    SHAVES    •    WALK  INS','CUTS',1,3.7],
  [0x453634,'#eedcc6','LIVE MUSIC   •   ENTRANCE IN BACK','LIVE',0,-3.45]
];
export const entranceX=id=>localShops[id][5];
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function signFace(g,id,name,w){
  const [paint,ink,sub]=localShops[id],bg=hex(paint);
  g.fillStyle=bg;g.fillRect(0,0,w,256);
  if(id===1||id===10){
    // These large red canopies face a much closer approach on foot. Preserve
    // the tall original name on their front drop and the trade on the slope.
    if(id===10){
      g.fillStyle='#e8d4b654';
      for(let a=0;a<w;a+=137)g.fillRect(a,0,63,193);
      g.fillStyle=bg;g.fillRect(181,32,1174,125);
    }
    g.fillStyle='#ecd0a9';g.fillRect(0,188,w,3);g.fillRect(0,250,w,2);
    line(g,sub,768,101,1240,67,ink,'bold');
    // The letters span the drop only. Keep the original street number at
    // either return and a narrow hand-painted rule on either side of it.
    const titleWidth=id===1?754:1040;
    line(g,name,770,224,titleWidth,42,'#411710','900',undefined,3,'#48211c');
    line(g,name,765,221,titleWidth,42,ink);
    for(const i of [116,1420]){
      line(g,id===10?'179':'125',i,221,97,22,'#edcf9c','900','serif');
      g.fillStyle='#ebcf997d';
      for(const y of [204,237])g.fillRect(i-56,y,112,1.8);
      if(id===1){
        line(g,i===116?'DELI':'GRILL',i===116?264:1272,222,127,17,'#edd8b7','bold');
      }
    }
    return;
  }
  if(id===0||id===14||id===12){
    g.fillStyle='#e3d1af';g.fillRect(0,0,w,256);
    for(let a=-2;a<26;a++){
      g.fillStyle=a%2?bg:id===0?'#435a47':id===14?'#963e34':'#cbad76';
      const x=a*72;g.beginPath();g.moveTo(x,196);g.lineTo(x+64,0);g.lineTo(x+108,0);g.lineTo(x+44,196);g.fill();
    }
    g.fillStyle=bg;g.fillRect(154,8,1228,182);
    g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(166,17,1204,165);
    line(g,name,771,106,1115,98,'#2c2114','900','serif',5);
    line(g,name,768,99,1115,98,ink,'900','serif');
    line(g,sub,768,225,1250,30,bg,'bold');
    return;
  }
  if(id===11){
    line(g,'SPIN CYCLE   LAUNDROMAT',778,107,1361,108,'#243736','italic 900');
    line(g,'SPIN CYCLE   LAUNDROMAT',771,102,1361,108,ink,'italic 900');
    g.fillStyle='#d1cbab';g.fillRect(17,188,w-34,2);
    line(g,'W A S H      ·      D R Y      ·      F O L D',771,222,1154,29,ink,'bold');
    return;
  }
  if(id===8){
    g.fillStyle='#d3bc90';g.fillRect(0,0,w,256);
    g.fillStyle='#282c2b';g.fillRect(0,183,w,73);g.fillRect(0,7,w,6);
    line(g,'SECOND  HAND',755,95,919,114,'#483d2f','italic 900','serif');
    line(g,'BUY    /    SELL    /    TRADE        •        VINTAGE FASHIONS',765,218,1256,29,ink);
    for(let j of [146,1382]){
      g.strokeStyle='#9e402a';g.lineWidth=5;g.strokeRect(j-96,35,192,119);
      line(g,'E S T.',j,69,114,29,'#9e402a');
      line(g,'1977',j,115,142,42,'#9e402a');
    }
    return;
  }
  if(id===9){
    // Interrupted key pattern along the frame of the Chinese take-out sign.
    g.strokeStyle='#ecc985';g.lineWidth=4;
    for(let a of [17,174])for(let x=12;x<w-44;x+=31)g.strokeRect(x,a,21,11);
    line(g,'G O L D E N   W O K',766,104,1093,107,ink,'900','serif',4,'#4d2215');
    for(let x of [110,1422]){
      g.strokeStyle=ink;g.lineWidth=5;
      g.beginPath();g.arc(x,97,47,0,2*PI);g.stroke();
      g.beginPath();g.arc(x,95,30,0,PI);
      g.moveTo(x-30,95);g.lineTo(x+30,95);
      g.moveTo(x,95);g.lineTo(x+22,64);
      g.moveTo(x-11,95);g.lineTo(x+5,60);g.stroke();
    }
    g.fillStyle=ink;g.fillRect(0,196,w,60);
    line(g,sub,768,224,1408,26,bg,'bold');
    return;
  }
  if(id===3){
    line(g,name,773,122,1114,97,'#974530','italic 900','serif',12,'#974530');
    line(g,name,770,116,1114,97,'#f2d797','italic 900','serif');
    line(g,'C O C I N A     D O M I N I C A N A',768,37,829,23,ink);
    g.fillStyle='#842e24';g.fillRect(0,196,w,60);
    line(g,'D E S A Y U N O   •   A L M U E R Z O   •   C E N A',768,224,1282,26,'#f7deab');
    return;
  }
  // The older signs were made by different trades. Preserve the panel
  // spacing, cut metal edge, stripe and letter shadows at street distance.
  if(id===4){
    g.fillStyle='#203f36';g.fillRect(0,0,w,256);
    for(const [inset,col] of [[9,'#b69661'],[17,'#dbceb2']]){
      g.lineWidth=3;g.strokeStyle=col;g.strokeRect(inset,inset,w-2*inset,256-2*inset);
    }
    for(let j=0;j<2;j++){
      const x=j?1394:142;
      for(let i=0;i<3;i++){
        g.strokeStyle=i===1?'#c49a55':'#dcd2b2';g.lineWidth=2;
        g.beginPath();g.arc(x,128,73+i*7,0,PI*2);g.stroke();
      }
      g.fillStyle='#b7a06c';g.fillRect(x-49,110,98,36);g.fillRect(x-18,79,36,98);
      for(let i=-1;i<=1;i++)g.fillRect(x+(j?-174:92),125+i*9,82,3);
    }
    line(g,'E A S T   S I D E',768,43,401,25,'#ceaf70','700','serif');
    line(g,'P H A R M A C Y',776,135,1077,105,'#101f18','900','serif',8);
    line(g,'P H A R M A C Y',768,127,1077,105,'#e7d9b5','900','serif',1);
    line(g,'R x      •      S U N D R I E S      •      P R E S C R I P T I O N S',768,209,919,22,'#ceaf70');
  }else if(id===5){
    g.fillStyle='#c79640';g.fillRect(0,0,w,256);
    for(let a=-2;a<35;a++){
      g.fillStyle='#302820';g.beginPath();g.moveTo(a*52,255);g.lineTo(a*52+21,227);g.lineTo(a*52+43,227);g.lineTo(a*52+22,255);g.fill();
    }
    g.fillStyle='#253333';g.fillRect(204,11,w-230,206);
    line(g,'MILLER',104,106,173,54,'#332619','900','serif');
    line(g,'ORCHARD  ST',104,162,147,21,'#392d25');
    line(g,'REPAIR & SUPPLY',855,91,1180,119,'#e0cb9f','italic 900');
    line(g,sub,855,185,1050,27,'#daa761');
  }else if(id===6){
    for(const x of [181,1355]){
      // Two stars on the tattooist's canvas.
      for(let i=0;i<8;i++){
        g.save();g.translate(x,95);g.rotate(i*PI/4);
        g.fillStyle=i%2?'#b0764b':'#ddbd84';
        g.beginPath();g.moveTo(0,0);g.lineTo(-19,19);g.lineTo(0,i%2?57:78);g.lineTo(19,19);g.fill();g.restore();
      }
    }
    line(g,'B L A C K F I N',768,51,742,44,ink,'bold','serif');
    line(g,'T A T T O O',771,141,829,91,'#aa584c','bold','serif',9);
    line(g,'T A T T O O',766,136,829,91,'#ebc899','bold','serif');
  }else if(id===7){
    g.fillStyle='#ddd1a7';g.fillRect(0,3,w,4);g.fillRect(0,184,w,4);
    for(const x of [137,1399]){
      g.fillStyle=ink;g.beginPath();g.arc(x,92,69,0,PI*2);g.fill();
      g.fillStyle=bg;g.beginPath();g.arc(x+27,78,58,0,PI*2);g.fill();
    }
    line(g,'Blue Moon',771,92,955,113,'#100d0a','italic 900','serif',4);
    line(g,'Blue Moon',765,86,955,113,ink,'italic 900','serif');
  }else if(id===13){
    g.fillStyle='#e6cf98';g.fillRect(0,0,w,256);
    for(const x of [128,1408]){
      for(let j=0;j<9;j++){
        g.fillStyle=j===8?'#b45231':j%2?'#131b1b':'#372d24';
        g.beginPath();g.arc(x,129,j===8?32:92-6*j,0,PI*2);g.fill();
      }
      g.fillStyle='#d6bf89';g.fillRect(x-6,123,12,12);
    }
    for(const [j,hue] of ['#cc8433','#a4431e','#71381e','#241d18'].entries()){
      line(g,'HI-FI  RECORDS',742+10*j,98+6*j,985,124,hue,'italic 900');
    }
    line(g,'LPs    /    45s    /    OPEN REEL    /    HI-FI SERVICE',767,218,918,29,'#473727');
  }else if(id===15){
    g.fillStyle='#252120';g.fillRect(0,0,w,256);
    // The last hand-set gig listing has missing letters and half the bulbs.
    for(let x=16;x<w;x+=26)for(const y of [13,241]){
      g.fillStyle=(x*y%7)>2?'#c8a15e':'#544433';
      g.beginPath();g.arc(x,y,6,0,PI*2);g.fill();
    }
    line(g,'THE',413,63,295,46,'#bc5a36','900','serif');
    line(g,'CELLAR',412,152,694,110,'#edc78a','bold','serif');
    g.fillStyle='#d2c7a8';g.fillRect(807,24,703,207);
    for(const y of [87,152]){g.fillStyle='#4a3c33';g.fillRect(810,y,699,4)}
    for(const [j,t] of ['F R I     2 2     •    $ 5','N I G H T   S H I F T','D O O R S      9   P M'].entries())
      line(g,t,1155,56+j*65,561,44,j===1?'#923324':'#221c18','bold','monospace');
  }
}

// Underneath the escapes, a steep angle hides the canopy name. The
// painter repeated it on the front drop with narrow service copy.
function dropArt(g,id){
  const drop={
    0:['SLICE SHOP','ORCHARD  PIZZA','SINCE 1962','#792d24','#eee0b9'],
    3:['DESAYUNO','La Estrella','COMEDOR','#862f21','#fae5ae'],
    6:['BLACKFIN','T A T T O O','CUSTOM INK','#281a1c','#e4bc83'],
    7:['SPIRITS','BLUE MOON  BAR','EST. 1968','#d1b881','#1d3035'],
    9:['TAKE OUT','GOLDEN  WOK','DELIVERY','#e0c992','#6b2219'],
    11:['COIN LAUNDRY','S P I N   C Y C L E','WASH • FOLD','#2e555d','#efe6ca'],
    14:['SHAVES','BARBER SHOP','WALK INS','#2b333c','#e4d5ad']
  }[id];
  if(!drop)return;
  const [a,b,c,bg,ink]=drop;
  g.fillStyle=bg;g.fillRect(0,196,1536,60);
  g.fillStyle=ink;g.fillRect(0,197,1536,2);
  line(g,a,191,224,273,22,ink);
  line(g,c,1345,224,265,22,ink);
  for(const x of [368,1168]){
    g.save();g.translate(x,223);g.rotate(PI/4);g.fillRect(-6,-6,12,12);g.restore();
  }
  line(g,b,768,223,701,38,ink,id===3||id===11?'italic 900':'900',id===11?'sans-serif':'serif');
}

// Printed gutters follow the ribs of the frame. Corrosion runs down in small
// groups from upholstery staples. The lower double-stitched edge catches dirt.
function awningWear(g,w,id,r){
  // The canvas is stretched over six struts. The shaded pocket under
  // each seam widens as tension falls toward the turned-under binding.
  const strain=seed(307+id*193);
  for(let j=0;j<=5;j++){
    const x=j*w/5,spread=31+strain()*32;
    const fold=g.createLinearGradient(x-spread,0,x+spread,0);
    fold.addColorStop(0,'#311a1400');fold.addColorStop(.36,'#2e201748');
    fold.addColorStop(.5,'#f7e6c052');fold.addColorStop(.54,'#24150f63');
    fold.addColorStop(1,'#25191700');
    g.fillStyle=fold;g.fillRect(x-spread,0,spread*2,256);
    for(let k=0;k<8;k++){
      const start=x+(strain()-.5)*46,drift=strain()*28-14;
      const reach=89+strain()*150,width=2+strain()*12;
      g.beginPath();g.moveTo(start,0);
      g.quadraticCurveTo(start+drift,reach*.62,start+drift*.8,reach);
      g.lineTo(start+width,0);
      g.fillStyle=k%2?'#f9ead028':'#38180935';g.fill();
    }
  }
  for(let j=0;j<11;j++){
    const x=1+j*(w-2)/10;
    g.fillStyle='#1e17154b';g.fillRect(x-2,0,3,256);
    g.fillStyle='#f5dcad75';g.fillRect(x+1,0,1,256);
    for(let y=0;y<247;y+=5)g.fillRect(x-4,y,1,3);
    const length=r()**2*131+17;
    const stain=g.createLinearGradient(0,0,0,length);
    stain.addColorStop(0,'#3c1f13ae');stain.addColorStop(1,'#69321900');
    g.fillStyle=stain;
    for(let i=0;i<10;i++)g.fillRect(x-21+r()*41,0,2+r()*4,length*(1-r()*.82));
  }
  g.fillStyle='#f3d9b479';
  for(let x=0;x<w;x+=6)for(let y of [3,194,249])g.fillRect(x,y,4,1);
  // Bleached selvedge, brass grommets and dark runoff just below the
  // crossbar. Hand-sewn patches bridge the weak spots at the supports.
  for(let j=0;j<=5;j++){
    const x=10+j*(w-20)/5;
    const streak=g.createLinearGradient(0,201,0,253);
    streak.addColorStop(0,'#53230d75');streak.addColorStop(1,'#35261200');
    g.fillStyle=streak;g.fillRect(x-4,201,8,52);
    for(const [offset,radius,color] of [[2,5,'#301c19b0'],[0,5,'#be9b5e'],[0,3,'#281b15']]){
      g.fillStyle=color;g.beginPath();g.arc(x,201+offset,radius,0,PI*2);g.fill();
    }
    if((id+j)%4===2){
      g.save();g.translate(x,171);g.rotate(.09*Math.cos(id+j));
      g.fillStyle='#241b1677';g.fillRect(-29,-17,61,39);
      g.fillStyle=id%2?'#a88664cf':'#624e3ccf';g.fillRect(-28,-17,59,37);
      g.fillStyle='#cab881';
      for(let u=-25;u<26;u+=4)for(let v of [-14,16])g.fillRect(u,v,2,1);
      for(let v=-12;v<16;v+=4)for(let u of [-25,27])g.fillRect(u,v,1,2);
      g.restore();
    }
  }
  // Broad folds and mottled sun bleaching between seams.
  for(let j=0;j<139;j++){
    const x=r()*w,y=r()*228,h=r()*49+14;
    const grad=g.createRadialGradient(x,y,0,x,y,h);
    grad.addColorStop(0,j%3?'#f3dbad32':'#32251d3a');
    grad.addColorStop(1,'#ccb79600');
    g.fillStyle=grad;g.fillRect(x-h,y-h,h*2,h*2);
  }
  // Frays break the silhouette rather than leaving rectangular alpha edges.
  g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';
  for(let j=0;j<14;j++){
    const x=r()*w,length=3+r()**3*14;
    for(let i=-10;i<=10;i++)g.fillRect(x+i,256-r()*length*(1-Math.abs(i)/10),1,19);
  }
  if([0,8,10,11,14].includes(id)){
    const x=91+143*(id%6);
    g.beginPath();g.moveTo(x-4,256);g.lineTo(x+19,220);g.lineTo(x+22,198);
    g.lineTo(x+21,226);g.lineTo(x+12,249);g.lineTo(x+46,256);g.fill();
  }
  g.restore();
}
// One sheet for stiff fascia signs and one for canvas roofs. The valances
// can move as distinct pieces of cloth while sharing one shader and atlas.
// Six cloth signs and one panel get the full 1536 x 256 print. Pack
// smaller 768 x 128 prints into quadrants of the last row on each sheet.
const canvasRows=[0,1,3,9,10,11,6,7,14],metalRows=[8,4,5,13,15];
const wording={0:'ORCHARD PIZZA',1:'BODEGA',3:'LA ESTRELLA',10:'DELI  •  GROCERY',14:'BARBER SHOP'};
function slot(id,cloth){
  const row=(cloth?canvasRows:metalRows).indexOf(id),full=cloth?6:1;
  const small=row-full;
  return small<0?[0,row,1]:[(small%2)*.5,full+(small>>1)*.5,.5];
}
function register(geometry,id,cloth){
  const [x,y,scale]=slot(id,cloth),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,
    x+scale*(.005+.99*uv.getX(i)),
    1-(y+scale*(.018+.964*(1-uv.getY(i))))/(cloth?7:2));
  return geometry;
}
function lettering(k,cloth){
  return once(cloth?'canopy-roll':'wall-tins',()=>{
    const labels=cloth?canvasRows:metalRows;
    const material=k.canvas(1536,cloth?1792:512,g=>{
      for(const id of labels){
        const [x,y,scale]=slot(id,cloth),r=seed(id*13),w=1536;
        g.save();g.translate(x*w,y*256);g.scale(scale,scale);
        g.beginPath();g.rect(0,0,w,256);g.clip();
        signFace(g,id,wording[id],w);
        if(cloth)dropArt(g,id);
        // Uneven seams, runoff stains and sun-faded patches.
        const exposure=g.createLinearGradient(0,0,0,256);
        exposure.addColorStop(0,'#170f0cb7');exposure.addColorStop(.22,'#31190d24');
        exposure.addColorStop(.64,'#ffefcd13');exposure.addColorStop(1,'#2d201d52');
        g.fillStyle=exposure;g.fillRect(0,0,w,256);
        for(let a=0;a<96;a++){
          const x=r()*w;
          g.fillStyle=a%3?'#2a1b1411':'#ffefcc10';
          g.fillRect(x,0,1+r()*13,18+r()*186);
        }
        if(!cloth)for(let a=0;a<=8;a++){
          g.fillStyle='#170f113d';g.fillRect(a*192,0,2,256);
          g.fillStyle='#fffac72f';g.fillRect(a*192+2,0,2,256);
        }
        patina(g,w,256,id+7);
        for(let x=15;x<w;x+=177){
          g.fillStyle='#3d251a66';g.beginPath();g.arc(x,11,7,0,PI*2);g.fill();
          g.fillStyle='#bea983bc';g.beginPath();g.arc(x+2,9,3,0,PI*2);g.fill();
        }
        fade(g,w,256,id+1,.99);
        g.globalCompositeOperation='destination-over';g.fillStyle='#938474';g.fillRect(0,0,w,256);
        g.globalCompositeOperation='source-over';
        if(cloth)awningWear(g,w,id,r);
        g.restore();
      }
    },{roughness:cloth?.875:.656,side:cloth?T.DoubleSide:T.FrontSide,alphaTest:cloth?.47:0,
      normalMap:k.mats.metal.normalMap,normalScale:new T.Vector2(.128,.224),
      metalness:cloth?0:.158});
    if(cloth)tieCanopy(k,material);
    return material;
  });
}
const blades=[0,3,4,7,9,11,13];
function bladePrint(g,id,j){
  const [paint,ink,,word]=localShops[id];
  const w=256,h=128;
  g.save();
  g.translate(768+(j%2)*192+1,Math.floor(j/2)*96+1);g.scale(190/256,94/128);
  g.beginPath();g.rect(0,0,w,h);g.clip();
  g.fillStyle=ink;g.fillRect(0,0,w,h);
  g.strokeStyle=hex(paint);g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
  line(g,word,128,64,Math.min(211,76*word.length),71,hex(paint),'900');
  fade(g,w,h,id+8,.9);
  g.globalCompositeOperation='destination-over';g.fillStyle='#756557';g.fillRect(0,0,w,h);
  g.restore();
}
function projectingSign(k,id,x,y,side){
  const j=blades.indexOf(id);
  const face=new T.PlaneGeometry(1.285,.605),uv=face.attributes.uv;
  for(let i=0;i<4;i++){
    const u=768+(j%2)*192+2+uv.getX(i)*188;
    const v=Math.floor(j/2)*96+2+(1-uv.getY(i))*92;
    uv.setXY(i,u/2048,1-v/2048);
  }
  k.mesh(face,x+side*.059,y,1.025,W,handbills(k),0,side*PI/2);
}
function pressedSteel(k){
  return once('pressed',()=>k.composite(768,512,(g,w,h)=>{
    const r=seed(814);
    g.fillStyle='#c7bfb1';g.fillRect(0,0,w,h);
    for(let j=0;j<26;j++){
      let y=j*h/26;
      g.fillStyle='#392d28';g.fillRect(0,y,w,2);
      g.fillStyle='#e6dcc9';g.fillRect(0,y+2,w,2);
      g.fillStyle=j%5?'#352d2114':'#645e4938';g.fillRect(0,y+4,w,14);
    }
    for(let a=0;a<650;a++){
      g.fillStyle=a%4?'#3f2e1e17':'#e8e8df16';
      let x=r()*w,y=r()*h;
      g.fillRect(x,y,.7+r()*4,r()*75);
      if(a%4===0)g.fillRect(x,y,14+r()*69,1+r()*2);
    }
    for(let a=0;a<3;a++)marker(g,r()*500,65+r()*423,1.4+r()*2,'#392f29a8',r);
    for(let a=0;a<2;a++){
      let dark=g.createLinearGradient(0,0,a?w:0,a?0:h);
      dark.addColorStop(0,'#180f10ab');dark.addColorStop(.14,'#251f1315');
      dark.addColorStop(.86,'#1918161d');dark.addColorStop(1,'#271813a2');
      g.fillStyle=dark;g.fillRect(0,0,w,h);
    }
    fade(g,w,h,71,.55);g.globalCompositeOperation='destination-over';g.fillStyle='#533e2f';g.fillRect(0,0,w,h);
  },{metalness:.29,roughness:.58}));
}
// Bake the seven paint layers onto one galvanized roll-up sheet atlas. The
// same bent steel surface carries both the ridged highlights and pigment.
function shutterAtlas(k) {
  return once('gate-atlas',()=>k.canvas(1792,1792,(g)=>{
    const w=896,h=448;
    const base=pressedSteel(k).map.image;
    for(let i=0;i<8;i++){
      const r=seed(215+i);
      g.save();g.translate((i%2)*w,Math.floor(i/2)*h);g.beginPath();g.rect(0,0,w,h);g.clip();
      g.drawImage(base,0,0,w,h);
      g.fillStyle=['#34191536','#21403952','#63333239','#68452f2b','#55503e36','#3728244c','#1e344f49','#2e231e32'][i];
      g.fillRect(0,0,w,h);
      marker(g,44,68,3.5,'#281d1add',r);marker(g,581,312,3.2,'#563c29cd',r);
      for(let t=0;t<2;t++)marker(g,r()*w,r()*h,2.5+r(),'#c4a890c6',r);
      if(i<7){
        const m=graffiti(k,i).map.image;
        g.globalAlpha=.92;
        g.drawImage(m,15+r()*42,33+r()*44,768+r()*47,307+r()*47);
        g.globalAlpha=1;
      }
      marker(g,51,330,2.29,'#211d1b',r);
      marker(g,627,103,1.86,'#f2ebdbaf',r);
      for(let j=0;j<26;j++){
        const y=j*h/26;
        g.fillStyle='#1c1816a1';g.fillRect(0,y,w,2);
        g.fillStyle='#fff1cd54';g.fillRect(0,y+2,w,1.27);
        g.fillStyle='#1d151325';g.fillRect(0,y+6,w,4);
      }
      // Slat catches, scoured channels and the rub left by a stiff guide.
      // The same defects cross the paint and original galvanized finish.
      const track=seed(811+i);
      for(const side of [-1,1]){
        g.save();
        if(side===1){g.translate(w,0);g.scale(-1,1)}
        for(let x=12;x<62;x+=2){
          g.fillStyle=track()<.66?'#51270947':'#e0cfab44';
          g.fillRect(x,track()*53,.5+track(),h-track()*161);
        }
        for(let j=0;j<26;j++){
          const y=(j+.51)*h/26;
          g.fillStyle='#49302393';g.fillRect(32,y-3,17,6);
          g.fillStyle='#b38257';g.fillRect(34,y-3,13,2);
          g.fillStyle='#211b19';g.fillRect(37,y-2,8,3);
          g.fillStyle='#dfc79c94';g.fillRect(38,y+1,7,1);
        }
        g.restore();
      }
      for(let j=0;j<4;j++){
        const x=track()*w,y=track()*h;
        for(let p=0;p<23;p++){
          const u=track()*101,v=7*track()+u*(.014+.017*i);
          g.fillStyle='#432918a3';g.fillRect(x+u,y+v,3+track()*8,2);
          g.fillStyle='#d7bf90bd';g.fillRect(x+u,y+v+1,track()*8,1);
        }
      }
      patina(g,w,h,33+i);
      // Oxidation is heaviest against the sill and in the guide channels.
      const grad=g.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#1a1410bb');grad.addColorStop(.22,'#281e1b04');grad.addColorStop(.77,'#29191204');grad.addColorStop(1,'#261e0fc1');
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      g.restore();
    }
  },{metalness:.22,roughness:.84,roughnessMap:k.mats.iron.roughnessMap,
    normalMap:k.mats.iron.normalMap,normalScale:new T.Vector2(.29,.31)}));
}
function shutter(k,x,w,id,bay,hero){
  if(bay===displayBay[id])return display(k,x,w,id,hero);
  const width=w-.08, height=2.53;
  if(supplies[id]===bay&&w>1.79)aidStation(k,id,x-w*.173,w);
  // Galvanized shutter box and guide returns. A few seized lock plates
  // have been replaced by bolted oak storm braces.
  for(const side of [-1,1]){
    const u=x+side*(width/2-.034);
    k.box(u,2.315,.028,.041,2.453,.027,0xbdb7a7,'metal');
    k.box(u,3.522,.121,.102,.248,.229,0x99876b,'iron');
    for(const y of [1.422,2.307,3.213])k.plane(u,y,.043,.017,.018,0xb39c6b,'metal',0,0,.785);
  }
  if(bay!==supplies[id]&&((id+bay)%3===1||id===15)){
    for(let j=0;j<2;j++){
      const h=1.318+.247*j,t=Math.sin(id+j*9)*.139/w;
      k.box(x,h,.071,width-.004,.177,.042,j?0xbb9770:0x887764,'wood',0,0,t);
      for(let s of [-1,1]){
        const u=s*(width*.5-.05);
        k.cyl(x+u,h+u*t,.097,.018,.018,0x97826c,'iron',6,PI/2);
      }
    }
  }
  // A gate hit by floating debris still runs in both jambs. Its centre is
  // bowed inward next to the flood line. Keep the paint registered on it.
  const bent=(id+bay)%2===1,m=bent?3:1;
  const sheet=new T.PlaneGeometry(width,height,m,52);
  const p=sheet.getAttribute('position');
  // Give each overlapping slat a pressed lip. Stamped shoulders have a
  // different normal from the recessed seam, even at low sun angles.
  const shades=new Float32Array(p.count*3),dent=42+((id+bay*3)%7);
  for(let j=0;j<p.count;j++){
    const row=Math.floor(j/(m+1)),u=j%(m+1);
    const d=bent&&u>0&&u<m?Math.exp(-((row-dent)**2)*.12)*(u===1?.113:.046):0;
    const lip=row%2,shade=(lip?1.12:.74)*(1-.66*d);
    p.setZ(j,lip*.021-d);
    p.setY(j,p.getY(j)+d*.175+lip*.021);
    shades.fill(shade,3*j,3*j+3);
  }
  sheet.setAttribute('color',new T.BufferAttribute(shades,3));
  sheet.computeVertexNormals();
  // A shared strip vertex averages two opposite folds almost flat.
  // Tip it toward the rolled edge while retaining the larger bend.
  const normal=sheet.attributes.normal;
  for(let j=m+1;j<normal.count-m-1;j++){
    const row=Math.floor(j/(m+1)),slope=row%2?-.202:.378;
    normal.setY(j,normal.getY(j)+slope);
  }
  sheet.normalizeNormals();
  const idx=w>2.05&&(hero||bay===(id%2)||bay===2)?(id*3+bay*4+(id===9?3:0))%7:7;
  const uv=sheet.attributes.uv;
  for(let j=0;j<uv.count;j++){
    const u=uv.getX(j),v=uv.getY(j);
    uv.setXY(j,(idx%2+.005+.99*u)*.5,(3-(idx>>1)+.004+.992*v)*.25);
  }
  const tint=[0xf1e8df,0xddd9cd,0xf3f1fa,0xeae7cd,0xffffed][(id+bay*3)%5];
  k.mesh(sheet,x,2.285,-.101,tint,shutterAtlas(k));
  for(let side of [-1,1]){
    k.box(x+side*(width/2-.03),2.28,-.035,.072,2.58,.11,0x908777,'iron');
    if(hero){
      k.box(x+side*(width/2-.106),1.14,-.032,.1,.21,.106,0x7d7367,'metal');
      k.cyl(x+side*(width/2-.106),1.17,.035,.025,.035,0xc2b081,'metal',8,PI/2);
    }
  }
  k.box(x,1.064,-.032,width,.085,.104,0xada08e,'iron');
  salt(k,x,1.137,-.066,width-.153,.354,0x958068);
  k.box(x,3.56,.066,width,.21,.205,0x918776,'iron');
  if(hero){
    k.box(x,1.215,-.022,.29,.029,.035,0x665d52,'metal');
    for(const i of [-1,1])k.box(x+i*.135,1.215,-.064,.03,.03,.111,0x665d52,'metal');
  }
}

// The valance moves below the front crossbar. The roof fabric stays tied to its ribs.
function tieCanopy(k, sign){
  const gust=once('awning-gust',()=>{
    const state={value:new T.Vector2()};
    k.tick((elapsed,dt,wind)=>state.value.set(elapsed,wind));
    return state;
  });
  sign.onBeforeCompile=shader=>{
    shader.uniforms.uValance=gust;
    // The ink is screen-printed on one face only. Use the cloth backing
    // colour on the underside, retaining the normal detail and torn edge.
    shader.uniforms.uBacking={value:canvasRows.map(id=>new T.Color(localShops[id][0]).lerp(new T.Color(0xb4936c),.21))};
    shader.fragmentShader='varying vec3 backDye;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if(!gl_FrontFacing)diffuseColor.rgb=backDye;
    `);
    shader.vertexShader='uniform vec2 uValance; uniform vec3 uBacking[9]; varying vec3 backDye;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float gustPhase = 2.3 * uValance.x - position.z * 1.28;
      float row = (1.0 - uv.y)*7.0;
      float tile = row < 6.0 ? row :
        6.0 + 2.0*floor((row-6.0)*2.0) + floor(uv.x*2.0);
      backDye = uBacking[min(8,int(tile))];
      float freeHem = smoothstep(0.755,0.982,fract(row < 6.0 ? row : row*2.0));
      float flutter = (0.008 + 0.025*uValance.y) * freeHem *
        (sin(gustPhase) + 0.39*sin(gustPhase*2.8 + 0.41 * position.z));
      transformed.x += flutter;
      transformed.y += 0.23 * abs(flutter);
    `);
  };
}
function awning(k,b,id){
  const type=localShops[id][4],sign=lettering(k,type);
  const w=b.inside?(id===1?9.28:11.48):10.22-b.i*.081;
  const c=b.inside?(id===1?1.1:0):b.side===1?-.19:.2;
  const z=b.inside?1.145:b.escape?.875:id===3?1.287:id===11?1.037:type===1?1.18:.963;
  if(type)k.shelter(c,3.85,z*.5,w,z);
  const {box,rod,mesh,plane,beam}=k;
  if(!type){
    box(c,4.128,.184,w+.17,1.12,.253,0x817c70,'iron');
    mesh(register(new T.PlaneGeometry(w,1.018),id,false),c,4.13,.317,W,sign);
    for(let s of [-1,1]){
      box(c,4.128+.548*s,.306,w+.255,.058,.146,0xa18e77,'metal');
      if(b.hero)for(let x=-4;x<=4;x+=2)k.cyl(c+x,4.128+.54*s,.39,.02,.019,0x83745c,'metal',6,PI/2);
    }
  }else{
    const top=4.776,rise=b.inside?.473:id===0?.809:id===11?.85:type===1?.777:.672,head=top-rise;
    const fall=b.inside?.603:id===11?.404:id===3?.472:type===1?.423:.436;
    const n=b.hero?100:50;
    // Small sags, shallow scallops and uneven valance hems between ribs.
    const banner=new T.PlaneGeometry(w,1,n,4);
    const fabric=new Float32Array(banner.attributes.position.count*3);
    const p=banner.attributes.position,uv=banner.attributes.uv;
    for(let j=0;j<p.count;j++){
      const row=Math.floor(j/(n+1)), u=uv.getX(j),sag=Math.abs(Math.sin(u*PI*5)),fold=Math.sin(u*PI*53+id);
      const wave=Math.abs(Math.sin(25*u*PI))*(type===2||id===11?.062:.021)+.009*Math.sin(u*119+id);
      const loose=sag*(.84+.29*Math.cos(u*18+id)+.18*Math.sin(u*41-id));
      const y=[top,top-rise*.466-loose*.098,head-sag*.015,head-fall*.6-loose*.04,head-fall-wave-loose*.071][row];
      const depth=[.122,z*.47+.055-.021*sag,z,z+.022*fold,z+.036*fold-.047*loose][row];
      p.setY(j,y);p.setZ(j,depth);
      uv.setY(j,[1,.69,.236,.097,0][row]);
      const v=[.47,.93,1.13,.87,.73][row]+.118*fold-.091*loose;
      fabric.fill(v,3*j,3*j+3);
    }
    banner.setAttribute('color',new T.BufferAttribute(fabric,3));
    banner.computeVertexNormals();
    mesh(register(banner,id,true),c,0,0,W,sign);
    if(b.inside)box(c,4.164,.028,w,1.154,.054,0x65523b,'iron');
    box(c,top+.02,.116,w+.095,.081,.128,0xa3917d,'metal');
    box(c,head-.032,z-.055,w,.062,.086,0x9f886c,'iron');
    for(let j=0;j<=5;j++){
      const x=c+w*(j/5-.5);
      beam([x,top-.041,.126],[x,head-.06,z-.066],.044,.051,0x8c826d,'metal');
      rod([x,head-.356,.031],[x,head-.07,z-.089],.019,0x736150,'metal',5);
      box(x,head-.356,.061,.071,.151,.079,0x927959,'iron');
      if(j===0||j===5){
        const side=new T.BufferGeometry();
        side.setAttribute('position',new T.Float32BufferAttribute([0,top-.025,.127,0,head-.055,.127,0,head,z-.022],3));
        side.setAttribute('uv',new T.Float32BufferAttribute([.026,1,.026,.245,.048,.245],2));
        side.computeVertexNormals();mesh(register(side,id,true),x,0,0,W,sign);
      }
    }
  }
  if(blades.includes(id)){
    const x=b.side*5.36, y=4.099;
    box(x,y+.511,.896,.073,.072,1.68,0x9a856d,'iron');
    box(x,y+.25,.154,.16,.74,.15,0x948169,'iron');
    rod([x,y+.595,.24],[x,y+.526,1.375],.017,0x796850,'metal');
    if([0,3,7,11,13].includes(id)){
      for(const s of [-1,1])box(x,y+.365,1.025+s*.159,.025,.244,.025,0x917962,'metal');
      medallion(k,id,x,y-.044,1.025,.405);
    }else{
      box(x,y,1.025,.11,.654,1.331,0x9f9684,'iron');
      for(let s of [-1,1]){
        box(x,y+.405,1.025+s*.48,.025,.179,.025,0x917962,'metal');
        projectingSign(k,id,x,y,s);
      }
    }
  }
  if(b.hero){
    const lx=localShops[id][5],ly=b.inside?4.01:3.349,lz=type?.372:.263;
    box(lx,ly+.07,lz,1.35,.071,.191,0xbdac8f,'metal');
    box(lx,ly,lz,1.209,.04,.064,id%2?0xc4f5ed:0xffdfa6,k.glow(W,1.6));
    if(!b.inside&&id%2)k.light(lx,ly-.07,lz+.076,0xd3fbef,1.95,3.45);
    else k.spill(lx,ly-.07,lz+.076,id%2?0xd3fbef:0xffe0af,1.81,3.15);
    for(let i of [-1,1]){
      box(lx+i*.451,ly+.08,lz/2,.046,.06,lz,0x897558,'iron');
      box(lx+i*.615,ly,lz,.051,.082,.088,0x7d6c5b,'metal');
    }
  }
}

// Street condenser above the bodega's missing left canopy bay.
function serviceSleeve(k){
  const {box,cyl,beam}=k;
  const shell=0xbeb09b,bracket=0x826a51;
  box(-4.617,4.226,.053,1.86,1.11,.089,0x353732,'metal');
  box(-4.606,4.247,.307,1.123,.638,.459,shell,'metal');
  box(-4.665,4.249,.539,.971,.534,.016,0x282923,'metal');
  for(let j=-3;j<=3;j++)box(-4.671+j*.141,4.248,.558,.013,.518,.019,0x736f64,'iron');
  for(let j=-8;j<=8;j++)box(-4.664,4.246+j*.029,.574,.941,.008,.03,0x958d7c,'metal',.36);
  for(let side of [-1,1]){
    const x=-4.619+side*.416;
    box(x,3.884,.336,.059,.062,.547,bracket,'iron');
    beam([x,3.643,.113],[x,3.855,.531],.04,.046,bracket,'iron');
    cyl(x,3.887,.616,.021,.019,shell,'metal',6,PI/2);
    for(let j=0;j<6;j++)box(-4.607+.565*side,4.223,.246+j*.041,.011,.268,.022,0x4c493c,'metal');
  }
  transfer(k,1,8,-4.085,4.439,.539,.069,.042);
  box(-3.759,4.15,.154,.261,.391,.13,0x645848,'metal');
  transfer(k,1,8,-3.759,4.194,.222,.203,.123);
  for(let s of [0,1]){
    let a=[-4.065,3.981,.236];
    for(let j=1;j<=8;j++){
      const t=j/8,b=[-4.065+(.289+s*.064)*t,3.981-(.216+s*.088)*Math.sin(PI*t),.236-.053*t];
      beam(a,b,.023,.023,0x2b241d,'plain');a=b;
    }
  }
}

// At both entrances the width and end returns leave the old fire escape
// and the aisle to the ladder clear. Keep the district random stream aligned.
export function shopCanopy(k,deli){
  for(let i=0;i<(deli?144:148);i++)k.rand();
  const id=deli?10:1;
  if(!deli)serviceSleeve(k);
  // The volunteer rota went up between the old lottery and ATM signs.
  // Keep the jambs and the full swing of the shop door clear.
  scrawl(k,id,-3.019,2.352,-.047);
  transfer(k,id,0,1.113,3.127,-.041,1.028,.408);
  for(const s of [-1,1])k.box(1.113+s*.403,3.443,-.052,.012,.239,.016,0x574942,'iron');
  k.box(1.113,3.126,-.051,1.073,.447,.014,0x7f755d,'metal');
  for(const [lo,hi] of [[-5.64,-2.59],[-.61,5.64]]){
    const mid=(lo+hi)*.5;
    salt(k,mid,1.173,.059,hi-lo-.066,.342,0xc7b396);
    k.box(mid,1.811,.119,hi-lo,.031,.106,0x92785a,'iron');
    k.box(mid,3.546,.022,hi-lo,.045,.128,0xaca08e,'metal');
    const n=Math.ceil((hi-lo)/1.57);
    for(let i=1;i<n;i++){
      const u=lo+(hi-lo)*i/n;
      for(const s of [-1,1])k.box(u+.038*s,2.72,-.045,.012,1.651,.024,0x272620,'plain');
    }
  }
  awning(k,{name:deli?'DELI  •  GROCERY':'BODEGA',hero:true,inside:true,side:deli?1:-1,i:deli?2:1},id);
}

// Every shop has its own surviving price card, gate notice and window transfers.
// Put them all on one masked surface so a block only needs one draw for paper.
const cards=[
  ['ORCHARD','SLICE SHOP','Plain    2.50','Calzone    6','White Pie    16','Extra Topping    1','NY STYLE','PIZZA'],
  ['ESSEX','FRESH DAILY','Coffee    1.00','Bagels    1.75','Milk    2.50','Roll    .75','HOT & COLD','DELI'],
  null,
  ['ESTRELLA','ALMUERZO','Pollo Guisado    7','Arroz y Frijoles    4','Mofongo    9','Empanadas    3','DESAYUNO','CAFÉ'],
  ['ORCHARD','PHARMACY','Prescriptions','Vitamins','First Aid','Photo / Film','FREE DELIVERY','Rx'],
  ['H. MILLER','SUPPLY CO.','Cut Keys    3','Pipe & Valve','Lock Repair','Tools / Paint','SINCE 1933','KEYS'],
  ['BLACKFIN','TATTOO','Custom Work','Fine Line','Traditional','Flash Days','NEW YORK','INK'],
  ['BLUE MOON','WINE & SPIRITS','Bourbon    18','Rye    26','Pinot Noir    15','Brut    20','WINE SHOP','21+'],
  ['VINTAGE','SECOND HAND','All Denim    10','Velour    14','Dresses    8','Tees    5','FINAL SALE','50%'],
  ['GOLDEN','LUNCH SPECIAL','Sesame Chicken    6','Wonton Soup    2','Egg Roll    1.50','Fried Rice    3','TAKE OUT','WOK'],
  ['DELI','GRILL','Coffee    1.00','Bagels    1.75','Milk    2.50','Roll    .75','COLD CUTS','EBT'],
  ['SPIN CYCLE','LAUNDROMAT','Wash    2.75','Dry    .25','Fold    1 / lb','Soap    .50','SELF SERVICE','24h'],
  ['MERCER','SINGLE ORIGIN','Cold Brew    3','Espresso    2','Latte    4','Drip    2.50','FRESH DAILY','CAFÉ'],
  ['HI-FI','NEW RELEASES','April 12    East End','May 16    The Tides','May 20    Low Sun','June 6    Aleph','WE BUY VINYL','LP'],
  ['ESSEX','BARBER SHOP','Cut    18','Shave    8','Fade    16','Buzz    10','WALK IN','CUT'],
  ['THE CELLAR','IN CONCERT','APR   3      STATIC','APR  12      JUDE','APR  20      FLUME','APR  27      ALCHEMY','SHOWS AT 9','LIVE']
];
function handbills(k){
  return once('window-cards',()=>k.canvas(2048,2048,(g)=>{
    streetPrint(g);
    // The apartment has no shop card. Use its unused row on the
    // transfer sheet for weatherproof faceplates and inspection stickers.
    g.save();g.translate(1540,260);
    g.fillStyle='#aea390';g.fillRect(0,0,111,116);
    g.strokeStyle='#5e5748';g.strokeRect(4,4,103,108);
    g.fillStyle='#2c2b25';
    for(let v=0;v<6;v++)for(let u=0;u<16;u++)g.fillRect(11+u*5.7,13+v*6,3.6,3);
    g.fillRect(11,52,89,20);g.fillStyle='#ded2ab';g.fillRect(13,54,85,16);
    line(g,'P U S H   /   B E L L',55,62,78,10,'#393933');
    g.fillStyle='#4f493e';g.fillRect(13,77,29,22);
    g.fillStyle='#83482d';g.fillRect(16,80,23,15);
    for(const u of [6,104])for(const v of [7,109]){
      g.fillStyle='#542e21';g.fillRect(u-2,v,5,5);
      g.fillStyle='#f7deb0';g.fillRect(u-1,v,4,2);
    }
    g.translate(126,0);
    g.fillStyle='#d8c9a4';g.beginPath();g.arc(58,58,56,0,PI*2);g.fill();
    g.translate(58,58);
    for(let i=0;i<41;i++){
      g.save();g.rotate((i-20)*.115);g.fillStyle=i>33?'#a13020':'#353128';
      g.fillRect(-1.4,-51,2.8,i%5?6:12);g.restore();
    }
    line(g,'PSI',0,28,28,10,'#403e36');
    g.fillStyle='#423520';g.beginPath();g.arc(0,0,5,0,PI*2);g.fill();
    g.translate(73,-58);g.fillStyle='#c4a457';g.fillRect(0,0,139,85);
    g.fillStyle='#2e302e';g.fillRect(5,5,129,28);
    line(g,'CAUTION',70,19,115,20,'#e2be66');
    line(g,'AUTO RESTART',70,49,114,16,'#342d22');
    line(g,'DISCONNECT BEFORE SERVICE',70,70,115,8,'#342d22');
    g.translate(151,0);g.fillStyle='#1e4745';g.fillRect(0,0,89,114);
    g.fillStyle='#ddc8a4';g.fillRect(6,6,77,102);
    line(g,'D E P',45,24,62,19,'#183f40');
    line(g,'INSPECTED',45,45,61,9,'#183f40');
    line(g,'04',45,72,53,33,'#9c4429');
    line(g,'LOWER EAST SIDE',45,100,67,7,'#173638');
    g.restore();
    blades.forEach((id,j)=>bladePrint(g,id,j));
    // Last blade slot is a surveyor's high water marker. On the wall
    // the ruled line on every marker meets the same former water level.
    g.save();g.translate(961,289);g.beginPath();g.rect(0,0,190,94);g.clip();
    g.fillStyle='#dac596';g.fillRect(0,0,190,94);
    g.fillStyle='#1f3030';g.fillRect(4,4,182,86);
    g.fillStyle='#d5ad67';g.fillRect(11,12,168,28);
    line(g,'HIGH WATER',95,26,144,19,'#2b2821');
    line(g,'ORCHARD  •  FLOOD  WATCH',95,73,154,10,'#ddcdae');
    g.fillStyle='#f5daab';g.fillRect(0,51,190,4);
    for(let i=0;i<5;i++)g.fillRect(89+i*2,41+i*2,12-i*2,2);
    fade(g,190,94,81,.74);g.restore();
    g.save();g.translate(0,1536);
    g.beginPath();g.rect(0,0,1536,224);g.clip();
    tidePrint(g,1536,224);
    g.restore();
    printShop(g,line);
    cards.forEach((card,id)=>{
      if(!card||id===1||id===10||id===12)return;
      const r=seed(id*83+3),paper='#e8d6ad',red='#993528',black='#211e1c';
      const ink=hex(localShops[id][0]),dark=[5,6,7,12,13,15].includes(id),text=dark?paper:black;
      g.save();g.translate((id%4)*384,Math.floor(id/4)*384);
      g.beginPath();g.rect(0,0,384,384);g.clip();
      g.fillStyle=dark?black:paper;
      g.beginPath();g.moveTo(4,5);g.lineTo(222,5);g.lineTo(222,377);
      for(let i=0;i<40;i++)g.lineTo(222-5.45*i,369+r()*10);
      g.closePath();g.fill();
      const edge=dark?'#cba568':ink;
      g.fillStyle=edge;g.fillRect(11,13,204,74);
      g.strokeStyle=edge;g.lineWidth=2;g.strokeRect(11,13,204,349);
      line(g,card[0],113,50,186,43,dark?black:paper,'900',id%2?'sans-serif':'serif');
      line(g,card[1],113,113,184,24,text);
      g.fillStyle=edge;g.fillRect(19,137,188,2);
      for(let i=0;i<4;i++){
        const s=card[2+i];
        line(g,s,113,162+i*34,Math.min(178,s.length*11),17,text,'bold','serif');
        g.fillStyle=edge;
        for(let j=0;j<32;j++)g.fillRect(20+j*6,177+i*34,2,1);
      }
      line(g,'T E L   2 1 2   •   5 5 5   •   0 1 '+(29+id*4),113,305,174,11,edge);
      line(g,'LOWER EAST SIDE   N.Y.',113,333,176,12,text);
      g.fillStyle=id%2?red:ink;g.beginPath();g.arc(303,79,73,0,PI*2);g.fill();
      g.strokeStyle=paper;g.lineWidth=3;g.beginPath();g.arc(303,79,67,0,PI*2);g.stroke();
      line(g,card[7],303,72,118,54,paper,'italic 900');
      line(g,card[6],303,114,88,11,paper);
      // Local notices and the remnants of the same inspection across the block.
      g.fillStyle=id%3?'#e9e0cf':'#eeb658';g.fillRect(230,162,148,99);
      g.fillStyle=red;g.fillRect(236,168,136,19);
      line(g,id%3?'DEPARTMENT OF BUILDINGS':'DEPT. OF HEALTH',304,178,129,10,paper);
      line(g,['DANGER','CLOSED','VACATE'][id%3],304,210,129,26,red);
      line(g,id%3===1?'UNTIL FURTHER NOTICE':'UNSAFE TO OCCUPY',304,234,131,10,black);
      line(g,'CITY OF NEW YORK   •   ORDER  304'+id,304,250,127,6,black);
      g.fillStyle=paper;g.fillRect(230,270,148,76);
      g.fillStyle=ink;g.fillRect(235,274,138,28);
      line(g,card[6],304,287,122,15,paper);
      line(g,'NO  CASH  ON  PREMISES',304,318,130,12,black);
      line(g,'PROTECTED  BY  METRO  SECURITY',304,335,127,7,black);
      // The inspector's stamp hits a slightly different place on each form.
      g.save();g.translate(332,227);g.rotate((id%4-2)*.113);
      g.strokeStyle='#854732bd';g.lineWidth=1.3;g.beginPath();g.arc(0,-2,28,0,2*PI);g.stroke();
      g.beginPath();g.arc(0,-2,24,0,2*PI);g.stroke();
      line(g,'LES  '+(413+id),0,0,39,8,'#8e422e');
      g.restore();
      for(let x=232;x<375;x+=17){
        g.fillStyle=x%2?'#b6844d':'#cbbe9a';g.fillRect(x,354,14,21);
        g.fillStyle=black;g.fillRect(x,358,14,3);
      }
      g.save();g.globalCompositeOperation='source-atop';
      for(let i=0;i<42;i++){
        const x=r()*384,y=r()*384;
        g.fillStyle=i%3?'#5d2c1442':'#ffe7bd60';g.fillRect(x,y,r()*4,r()*48);
      }
      g.restore();fade(g,384,384,id+1,.81);
      g.restore();
    });
  },{alphaTest:.43,roughness:.84}));
}
function print(k,id,part,x,y,z,w,h,angle=0){
  const [left,top,r,b]=[[1,1,225,382],[228,3,380,156],[231,163,377,260],[231,271,377,345],[233,355,375,374]][part];
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<4;i++){
    const X=384*(id%4)+(uv.getX(i)?r:left);
    const Y=384*Math.floor(id/4)+(uv.getY(i)?top:b);
    uv.setXY(i,X/2048,1-Y/2048);
  }
  k.mesh(g,x,y,z,W,handbills(k),0,0,angle);
}
// A mineral rim above the drowned plinth, with pale efflorescence, a band
// of moss and rust trails where the steel angle meets the stone below it.
function tidePrint(g,w,h){
  const r=seed(477);
  for(let x=0;x<w;x++){
    const crest=47+Math.sin(x*.043)*3.2+Math.sin(x*.28)*2+r()*7;
    const depth=r()**4;
    g.fillStyle='#b6a27d';g.fillRect(x,crest-depth*11,1,8+depth*8);
    const patina=.52+.24*Math.sin(x*.029)+.12*Math.sin(x*.1);
    g.fillStyle=r()>patina?'#99644d':'#746547';g.fillRect(x,crest+5,1,128);
    g.fillStyle=patina>.58?'#424e2b':'#464433';g.fillRect(x,crest+43+r()*9,1,h);
    if(x%155<12){
      g.fillStyle='#6c2913';g.fillRect(x,crest-8-r()*14,1,35+depth*69);
    }
  }
  for(let i=0;i<740;i++){
    let x=r()*w,y=r()*143+29;
    g.fillStyle=y<74?'#dcc49593':i%2?'#68703374':'#120e0782';
    for(let j=0;j<20;j++)g.fillRect(x+r()*18,y+r()*11,r()*5,r()*14);
  }
  // Where salt has been scrubbed away, expose the finish and its own
  // material response instead of a full-width painted-on stripe.
  g.save();g.globalCompositeOperation='destination-out';
  for(let j=0;j<116;j++){
    const x=r()*w,y=50+r()*130,b=8+r()*49;
    g.fillStyle='#000b';
    for(let n=0;n<28;n++)g.fillRect(x+b*(r()-.5),y+b*(r()-.5),r()*b*.55,r()*b*.97);
  }
  g.restore();
  fade(g,w,h,9,.99);
}
function salt(k,x,y,z,w,h,tint){
  // Clip to the actual 1536 × 224 strip above the broken-glass decals.
  // A narrow jamb uses a short section, never a whole wall crushed into
  // 20 cm. Move the crop with the support and leave a mip-safe border.
  const surface=new T.PlaneGeometry(w,h),uv=surface.attributes.uv;
  const width=Math.min(1518,219*w/Math.max(.18,h));
  const start=9+(1518-width)*(.5+.49*Math.cos(x*41+y*12));
  for(let i=0;i<4;i++)uv.setXY(i,(start+uv.getX(i)*width)/2048,
    1-(1543+(1-uv.getY(i))*209)/2048);
  k.mesh(surface,x,y,z,tint,handbills(k));
}

// One display bay per business. Which gate was locked when the flood came,
// the height at which the next one seized, kick panel and frame all vary.
const supplies=[0,null,null,1,null,1,null,1,0,1,null,1,null,null,null,2];
const displayBay=[1,null,null,0,0,2,0,2,1,0,null,2,0,0,2,1];
// Impact removed a piece of the glazing, leaving an irregular hole
// and a narrow, light-catching fracture edge on the surviving sheet.
// The perimeter remains in the frame and keeps pane-relative UVs.
function punchedPane(k,x,y,w,h,id){
  const p=[],uv=[],edges=[],faces=[],r=seed(6191+id*7);
  const cx=id===8?.64:.265,cy=id===7?.45:.32;
  const radius=Math.min(w*.183,h*.145);
  for(let j=0;j<24;j++){
    const section=(j%6)/6;
    const dx=(j<6?section:j<12?1:j<18?1-section:0)-cx;
    const dy=(j<6?0:j<12?section:j<18?1:1-section)-cy;
    const reach=Math.hypot(dx*w,dy*h),X=dx/reach,Y=dy/reach;
    const cut=radius*(.71+r()*.47)*(j%2?.77:1.12);
    for(const length of [reach,cut,cut+.002]){
      const u=cx+length*X,v=cy+length*Y;
      p.push((u-.5)*w,(v-.5)*h,length===cut?.004:0);uv.push(u,v);
    }
    const m=j*3,n=(m+3)%72;
    faces.push(m,n,n+2,m,n+2,m+2);
    edges.push(m+2,n+2,n+1,m+2,n+1,m+1);
  }
  for(const [indices,tint,mat] of [[faces,W,k.glazing('shop')],[edges,0xc1d7d5,'metal']]){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();k.mesh(g,x,y,.106,tint,mat);
  }
}
function display(k,x,w,id,hero){
  const {box,beam,plane,mesh}=k;
  const r=seed(59+id),paint=localShops[id][0];
  const trim=[0xa39a82,0x364a47,0x665045,0x606e69,0x937754][id%5];
  const base=id===11?1.224:id===8?1.433:id===0?1.809:1.47+r()*.233;
  const n=Math.max(2,Math.ceil((w-.137)/1.939)),step=(w-.137)/n;
  const apron=id===0||id===3||id===11?'tile':id===8||id===7||id===13?'wood':'metal';
  // Tiles return across the sill. Rolled aluminium caps overlap the
  // rubber setting blocks, with the finished sash set back inside.
  box(x,(1+base)/2,-.046,w-.08,base-1,.277,apron==='tile'?0xd0bc9e:paint,apron);
  box(x,base-.048,-.038,w-.068,.096,.395,trim,'metal');
  box(x,base-.045,.164,w-.079,.025,.024,0xb5a58c,'metal');
  salt(k,x,1.051,.103,w-.153,.307,0xbc9e84);
  if(w>2.9&&id!==11&&id%3!==1)plane(x+w*.071,(.9+base)*.5,.116,
    Math.min(w*.63,(base-1)*2.84),base-1.111,0xe1d4be,graffiti(k,(id+6)%7));
  const upper=3.479;
  for(let j=0;j<n;j++){
    const mid=x+(j-(n-1)/2)*step;
    if(j===1&&(id===8||id===6||id===15||n>=3&&(id===7||id===14)))punchedPane(k,mid,(upper+base)*.5,step-.038,upper-base,id);
    else plane(mid,(upper+base)*.5,.106,step-.038,upper-base,W,k.glazing('shop'));
    for(const side of [-1,1]){
      const u=mid+side*(step/2-.04);
      box(u,(upper+base)*.5,.116,.018,upper-base,.024,0x282522,'plain');
    }
    if(j===n-1&&[3,7,9,11,13,14].includes(id)){
      const x0=mid+.083,y0=base+.856;
      transfer(k,id,2+id%2,x0,y0,.11,Math.min(1.12,step-.263),.765);
      if(id===9||id===14)for(const s of [-1,1]){
        box(x0,y0,.114,.379,.036,.003,0xc9bb91,'cloth',0,0,.684*s);
      }
    }
  }
  for(let j=0;j<=n;j++){
    const mid=x+(j-n/2)*step;
    box(mid,(upper+base)/2,.09,.07,upper-base,.108,trim,'metal');
    box(mid,(upper+base)/2,.149,.028,upper-base,.016,0x9d937d,'metal');
    if(j===0||j===n)box(mid,2.288,-.115,.071,2.57,.301,0x574c3d,'iron');
    else box(mid,(1+base)/2,.12,.041,base-1,.033,trim,'metal');
  }
  box(x,3.482,-.02,w,.151,.38,0x605649,'iron');
  box(x,3.343,.114,w-.09,.071,.089,trim,'metal');
  const first=x-(n-1)*.5*step;
  // The same print shop supplied the window and product labels. Crop
  // actual trading names directly from the existing paper texture.
  const brand=(X,Y,Z,width,height,stamp,wrap=0)=>{
    const g=new T.PlaneGeometry(width,height,wrap?2:1),{uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++){
      if(wrap)position.setZ(i,-Math.abs(position.getX(i))*wrap);
      const a=uv.getX(i),b=1-uv.getY(i);
      uv.setXY(i,((id%4)*384+(stamp?228+a*152:11+a*204))/2048,
        1-((id>>2)*384+(stamp?3+b*153:13+b*74))/2048);
    }
    if(wrap)g.computeVertexNormals();
    mesh(g,X,Y,Z,0xefe2cc,handbills(k));
  };
  const sign=(X,Y,Z,width,height)=>transfer(k,id,0,X,Y,Z,width,height);
  stockroom(k,id,x,w,base,sign,brand,seed(381*id));
  arcade(k,id,x,w,base);
  inventory(k,id,x,w,base,n,r,brand,cutSheet(k,handbills(k)));
  // Shop notices and window transfers on the outer face, not hovering
  // behind the products. Tape follows the corners of the leaning paper.
  const compact=id===0||id===11;
  const a=(r()-.57)*.132,height=Math.min(compact?.654:.87,step*.88);
  const px=first-(compact?.278:.088),py=2.438+.089*r();
  print(k,id,0,px,py,.112,.585*height,height,a);
  for(const s of [-1,1])box(px+height*(s*.19-.46*a),py+height*(.46+s*.19*a),.117,.113,.035,.003,0xb8a17c,'cloth',0,0,.35*s);
  print(k,id,1,x+w*.5-.349,base+.38,.111,.377,.377,-.066);
  if(id!==11&&id!==0)print(k,id,3,x+w*.5-.367,base+.688,.112,.326,.165,.042);
  if(n>=3)print(k,id,4,x,base+.05,.114,.596,.08);
  if(id===5||id===7||id===6){
    // Folding steel security grille. Pivot bars finish inside the tracks.
    const count=Math.floor(w/.32),d=(w-.21)/count;
    for(let j=0;j<count;j++)for(const s of [-1,1]){
      const lo=x+(j-count/2)*d;
      beam([lo,2.404+s*.86,.164],[lo+d,2.404-s*.86,.172],.016,.018,0x928371,'iron');
    }
    for(let h of [1.575,2.411,3.254])box(x,h,.171,w-.128,.037,.028,0x7f7058,'iron');
  }
  const slats={3:6,5:4,8:4,9:3,12:5,13:7,15:4}[id];
  if(slats){
    const drop=slats*.093;
    const gate=new T.PlaneGeometry(w-.106,drop,1,slats*4);
    const p=gate.attributes.position,uv=gate.attributes.uv;
    for(let j=0;j<p.count;j++){
      const u=uv.getX(j),v=uv.getY(j);
      p.setZ(j,[0,.014,.016,.011][Math.floor(j*.5)%4]);
      p.setY(j,p.getY(j)+u*(1-v)*.048);
      uv.setXY(j,(1.005+.99*u)*.5,(.996-.992*slats*(1-v)/26)*.25);
    }
    gate.computeVertexNormals();
    mesh(gate,x,3.478-drop/2,.208,0xcabea8,shutterAtlas(k));
    box(x,3.468-drop+.024,.216,w-.136,.061,.061,0x8a7764,'iron',0,0,.048/w);
    for(const s of [-1,1])box(x+s*(w/2-.067),2.281,.192,.079,2.56,.09,0x897a67,'iron');
    if(hero)box(x,3.47-drop,.244,.195,.026,.072,0xaf9a80,'metal');
  }
}

function locked(k,x,id,hero){
  const {box,plane,rod,cyl}=k;
  const trim=[0x988772,0x374643,0x685a50,0x79563d][id%4],brass=0xb29e73;
  const hinges=id%3===2?1:-1;
  // Glazed portals share the actual room behind the display cases.
  // A few have been boarded on the inside, others carry relief notices.
  if(id===5||id===6||id===15){
    for(let j=-2;j<=2;j++)box(x+.186*j,2.169,-.156,.182,2.031,.031,
      j%2?0x96775c:0xb49071,'wood',0,0,.011*j);
  }
  if(supplies[id]==null)scrawl(k,id,x-.073,2.966,-.011);
  else transfer(k,id,2+id%2,x-.069,1.668,-.017,.736,.565);
  plane(x,2.214,-.019,.969,1.944,W,k.glazing('shop'));
  for(const i of [-1,1]){
    box(x+.52*i,2.16,.001,.109,2.314,.136,trim,'metal');
    box(x+.462*i,2.146,-.014,.019,2.035,.041,0x332a27,'plain');
    box(x,2.213+i*.988,.006,1.076,.147,.125,trim,'metal');
    box(x+.715*i,2.257,-.037,.221,2.592,.407,W,id%3===2?'brick2':'concrete');
    box(x+i*.591,2.181,.047,.048,2.35,.104,0x807762,'iron');
  }
  box(x,1.114,.039,1.104,.201,.104,0x887e72,'metal');
  box(x,1.015,.043,1.159,.03,.31,0xaca190,'metal');
  box(x,3.426,.043,1.324,.319,.246,0x918b7c,'iron');
  // Recessed intercom, fluted metal cap and wiring. The utility plate
  // stands clear of the old street number and the flood watch marker.
  const reader=x+.718;
  box(reader,2.191,.183,.156,.253,.047,0x635747,'iron');
  box(reader,2.191,.213,.131,.23,.021,0xc1b39a,'metal');
  transfer(k,id,6,reader,2.238,.2248,.126,.135);
  cyl(reader,2.136,.229,.026,.016,brass,'metal',8,PI/2);
  plane(reader,2.136,.238,.021,.003,0x5e4630,'plain',0,0,.162);
  box(reader+.064,2.497,.179,.019,.371,.02,0x816c5e,'metal');
  for(let i of [-1,1]){
    box(x,3.431+i*.108,.171,1.26,.026,.033,0xb6a388,'metal');
    box(x+.635*i,3.422,.179,.095,.252,.048,0x706255,'metal');
    box(x+.626*i,1.254,.194,.038,.43,.055,0x62544a,'iron');
  }
  box(x,2.061,.008,.978,.079,.067,trim,'metal');
  // Threshold grime wraps the kick plate and both masonry returns.
  salt(k,x,1.121,.103,1.08,.19,0xbba994);
  for(const sign of [-1,1])salt(k,x+sign*.715,1.21,.172,.205,.664,0xa59c7e);
  const tilt=.077*Math.sin(id*7.53+.512);
  print(k,id,2,x-.034,2.513+Math.cos(id)*.133,-.011,.524,.351,tilt);
  print(k,id,3,x+.272*hinges,1.621,-.008,.307,.155,-.047);
  for(const y of [1.274,2.254,3.071]){
    box(x+hinges*.539,y,.074,.101,.123,.019,0x797363,'metal');
    cyl(x+hinges*.572,y,.093,.015,.138,brass,'metal',6);
  }
  // Top closer, linkage, pull, key cylinder and strike.
  const hx=x-hinges*.411;
  box(x+hinges*.303,3.209,.104,.289,.097,.081,0x83796f,'metal');
  if(hero){
    k.beam([x+hinges*.271,3.269,.113],[x,3.272,.23],.019,.021,0x817967,'metal');
    k.beam([x,3.272,.23],[x-hinges*.129,3.299,.159],.019,.021,0x837a67,'metal');
  }
  rod([hx,1.935,.135],[hx,2.336,.135],.018,0xc1a683,'metal');
  for(let y of [1.942,2.327]){
    rod([hx,y,-.021],[hx,y,.135],.016,trim,'metal',5);
    box(hx,y,-.012,.102,.055,.022,brass,'metal');
  }
  cyl(x-hinges*.52,2.054,.074,.037,.044,brass,'metal',8,PI/2);
  box(x-hinges*.52,2.054,.098,.006,.029,.005,0x291e13,'plain');
  if(hero){
    box(x-.709,2.379,.189,.136,.24,.059,0x8e8171,'metal');
    transfer(k,id,9,x-.709,2.402,.221,.102,.131,-.039);
    plane(x-.709,2.296,.222,.075,.026,0x524f47,'metal');
  }
  if([3,4,9,15].includes(id)){
    plane(x+.273,1.675,-.004,.317,.588,W,posters(k),0,0,.113);
    for(let v=-2;v<=2;v++)box(x+v*.193,2.21,.056,.018,1.855,.027,0x686256,'iron');
    for(let y of [1.564,2.235,2.92])box(x,y,.066,1.06,.029,.027,0x837766,'iron');
  }else if(id===0||id===7||id===13){
    for(let j of [-1,1]){
      box(x,1.684+.131*j,.175+j*.026,1.298,.159,.043,j>0?0xe8dfbc:0xaaa695,'wood',0,0,j*.223);
      for(const s of [-1,1])cyl(x+s*.571,1.684+.131*j+.127*j*s,.204+j*.026,.013,.015,0x58493d,'iron',6,PI/2);
    }
  }
}


// Painted end walls. Eight different palimpsests and an enamel delivery
// board use fewer texels than the old four repeated ads. Put the surviving
// pigment on courses of chipped brick instead of a smooth translucent plane.
const ends=[0,3,4,7,8,11,12,15];
function endWallPrint(k){
  return once('brick-paint',()=>k.canvas(1536,864,g=>{
    const type=[
      ['S. ROTH','KOSHER BAKERY','RYE     •     PUMPERNICKEL','#883c29'],
      ['KLEIN','DRY GOODS','WHOLESALE    &    RETAIL','#763320'],
      ['EAST SIDE','COAL  &  ICE','DAILY   DELIVERY','#45605c'],
      ['ROXY','BILLIARDS','UPSTAIRS     •     OPEN LATE','#514941'],
      ['H. RUBIN','CLOTHING','FACTORY    PRICES','#844335'],
      ['ORCHARD','STORAGE','FIREPROOF    WAREHOUSE','#844030'],
      ['MERCER','COFFEE','FRESH    ROASTED    •    N.Y.','#235348'],
      ['BOWERY','LITHOGRAPH CO.','SIGNS    •    CARDS    •    POSTERS','#2f3c43']
    ];
    type.forEach(([copy,sub,foot,ink],i)=>{
      const r=seed(275+i),w=504,h=280,light=i%3===0?'#d7bd8e':'#d8cbb1',dark='#272726';
      g.save();g.translate(i%3*512+4,Math.floor(i/3)*288+4);
      g.beginPath();g.rect(0,0,w,h);g.clip();
      g.fillStyle=light;g.fillRect(0,0,w,h);
      g.strokeStyle=ink;g.lineWidth=7;g.strokeRect(5,5,w-10,h-10);
      if(i===6){
        // Original coffee roaster's steam cup, before the canopy retrofit.
        g.fillStyle=ink;g.fillRect(10,10,484,212);
        g.strokeStyle=light;g.lineWidth=8;g.beginPath();g.arc(145,145,24,-1.75,1.75);g.stroke();
        g.fillStyle=light;g.beginPath();g.moveTo(35,112);g.lineTo(148,112);g.quadraticCurveTo(140,188,95,188);
        g.quadraticCurveTo(42,185,35,112);g.fill();g.fillRect(28,190,136,7);
        for(let j=0;j<3;j++){
          g.save();g.translate(66+j*25,98);g.beginPath();
          g.moveTo(0,0);g.bezierCurveTo(26,-25,-29,-36,8,-65);g.stroke();g.restore();
        }
        line(g,'MERCER',329,78,289,62,light,'bold','serif');
        line(g,sub,329,162,287,63,light);
      }else{
        const inverted=i===2||i===5||i===7;
        if(inverted){g.fillStyle=ink;g.fillRect(9,9,w-18,146)}
        else{g.fillStyle=ink;g.fillRect(9,149,w-18,78)}
        const family=i%2?'serif':'sans-serif';
        line(g,copy,256,86,445,96,inverted?'#331f19':'#a89978','900',family);
        line(g,copy,251,80,445,96,inverted?light:dark,'900',family);
        line(g,sub,252,189,436,48,inverted?ink:light);
      }
      line(g,foot,252,249,403,26,ink);
      patina(g,w,h,i+470);
      g.globalCompositeOperation='destination-out';
      for(let j=0;j<58;j++){
        let x=0,y=j*5.02;
        while(x<w){
          const d=9+6*r(),loss=r();
          g.fillStyle=loss>.95?'#000e':loss>.84?'#0006':'#0001';g.fillRect(x,y,d,5);
          g.fillStyle='#000b';g.fillRect(x,y,d*r(),.43+r()*.77);
          x+=d;
        }
      }
      for(let j=0;j<134;j++){
        const x=r()*w,y=r()*h,m=r()**3*18;
        g.fillStyle='#000a';
        for(let t=0;t<12;t++)g.fillRect(x+m*r()*1.7,y+r()*m,r()*m*.73,r()*m*.42);
      }
      fade(g,w,h,i*41+3,.95);g.restore();
    });
    // An impromptu collection point with an older service sign repainted.
    g.save();g.translate(1028,580);
    g.fillStyle='#264942';g.fillRect(0,0,504,280);
    g.strokeStyle='#ccad86';g.lineWidth=5;g.strokeRect(9,9,486,262);
    g.fillStyle='#d1b994';g.fillRect(19,19,466,50);
    line(g,'ESSEX   •   ORCHARD    /    MUTUAL  AID',252,44,404,21,'#243530');
    line(g,'WATER',252,129,411,81,'#e8d9b7','bold','serif');
    line(g,'DAILY    6 AM    •    BRING   A   JUG',252,209,414,23,'#d5bc8a');
    line(g,'RINSE     •     REFILL     •     RETURN',251,244,326,13,'#c5cbab');
    patina(g,504,280,557);fade(g,504,280,34,.58);g.restore();
  },{roughness:.93,alphaTest:.36}));
}
function endPrint(k,i,x,y,z,w,h){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let j=0;j<4;j++)uv.setXY(j,(512*(i%3)+6+uv.getX(j)*500)/1536,
    1-(288*Math.floor(i/3)+6+(1-uv.getY(j))*276)/864);
  k.mesh(g,x,y,z,i===8?W:0xd8cbb4,endWallPrint(k));
}
export function oldAds(k,b,id){
  const direction=b.side*(b.i%4===0?1:-1),cafe=id===12;
  const {box,cyl,plane}=k;
  k.at(direction*6,0,-5.5,direction*PI/2,()=>{
    const n=ends.indexOf(id),s=direction;
    endPrint(k,n,.11*s,b.roof-(cafe?4.67:3.733),.018,id%2?8.62:7.77,cafe?4.22:4.57);
    // Projecting brick piers and plate anchors at the floor joists.
    // The pipe is to the rear to clear the canopy and ladder access.
    const X=s*4.751,finish=b.side===1?'brick':'brick2';
    for(let j of [-1,1]){
      box(5.18*j,(b.roof+5)*.5,.021,.445,b.roof-5,.097,0xd2b4a3,finish);
      for(let v=0;v<b.n;v++){
        const y=5.214+3.15*v;
        box(5.18*j,y,.043,.476,.125,.124,0xaf9480,'concrete');
      }
    }
    for(let i=1;i<b.n;i++){
      const y=5.077+i*3.15;
      if(id===3&&i===b.n-1)continue;
      for(let u of [-4.33,-1.52,1.52,4.33]){
        if(y>b.roof-6.5&&Math.abs(u)<4)continue;
        plane(u,y,.012,.24,.235,0x48372b,'iron',0,0,.785);
        plane(u,y,.018,.087,.086,0xda9f6d,'metal',0,0,.2);
      }
    }
    box(0,4.923,.058,10.974,.19,.228,0xb8a18a,'concrete');
    box(0,4.792,.009,10.953,.065,.158,0x69564a,'iron');
    cyl(X,(b.roof-.14)*.5,.095,.066,b.roof-.14,0xac8d71,'iron',7);
    box(X,b.roof-.126,.071,.213,.224,.239,0x9c755b,'metal');
    for(let v=0;v<b.n+1;v++){
      const y=v===0?1.36:5.215+(v-1)*3.15;
      box(X,y,.087,.176,.074,.174,0x74695e,'iron');
    }
    // Lower service doors, power and distribution plinths on the blind
    // elevation of Mercer Coffee. Keep all walk-side hardware inside 17 cm.
    if(cafe){
      for(let u of [-3.62,-.9,3.1]){
        box(u,2.881,.006,2.042,3.731,.074,0x985839,'brick');
        for(let j of [-1,1])box(u+j*1.05,2.753,.046,.131,3.46,.106,0xc5ad8a,'concrete');
        box(u,4.438,.041,2.37,.253,.211,0xc7b69d,'concrete');
      }
      box(3.1,2.731,.062,1.749,3.307,.034,0x3a5048,'metal');
      for(let v=0;v<8;v++)plane(3.1,3.44+.086*v,.09,1.482,.075,0xa7aa9e,'metal',-.456);
      plane(3.1,2.027,.091,1.712,1.266,W,graffiti(k,1),0,0,.062);
      box(-.9,2.62,.071,1.558,.884,.056,0x8d7357,'wood');
      endPrint(k,8,-.9,2.62,.103,1.506,.842);
      for(let u of [-1.59,-.21])for(let y of [2.252,2.985])plane(u,y,.108,.023,.023,0xc09561,'metal',0,0,.785);
      for(let v=0;v<2;v++){
        const x=-1.18+v*.564;
        cyl(x,1.594,.091,.034,1.207,0x858e8a,'iron',7);
        box(x,2.036,.117,.186,.039,.053,0x9e4630,'metal',0,.19);
        cyl(x,1.895,.122,.036,.094,0xa79475,'metal',8,PI/2);
        for(const y of [1.428,2.139])box(x,y,.055,.167,.036,.078,0x908167,'iron');
      }
      plane(-3.62,2.187,.061,1.926,1.835,W,posters(k,1));
      plane(.958,1.98,.017,.814,1.643,0xd3c6ae,posters(k),0,0,-.054);
      for(const u of [1.608,1.733])cyl(u,2.886,.086,.031,3.781,0x776a5d,'iron',6);
      box(1.668,2.27,.091,.32,.621,.141,0x7f8f89,'metal');
      transfer(k,id,8,1.668,2.371,.164,.194,.121);
      // Tidemarks follow each reveal, including the face of the steel door.
      for(const u of [-3.62,-.9,3.1])salt(k,u,1.31,u===3.1?.083:.046,u===3.1?1.749:1.964,.433,0xb6a486);
    }else{
      plane(-2.46*s,2.21,.019,4.393,2.356,W,graffiti(k,(id+5)%7));
      if(b.hero){
        plane(2.242*s,2.05,.017,5.13,2.712,W,graffiti(k,(id+2)%7));
        plane(-.195*s,2.12,.024,.822,1.54,W,posters(k));
      }
    }
  });
}
export function store(k,b){
  if(b.kind!=='closed')return;
  const id=b.i+(b.side>0?8:0);
  const {box,wall,rod,plane,cyl}=k,r=seed(id+772);
  const [paint,,,,,x]=localShops[id];
  const edge=5.094,finish=id%3===1?'brick2':id%3===0?'concrete':'brick';
  wall(0,2,0,12,4,.231);
  // Real depth for sealed shops. The masonry core begins 2.50 m in,
  // while navigation retains the original solid front wall.
  box(0,2.298,-2.46,11.995,2.718,.085,0x786452,'concrete');
  box(0,.948,-1.31,11.18,.102,2.53,0xb6a384,id%2?'tile':'wood');
  box(0,3.603,-1.32,11.18,.179,2.52,0x64594a,'concrete');
  for(const s of [-1,1])box(5.255*s,2.274,-1.263,.381,2.612,2.436,0x82776a,'brick');
  box(0,1.157,-2.389,10.59,.34,.081,0x473a2e,'wood');
  salt(k,0,1.293,-2.34,10.155,.512,0xcbb892);
  for(const y of [3.358,3.439])box(0,y,-1.854,10.3,.047,.049,0x736155,'iron');
  box(0,.208,-.107,11.986,1.58,.331,0x746e5d,'concrete');
  box(0,4.266,-.089,11.992,1.453,.359,W,finish);
  box(0,4.852,.106,11.998,.14,.225,0x897867,'metal');
  box(0,.954,.055,11.96,.086,.165,0x777365,'iron');
  salt(k,0,.556,.066,11.97,1.019,0xaaa094);
  for(const side of [-1,1]){
    box(side*5.543,2.268,-.083,.905,2.575,.384,W,finish);
    salt(k,side*5.543,1.118,.116,.885,.676,0xad9376);
    box(side*5.543,3.51,-.015,.984,.148,.47,0x998879,'concrete');
    box(side*5.103,2.297,.052,.118,2.545,.19,0x988c76,'metal');
    const a=side===-1?-edge:x+.803, z=side===-1?x-.803:edge;
    const width=z-a;
    if(width>5.92){
      const v=a+width*(.443+r()*.13);
      shutter(k,(a+v)/2,v-a,id,side>0?2:0,b.hero);
      shutter(k,(v+z)/2,z-v,id,side>0?1:2,b.hero);
      box(v,2.283,.045,.143,2.566,.213,paint,'metal');
    }else if(width>1.09)shutter(k,(a+z)/2,width,id,side>0?1:0,b.hero);
    else box((a+z)/2,2.287,-.073,width,2.57,.342,W,finish);
    if(side===b.side||b.hero)plane(side*5.496,1.981+r()*.449,.119,.633+r()*.15,1.309+r()*.371,W,posters(k,side>0?1:0),0,0,r()*.13-.065);
  }
  locked(k,x,id,b.hero);
  vestibule(k,x,id);
  if([0,3,7,9,12,15].includes(id)){
    const u=x+.715;
    box(u,1.448,.176,.212,.11,.028,0x6e583f,'iron');
    const g=new T.PlaneGeometry(.206,.105),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(962+uv.getX(i)*188)/2048,1-(290+(1-uv.getY(i))*92)/2048);
    k.mesh(g,u,1.448,.193,W,handbills(k));
  }
  awning(k,b,id);
  if(b.i%4===0||b.i%4===3)oldAds(k,b,id);
  if(b.hero){
    const px=(5.777+id%2*.062)*b.side;
    cyl(px,2.47,.234,.066,5.089,0xb99b79,'iron');
    for(let y of [.4,1.484,3.422,4.81]){
      cyl(px,y,.234,.081,.069,0xb09c82,'metal',6);
      box(px,y,.133,.147,.045,.182,0x93725c,'iron');
    }
    box(px,2.692,.331,.273,.481,.182,0xa2967d,'metal');
    box(px,2.695,.432,.23,.421,.027,0xb8ada1,'metal');
    box(px,2.791,.453,.159,.103,.025,0x282623,'metal');
    transfer(k,id,8,px,2.791,.467,.146,.088);
    if(id%2)transfer(k,id,9,px-.056,2.552,.449,.058,.076,-.082);
    for(let j=0;j<3;j++){
      const x=px+(j-1)*.049;
      box(x,2.649,.457,.021,.027,.025,[0xff7434,0x8acbcb,0xdb3724][j],k.glow(W,1.6));
      rod([x,2.5,.387],[x,1.731,.371],.016,0x312922,'plain');
      rod([x,1.731,.371],[px,1.582,.259],.016,0x302923,'plain');
    }
    wall(px,2.569,.29,.215,.627,.269);
    const cameraX=-b.side*5.324;
    box(cameraX,3.207,.269,.063,.13,.304,0x897a6a,'metal');
    box(cameraX,3.224,.538,.163,.134,.337,0xc7b59c,'metal',.281,.387*b.side);
    cyl(cameraX+.062*b.side,3.179,.688,.049,.063,0x34322c,'glass',8,PI/2+.27,.387*b.side);
    // Wall anchors with separate holes for the feed and return.
    for(const side of [-1,1]){
      const y=4.94+Math.sin(id)*.055;
      box(side*5.82,y,.162,.116,.081,.312,0x716359,'iron');
    }
    for(let j=0;j<2;j++){
      let previous;
      for(let i=0;i<=10;i++){
        const u=i/10;
        const p=[-5.82+11.64*u,4.94-(.121+.115*j)*Math.sin(u*PI)+Math.sin(id+u*6.28)*.055,.257+.041*j];
        if(previous)k.beam(previous,p,.026+j*.012,.026+j*.012,0x211f19,'plain');
        previous=p;
      }
    }
  }
}

// Artwork for the back counters and the much newer notes taped to the
// outside. These occupy the gutters of the existing shared handbill sheet.
const trades=[
  ['HOT PIES','ORCHARD ST  •  SINCE 1962','Oven cold','Gas shut off 10/14'],
  ['CAFÉ CON LECHE','BREAKFAST  •  HOT FOOD','Water at 6','Bring empty bottles'],
  null,
  ['COMIDA CRIOLLA','PLATOS DEL DÍA','Comida arriba','Traiga su plato'],
  ['APOTHECARY','R X   •   ORCHARD STREET','Insulin moved','Ice box on roof'],
  ['TOOL RENTAL','H. MILLER  •  LOCKSMITH','Borrow a pump','Leave your name'],
  ['FLASH SHEETS','BLACKFIN  •  EST. 1975','Gloves + wipes','Taken to clinic'],
  ['BLUE MOON','SINGLE MALTS  •  DRAFT','No clean ice','Do not drink tap'],
  ['ALTERATIONS','TAILOR ON PREMISES','Dry socks','Take a pair'],
  ['FAMILY DINNER','STEAMED  •  FRIED  •  ROAST','Hot rice at 5','Bring a bowl'],
  ['FRESH CUTS','SANDWICHES  •  24 HRS','Rosa has keys','Meet on the roof'],
  ['SELF SERVICE','LAST WASH   10 PM','Gray water','Do not drink'],
  null,
  ['USED VINYL','IMPORTS  •  45s  •  LPs','Parts for radio','Trade for batteries'],
  ['BARBER SHOP','HOT TOWEL SHAVES','First aid','Ask for Eddie'],
  ['THE CELLAR','NIGHTLY  •  NO COVER','Basement full','No entry below']
];
function streetPrint(g){
  const r=seed(476);
  trades.forEach((row,i)=>{
    if(!row)return;
    const [name,sub,headline,body]=row;
    const [paint,ink]=localShops[i];
    g.save();g.translate(1536,i*128);
    g.beginPath();g.rect(2,2,508,124);g.clip();
    g.fillStyle=hex(paint);g.fillRect(2,2,300,124);
    g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(9,10,286,108);
    g.fillStyle=ink;g.fillRect(19,82,266,2);
    line(g,name,152,49,257,42,ink,i%3?'900':'italic 900',i%2?'serif':'sans-serif');
    line(g,sub,152,100,223,13,ink);
    g.fillStyle=['#ceb886','#dec77f','#e1d4bc','#c5bead'][i%4];
    g.fillRect(310,3,200,116);
    for(let v=0;v<6;v++){
      g.fillStyle='#6866674a';g.fillRect(313,18+v*18,194,1);
    }
    g.fillStyle='#9b4722';g.fillRect(325,60,169,3);
    line(g,headline,410,40,169,24,'#312522','italic 900','serif');
    line(g,body,410,82,166,16,'#241f24','italic 700','serif');
    g.save();g.globalCompositeOperation='source-atop';
    for(let j=0;j<640;j++){
      g.fillStyle=j%3?'#2b200f31':'#fbe4b557';g.fillRect(r()*512,r()*128,1+r()*3,1+r()**4*10);
    }
    g.restore();fade(g,512,128,i+2,.68);g.restore();
  });
  for(let j=0;j<4;j++){
    g.save();g.translate(384*j+2,1764);
    g.beginPath();g.rect(0,0,380,278);g.clip();
    if(j<2){
      // Shards radiate from a chipped spot at hand height. Slight offsets
      // between the bright and dark strokes catch grazing light.
      g.translate(j?246:132,145);
      for(let a=0;a<14;a++){
        let x=0,y=0,t=a*.449+r()*.218;
        g.beginPath();g.moveTo(x,y);
        for(let l=0;l<4+17*r();l++){
          const dx=8+r()*12;t+=r()*.57-.285;
          x+=dx*Math.cos(t);y+=dx*Math.sin(t);g.lineTo(x,y);
          if(r()<.34){g.lineTo(x+11*Math.sin(t),y-9*Math.cos(t));g.moveTo(x,y)}
        }
        g.strokeStyle='#30291dcc';g.lineWidth=2.4;g.stroke();
        g.strokeStyle='#dacfbf';g.lineWidth=1.3;g.stroke();
      }
    }else{
      // Painted water utility and community pantry stencils.
      const col=j===2?'#904532':'#275256',paper='#e1d2ad';
      g.fillStyle=paper;g.fillRect(2,3,376,272);
      g.fillStyle=col;g.fillRect(9,9,362,69);
      line(g,j===2?'NON-POTABLE':'L.E.S. MUTUAL AID',190,44,320,38,paper);
      line(g,j===2?'WATER':'PANTRY',190,131,328,77,col);
      line(g,j===2?'DO NOT DRINK':'TAKE WHAT YOU NEED',190,208,320,34,'#302e24');
      line(g,j===2?'NYC     •     SERVICE LINE':'ESSEX    •    ORCHARD    •    DELANCEY',190,251,296,14,col);
      patina(g,380,278,811+j);fade(g,380,278,811+j,.94);
    }
    g.restore();
  }
}
function transfer(k,id,part,x,y,z,w,h,angle=0){
  const [a,b,u,v]=part>=6?[[1541,261,109,114],[1667,261,114,114],[1798,261,137,83],[1949,261,87,112]][part-6]:
    part===0?[1539,id*128+3,298,122]:
    part===1?[1847,id*128+4,198,114]:[(part-2)*384+3,1765,378,276];
  const geom=new T.PlaneGeometry(w,h),uv=geom.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(a+uv.getX(i)*u)/2048,1-(b+(1-uv.getY(i))*v)/2048);
  k.mesh(geom,x,y,z,W,handbills(k),0,0,angle);
}
function scrawl(k,id,x,y,z){
  const tilt=Math.sin(id*7+2)*.094;
  transfer(k,id,1,x,y,z,.432,.249,tilt);
  for(const s of [-1,1])k.box(x+.176*s-.097*tilt,y+.097+.176*s*tilt,z+.002,
    .099,.033,.003,0xb1a581,'cloth',0,0,.37*s+tilt);
}

// A series of improvised exchange cupboards and wash points, tucked
// against sealed gate faces. All fittings stay within the door jamb depth.
function aidStation(k,id,x,span){
  const wash=id===5||id===11||id===7,wood=0x977454,iron=0x827566;
  const {box,cyl,beam}=k;
  if(wash){
    const pipe=id===11?0x669c9a:0xb5905e;
    for(let u of [x-.184,x+.184])box(u,1.595,-.028,.064,1.18,.083,wood,'wood');
    box(x,2.092,.036,.589,.441,.074,iron,'iron');
    transfer(k,id,4,x,2.092,.075,.56,.414);
    cyl(x,1.429,.025,.048,.849,pipe,'iron',8);
    for(let y of [1.138,1.814])cyl(x,y,.025,.063,.044,iron,'metal',8);
    for(let y of [1.22,1.618])box(x,y,-.018,.459,.055,.079,iron,'metal');
    cyl(x,1.49,.111,.026,.154,0xb89959,'metal',7,PI/2);
    cyl(x,1.453,.174,.021,.085,iron,'metal',7);
    cyl(x,1.549,.117,.012,.114,iron,'metal',6);
    box(x,1.61,.117,.132,.021,.022,0xb3482c,'metal',0,.31);
    box(x+.217,1.551,.021,.077,.396,.05,iron,'iron');
    cyl(x+.217,1.61,.064,.077,.066,iron,'metal',12,PI/2);
    cyl(x+.217,1.61,.103,.059,.012,0xd6ccaa,'cloth',12,PI/2);
    transfer(k,id,7,x+.217,1.61,.111,.113,.113);
    box(x+.208,1.627,.114,.006,.051,.003,0x5f2921,'plain',0,0,.54);
    transfer(k,id,9,x+.217,1.458,.049,.062,.079,-.08);
  }else{
    for(const s of [-1,1]){
      box(x+s*.416,1.463,.035,.052,.928,.236,wood,'wood');
      for(const y of [1.2,1.76])box(x+s*.416,y,.158,.047,.072,.011,iron,'metal');
    }
    for(let y of [1.071,1.479,1.882]){
      box(x,y,.033,.876,.037,.241,wood,'wood');
      box(x,y+.043,.156,.885,.069,.019,wood,'wood');
    }
    const r=seed(823+id),cloth=id===8;
    for(let i=0;i<2;i++){
      const y=1.091+i*.408;
      if(cloth){
        for(let j=0;j<4-i;j++)box(x-.169+.019*Math.sin(j*4),y+.035+j*.071,.033,
          .332,.073,.218,[0xb48a66,0x525e6a,0x736b5e][(i+j)%3],'cloth',0,r()*.13);
      }else for(let j=0;j<5;j++){
        if(r()<.28)continue;
        const X=x-.286+.135*j,h=.149+r()*.081;
        cyl(X,y+h*.5,.061,.055,h,0xb1a785,'metal',7);
        cyl(X,y+h*.5,.061,.057,h*.79,[0xb36641,0xb8975a,0x658373][j%3],'cloth',7);
        print(k,id,1,X,y+h*.61,.119,.065,.065);
      }
    }
    beam([x-.384,1.924,.025],[x-.224,2.49,-.043],.033,.039,wood,'wood');
    box(x,2.249,-.032,.632,.471,.085,wood,'timber',0,0,-.033);
    transfer(k,id,5,x,2.249,.014,.607,.445,-.033);
  }
  scrawl(k,id,x+Math.min(span*.25,.721),2.335,-.078);
}

// Visible through the door at an oblique angle. A salvaged breaker panel,
// tagged storage and a stack of tins remain against the service wall.
function vestibule(k,x,id){
  if([5,6,15].includes(id))return;
  const {box,plane}=k,u=x+(id%2?.384:-.379);
  box(u,2.529,-2.287,.327,.483,.25,0x6c655e,'iron');
  box(u,2.533,-2.147,.301,.447,.036,0x9d8f78,'metal');
  print(k,id,2,u,2.614,-2.122,.234,.146,-.046);
  for(let s of [-1,1]){
    box(u+.086*s,3.118,-2.303,.022,.719,.026,0x8e755b,'metal');
    box(u+.085*s,2.394,-2.119,.075,.046,.028,0x211e17,'plain');
  }
  const n=id%3+1;
  for(let i=0;i<n;i++){
    const X=x+.057*Math.sin(i+id),Y=1.179+.361*i;
    k.at(X,Y,-1.771,.217*Math.cos(i+id),()=>{
      box(0,0,0,.678,.361,.478,i===0?0x805e43:0xb79465,'cloth');
      box(.04,0,0,.085,.363,.481,0xb89a76,'cloth');
      print(k,id,3,-.144,.033,.243,.221,.116,-.051);
      if(i===0)salt(k,0,-.046,.247,.665,.263,0x7f6a48);
    });
  }
  if(id%3===0)plane(x-.252,2.659,-2.405,.516,1.037,W,posters(k));
  // A lost package slipped into the dead space behind the threshold.
  const away=Math.sign(u-x);
  box(x-away*.439,1.127,-.654,.231,.256,.307,0x917151,'cloth',0,-.206);
}

// The sign painter on Orchard also printed a few relief appeals after
// the second flood. Both jobs share the same cutout page and one finish.
const lettershop=[
  ['#8d3825','ORCHARD','PIZZA','OVEN','No gas','since Oct. 14','Hot meals at','La Estrella'],
  ['#496343','BODEGA','FRESH','MILK','Powder only','at the pantry','Bring your','own tin'],
  ['#37464b','127','TENANTS','127','Room check','upper floors','Apt 4B','still dry'],
  ['#8f3020','LA ESTRELLA','COMEDOR','HOY','Arroz y','habichuelas','Arriba','5 a 7'],
  ['#1d5741','ORCHARD','Rx','CLINIC','Dressings','and gauze','Orchard','House'],
  ['#895128','MILLER','KEYS','TOOLS','Pump No. 3','still out','Return to','Miller'],
  ['#502c38','BLACKFIN','TATTOO','INK','Sterilizer','salvaged','See Eddie','at 187'],
  ['#223b52','BLUE MOON','SPIRITS','BAR','Cellar','flooded','Stay out','of cellar'],
  ['#46523d','SECOND HAND','TAILOR','WOOL','Dry socks','needed','Bring to','the pier'],
  ['#86372a','GOLDEN WOK','TAKE OUT','RICE','Cooks meet','at sunset','Bring two','buckets'],
  ['#3d6258','ESSEX','DELI','EGGS','Limit six','per family','No credit','after 7'],
  ['#345063','SPIN CYCLE','WASH','WASH','Hand rinse','only','Save the','grey water'],
  ['#2f5241','MERCER','COFFEE','FUEL','Trade beans','for kindling','See Lou','after 8'],
  ['#92432a','HI-FI','RECORDS','RADIO','Need 12 V','batteries','Tower relay','off air'],
  ['#384054','ESSEX','BARBER','AID','Dry linens','upstairs','Ask for','Eddie'],
  ['#6d3627','THE CELLAR','LIVE','SHOW','All shows','postponed','Keep your','tickets']
];
function blockPress(k){
  return once('union-made',()=>k.canvas(1152,768,g=>{
    g.scale(.75,.75);
    const cream='#eddcb2';
    for(const [id,[base,title,trade,priority,...memo]] of lettershop.entries()){
      const r=seed(652+id);
      g.save();g.translate((id%4)*384,256*(id>>2));
      g.save();g.beginPath();g.rect(4,4,248,248);g.clip();
      function disc(x,y,rad,c){
        g.fillStyle=c;g.beginPath();g.arc(x,y,rad,0,PI*2);g.fill();
      }
      for(const [radius,tone] of [[122,cream],[118,base],[112,cream],[107,base]])disc(128,128,radius,tone);
      const bright=id%2?'#dfa252':'#e4aa60';
      g.save();g.translate(128,119);
      if(id===0||id===1){
        if(!id){
          g.fillStyle=cream;g.beginPath();g.moveTo(-61,-33);g.quadraticCurveTo(0,-62,61,-33);g.lineTo(0,55);g.fill();
          g.strokeStyle=bright;g.lineWidth=11;g.beginPath();g.moveTo(-62,-35);g.quadraticCurveTo(0,-65,62,-35);g.stroke();
          for(const x of [-33,0,33])disc(x,-21,10,base);
          disc(-7,13,12,base);disc(21,2,5,base);
        }else{
          g.fillStyle=bright;g.beginPath();g.arc(0,-23,69,0,PI);g.fill();
          for(const [radius,col] of [[64,cream],[56,'#bb4b31']]){
            g.fillStyle=col;g.beginPath();g.arc(0,-23,radius,0,PI);g.fill();
          }
          for(let i=-2;i<=2;i++)disc(19*i,8-3*i*i,3,'#311d11');
        }
      }else if(id===2||id===5){
        g.rotate(-.41);disc(-36,0,32,cream);disc(-41,0,13,base);
        g.fillStyle=cream;g.fillRect(-14,-8,85,18);g.fillRect(57,0,14,25);g.fillRect(37,0,11,20);
      }else if(id===3||id===6){
        for(let i=0;i<8;i++){
          g.rotate(PI/4);
          g.fillStyle=cream;g.beginPath();g.moveTo(-13,12);g.lineTo(0,i%2?66:48);g.lineTo(13,12);g.fill();
        }
        disc(0,0,26,base);disc(0,0,23,bright);
        if(id===6)for(let i=0;i<5;i++){g.rotate(PI*.4);disc(0,16,11,'#bf5244')}
      }else if(id===4){
        g.fillStyle=cream;g.fillRect(-48,-18,96,36);g.fillRect(-18,-48,36,96);
      }else if(id===7){
        disc(0,1,51,cream);disc(29,-12,44,base);disc(35,-11,6,bright);
      }else if(id===8||id===14){
        for(const a of [-.46,.46]){
          g.save();g.rotate(a);disc(0,38,17,cream);disc(0,38,11,base);
          g.fillStyle=cream;g.beginPath();g.moveTo(-4,23);g.lineTo(-7,-60);g.lineTo(8,22);g.fill();g.restore();
        }
      }else if(id===9||id===12){
        if(id===12){disc(41,11,24,cream);disc(41,11,17,base)}
        g.fillStyle=cream;g.beginPath();g.arc(0,-7,id===9?60:47,0,PI);g.fill();
        for(let i=-1;i<=1;i++){
          const x=i*21;g.lineWidth=6;g.strokeStyle=bright;g.beginPath();g.moveTo(x,-17);g.bezierCurveTo(x+20,-31,x-19,-39,x,-53);g.stroke();
        }
      }else if(id===10){
        g.fillStyle=cream;g.beginPath();g.arc(0,-9,58,PI,2*PI);g.fill();
        g.fillRect(-58,18,116,25);g.fillStyle=bright;g.fillRect(-65,0,130,9);
      }else if(id===11||id===13){
        disc(0,1,56,cream);disc(0,1,50,id===11?'#447992':'#231e18');
        disc(0,1,20,bright);disc(0,1,5,base);
        if(id===11){
          for(let j=0;j<7;j++)disc(r()*60-31,r()*49-29,4+r()*10,cream);
        }
      }else{
        g.rotate(-.55);disc(0,-20,35,cream);g.fillStyle=bright;g.fillRect(-14,20,28,44);
        for(let n=-1;n<=1;n++){g.fillStyle=base;g.fillRect(-25,-23+n*13,50,5)}
      }
      g.restore();
      line(g,title,128,52,Math.min(title.length*19,133),19,cream,'900','serif');
      line(g,trade,128,196,Math.min(trade.length*32,151),29,cream,'900');
      g.globalCompositeOperation='source-atop';
      patina(g,256,256,id+109);
      g.restore();
      g.save();g.translate(260,9);
      g.beginPath();g.moveTo(0,1);g.lineTo(117,0);g.lineTo(116,225);
      for(let j=0;j<16;j++)g.lineTo(115-7.7*j,217+r()*19);
      g.closePath();g.clip();
      g.fillStyle=['#dabd80','#d6ceb0','#c9b69c','#dbbb7c'][id%4];g.fillRect(0,0,119,240);
      g.fillStyle=base;g.fillRect(4,5,109,55);
      line(g,priority,58,32,94,30,cream);
      for(let i=0;i<6;i++){
        g.fillStyle='#65432768';g.fillRect(6,91+24*i,105,1);
      }
      memo.forEach((s,i)=>line(g,s,57,82+i*25+(i>1?24:0),Math.min(s.length*12,98),17,'#2b2320','italic 700','serif'));
      g.fillStyle='#eee2b666';g.fillRect(0,128,117,3);g.fillRect(62,1,1,223);
      g.fillStyle='#2d220c33';g.fillRect(0,131,117,2);g.fillRect(64,0,2,219);
      for(let i=0;i<270;i++){
        g.fillStyle=i%3?'#6c461b36':'#e7cb955a';g.fillRect(r()*117,r()*224,1+r()*2,r()**4*16);
      }
      g.restore();g.restore();
    }
  },{alphaTest:.45,roughness:.79}));
}
function press(k,id,x,y,z,w,h=w,ry=0,rz=0,memo=false){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<4;i++){
    const u=uv.getX(i),v=1-uv.getY(i);
    uv.setXY(i,(384*(id%4)+(memo?259+119*u:5+246*u))/1536,1-(256*(id>>2)+(memo?8+239*v:5+246*v))/1024);
  }
  k.mesh(g,x,y,z,W,blockPress(k),0,ry,rz);
}
function bulletin(k,id,x,y,z){
  const angle=.082*Math.cos(id*4),w=.241,h=.476;
  press(k,id,x,y,z,w,h,0,angle,true);
  for(const s of [-1,1]){
    const dx=s*.079-angle*.211,dy=.206+s*.079*angle;
    k.box(x+dx,y+dy,z+.002,.102,.03,.002,0xb69e7a,'cloth',0,0,-.47*s+angle);
  }
}

// The split enamel rim is folded around a spun-steel body. Keep the
// projecting upper stays in place, including the pigeons' landing rails.
function medallion(k,id,x,y,z,r){
  const shade=id===13?0x343335:id===7?0x293d4d:0x806b4b;
  k.cyl(x,y,z,r,.112,shade,'metal',28,0,0,PI*.5);
  for(const s of [-1,1]){
    k.cyl(x+.054*s,y,z,r+.008,.019,0xac8f61,'iron',28,0,0,PI*.5);
    press(k,id,x+.067*s,y,z,2*r,2*r,s*PI*.5);
    for(const sign of [-1,1]){
      k.plane(x+.069*s,y,z+sign*(r-.053),.028,.028,0xa38458,'metal',0,s*PI*.5,.71);
    }
  }
}

// A weighted lantern and fluted case are part of the old shop fitting,
// separate from the unpowered street lamps out in the canal.
function lantern(k,x,y,z,size){
  const {box,cyl}=k,s=size;
  // The loop runs from the awning crossbeam down to the upper cap.
  box(x,(3.967+y+s*.69)*.5,z,.021,3.967-y-s*.69,.021,0x4c4334,'iron');
  const profile=[[-.7,.207],[-.529,.39],[-.217,.481],[.17,.49],[.521,.393],[.684,.206]];
  const g=new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r*s,h*s)),16);
  const tint=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<g.attributes.position.count;i++){
    const factor=(.96-.45*Math.abs(profile[i%6][0]))*(Math.floor(i/6)%2?1:.61);
    tint.fill(factor,3*i,3*i+3);
  }
  g.setAttribute('color',new T.BufferAttribute(tint,3));
  k.mesh(g,x,y,z,0xd44820,'cloth');
  for(const j of [-1,1]){
    cyl(x,y+j*.674*s,z,.23*s,.052,0xa58649,'metal',10);
    cyl(x,y+j*.389*s,z,.477*s,.014,0xc99947,'cloth',12);
  }
  for(const j of [-1,0,1])box(x+.021*j,y-.77*s-.047,z,.019,.14,.018,0x8b3624,'cloth',0,0,.11*j);
}

function scallopedRail(k,x,y,width,z,paint){
  // Stamped junction covers bridge a continuous cast-iron transom.
  for(let i=0;i<2;i++)k.box(x,y+.047*i,z,width,.042,.095-i*.023,i?paint:0x877353,'iron');
  for(let j=-2;j<=2;j++){
    const u=x+width*.232*j;
    k.box(u,y-.065,z-.054,.13,.183,.247,paint,'metal');
    k.box(u,y-.092,z+.071,.077,.077,.024,0xb69b6b,'metal',0,0,.785);
    k.plane(u,y-.092,z+.084,.042,.042,0x665239,'iron');
  }
}

function stepDown(k,id,x){
  // Service cutout, trunk to the sign and a cracked, riveted conduit.
  const {box,beam}=k;
  const y=2.981;
  box(x,y,.155,.253,.572,.115,0x594c3c,'iron');
  box(x,y+.064,.218,.225,.386,.027,0xa18b6e,'metal');
  transfer(k,id,8,x,y+.116,.234,.164,.091);
  for(const s of [-1,1]){
    box(x+.094*s,y+.042,.234,.031,.075,.018,0x756352,'metal');
    box(x+.073*s,y-.179,.221,.034,.097,.043,0x2b2622,'metal');
    box(x+.066*s,3.439,.155,.022,.373,.022,0x917960,'metal');
    for(let j=0;j<5;j++){
      const f=i=>[x+.069*s+.18*i/5,y-.19-.2*Math.sin(i*PI/5),.239-.114*i/5+.025*s];
      beam(f(j),f(j+1),.015,.015,0x221d1d,'plain');
    }
  }
}

// Two strips of packing tape hold a fractured pane together.
// The transparent parts still use the live window reflections.
function patchedGlass(k,id,x,y,z,width){
  transfer(k,id,2+id%2,x,y,z,width,.71);
  const {box,plane}=k;
  for(const sign of [-1,1]){
    box(x-sign*.028,y+.062*sign,z+.007+.006*sign,width*.52,.047,.005,0xcab182,'cloth',0,0,.582*sign);
    for(const t of [-1,1])plane(x-sign*.028+t*.181*width,y+.062*sign+t*sign*.119*width,z+.011+.006*sign,
      .047,.036,0x887658,'cloth',0,0,.582*sign);
  }
}

function arcade(k,id,x,width,base){
  const {box,beam,plane,cyl}=k;
  const iron=0x6c5d4e;
  // Track brackets and the compressor line overhead. The shop-window
  // fittings live inside the existing recess and follow its measured span.
  box(x,3.478,-.561,width-.145,.068,.064,iron,'iron');
  for(let side of [-1,1]){
    const X=x+side*(width*.5-.138);
    box(X,3.465,-.829,.044,.073,1.453,0x806b54,'iron');
    beam([X,3.471,-.161],[X,3.118,-.473],.028,.028,iron,'metal');
    if(![3,5,8,9,13,15].includes(id)){
      box(X,3.345,.155,.096,.192,.066,0x635747,'iron');
      plane(X,3.347,.189,.026,.026,0xab9469,'metal',0,0,.785);
    }
  }
  if([0,3,9,11,14,15].includes(id)){
    const u=x-width*.031;
    // Hammered pendant shades above the serving counter. A few remaining
    // shop bulbs use the same fixture batch as the fluorescent strips.
    cyl(u,3.462,-.733,.084,.098,iron,'metal',8);
    box(u,3.248,-.733,.015,.346,.015,0x382f23,'iron');
    cyl(u,3.07,-.733,.047,.104,0x786047,'metal',8);
    cyl(u,2.964,-.733,.195,.126,id===9?0xa65525:0x526359,'metal',14,0,0,0,.051);
    cyl(u,2.901,-.733,.203,.016,0xcbb180,'iron',14);
    const powered=id===3||id===0||id===11;
    if(powered)k.spill(u,2.769,-.733,id===11?0xb9ebfc:0xffcc84,2.02,3.35);
    cyl(u,2.886,-.733,.184,.014,id===11?0xdcebf4:0xe4c08d,powered?k.glow(W,1.6):'metal',14);
    k.ball(u,2.869,-.733,.057,.059,.057,id===11?0xcdedff:0xffce92,powered?k.glow(W,1.6):'metal',8);
  }else if(id===4||id===7||id===13){
    for(const side of [-1,1]){
      const x0=x+side*(width*.5-.19);
      // Ribbed brass catches and reflected card beneath the display window.
      box(x0,base+.107,.117,.127,.191,.021,iron,'metal');
      for(let j=0;j<5;j++)plane(x0,base+.052+j*.027,.129,.109,.008,0xb39d76,'metal');
    }
  }
}

// Localised detail pass, including exteriors whose playable rooms are built separately.
export function frontage(k,b){
  const id=b.i+(b.side>0?8:0),{box,cyl,beam,plane}=k;
  const metal=0x796957,bronze=0xab8650;
  if(b.kind==='closed'){
    const x=entranceX(id);
    // Different generations of mounting hardware and metal stops. A
    // supplemental padlock secures three of the abandoned entrances.
    if([0,4,5,7,8,15].includes(id)){
      const shade=id===4?0x345045:id===8?0x4d4736:0x534b3c;
      scallopedRail(k,b.side>0?-.19:.2,3.551,id===0?10.271:9.77,.242,shade);
      for(const s of [-1,1]){
        const X=x+.702*s;
        box(X,3.254,.179,.163,.107,.077,shade,'iron');
        box(X,3.138,.172,.116,.146,.047,0x85745f,'metal');
        plane(X,3.132,.197,.067,.06,0xc2aa86,'metal',0,0,.785);
      }
    }
    if([5,6,15].includes(id)){
      const s=id%3===2?-1:1;
      box(x+s*.496,2.131,.104,.227,.064,.041,metal,'iron');
      box(x+s*.56,2.13,.154,.022,.04,.069,0x745d40,'metal');
      box(x+s*.56,2.093,.175,.071,.083,.048,bronze,'metal',0,0,-.17);
      plane(x+s*.56,2.09,.201,.012,.023,0x312821,'metal');
    }
    // Attach relief notices to surviving panes, clear of broken sections.
    const notes={
      0:[2.024,2.114],3:[-3.118,2.177],4:[-1.783,2.39],
      5:[-1.793,2.174],6:[-3.022,2.178],7:[-.388,2.154],
      8:[-.288,1.985],9:[-2.892,2.175],11:[-.756,2.744],
      13:[-2.963,2.422],14:[1.423,2.061],15:[3.006,2.124]
    };
    const note=notes[id];
    if(note)bulletin(k,id,...note,.114);
    if([5,6,8,14,15].includes(id)) {
      const X=id===5?-5.364:id===8?5.212:id===15?-5.374:5.292;
      const y=id===14?3.928:3.91;
      box(X,y+.43,.612,.061,.06,1.089,metal,'iron');
      box(X,y+.322,.131,.132,.354,.126,metal,'metal');
      beam([X,y+.196,.149],[X,y+.441,.96],.027,.027,bronze,'iron');
      for(let s of [-1,1])box(X,y+.36,.797+.163*s,.019,.19,.019,metal,'metal');
      medallion(k,id,X,y,.797,.33);
    }
    if([4,5,6,7,13,14].includes(id))stepDown(k,id,id===13?5.438:-5.43);
    if(id===9){
      for(const x0 of [-2.33,2.578,3.329])lantern(k,x0,3.49,.792,x0<0?.416:.358);
    }
    if(id===15){
      for(const x0 of [-3.79,.058,3.856]){
        // The old marquee still has its external supports. One of the
        // three goosenecks lost its bell and the end of the wire is bare.
        box(x0,4.683,.42,.058,.053,.461,0x725741,'iron');
        beam([x0,4.677,.636],[x0,4.553,.749],.038,.038,metal,'metal');
        if(x0<3)cyl(x0,4.536,.747,.164,.083,0x393835,'metal',12,0,0,0,.063);
        else beam([x0,4.526,.749],[x0+.053,4.219,.737],.023,.021,0x271e19,'plain');
      }
    }
    return;
  }
  if(id===2){
    // A resident-built message board, under a drip hood beside number 127.
    box(-2.968,2.653,.089,.679,1.114,.066,0x895b39,'timber');
    box(-2.968,3.244,.141,.801,.054,.248,0x4a4e3e,'metal',.124);
    plane(-2.969,2.645,.123,.573,1.005,0x574131,'wood');
    press(k,id,-2.967,2.929,.127,.433);
    bulletin(k,id,-3.071,2.432,.128);
    transfer(k,id,9,-2.791,2.418,.128,.196,.251,-.101);
    for(const X of [-.329,2.642]){
      cyl(X,2.946,.112,.043,3.621,metal,'iron',7);
      for(const y of [1.244,1.836,3.77,4.669])box(X,y,.101,.153,.067,.146,bronze,'metal');
    }
    salt(k,1.186,1.429,.057,8.936,.764,0xa58e6b);
    patchedGlass(k,id,4.454,2.487,-.168,.539);
    return;
  }
  if(id===12){
    for(const x of [-4.426,4.425]){
      cyl(x,4.15,.144,.377,.138,bronze,'iron',22,PI/2);
      press(k,id,x,4.15,.217,.711);
    }
    bulletin(k,id,-3.53,2.387,-.071);
    patchedGlass(k,id,3.279,2.289,-.074,1.053);
    salt(k,2.493,1.232,.046,6.072,.379,0xcfa778);
    return;
  }
  // Enamel kick strips stitched around the broad sashes. Two different
  // batches of food labels survive above the stand-up service window.
  const deli=id===10;
  press(k,id,3.168,2.364,-.067,.646);
  bulletin(k,id,deli?2.023:1.756,2.252,-.069);
  patchedGlass(k,id,deli?-3.931:3.98,2.279,-.071,.784);
  const trim=deli?0x31635d:0x593126;
  for(const [a,z] of [[-5.152,-2.69],[-.516,5.357]]){
    for(let y of [1.031,1.732])box((a+z)/2,y,.097,z-a,.062,.046,trim,'metal');
    for(let X of [a+.07,z-.07])for(let y of [1.029,1.729]){
      plane(X,y,.122,.027,.027,bronze,'metal',0,0,.787);
    }
  }
  for(let X of [-2.59,-.607]){
    box(X,3.205,.125,.089,.366,.032,metal,'metal');
    for(let y of [3.095,3.185,3.277])plane(X,y,.143,.058,.034,0x272420,'plain');
  }
}
