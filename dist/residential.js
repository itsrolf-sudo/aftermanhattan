// 127 Orchard, first floor. Dimensions in metres, relative to the common
// tenement frame. Small fittings share the same static batches as the shell.
import * as T from 'three'
const {PI,sin,cos}=Math
const iron=0x433c30,white=0xffffff,oak=0x98653d,ivory=0xdec69c,tin=0x928977,brass=0xbd8e4f,ink=0x241f1a
let paper
const frames={},sheetHeight=640
function printShop(k){
  // Kept separate from the district RNG so the papers don't move the city.
  let state=7128
  const n=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  return k.canvas(1024,sheetHeight,c=>{
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    function line(points,col,width=2){
      c.strokeStyle=col;c.lineWidth=width;c.lineCap='round'
      c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i])
      c.stroke()
    }
    function text(t,x,y,size,col,font='bold sans-serif',max=1000){
      c.fillStyle=col;c.font=font.replace(' ', ' '+size+'px ');c.fillText(t,x,y,max)
    }
    function cell(name,x,y,w,h,bg,paint,sourceW=w,sourceH=h){
      frames[name]=[x+2,y+2,w-4,h-4]
      c.save();c.translate(x,y);rect(0,0,w,h,bg)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      c.save();c.scale(w/sourceW,h/sourceH);paint();c.restore()
      for(let i=0;i<w*h*.025;i++)rect(n()*w,n()*h,.3+n()**3*4,n()*3,n()>.5?'#2c1d0e33':'#f9e7b82f')
      c.restore()
    }
    cell('rooftop',0,0,224,226,'#e7d6b0',()=>{
      const blue='#374d67',red='#ae4129',green='#547445'
      for(let i=0;i<12;i++)rect(4,18+i*25,300,1,'#83969369')
      text('Our garden',27,41,34,blue,'italic serif')
      for(let i=0;i<3;i++)for(const [points,color] of [
        [[[8,309],[260,307],[304,317]],green],[[[43,299],[40,139],[201,136],[206,297],[46,294]],red],
        [[[57,139],[60,83],[143,80],[145,136]],blue],[[[55,81],[99,55],[150,82]],red],
        [[[243,290],[242,221],[218,207],[242,225],[257,201]],green],[[[212,268],[273,267],[265,302],[221,302],[212,268]],red]
      ])line(points.map(([x,y])=>[x+5*n(),y+4*n()]),color,2+n()*2)
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){
        let x=63+47*i,y=157+j*46
        line([[x,y],[x+29,y+2],[x+27,y+31],[x-3,y+29],[x,y]],blue)
        line([[x+12,y],[x+13,y+28]],blue)
      }
      for(let j=0;j<10;j++){
        const a=j*PI/5
        line([[258+25*cos(a),76+25*sin(a)],[258+45*cos(a),76+43*sin(a)]],'#c88416',4)
      }
      c.strokeStyle='#c88416';c.beginPath();c.arc(258,76,18,0,2*PI);c.stroke()
      text('Luz  •  7',215,171,22,blue,'italic serif',85)
    },320,332)
    cell('october',0,226,224,226,'#e8ddbf',()=>{
      rect(0,0,320,68,'#8b3728')
      text('OCTOBER',15,47,37,'#f7e4b7')
      text('2031',230,45,22,'#f7e4b7')
      for(let j=0;j<7;j++)text('SMTWTFS'[j],26+42*j,89,15,'#4b4236')
      for(let i=0;i<35;i++){
        const x=16+i%7*42,y=98+Math.floor(i/7)*38
        const day=i-2
        rect(x,y,41,37,'#cec2a4')
        if(day>0&&day<=31)text(day,x+9,y+24,17,i%7?'#252925':'#a23b29')
        if(day>0&&day<14)line([[x+3,y+29],[x+38,y+6]],'#314767',3)
        if(day===14){c.strokeStyle='#872613';c.lineWidth=3;c.beginPath();c.ellipse(x+19,y+16,22,17,-.22,0,2*PI);c.stroke()}
      }
      text('Meet at the tanks • 6 pm',16,318,24,'#343b51','italic serif')
    },320,332)
    cell('shortwave',0,452,224,60,'#242321',()=>{
      for(let i=0;i<88;i++)rect(16+i*7,60,2,i%5===0?32:16,'#d6bc81')
      for(let j=0;j<9;j++)text([88,90,92,94,96,98,100,104,108][j],18+j*69,50,29,'#f4e3be')
      text('FM     |     AM     |     WEATHER      1    2    3    4    5    6    7',16,142,28,'#e8bc78','bold monospace',605)
      rect(491,12,5,154,'#f1502a')
    },638,180)
    // The wall print, tide chart and recipe occupy the spare space left by
    // matching the refrigerator and radio art to their physical dimensions.
    cell('bridge',224,0,416,316,'#e4cfa1',()=>{
      const soot='#202929',wire='#273436',cream='#f2d59d'
      const gradient=c.createLinearGradient(0,10,0,221)
      gradient.addColorStop(0,'#48636b')
      gradient.addColorStop(.61,'#cb9166')
      gradient.addColorStop(1,'#fcc66c')
      rect(10,10,396,296,soot)
      rect(12,12,392,214,gradient)
      c.fillStyle='#fdd589';c.beginPath();c.arc(293,140,47,0,2*PI);c.fill()
      for(let i=0;i<36;i++)rect(15+n()*300,26+n()*96,8+n()*79,.5+n()*2,'#f6deb643')
      rect(12,179,392,48,'#586766')
      for(let i=0;i<320;i++){
        const x=13+n()*366
        rect(x,181+n()*43,1+n()*19,.4+n(),Math.abs(x-281)<45*n()?'#eeae60':'#354344')
      }
      for(let row=0;row<2;row++){
        for(let x=12;x<395;){
          const w=4+n()*9,h=6+n()**2*(row?30:46)
          const col=row?'#3a3733':'#805346'
          rect(x,181-h,w,h,col)
          if(n()>.69)rect(x+w*.3,176-h,2,6,col)
          for(let y=184-h;y<179;y+=4)if(n()<.48)rect(x+2,y,1.8,1.4,'#e6934a')
          x+=w+n()*2
        }
      }
      // Two towers, diagonal lattice trusses and paired suspension wires.
      for(const [x,y,w] of [[304,92,13],[95,26,44]]){
        for(let a of [-1,1])rect(x+w*(a-.128),y,.256*w,187-y,wire)
        rect(x-w-.12*w,y,w*2.24,3+w*.07,wire)
        for(let j=0;j<3;j++){
          const a=y+4+(116-y)*j/3,b=y+4+(116-y)*(j+1)/3
          for(let s of [-1,1])line([[x-w*s,a],[x+w*s,b]],wire,.058*w+1)
          rect(x-w,b,w*2,w*.052+1,wire)
        }
        for(const a of [-1,1]){
          rect(x+w*(a-.19),182,.38*w,7,soot)
          rect(x+w*(a-.114),y,.019*w+1,127-y,'#a17353')
        }
      }
      const deck=x=>95+x*.179
      const cable=x=>{
        const t=(x-95)/209
        return t<0?26-150*t:t<1?26+66*t+223*t*(1-t):92+108*(t-1)
      }
      const span=[]
      for(let x=13;x<=401;x+=4){
        span.push([x,cable(x)])
        line([[x,cable(x)],[x,deck(x)]],wire,.82)
      }
      line(span,wire,2.1)
      line([[13,deck(13)],[401,deck(401)]],soot,7)
      for(const [x,y] of [[52,200],[218,194]]){
        line([[x-17,y],[x+12,y],[x+18,y-4]],soot,5)
        rect(x-12,y-9,17,8,soot);rect(x-9,y-14,4,6,soot)
        rect(x-9,y-8,11,2,cream)
      }
      rect(12,226,392,2,'#b8623a')
      text('LOWER EAST SIDE',31,270,39,cream,'bold serif',355)
      text('WILLIAMSBURG BRIDGE    •    NEW YORK CITY',65,293,13,'#e9ac68','bold sans-serif',290)
    })
    cell('tides',224,316,254,196,'#decea5',()=>{
      const blue='#375b63',red='#a13b2e'
      rect(6,6,242,24,blue)
      text('EAST RIVER   /   PIER 36',16,24,17,'#f1deb5')
      for(let j=0;j<7;j++){
        const x=8+34*j
        text(['MON','TUE','WED','THU','FRI','SAT','SUN'][j],x+2,46,11,blue)
        for(let i=0;i<4;i++){
          rect(x,54+22*i,32,20,'#c8b890')
          const shift=296+48*j+371*i
          const hour=Math.floor(shift/60)%24,min=String(shift%60).padStart(2,'0')
          text(hour+':'+min,x+2,68+22*i,10,i%2?blue:red,'bold monospace',28)
        }
      }
      c.beginPath();c.ellipse(58,85,18,12,.17,0,PI*2);c.lineWidth=2;c.strokeStyle=red;c.stroke()
      text('Low tide at noon',14,164,22,blue,'italic serif')
      text('Luz — pack the seeds!',36,185,17,red,'italic serif')
    })
    cell('recipe',478,316,162,196,'#e2cda0',()=>{
      for(let j=0;j<10;j++)rect(9,21+18*j,144,1,'#776b585e')
      text('Sopa de arroz',11,38,22,'#9d4528','italic serif',140)
      for(const [i,line] of ['1 cup of rice','3 Roma tomatoes','4 cups of stock','1 small onion','garlic and salt'].entries()){
        text(line,16,74+18*i,16,'#343e42','italic serif',127)
      }
      text('Abuela Vega',46,181,17,'#924125','italic serif')
    })
    cell('evac',640,0,384,253,'#ebddb9',()=>{
      rect(0,0,384,61,'#3e5751')
      text('127 ORCHARD  •  MUTUAL AID',17,41,26,'#f6e8c0','bold sans-serif',350)
      text('RADIO CHECK',17,117,50,'#2d3432','bold sans-serif',345)
      text('Channel 4    /    6 PM',20,169,36,'#a4311c','bold sans-serif',345)
      text('Leave batteries with Rosa in 1B',20,216,25,'#2f353a','italic serif',340)
    })
    cell('lease',640,253,202,82,'#2f403b',()=>{
      text('1A     •     VEGA',33,104,74,'#debf7a','bold serif',318)
    },384,155)
    cell('fuse',640,335,202,56,'#c9a035',()=>{
      text('BACKUP POWER  /  24 V',15,68,35,'#221c13','bold sans-serif',349)
    },384,104)
    const names=['Rosa D.','Chen','RIVERA','Levine','Klein','Choi','L. Ramos',
                 'Cohen','Jones','Osei','L. Wu','Patel','Ríos','Anders']
    for(const [i,name] of names.entries()){
      const unit=(1+Math.floor((i+1)/5))+'ABCDE'[(i+1)%5]
      cell('mail'+i,842+i%2*91,253+37*Math.floor(i/2),91,37,i%3?'#cbb691':'#decca5',()=>{
        rect(4,4,23,29,i%3?'#72412e':'#354341')
        text(unit,6,24,14,'#eddfaa','bold serif',19)
        text(name,30,24,16,'#30261f',i%3?'bold serif':'italic serif',54)
        if(i===7||i===12)line([[33,26],[84,12]],'#7f3a22',2)
      })
    }
    // The lending register was made from the reverse of an old cutting card.
    cell('ledger',640,391,202,121,'#d8c7a4',()=>{
      text('ORCHARD BOOK SHARE',9,20,14,'#833823','bold sans-serif',183)
      for(let i=0;i<5;i++)rect(7,27+20*i,188,1,'#8a6658')
      for(const [i,t] of ['1A   /   Rain Barrels','2C   /   Cell Testing','3D   /   The Last Ferry'].entries())
        text(t,11,42+20*i,14,'#3f403b','italic serif',178)
      line([[12,41],[141,34]],'#963f28',1.5)
    })
    for(let i=0;i<2;i++)cell('seed'+i,104*i,512,104,128,'#ddcc97',()=>{
      const col=i?'#415d39':'#a54421'
      rect(6,6,92,25,col)
      text('ORCHARD',12,24,15,'#eedeb7')
      for(let j=0;j<5;j++){
        c.fillStyle=i?(j%2?'#38512a':'#678042'):(j%2?'#b54820':'#d25c26')
        c.beginPath();c.ellipse(51+18*sin(j*2.4),65+16*cos(j*2.4),i?9:17,i?23:16,j*2.4,0,2*PI);c.fill()
      }
      text(i?'Basil':'Roma',18,114,21,col,'bold serif')
    })
    cell('luggage',208,512,304,128,'#e5c57c',()=>{
      rect(9,9,286,41,'#903927')
      text('PIER 36     /     VEGA',23,39,25,'#f4deb4')
      text('127 Orchard',24,98,42,'#263f40','italic serif')
    })
    cell('check',512,512,512,128,'#d7c59b',()=>{
      text('6 PM    /    RADIO CHECKS',17,37,26,'#414540')
      line([[14,47],[500,47]],'#85482d')
      text('1A — 1B — Deli — Mercer — Tanks',18,91,34,'#263448','italic serif',481)
      for(let i=0;i<3;i++)line([[31+i*79,81],[42+i*79,95],[67+i*79,62]],'#a63121',5)
    })
  },{roughness:.74})
}
function print(k,id,x,y,z,w,h,ry=0,rz=0,rx=0){
  paper??=printShop(k)
  const [u,v,a,b]=frames[id],g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(u+a*uv.getX(i))/1024,1-(v+b*(1-uv.getY(i)))/sheetHeight)
  k.mesh(g,x,y,z,white,paper,rx,ry,rz)
}

