import * as T from 'three';
import {food} from './food.js';
import {turned} from './handling.js';

const pi=Math.PI, tau=2*pi, {sin,cos,pow,abs}=Math;
const white=0xffffff, charcoal=0x322e2a, nickel=0xbeb4a3, bronze=0x8c7358,
      oak=0xc9ad88, cord=0xa69375, ink=0x232624, cream=0xe8ddc2;
const sides=[-1,1];

// The same soup goes from the rooftop pot to the shelter table.
// A shallow meniscus and diced vegetables replace the flat orange fill.
// Use local spices, not the camp RNG that also controls prop positions.
export function stew(k,x,y,z,r,seed){
  const face=new T.RingGeometry(0,r,18,2),{position:p,uv}=face.attributes;
  const color=new Float32Array(p.count*3);
  for(let j=0;j<p.count;j++){
    const u=p.getX(j)/r,v=p.getY(j)/r,edge=u*u+v*v>.9;
    const shade=edge?.48:.93+.07*sin(21*u+13*v+seed);
    p.setZ(j,edge?.0014:.0009*sin(17*u-15*v+seed));
    uv.setXY(j,.5+.49*u,.5+.49*v);
    color.set([shade,shade*.81,shade*.72],j*3);
  }
  face.setAttribute('color',new T.BufferAttribute(color,3));
  face.computeVertexNormals();
  // A zero inner radius duplicates the centre per radial sector. The
  // closing vertex has no area-weighted face normal of its own.
  for(let j=0;j<p.count;j++){
    if(p.getX(j)===0&&p.getY(j)===0)face.attributes.normal.setXYZ(j,0,0,1);
  }
  food(k,face,'sauce',x,y,z,white,-pi/2,0,seed);
  for(let j=0;j<(r>.1?15:7);j++){
    const a=2.399*j+seed,d=r*(.57+.24*cos(j*3.8+seed)),u=x+d*sin(a),v=z+d*cos(a);
    if(j%4===0)k.box(u,y+.001,v,.012,.008,.016,0xe28b32,'plain',.16,a,.23);
    else if(j%4===1)k.plane(u,y+.002,v,.01,.016,0x516129,'plain',-pi/2,0,a);
    else k.ball(u,y,v,.005,.003,.005,j%2?0xb58a49:0xd7a456,'plain',4);
  }
}

// The shipped vessels end just below the soup. Fill the empty profile
// only after eating so the original room bake, shadows and indexing are
// unaffected. A single glazed liner can serve every identical soup bowl.
const liners=new Map();
export function soup(k,x,y,z,r,seed,name,steam){
  const portion=k.serving('meal',()=>{
    stew(k,x,y,z,r,seed);
    steam?.();
  },name);
  if(!portion)return;
  if(!liners.has(r)){
    const counter=r===.163,roof=r===.147;
    const profile=counter?[[163,-28,0x65482f],[155,-167,0x736254],[133,-195,0x382d23],[0,-195,0x584330]]:
      roof?[[144,-65,0x675846],[143,-117,0x584637],[132,-139,0x413428],[0,-139,0x554035]]:
      [[88,-17,0x935c38],[79,-39,0xdaad72],[49,-68,0xb68b57],[35,-72,0xa46d38],[0,-72,0xc89864]];
    liners.set(r,turned(profile,counter||roof?22:18));
  }
  const dish=new T.Mesh(liners.get(r),k.mats.plain);
  dish.position.copy(k.world(x,y,z));dish.rotation.y=k.yaw();
  dish.matrixAutoUpdate=false;dish.updateMatrix();dish.receiveShadow=true;
  portion.reveal=()=>portion.parts[0].section.mesh.parent.add(dish);
  return portion;
}

// The paper goods and pantry labels share one sheet across all the settlements.
function printedMatter(k){
  return k.canvas(1024,2048,c=>{
    let seed=144;
    const rn=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function word(s,x,y,font,color,m=470){
      c.fillStyle=color;c.font=font;c.textAlign='center';c.fillText(s,x,y,m)
    }
    const dark='#302c25',cream='#e0d3b4';
    rect(0,0,1024,1024,'#d4c8ac');
    rect(0,0,512,512,'#c7bf9e');
    c.save();c.beginPath();c.rect(0,0,512,512);c.clip();
    c.translate(220,240);c.rotate(.42);
    rect(175,-400,292,800,'#759290');
    rect(-440,190,820,214,'#759290');
    for(let j=-8;j<7;j++)for(let l=-6;l<8;l++){
      const x=j*46,y=l*29;
      if(rn()<.09)continue;
      rect(x,y,39,24,rn()<.12?'#778355':'#a5987a');
      rect(x+3,y+3,32,17,'#dbd0b3');
    }
    for(const [x,y] of [[-92,-145],[46,87],[138,58]]){
      c.strokeStyle='#9f3724';c.lineWidth=6;
      c.beginPath();c.ellipse(x,y,38,27,.1,0,tau);c.stroke();
      c.beginPath();c.ellipse(x+4,y,32,30,-.4,.5,tau);c.stroke();
    }
    // A pencil route through the three highlighted stops.
    c.strokeStyle='#963621';c.setLineDash([11,6]);c.lineWidth=4.5;
    c.beginPath();c.moveTo(-92,-123);c.lineTo(-92,84);c.lineTo(39,84);c.lineTo(132,59);c.stroke();
    c.setLineDash([]);c.rotate(-pi*.5);
    word('ORCHARD ST',-7,-101,'bold 16px sans-serif',dark);
    word('ESSEX ST',9,79,'bold 16px sans-serif',dark);
    c.restore();
    rect(10,11,492,78,'#324542');word('LOWER EAST SIDE',253,57,'bold 42px sans-serif',cream);
    word('BLOCK  MAP     /     MANHATTAN',251,80,'bold 14px monospace',cream);
    for(let j=1;j<4;j++){rect(127*j,0,3,511,'#68502d69');rect(127*j+3,0,3,511,'#fffece88')}
    rect(0,255,512,3,'#68502d66');
    word('The Borough',768,73,'bold 74px serif',dark);
    rect(536,90,464,6,dark);
    word('THE LAST FERRY',768,163,'bold 59px serif',dark);
    rect(536,178,464,5,dark);
    for(let col=0;col<4;col++)for(let row=0;row<36;row++)rect(536+117*col,195+row*8,80+rn()*27,4,'#5d5140');
    rect(645,185,240,136,'#887f70');
    for(let j=0;j<25;j++){let h=rn()*110+15;rect(651+j*9,314-h,8,h,'#403d35')}
    for(let j=0;j<4;j++){
      const x=(j%2)*512,y=512+256*(j>>1);
      rect(x,y,512,256,['#883720','#bea351','#41594c','#394959'][j]);
      for(let off of [10,19,234,243])rect(x,y+off,512,4,cream);
      word(['SAN GIULIO','EAST RIVER','GROVE','UPSTATE'][j],x+256,y+116,'bold 73px serif','#ebe2c5');
      word(['TOMATOES','COFFEE','BASIL','BAKED BEANS'][j],x+256,y+182,'bold 48px sans-serif','#fff0cd');
      word('NET WT   16 OZ   (454 g)',x+256,y+215,'bold 19px monospace',cream)
    }
    // Embossed tins with a strip of tiny printing at the crimp. Each
    // label spans only the front of its can so keep the nutrition column
    // on the edge facing the aisle.
    for(let i=0;i<4;i++){
      const x=512*(i%2),y=512+256*(i>>1);
      for(let s of [-1,1]){
        const u=x+256+s*218;
        rect(u-26,y+29,51,30,cream);
        for(let j=0;j<18;j++)rect(u-21+2.4*j,y+33,1+(j%3)*.41,19,dark);
        for(let j=0;j<6;j++)rect(u-22,y+191+j*6,26+rn()*17,2,cream);
      }
      word(['SALERNO   •   ITALIA','ROASTED IN QUEENS','GROWERS UNION','KINGSTON    /    NEW YORK'][i],
        x+256,y+52,'bold 14px sans-serif',cream,292)
    }
    // Grocery list on a salvaged school pad. The blue blanket occupies the
    // adjacent square, so a change of bedding doesn't cost a new draw call.
    rect(0,1024,512,512,'#e1d7b4');
    for(let j=0;j<9;j++)rect(0,1082+54*j,512,2,'#76969d');
    rect(72,1024,3,512,'#ba6648');
    for(let j=0;j<4;j++){
      c.beginPath();c.arc(29,1104+122*j,14,0,tau);c.fillStyle=dark;c.fill()
    }
    c.save();c.translate(282,1133);c.rotate(-.043);
    word('Sunday run',0,0,'bold italic 56px serif',dark,390);
    for(let [i,item] of ['D batteries','filters x 4','rice + beans','basil seeds','ask Lou for ice'].entries()){
      word(item,0,65+56*i,'italic 45px serif',dark,366)
    }
    rect(-142,45,283,5,'#88452e');rect(-140,110,284,5,'#88452e');
    c.restore();
    rect(512,1024,512,512,'#536369');
    for(let j=0;j<2;j++){
      c.save();c.translate(512,1024);if(j){c.translate(512,0);c.rotate(pi/2)}
      for(let i=0;i<4;i++){
        const x=i*128;
        rect(x,0,29,512,'#15303999');rect(x+7,0,3,512,'#d6ab73cc');
        rect(x+51,0,9,512,'#d1b786b8');rect(x+67,0,2,512,'#d7caab');
        rect(x+104,0,6,512,'#612b16b8');
      }
      for(let x=0;x<512;x+=3)rect(x,0,1,512,'#fff9db28');
      c.restore()
    }
    // Cut the repeated plaid down to two full checks. The reclaimed
    // space holds enamel shop fronts salvaged from the submerged counters.
    for(const [j,[name,bg,fg]] of [
      ['ORCHARD  SOUP  KITCHEN','#793425','#ffdfa5'],
      ['LUDLOW  ROASTERS','#d4b783','#32211c'],
      ['ESSEX  FIELD  KITCHEN','#214842','#eee2bf']
    ].entries()){
      c.save();c.translate(512,1280+j*84);
      rect(0,0,512,84,bg);
      c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(12,10,488,64);
      word(name,257,60,'bold 41px serif','#170f0b',389);
      word(name,256,58,'bold 41px serif',fg,389);
      for(const x of [39,473])word('★',x,52,'27px sans-serif',fg);
      // Vertical rust trails below fasteners and chips in the rolled edge.
      for(let q=0;q<151;q++){
        const x=(q*101)%510;
        rect(x,q%2?q%10:74+(q%10),2+q%7,1+q%5,q%3?'#b7723b98':'#cfc89daa')
      }
      for(const x of [23,488])rect(x-2,20,4,48,'#8b451cac');
      c.restore()
    }
    rect(768,1024,256,100,'#262724');rect(774,1030,244,34,'#df9c35');
    word('EAST RIVER   /   2200 W',896,1056,'bold 23px sans-serif',dark,219);
    word('120 V   •   AC      60 Hz',893,1103,'bold 19px monospace',cream,167);
    for(let j=0;j<7;j++)rect(779,1075+5*j,16,2,'#86785c');
    rect(768,1124,256,132,'#c4ab78');rect(777,1133,238,115,'#314745');
    word('MUTUAL AID',896,1180,'bold 34px serif',cream,210);
    rect(790,1192,212,2,cream);
    word('LOWER  EAST  SIDE',896,1226,'bold 20px sans-serif',cream,205);
    // Receiver legends share the paper atlas with the marked-up city map.
    rect(512,410,512,102,'#1d2523');
    for(let j=0;j<66;j++)rect(523+7.42*j,418,2,j%5?12:20,cream);
    word('WX   162.550',695,491,'bold 60px monospace','#b0e2d5',313);
    word('NYC',937,484,'bold 38px monospace','#efb66a',109);
    rect(862,414,6,89,'#e9592d');
    rect(864,415,1,85,'#ffe6a4');
    // Small, hand-painted instructions on discarded shop stock. One
    // different strip for every building, all in the same paper atlas.
    const cards=[
      ['RIVER WATCH','2 bells for the ferry','Lou   /   6 am – noon'],
      ['ALTERATIONS','Patches for trade','Leave the old fabric'],
      ['SUN • ROOM','Start indoors in April','Mina — save the seeds'],
      ['DRYING RACK','Mint, sage, basil','Turn over at noon'],
      ['RAIN ONLY','Flush before use','New filter   5 / 12'],
      ['FIRST AID','Clean dressings only','Bring back the tins'],
      ['SURVEY CREW','Mark high water here','Tuesday   +   11 in.'],
      ['WASH DAY','Return the pegs','Towels every Friday'],
      ['ESSEX RELIEF','Soap + gauze','Check seal before use'],
      ['ROAST NO. 8','Trade for dry firewood','Store above flood line'],
      ['SPARE PARTS','12 V fuses + wire','All sizes in back'],
      ['RADIO CLUB','Monitor 162.55','Leave a relay note'],
      ['PRINT SHOP','Keep paper dry','Flyers on Tuesdays'],
      ['BARBER','Sharpening stones','Do not mix grits'],
      ['MOON CELLAR','Check the yeast','Bottled   05 / 24'],
      ['GLASS RETURN','Rinse + stack','Ask for June']
    ];
    for(const [id,lines] of cards.entries()){
      const x=(id%4)*256,y=1536+(id>>2)*128;
      c.save();c.translate(x,y);
      if(id===0){
        // Old boat station lettering on the back of a salvaged tin sign.
        rect(0,0,256,128,'#14514e');
        rect(6,5,244,118,'#dbd2af');
        rect(9,8,238,112,'#1e4343');
        rect(10,51,236,68,'#d6ceb3');
        word(lines[0],128,42,'bold 36px serif','#fce6ad',209);
        word(lines[1],128,82,'bold italic 23px serif','#32221b',201);
        word(lines[2],128,108,'bold 16px monospace','#853821',197);
        for(let j=0;j<70;j++){
          const h=j%2?126:0,u=(j*73)%256;
          rect(u,h-5,2+j%12,6+j%7,'#a1592dde')
        }
        c.restore();
        continue;
      }
      const accent=['#2f4846','#833e2e','#745427','#365763','#304735'][id%5];
      rect(0,0,256,128,id%2?'#c6b994':'#d7ceb1');
      rect(4,4,248,43,accent);
      word(lines[0],128,36,'900 31px sans-serif','#fae9c8',229);
      rect(12,86,232,1,'#675d473f');
      rect(12,115,232,1,'#675d474a');
      c.save();c.translate(129,78);c.rotate(.03*rn()-.022);
      word(lines[1],0,0,'bold italic 23px serif','#302c23',225);
      word(lines[2],0,33,'italic 21px serif',accent,220);c.restore();
      for(let j=0;j<120;j++)rect(251*rn(),126*rn(),1+rn()*4,1+rn()*2,j%2?'#543b192f':'#ebdcb592');
      c.restore()
    }
    // The two halves of an old panorama from the East River ferry.
    function oval(x,y,w,h,a,color){
      c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill()
    }
    const sky=c.createLinearGradient(0,323,0,389);
    sky.addColorStop(0,'#375d67');sky.addColorStop(.76,'#e99b60');sky.addColorStop(1,'#f3d39d');
    rect(680,323,344,84,sky);oval(771,357,8,8,0,'#fffbc6');
    for(let l=0;l<2;l++)for(let x=680;x<1019;){
      const h=7+Math.floor(rn()*(l?18:34)),w=4+rn()*8,y=382-h;
      rect(x,y,w,h,l?'#243339':'#544648');
      for(let j=0;j<h-2;j+=4)if(rn()>.39)rect(x+1,y+j,2,1,'#eec498');
      x+=w+rn()*2;
    }
    rect(931,339,10,44,'#253037');rect(935,327,1,18,'#253037');
    rect(680,382,344,26,'#365158');
    for(let j=0;j<95;j++)rect(682+324*rn(),383+21*rn(),3+12*rn(),1,j%3?'#d29c7175':'#141926a0');
    for(let j=0;j<24000;j++)rect(rn()*1024,rn()*1536,rn()*4,1+rn()*5,rn()<.4?'#52321425':'#efdfb825');
  },{roughness:.84});
}

