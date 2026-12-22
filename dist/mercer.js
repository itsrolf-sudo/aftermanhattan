import * as T from 'three'
import {shell,fitDoor} from './interior.js'
import {rolledEdge} from './shopwork.js'
import {item} from './goods.js'
import {food} from './food.js'
import {turning} from './turnings.js'
import {posters,graffiti} from './stores.js'

// Positive Z faces the water, with the service lane behind the bar. All
// placement is measured from the same finished floor and threshold as the deli.
const pi=Math.PI,H=pi/2,W=0xffffff,oak=0x967155,ash=0x644834,green=0x244742
const iron=0x302f29,gold=0xb4884e,steel=0xaca997,china=0xe5d6b8,ink=0x24221d
const walnut='wood',tin='metal',canvas='cloth'
const salt='#f2ddac',dye='#193734',rust='#a7432b',paper='#e2cfa7'

// One mipmapped sheet for sign writing, chalk, menus, receipts, blend
// labels and the flood co-op's improvised notice board.
function letterpress(k,rand){
  const rect={}
  const art=k.canvas(2048,2048,c=>{
    const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    function text(s,x,y,w,h,col,font='bold',align='center'){
      c.font=font+' '+h+'px '+(font.includes('italic')?'Georgia,serif':'Arial,sans-serif')
      c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,w)
    }
    function panel(id,x,y,w,h,col,paint){
      rect[id]=[x+3,y+3,w-6,h-6]
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
      fill(0,0,w,h,col)
      paint()
      if(id==='sign'||id==='blade'||id==='band')rolledEdge(c,w,h)
      // Reclaimed portions of the tile sheet have their own grain seed.
      let seed=x+y
      const grain=x<1024&&y<1893&&y>=(x>=512?1349:1621)?
        ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296):rand
      for(let j=0;j<w*h/47;j++){
        const a=grain()**4*6
        fill(grain()*w,grain()*h,a+.45,a*.65+.4,j%2?'#915b3636':'#fffbd226')
      }
      c.restore()
    }
    function bean(x,y,r,col){
      c.save();c.translate(x,y);c.rotate(.48)
      c.beginPath();c.ellipse(0,0,r*.66,r,0,0,2*pi);c.fillStyle=col;c.fill()
      c.strokeStyle=dye;c.lineWidth=.13*r;c.beginPath();c.moveTo(0,-r)
      c.bezierCurveTo(-r*.6,-.21*r,.6*r,.21*r,0,r);c.stroke();c.restore()
    }
    panel('sign',0,0,2048,344,dye,()=>{
      for(let y of [16,322])fill(25,y,1998,4,'#aa8348')
      text('MERCER',480,184,790,190,salt,'italic bold')
      text('COFFEE',1561,184,795,190,salt,'italic bold')
      for(let i=0;i<2;i++){c.beginPath();c.arc(1024,171,96+10*i,0,2*pi);c.lineWidth=4;c.strokeStyle=salt;c.stroke()}
      bean(1024,171,64,salt)
      for(let j=0;j<1850;j++)fill(2048*rand(),344*rand(),rand()*3,rand()**5*44,'#392b263d')
    })
    const menus=[
      ['COFFEE','Espresso','Long black','Cortado','Flat white','Café latte','Iced oat latte','Slow drip'],
      ['BREW BAR','House filter','Cold brew','Kenya   V60','Yirgacheffe','Chai latte','Matcha','Fresh mint tea'],
      ['BAKEHOUSE','Butter croissant','Cardamom bun','Pain au chocolat','Olive oil cake','Rye toast','Egg on brioche','Sesame bagel']]
    for(let i=0;i<3;i++)panel('menu'+i,512*i,344,512,641,'#222923',()=>{
      const [name,...list]=menus[i]
      // Variegated chalk dust and brass pinlines around the menu.
      for(let n=0;n<12;n++)fill(17,49*n+Math.sin(18*n)*26,481,12+n*2,'#85775a0e')
      for(let p of [12,20]){
        c.lineWidth=p===12?2:1;c.strokeStyle='#9b8357';c.strokeRect(p,p,512-2*p,641-2*p)
      }
      // Incandescent picture lights fade the chalk directly under
      // their centre. Ghosts of the old prices remain at the edge.
      const wash=c.createRadialGradient(246,35,8,246,35,455)
      wash.addColorStop(0,'#efd39c31');wash.addColorStop(1,'#0b0a091c')
      fill(0,0,512,641,wash)
      for(let j=0;j<7;j++){
        c.save();c.translate(439,170+j*57);c.rotate(Math.sin(j*4+i)*.12)
        text(['3.75','3','4.50','5','6','4.50','4'][j],0,0,57,28,'#edead81c','italic')
        fill(-20,17,54,1,'#edead854')
        c.restore()
      }
      text(name,256,72,416,61,salt)
      // Gold flourishes survive on either side of the shorter headings.
      if(i<2)for(const s of [-1,1]){
        const x=256+s*(i?182:155)
        bean(x,72,13,'#c6a675')
        fill(x-12,96,24,1,'#c6a675')
      }
      fill(35,125,442,2,'#b48d50')
      for(let j=0;j<list.length;j++){
        const y=174+j*57
        text(list[j],42,y,310,36,'#e9e6cb','italic','left')
        text([['3','3.50','4','4.50','5','6','5.50'],['3.50','5','6','5.50','5','6','4'],['4','5','4.50','6','6','8','3']][i][j],
          468,y,100,32,salt,'bold','right')
      }
      // Chalked over when the milk delivery and the morning bread
      // both stopped. Let old prices show through the rough erasures.
      if(i!==1){
        const y=i?175:405
        c.save();c.translate(250,y);c.rotate(-.026)
        for(let j=0;j<6;j++)fill(-209+j*3,j-2,369+j*6,1.7,'#e2ba846e')
        fill(93,-21,126,42,'#7d3828')
        text('SOLD OUT',156,2,112,21,salt,'italic bold')
        c.restore()
      }
      fill(35,551,442,2,'#b48d50')
      text(['OAT MILK   + .75','ROASTED ON ORCHARD','BAKED HERE DAILY'][i],256,596,416,25,'#c5b48e')
    })
    panel('blade',1536,344,512,641,dye,()=>{
      bean(256,197,113,salt)
      text('MERCER',256,396,405,88,salt,'italic bold')
      text('COFFEE',256,475,362,71,salt)
      text('169 ORCHARD ST',256,573,389,35,salt)
    })
    for(let i=0;i<4;i++)panel('blend'+i,256*i,985,256,364,[dye,rust,'#49455a','#93622b'][i],()=>{
      text('MERCER',128,51,212,45,salt,'italic bold')
      text('COFFEE   /   N.Y.',128,91,211,21,salt)
      bean(128,174,50,salt)
      text(['HOUSE No. 3','GUATEMALA','ETHIOPIA','DECAF'][i],128,263,210,31,salt)
      text(['WALNUT    ·    FIG','COCOA    ·    PLUM','TEA    ·    PEACH','MOLASSES'][i],128,299,221,18,salt)
      text('WHOLE BEAN   340 g',128,337,222,17,salt)
      c.strokeStyle='#f9c778a6';c.lineWidth=2;c.strokeRect(11,11,234,342)
      for(let j=0;j<18;j++){
        c.save();c.translate(128,171);c.rotate(j*pi/9)
        fill(-1,61,2,j%3?7:14,'#fbdba394');c.restore()
      }
    })
    panel('slip',1024,985,256,364,'#f8ead1',()=>{
      text('MERCER  /  NYC',128,32,225,25,dye)
      text('03.21    07:42    #087',128,65,224,17,dye)
      fill(21,89,214,2,dye)
      ;['1   OAT LATTE','1   RYE TOAST','1   ESPRESSO','     DISCOUNT','     CASH','     CHANGE','     ORDER 087','     COUNTER','     TAKE OUT'].forEach((line,i)=>{
        // Consume the old dash-length sample as a tiny feed-wheel skew.
        text(line,23+rand(),105+17*i,152,12,dye,'normal','left')
        if(i<6)text(['6.00','4.00','3.00','−0.25','15.00','2.25'][i],232,105+17*i,47,12,dye,'normal','right')
      })
      fill(21,255,214,2,dye)
      text('TOTAL     $ 12.75',128,278,202,23,dye)
      for(let i=0;i<59;i++)fill(37+i*3,310,rand()*3,31,dye)
    })
    panel('ferry',1280,985,768,364,'#d5bd8b',()=>{
      fill(20,19,728,94,rust)
      text('ORCHARD  /  BOAT RUN',384,70,686,62,salt)
      text('Last skiff leaves at sunset',384,175,690,50,dye,'italic bold')
      text('Bring dry bags to the back room',384,241,687,41,dye,'italic')
      text('MERCER     •     ESSEX     •     PIER 36',384,316,688,28,rust)
    })
    panel('tile',0,1349,1024,544,'#534839',()=>{
      for(let j=0;j<8;j++)for(let i=-1;i<8;i++){
        const x=(i+j%2*.5)*128,y=j*68
        fill(x+2,y+2,125,65,'#b4b099')
        fill(x+4,y+4,121,61,['#eee3c6','#dfdcc8','#ede2c8','#d6d3b9'][Math.floor(rand()*4)])
        fill(x+4,y+4,118,2,'#fff3dc')
        for(let p=0;p<5;p++)fill(x+118*rand(),y+48*rand(),2,20*rand(),'#6d533229')
      }
    })
    // Half of the old tile swatch accommodates the dispatch book,
    // battery service labels, boiler face and roaster's kraft sleeves.
    rect.tile=[3,1352,506,266]
    panel('ledger',0,1621,384,272,'#232e2c',()=>{
      fill(15,13,354,58,rust)
      text('SKIFF   02   •   ESSEX',192,44,322,27,salt)
      text('Room for two',192,111,334,44,salt,'italic bold')
      text('Leave your name here',192,168,319,28,paper,'italic')
      fill(36,200,310,1,paper)
      text('ONE BAG EACH    /    6 PM',192,233,321,21,salt)
    })
    panel('radio',384,1621,128,115,'#143533',()=>{
      rect.radio=[387,1624,122,66]
      rect.dose=[387,1697,122,36]
      text('CH  12',63,25,98,31,'#91f1ed')
      fill(13,43,101,2,'#61bcbd')
      for(let i=0;i<13;i++)fill(13+8*i,48,4,i%3?9:17,i<11?'#b8ffff':'#ce7732')
      fill(0,73,128,42,'#272f24')
      text('18.0 g',64,95,111,29,'#f9cd80')
    })
    // Replace the old hopper swatch with a pair of pours, without
    // changing atlas memory or the district's random sequence.
    panel('crema',384,1736,128,157,'#492314',()=>{
      const g=c.createRadialGradient(61,68,4,64,78,63)
      for(const [r,col] of [[0,'#e4a456'],[.71,'#b7692d'],[.89,'#e2a253'],[.95,'#ae631f'],[1,'#56301b']])g.addColorStop(r,col)
      c.save();c.translate(64,78);c.scale(1,1.23);c.translate(-64,-78)
      fill(0,0,128,157,g)
      // A single pour of milk sinks into the crema in a loose rosetta.
      for(let i=0;i<8;i++)for(let sign of [-1,1]){
        const x=65+2*Math.sin(i*.46),y=46+i*8,w=sign*(34-i*2.5+6*Math.sin(.67*i))
        c.fillStyle=i%3?'#ffecc6':'#f2cf96'
        c.beginPath();c.moveTo(x,y)
        c.bezierCurveTo(x+w*.75,y-8,x+w,y+11,x+w,y+26-i)
        c.bezierCurveTo(x+w*.84,y+10,x+w*.5,y+4,x,y+6)
        c.fill()
      }
      c.beginPath();c.moveTo(67,106);c.quadraticCurveTo(63,66,69,32)
      c.quadraticCurveTo(57,63,67,106);c.fill()
      for(let i=0;i<180;i++){
        const a=i*2.39996,r=53+4*Math.cos(i*8.73)
        c.fillStyle=i%3?'#76371aa0':'#ffe9afac'
        c.beginPath();c.arc(64+r*Math.sin(a),78+r*Math.cos(a),.35+.77*Math.sin(i)**4,0,2*pi);c.fill()
      }
      c.restore()
    })
    panel('manifest',512,1349,325,388,'#e6d6b6',()=>{
      fill(11,10,303,51,dye)
      text('OCT 14   /   LAST RUN',162,37,267,23,salt)
      text('Pier 36   •   Essex   •   Orchard',159,86,285,17,dye)
      for(let i=0;i<6;i++){
        const y=123+i*33
        fill(15,y+13,290,1,'#668982')
        text(['4 dry bags','Boiler gasket','Deck lights','Tea tins','Batteries for Rosa','2 blankets'][i],22,y,207,19,dye,'italic','left')
        text(['B12','A03','A03','B12','1B','1A'][i],272,y,45,17,rust)
        if(i<4)fill(22,y,112+i*8,2,rust)
      }
      text('Luis — bring the spare key',162,355,276,23,rust,'italic')
    })
    panel('service',512,1737,325,156,'#c79b48',()=>{
      text('MERCER    /    FIELD POWER',162,31,294,19,dye)
      fill(14,52,298,2,dye)
      text('24 V   •   LiFePO4',163,88,289,39,dye)
      text('KEEP ABOVE FLOOD LINE',162,132,287,16,dye)
    })
    panel('dial',837,1349,187,187,'#dbd8bc',()=>{
      for(let j=0;j<=22;j++){
        c.save();c.translate(93,94);c.rotate((j-11)*.198)
        fill(-2,-77,4,j%2===0?17:9,j>18?rust:dye)
        c.restore()
      }
      for(let j=0;j<=5;j++){
        const a=(j-2.5)*.81
        text(String(3*j),93+49*Math.sin(a),94-49*Math.cos(a),26,16,dye)
      }
      text('BAR',93,122,91,20,dye)
      fill(64,137,58,2,rust)
      text('N.Y.',93,151,45,12,rust)
    })
    panel('sleeve',837,1536,187,357,'#b78951',()=>{
      bean(94,112,52,dye)
      text('MERCER',94,230,155,32,dye,'italic bold')
      text('ORCHARD ST',94,276,131,22,dye)
    })
    panel('supply',1024,1349,512,544,paper,()=>{
      text('FREE',256,116,448,152,rust)
      text('HOT WATER',256,245,453,89,dye)
      fill(42,308,427,7,dye)
      text('Bring a thermos',256,381,432,50,dye,'italic bold')
      text('until the tanks run dry',256,461,428,43,dye,'italic')
    })
    panel('map',1536,1349,512,544,'#baab84',()=>{
      c.save();c.translate(260,250);c.rotate(-.38)
      for(let i=-8;i<9;i++)for(let j=-4;j<5;j++)fill(i*50,j*95,43,89,rand()<.2?'#a09c75':'#ded0b0')
      fill(-156,-402,13,800,'#458080');fill(39,-402,15,800,'#548887')
      fill(-400,-102,897,13,'#528790')
      c.strokeStyle=rust;c.lineWidth=6;c.beginPath();c.moveTo(-80,-100);c.lineTo(46,-100);c.lineTo(46,195);c.stroke()
      c.beginPath();c.arc(46,120,27,0,2*pi);c.stroke();c.restore()
      // Ink annotations on the frequently folded passenger copy.
      for(const [x,y,name] of [[149,187,'ORCHARD'],[347,345,'ESSEX'],[375,414,'PIER 36']]){
        c.beginPath();c.arc(x,y,7,0,2*pi);c.fillStyle=rust;c.fill()
        fill(x+12,y-10,113,23,'#fce9b9')
        text(name,x+68,y+2,101,17,dye)
      }
      for(let i=1;i<4;i++){
        fill(128*i-3,0,3,544,'#76624c30')
        fill(128*i,0,3,544,'#fff6d753')
      }
      fill(14,486,483,44,dye)
      text('NO WAKE    •    HAND SIGNALS AFTER DARK',256,508,461,19,salt)
      fill(15,15,481,73,dye);text('EAST SIDE    /    FLOOD ROUTES',256,52,460,29,salt)
    })
    panel('band',0,1893,1232,155,'#9d4c32',()=>{
      text('E S P R E S S O     •     B R E A D     •     P A S T R I E S',616,82,1153,51,salt)
    })
    for(let i=0;i<4;i++)panel('price'+i,1232+204*i,1893,204,155,'#363229',()=>{
      text(['Butter','Sesame','Chocolate','Cardamom'][i],102,52,176,34,salt,'italic')
      text(['$4','$3','$4.50','$5'][i],102,112,162,37,salt)
    })
  },{roughness:.71})
  const cache=new Map()
  return (id,x,y,z,w,h,ry=0,rx=0,rz=0)=>{
    const key=id+'_'+w+'_'+h
    if(!cache.has(key)){
      const [u,v,a,b]=rect[id]
      const g=id==='dial'||id==='crema'?new T.CircleGeometry(w*.5,16):new T.PlaneGeometry(w,h)
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,(u+a*uv.getX(i))/2048,1-(v+b*(1-uv.getY(i)))/2048)
      cache.set(key,g)
    }
    k.mesh(cache.get(key),x,y,z,W,art,rx,ry,rz)
  }
}