// Each oak strip has its own end cuts and grain origin. A continuous
// subfloor carries the collision surface and shows through the gaps.
export function oakFloor(k){
  const colors=[0xb78c68,0x966d4e,0xc69b75,0xc09874,0xa37756,0xc0976c,0xad8365,0xb18663]
  // Paint the cut ends and the dull, salt-darkened edge under the sash
  // into the four existing vertices. Offset each strip independently to
  // break the diagonal knots of a repeating run of fixed-length boards.
  const plank=new T.PlaneGeometry(),{position:p,uv}=plank.attributes
  const tint=new T.BufferAttribute(new Float32Array(12),3)
  plank.setAttribute('color',tint)
  let seed=281
  const cut=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const width=11.46/81
  for(let i=0;i<81;i++){
    let a=-10.71
    for(let j=0;a<-.021;j++){
      const length=j===0?.43+2.47*cut():2.15+1.14*cut()
      const b=a+length>-.27?-.02:a+length
      if(b-a>.006){
        const x=-5.73+(i+.5)*width
        const patch=i>=4&&i<9&&b> -1.13
        const stain=patch?(i%2?0x906642:0xaf8358):colors[Math.floor(cut()*colors.length)]
        const w=width-.00115-.00065*cut(),h=b-a-.0016-.0012*cut()
        const u=cut(),v=cut(),grain=(cut()<.5?1:-1)/(1.67+.49*cut())
        for(let t=0;t<4;t++){
          const X=t&1?w/2:-w/2,Z=t<2?h/2:-h/2
          p.setXYZ(t,X,Z,0)
          uv.setXY(t,u+Z*grain,v+X*.63)
          const end=t<2?a:b,wet=end>-.25?.28+cut()*.3:0
          const patina=1.07-.2*cut()-.13*Number(end< -10.5)
          tint.setXYZ(t,patina-.91*wet,patina-.83*wet,patina-.52*wet)
        }
        k.mesh(plank,x,1.001,(a+b)/2,stain,'walnut',-PI/2)
        if(patch||b> -1.7&&i%3===0){
          const fastener=patch?0x373332:0x544231
          for(const s of [-1,1])k.plane(x+s*.039,1.0017,b-.032,.01,.01,fastener,'metal',-PI/2,0,i*.91)
        }
      }
      a=b
    }
  }
}