export function camp(k,b,{maps,rod,cyl,line,bulb,jumper}){
  const {box,plane,ball,mesh,at,shadow,wall,beam,light}=k;
  const left=b.side<0,i=b.i,main=left&&i===1,near=b.hero;
  const district=2*i+(left?0:1);
  let seed=(i+14)*15291+b.side*169;
  function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  const aged=()=>[0xb29c81,0xe2caa8,0xc7ae8b,0xa08e77][Math.floor(4*rand())];
  const flame=k.glow(0xffba54,3.2);

  function atlas(g,n){
    if(!maps.campLabels)maps.campLabels=printedMatter(k);
    const uv=g.attributes.uv,dh=n<2||n>=6?.5:.25;
    if(n<=-3){
      const [x,w]=[[687,328],[728,72],[899,72]][-3-n];
      for(let j=0;j<uv.count;j++)uv.setXY(j,(x+w*uv.getX(j))/1024,1-(328+74*(1-uv.getY(j)))/2048);
      return
    }
    if(n===7||n>=25){
      const [x,y,w,h]=n===7?[512,1024,256,256]:n<28?[512,1280+84*(n-25),512,84]:
                      n===28?[768,1024,256,100]:[768,1124,256,132];
      for(let j=0;j<uv.count;j++)uv.setXY(j,(x+3+(w-6)*uv.getX(j))/1024,1-(y+3+(h-6)*(1-uv.getY(j)))/2048);
      return
    }
    if(n>=9){
      const index=n-9;
      for(let j=0;j<uv.count;j++)
        uv.setXY(j,((index%4)*256+3+250*uv.getX(j))/1024,1-(1539+(index>>2)*128+122*(1-uv.getY(j)))/2048);
      return
    }
    if(n===1||n===8){
      const y=n===1?4:413,h=n===1?314:96;
      for(let j=0;j<uv.count;j++)uv.setXY(j,.505+.491*uv.getX(j),1-(y+h*(1-uv.getY(j)))/2048);
      return
    }
    for(let j=0;j<uv.count;j++)uv.setXY(j,.004+.5*(n%2)+uv.getX(j)*.492,
      (.504+(n<2?1:n<4?.75:n<6?.5:0)+uv.getY(j)*(dh-.008))/2);
  }
  function print(n,x,y,z,w,h,rx=0,ry=0,rz=0){
    const g=new T.PlaneGeometry(w,h);
    atlas(g,n);
    mesh(g,x,y,z,white,maps.campLabels,rx,ry,rz)
  }

  function placard(x,y,z,w,yaw=0,roll=0){
    at(x,y,z,yaw,()=>{
      box(0,0,0,w+.024,w*.5+.028,.019,0x77654a,'timber',0,0,roll);
      print(9+district,0,0,.011,w,w*.5,0,0,roll);
      for(let s of sides)cyl(s*w*.435,w*(.198+s*roll*.435),.014,.006,.008,bronze,'metal',6,pi*.5);
    })
  }
  // Free hanging panels share the pergola's wind field. Upholstery stays fixed.
  function fabric(nx,ny,tint,point,material=maps.weave,mode=2){
    const g=new T.PlaneGeometry(1,1,nx,ny),{position:p,uv}=g.attributes;
    for(let n=0;n<p.count;n++)p.setXYZ(n,...point(uv.getX(n),1-uv.getY(n)));
    if(material==='plaid'){atlas(g,7);material=maps.campLabels}
    if(material===maps.weave){
      // Wicking along the tent skirt and patchy fading at the ridge.
      // Colors travel with the wind-displaced corners of the same panel.
      if(mode===2){
        const stains=new Float32Array(p.count*3);
        for(let n=0;n<p.count;n++){
          const side=uv.getX(n),v=uv.getY(n);
          const wet=Math.max(0,1-v*4.3)*(.42+.16*cos(side*16+district));
          // Smoked ridge, water collecting below the cotton hem, and
          // narrow panels of replacement cloth on opposite roofs.
          const stripe=(district%2?side:1-side)
          const mend=stripe>.18&&stripe<.37&&v<.66&&v>.16?.19:0;
          const fade=1.09-wet-mend+.05*sin(11*side+district+v*4)-.13*v**6;
          stains.set([fade,fade*.977,fade*(.95-.13*wet)],3*n)
        }
        g.setAttribute('color',new T.BufferAttribute(stains,3));
      }
      if(mode===3){
        const shade=new Float32Array(3*p.count);
        for(let n=0;n<p.count;n++){
          const u=uv.getX(n),t=1-uv.getY(n),fold=sin(22*u+1.93*t);
          const f=(.82+.18*fold)*(1-.39*Math.exp(-120*(t-.55)**2))*(1-.25*t**10);
          shade.fill(f,n*3,n*3+3)
        }
        g.setAttribute('color',new T.BufferAttribute(shade,3))
      }
      if(mode===5){
        const tint=new Float32Array(3*p.count);
        for(let j=0;j<p.count;j++){
          const u=uv.getX(j),y=uv.getY(j);
          const band=u>.27&&u<.46||u>.57&&u<.69;
          const tone=(.74+.21*cos(15*u+y*.8))*(y<.1?.66:1);
          tint.set([tone,tone*(band?.77:.16),tone*(band?.57:.067)],3*j)
        }
        g.setAttribute('color',new T.BufferAttribute(tint,3))
      }
      maps.pinned(g,mode)
    }
    g.computeVertexNormals();
    mesh(g,0,0,0,tint,material)
  }
  // Stuffed canvas, softly rolled edges and stitched dimples.
  function cushion(x,y,z,w,h,d,tint,rx=0,ry=0,rz=0){
    const g=new T.BoxGeometry(w,h,d,w<.5?4:6,4,4),p=g.attributes.position;
    const occlusion=new Float32Array(p.count*3);
    const r=Math.min(w*.31,h*.315,d*.33),v=new T.Vector3(),core=new T.Vector3();
    const lim=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=lim.clone().negate();
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j);
      core.copy(v).clamp(lo,lim);
      v.sub(core).normalize().multiplyScalar(r).add(core);
      const t=v.x/w,u=v.y/h,s=v.z/d;
      v.y+=h*u*(.12*cos(pi*t)*cos(pi*s)+.028*sin(27*t+4*s));
      v.z+=d*s*(.13*cos(pi*t)*cos(pi*u)+.024*sin(24*t-3*u));
      // Tufted upholstery is dark at the loaded seam. The upper,
      // sun-facing edges have lost dye and show the lighter cotton warp.
      const fold=.5+.5*sin(24*t+13*s+3*u);
      const seat=w>.73&&h<.2
      const pull=seat&&u>0?Math.exp(-9*((t-.025)**2+(s+.07)**2)):0
      const wear=.79+.31*u+.12*fold-.28*Math.max(0,-s)-.16*pull;
      v.y-=.023*pull;
      occlusion.set([wear,wear*(1+.12*u),wear*(1+.22*u)],3*j);
      p.setXYZ(j,v.x,v.y,v.z);
    }
    g.setAttribute('color',new T.BufferAttribute(occlusion,3));
    g.computeVertexNormals();mesh(g,x,y,z,tint,'cloth',rx,ry,rz)
  }

  function lantern(x,y,z,hang=false){
    const brass=0xb28d4c;
    at(x,y,z,0,()=>{
      cyl(0,.041,0,.096,.078,bronze,'iron',10,0,0,0,.081);
      cyl(0,.081,0,.097,.023,charcoal,'metal',10);
      cyl(0,.182,0,.071,.18,white,maps.litGlass,10);
      cyl(0,.174,0,.041,.143,white,flame,9);
      for(let a=0;a<tau;a+=pi/3)rod([.079*cos(a),.076,.079*sin(a)],[.079*cos(a),.271,.079*sin(a)],.005,charcoal,'iron',4);
      cyl(0,.283,0,.104,.047,bronze,'iron',12,0,0,0,.062);
      cyl(0,.321,0,.053,.039,charcoal,'metal',8);
      for(const s of sides)rod([s*.085,.254,0],[s*.046,.399,0],.006,brass,'metal',4);
      rod([-.046,.399,0],[.046,.399,0],.006,brass,'metal',4);
      if(!hang)shadow(0,.004,0,.32,.32,.72);
      k.halo(0,.18,0,.51,.224)
      light(0,.181,.035,0xffab54,hang?3.7:2.38,hang?4.25:3.65)
    })
  }
  function mug(x,y,z){
    k.serving('coffee',()=>at(x,y,z,.4,()=>{
      mesh(turned([[41,0,0x705545],[49,9,cream],[53,107,cream],[55,112,0x30464a],
        [50,114,0x30464a],[48,108,cream],[47,94,0x896541],[43,92,0x64381c],[0,92,0x2d190e]],13),
        0,0,0,white,'metal');
      mesh(new T.TorusGeometry(.034,.007,4,8,3.35),-.054,.059,0,cream,'plain',0,0,pi-1.675);
      shadow(0,.003,0,.212,.19,.65)
    }))
  }
  function duffel(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      cushion(0,.138,0,.611,.263,.338,0x838361);
      cushion(-.008,.117,.141,.341,.169,.096,0x707756);
      for(let s of sides){
        box(s*.181,.142,0,.038,.227,.366,0x4e4739,'cloth');
        rod([s*.187,.26,.13],[s*.191,.254,-.122],.017,charcoal,'rope');
        box(s*.181,.162,.19,.05,.035,.012,bronze,'metal');
        line([-.15,.269,s*.1],[.15,.27,s*.1],-.072,.015,'rope',0x544137);
      }
      shadow(0,.006,0,.97,.58,.69);
    })
  }
  function chair(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      const olive=left?0x99926c:0xa6794f;
      for(let s of sides){
        const u=s*.302;
        beam([u,0,.303],[u,.642,-.215],.041,.042,oak,'wood');
        beam([u,0,-.312],[u,.449,.212],.042,.042,oak,'wood');
        beam([u,.361,-.173],[u,.913,-.348],.038,.044,oak,'wood');
        box(u,.623,-.04,.059,.036,.494,oak,'wood');
        beam([u,.409,.129],[u,.621,.158],.037,.039,oak,'wood');
        cyl(u+s*.027,.259,.09,.024,.017,nickel,'metal',6,0,0,pi/2);
        shadow(u,.006,.288,.224,.21,.73);
      }
      for(let v of [-.184,.208])rod([-.321,.421,v],[.321,.421,v],.022,bronze,'metal');
      fabric(10,5,olive,(u,v)=>[(u-.5)*.56,.425-.063*sin(pi*u)+.011*sin(14*u+3*v),-.184+.392*v],'cloth');
      fabric(12,4,olive,(u,v)=>[(u-.5)*.634,.889-.315*v-.016*sin(pi*u),-.331+.096*v-.044*sin(pi*u)+.011*sin(17*u+3*v)],'cloth');
      wall(0,.343,0,.53,.68,.473);
      shadow(0,.004,0,1.02,.84,.54);
    })
  }
  function chest(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      box(0,.211,0,1.021,.389,.544,0x6a5342,'wood');
      for(let j=0;j<4;j++){
        for(let s of sides)box(0,.075+j*.095,s*.273,1.023,.091,.022,aged(),'wood');
        box(0,.423,-.212+j*.141,1.046,.041,.138,aged(),'wood');
      }
      for(const s of sides){
        box(s*.429,.225,0,.043,.443,.58,bronze,'iron');
        box(s*.39,.44,0,.046,.026,.582,bronze,'iron');
        box(s*.428,.351,.299,.072,.102,.019,bronze,'iron');
        box(s*.427,.366,.314,.046,.029,.023,nickel,'metal');
        for(let y of [.07,.257])cyl(s*.428,y,.295,.011,.012,nickel,'metal',5,pi/2);
        for(let u of [-.12,.12])box(s*.527,.248,u,.029,.086,.047,bronze,'iron');
        rod([s*.554,.226,-.122],[s*.554,.226,.122],.014,bronze,'iron');
      }
      print(29,0,.222,.287,.376,.174,0,0,-.023);
      for(let s of sides)cyl(s*.171,.222-.004*s,.289,.007,.012,bronze,'metal',6,pi/2);
      wall(0,.218,0,1.04,.433,.557);
      shadow(0,.006,0,1.69,1.013,.84)
    })
  }

  // Bed alcove assembled on the salvaged cot. A brace carries the lamp so its
  // burner is well clear of the gathered curtains.
  function alcove(){
    const timber=main?0xc5af94:0x968c7c;
    at(-1.94,0,0,0,()=>{
      locker();
      for(const s of sides){
        const u=.671*s;
        for(const v of [-1.067,1.049])box(u,1.04,v,.083,2.08,.081,timber,'wood');
        beam([u,1.709,1.038],[u,2.044,.628],.064,.054,timber,'timber');
        box(u,2.04,0,.096,.115,2.29,timber,'wood');
        if(s<0||main){
          box(u,1.035,-.106,.036,2.059,1.909,0xcbbeab,'timber');
          wall(u,1.035,-.106,.064,2.059,1.913);
        }
        wall(u,1.04,1.049,.087,2.08,.081);
        // A drawcord pulls the middle in, leaving the hem and pelmet loose.
        fabric(14,13,main?0xefdbb4:i===1?0x83978e:0xb78157,(x,t)=>{
          const a=abs(t-.55),w=.071+1.28*pow(a,1.39),u=s>0?1-x:x;
          return [s*(.613-w*u-.038*t),1.968-1.864*t-.028*sin(pi*u)+.011*sin(u*18)*t,
            1.079+(.028+a*.055)*sin(22*u+1.93*t)+.08*pow(t,3)-.024*sin(t*pi)];
        },maps.weave,3);
        for(let n=0;n<2;n++)cyl(s*.551,.914+n*.019,1.07,.087,.017,cord,'rope',9,0,0,s*.17);
        rod([s*.58,.92,1.145],[s*.554,.676,1.15],.009,cream,'rope');
        spun(s*.554,.61,1.15,[[.021,0,.6],[.009,.05],[.017,.06],[.009,.071]],cord,'rope',6);
        for(let j=0;j<5;j++)rod([s*(.082+j*.13),2.027,1.067],[s*(.082+j*.13),1.949,1.067],.011,bronze,'iron');
      }
      box(0,2.038,1.049,1.483,.133,.086,oak,'wood');
      box(0,1.019,-1.088,1.39,2.045,.043,timber,'timber');
      wall(0,1.023,-1.087,1.39,2.05,.05);
      for(let j=0;j<7;j++)box(-.599+.2*j,2.108,0,.195,.037,2.207+(rand()-.5)*.105,aged(),'wood');
      for(let h of [1.228,1.617]){
        box(0,h,-.956,1.269,.039,.215,aged(),'wood');
        for(const s of sides)beam([s*.527,h-.177,-1.047],[s*.527,h,-.877],.024,.03,bronze,'iron');
      }
      for(let j=0;j<9;j++){
        const h=.167+rand()*.118;
        box(-.359+j*.056,1.25+h*.5,-.961,.049,h,.142,
          [0xb06641,0x66715a,0x7f452e,0xc8ac80,0x355e67][j%5],'cloth');
      }
      at(-.642,1.398,.256,pi/2,()=>{
        box(0,0,0,.794,.223,.022,0x63432c,'wood');
        box(0,0,.012,.765,.197,.004,cream,'cloth');
        print(-3,0,.003,.015,.733,.166);
        for(const s of sides)cyl(s*.379,.094,.016,.005,.009,bronze,'metal',6,pi/2)
      });
      lantern(-.382,1.52,-.473,true);
      rod([-.382,1.917,-.473],[-.382,2.083,-.473],.012,ink,'iron');
      cushion(.084,.538,-.733,.745,.161,.483,0xcfc6ac,.28,-.146,-.08);
      // Quilt draped across the old blankets and hanging over the sides.
      function quilt(u,v){
        const edge=pow(abs(2*u-1),6),cross=sin(18*u+3*v);
        const z=-.374+1.471*v+.036*cos(5*u+4*v);
        const y=.687+.032*cos(7*u+v*2)+.022*cross+.019*sin(32*v+3*u)
          -.117*(1-Math.min(1,2.9*v))-.398*edge-.245*pow(v,12);
        return [.577*Math.sin((2*u-1)*pi*.5)+.018*cross*edge,y,z]
      }
      fabric(20,18,main?0xd9be93:0x9ba09f,quilt,'cloth');
      fabric(16,8,white,(u,v)=>{
        const [x,y,z]=quilt(.1+u*.8,(10+v*8)/18);
        return [x*1.029,y+.018+.006*sin(11*u+v),z+.021*v]
      },i===2?maps.rug:'plaid')
    })
  }

  // Pantry paper, cooktop patina, dish cloth and the butcher block occupy
  // one small sheet shared by the three kitchens. Independent wear seed.
  function foodSheet(){
    if(maps.galley)return maps.galley;
    const sheet=maps.galley=k.canvas(1024,512,c=>{
      let state=8195;
      const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
      const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
      function stroke(x,y,u,v,w,t){
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=t;c.stroke();
      }
      const pantry=[
        ['PARIS','Sea Salt','FINE • 120 g','#39525d'],['RIVER','Pepper','BLACK • 80 g','#463d31'],
        ['BURKE','Chili','FLAKES • 90 g','#8b3323'],['ROOF  03','Basil','DRIED • 25 g','#3d5941'],
        ['EAST SIDE','Tomatoes','JUL 29    /   BATCH 4','#a03821'],['ESSEX MILLS','OATS','ROLLED • 16 OZ','#9b6236'],
        ['ORCHARD','Oil','OLIVE • 250 ml','#696432'],['HUDSON','Milk','EVAPORATED','#315471'],
        ['ROOF 03','BOIL FIRST','RAINWATER  /  55 GAL','#863621'],['COLUMBIA','CAMP  7','PORTABLE GAS COOKER','#192728'],
        ['GARDEN CO-OP','Pickles','AUG  8   /   BATCH 2','#495c2a'],['LOWER EAST SIDE','Rice','LONG GRAIN • 1 LB','#674836']
      ];
      pantry.forEach(([brand,name,desc,bg],j)=>{
        const paper='#ecdebb';
        c.save();c.translate(j%4*256,Math.floor(j/4)*128);
        rect(0,0,256,128,bg);
        rect(5,6,246,116,paper);
        rect(9,10,238,108,bg);
        // Hand-stamped return seals on the jars, pressed lines on tins.
        for(let s of [-1,1]){
          for(let q=0;q<4;q++)rect(128+s*(107+2*q),19,1.2,90,'#ffe0ab88');
          for(let m=0;m<5;m++)rect(128+s*(90+3*m),21,1.45,5+2*(m%3),paper)
        }
        // Powdered spices share their grocer's seal. The taller jars
        // keep their own dates and supplier's colours along the lid.
        if(j<4||j===10){
          rect(14,12,228,26,paper);
          c.fillStyle='#694327'
          for(let i=0;i<5;i++)for(const s of [-1,1]){
            c.beginPath();c.ellipse(128+s*(81+i*4),25+4*cos(i*1.7),4,2,s*i*.95,0,tau);c.fill()
          }
        }
        c.textAlign='center';c.fillStyle=j<4||j===10?bg:paper;
        c.font='bold 20px monospace';c.fillText(brand,128,33,145);
        c.fillStyle=paper;
        // Local type, a letterpress shadow and rotated lot codes.
        c.font=(j===8||j===9?'bold 41px sans-serif':j===5||j===11?'bold 55px serif':'bold italic 49px serif');
        c.fillStyle='#1f1a168c';c.fillText(name,129,83,198);
        c.fillStyle=paper;c.fillText(name,128,81,198);
        c.save();c.translate(22,91);c.rotate(-pi/2);
        c.font='bold 7px monospace';c.fillText('L09-'+(197+j*27),0,0,40);c.restore();
        c.font='bold 16px monospace';c.fillText(desc,128,107,211);
        c.restore();
      });
      rect(0,384,256,128,'#e1d2b4');
      for(let j=0;j<8;j++){
        rect(j*32,384,13,128,'#a02e1cad');
        rect(j*32+18,384,2,128,'#7d2720a8');
        rect(0,384+j*16,256,7,'#93261597');
        rect(0,394+j*16,256,1,'#692b2797');
      }
      rect(256,384,512,128,'#a79d88');
      for(let j=0;j<132;j++)rect(256,384+r()*128,512,r()*1.5,r()<.5?'#1c251230':'#fff4e527');
      for(let j=0;j<68;j++){
        const x=280+r()*455,y=399+r()*106;
        const g=c.createRadialGradient(x,y,1,x,y,r()*17+2);
        g.addColorStop(0,'#5a391c56');g.addColorStop(1,'#41250b00');
        rect(x-20,y-20,40,40,g);
      }
      // Thumb smears around the flame control.
      for(let j=0;j<11;j++){
        c.beginPath();c.ellipse(475,456,9+j*2,17+j*2,.39,.08,4.85);
        c.lineWidth=.85;c.strokeStyle='#eee4d455';c.stroke();
      }
      rect(768,384,256,128,'#ab7644');
      for(let j=0;j<290;j++){
        const x=768+r()*159,y=384+r()*128;
        stroke(x,y,x+r()*145,y+4*r(),.25+r()*2,r()<.5?'#4e281724':'#d8b47f52');
      }
      for(let j=0;j<174;j++){
        const x=821+r()*147,y=392+r()*56;
        stroke(x,y,x+42*r()-23,y+r()*69,.4+r(),j%3?'#e8cf9663':'#391f1c62');
      }
      // A pair of recipe cards on the other half of the scratched-steel
      // strip. These have the same texture and draw as the preserving jars.
      for(let j=0;j<2;j++){
        const x=515+j*128;
        rect(x,387,122,122,'#d9ca9d');
        rect(x+4,391,114,31,j?'#4f5c38':'#743925');
        const lines=j?['THURSDAY','4 eggs left','Save two','for June']:['ROAST  08','12 g  •  1 cup','Lou brings','dry oak'];
        c.font='bold 17px monospace';c.fillStyle='#f3e3be';c.fillText(lines[0],x+10,413,102);
        for(let n=1;n<4;n++){
          const v=426+n*24;
          rect(x+8,v+3,107,1,'#5264568b');
          c.font='italic bold 19px serif';c.fillStyle='#3a3026';c.fillText(lines[n],x+9,v,103)
        }
      }
      for(let j=0;j<9300;j++)rect(r()*1024,r()*512,1+2*r(),r()*3,r()<.4?'#371a0e31':'#fff9d42e');
    },{roughness:.64,metalness:.08,normalMap:k.mats.metal.normalMap,normalScale:new T.Vector2(.15,.15)});
    return sheet;
  }
  function patch(g,id,x,y,z,rx=0,ry=0,rz=0){
    const uv=g.attributes.uv,w=id>=15?128:256,x0=id>=15?512+(id-15)*128:id===14?768:256*(id%4),
      y0=id>=15?384:128*Math.floor(id/4);
    for(let j=0;j<uv.count;j++)uv.setXY(j,(x0+3+(w-6)*uv.getX(j))/1024,1-(y0+3+122*(1-uv.getY(j)))/512);
    mesh(g,x,y,z,white,foodSheet(),rx,ry,rz);
  }
  function tag(id,x,y,z,w,h,rx=0,rz=0){
    patch(new T.PlaneGeometry(w,h),id,x,y,z,rx,0,rz);
  }
  // Revolve the actual cross section, including a turned lip, shadowed
  // inside wall and contoured base. Keep every surface in the kit batches.
  function spun(x,y,z,profile,tint,mat='metal',n=main?14:10,rx=0,rz=0,yaw=0){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n);
    const {position:p,uv}=g.attributes,shade=new Float32Array(3*p.count);
    for(let j=0;j<p.count;j++){
      const [,,f=1]=profile[j%profile.length];
      // Cool heat bloom at the steel rim, warm tarnish around the foot.
      const t=j%profile.length;
      if(mat==='metal'&&n>9){
        const high=t>=3&&t<=4;
        shade.set([f*(high?.93:1),f*(t<2?.81:.98),f*(high?1:t<2?.66:.85)],j*3)
      }else shade.fill(f,j*3,j*3+3);
      if(typeof mat==='string')uv.setXY(j,uv.getX(j)*.57,.42+p.getY(j));
    }
    g.setAttribute('color',new T.BufferAttribute(shade,3));
    mesh(g,x,y,z,tint,mat,rx,yaw,rz);
  }
  function label(id,x,y,z,r,h,tilt=0){
    // Match the silhouette of the nine-sided container instead of
    // floating a second, differently faceted shell over the label.
    const wrap=new T.CylinderGeometry(r,r,h,4,1,true,-tau*2/9,tau*4/9);
    if(id>=0)patch(wrap,id,x,y,z,0,tilt);
    else{
      atlas(wrap,-id);
      mesh(wrap,x,y,z,white,maps.campLabels,0,tilt);
    }
  }
  // Salt, oil, dried spices and uncooked rice are ingredients, not meals.
  const pantry={[-2]:['tin','Canned tomatoes'],[-5]:['tin','Baked beans'],
    4:['tin','Preserved tomatoes'],5:['cereal','Rolled oats'],
    7:['milk','Evaporated milk'],10:['tin','Pickles']};
  function jar(id,x,y,z,r,h,yaw=0){
    const label=pantry[id];
    if(!label)return jarShell(id,x,y,z,r,h,yaw);
    k.serving(label[0],()=>jarShell(id,x,y,z,r,h,yaw),label[1]);
  }
  function jarShell(id,x,y,z,r,h,yaw){
    const tin=id<0,spice=id>=0&&id<4;
    const c=tin?[0x8d3a24,0xba863d,0x405844,0x455a6b][-id-2]:
      [0xf4e3c2,0x544137,0xab4521,0x6c733e,0xb9391b,0xb3946c,0x79763e,0xc1aa83,0,0,0x606431,0xdabe8f][id];
    if(tin){
      mesh(new T.CylinderGeometry(r,r,h,9,1,true),x,y+h*.5,z,c,'metal',0,yaw);
      k.cyl(x,y+h-.002,z,r+.001,.008,nickel,'metal',9,0,yaw);
      const rim=new T.CylinderGeometry(r+.002,r+.002,.005,9,1,true)
      mesh(rim,x,y+.004,z,bronze,'metal',0,yaw)
      for(const a of [-.011,.011])plane(x+a,y+h+.003,z,.012,r*.63,0x878578,'metal',-pi/2,0,-.24)
      label(id,x,y+h*.51,z,r+.001,.76*h,yaw);
    }else{
      const neck=id===6?.38:.83,lip=id===6?.68:.85;
      spun(x,y,z,[[r*.9,0,.42],[r,.007],[r,h*lip],[r*neck,h*(lip+.07),.78],[r*neck,h]],
        c,'metal',9,0,0,yaw);
      k.cyl(x,y+h,z,r*(neck+.07),spice?.018:.023,id===4?0xb48d47:id===10?0x774532:charcoal,'metal',9);
      // The transparent exterior and its filled interior use the same
      // facets so the preserves stay just behind the paper and the glass.
      const preserve=id===4||id===10;
      if(preserve){
        mesh(new T.CylinderGeometry(r+.0014,r+.0014,h*.81,9,1,true),x,y+h*.434,z,white,k.glazing('cooler'),0,yaw);
      }
      label(id,x,y+h*(lip*.52),z,r+(preserve?.003:.0015),Math.min(h*.59,r*1.54),yaw);
    }
    shadow(x,y+.002,z,r*3.4,r*3.4,.67);
  }

  function dish(x,y,z,r,h,tint=cream,rx=0,rz=0){
    spun(x,y,z,[[0,0,.38],[r*.59,0,.51],[r,h*.9],[r,h],[r*.87,h*.88],[r*.56,.007,.73],[0,.007,.79]],
      tint,'plain',main?14:10,rx,rz);
  }
  function skillet(x,y,z,r,h,metal,rx=0){
    spun(x,y,z,[[0,0,.36],[r*.75,0,.61],[r*.99,h*.78],[r,h],[r-.008,h],[r*.76,.009,.56],[0,.009,.51]],
      metal,'metal',main?16:12,rx);
  }

  function hearth(){
    // One-burner suitcase hob. Fuel cartridge slides into the right
    // enclosure, away from the burner and the heat-shielded back rail.
    const paint=main?0x55716a:i===1?0x913d2a:0x37536a;
    const work=.85;
    at(.333,work,.008,0,()=>{
      shadow(0,.003,0,.83,.61,.69);
      for(const side of sides)for(const t of sides)box(side*.243,.014,t*.156,.052,.028,.046,ink,'iron');
      box(0,.081,0,.574,.113,.396,paint,'metal');
      box(0,.144,0,.58,.019,.407,0xb6ae98,'metal');
      box(0,.086,-.212,.594,.136,.019,0x8c8374,'iron');
      box(.232,.145,0,.119,.02,.403,paint,maps.patina);
      for(let j=0;j<7;j++)plane(.232,.156,-.109+.032*j,.078,.011,ink,'plain',-pi/2);
      tag(13,0,.082,.2,.565,.105);
      tag(9,-.122,.085,.202,.157,.073);
      for(let j=0;j<6;j++)plane(.007+j*.014,.08,.203,.007,.04,ink,'plain');
      box(.115,.081,.208,.029,.071,.017,ink,'metal');
      box(.115,.065,.222,.034,.014,.022,0x96421c,'metal');
      k.cyl(.208,.08,.213,.044,.024,bronze,'metal',10,pi/2);
      k.cyl(.208,.08,.235,.037,.028,ink,'metal',10,pi/2);
      box(.208,.08,.253,.017,.059,.014,0x47413a,'metal',0,0,.48);
      box(.198,.1,.261,.005,.011,.002,cream,'plain',0,0,.48);
      k.cyl(-.058,.161,0,.143,.017,0x39342f,'iron',12);
      k.cyl(-.058,.177,0,.077,.022,0xb29160,'metal',10);
      for(let j=0;j<3;j++)box(-.058,.189,0,.326,.035,.018,ink,'iron',0,j*pi/3);
      if(main||i===2){
        const flame=k.glow(0x629cda,1.74);
        for(let j=0;j<9;j++){
          const a=tau*j/9;
          mesh(new T.PlaneGeometry(.018,.021),-.058+.075*sin(a),.195,.075*cos(a),white,flame,0,a);
        }
      }
    });
    const y=work+.2065,x=.275,z=.008;
    if(main){
      // The pot just fits the trivet. Twin riveted handles leave space
      // for a ladle and the tomatoes from the growing bench next door.
      spun(x,y,z,[[.122,0,.2],[.144,.008,.37],[.15,.023,.62],[.15,.036,.83],[.151,.178],[.156,.185],[.156,.19],[.149,.193],[.146,.187,.83],[.143,.088,.27]],0xd6caba,'metal',22);
      for(const s of sides){
        for(const v of [-.044,.044]){
          rod([x+s*.14,y+.133,v],[x+s*.203,y+.154,v],.009,nickel,'metal');
          cyl(x+s*.143,y+.133,v,.014,.016,bronze,'metal',8,0,0,pi/2);
        }
        box(x+s*.204,y+.154,0,.022,.023,.114,ink,'metal');
      }
      soup(k,x,y+.154,z,.147,1.53,'Garden stew');
      rod([x+.027,y+.125,z-.032],[x+.176,y+.34,z-.106],.011,oak,'wood');
      ball(x+.177,y+.34,z-.106,.014,.019,.015,oak,'wood',5);
    }else if(i===1){
      // An octagonal aluminium moka pot with a hinged lid.
      spun(x,y,z,[[.063,0,.54],[.078,.014],[.045,.109],[.073,.212],[.074,.222],[.035,.248],[0,.248]],nickel,'metal',8);
      k.cyl(x,y+.108,z,.05,.017,ink,'plain',8);
      k.cyl(x,y+.257,z,.022,.027,charcoal,'plain',7);
      beam([x-.047,y+.176,z],[x-.101,y+.223,z],.041,.026,nickel,'metal');
      for(const a of [.14,.21])rod([x+.053,y+a,z],[x+.112,y+a,z],.012,charcoal,'plain');
      box(x+.115,y+.175,z,.021,.094,.024,charcoal,'plain');
    }else{
      skillet(x,y,z,.146,.054,0x4b4136);
      beam([x+.111,y+.034,z],[x+.355,y+.068,z+.052],.031,.036,0x372e26,'iron');
      for(const s of sides){
        // Ragged lace of fried white with a crisper edge, a soft yolk
        // and a few cracks of black pepper. Give each a different spread.
        const egg=turned([[0,10,cream],[58,10,0xb46b29],[55,13,0xd3974f],
          [47,16,0xfff2c8],[29,19,0xfff9df],[0,20,0xe4d7ae]],13);
        const p=egg.attributes.position;
        for(let j=0;j<p.count;j++){
          const a=tau*Math.floor(j/6)/13,b=1+.07*sin(4*a+s)+.06*cos(7*a+s);
          p.setX(j,p.getX(j)*b*.92);p.setZ(j,p.getZ(j)*b*1.05);
        }
        egg.computeVertexNormals();
        k.serving('meal',()=>{
          mesh(egg,x+s*.055,y,z+.027*s,white,'metal');
          ball(x+s*.061,y+.018,z+.035*s,.026,.018,.026,0xf6a315,'metal',9);
          for(let j=0;j<6;j++)plane(x+s*.055+.031*cos(j*2),y+.020,z+.027*s+.037*sin(j*2),.0018,.003,ink,'plain',-pi/2,0,j);
        },'Fried egg');
      }
    }
  }

  function prep(){
    // Broad blade ground down to a shallow point. The handle and spine
    // rest flat, including both brass pins. Keep the cutting edge inboard.
    function knife(x,z,ang){
      at(x,.883,z,ang,()=>{
        const g=new T.BoxGeometry(.198,.004,.046),p=g.attributes.position;
        for(let j=0;j<p.count;j++){
          if(p.getX(j)<0&&p.getZ(j)>0)p.setXYZ(j,-.032,p.getY(j),.022);
          if(p.getZ(j)>0)p.setY(j,p.getY(j)*.36);
        }
        g.computeVertexNormals();
        mesh(g,0,0,0,0xf7eee4,'metal');
        box(.155,.002,-.009,.117,.015,.025,0x643822,'wood');
        for(let u of [.122,.184])k.cyl(u,.01,-.009,.004,.002,0xccab6b,'metal',5);
      })
    }
    function towel(){
      const g=new T.PlaneGeometry(1,1,8,7),p=g.attributes.position,uv=g.attributes.uv;
      for(let j=0;j<p.count;j++){
        const u=uv.getX(j),t=1-uv.getY(j),d=Math.max(0,(t-.2857)*1.4);
        p.setXYZ(j,-.656+.167*u+.016*d,.854-.326*d+.004*sin(7*u+t),
          .174+.715*Math.min(t,.2857)+d*.023+.012*sin(18*u+t)*d);
      }
      g.computeVertexNormals();
      patch(g,12,0,0,0);
    }
    towel();
    const count=main?4:3;
    for(let n=0;n<count;n++)jar((main?n:n+i)%4,-.644+.097*n,.85,-.267+.014*sin(n),.034,.106+.022*(n%2),.24*cos(n));
    jar(6,-.251,.85,-.271,.045,.253,.081);
    if(main||i===2){
      box(-.299,.864,.122,.505,.028,.372,0xd3ad79,'wood');
      tag(14,-.299,.879,.122,.497,.363,-pi/2);
      knife(-.298,.232,.117);
      if(main){
        k.serving('tomato',()=>{
          food(k,maps.tomato.clone(),'tomato',-.446,.929,.038,white,.08,.71);
          for(let j=0;j<5;j++){
            const a=j*tau/5;
            rod([-.446,.966,.038],[-.446+.032*sin(a),.975,.038+.032*cos(a)],.004,0x5f762e,'plain',3);
          }
        });
        // Three overlapping slices, torn basil and the saved stem.
        k.serving('tomato',()=>{
          for(let j=0;j<3;j++){
            const x=-.337+.039*j,z=.048+.017*j,h=.884+.01*j;
            shadow(x,.88,z,.131,.118,.61);
            mesh(new T.CylinderGeometry(.047,.047,.01,18,1,true),x,h,z,0xaf2615,'metal',0,j*.47);
            food(k,new T.CircleGeometry(.047,18),'slice',x,h+.005,z,white,-pi/2,0,j*.47);
          }
          for(let j=0;j<5;j++)plane(-.141+.021*sin(5*j),.882+.002*j,.048+.043*cos(5*j),.047,.065,0x99c658,'leaf',-pi/2,0,j*1.8);
        },'Tomato and basil');
      }else{
        dish(-.355,.88,.05,.11,.028);
        k.serving('bread',()=>{
          for(let j=0;j<2;j++){
            const x=-.364+j*.032,y=.902+j*.02,a=.18-j*.44;
            const g=new T.BoxGeometry(.114,.02,.103,4,1,4),p=g.attributes.position;
            for(let l=0;l<p.count;l++){
              const u=p.getX(l),v=p.getZ(l),corner=Math.abs(u*v)>.0027;
              p.setXYZ(l,u*(corner?.86:1)+.001*sin(146*v),p.getY(l),
                v*(corner?.91:1)+.005*cos(31*u));
            }
            food(k,g,'crumb',x,y,.058,0xd58e54,0,a);
            food(k,new T.PlaneGeometry(.104,.096),'crumb',x,y+.0104,.06,0xffdbad,-pi/2,0,a);
          }
        },'Sliced bread');
        jar(10,-.159,.88,.064,.054,.153,-.34);
      }
    }else{
      print(1,-.296,.853,.095,.361,.384,-pi/2,0,.076);
      dish(-.205,.855,.139,.106,.025);
      mug(-.202,.863,.141);
      jar(-3,-.492,.85,.031,.066,.167,.142);
      jar(7,-.45,.855,.167,.046,.109,-.215);
      rod([-.458,.862,.281],[-.244,.862,.247],.005,nickel,'metal');
      ball(-.442,.862,.279,.03,.007,.016,nickel,'metal',6);
    }
    // Salvaged tin holds a wooden spoon, spatula and two soup spoons.
    spun(-.108,.85,-.227,[[.059,0,.45],[.062,.142],[.056,.146],[.053,.074,.16]],nickel,'metal',10);
    for(let j=0;j<4;j++){
      const x=-.205+j*.057,h=1.108+rand()*.072,z=-.229+.014*sin(4*j),c=j===2?oak:nickel;
      rod([-.106,.907,-.228],[x,h,z],.007,c,j===2?'wood':'metal');
      if(j===0){
        box(x,h,z,.044,.062,.006,0x9b9081,'metal',0,0,.23);
        for(let t=-1;t<=1;t++)box(x+.01*t,h,z+.004,.004,.041,.002,ink,'plain',0,0,.23);
      }else ball(x,h,z,.021,.039,.011,c,j===2?'wood':'metal',6);
    }
  }

  function kitchen(){
    // Fitted shelves, drip-proof back, and a steel wind guard behind the
    // burner. Keep all supports clear of the footpath between bunks.
    box(0,1.078,-.507,1.93,2.157,.05,0xab9475,'timber');
    wall(0,1.078,-.507,1.93,2.157,.069);
    for(let s of sides)box(s*.926,1.108,-.413,.084,2.216,.146,aged(),'wood');
    box(0,2.114,-.358,1.921,.084,.121,oak,'wood');
    box(.488,1.141,-.47,.782,.625,.021,bronze,'iron');
    // Heat blooms fan out above the burners, underneath the soot line.
    const shield=new T.PlaneGeometry(.782,.625,9,6),sp=shield.attributes.position;
    const steel=new Float32Array(sp.count*3);
    for(let j=0;j<sp.count;j++){
      const x=sp.getX(j),h=sp.getY(j)+.313;
      const char=Math.exp(-8*(h-.23)**2-36*(abs(x)-.193)**2);
      const f=.98-.64*char-.22*Math.exp(-25*h);
      steel.set([f,f*(.91+.06*char),f*(.77+.36*char)],j*3)
    }
    shield.setAttribute('color',new T.BufferAttribute(steel,3));
    mesh(shield,.488,1.141,-.458,0xd7cdbf,maps.patina);
    rod([.097,1.453,-.457],[.879,1.453,-.457],.008,nickel,'metal',6);
    for(let s of sides)for(let t of sides)k.cyl(.488+s*.351,1.141+t*.258,-.454,.012,.011,bronze,'metal',5,pi/2);
    // The detachable grill hangs on two hooks when the pot is on the hob.
    if(main){
      for(const x of [.143,.61]){
        rod([x,.964,-.426],[x,1.287,-.426],.009,charcoal,'iron');
        rod([x,1.282,-.458],[x,1.282,-.409],.009,nickel,'metal');
      }
      for(const y of [.97,1.282])rod([.139,y,-.426],[.616,y,-.426],.009,charcoal,'iron');
      for(let j=1;j<14;j++){
        const x=.143+.0334*j;
        rod([x,.97,-.426],[x,1.282,-.426],.0045,j%4?bronze:0x4f453b,'metal',4);
      }
    }
    const tins=main?[-2,4,4,10,-5,6,-3,11,-4,5,-2]:
      i===1?[-3,7,-3,5,-5,10,4,11]:[10,-2,-5,4,-4,11,5,-3];
    for(let row=0;row<2;row++){
      const h=1.423+.372*row;
      box(-.396,h,-.314,.879,.036,.328,aged(),'wood');
      for(let x of [-.805,.006])beam([x,h-.157,-.475],[x,h,-.202],.024,.021,bronze,'iron');
      // Low front rail stops a gust knocking the preserves off the shelf.
      for(let x of [-.819,.023])box(x,h+.045,-.164,.021,.119,.026,bronze,'iron');
      rod([-.819,h+.063,-.156],[.023,h+.063,-.156],.008,nickel,'metal');
    }
    for(let j=0;j<tins.length;j++){
      const count=main?6:4,lane=j%count,row=j>=count,id=tins[j];
      const x=-.745+(main?.138:.203)*lane+.013*rand(),y=1.441+(row?.372:0);
      const z=-.247-.092*rand(),radius=id===6?.042:.05+.008*rand();
      const h=id===6?.24:id<0?.127:((id===4||id===10)?.156:.217);
      jar(id,x,y,z,radius,h,.245*sin(7*j+i));
    }
    // A cast-iron pan, an old copper sauteuse and a perforated skimmer.
    rod([.062,1.927,-.31],[.895,1.927,-.31],.017,nickel,'metal');
    for(const x of [.087,.862])rod([x,1.927,-.49],[x,1.927,-.303],.019,bronze,'iron');
    for(let j=0;j<3;j++){
      const x=.207+j*.259,r=[.114,.131,.086][j],h=1.605-.052*cos(j*4);
      beam([x,h+r*.68,-.283],[x,1.888,-.283],.032,.019,j===2?nickel:charcoal,j===1?'wood':'metal');
      mesh(new T.TorusGeometry(.019,.005,3,7),x,1.893,-.283,bronze,'metal');
      rod([x,1.942,-.311],[x,1.889,-.273],.006,nickel,'metal');
      skillet(x,h,-.294,r,j===2?.034:.055,j===2?nickel:j===1?0xc48b62:0x46413c,pi/2);
      if(j===2)for(let m=-1;m<=1;m++)for(let u=-1;u<=1;u++)
        plane(x+m*.029,h+u*.029,-.284,.011,.011,ink,'plain',0,0,.71);
    }
    // The old list curls out at its wet corners, pinned at the top.
    // The east-side crews have marked their breakfast rota and brew ratio.
    const note=new T.PlaneGeometry(.349,.377,3,3),corners=note.attributes.position;
    for(let j=0;j<corners.count;j++){
      const u=corners.getX(j),v=corners.getY(j);
      corners.setZ(j,(.19-v)**2*(.067+.34*Math.abs(u)+.05*sin(14*u)));
    }
    note.computeVertexNormals();
    if(main){atlas(note,6);mesh(note,-.45,1.174,-.473,white,maps.campLabels,0,0,.04)}
    else patch(note,i===1?15:16,-.45,1.174,-.473,0,0,.04);
    for(const x of [-.591,-.302])k.cyl(x,1.338,-.462,.011,.024,0x8b3524,'metal',5,pi/2);
    hearth();
    prep();
    // Bus tub on the bottom shelf and a small stack of enamel bowls.
    box(0,.242,0,1.327,.034,.594,0xb8a280,'wood');
    box(-.356,.351,-.021,.41,.184,.385,main?0x476663:0x425260,'plain');
    box(-.356,.437,-.021,.431,.034,.405,0x88938b,'plain');
    box(-.356,.456,-.021,.401,.007,.371,0x263332,'plain');
    for(let j=0;j<3;j++)dish(-.351,.459+j*.031,-.03,.126,.061,j===1?0x648988:cream);
    if(main){
      box(-.909,1.954,.038,.072,.078,.919,oak,'timber');
      beam([-.91,1.525,-.358],[-.91,1.94,.178],.046,.071,oak,'wood');
      lantern(-.91,1.508,.389,true)
    }else{
      // Plastic water canister and cup beneath the fold-out stove.
      box(.281,.442,-.044,.356,.366,.281,i===1?0x9a9d85:0x627f76,'plain');
      for(const s of sides){
        box(.281+s*.15,.45,-.035,.041,.363,.297,0x78877a,'plain');
        box(.321+s*.066,.65,-.031,.024,.079,.051,0x929472,'plain');
      }
      box(.321,.692,-.031,.154,.026,.052,0x929472,'plain');
      k.cyl(.163,.64,-.034,.037,.045,0x982f1d,'plain',8);
      mug(.066,.259,.191);
    }
  }

  function catchment(){
    at(1.546,0,-.31,0,()=>{
      for(let s of sides)box(.287*s,.089,0,.104,.171,.781,oak,'timber');
      for(let j=0;j<6;j++)box(-.351+j*.14,.196,0,.131,.05,.79,aged(),'wood');
      cyl(0,.699,0,.344,.957,0x57a3b7,maps.patina,20);
      for(let h of [.245,.552,.862,1.16])cyl(0,h,0,.358,.03,bronze,'iron',20);
      cyl(0,1.186,0,.333,.025,nickel,maps.patina,20,0,0,0,.306);
      cyl(0,1.201,0,.119,.021,charcoal,'iron',12);
      const run=[[.711,2.565,-.362],[.711,2.203,-.362],[.625,2.099,-.303],[.087,1.857,0],[0,1.735,0],[0,1.178,0]];
      for(let j=1;j<run.length;j++){
        rod(run[j-1],run[j],.061,nickel,maps.patina,12);
        ball(...run[j],.065,.069,.065,0x988971,'metal',8);
      }
      for(let y of [1.29,1.661])cyl(0,y,0,.073,.032,bronze,'iron');
      const sticker=new T.CylinderGeometry(.348,.348,.154,6,1,true,-.55,1.1);
      patch(sticker,8,0,1.014,0);
      // Strapped sediment filter, brass shutoff and crook-neck tap over
      // the wash bowl. Both lines terminate in fittings above the tray.
      const u=-.327;
      k.cyl(u,.928,.171,.064,.321,cream,'plain',10);
      for(let h of [.79,1.056]){
        k.cyl(u,h,.171,.071,.046,0x404948,'metal');
        box(u+.03,h,.104,.134,.036,.096,bronze,'iron');
      }
      line([u,1.084,.18],[-.143,1.195,.06],-.091,.014,'iron',ink);
      rod([u,.795,.171],[u,.795,.46],.021,bronze,'metal');
      k.cyl(u,.767,.457,.023,.088,bronze,'metal',8);
      k.cyl(u,.718,.457,.027,.023,nickel,'metal',8);
      k.cyl(u,.837,.311,.011,.079,bronze,'metal');
      mesh(new T.TorusGeometry(.043,.008,4,10),u,.872,.311,0xa73520,'metal',pi/2);
      for(let n=0;n<2;n++)box(u,.872,.311,.085,.009,.008,0xaa4533,'metal',0,n*pi/2);
      // Narrow draining bench. Dishes stand in individual bent wire slots.
      for(const s of sides){
        const x=-.137+s*.361;
        box(x,.266,.602,.057,.532,.057,0x998362,'wood');
        box(x,s<0?.256:.368,.273,.057,s<0?.512:.294,.057,0x998362,'wood');
        beam([x,.069,.602],[x,.469,.321],.04,.044,0xb38c69,'timber');
        box(x,.469,.447,.07,.087,.41,bronze,'wood');
      }
      for(let j=0;j<4;j++)box(-.137,.527,.355+.092*j,.849,.032,.084,0xdcbd98,'wood');
      dish(-.346,.543,.497,.162,.118,0xccc8ad);
      k.cyl(-.346,.606,.497,.135,.009,0xc8e7e2,'glass',14);
      for(const v of [.37,.616])rod([-.075,.552,v],[.096,.552,v],.008,nickel,'metal');
      for(let j=0;j<4;j++){
        const x=-.071+.057*j;
        for(const v of [.37,.616])rod([x,.552,v],[x,.642,v],.006,nickel,'metal');
        rod([x,.641,.37],[x,.641,.616],.006,nickel,'metal');
        if(j<3)dish(x+.016,.649,.493,.106,.021,j===0?0x607c7e:cream,0,-pi/2+.074);
      }
      at(.177,.545,.501,pi,()=>mug(0,0,0));
      shadow(0,.004,0,1.28,1.22,.75);
      wall(0,.603,0,.747,1.207,.737);
      wall(-.137,.322,.48,.848,.646,.374)
    })
  }

  // A hand-me-down settee covered with a second, folded kelim.
  function lounge(){
    // Two runs share a hook on the corner of the sleeping hut.
    function festoon(a,b,n,sag){
      const step=t=>[a[0]+(b[0]-a[0])*t,
        a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t];
      for(let j=1;j<=n;j++){
        const p=step(j/n);
        rod(step((j-1)/n),p,.009,ink,'iron',5);
        if(j<n)bulb(...p)
      }
    }
    festoon([-5.669,2.592,-.709],[-5.368,2.226,-3.318],6,.301);
    festoon([-5.368,2.226,-3.318],[-3.357,2.573,-.725],5,.19);
    at(-5.167,.099,-2.167,pi/2,()=>{
      for(let s of sides)for(let t of sides)box(.737*s,.079,.274*t,.079,.158,.08,bronze,'wood');
      box(0,.202,0,1.685,.19,.698,0x73422a,'wood');
      for(let s of sides){
        cushion(s*.421,.561,-.256,.88,.657,.209,0x825038,-.126,s*.03,-.04*s);
        cushion(s*.383,.352,.06,.786,.186,.612,s>0?0x9b6744:0x835438,0,0,s*.036);
        cushion(s*.822,.403,.021,.163,.428,.718,0x714431);
        for(let j=0;j<3;j++)cyl(s*.82,.291+.081*j,.382,.012,.014,bronze,'metal',6,pi/2);
      }
      cushion(-.511,.609,-.011,.406,.39,.188,0xbaa585,-.419,.346,.124);
      for(let s of sides){
        for(let v of [.333,.391])rod([s*.031,v,.362],[s*.721,v,.362],.005,0x53311e,'rope',4);
        for(let u of [.182,.57])ball(u*s,.646,-.139,.021,.021,.012,0x73492a,'cloth',6);
      }
      // Follow the contours of the back, loaded seat and front piping.
      // A little extra material gathers where the cushions meet.
      const wrap=new T.CatmullRomCurve3([
        [.81,-.422],[.908,-.381],[.949,-.269],[.927,-.165],[.81,-.118],
        [.55,-.077],[.485,-.028],[.469,.119],[.464,.285],[.429,.37],
        [.312,.398],[.188,.394]
      ].map(([h,d])=>new T.Vector3(0,h,d)));
      fabric(14,26,white,(u,v)=>{
        const {y,z}=wrap.getPointAt(v),a=15*u+3*v;
        const gather=.013*sin(a)+.009*sin(26*u);
        return [.284+(u-.5)*.659+.074*sin(4*v),
          y+gather+.014*sin(pi*u),z+.016*cos(22*u+3*v)+gather*v]
      },maps.rug);
      wall(0,.407,0,1.744,.816,.652);shadow(0,.004,0,2.569,1.222,.84);
    });
    chest(-3.699,.099,-2.29,.052);
    at(-3.699,.099,-2.29,.052,()=>{
      lantern(-.29,.445,-.053);
      mug(.318,.446,.123);
      print(1,.04,.448,.032,.336,.367,-pi/2,0,-.184)
    });
    chair(-2.146,.098,-3.12,-1.061);
  }

  function ivy(x,y,z,n){
    let u=x,v=y;
    for(let j=0;j<n;j++){
      let a=u+.058*sin(j*.68),b=v-.066;
      rod([u,v,z],[a,b,z],.005,0x5b6228,'plain',3);
      for(let s of sides){
        const scale=.106+rand()*.112;
        const leaf=maps.leafBlade.clone().scale(scale,scale,scale);
        leaf.rotateZ(s*(2+rand()*.84)).rotateY((rand()-.5)*1.4);
        mesh(leaf,a,b,z,rand()<.42?0xadd068:0xe2cf70,maps.garden)
      }
      u=a;v=b;
    }
  }

  function trim(){
    // A string of onions, trailing herbs and a lamp built from a short
    // length of salvaged conduit over the food prep area.
    for(let x of [-.84,.827]){
      beam([x,2.104,-.431],[x,2.104,.385],.043,.052,nickel,'iron');
      beam([x,1.71,-.362],[x,2.095,.297],.041,.037,oak,'wood');
    }
    for(let j=0;j<5;j++)box(0,2.153,-.412+j*.181,1.987,.042,.177,aged(),'wood');
    box(0,2.107,.324,1.81,.061,.094,bronze,'iron');
    rod([-.51,2.062,.33],[.505,2.062,.33],.017,white,flame,8);
    line([-.533,2.059,.333],[-.819,2.074,-.3],.113,.008,'iron',ink);
    box(0,2.157,.386,1.137,.176,.039,bronze,'iron');
    print(main?25:i===1?26:27,0,2.157,.407,1.123,.166);
    for(const s of sides)cyl(.518*s,2.202,.409,.009,.012,nickel,'metal',6,pi/2);
    light(.093,1.978,.315,0xffca83,3.41,4.29);
    if(!main)return;
    // Patch the gap between the bunk and the tool wall.
    box(-1.126,1.058,-.478,.296,2.116,.042,oak,'wood');
    wall(-1.121,1.058,-.478,.28,2.116,.042);
    box(-1.213,2.03,.064,.062,.094,1.122,oak,'timber');
    for(const s of sides){
      const x=s<0?-2.589:-1.42;
      box(x,2.168,1.012,.383,.119,.214,aged(),'wood');
      box(x,2.225,1.012,.363,.03,.19,0x453426,'roof');
      ivy(x-.12,2.239,1.132,s<0?12:6);
      ivy(x+.113,2.24,1.132,s<0?5:11);
    }
    ivy(.831,2.199,.405,8);
    line([.721,2.112,.283],[.74,1.733,.279],.01,.007,'rope',cord);
    for(let j=0;j<7;j++){
      const a=j*2.37,x=.738+.036*cos(a),z=.279+.039*sin(a),y=1.889-j*.031;
      spun(x,y,z,[[.004,0,.48],[.031,.009,.69],[.036,.031],[.026,.055],[.009,.072],[.006,.091,.62]],
        j%3?0xb96833:0xd69e56,'cloth',8,-.34*sin(a),.34*cos(a));
      rod([x,y+.001,z],[x+.009*cos(a),y-.009,z+.008*sin(a)],.004,cord,'rope',4)
    }
    // Narrow reclaimed crate at the base of the stove and tins inside.
    for(const s of sides)box(.361,.352,.181*s,.361,.078,.019,aged(),'wood');
    for(const s of sides)box(.361+s*.172,.346,0,.024,.174,.359,aged(),'wood');
    jar(-2,.275,.259,.081,.056,.168,-.15);
    jar(-5,.437,.259,.072,.062,.168,.29);
    jar(11,.34,.259,-.081,.072,.243,-.2);
    mug(-.013,.259,.117);
    // Small personal effects pinned to the outer wall of the sleeping hut.
    at(-1.248,1.353,.091,pi/2,()=>{
      box(0,0,0,.705,.493,.024,0x695239,'wood');
      print(0,-.081,.013,.016,.412,.398,0,0,.06);
      print(1,.163,-.068,.019,.183,.207,0,0,-.135);
      for(let x of [-.232,.017,.138])cyl(x,x>.03?.015:.184,.026,.012,.01,0xb04131,'metal',6,pi/2)
    });
    // A trickle from the collection pipe runs to the eave.
    rod([2.257,2.555,-.672],[2.312,2.782,-.667],.057,nickel,maps.patina,10);
    rod([2.318,2.781,-.667],[2.318,2.759,.889],.057,nickel,maps.patina,10);
    for(let u of [-.171,.47]){
      box(u,2.066,.319,.019,.047,.058,bronze,'iron');
    }
    line([-1.743,2.171,1.072],[-.82,2.136,.171],.098,.011,'rope',cord);
    line([.883,2.131,.019],[2.266,2.565,-.672],.127,.012,'iron',charcoal)
  }

  // Portable generator in a welded tube frame, isolated on rubber feet.
  function generator(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      const ochre=left?0x9e6628:0x9e492e;
      for(let s of sides){
        for(let d of sides){
          box(s*.316,.029,d*.215,.093,.052,.109,ink,'iron');
          rod([s*.329,.054,d*.211],[s*.329,.493,d*.211],.022,charcoal,'metal')
        }
        for(let h of [.058,.486]){
          rod([s*.329,h,-.223],[s*.329,h,.223],.022,charcoal,'metal');
          rod([-.329,h,s*.21],[.329,h,s*.21],.021,charcoal,'metal');
        }
      }
      box(0,.412,0,.609,.129,.365,ochre,maps.patina);
      // A hinged fuel cap and braided pull start remain visible on the
      // service side without introducing any extra material variants.
      box(.131,.505,.006,.031,.009,.101,bronze,'iron');
      box(-.229,.328,.184,.12,.061,.043,ink,'iron');
      rod([-.177,.31,.201],[-.14,.239,.248],.008,cord,'rope');
      for(let s of sides)box(s*.254,.427,.181,.024,.147,.021,bronze,'iron');
      cyl(.122,.486,.06,.058,.032,nickel,'metal',8);
      box(.131,.205,0,.26,.24,.34,0x61625d,'metal');
      for(let j=0;j<6;j++)box(.143,.104+j*.032,.176,.182,.014,.047,ink,'iron');
      cyl(-.126,.208,.008,.132,.379,bronze,'iron',12,pi/2);
      cyl(-.126,.208,.203,.105,.034,ochre,'metal',12,pi/2);
      cyl(-.126,.208,.23,.083,.021,charcoal,'metal',12,pi/2);
      for(let j=0;j<6;j++)box(-.126,.208,.244,.175,.015,.012,bronze,'metal',0,0,j*pi/6);
      box(.126,.409,.189,.233,.112,.024,0x454947,'metal');
      print(28,.115,.411,.205,.214,.084);
      cyl(.214,.391,.213,.021,.036,bronze,'metal',8,pi/2);
      jumper([.214,.391,.228],[.409,.039,.192],.084,ink,.013);
      rod([.409,.039,.192],[.457,.029,.188],.024,charcoal,'iron',6);
      shadow(0,.004,0,1.028,.802,.78);
      wall(0,.26,0,.675,.52,.442)
    })
  }

  // Ridge tents use the same wind shader as the canopy. Seams follow
  // curved load lines back to the guy ropes. Distant roofs omit fasteners.
  function bedroll(){
    // Quilt into a single tapered shell. Each baffle is stitched down
    // into the mattress along its seams, with a gathered toe and a zip.
    const g=new T.PlaneGeometry(1,1,12,32),{position:p,uv}=g.attributes;
    const dye=new Float32Array(p.count*3);
    for(let j=0;j<p.count;j++){
      const u=2*uv.getX(j)-1,v=1-uv.getY(j),taper=1-.24*v**2;
      const rim=1-(2*v-1)**12,loft=sin(v*8*pi)**2,zip=j%13===1;
      const puff=Math.sqrt(1-u*u)*rim*(.089+.043*loft+.012*sin(v*27+u*7));
      // Keep the zipper above the crowned centre of the mattress. Turn
      // the sides and the foot back underneath to hide the raw edge.
      const roll=.237-.037*u**8-.022*(2*v-1)**10;
      const k=(.96-.35*(1-loft))*Math.min(1,.48+rim*.58)*(1-.44*u**6);
      p.setXYZ(j,.148+.322*u*taper,roll+puff+(zip?.008:0),-.554+1.39*v+.045*u*u*cos(pi*v));
      dye.set([k*(zip?2.2:1),k*(zip?1.43:1),k*.92],3*j)
    }
    g.setAttribute('color',new T.BufferAttribute(dye,3));g.computeVertexNormals();
    mesh(g,0,0,0,district===7?0xb97243:district===6?0x68858a:0x818559,'cloth');
    const index=13*22+1,x=p.getX(index),y=p.getY(index),z=p.getZ(index);
    box(x,y+.006,z,.022,.014,.033,bronze,'metal');
    rod([x,y+.01,z],[x+.049,y+.017,z+.033],.006,nickel,'metal',5)
  }
  function bivouac(x,z,yaw){
    at(x,0,z,yaw,()=>{
      const tint=[0xd5b272,0x798565,0xb8956a,0x557b87][(i+2+b.side)%4];
      const nx=near?12:5,ny=near?9:4;
      const width=.907,depth=1.153,apex=1.41+.085*((district+2)%4);
      box(0,.036,0,width*2,.066,2*depth,0x454538,'roof');
      wall(0,.617,0,1.695,1.235,2.27);
      shadow(0,.008,0,2.65,3.48,.77);
      for(let s of sides){
        const point=(u,v)=>{
          const fold=sin(pi*v)*sin(pi*u),stress=sin((u-.5)*26+v*3)*.031;
          return [s*(width*v+fold*(-.081+stress)),apex-(apex-.079)*v-
            (.068*(1-v)+.044*fold)*sin(u*pi)+.042*fold*cos(12*v+5*u),depth*(2*u-1)]
        };
        fabric(nx,ny,tint,point);
        fabric(near?7:3,near?8:3,tint,(u,v)=>{
          const run=v*width;
          const gap=s<0?.68:.83;
          return [s*run*(u+gap*(1-u)*sin(.64*v*pi)),apex-(apex-.079)*v,
            depth+.03*sin(24*u+2*v)*sin(pi*v)]
        });
        fabric(near?5:3,near?6:3,tint,(u,v)=>[s*width*v*u,apex-(apex-.079)*v,-depth+.023*sin(5*u+3*v)]);
        for(let t of sides){
          rod([s*width,.079,t*depth],[0,apex,t*depth],.022,cord,'rope');
          if(near&&t<0)rod([s*.025,.087,t*depth],[0,apex,t*depth],.018,bronze,'metal');
        }
        if(near){
          for(let edge of [.5]){
            let from=point(edge,0);
            for(let n=1;n<=6;n++){
              const to=point(edge,n/6);
              rod(from,to,.009,0x87674b,'rope',4);
              from=to
            }
          }
          let prev=[0,apex,depth+.026];
          for(let t=1;t<=10;t++){
            const v=t/10,r=s<0?.68:.83;
            let p=[s*width*v*r*sin(.64*pi*v),apex-(apex-.079)*v,depth+.025];
            rod(prev,p,.012,0x514538,'cloth',4);
            if(t===6){
              box(p[0],p[1],p[2],.034,.046,.019,nickel,'metal');
              rod(p,[p[0]-.014,p[1]-.077,p[2]+.01],.006,bronze,'metal',4)
            }
            prev=p
          }
          // Rooftop guy lines are anchored to loose concrete blocks.
          for(let d of sides){
            const u=s*1.168,v=d*.854;
            box(u,.076,v,.19,.152,.347,0xc1ad92,'concrete');
            const anchor=point((v/depth+1)*.5,.63);
            rod(anchor,[u,.161,v],.009,cord,'rope',4);
            box(...anchor,.032,.059,.095,bronze,'cloth',0,0,s*.531);
            box(u,.161,v,.024,.026,.121,0x92724e,'iron')
          }
        }
      }
      line([0,apex,-depth],[0,apex,depth],.067,.021,'rope',cream);
      // Overlapping rain fly, a soft dark ground sheet, pegs and a rolled
      // flap held out of the water by the two front tensioners.
      for(let s of sides){
        fabric(near?9:4,4,district%2?0xaa7545:0x4d6554,(u,v)=>{
          const a=.325*v,f=sin(pi*a)*sin(pi*u);
          const drape=sin((u-.5)*26+a*3)*.031;
          return [s*(width*a+f*(-.081+drape)+.023*v),
            apex-(apex-.079)*a-(.068*(1-a)+.044*f)*sin(pi*u)+.042*f*cos(12*a+5*u)+.042,
            (depth+.084)*(2*u-1)]
        });
        rod([s*.027,apex+.032,depth+.066],[s*.315,apex-.438,depth+.066],.018,0x635235,'cloth');
        if(near){
          rod([s*.29,apex-.396,depth+.055],[s*.837,.105,depth+.023],.007,cord,'rope');
          cyl(s*.837,.093,depth+.022,.019,.175,nickel,'metal',6);
        }
      }
      // Fasten the notice to the fly zipper with a brass snap. A second
      // short guy anchors the free end to the front peg.
      const f=1-.426/apex, hook=[width*f*.83*sin(.64*pi*f),apex-(apex-.079)*f,depth+.025]
      rod(hook,[.605,.488,depth+.053],.006,bronze,'metal',4)
      rod([.626,.357,depth+.042],[.873,.088,depth+.018],.006,cord,'rope',4)
      placard(.492,.426,depth+.043,.311,0,-.065);
      if(near){
        cushion(.153,.148,-.084,.664,.141,1.949,0x5f6446);
        cushion(.133,.273,-.767,.513,.14,.329,cream,.189,.146);
        bedroll();
        workKit();
        // The hanging lamp clears the bedroll and the gear chest.
        rod([0,apex-.073,.58],[-.118,1.057,.58],.006,bronze,'iron',5);
        lantern(-.118,.658,.58,true);
      }
    })
  }
  function occupiedDeck(x,z){
    at(x,.089,z,0,()=>{
      alcove();
      kitchen();
      trim();
      if(main)catchment();
      else{
        chair(-.533,.014,1.346,1.201);
        generator(1.623,0,-1.076,.204);
        if(i===2)duffel(1.206,0,-.541,-.112);
      }
    });
    if(main)lounge()
  }

  // A car radio converted into a battery weather receiver. A stenciled
  // NOAA tuning scale was cut out of the old cabinet and kept intact.
  function receiver(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      box(0,.12,0,.399,.224,.154,0x73674c,maps.patina);
      box(0,.12,.081,.382,.208,.019,0x363a35,'iron');
      box(.067,.161,.095,.213,.058,.011,ink,'metal');
      print(8,.067,.161,.102,.207,.044);
      box(-.111,.116,.095,.136,.172,.007,ink,'iron');
      for(const side of sides){
        box(.181*side,.119,.094,.008,.204,.014,nickel,'metal');
        for(const h of [.029,.207])cyl(.169*side,h,.099,.006,.008,nickel,'metal',5,pi*.5)
      }
      for(let j=0;j<3;j++)box(.046+j*.022,.073,.112,.016,.027,.029,j===1?0xa04823:0xc4bda4,'plain');
      for(let j=0;j<13;j++)
        box(-.168+.0096*j,.113,.096,.005,.157,.017,0xada38b,'metal');
      for(let u of [.005,.126]){
        k.cyl(u,.072,.12,.032,.047,nickel,'metal',12,pi*.5);
        k.cyl(u,.072,.139,.028,.011,charcoal,'plain',12,pi*.5);
        box(u,.082,.146,.005,.021,.004,ink,'iron',0,0,u>.1?.47:-.68);
      }
      for(let s of sides){
        box(.146*s,.009,0,.048,.019,.102,charcoal,'iron');
        box(.138*s,.249,-.013,.017,.053,.024,bronze,'metal');
      }
      box(0,.277,-.013,.293,.019,.026,bronze,'metal');
      rod([-.158,.224,-.034],[-.206,.591,-.058],.008,nickel,'metal',5);
      rod([-.206,.587,-.058],[-.23,.773,-.071],.004,nickel,'metal',4);
      // A handheld marine radio charging beside the receive-only set.
      // Molded palm grips and a rubber whip extend from its side cradle.
      at(.244,0,.003,.193,()=>{
        box(0,.024,0,.088,.046,.089,0x393831,'metal');
        box(0,.114,-.015,.073,.138,.044,0xc98126,'metal');
        box(0,.119,.011,.067,.121,.014,ink,'plain');
        box(0,.15,.022,.049,.019,.007,0x71aba5,'metal');
        for(let a=0;a<4;a++)box(0,.088+.009*a,.019,.052,.004,.004,0x635b4d,'plain');
        k.cyl(.014,.19,-.019,.01,.02,ink,'plain',6);
        k.cyl(-.021,.259,-.015,.007,.152,ink,'plain',7,0,0,.042,.005)
      });
      shadow(0,.004,0,.665,.316,.79)
    })
  }
  function watchPost(){
    at(-2.356,.842,1.427,-pi*.5,()=>{
      box(.024,0,0,.586,.039,.317,oak,'wood');
      for(let s of sides)beam([.031*s,-.288,-.199],[.171*s,-.021,.081],.035,.036,bronze,'iron');
      receiver(0,.02,.023,-.124);
      line([-.192,.081,.026],[-.494,-.241,.228],.097,.009,'iron',ink);
      line([-.494,-.241,.228],[-.631,-.259,.34],.016,.009,'iron',ink);
      wall(0,.162,0,.498,.345,.25)
    });
    // Battery lids double as a chart table at the canal lookout.
    print(0,-3.768,.597,.63,.421,.326,-pi/2,0,.087);
    mug(-3.102,.587,.568);
    lantern(-2.876,.587,.747);
    at(-5.448,.09,-.523,pi/2,()=>{
      chest(0,0,0,0);
      duffel(.109,.446,-.022,.094);
      print(1,-.321,.447,.075,.203,.252,-pi/2,0,.19);
      generator(.933,0,.071,.11);
      line([1.26,.074,.271],[1.266,.079,1.702],.028,.014,'iron',charcoal);
      line([1.266,.079,1.702],[.427,.051,1.729],.03,.014,'iron',charcoal);
      line([.427,.051,1.729],[-.98,.367,1.531],.142,.014,'iron',charcoal)
    })
  }

  // Personal belongings sit on a shelf, rather than on the billowing
  // quilt. The two rails fit into the posts below the canopy eaves.
  function locker(){
    const color=main?0xbb7a3a:i===1?0x64765c:0x9f5849;
    const caseTint=main?0x586049:i===1?0x606654:0x6b8581;
    for(let s of sides){
      const x=s*.663;
      box(x,1.509,1.049,.091,.086,.114,0x796852,'iron');
      for(let h of [.235,1.513,2.032])cyl(x,h,1.114,.015,.023,bronze,'metal',6,pi*.5);
      // Fasten the curtain's upper edge to its rings with leather tabs.
      for(let j=0;j<5;j++){
        const u=s*(.082+.13*j);
        box(u,1.973,1.09,.037,.062,.022,color,'cloth');
        cyl(u,1.96,1.11,.007,.01,nickel,'metal',6,pi*.5)
      }
    }
    placard(.01,1.816,-1.043,.586,0,.025);
    // An alarm clock on the lower bookshelf, wire bail and winding stem.
    at(.414,1.248,-.942,.01,()=>{
      for(let s of sides){
        rod([s*.049,0,0],[s*.028,.044,0],.007,bronze,'metal');
        cyl(s*.049,.167,0,.031,.019,bronze,'metal',9,0,0,.39*s)
      }
      cyl(0,.092,0,.079,.068,color,'metal',14,pi*.5);
      cyl(0,.092,.037,.069,.012,cream,'plain',14,pi*.5);
      for(let j=0;j<12;j++){
        let a=j*pi/6;
        box(.057*sin(a),.092+.057*cos(a),.044,.004,j%3===0?.015:.009,.002,ink,'plain',0,0,-a)
      }
      rod([0,.092,.047],[-.036,.115,.047],.004,ink,'iron',4);
      rod([0,.092,.047],[.013,.125,.047],.004,ink,'iron',4);
      cyl(0,.092,.05,.008,.009,nickel,'metal',6,pi*.5)
    });
    // A tourniquet kit above the deli, saved seed envelopes above the
    // garden and the herb dryer. Cloth hinges are fixed to the shelf lip.
    at(.259,1.638,-.953,0,()=>{
      box(0,.074,0,.414,.146,.17,caseTint,'metal');
      box(0,.139,0,.424,.047,.182,caseTint,maps.patina);
      for(let s of sides)box(s*.144,.109,.098,.023,.046,.012,bronze,'metal');
      if(!left&&i===2){
        box(0,.062,.088,.034,.09,.006,cream,'metal');
        box(0,.062,.09,.093,.034,.005,cream,'metal');
      }else{
        for(let j=0;j<4;j++){
          const x=-.398+.041*j;
          cyl(x,.069,.006,.019,.138,j%2?0x566552:0x8b6330,'metal',6);
          cyl(x,.147,.006,.014,.023,cream,'cloth',6);
          box(x,.056,.024,.027,.041,.005,cream,'plain')
        }
      }
    });
    // A mismatched pair of boots tucked under the old cot.
    for(let s of sides)at(.219*s,.004,.968,s*.31-.18,()=>{
      box(0,.018,0,.114,.036,.25,ink,'iron');
      ball(0,.047,.037,.065,.04,.107,0x725039,'cloth');
      cyl(0,.073,-.061,.066,.115,0x65442f,'cloth',9,0,0,0,.057);
      cyl(0,.133,-.061,.047,.007,ink,'plain',9);
      for(let j=0;j<3;j++)box(0,.078+j*.012,.035-j*.015,.054,.006,.009,cord,'rope',-.51);
      shadow(0,.006,0,.19,.34,.77)
    });
    // A small string of prints pinned up where the sleeper can see them.
    line([-.632,1.192,-1.041],[.642,1.17,-1.041],.14,.004,'rope',cord);
    for(let j=0;j<4;j++){
      const x=-.399+.267*j,t=(x+.632)/1.274;
      const y=1.192-.022*t-.56*t*(1-t),turn=.083*cos(j*5+i);
      box(x,y-.075,-1.034,.131,.164,.008,cream,'cloth',0,0,turn);
      print([-4,1,-5,9+district][j],x,y-.067,-1.028,.118,.135,0,0,turn);
      box(x,y,-1.016,.015,.062,.016,oak,'timber',0,0,.16*j-.2)
    }
  }

  function binoculars(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      for(let side of sides){
        const x=side*.056;
        cyl(x,.05,.002,.047,.126,0x4b5042,'metal',10,pi/2,0,0,.034);
        for(let v of [-.056,.038])cyl(x,.05,v,.043,.019,charcoal,'iron',10,pi/2);
        cyl(x,.05,.081,.029,.051,ink,'metal',8,pi/2);
        cyl(x,.05,-.068,.041,.01,0x304847,'metal',10,pi/2);
        rod([0,.049,.012],[x,.049,.012],.014,nickel,'metal');
      }
      cyl(0,.057,.023,.016,.064,bronze,'metal',6,pi/2);
      line([-.081,.054,.021],[-.134,.01,.091],.01,.006,'rope',ink);
      line([-.134,.01,.091],[.119,.015,.119],-.009,.006,'rope',ink);
      rod([.119,.015,.119],[.078,.045,.013],.006,ink,'rope');
      shadow(0,.004,0,.312,.273,.7)
    })
  }

  // A pulley carries both the day signal and an emergency bell. The mast
  // and lookout rail were once part of the pizza shop fire escape.
  function signal(){
    at(-2.151,0,1.462,-pi/2,()=>{
      placard(-.036,1.963,.096,.449,0,-.043);
      // Bronze fog bell. A rolled lip, black throat and loose striker sit
      // on a cantilever bracket which clears the edge of the watch sign.
      rod([0,2.202,.05],[.321,2.21,.278],.019,nickel,'metal');
      rod([0,2.379,.05],[.25,2.207,.229],.012,bronze,'iron');
      for(let h of [2.2,2.38])cyl(0,h,0,.078,.039,0x725845,maps.patina);
      mesh(new T.TorusGeometry(.036,.006,4,8),.286,2.176,.274,bronze,'metal');
      spun(.286,2.02,.274,[[.054,.067,.21],[.091,.003,.37],[.105,0,.51],[.107,.01],
        [.088,.023,.72],[.069,.059],[.061,.106,.72],[.047,.12],[.017,.128],[0,.128]],
        0xe3b661,'metal',18);
      rod([.286,2.104,.274],[.286,1.99,.274],.008,ink,'iron');
      ball(.286,2.004,.274,.021,.028,.021,bronze,'metal');
      rod([.286,1.994,.274],[.296,1.813,.28],.006,cream,'rope');
      mesh(new T.TorusGeometry(.026,.006,4,12),.296,1.791,.28,cream,'rope');
      for(let i=0;i<4;i++)cyl(.296,1.811+.006*i,.28,.01,.006,0xcd693e,'cloth',6);
      rod([-.085,2.787,0],[.085,2.787,0],.029,bronze,'metal');
      rod([.078,2.789,0],[.078,1.662,0],.008,cream,'rope');
      for(let j=0;j<2;j++){
        fabric(12,6,j?0xd7a668:0xdccfbd,(u,v)=>[.078+u*(j?.377:.518)+u**8*.052*sin(19*v+1.8*j),
          2.718-j*.279-.233*v-.077*u+.035*u*sin(12*u+v),
          .011+.058*sin(9*u+j*1.2+v)*u],maps.weave,5)
      }
    });
    // A closed-cell buoy slung on the canal side of the sloping guard.
    at(-1.73,.669,2.454-2.38*.428,Math.atan(.428),()=>{
      const ring=new T.TorusGeometry(.282,.066,8,40),uv=ring.attributes.uv;
      const dye=new Float32Array(3*uv.count);
      for(let n=0;n<uv.count;n++){
        const t=uv.getX(n),v=uv.getY(n);
        const a=.68+.16*sin(4*pi*t)+.15*cos(tau*v);
        dye.set([a,.153*a,.039*a],n*3);
      }
      ring.setAttribute('color',new T.BufferAttribute(dye,3));
      mesh(ring,0,0,.127,white,'metal');
      for(let j=0;j<4;j++){
        mesh(new T.TorusGeometry(.282,.069,7,4,.316),0,0,.127,cream,'cloth',0,0,j*pi/2-.158);
        const a=pi*.5*j,u=.343*cos(a),v=.343*sin(a);
        rod([u,v,.143],[u*1.074,v*1.074,.127],.01,bronze,'metal');
        line([u*1.074,v*1.074,.127],[-v*1.074,u*1.074,.127],.028,.008,'rope',cream)
      }
      for(let s of sides){
        rod([s*.061,.286,.122],[s*.062,.447,.027],.013,oak,'rope');
        mesh(new T.TorusGeometry(.052,.011,4,10),s*.062,.417,0,cream,'rope',0,pi/2)
      }
    });
    binoculars(-3.364,.586,.651,-.26);
    rod([-3.956,.606,.619],[-3.811,.606,.683],.005,0xd68123,'timber',5);
    rod([-3.811,.606,.683],[-3.796,.606,.689],.004,oak,'timber',5)
  }

  // Pegs, bandages or foraged herbs make each otherwise similar sleeper's
  // shelter recognizable even from the walkway below.
  function lineRack(){
    const clinic=i===2;
    const x=clinic?-2.628:-2.66,z=clinic?-3.336:-3.048;
    at(x,.089,z,0,()=>{
      // Use the bunk's outer wall rather than occupying the aisle.
      at(-1.257,0,.376,pi/2,()=>{
        box(0,1.435,0,1.081,1.18,.023,0x78624b,'timber');
        placard(-.116,1.812,.028,.568,0,-.028);
        for(let u of [-.494,.494]){
          box(u,1.427,.018,.049,1.204,.051,oak,'wood');
          rod([u,1.487,.047],[u,1.487,.184],.021,bronze,'metal')
        }
        rod([-.511,1.49,.174],[.511,1.49,.174],.016,0x78624c,'metal');
        if(clinic){
          box(0,1.02,.124,1.022,.039,.221,oak,'wood');
          for(let j=0;j<5;j++){
            const u=.188-j*.116,h=j%2?.179:.222;
            cyl(u,1.045+h*.5,.127,.053,h,0x7e4828,'metal',9);
            cyl(u,1.056+h,.127,.039,.026,cream,'metal',8);
            box(u,1.118,.18,.064,.094,.005,cream,'cloth');
            box(u,1.145,.184,.065,.019,.004,j%2?0x963c29:0x487572,'metal')
          }
          for(let j=0;j<3;j++){
            cyl(.323+(j===1?.087:j===2?.046:0),1.09+(j===2?.079:0),.115,.048,.14,cream,'cloth',10,pi/2);
            cyl(.323+(j===1?.087:j===2?.046:0),1.09+(j===2?.079:0),.19,.02,.012,0x665545,'wood',8,pi/2)
          }
          // Rolled field dressings on a clipped shoulder bag.
          box(.307,1.489,.122,.21,.17,.057,0xc18c62,'cloth');
          box(.307,1.489,.156,.047,.13,.006,cream,'cloth');
          box(.307,1.489,.16,.13,.047,.006,cream,'cloth');
        }else for(let j=0;j<4;j++){
          const u=-.35+j*.229;
          mesh(new T.TorusGeometry(.031,.006,4,9),u,1.477,.17,bronze,'metal',0,pi*.5);
          for(let n=0;n<3;n++){
            const end=u+(n-1)*.066;
            rod([u,1.452,.174],[end,1.097+.032*j,.18],.005,0x74713f,'timber');
            for(let l=0;l<3;l++){
              const p=(l+n)%2===0?1:-1;
              plane((u+end)*.5+.034*p,1.161+l*.084+.031*j,.204+.016*n,.082,.169,
                j%2?0xc0a04d:0x94a772,maps.garden,.1,.23,p*2.36)
            }
          }
          cyl(u,1.377,.174,.031,.02,cream,'rope',6)
        }
        wall(0,1.413,.092,1.063,1.22,.202);
      });
    })
  }

  function rainGauge(){
    at(4.475,0,-5.282,0,()=>{
      placard(.226,.943,.633,.568,0,.018);
      // Tank overflow, sediment filter and a rail-mounted pressure dial.
      for(let v of [-1,1]){
        const X=v*.513;
        box(X,1.348,-.407,.05,.487,.048,0x91755d,'iron');
        rod([X,1.525,-.406],[X,1.225,-.094],.018,bronze,'metal')
      }
      box(0,1.563,-.415,1.382,.094,.172,0x887763,maps.patina);
      rod([0,1.521,-.416],[0,1.352,-.328],.035,0xb1a999,'metal');
      rod([0,1.352,-.328],[0,1.27,-.049],.035,0xb1a999,'metal');
      for(let j=0;j<2;j++){
        const u=.28+.169*j;
        rod([u,.669,.573],[u,.669,.68],.019,nickel,'metal');
        cyl(u,.481,.667,.063,.339,j?0x677274:0xe3d4b9,'metal',10);
        cyl(u,.677,.667,.071,.064,0x3f4c4e,'metal',9);
        rod([u,.269,.667],[u,.322,.667],.025,nickel,'metal');
      }
      rod([.011,.288,.665],[.462,.288,.665],.023,bronze,'metal');
      rod([.191,.671,.667],[.467,.671,.667],.023,bronze,'metal');
      cyl(.186,.697,.708,.067,.05,0x4f4a3f,'iron',10,pi*.5);
      cyl(.186,.697,.738,.054,.011,cream,'metal',10,pi*.5);
      rod([.186,.697,.747],[.157,.712,.747],.004,0x923b24,'metal');
      // Route the overflow to the bung, including a short service loop.
      jumper([.529,1.583,-.451],[.052,.957,-1.343],.184,0x485153,.023);
      cyl(.052,.947,-1.343,.048,.034,bronze,'iron',8)
    })
  }

  // Mass is kept inside the tent's collision footprint. The small kit
  // at its entrance distinguishes a patcher, a surveyor and the wash house.
  function workKit(){
    const tint=district===7?0x788987:district===6?0x8c724a:0x44655b;
    at(-.457,.072,.764,-.14,()=>{
      for(let s of sides)box(s*.171,.064,0,.036,.125,.335,oak,'wood');
      for(let j=0;j<4;j++)box(0,.144,-.127+j*.085,.441,.034,.08,0xa78f71,'wood');
      box(0,.214,0,.399,.103,.285,tint,'metal');
      box(0,.272,0,.413,.018,.308,bronze,'iron');
      for(let s of sides)box(s*.122,.239,.152,.036,.067,.018,nickel,'metal');
      print(29,0,.211,.144,.152,.078)
      if(district===6){
        binoculars(0,.283,-.014,.076);
      }else{
        for(let j=0;j<3;j++){
          const x=.101*(j-1);
          if(district===7){
            cyl(x,.389,.025,.042,.218,j%2?0x83622f:0xb9a67c,'metal',8);
            cyl(x,.507,.025,.028,.029,ink,'metal',7)
            plane(x,.39,.067,.056,.071,cream,'cloth')
            plane(x,.407,.069,.05,.014,j===1?0x3a6965:0x963716,'metal')
          }else{
            cyl(x,.343,.013,.043,.117,[0xc39547,0x537782,0x983e34][j],'cloth',8);
            for(let h of [.289,.399])cyl(x,h,.013,.05,.011,oak,'wood',9);
          }
        }
      }
      shadow(0,.008,0,.636,.547,.7)
    })
  }

  // Under the large tanks on the quieter roofs, the locked riser cage
  // is a dry store. Keep these pallets clear of the roof access passage.
  function reserve(){
    at(-1.535,0,-3.998,0,()=>{
      for(let j=0;j<3;j++)box(.438*(j-1),.059,0,.086,.116,.852,oak,'timber');
      for(let j=0;j<6;j++)box(0,.14,.138*(j-2.5),1.115,.053,.131,oak,'wood');
      for(let j=0;j<3;j++){
        const u=j===2?.08:j===1?.266:-.266,y=j===2?.78:.371;
        box(u,y,0,.518,.403,.601,district%3?[0xa58a54,0x8e795e,0x68775f][j]:0x757e7e,'wood');
        for(let s of sides){
          box(u+.157*s,y,0,.028,.409,.617,bronze,'iron')
          plane(u,y+s*.082,.302,.509,.004,charcoal,'wood')
          plane(u+.157*s,y+.119,.309,.022,.036,nickel,'iron')
        }
      }
      placard(.085,.775,.317,.364,0,.026);
      shadow(0,.02,0,1.515,1.396,.8);
      wall(0,.515,0,1.1,1.03,.86);
    })
  }

  if(district===0)signal();
  if(district===4)rainGauge();
  if(district===3||district===5)lineRack();
  if(district===7){
    bivouac(2.588,-3.593,-.127);
    generator(4.286,0,-3.858,-.398);
    chair(4.018,.004,-2.766,-.635)
  }
  if(!near&&(i+b.side)%3===0)reserve();
  if(main)occupiedDeck(-2.74,-4.42);
  if(!left&&i===1)occupiedDeck(-2.66,-3.048);
  if(!left&&i===2)occupiedDeck(-2.628,-3.336);
  if(left&&i===0)watchPost();
  if(near&&((left&&i===3)||(!left&&i===0))){
    bivouac(-2.13,-3.302,.068);
    generator(-.07,0,-4.126,-.26);
    chair(-.29,.009,-2.854,-.804);
  }
  if(!near&&(i+b.side)%3!==0)bivouac(-2.19+rand()*.747,-3.142,rand()*.37-.16)
}