export function coffeeHouse(k){
  let seed=6304
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const {at,box,plane,cyl,rod,ball,mesh,wall,light,halo,shadow}=k
  const print=letterpress(k,rand)
  const lit=k.glow(0xffda93,3.3)
  const glass=k.glazing('shop')
  const chrome=new T.MeshStandardMaterial({metalness:.72,roughness:.28})
  const enamel=new T.MeshStandardMaterial({metalness:.18,roughness:.32})
  chrome.defines.TT_CHINA=enamel.defines.TT_CHINA=1
  // The case and hopper use the chiller's single-pass dielectric glass.
  const clear=k.glazing('cooler')
  const cache=new Map()
  function ring(x,y,z,r,t,c,m,rx=H,ry=0,n=16){
    const id=[r,t,n].join('/')
    if(!cache.has(id))cache.set(id,new T.TorusGeometry(r,t,4,n))
    mesh(cache.get(id),x,y,z,c,m,rx,ry)
  }
  function solid(x,y,z,w,h,d,c,m){
    box(x,y,z,w,h,d,c,m);wall(x,y,z,w,h,d)
  }
  // Stitched panels, pressed leather and folded pastry all share the
  // same indexed grid. UVs stay in fabric metres through the bends.
  function surface(id,nx,ny,point){
    if(cache.has(id))return cache.get(id)
    const pos=[],uv=[],col=[],ix=[]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,u,v,colour,shade]=point(i,j,i/nx,j/ny)
      const a=pos.length/3
      pos.push(x,y,z);uv.push(u,v)
      const c=new T.Color(colour).multiplyScalar(shade)
      col.push(c.r,c.g,c.b)
      if(i&&j)ix.push(a-nx-2,a-nx-1,a-1,a-1,a-nx-1,a)
    }
    const g=new T.BufferGeometry()
    for(const [name,arr,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(arr,n))
    g.setIndex(ix);g.computeVertexNormals()
    if(/^(butter|sesame|pain|spice|coffee-bed)/.test(id))
      turning(g,nx,Array.from({length:ny+1},(_,i)=>i))
    cache.set(id,g)
    return g
  }
  function towel(x,y,z,width,colour){
    // The hem drops over the bar nosing while the back lies flat under
    // the pitcher. A few compressed vertices define the woven stripes.
    const path=[[.042,-.303],[.041,-.297],[.039,-.291],[.037,-.285],
      [.036,-.277],[.035,-.269],[.033,-.263],[.031,-.258],[.029,-.25],
      [.024,-.148],[.023,-.063],[.02,-.014],[.014,.002],[0,.009],[-.033,.009],[-.168,.007],[-.301,.005]]
    const cloth=surface('barTowel'+width,12,path.length-1,(i,j,u)=>{
      const [d,h]=path[j],f=Math.min(1,Math.max(0,-h*9))
      const fold=Math.cos(u*18+.48*f)+.46*Math.cos(u*33-2*f)
      const rear=Math.min(1,Math.max(0,-d*12))
      return [(u-.5)*width+.021*f,h+fold*(.0037+.007*f)*(1-rear),d+fold*.011*f,
        .65*u,h*2-d*2,j===2||j===3||j===6||j===7?colour:0xf9e5be,
        (.83+.11*fold)*(i===0||i===12?.62:1)]
    })
    mesh(cloth,x,y,z,W,canvas)
  }
  function front(){
    const y=2.689
    for(const [a,b,count] of [[-5.634,-2.58,2],[-.61,5.634,4]]){
      const x=.5*(a+b),w=b-a,dx=w/count
      solid(x,1.417,-.094,w,.83,.211,green,walnut)
      box(x,1.852,-.117,w,.063,.42,oak,walnut)
      wall(x,y,-.08,w,1.735,.107)
      for(let j=0;j<count;j++){
        const u=a+(j+.5)*dx
        plane(u,y,-.08,dx-.061,1.71,W,glass)
        for(let s of [-1,1]){
          box(u+s*(dx/2-.019),y,-.071,.041,1.81,.146,green,tin)
          box(u+s*(dx/2-.055),y,.013,.012,1.81,.019,gold,tin)
        }
        box(u,y,-.078,dx,.039,.132,green,tin)
        box(u,1.433,.026,dx-.103,.692,.026,ash,'timber')
        for(let h of [1.146,1.689])box(u,h,.055,dx-.183,.032,.043,oak,walnut)
      }
    }
    for(let x of [-5.62,-2.584,-.618,5.62])box(x,2.32,-.055,.112,2.64,.272,green,tin)
    solid(0,4.181,-.101,11.52,1.268,.28,green,walnut)
    for(let y of [3.57,4.75])box(0,y,.146,11.52,.091,.382,iron,tin)
    print('sign',0,4.155,.049,6.13,1.035)
    for(let x of [-4.432,4.432])for(let j=0;j<9;j++)box(x-.88+.22*j,4.161,.071,.102,.937,.047,green,walnut)
    box(-1.536,1.007,-1.063,1.904,.014,1.462,0x4c3a28,canvas)
    for(let j=0;j<11;j++)box(-1.535,1.016,-1.709+j*.127,1.848,.005,.025,0x6e5538,canvas)
    for(let x of [-2.452,-.61])box(x,1.018,-1.058,.031,.006,1.428,0xa48657,canvas)
    for(let i=0;i<3;i++)print('slip',2.427+rand()*.351,1.003+i*.001,-3.515-rand()*.376,.123,.179,rand()*pi,-H)
    box(-1.598,1.009,-.06,1.91,.018,.332,steel,tin)
    k.door(-2.522,1.018,-.078,1.844,2.517,'store')
    fitDoor(k,k.doors.at(-1))
    for(let x of [-3.74,2.298]){
      const w=x<0?3.12:6.18
      box(x,3.389,.562,w,.044,1.134,0xa34d30,canvas,.307)
      box(x,3.098,1.097,w,.264,.037,0xa34d30,canvas)
      for(let a of [-1,1]){
        const u=x+a*(w*.5-.058)
        rod([u,2.796,.119],[u,3.21,1.091],.018,iron,tin)
        rod([u,3.565,.105],[u,3.212,1.091],.019,iron,tin)
      }
      for(let j=0;j<=Math.floor(w/.5);j++)
        box(x-w*.5+.021+j*(w-.042)/Math.floor(w/.5),3.416,.562,.032,.013,1.132,0xe6c490,canvas,.307)
      box(x,2.965,1.094,w,.013,.037,china,canvas)
      k.shelter(x,3.39,.57,w,1.15)
    }
    print('band',2.296,3.097,1.119,2.9,.241)
    plane(-4.1,1.418,.083,2.54,.838,W,graffiti(k,1))
    plane(5.247,2.236,.12,.672,1.77,W,posters(k))
    for(const side of [-1,1])print(side>0?'supply':'map',.341,2.513,-.08+side*.024,.631,.678,side>0?0:pi)
    rod([-1.473,4.725,.25],[-1.473,4.725,1.065],.022,iron,tin)
    rod([-1.473,4.796,.133],[-1.473,4.725,.974],.013,iron,tin)
    at(-1.473,0,.734,H,()=>{
      for(let x of [-.196,.196])rod([x,3.85,0],[x,4.725,0],.011,iron,tin)
      box(0,3.52,0,.61,.762,.087,iron,tin)
      for(let side of [-1,1])print('blade',0,3.52,side*.045,.578,.721,side>0?0:pi)
    })
  }
  // Revolved section profiles preserve rolled lips, hollow vessels and
  // stepped castings without stacking solid cylinders inside each other.
  function turn(x,y,z,path,c,m=chrome,n=16){
    const id=n+'v'+path.join('/')
    if(!cache.has(id)){
      const points=[]
      for(let i=0;i<path.length;i+=2)points.push(new T.Vector2(path[i],path[i+1]))
      cache.set(id,new T.LatheGeometry(points,n))
    }
    mesh(cache.get(id),x,y,z,c,m)
  }
  function cup(x,y,z,full=false,col=china){
    if(full)k.serving('coffee',()=>chinaCup(x,y,z,full,col),y<1?'Espresso':'Flat white')
    else chinaCup(x,y,z,full,col)
  }
  function chinaCup(x,y,z,full,col){
    shadow(x,y,z,.134,.124,.51)
    // Slip-cast foot, flared bowl, rolled lip and a handle that meets the
    // wall twice. The table setting is a little heavier than the shelf stock.
    const hero=full||y<1
    const bowl=hero?[.025,0,.029,.001,.029,.005,.033,.006,.041,.026,.046,.061,
       .045,.076,.043,.078,.041,.076]:[.029,0,.033,.006,.041,.026,.046,.061,.045,.076,.041,.077]
    // Filled bowls only need their inner glaze down to the coffee line.
    bowl.push(...(full?[.0405,.064]:[.039,.045,.027,.011,.001,.011]))
    turn(x,y,z,bowl,col,enamel,hero?22:14)
    // Only the outer arc of the handle is exposed beyond the glaze.
    const segments=hero?14:9
    if(!cache.has(segments))cache.set(segments,new T.TorusGeometry(.021,.0048,4,segments,4.48))
    mesh(cache.get(segments),x+.05,y+.043,z,col,enamel,0,0,-2.24)
    if(hero)ring(x,y+.068,z,.0457,.00094,col===green?china:green,enamel,H,0,20)
    if(full)print('crema',x,y+.066,z,.083,.083,0,-H,x*3.71)
  }
  function setting(x,y,z,full,col,hand){
    turn(x,y,z,[.001,.001,.039,0,.073,.008,.079,.016,.077,.018,.052,.008,.038,.006,.001,.006],col,enamel,22)
    ring(x,y+.015,z,.073,.0014,gold,enamel,H,0,22)
    cup(x,y+.006,z,full,col)
    shadow(x,y,z,.206,.21,.6)
    // Two teaspoons were left on the saucer, the rest went to the sink.
    if(hand){
      at(x,y,z,hand*.14,()=>{
        const X=-.054
        ball(X,.014,.016,.011,.003,.017,steel,chrome,9)
        rod([X,.014,.002],[X,.027,-.092],.003,steel,chrome,6)
        ball(X,.027,-.089,.005,.002,.014,steel,chrome,8)
      })
    }
  }
  function takeout(x,y,z,cap){
    k.serving('coffee',()=>{
      turn(x,y,z,[.03,0,.044,.111,.042,.111,.031,.004,.001,.004],china,enamel,14)
      cyl(x,y+.061,z,.0357,.046,0x9e6841,canvas,12,0,0,0,.041)
      print('sleeve',x,y+.061,z+.0388,.024,.044,0,.115)
      ring(x,y+.112,z,.043,.0024,china,enamel, H,0,12)
      if(cap){
        turn(x,y+.111,z,[.046,0,.046,.005,.042,.006,.04,.014,.035,.014,.034,.009,0,.009],ink,enamel,14)
        box(x,y+.125,z+.037,.012,.001,.004,0x100e0b,tin)
      }else print('crema',x,y+.095,z,.082,.082,0,-H,x*7.2)
      shadow(x,y,z,.101,.092,.52)
    },'Takeaway coffee')
  }
  function bag(x,y,z,i,ry=0){
    at(x,y,z,ry,()=>{
      const col=[0xcea977,0x8c6337,0xdec498,0xb79467][i]
      // Fold the side gussets into the top seal. The label remains
      // adhered to a flat centre panel as the shoulders pull in.
      const id='kraft'+i
      if(!cache.has(id)){
        const p=[],uv=[],ix=[],shade=[]
        for(const [y,w,d,pinch] of [[0,.054,.032,.003],[.021,.061,.042,.002],
          [.165,.061,.042,.005],[.202,.064,.017,.025],[.221,.064,.005,.032]]){
          const profile=[[-w,d],[w,d],[w-pinch,0],[w,-d],[-w,-d],[-w+pinch,0]]
          const tuck=Math.sin(i*3+y*47)*Math.max(0,y-.165)*.112
          for(let n=0;n<6;n++){
            const [a,b]=profile[n],j=p.length/3
            p.push(a+tuck,y,b+tuck*.29)
            uv.push(a*3+b,y*3.1)
            const tone=(n===2||n===5?.65:1)*(y===0?.53:1)
            shade.push(tone,tone,tone)
            if(j>=6){
              const l=n===5?j-5:j+1
              ix.push(j-6,l-6,j,j,l-6,l)
            }
          }
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(p,3))
        g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        g.setIndex(ix);g.computeVertexNormals();cache.set(id,g)
      }
      mesh(cache.get(id),0,0,0,col,canvas)
      box(0,.223,0,.137,.019,.015,0x8f6533,canvas)
      box(0,.178,.034,.031,.012,.006,ink,enamel,-.59)
      print('blend'+i,0,.091,.043,.094,.131)
      shadow(0,0,0,.233,.144,.48)
    })
  }
  function espresso(){
    // Twin-group lever machine, with a stainless return, removable drip
    // tray, pressure gauges, steam controls and two portafilters.
    for(let x of [-.369,.369])for(let z of [-.246,.238])cyl(x,.02,z,.031,.041,iron,tin,10)
    box(0,.063,0,.902,.058,.568,steel,chrome)
    box(0,.246,-.103,.883,.351,.367,green,enamel)
    for(let s of [-1,1]){
      box(s*.439,.26,-.013,.031,.368,.524,0x386958,enamel)
      for(let i=0;i<8;i++)plane(s*.456,.158,-.23+i*.034,.014,.114,ink,tin,0,s*H)
      cyl(s*.435,.445,-.014,.021,.518,gold,chrome,10,H)
      box(s*.435,.259,.252,.041,.37,.01,gold,chrome)
    }
    box(0,.097,.175,.812,.019,.201,ink,tin)
    for(let i=0;i<41;i++)plane((i-20)*.0196,.112,.178,.009,.18,steel,chrome,-H)
    box(0,.089,.279,.808,.043,.01,ash,walnut)
    box(0,.084,.285,.798,.004,.003,gold,chrome)
    box(0,.385,.262,.089,.079,.012,green,enamel)
    print('blade',0,.385,.269,.06,.077)
    for(const side of [-1,1]){
      for(let y of [.122,.316,.427])cyl(side*.435,y,.26,.008,.009,iron,tin,8,H)
      for(let z of [-.224,.224])box(side*.457,.276,z,.008,.29,.023,gold,chrome)
      box(side*.457,.32,0,.009,.147,.18,green,enamel)
      print('blade',side*.462,.32,0,.112,.14,side*H)
    }
    box(0,.387,.159,.849,.102,.196,china,enamel)
    for(let y of [.334,.444])box(0,y,.161,.861,.011,.211,gold,chrome)
    box(0,.457,-.018,.911,.02,.533,steel,chrome)
    for(let z of [-.232,.184]){
      rod([-.419,.533,z],[.419,.533,z],.008,steel,chrome)
      for(let x of [-.419,.419])rod([x,.458,z],[x,.533,z],.007,steel,chrome)
    }
    for(let s of [-1,1]){
      const x=s*.144
      turn(x,.237,.152,[.001,0,.046,0,.054,.012,.055,.028,.067,.029,.067,.04,.056,.044,.054,.073,.072,.081,.072,.097],steel)
      cyl(x,.267,.222,.014,.113,steel,chrome,9,H)
      rod([x,.267,.268],[x+.053,.25,.389],.021,ink,enamel,10)
      for(let a of [-1,1])cyl(x+a*.019,.223,.158,.006,.037,steel,chrome,8)
      // Quarter-turn lugs, rubber seal, paired jets and Bakelite end stop.
      ring(x,.266,.152,.056,.0037,ink,enamel)
      for(const a of [-1,1]){
        box(x+.066*a,.27,.152,.015,.016,.039,gold,chrome)
        cyl(x+.019*a,.209,.158,.007,.006,gold,chrome,10)
      }
      cyl(x,.267,.263,.018,.01,gold,chrome,12,H)
      ball(x+.053,.25,.389,.021,.021,.02,ink,enamel,10)
      cup(x,.112,.174,true)
      for(let i=-2;i<=2;i++){
        box(x+.036*i,.392,.265,.027,.024,.018,ink,tin)
        box(x+.036*i,.396,.275,.017,.003,.003,china,enamel)
      }
      const u=.325*s
      // Steam arm collars, pivot housing and knurled grip.
      cyl(u,.285,.242,.019,.016,ash,walnut,10,H)
      cyl(u,.285,.251,.008,.006,steel,chrome,8,H)
      rod([u+s*.061,.211,.252],[u+s*.053,.156,.287],.014,ink,enamel)
      rod([u+s*.045,.111,.315],[u+s*.044,.093,.328],.012,gold,chrome)
      rod([x+.052,.25,.387],[x+.056,.249,.396],.021,gold,chrome)
      ring(x,.251,.152,.055,.004,ink,enamel)
      cyl(u,.384,.269,.039,.043,steel,chrome,16,H)
      cyl(u,.384,.293,.033,.006,china,enamel,16,H)
      print('dial',u,.384,.2966,.059,.059)
      const a=s===1?.564:-1.443
      rod([u-.004*Math.sin(a),.384-.004*Math.cos(a),.299],
          [u+.021*Math.sin(a),.384+.021*Math.cos(a),.299],.0013,0x962d14,tin)
      cyl(u,.384,.3,.003,.004,gold,chrome,8,H)
      cyl(u,.285,.183,.034,.083,ink,enamel,12,H)
      cyl(u,.285,.232,.026,.014,gold,chrome,12,H)
      rod([u,.305,.125],[u+s*.066,.237,.235],.008,steel,chrome)
      rod([u+s*.066,.237,.235],[u+s*.045,.102,.322],.008,steel,chrome)
    }
    for(let i=0;i<6;i++)if(i!==3)cup(-.327+i*.13,.468,-.034,false,i%3?china:green)
    // Heat stains on the top rail. Retaining nuts and an angled sight
    // glass sit between the valves and the drip grate.
    for(let i=0;i<4;i++){
      const x=-.378+i*.252
      cyl(x,.459,.242,.006,.022,gold,chrome,6)
      plane(x,.471,.242,.007,.0017,ink,tin,-H,.47*i)
    }
    box(0,.217,.087,.031,.155,.014,gold,chrome)
    box(0,.217,.096,.014,.132,.007,0x24453c,enamel)
    for(let i=0;i<7;i++)box(.007,.167+.016*i,.1,.01,.002,.002,china,enamel)
    print('sign',0,.312,-.289,.64,.108,pi)
    shadow(0,0,0,1.21,.89,.65)
  }
  function grinder(){
    cyl(0,.028,0,.116,.054,iron,enamel,16)
    turn(0,.047,-.022,[.096,0,.092,.057,.082,.102,.087,.267,.104,.278,.102,.318,.072,.32],green,enamel)
    cyl(0,.384,-.022,.062,.048,steel,chrome,12)
    const cone=new T.CylinderGeometry(.108,.049,.19,24,1,true)
    const uv=cone.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,1-Math.abs((uv.getX(i)*4%2)-1))
    food(k,cone,'coffee',0,.496,-.022)
    cyl(0,.524,-.022,.059,.26,W,clear,14,0,0,0,.128)
    // Bean bed, adjustment collar and index marks on the visible arc.
    const bed=surface('coffee-bed',24,4,(i,j,u,v)=>{
      const t=u*2*pi,r=v*.108
      return [-Math.sin(t)*r,.592+(1-v)*(.036+.013*Math.sin(6*t+v)),Math.cos(t)*r,
        .5-.49*Math.sin(t)*v,.5+.49*Math.cos(t)*v,W,.92+.08*Math.sin(i*3+j)]
    })
    food(k,bed,'coffee',0,0,-.022)
    ring(0,.373,-.022,.087,.009,gold,chrome)
    for(let i=-8;i<=8;i++){
      const a=i*.156
      box(.094*Math.sin(a),.374,-.022+.094*Math.cos(a),.003,i%4?.006:.015,.005,i?ink:0xc63f1b,enamel,0,a)
    }
    cyl(0,.656,-.022,.13,.017,iron,tin,20)
    cyl(0,.675,-.022,.028,.024,gold,chrome,10)
    print('dose',0,.309,.144,.055,.02)
    for(let s of [-1,1])cyl(.037*s,.312,.148,.008,.012,ink,tin,8,H)
    box(0,.304,.089,.11,.104,.096,iron,enamel)
    box(0,.309,.139,.069,.036,.009,steel,chrome)
    cyl(0,.233,.114,.028,.047,steel,chrome,9)
    for(let x of [-.031,.031])box(x,.142,.117,.011,.012,.109,steel,chrome)
    shadow(0,0,0,.322,.316,.6)
  }
  function kettle(x,y,z){
    turn(x,y,z,[.075,0,.091,.012,.095,.049,.078,.129,.057,.148,.002,.148],steel)
    cyl(x,y+.164,z,.019,.032,ink,enamel)
    ring(x-.086,y+.087,z,.059,.011,iron,enamel,0)
    const neck=[[.073,.032],[.127,.038],[.15,.068],[.167,.122],[.193,.159],[.222,.162]]
    for(let j=1;j<neck.length;j++){
      const a=neck[j-1],b=neck[j]
      rod([x+a[0],y+a[1],z],[x+b[0],y+b[1],z],.01,steel,chrome)
    }
    shadow(x,y,z,.292,.26,.58)
  }
  function pastryCase(){
    box(0,.026,0,1.324,.052,.564,green,enamel)
    for(const s of [-1,1]){
      box(.626*s,.31,.268,.009,.476,.01,ink,tin)
      for(const y of [.068,.305,.55]){
        cyl(.644*s,y,.287,.007,.012,gold,chrome,8,H)
        plane(.644*s,y,.2935,.007,.0012,ink,tin,0,0,.4+s)
      }
    }
    for(let s of [-1,1]){
      plane(.65*s,.306,0,.538,.514,W,clear,0,H*s)
      for(let t of [-1,1])box(.648*s,.306,.267*t,.019,.53,.018,gold,chrome)
    }
    for(let y of [.067,.304,.554]){
      box(0,y,0,1.304,.014,.54,steel,chrome)
      box(0,y,.274,1.318,.023,.016,gold,chrome)
      if(y>.1)box(0,y-.013,.217,1.22,.01,.017,W,lit)
    }
    plane(0,.313,.272,1.279,.478,W,clear)
    for(let n=0;n<4;n++){
      const x=n%2?.317:-.317,y=n>1?.311:.074
      box(x,y+.007,0,.602,.014,.447,ash,walnut)
      box(x,y+.016,.003,.576,.004,.425,0xcfb487,canvas)
      for(let j=0;j<[5,4,5,3][n];j++){
        const u=x+(j%3-1)*.178+(rand()-.5)*.022,z=(j<3?-.097:.093)+rand()*.018
        const type=['pastry','bread','pastry','cake'][n]
        const name=['Butter croissant','Sesame bagel','Pain au chocolat','Cardamom bun'][n]
        k.serving(type,()=>at(u,y+.019,z,rand()*.37-.17,()=>{
          shadow(0,0,0,.211,.149,.66)
          const batch=j%2
          if(n===0){
            // A laminated crescent. The sheet overlaps the previous
            // turn at an angle, with its narrow ends tucked forwards.
            const crescent=surface('butter'+batch,18,8,(i,j,u,v)=>{
              const a=2*u-1,t=2*pi*v-H,c=Math.cos(t),s=Math.sin(t)
              const w=(1-Math.abs(a)**1.76)*(1+.04*Math.sin(i+batch))
              const fold=(i%2?.043:.035)*w
              return [.075*a-.024*a*c*w+.005*s*w,.032*w+fold*s*.73,
                .068*a*a-.014+fold*c,.03+.92*u+.025*c,v,
                i%2?W:0xffedbe,(i%2?1:.79)*(.88+.12*s)]
            })
            food(k,crescent,'pastry',0,0,0,j===3?0xffedda:W)
          }else if(n===1){
            // Pinch the hole and flatten the foot on the baking tray.
            const section=[[.03,0,.35],[.061,0,.59],[.072,.024,1],[.064,.045,.93],
              [.044,.054,.91],[.024,.047,.8],[.016,.024,.57],[.03,0,.35]]
            const sesame=surface('sesame'+batch,14,7,(i,j,u,v)=>{
              const [r,h,b]=section[j],a=2*pi*u,d=r+.003*Math.sin(3*a+batch+j*.4)
              return [Math.sin(a)*d,h*(1+.05*Math.cos(a*4+j)),Math.cos(a)*d*.93,u,v,W,b]
            })
            food(k,sesame,'roll')
          }else if(n===2){
            // Rectangular pain au chocolat, crimped around two batons.
            // Compress the last two rows at each end onto its cut face.
            const pain=surface('pain'+batch,8,10,(i,j,u,v)=>{
              const t=v*2*pi,b=Math.min(i,8-i),r=b===0?0:b===1?.89:1
              const soft=q=>Math.sign(q)*Math.abs(q)**.68
              const x=-.059*r*soft(Math.sin(t)),h=.03-.03*soft(Math.cos(t))*r
              const z=[-.051,-.05,-.044,-.022,.002,.026,.044,.05,.051][i]
              return [x,h*(1+.06*Math.sin(i*5+batch)),z+.003*Math.cos(4*t)*r,
                u,v,b<2?0xffefcf:W,b===1?.74:.92+.08*Math.sin(4*t+i)]
            })
            food(k,pain,'pastry')
            for(const sign of [-1,1]){
              const chips=new T.CylinderGeometry(.008,.01,.106,7)
              food(k,chips,'cocoa',sign*.025,.024,0,0x96654f,H,0,sign*.022)
            }
          }else{
            // Coil a single ribbon from the centre, with a compressed
            // base, a raised buttery crest and a dark spiced seam.
            const bun=surface('spice'+batch,32,5,(i,j,u,v)=>{
              const a=5.2*pi*u+batch,edge=Math.min(1,(32-i)*.78)
              const r=.005+.057*u+edge*[.011,.013,.009,0,-.009,-.012][j]
              const h=[0,.037,.05,.055,.049,.036][j]*edge
              return [Math.sin(a)*r,h*(1.21-.26*u+.044*Math.sin(a*3)),Math.cos(a)*r,u,v,
                j===4?0xff6538:W,[.4,.8,.93,1,.43,.42][j]]
            })
            food(k,bun,'pastry',0,0,0,0xffe2b9)
          }
        }),name)
      }
      box(x,y+.039,.216,.102,.076,.005,ink,tin)
      print('price'+n,x,y+.039,.22,.098,.074)
    }
    shadow(0,0,0,1.63,.914,.56)
  }
  // Kitchen herbs grow in reclaimed tea tins. All leaves share one
  // material and stay in the same static batch across the room.
  function herbs(x,y,z,tall){
    at(x,y,z,z> -1?pi:0,()=>{
      cyl(0,.086,0,.098,.172,0x9a4927,tin,12,0,0,0,.102)
      cyl(0,.173,0,.097,.007,ash,walnut,12)
      for(const h of [.007,.166])ring(0,h,0,.1,.006,gold,chrome,H,0,12)
      print('blend0',0,.084,.101,.084,.119)
      for(let j=0;j<8;j++){
        const a=j*2.4,s=Math.sin(a),c=Math.cos(a)
        const height=.152+tall*(.75+.31*s),d=.166+.033*c
        k.beam([0,.165,0],[d*c,height,d*s],.006,.006,0x637340,walnut)
        for(let i=0;i<5;i++){
          const f=.36+i*.167
          const turn=a+.61*(i%2?1:-1)
          plane((f*d+.034)*c,.157+(height-.157)*f+.036,(f*d+.034)*s,
            .112+.036*s,.153,i%2?0xc9cc71:0x809555,'leaf',-.9+.55*c,turn,a)
        }
      }
      shadow(0,0,0,.362,.346,.51)
    })
  }
  function hangingGarden(x,y,z){
    // Old terracotta window boxes, now suspended from the exposed beams.
    // Position the creepers along draping stems with longer shoots at
    // the back. No additional dynamic objects or lights.
    at(x,y,z,0,()=>{
      cyl(0,.139,0,.158,.278,0xab6044,tin,14,0,0,0,.199)
      cyl(0,.255,0,.205,.047,0xd68b57,tin,14)
      cyl(0,.281,0,.193,.009,ash,walnut,14)
      ring(0,.042,0,.165,.011,ash,canvas,H,0,14)
      for(let j=0;j<3;j++){
        const a=2*pi*j/3+.23,s=Math.sin(a),c=Math.cos(a)
        k.beam([s*.165,.042,c*.165],[s*.214,.291,c*.214],.017,.016,0xc4a568,canvas)
        rod([s*.214,.291,c*.214],[0,4.573-y,0],.008,0xc4a568,canvas,5)
      }
      cyl(0,4.608-y,0,.024,.093,gold,chrome,6)
      for(let j=0;j<11;j++){
        const a=j*2.4,s=Math.sin(a),c=Math.cos(a),len=.23+.46*(.5+.5*Math.sin(j*4.129))
        let end=[s*.114,.278,c*.114]
        for(let h=0;h<=7;h++){
          const d=.266+.018*Math.sin(h*7.4+j*2.7)
          const next=[d*s,.332-len*h/7,d*c]
          if(h%2||!h||h===6){
            k.beam(end,next,.006,.007,0x668047,tin)
            end=next
          }
          const sz=.147-.007*h,side=(h%2?1:-1)*.043
          plane(next[0]+side*c,next[1],next[2]-side*s,sz,sz*1.19,
            [0xe9efa9,0x94b77e,0xc2d57f][(h+j)%3],'leaf',
            .47*Math.sin(j*13+h),a+.59*Math.sin(h*11),.59*Math.cos(h*19+j*13))
        }
      }
    })
  }
  function dispatch(){
    // A water-resistant VHF set, spare pack, dock and lanyard on the
    // window rail beside the handwritten passenger manifest.
    at(3.269,1.984,-.433,-2.72,()=>{
      box(0,.011,0,.117,.022,.109,ink,tin)
      box(0,.041,-.017,.109,.045,.086,iron,tin)
      box(0,.135,0,.085,.17,.053,0xcd6824,tin)
      box(0,.15,.028,.076,.125,.008,ink,enamel)
      for(let n=0;n<6;n++)plane(0,.108+n*.006,.0328,.055,.0026,0x928877,tin)
      print('radio',0,.166,.033,.061,.041)
      box(-.042,.168,0,.009,.036,.019,ink,tin)
      cyl(.021,.234,0,.017,.029,iron,tin,9)
      cyl(-.021,.243,0,.013,.046,ink,tin,8)
      cyl(-.021,.351,0,.006,.187,ink,tin,6,0,0,0,.004)
      box(0,.037,.041,.021,.006,.004,0x518a86,lit)
      shadow(0,0,0,.218,.186,.5)
    })
    // A crooked board suspended from a wood rail. Unlike the printed
    // ferry notice, this changes every time a skiff ties up.
    box(-.472,1.837,-4.32,1.373,.048,.046,ash,walnut)
    for(let s of [-1,1]){
      box(-.472+.376*s,1.791,-4.311,.022,.128,.016,iron,tin)
      cyl(-.472+.376*s,1.837,-4.299,.009,.012,gold,chrome,8,H)
    }
    box(-.472,1.533,-4.336,.722,.523,.047,oak,walnut,0,0,-.022)
    print('ledger',-.472,1.533,-4.311,.677,.476,0,0,-.022)
    for(let j=0;j<4;j++){
      const x=-1.017+.044*j,y=1.754-.012*(j%3)
      print('slip',x,y,-4.296+.002*j,.076,.155,0,0,.82/(j+1)-.33)
      box(x,1.825,-4.291,.026,.05,.027,gold,chrome)
    }
    // Stamped queue tickets, a short graphite pencil and a shallow
    // saucer of fare tokens at the register.
    at(1.638,2.011,-4.446,.075,()=>{
      box(0,.009,0,.185,.018,.149,0xa33c1e,canvas)
      box(0,.021,0,.18,.007,.144,china,canvas)
      print('manifest',0,.026,0,.165,.137,0,-H)
      rod([.054,.03,.021],[-.077,.03,.049],.004,0xb25c1e,walnut,6)
      shadow(0,0,0,.254,.209,.48)
    })
    at(.931,2.011,-4.556,0,()=>{
      turn(0,0,0,[.051,0,.096,.022,.093,.025,.058,.01,0,.01],green,enamel,14)
      for(let i=0;i<4;i++)cyl(.031*Math.sin(i*1.7),.012,.032*Math.cos(i*1.7),.018,.004,i===2?steel:gold,chrome,10)
      shadow(0,0,0,.276,.252,.48)
    })
  }
  function serviceTools(){
    // One end of the cloth hangs over the edge next to the grinder.
    // The dry end holds the drip catcher and the steel jug.
    towel(-2.112,2.011,-4.329,.264,0xa43821)
    at(-2.12,2.017,-4.516,.03,()=>{
      turn(0,0,0,[.056,0,.063,.01,.061,.05,.049,.116,.045,.116,.05,.049,.044,.008,.001,.008],steel,chrome,13)
      ring(.061,.066,0,.036,.005,steel,chrome,0)
      cyl(0,.04,0,.048,.003,0xcbbea7,enamel,10)
      shadow(0,0,0,.163,.167,.5)
    })
    at(-1.771,2.011,-4.497,-.024,()=>{
      box(0,.006,0,.253,.012,.147,ink,tin)
      cyl(-.06,.021,0,.04,.019,steel,chrome,12)
      turn(-.06,.028,0,[.028,0,.017,.032,.027,.066,.026,.076,.001,.082],ash,walnut,9)
      cyl(.044,.034,0,.044,.047,steel,chrome,12)
      cyl(.044,.058,0,.039,.002,0x351e14,walnut,12)
      shadow(0,0,0,.35,.229,.58)
    })
    // Catch tray and shallow cup stack beneath the hot-water valves.
    box(1.707,1.996,-6.639,.882,.025,.149,ink,tin)
    for(let i=0;i<23;i++)plane(1.309+.036*i,2.009,-6.639,.018,.128,steel,chrome,-H)
    for(let s of [-1,1]){
      const x=1.725+s*.24
      rod([x,2.106,-6.619],[x+.039*s,2.171,-6.619],.009,ink,enamel)
      box(x+.052*s,2.173,-6.619,.046,.018,.029,0xa13b28,enamel)
      box(x,2.557,-6.854,.381,.025,.057,gold,chrome)
      for(let t of [-1,1])box(x+t*.054,2.57,-6.854,.016,.038,.041,iron,tin)
      print('blend'+(s+2),x,2.323,-6.657,.088,.134)
    }
    // Vintage wall sockets and insulated power feed secured to tile.
    for(let x of [-3.85,.866]){
      box(x,2.144,-7.239,.194,.145,.037,china,tin)
      for(let s of [-1,1]){
        cyl(x+s*.041,2.144,-7.211,.033,.018,steel,enamel,10,H)
        for(let t of [-1,1])plane(x+s*.041+t*.009,2.149,-7.201,.005,.016,ink,tin)
      }
      rod([x,2.07,-7.232],[x,1.987,-7.232],.012,iron,tin)
    }
    herbs(-4.82,3.358,-6.784,.26)
    herbs(-3.998,1.983,-6.851,.232)
    herbs(2.241,1.984,-.495,.217)
    hangingGarden(-3.6,3.06,-4.445)
    hangingGarden(2,3.25,-4.555)
    dispatch()
  }
  function bar(){
    // Bar top is 1.01 m from the floor. The staff have a 1.5 m clear aisle.
    solid(-.809,1.46,-4.777,6.12,.917,.757,ash,walnut)
    box(-.809,1.919,-4.771,6.212,.049,.831,ink,tin)
    box(-.809,1.977,-4.771,6.226,.068,.883,0xba8a5c,walnut)
    box(-.809,1.967,-4.324,6.217,.009,.007,gold,chrome)
    // Roll one fluted oak panel from lower rail to upper rail. Tuck
    // the flutes behind both rails and return each edge into the solid
    // backing. No caps or hidden back surfaces need to be drawn.
    const profile=[[-.041,-.401,.34],[-.03,-.369,1],[.029,-.369,.93],[.034,-.38,.76]]
    const facing=surface('bar-front',300,1,(i,j,u,v)=>{
      const column=Math.floor(i/4),[dx,d,shade]=profile[i%4]
      const x=-3.823+column*.081+dx,y=1.121+.726*v
      const tint=[0x67978c,0x579379,0x6f918f,0x739988,0x4c8574][(column+Math.floor(column/7))%5]
      return [x,y,-4+d,.51*x,.51*y,tint,shade*(j?.927:.63+.16*Math.sin(column*5))]
    })
    mesh(facing,0,0,0,W,walnut)
    for(let y of [1.097,1.861]){
      box(-.808,y,-4.374,6.129,.104,.069,0x39504a,walnut)
      box(-.808,y+.027,-4.337,6.136,.008,.008,gold,chrome)
    }
    for(let i=0;i<6;i++){
      const x=-3.834+i*1.209
      box(x,1.476,-4.36,.058,.671,.035,0x37554f,walnut)
      for(let y of [1.175,1.782])cyl(x,y,-4.338,.01,.012,gold,chrome,8,H)
    }
    for(let i=0;i<5;i++){
      const x=-3.422+i*1.311
      rod([x,1.186,-4.397],[x,1.186,-4.246],.019,gold,chrome)
      rod([x,1,-4.25],[x,1.186,-4.25],.017,gold,chrome)
    }
    rod([-3.62,1.186,-4.244],[2.037,1.186,-4.244],.027,gold,chrome,10)
    at(-1.167,2.011,-4.797,0,espresso)
    at(-1.869,2.011,-4.835,.14,grinder)
    at(.134,2.011,-4.757,0,pastryCase)
    for(let j=0;j<4;j++)bag(-3.577+.185*j,2.011,-4.585,j,rand()*.217-.082)
    for(let j=0;j<3;j++)takeout(-2.759+j*.115,2.011,-4.877,j!==1)
    kettle(-2.375,2.011,-4.677)
    // A porcelain pour-over dripper resting on the carafe.
    at(-2.761,2.011,-4.538,.16,()=>{
      turn(0,0,0,[.065,0,.079,.025,.04,.105,.049,.151,.004,.152],0x4e3121,enamel)
      turn(0,.152,0,[.057,0,.057,.009,.03,.01,.083,.123,.078,.123,.018,.01],china,enamel)
      ring(.065,.076,0,.034,.006,iron,enamel,0)
      shadow(0,0,0,.26,.22,.51)
    })
    for(let j=0;j<2;j++){
      const x=1.697+.166*j
      // Only the outside of the nested stack, the rolled rims and
      // the inside of the top cup can be seen.
      const stack=[.032,0,.046,.1]
      for(let i=0;i<7-j*2;i++)stack.push(.044,.102+i*.012,.047,.112+i*.012)
      stack.push(.044,.184-j*.024,.033,.095-j*.024,.001,.095-j*.024)
      turn(x,2.011,-4.982,stack,china,canvas,10)
      shadow(x,2.011,-4.982,.136,.136,.5)
    }
    // Till, receipt printer, and the last ticket below the terminal.
    box(1.265,2.07,-4.814,.486,.114,.436,iron,tin)
    box(1.265,2.073,-4.592,.438,.083,.016,steel,chrome)
    cyl(1.265,2.073,-4.58,.012,.017,gold,chrome,9,H)
    box(1.265,2.223,-4.855,.081,.237,.083,ink,tin)
    box(1.265,2.357,-4.819,.429,.286,.044,iron,tin,-.205)
    box(1.265,2.36,-4.795,.401,.262,.008,0x233132,enamel,-.205)
    print('sign',1.265,2.356,-4.787,.29,.049,0,-.205)
    box(1.758,2.093,-4.62,.178,.163,.202,0x363430,enamel)
    box(1.758,2.158,-4.515,.138,.011,.011,ink,tin)
    print('slip',1.749,2.102,-4.499,.092,.119,0,.22)
    print('slip',1.422,2.014,-4.462,.108,.182,.19,-H)
    for(let j=0;j<2;j++)ring(1.956+.028*j,2.013,-4.48+j*.043,.044,.0016,0x674025,canvas)
    takeout(1.997,2.011,-4.764,true)
    for(const [id,x,w,h,a] of [['ferry',1.254,.97,.47,-.052],['supply',-3.113,.51,.541,.032]]){
      box(x,1.506,-4.346,w+.035,h+.033,.047,oak,walnut,0,0,a)
      print(id,x,1.506,-4.321,w,h,0,0,a)
      for(const s of [-1,1]){
        const u=x+s*(w*.5-.029),y=1.506+h*.5-.035+(u-x)*a
        box(u,y,-4.319,.016,.025,.008,iron,tin,0,0,a)
        cyl(u,y,-4.311,.004,.008,gold,chrome,7,H)
      }
    }
    for(let j=0;j<3;j++){
      const x=-2.618+1.633*j
      box(x,3.57,-7.216,1.625,1.346,.085,oak,walnut)
      print('menu'+j,x,3.57,-7.168,1.544,1.258)
      for(let s of [-1,1]){
        box(x+s*.789,3.57,-7.138,.035,1.348,.071,ash,walnut)
        box(x,3.57+s*.654,-7.134,1.555,.048,.076,ash,walnut)
        box(x,3.57+s*.632,-7.117,1.55,.006,.049,gold,chrome)
      }
      // Brass picture light on bent metal returns.
      for(let s of [-1,1])rod([x+s*.411,4.226,-7.161],[x+s*.411,4.32,-6.922],.015,gold,chrome)
      cyl(x,4.312,-6.919,.047,1.23,gold,chrome,10,0,0,H)
      box(x,4.264,-6.937,1.15,.014,.033,W,lit)
      for(let t of [-1,1])box(x+t*.734,4.022,-7.154,.024,.024,.014,gold,tin)
    }
    for(let j=0;j<8;j++)for(let y of [2.206,2.752])print('tile',-5.19+1.026*j,y,-7.253,1.026,.546)
    solid(-1.554,1.452,-6.912,7.907,.903,.617,green,walnut)
    box(-1.554,1.943,-6.888,7.942,.079,.659,0xddd6bc,'concrete')
    for(let j=0;j<14;j++){
      const x=-5.231+.564*j
      box(x,1.498,-6.589,.53,.772,.035,green,walnut)
      box(x,1.762,-6.557,.167,.022,.026,gold,chrome)
    }
    for(let i=0;i<2;i++){
      const x=-1.399,z=-6.903,y=2.303+i*.348
      box(x,y,z,4.789,.049,.322,ash,walnut)
      box(x,y,-6.737,4.79,.021,.016,gold,chrome)
      if(i)box(x,y-.031,-6.805,4.546,.011,.02,W,lit)
      for(let j=0;j<4;j++)rod([x-2+j*1.35,y-.211,-7.233],[x-2+j*1.35,y,-6.852],.014,iron,tin)
      for(let j=0;j<20;j++){
        const u=-3.595+j*.22+.045*Math.cos(j*8+i*4),zz=z+.045*Math.sin(j*4)
        if(i&&j<9){if(j!==6)bag(u,y+.025,zz,j%4,rand()*.42-.22)}
        else if(j>14||i)item(k,i?'jar':'bottle',u,y+.025,zz,j%4,rand()*.32-.16)
        else if(j%6!==4&&j!==10)cup(u,y+.025,zz,false,j%4?china:green)
      }
    }
    for(let j=0;j<2;j++){
      const x=1.485+j*.48
      cyl(x,2.268,-6.854,.194,.561,steel,chrome,18)
      for(let y of [2.04,2.472])cyl(x,y,-6.854,.198,.027,iron,tin,16)
      box(x,2.589,-6.854,.134,.053,.049,iron,tin)
      rod([x,2.103,-6.721],[x,2.103,-6.566],.018,gold,chrome)
      rod([x,2.108,-6.566],[x,2.057,-6.566],.014,iron,chrome)
    }
    for(let j=0;j<3;j++)item(k,'carton',-.174+j*.132,1.983,-6.775,j)
    kettle(-1.821,1.983,-6.807)
    // A shallow stainless rinse tray, strainer and swivel tap under
    // the lower shelf. The supply riser exits through the tile wall.
    at(-.973,1.983,-6.91,0,()=>{
      box(0,.019,0,.714,.038,.46,iron,tin)
      box(0,.041,0,.693,.008,.44,steel,chrome)
      box(0,.046,0,.621,.003,.36,0x656258,chrome)
      for(const s of [-1,1]){
        box(s*.34,.058,0,.018,.043,.439,steel,chrome)
        box(0,.058,s*.211,.67,.043,.018,steel,chrome)
        cyl(s*.108,.081,-.191,.024,.06,steel,chrome,10)
        cyl(s*.108,.115,-.191,.021,.009,s<0?0xa4331c:0x3f5e74,enamel,10)
      }
      cyl(0,.049,0,.043,.004,ink,chrome,12)
      for(let j=-2;j<=2;j++)box(.011*j,.052,0,.005,.003,.07,steel,chrome)
      rod([0,.02,-.34],[0,.02,-.236],.015,iron,tin)
      rod([0,.02,-.236],[0,.216,-.236],.015,steel,chrome,8)
      rod([0,.216,-.236],[0,.216,-.034],.015,steel,chrome,8)
      cyl(0,.194,-.034,.018,.058,steel,chrome,10)
      shadow(0,0,0,.828,.563,.5)
    })
    // Small reach-in fridge. The collision hull spans the hollow case.
    at(-4.817,1,-6.771,0,()=>{
      wall(0,1.183,0,1.178,2.361,.829)
      box(0,1.173,-.381,1.178,2.347,.074,steel,tin)
      for(let s of [-1,1]){
        box(s*.566,1.174,0,.062,2.338,.819,green,tin)
        box(s*.5,1.22,.218,.019,1.782,.02,W,lit)
        plane(s*.258,1.224,.394,.484,1.772,W,k.glazing('cooler'))
        for(let x of [.021,.513])box(s*x,1.22,.398,.031,1.784,.035,steel,chrome)
        for(const t of [-1,1]){
          box(s*.26,1.224+t*.889,.398,.499,.022,.028,steel,chrome)
          box(s*.079,1.21+t*.258,.442,.031,.029,.082,steel,chrome)
          cyl(s*.51,1.224+t*.711,.426,.014,.095,gold,chrome,9)
        }
        cyl(s*.079,1.21,.481,.017,.554,ink,enamel,12)
      }
      box(0,.153,0,1.175,.306,.817,iron,tin)
      box(0,2.226,0,1.175,.264,.817,green,tin)
      for(const s of [-1,1])for(const x of [.037,.492])
        box(s*x,1.222,.391,.012,1.76,.012,ink,tin)
      for(let j=0;j<5;j++){
        box(0,.314+j*.347,.328,1.094,.039,.017,iron,tin)
        for(const s of [-1,1])box(.303*s,.314+j*.347,.338,.102,.026,.006,gold,chrome)
      }
      print('sign',0,2.234,.413,.985,.166)
      for(let j=0;j<7;j++)box(0,.075+j*.025,.419,1.134,.012,.013,steel,tin)
      for(let j=0;j<5;j++){
        const y=.319+.347*j
        box(0,y,.006,1.102,.029,.638,china,tin)
        box(0,y+.033,.265,1.066,.007,.008,steel,chrome)
        for(const x of [-.486,0,.486])box(x,y+.022,.265,.006,.041,.007,steel,chrome)
        for(let i=0;i<8;i++)if(rand()>.21)item(k,j===2?'carton':'bottle',-.433+i*.124,y+.015,.144+rand()*.089,i+j,rand()*.31)
      }
    })
  }
  function banquette(side,x,z){
    // A buttoned leather roll with depressed seams between the ribs.
    // Bake tone at the button and cove into the vertex colours.
    const hide=surface('tuft',24,8,(i,j,u,v)=>{
      const k=i%4,joint=k===0
      const pad=Math.sin(v*pi)**.3
      const d=Math.abs(j-4),button=d===0&&joint?.022:0
      const raised=joint?.008:k===2?.052:.041
      const shade=(joint?.43:k===2?.96:.82)*(.35+.65*pad)
      return [(u-.5)*1.473,(v-.5)*.751,.009+.091*(1-v)+raised*pad-button,u*3+z,v*1.59,0xaa5b35,shade]
    })
    // The panel covers the side facing the table. Secure at the
    // shoulders and tuck the lower edge into the seat cushion.
    mesh(hide,x,1.829,z,W,canvas,0,-side*H)
    box(x+side*.031,1.823,z,.061,.764,1.473,0x512b20,canvas)
    box(x,2.214,z,.109,.042,1.481,oak,walnut)
    box(x-side*.056,2.21,z,.008,.012,1.47,gold,chrome)
    for(let b=-2;b<=2;b++)cyl(x-side*.042,1.829,z+.2455*b,.015,.015,0x9d5835,enamel,8,0,0,H)
    box(x-side*.253,1.419,z,.609,.093,1.481,0x874a2e,canvas)
    k.beam([side*4.936,1.445,z-.74],[side*4.936,1.445,z+.74],.012,.011,0xc28c5f,canvas)
    box(side*4.9,1.167,z,.02,.259,1.419,ash,walnut)
  }
  function readingTable(x,z){
    // Passenger log, pencil and a salvaged radio battery. The two-page
    // spread is held open by a bent brass clip.
    at(x,1.768,z,-.27,()=>{
      box(0,.011,0,.388,.021,.273,0x89452e,canvas)
      for(let s of [-1,1]){
        box(s*.094,.026,0,.183,.018,.257,china,canvas)
        print(s<0?'map':'manifest',s*.094,.0365,0,.18,.249,0,-H,0)
      }
      box(.102,.047,-.116,.054,.011,.022,gold,chrome)
      rod([-.098,.043,.127],[-.064,.043,-.04],.005,0xb24721,walnut,6)
      shadow(0,0,0,.514,.438,.5)
    })
    at(x-.12,1.768,z+.232,.105,()=>{
      box(0,.017,0,.147,.034,.088,green,tin)
      box(0,.035,0,.138,.005,.081,ink,tin)
      for(let s of [-1,1])box(-.075,.016,s*.022,.007,.014,.017,gold,chrome)
      print('service',0,.039,0,.118,.054,0,-H)
      shadow(0,0,0,.207,.145,.5)
    })
  }
  function furniture(){
    // Window rail. Hand-turned stools and the off-centre stool left pulled out.
    solid(2.797,1.946,-.483,5.127,.075,.503,oak,walnut)
    for(let u of [.323,2.63,5.26])rod([u,1.24,-.199],[u,1.928,-.679],.031,iron,tin)
    for(let i=0;i<5;i++){
      const x=.644+i*1.016,z=i===3?-1.422:-1.008+rand()*.112
      cyl(x,1.661,z,.163,.066,oak,walnut,16)
      ring(x,1.251,z,.165,.013,iron,tin)
      for(let a=0;a<3;a++){
        const u=Math.sin(a*2.094),v=Math.cos(a*2.094)
        rod([x+u*.193,1,z+v*.193],[x+u*.117,1.64,z+v*.117],.021,iron,tin)
      }
      shadow(x,1,z,.633,.61,.42)
      wall(x,1.344,z,.312,.686,.312)
    }
    setting(1.699,1.984,-.426,true,china,1)
    print('map',1.302,1.986,-.467,.34,.361,-.18,-H)
    takeout(4.659,1.984,-.482,true)
    // The courier left a manifest and a grease pencil at the empty stool.
    at(3.641,1.9835,-.485,-.13,()=>{
      box(0,.006,0,.266,.012,.342,ash,walnut)
      box(0,.015,0,.243,.006,.313,china,canvas)
      print('manifest',0,.019,.003,.24,.308,0,-H)
      box(0,.027,-.143,.107,.013,.041,steel,chrome)
      rod([.211,.005,-.067],[.188,.005,.091],.005,0xa33323,walnut,6)
      shadow(0,0,0,.454,.404,.51)
    })
    for(let side of [-1,1]){
      const count=side>0?3:2
      const start=side>0?-2.524:-1.184
      const length=count*1.49,center=start-.745*(count-1)
      solid(side*5.249,1.186,center,.687,.368,length,ash,walnut)
      for(let j=0;j<count;j++){
        const z=start-1.49*j,x=side*4.346
        banquette(side,side*5.492,z)
        cyl(x,1.043,z,.252,.056,iron,tin,14)
        cyl(x,1.391,z,.045,.679,ink,tin,8)
        cyl(x,1.74,z,.414,.055,oak,walnut,22)
        cyl(x,1.734,z,.417,.024,gold,chrome,22)
        wall(x,1.389,z,.701,.777,.701)
        shadow(x,1,z,.943,.944,.55)
        if(!j&&side>0)readingTable(x,z)
        if(j!==0||side<0){
          setting(x+.104,1.768,z+.126,j===0,j%2?green:china,!j?-1:0)
          ring(x+.22,1.769,z+.085,.038,.0012,0x6e472c,canvas)
          if(j===0)print('slip',x-.13,1.769,z+.114,.115,.162,-.32,-H)
        }
        if(j===1)print('map',x-.061,1.769,z-.134,.291,.309,-.41,-H)
        const a=side*3.62
        at(a,1,z+.055,j*.156*side,()=>{
          for(let s of [-1,1]){
            for(let t of [-1,1])rod([s*.2,0,t*.19],[s*.16,.441,t*.157],.018,ash,walnut)
            rod([-side*.16,.445,.16*s],[-side*.223,.821,.162*s],.019,ash,walnut)
          }
          cyl(0,.456,0,.213,.052,oak,walnut,14)
          const chair=surface('bentwood',8,4,(i,j,u)=>{
            const fold=(u-.5)*2
            const v=j===1||j===2?1:0,rear=j===2||j===3?.024:0
            return [fold*.21,(v-.5)*.162-.031*fold*fold,.058*fold*fold-.014*v-rear,
              .16*u,.72+v*.07+rear*.41,0xba7846,.93-.23*fold*fold]
          })
          mesh(chair,-side*.232,.79,0,W,walnut,0,side*H)
          for(let s of [-1,1])box(-side*.193,.759,s*.21,.024,.163,.018,ash,walnut,0,0,.086*side)
          for(let s of [-1,1])k.beam([-.164,.229,s*.177],[.164,.229,s*.177],.023,.035,oak,walnut)
          k.beam([.18*side,.206,-.18],[.18*side,.206,.18],.03,.04,ash,walnut)
          shadow(0,0,0,.641,.58,.48)
          wall(0,.417,0,.387,.834,.397)
        })
      }
      const x=side*5.617
      for(let i=0;i<2;i++){
        const z=side>0?(i?-4.68:-2.461):(i?-3.021:-1.13)
        box(x,3.117,z,.139,1.114,1.069,ash,walnut)
        print(i?'map':side>0?'blade':'supply',x-side*.071,3.116,z,.961,1.005,-side*H)
      }
    }
  }
  function interior(){
    // Tile backing steps over the old water tide. The pass-through on the
    // right is a real 1.39 m opening, matching the clearance in the wall.
    solid(-1.473,2.906,-7.372,8.51,3.811,.228,0xb49d71,'concrete')
    solid(4.944,2.906,-7.372,1.569,3.811,.228,0xa48969,'brick2')
    solid(3.471,4.101,-7.372,1.383,1.412,.228,0x765336,'timber')
    for(let x of [2.773,4.183])box(x,2.276,-7.367,.087,2.552,.32,green,walnut)
    box(3.462,3.417,-7.354,1.544,.105,.313,green,walnut)
    box(3.46,3.874,-7.194,1.36,.65,.109,green,tin)
    print('service',3.46,3.874,-7.138,1.32,.609)
    box(4.974,2.449,-7.235,.95,1.002,.065,ash,walnut)
    print('manifest',4.974,2.449,-7.201,.887,.943)
    // Store dry goods above the high water mark. A canvas rescue carrier
    // and a bank of field batteries have displaced the old storeroom stock.
    for(let j=0;j<2;j++){
      const x=-3.78+j*3.03
      for(let a of [-1,1])for(let b of [-1,1])box(x+a*1.466,2.197,-10.23+b*.314,.056,2.394,.049,iron,tin)
      wall(x,2.191,-10.23,2.961,2.382,.676)
      for(let r=0;r<4;r++){
        const y=1.284+r*.647
        box(x,y,-10.23,2.99,.055,.697,oak,walnut)
        for(let n=0;n<4;n++){
          if(rand()<.24)continue
          const u=x-1.064+n*.698,h=.249+.214*rand(),z=-10.204+.075*rand()
          box(u,y+.029+h/2,z,.58,h,.465,0xbb8b51,canvas)
          box(u,y+h+.032,z,.094,.006,.465,0xc9a36c,tin)
          box(u,y+h-.016,z+.236,.094,.096,.003,0xb59c66,tin)
          print('blend'+(r+j)%4,u-.125,y+.142,z+.237,.104,.139)
        }
      }
    }
    solid(3.482,1.456,-10.21,3.46,.913,.884,green,walnut)
    box(3.482,1.941,-10.21,3.55,.064,.94,oak,walnut)
    for(let j=0;j<3;j++){
      const x=2.176+j*.534
      box(x,2.131,-10.172,.478,.315,.278,j===1?0xce7732:0x40534b,tin)
      box(x,2.307,-10.172,.485,.039,.287,ink,tin)
      for(let a of [-1,1])cyl(x+.16*a,2.346,-10.172,.024,.049,a<0?0xbf3b13:steel,chrome)
      box(x-.142,2.19,-10.024,.097,.032,.009,0x60efd4,k.glow(0x68edee,1.67))
      print('service',x+.044,2.112,-10.031,.259,.121)
      shadow(x,1.973,-10.172,.625,.374,.66)
      if(j)rod([x-.373,2.36,-10.171],[x-.158,2.36,-10.171],.008,ink,tin)
    }
    print('supply',4.359,2.697,-10.687,1.066,1.137)
    for(let i=0;i<5;i++){
      const x=4.032+i*.184
      cyl(x,2.134,-10.23,.077,.319,steel,chrome,10)
      cyl(x,2.316,-10.23,.061,.047,iron,tin,10)
    }
    print('map',2.318,1.977,-9.931,.329,.351,.14,-H)
    box(0,4.044,-9.037,2.041,.17,.356,iron,tin)
    for(let x of [-.788,.788])rod([x,4.11,-9],[x,4.8,-9],.018,steel,tin)
    box(0,3.947,-9.037,1.913,.033,.29,W,lit)
    light(.106,3.781,-8.934,0xffeccc,6.97,5.83)
    for(let j=0;j<3;j++){
      const x=3.593+.235*j
      rod([x,4.352,-10.572],[x,4.352,-.129],j?.048:.064,j?0xb06940:iron,tin,9)
      for(let n=0;n<9;n++)cyl(x,4.352,-.61-n*1.184,j?.059:.073,.051,steel,tin,8,H)
    }
    for(let j=0;j<8;j++){
      const x=-5+j*1.4
      box(x,4.732,-3.737,.104,.133,7.192,ash,'timber')
    }
    for(let j=0;j<2;j++){
      const x=-4.833+j*10.134
      box(x,4.339,-3.756,.465,.293,6.975,steel,tin)
      for(let n=0;n<6;n++)box(x,4.339,-.423-1.298*n,.485,.314,.052,iron,tin)
      for(let z of [-1.717,-4.613]){
        box(x,4.184,z,.333,.022,.877,iron,tin)
        for(let i=0;i<14;i++)box(x,4.161,z-.392+i*.06,.291,.023,.021,steel,tin)
      }
    }
    for(let [x,z,y] of [[-2.9,-4.21,3.34],[-.895,-4.21,3.28],[1.265,-4.21,3.337],[4.31,-2.59,3.073],[4.31,-5.51,3.151],[-4.315,-2.607,3.141]]){
      rod([x,4.79,z],[x,y+.177,z],.009,ink,tin)
      cyl(x,4.775,z,.087,.044,iron,tin)
      turn(x,y,z,[.206,0,.194,.023,.146,.063,.09,.14,.049,.161,.048,.22,.001,.22],green,enamel)
      cyl(x,y+.018,z,.192,.01,gold,chrome,20)
      ring(x,y,z,.201,.007,gold,chrome)
      ball(x,y-.01,z,.054,.07,.054,W,lit,10)
      halo(x,y-.061,z,.277,.26)
      light(x,y-.106,z,0xffca89,3.82,3.93)
    }
    // Emergency cable around the dark front transom.
    for(let x of [-3.583,-1.064,1.471,4.101]){
      let start=[x-1.264,4.12,-.368]
      for(let n=1;n<=6;n++){
        const a=n/6,end=[x-1.264+a*2.53,4.12-.633*a*(1-a),-.368]
        rod(start,end,.008,iron,tin,5)
        if(n%2){
          const [u,h,z]=end
          cyl(u,h-.046,z,.028,.084,iron,tin)
          ball(u,h-.112,z,.037,.05,.037,W,lit)
          halo(u,h-.105,z,.247,.361)
        }
        start=end
      }
    }
  }
  shell(k,false)
  front()
  bar()
  serviceTools()
  furniture()
  interior()
}