// A cut and hung panel with gathered pleats. The hem hangs unevenly
// and deep folds darken on both sides of the window.
export function drape(k,x,top,z,width,height,side,color,seed){
  // Pleats need higher sampling across the width than along the fall.
  const cols=31,rows=6
  const g=new T.PlaneGeometry(1,1,cols,rows),{position:p,uv}=g.attributes
  const shades=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),t=1-v
    const a=10*PI*u+seed+.51*sin(3.1*t+u*2.55+seed)+t*.72+.21*sin(13*u)
    const fold=cos(a)
    const draw=.065*sin(t*3.12)*(1-u)
    const b=(u-.5)*width*(1+t*.085)
    p.setXYZ(i,b+side*draw,-t*height+.019*sin(3*u+seed)*t+.023*fold*t*t,.042*fold+.016*t*sin(5*u+seed))
    const edge=Math.min(i%(cols+1),cols-i%(cols+1))
    const l=(.78+.218*fold)*(v<.02||v>.98?.73:1)*(1-.31*t**6)
    const border=edge===1||edge===3
    shades.push(l*(border?.48:1),l*(border?.33:1),l*(border?.28:1))
    uv.setXY(i,u*width/.53,v*height/.53)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  g.computeVertexNormals()
  k.mesh(g,x,top,z,color,'cloth',0,PI)
  // A second skin faces the street, separated by the thickness of the fabric.
  if(z> -1){
    const a=g.index.array
    for(let j=0;j<a.length;j+=3){const b=a[j];a[j]=a[j+1];a[j+1]=b}
    g.computeVertexNormals()
    k.mesh(g,x,top,z+.003,color,'cloth',0,PI)
  }
  for(let j=0;j<5;j++){
    const xx=x+width*(j*.2-.4)
    k.cyl(xx,top+.01,z,.021,.014,brass,'metal',7,0,0,PI/2)
    k.box(xx,top-.025,z,.019,.09,.012,color,'cloth')
  }
}

// Heating risers run down the stairwell and along the old chimney breast.
// All pipe clips tie into battens, and the vent return ends above the door.
export function houseWorks(k,shade,cracks){
  const {box,cyl,rod,plane,at}=k
  // Cased baseboards, picture rails and cornice returns on internal walls.
  function wallRun(x,z,angle,length){
    at(x,0,z,angle,()=>{
      for(const [y,h,d,c] of [[1.083,.166,.035,0x574331],[1.181,.031,.047,oak],[1.206,.019,.029,0x7b5c43],[3.673,.071,.036,0x866345],[4.704,.126,.052,0x9c8566],[4.76,.084,.084,ivory]]){
        box(0,y,d*.5,length,h,d,c,'walnut')
      }
      plane(0,1.399,.008,length,.69,white,shade,0,0,PI)
      plane(0,4.429,.009,length,.69,white,shade)
      plane(0,1.715,.014,length,1.16,0xc2b197,cracks)
    })
  }
  for(const a of [[-3.619,-1.29,-PI/2,2.48],[-3.619,-7.14,-PI/2,7.04],[-3.481,-1.29,PI/2,2.48],[-3.481,-7.14,PI/2,7.04],
    [1.441,-8.417,-PI/2,4.58],[1.563,-8.417,PI/2,4.58],[4.484,-6.097,0,2.472],[3.62,-10.71,0,4.08]])wallRun(...a)
  // Pressed tins in the sitting room, patched with scraps of plasterboard.
  // Four deep beams span across the width of the original two parlours.
  for(const z of [-.441,-2.093,-5.763,-9.318]){
    box(1.112,4.72,z,9.189,.166,.115,0x6b4b37,'walnut')
    box(1.112,4.631,z,9.189,.029,.146,0x8b6449,'walnut')
    for(let x of [-3.397,5.57]){
      box(x,4.549,z,.168,.163,.14,oak,'walnut')
      box(x,4.463,z,.194,.039,.177,0x695036,'walnut')
    }
  }
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
    const x=-2.986+1.015*i,z=-.552-.984*j
    if(i===2&&j===3){
      box(x,4.794,z,1.012,.02,.981,ink,'iron')
      for(let a of [-.32,-.06,.29])box(x+a,4.762,z,.12,.062,.988,oak,'walnut')
      box(x,4.704,z-.323,1.009,.036,.324,0x795e45,'plaster',-.27)
    }else{
      const tint=(i===8&&j<3)||i===3&&j===4?0x8d765c:0xc5ac8d
      if(Math.abs(i-2)+Math.abs(j-3)===1)box(x,4.781,z,1.008,.043,.979,tint,'plaster')
      else plane(x,4.7595,z,1.008,.979,tint,'plaster',PI/2)
    }
  }
  for(let x of [-3.442,-.427,2.618,5.641])box(x,4.742,-3.038,.052,.05,5.929,0x8a7256,'walnut')
  for(let x of [-.41,4.68])plane(x,4.75,-1.727,1.75,2.5,0xab9770,cracks,PI/2)
  // Two-feed steam riser with threaded couplings, lagging and drain valves.
  const xs=[-5.419,-5.265]
  for(let i=0;i<2;i++){
    const x=xs[i],color=i===0?0x794736:0xa0937b
    cyl(x,4.364,-5.494,.047,10.187,color,i?'metal':'iron',8,PI/2)
    for(let z of [-.737,-2.72,-4.11,-7.519,-9.009,-10.477]){
      cyl(x,4.364,z,.063,.117,tin,'metal',8,PI/2)
      cyl(x,4.364,z+.041,.066,.024,iron,'iron',8,PI/2)
    }
    rod([x,4.364,-10.576],[xs[i],4.364,-10.61],.062,brass,'metal')
    cyl(x,4.364,-10.611,.069,.122,iron,'iron')
    cyl(x,2.703,-.414,.046,3.39,color,'iron')
    for(const y of [1.089,1.96,3.57,4.331])cyl(x,y,-.414,.061,.094,tin,'metal')
  }
  for(const z of [-1.74,-5.142,-8.18,-10.158]){
    box(-5.33,4.302,z,.382,.033,.068,tin,'metal')
    for(let x of [-5.509,-5.153])cyl(x,4.548,z,.011,.516,iron,'metal',5)
  }
  // Service loops to the junctions over the hall sconces.
  cyl(-5.613,4.678,-5.365,.026,10.49,tin,'metal',7,PI/2)
  for(let z of [-1.19,-4.687,-8.582]){
    box(-5.621,4.667,z,.191,.159,.225,0x756758,'metal')
    box(-5.55,3.154,z,.254,.211,.184,0x6e5c4c,'iron')
    box(-5.414,3.154,z,.022,.198,.167,tin,'metal')
    for(let y of [3.088,3.216])cyl(-5.395,y,z,.011,.017,iron,'metal',6,0,0,PI/2)
  }
  // Kitchen exhaust sleeve, vent grille and flexible inspection cover.
  box(-2.655,4.232,-10.493,.49,1.097,.334,tin,'metal')
  for(let y of [3.768,4.267,4.63])box(-2.655,y,-10.493,.521,.043,.369,iron,'metal')
  box(-2.655,4.182,-10.32,.38,.247,.033,0x37332d,'iron')
  for(let i=0;i<7;i++)box(-2.655,4.096+.03*i,-10.285,.344,.021,.064,0xb7a58b,'metal',-.311)
  for(let i=0;i<12;i++)box(-3.016+i*.065,2.859,-10.403,.031,.041,.475,iron,'metal')
  box(-2.631,2.949,-10.064,.212,.065,.037,ink,'metal')
  for(let i=0;i<4;i++)box(-2.705+.049*i,2.95,-10.04,.032,.033,.013,i===0?0x9b4225:ivory,'metal')
  for(let x of [-3.435,1.305]){
    cyl(x,3.08,-10.57,.037,3.438,0x73654c,'iron')
    for(const y of [2.548,3.964,4.604]){
      cyl(x,y,-10.57,.054,.064,tin,'metal')
      box(x,y,-10.645,.084,.041,.116,iron,'metal')
    }
  }
  // Distribution board beside the mailboxes, raised after the surge.
  at(-5.682,0,-4.755,PI/2,()=>{
    for(const x of [-.19,-.073,.105]){
      cyl(x,3.865,.065,.017,1.861,tin,'metal')
      for(const y of [3.215,4.223])box(x,y,.04,.057,.032,.12,brass,'metal')
    }
    box(0,2.618,.077,.625,.802,.168,0x717160,'metal')
    box(0,2.618,.168,.57,.742,.027,iron,'iron')
    box(.128,2.614,.196,.242,.69,.033,0xa49a81,'metal')
    for(let i=0;i<8;i++){
      box(-.12,2.353+i*.075,.198,.186,.066,.052,0x302f29,'metal')
      box(i===6?-.157:-.115,2.353+i*.075,.231,.056,.035,.027,i===6?0x963622:0x968465,'metal')
      box(.122,2.353+i*.075,.217,.139,.036,.012,0xddc590,'cloth')
    }
    print(k,'fuse',.125,2.896,.234,.23,.063)
    print(k,'evac',.55,2.661,.014,.387,.255,0,-.032)
    box(.542,2.783,.02,.083,.032,.002,0xad9159,'cloth')
  })
  // Replacement cards on the narrow brass slots. The existing 1A tag
  // stays in the same place as the Vega family nameplate and brass lock.
  at(-5.528,0,-2.86,PI/2,()=>{
    for(let i=0;i<14;i++){
      const x=-.644+(i+1)%5*.312,y=2.443-Math.floor((i+1)/5)*.33
      box(x,y,.142,.119,.041,.01,0x8c7249,'metal')
      print(k,'mail'+i,x,y,.1475,.11,.038,0,.019*sin(i*3))
    }
  })
  // Original brass nameplate above the apartment entrance.
  at(-3.62,0,-3.058,-PI/2,()=>{
    box(0,3.455,.022,.343,.131,.024,0x485048,'metal')
    print(k,'lease',0,3.455,.038,.327,.122)
  })
}

// A dented battery set, tuned to the frequency on the hall notice. The
// aerial pivots on the rear and the finger wheel sits proud of the dial.
function broadcast(k){
  const {box,cyl,rod,shadow}=k
  shadow(0,0,0,.481,.223,.66)
  for(let x of [-.13,.13])box(x,.012,0,.048,.024,.114,ink,'metal')
  box(0,.12,0,.372,.213,.123,0x302d24,'metal')
  box(0,.12,.061,.352,.19,.015,0x96714a,'metal')
  box(-.064,.116,.073,.192,.148,.012,ink,'metal')
  for(let i=0;i<17;i++)box(-.151+i*.011,.116,.082,.005,.151,.008,0x5a5042,'metal')
  print(k,'shortwave',.104,.17,.07,.123,.035)
  for(let x of [.079,.135]){
    cyl(x,.097,.081,.026,.023,iron,'metal',10,PI/2)
    cyl(x,.097,.093,.021,.009,tin,'metal',10,PI/2)
    box(x+.006,.108,.099,.004,.013,.003,ink,'metal',0,0,-.49)
  }
  box(.104,.049,.071,.1,.009,.006,0xb6ad84,'metal')
  for(let i=0;i<5;i++)box(-.142+.034*i,.23,.017,.022,.014,.036,i===3?0x9d3925:0xccb387,'metal')
  for(let x of [-.15,.15])box(x,.259,-.024,.015,.094,.02,iron,'metal')
  box(0,.302,-.024,.315,.017,.021,0x584b3d,'metal')
  cyl(.164,.229,-.044,.014,.04,tin,'metal')
  const p=t=>[.164+t*.211,.24+t*.41,-.044-t*.091]
  rod(p(0),p(.55),.0052,tin,'metal');rod(p(.55),p(1),.0034,ivory,'metal')
  k.ball(...p(1),.007,.007,.007,brass,'metal',6)
  for(let i=0;i<2;i++){
    const z=.215+.023*i
    cyl(.234,.009,z,.009,.057,0x202229,'metal',7,0,0,PI/2)
    cyl(.213,.009,z,.0095,.017,0xc89039,'metal',7,0,0,PI/2)
  }
}

// A hanging towel or quilt follows its supporting surface to the edge,
// then gathers toward the floor. UVs follow arc length around the fold.
function throwOver(k,x,y,z,width,run,drop,color){
  const g=new T.PlaneGeometry(1,1,20,12)
  const {position:p,uv}=g.attributes,colors=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i),r=Math.max(0,(v-.5)*2)
    const t=Math.min(1,v*2),fold=sin(u*22+v*2)+.28*sin(u*34+v)
    const d=r*.031*fold
    p.setXYZ(i,width*(u-.5)+d*.57,.011*fold*(1-t)-drop*r+.016*sin(12*u)*r,
      run*t+.022*r+d+.01*sin(t*PI))
    uv.setXY(i,u*width*2.9,(run*t+drop*r)*2.9)
    // A pair of rust borders and indigo checks on the heirloom quilt.
    const stripe=i%21===2||i%21===18||v>.91&&v<.96
    const check=width>.5?Number(i%21%4===0)+Number(Math.floor(i/21)%4===1):0
    const c=(1-.17*r)*(.81+.13*fold)
    colors.push(c*(stripe?1:1-.43*check),c*(stripe?.32:1-.29*check),c*(stripe?.16:1-.14*check))
  }
  g.computeVertexNormals()
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  k.mesh(g,x,y,z,color,'cloth')
}

function sprout(k,x,y,z,r,seed){
  const {cyl,rod,plane}=k
  const h=1.42*r
  cyl(x,y+h*.5,z,r*.72,h,0xa46443,'plaster',11,0,0,0,r)
  cyl(x,y+h*.94,z,1.05*r,h*.178,0xb97d59,'plaster',11)
  cyl(x,y+h*1.04,z,r*.917,.009,0x392519,'iron',11)
  for(let i=0;i<5;i++){
    const a=seed+i*2.346,X=x+r*cos(a)*.956,Z=z+r*sin(a)*.824
    const Y=y+h*(1.6+1.46*Math.abs(cos(3*a)))
    rod([x,y+h,z],[X,Y,Z],.005,0x49532b,'plain',4)
    for(let d of [.4,.61,.97]){
      const q=a+7*d
      plane(x+(X-x)*d+.032*cos(q),y+h+(Y-y-h)*d+.037,z+(Z-z)*d+.032*sin(q),r*.71,r*1.49,
        i===2?0xc89851:0x95a13b,'leaf',sin(a),q,1.14*sin(q))
    }
  }
  k.shadow(x,y,z,3.2*r,3*r,.66)
}

// The family left breakfast on the table when the water rose. The
// blue-rimmed enamel bowls sit on woven mats opposite the ladder notice.
function breakfast(k){
  const {box,rod,at,shadow,cyl,mesh}=k
  const dish=new T.LatheGeometry([[0,0],[.052,0],[.089,.036],[.106,.069],[.107,.074],
    [.102,.075],[.099,.067],[.081,.036],[.049,.008],[0,.008]].map(p=>new T.Vector2(...p)),16)
  const band=new T.TorusGeometry(.105,.0032,4,18)
  for(const [x,z,turn] of [[-1.176,-7.451,.128],[-.778,-7.922,PI+.03]]){
    at(x,1.815,z,turn,()=>{
      box(0,.002,0,.353,.004,.28,0x8e713e,'cloth')
      for(let s of [-1,1])for(let d of [.101,.117]){
        box(0,.004,s*d,.354,.002,.008,s<0?0x7c3c21:0x714532,'cloth')
      }
      shadow(-.02,.005,0,.288,.288,.66)
      mesh(dish,-.02,.004,0,0xe3d6b3,'metal')
      mesh(band,-.02,.076,0,0x325974,'metal',PI/2)
      rod([.112,.009,-.116],[.131,.01,.044],.005,tin,'metal')
      k.ball(.134,.012,.071,.016,.005,.033,tin,'metal',8)
      for(let i=0;i<12;i++){
        let d=.03+.019*sin(2*i)
        k.plane(-.02+d*sin(3*i),.013,d*cos(3*i),.004,.012,0x986438,'cloth',-PI/2,0,i)
      }
    })
  }
  // Carafe with an insulated jacket, recessed screw cap and flat handle.
  k.serving('coffee',()=>{
    at(-2.047,1.815,-7.474,.2,()=>{
      cyl(0,.159,0,.079,.317,0x44695b,'metal',14)
      for(let y of [.017,.28,.312])cyl(0,y,0,.081,.021,tin,'metal',16)
      cyl(0,.343,0,.077,.048,0x4a4b41,'plain',16,0,0,0,.052)
      cyl(0,.407,0,.052,.084,0x9d352a,'metal',14)
      cyl(0,.447,0,.051,.01,0xa39b86,'metal',14)
      for(let h of [.084,.233])box(.093,h,0,.054,.024,.022,iron,'metal')
      box(.121,.158,0,.022,.168,.024,iron,'metal')
      shadow(0,0,0,.241,.241,.66)
    })
  },'Coffee from the flask')

}

// A WPA-era bridge print. The original double moulding hangs on two
// picture hooks. The velvet cord meets the rail just above the mat.
function familyPrints(k){
  const {box,beam,plane,at}=k
  const x=4.276,y=2.952
  at(x,y,-6.096,0,()=>{
    const w=1.276,h=.996
    box(0,0,.024,w,h,.048,0x543728,'walnut')
    plane(0,0,.049,w-.055,h-.055,0xc79e62,'metal')
    plane(0,0,.05,w-.079,h-.079,0xe3d3af,'cloth')
    print(k,'bridge',0,0,.051,1.102,.837)
    for(const s of [-1,1]){
      box(s*(w-.035)/2,0,.053,.035,h,.021,0x80533a,'walnut')
      box(0,s*(h-.035)/2,.053,w-.07,.035,.021,0x704732,'walnut')
      beam([s*.538,.498,.02],[s*.327,.72,.045],.006,.006,iron,'metal')
      box(s*.327,.726,.032,.022,.065,.03,brass,'metal')
    }
  })
  // The departure time on Tuesday is circled beside the packed trunk.
  at(5.693,2.369,-8.381,-PI/2,()=>{
    box(0,0,.019,.446,.342,.025,0x715032,'walnut')
    print(k,'tides',0,0,.033,.411,.313,0,.016)
    box(0,.169,.043,.139,.051,.018,0x948366,'metal')
    box(0,.184,.045,.055,.046,.024,0x4a3a2a,'metal')
    plane(0,.183,.058,.012,.012,brass,'metal')
  })
  // The family recipe hangs beside the sink, below the spare jars.
  print(k,'recipe',-.34,2.523,-10.677,.204,.248,0,.043)
  box(-.35,2.633,-10.674,.074,.025,.004,0xb19569,'cloth',0,0,-.085)
}

export function household(k,shade){
  familyPrints(k)
  const {box,rod,cyl,shadow,at,plane}=k
  breakfast(k)
  at(2.322,1.466,-3.235,.122,()=>broadcast(k))
  // The book return list rests askew on the last clothbound volume.
  print(k,'ledger',3.17,1.5785,-3.094,.169,.104,0,.19,-PI/2)
  // A strip torn from the kitchen pad lists the neighbors on the net.
  at(2.828,1.466,-3.318,.041,()=>{
    box(0,.001,0,.314,.002,.079,ivory,'cloth')
    print(k,'check',0,.0023,0,.314,.079,0,0,-PI/2)
  })
  // A child's drawing, the last day the family crossed off, and two
  // enamel magnets. The marks are deliberately below adult eye level.
  print(k,'rooftop',.467,1.478,-9.615,.37,.385,0,.074)
  for(const x of [.347,.595])cyl(x,1.646+(x-.473)*.074,-9.608,.021,.022,x>.45?0x344e65:0x954522,'metal',8,PI/2)
  at(1.439,0,-8.337,-PI/2,()=>{
    box(0,2.67,.014,.483,.515,.026,0xb69c77,'cloth')
    print(k,'october',0,2.665,.032,.48,.495)
    box(0,2.921,.031,.492,.031,.013,iron,'metal')
    cyl(0,2.921,.044,.009,.015,tin,'metal',6,PI/2)
    plane(0,2.46,.008,.56,.531,white,shade)
    // Notches at the doorway measuring two children over four years.
    for(let i=0;i<8;i++){
      const y=1.858+i*.082
      box(-1.993,y,.005,.093+(i%3)*.033,.006,.01,i%2?0x225271:0xa93b2e,'plain',0,0,.04*sin(i))
    }
  })
  // Window plant nursery made from the remnants of an old sewing bench.
  const x=4.156
  box(x,1.808,-.552,1.379,.084,.523,oak,'walnut')
  box(x,1.751,-.787,1.357,.092,.034,0x7d4e34,'walnut')
  for(let s of [-1,1]){
    for(let z of [-.349,-.733])box(x+s*.569,1.39,z,.077,.777,.076,0x816041,'walnut')
    rod([x+s*.59,1.628,-.753],[x+s*.406,1.753,-.753],.019,0x77573b,'iron')
    sprout(k,x+s*.41,1.85,-.631,s<0?.122:.136,s*3.87)
  }
  box(x,1.212,-.59,1.25,.054,.057,0x745133,'walnut')
  k.wall(x,1.441,-.552,1.379,.886,.523)
  shadow(x,1.004,-.579,1.924,1.177,.66)
  sprout(k,x-.047,1.85,-.502,.154,.8)
  // The family saved two packets for the rooftop plot drawn by Luz.
  for(let i=0;i<2;i++){
    at(x+.249-i*.041,1.85,-.421+i*.021,i?.355:-.193,()=>{
      const y=.002+.004*i
      box(0,y,0,.086,.004,.114,ivory,'cloth')
      print(k,'seed'+i,0,y+.0023,0,.085,.111,0,0,-PI/2)
      box(0,y+.003,-.054,.087,.002,.01,0x9d7d53,'cloth')
    })
  }
  // Trowel with a pressed blade, tang, worn handle and spilled compost.
  at(x-.341,1.85,-.392,-.18,()=>{
    rod([-.159,.014,0],[-.043,.014,0],.013,oak,'walnut',8)
    rod([-.046,.014,0],[.042,.005,0],.005,tin,'metal',6)
    const blade=new T.PlaneGeometry(.113,.075,2,2),p=blade.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)
      p.setXYZ(i,u,v*(u>.04?.14:1),.012*Math.abs(v/.0375))
    }
    blade.computeVertexNormals()
    k.mesh(blade,.077,.002,0,0x796b54,'iron',-PI/2)
    shadow(.004,0,0,.336,.087,.66)
    for(let i=0;i<23;i++){
      const s=.003+(i%4)*.0012
      plane(.079+sin(i*5)*.058,.0007,-.062+.03*sin(i*13),s,s,0x503524,'plain',-PI/2,0,i)
    }
  })
  // Ready to wash up, a towel hanging from the sink rail.
  for(let j=0;j<4;j++){
    const y=1.986+j*.019
    cyl(-1.761,y,-10.028,.127,.023,j%2?0x90a99a:0xdec499,'metal',14,0,0,0,.159)
    cyl(-1.761,y+.012,-10.028,.127,.004,0xa8a58b,'cloth',14)
  }
  shadow(-1.761,1.974,-10.028,.417,.42,.66)
  box(-.916,1.806,-9.764,.42,.029,.028,tin,'metal')
  for(let s of [-1,1])rod([-.916+s*.194,1.806,-9.858],[-.916+s*.194,1.806,-9.764],.013,tin,'metal')
  throwOver(k,-.945,1.829,-9.827,.29,.106,.46,0xb5b7a2)
  // A travel trunk on the dry side of the bed, bound and ready to move.
  at(5.301,1,-8.132,-PI/2,()=>{
    box(0,.189,0,.798,.36,.465,0x634132,'walnut')
    box(0,.369,0,.806,.061,.472,0x765141,'cloth')
    box(0,.326,.236,.796,.027,.014,0x322b23,'metal')
    for(let s of [-1,1]){
      box(.244*s,.202,.245,.057,.398,.019,0x583828,'cloth')
      box(.244*s,.406,0,.057,.014,.502,0x563523,'cloth')
      box(.244*s,.247,.26,.068,.074,.011,brass,'metal')
      box(.244*s,.247,.268,.043,.046,.005,iron,'metal')
      for(let h of [.038,.365])box(.375*s,h,.243,.06,.057,.013,tin,'iron')
      rod([s*.092,.301,.253],[s*.093,.271,.298],.012,tin,'metal')
    }
    box(0,.268,.298,.192,.028,.026,iron,'walnut')
    box(0,.142,.235,.261,.105,.009,ivory,'cloth',0,0,-.057)
    print(k,'luggage',0,.142,.24,.257,.101,0,-.057)
    k.wall(0,.207,0,.798,.414,.495)
    shadow(0,.003,0,1.169,.767,.66)
  })
  // A small crate of bottled water stands under the kitchen table.
  for(const z of [-8.038,-7.684])box(-.893,1.131,z,.515,.212,.026,oak,'walnut')
  for(const x of [-1.151,-.635])box(x,1.131,-7.861,.026,.212,.368,oak,'walnut')
  box(-.893,1.026,-7.861,.568,.039,.398,oak,'walnut')
  for(let i=0;i<6;i++){
    const X=-1.059+i%3*.158,Z=-7.94+.15*Math.floor(i/3)
    k.serving('water',()=>{
      cyl(X,1.176,Z,.058,.26,0x819891,'glass')
      cyl(X,1.331,Z,.058,.06,0x8c9f97,'metal',8,0,0,0,.022)
      cyl(X,1.37,Z,.024,.028,0x517688,'metal')
      cyl(X,1.25,Z,.059,.065,0x406882,'cloth')
    },'Bottled water')
  }
}
