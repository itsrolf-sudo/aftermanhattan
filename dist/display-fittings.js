import * as T from 'three'
import {orchard} from './bakery.js'
import {item} from './goods.js'
import {food} from './food.js'
// Shop fixtures live in the existing 2.5 m deep bays. They inherit view,
// shadow and depth selection from the tenement batches. Measurements local
// to the centre of each pane bank, sill at the supplied base height.
const steel=0xdacfb8,coal=0x282520,rust=0x8a462f,oak=0xa0764f,half=Math.PI/2

export function sliceShop(k,x,base,print){
  const {box,cyl,beam,plane}=k
  k.at(x,base+.235,-.224,0,()=>{
    // A shallow stainless service fridge under a cracked sneeze shield.
    box(0,-.118,-.089,3.101,.229,.62,0x8c8273,'iron')
    box(0,0,-.084,3.11,.035,.683,steel,'metal')
    for(const side of [-1,1]){
      box(side*.767,-.123,.23,1.517,.202,.025,0xd5cab2,'metal')
      print('vent',side*1.064,-.12,.245,.636,.157)
      box(side*.48,-.091,.265,.167,.021,.045,coal,'metal')
    }
    const left=-.832,right=.326
    for(const u of [left,right]){
      box(u,.241,.234,.019,.448,.024,steel,'metal')
      box(u,.244,-.292,.017,.455,.021,steel,'metal')
      box(u,.47,-.026,.022,.022,.56,steel,'metal')
      plane(u,.24,-.026,.515,.426,0xffffff,k.glazing('shop'),0,half)
    }
    const m=(left+right)/2
    box(m,.467,.233,1.184,.047,.025,steel,'metal')
    box(m,.036,.234,1.149,.025,.021,0xa79a75,'iron')
    plane(m,.232,.226,1.155,.431,0xffffff,k.glazing('shop'))
    plane(m,.466,-.026,1.143,.502,0xffffff,k.glazing('shop'),-half)
    for(const X of [-.555,.029]){
      cyl(X,.032,-.034,.227,.029,0x8c8069,'metal',22)
      cyl(X,.049,-.034,.215,.006,0x594033,'iron',22)
      cyl(X,.053,-.034,.162,.005,0x987457,'iron',18)
    }
    orchard(k)
    // The blade rests on the exposed half of the slice tray.
    cyl(.007,.058,-.122,.074,.005,steel,'metal',3,0,-.976)
    beam([.04,.061,-.122],[.113,.073,-.122],.022,.009,steel,'metal')
    beam([.108,.073,-.122],[.253,.073,-.122],.024,.018,0x542a18,'wood')
    for(const x of [.137,.217])cyl(x,.083,-.122,.004,.003,steel,'metal',6)
    // Keep space clear between the metal case and the shutter jamb.
    k.at(-1.178,.0175,-.099,0,()=>{
      box(0,.274,-.197,.605,.548,.042,coal,'iron')
      for(const side of [-1,1])box(side*.288,.274,0,.028,.548,.399,steel,'metal')
      for(const j of [0,1,2]){
        const y=[.014,.277,.535][j]
        box(0,y,0,.549,.027,.395,0xa2a19a,'metal')
        if(j<2)for(let i=0;i<5;i++){
          if(j===0&&i===2)continue
          const drink=item(k,j?'bottle':'can',-.204+.102*i,y+.0135,.074,(i>>1)+j*3,.24*Math.sin(i*9+j))
          if(drink)drink.display=true
        }
      }
      plane(0,.27,.198,.55,.488,0xffffff,k.glazing('shop'))
      box(.227,.26,.216,.014,.18,.027,steel,'metal')
      print('vent',0,.079,.199,.531,.122)
    })
    // Two heavy paper sacks. Pinch in both gussets and crease the folded top.
    for(let i=0;i<2;i++)k.at(1.151+.232*i,.0175,-.108+.061*i,i?-.19:.113,()=>{
      const bag=new T.BoxGeometry(.205,.312,.167,3,5,2)
      const p=bag.attributes.position
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),b=p.getY(j),c=p.getZ(j),h=b/.312+.5
        p.setXYZ(j,a*(.95+.08*Math.sin(h*4)),b,c*(h>.99?.13:.94+.12*Math.cos(a*18+b*43)))
      }
      bag.computeVertexNormals()
      k.mesh(bag,0,.156,0,i?0xc49b69:0xd7b583,'cloth')
      box(0,.31,0,.181,.021,.025,0xcab68e,'cloth')
      print('flour',0,.145,.091,.152,.145)
    })
    item(k,'sauce',1.105,.0175,.118,0,.142)
    item(k,'sauce',1.2,.0175,.149,1,-.25)
    const beans=item(k,'tin',1.398,.0175,.135,2,-.16)
    if(beans)beans.display=true
    // Stock the pass between the case upright and the takeaway stack.
    // The prep counter at the back is beyond reach from the walkway.
    for(let i=0;i<3;i++){
      const can=item(k,'tin',.401,.0175,.155-.099*i,1+i,.27*i)
      if(can)can.display=true
    }
    for(let i=0;i<4;i++)cyl(-.611,.473+.014*i,-.006,.123,.014,i%2?0xc8bc9e:0xe2d4b8,'cloth',13)
    for(let j=0;j<5;j++){
      k.at(.724+.013*Math.cos(j),.046+j*.057,-.038,.051*Math.sin(j*3.7),()=>{
        box(0,-.005,0,.473,.047,.469,j===2?0xc19562:0xd8ad79,'cloth')
        box(0,.018,0,.482,.021,.478,0xecd4a8,'cloth')
        for(const s of [-1,1])plane(s*.166,-.006,.236,.028,.009,coal,'plain')
        print('tab',0,-.002,.241,.206,.034)
        for(const side of [-1,1])plane(side*.198,.017,.24,.076,.012,rust,'cloth')
        if(j===4)print('carton',0,.03,0,.47,.466,0,-half)
      })
    }
    // Refilled spice shakers on the carton stack.
    for(const s of [-1,1]){
      const u=.725+s*.066
      cyl(u,.36,-.069,.05,.115,s===1?0x852f1b:0xab956b,'metal',10)
      cyl(u,.426,-.069,.052,.02,steel,'metal',14)
      print(s===1?'pepper':'garlic',u,.356,-.018,.061,.056)
      for(let j=0;j<7;j++)k.plane(u+.028*Math.sin(j*2.69),.437,-.069+.026*Math.cos(j*2.69),.006,.006,coal,'metal',-half,0,j)
    }
  })
  const oven=x+.671
  // A chipped white enamel menu and two stacked deck ovens. The cracked
  // lower handle hangs from the left hinge with a missing right standoff.
  box(x-.779,2.866,-2.331,1.373,.618,.058,oak,'wood')
  print('menu',x-.779,2.866,-2.298,1.318,.554)
  box(oven,2.836,-2.035,1.345,.197,.733,0x958472,'metal')
  print('vent',oven,2.847,-1.666,1.269,.13)
  box(oven,3.214,-2.052,.638,.56,.528,0x9e907c,'iron')
  for(let j=0;j<2;j++){
    const y=2.135+j*.388
    box(oven,y,-1.951,1.24,.388,.811,j?0xb5a68a:0x948775,'metal')
    box(oven-.104,y,-1.541,.997,.266,.038,coal,'iron')
    box(oven-.104,y,-1.508,.933,.204,.032,0x665449,'metal')
    box(oven-.104,y+.034,-1.489,.867,.084,.011,0x34261e,'iron')
    box(oven-.463,y+.05,-1.45,.041,.08,.079,coal,'metal')
    if(j)box(oven+.249,y+.05,-1.45,.041,.08,.079,coal,'metal')
    beam([oven-.515,y+.054,-1.414],[oven+.315,y+(j?.054:-.029),-1.414],.043,.05,j?oak:0x513e30,'wood')
    box(oven+.497,y,-1.542,.192,.345,.036,coal,'metal')
    for(const s of [-1,1]){
      print('dial',oven+.495,y+s*.078,-1.522,.156,.156)
      cyl(oven+.495,y+s*.078,-1.499,.041,.048,0xb8a582,'metal',10,half)
      box(oven+.495,y+s*.078,-1.472,.015,.068,.012,coal,'metal',0,0,s*.663)
    }
    print('char',oven-.251+j*.346,y-.059,-1.485,.174,.243)
  }
  box(x-.732,2.237,-2.263,.923,.42,.125,0x74695e,'metal')
  print('grate',x-.732,2.228,-2.198,.833,.313)
  // Dough bench and an uncovered sauce well at the far end of the pass.
  k.at(x-.39,1.9405,-1.91,0,()=>{
    box(0,.015,0,.428,.03,.369,oak,'wood')
    cyl(.043,.104,-.049,.105,.148,0x908676,'metal',17,0,0,0,.119)
    cyl(.043,.18,-.049,.123,.006,steel,'metal',22)
    food(k,new T.CircleGeometry(.115,22),'sauce',.043,.184,-.049,0xe3cfbd,-half)
    beam([.091,.175,-.08],[.168,.371,-.125],.016,.018,oak,'wood')
    cyl(-.072,.068,.114,.038,.19,0xbf8756,'wood',12,0,0,half)
    cyl(-.072,.068,.114,.015,.288,0x74412b,'wood',9,0,0,half)
  })
  // A bundled order pad rests on the cooler. Pizza peel on a wall hook.
  box(x-.784,1.975,-1.747,.332,.068,.176,0xd6b781,'cloth',0,.061)
  box(x-.724,2.013,-1.747,.057,.011,.187,rust,'cloth',0,.061)
  box(x-.083,2.572,-1.986,.235,.31,.012,steel,'metal',0,0,.062)
  box(x-.073,2.182,-1.988,.03,.476,.025,oak,'wood',0,0,.025)
  box(x-.091,2.671,-2.144,.028,.029,.392,0x745c44,'iron')
  // Original vinyl stool tucked in by the service entrance.
  const X=x-1.211
  cyl(X,1.037,-1.153,.201,.074,0x625244,'metal',10)
  cyl(X,1.326,-1.153,.052,.512,steel,'metal',8)
  cyl(X,1.592,-1.153,.203,.033,steel,'metal',15)
  cyl(X,1.646,-1.153,.196,.08,0x94382c,'metal',15,0,0,0,.182)
}

// A striped terry towel bears against the front rim of the folding
// basket. The free end falls forward under its own weight.
function terry(k,x,y){
  const path=[[-.184,.24],[-.065,.245],[-.033,.251],[-.019,.23],[-.011,.112],
    [-.004,.061],[-.003,.05],[0,.043],[.003,.037],[.005,.021],[.005,.014]]
  const n=13,g=new T.PlaneGeometry(1,1,n,path.length-1),p=g.attributes.position,uv=g.attributes.uv
  const light=[]
  for(let i=0;i<p.count;i++){
    const j=Math.floor(i/(n+1)),u=uv.getX(i),[z,h]=path[j]
    const thread=Math.sin(17*u+.19*j)+.3*Math.sin(33*u-.3*j)
    const col=new T.Color([5,6,8,9].includes(j)?0xa13527:0xfbe2b0)
    col.multiplyScalar(.84+.154*thread)
    light.push(col.r,col.g,col.b)
    p.setXYZ(i,(u-.5)*.227+.017*j*.17,h+.005*thread+.011*(u-.5),z+(j<3?0:.012*thread))
    uv.setXY(i,u*.5,(h-z)*2)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(light,3));g.computeVertexNormals()
  k.mesh(g,x,y,0,0xffffff,'cloth')
}
// Turn an open steel lip around a recessed drum. LatheGeometry uses the
// y axis, rotated forward once per unit. The motor cabinet is stepped back,
// so the painted perforations are visible through real curved glass.
function lathe(segments,rows){
  return new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),segments)
}
export function spinCycle(k,x,base,print){
  const {cyl,box,mesh}=k
  const rim=lathe(24,[[.3,-.056],[.301,.002],[.284,.023],[.254,.026],[.244,.019]])
  const seal=lathe(24,[[.246,.018],[.22,.006],[.208,-.033],[.194,-.128]])
  const pane=new T.CircleGeometry(.218,24)
  pane.attributes.position.setZ(0,.021);pane.computeVertexNormals()
  const metal=[0xaeac9e,0xe0dbc7,0xd1cebb,0xc5c1b4]
  const y=base+.422
  for(let i=0;i<4;i++){
    const u=x+(i-1.5)*.831
    box(u,base+.458,-.437,.818,.916,.586,metal[i],'metal')
    box(u,base+.817,-.084,.818,.198,.154,0xa6a698,'metal')
    box(u,base+.063,-.084,.818,.126,.154,0x8b8276,'metal')
    for(const s of [-1,1])box(u+.355*s,y,-.084,.108,.601,.154,metal[i],'metal')
    // Flat front of the shell behind the projecting door. Four circular
    // sectors form the square cutout without a solid face behind the glass.
    const shell=new T.RingGeometry(.29,.301,24)
    const p=shell.attributes.position
    for(let n=25;n<50;n++){
      const v=.301/Math.max(Math.abs(p.getX(n)),Math.abs(p.getY(n)))
      p.setXY(n,p.getX(n)*v,p.getY(n)*v)
    }
    mesh(shell,u,y,-.008,metal[i],'metal')
    print('drum',u,y,-.139,.408,.408,i*1.375)
    mesh(seal,u,y,0,coal,'plain',half)
    mesh(rim,u,y,0,i===0?0x897462:steel,'metal',half)
    mesh(pane,u,y,-.001,0xffffff,k.glazing('shop'))
    box(u+.263,y,.029,.046,.199,.052,0x444946,'metal')
    box(u+.26,y,.058,.031,.137,.012,steel,'metal')
    for(const s of [-1,1])k.plane(u+.263,y+.084*s,.056,.007,.007,coal,'metal')
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+.36
      k.plane(u+.269*Math.sin(a),y+.269*Math.cos(a),.0264,.011,.009,coal,'metal',0,0,a)
    }
    box(u-.271,y,.023,.047,.143,.033,0xbcb9ae,'metal')
    print('cycle',u-.086,base+.815,-.004,.614,.135)
    print('coin',u+.309,base+.81,-.004,.087,.158)
    cyl(u-.29,base+.798,.008,.043,.026,0x939786,'metal',11,half)
    for(let j=0;j<4;j++)box(u-.138+j*.068,base+.793,.007,.044,.033,.019,j===3?rust:steel,'metal')
    print('grate',u,base+.064,-.005,.594,.087)
    if(!i)print('label',u,y+.05,.039,.398,.176,.174)
  }
  box(x,base+.937,-.337,3.572,.042,.754,0xc2bca7,'metal')
  const top=base+.958
  for(let j=0;j<3;j++){
    k.at(x+.334+.169*j,top,j===0?-.165:-.106,j===0?.293:j===2?-.1:0,()=>{
      const h=j===0?.204:.234
      box(0,h/2,0,.143,h,.102,j===2?0x567671:rust,'cloth')
      if(j===2){
        print('rinse',0,h*.581,.053,.139,.149)
        box(0,h*.139,.052,.129,.011,.004,0xeab060,'cloth')
      }else print('soap',0,h/2,.053,.139,h-.007)
      if(j===1)box(0,.253,.003,.139,.044,.004,0xb69f7e,'cloth',.32)
    })
  }
  // Ventilated wire basket and a towel left in the hand rinse queue.
  const bx=x-.724
  box(bx,top+.027,-.212,.484,.054,.338,0xd4c8a7,'metal')
  box(bx,top+.117,-.213,.443,.145,.305,0x567880,'cloth')
  for(const s of [-1,1]){
    box(bx,top+.23,-.212+s*.167,.51,.033,.025,steel,'metal')
    box(bx+s*.241,top+.23,-.212,.026,.034,.335,steel,'metal')
    box(bx+s*.241,top+.125,-.212,.018,.212,.309,0xa29584,'metal')
  }
  for(let i=-5;i<=5;i++)box(bx+.044*i,top+.13,-.047,.012,.181,.014,steel,'metal')
  box(bx+.043,top+.204,-.188,.321,.053,.269,0xbe8867,'cloth')
  print('cloth',bx+.043,top+.204,-.052,.28,.05)
  terry(k,bx+.021,top)
  // A few wash tokens were left beside the basket.
  for(let i=0;i<3;i++)cyl(x-.227+.043*i,top+.003,-.092-.041*(i%2),.018,.006,i?0x918577:0xc88a48,'metal',10)
  const lip=new T.RingGeometry(.221,.29,18)
  const port=new T.CircleGeometry(.219,18)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const X=x+.804*(i-.687),Y=1.491+j*.976
    box(X,Y,-1.95,.795,.964,.745,metal[i+1],'metal')
    if(!j)continue // the lower lint drawers are entirely behind the washers
    mesh(lip,X,Y-.054,-1.522,steel,'metal')
    cyl(X,Y-.054,-1.55,.292,.057,coal,'metal',18,half)
    print('drum',X,Y-.054,-1.516,.41,.41,.52*i)
    mesh(port,X,Y-.054,-1.508,0xffffff,k.glazing('shop'))
    print('cycle',X,Y+.342,-1.575,.747,.114)
    print('grate',X,Y-.399,-1.575,.615,.1)
    box(X+.216,Y-.051,-1.504,.034,.141,.054,steel,'metal')
    if(i===2)print('dry',X,Y-.03,-1.472,.314,.187,-.058)
  }
  // Turn the left bay into a folding station beneath the price board.
  const u=x-1.353
  box(u,1.941,-1.89,.707,.064,.711,oak,'wood')
  box(u,1.475,-1.918,.632,.869,.552,0x736354,'wood')
  for(let j=0;j<5;j++)box(u+.025*Math.sin(j),2.014+j*.081,-1.898,.481,.081,.44,
    [0x78472e,0xc2b697,0x576569][j%3],'cloth',0,.067*Math.cos(j))
  const bench=x+1.44
  box(bench,1.44,-1.108,.572,.069,.456,0x35605c,'metal')
  box(bench,1.657,-1.312,.572,.384,.058,0x35605c,'metal')
  for(const s of [-1,1])box(bench+s*.201,1.206,-1.119,.043,.423,.343,steel,'metal')
}

// Dense pin-tuck pleats gather at an iron rail over the fitting stall.
// A sinusoid in both axes lets the cloth relax across the lower hem.
function curtain(k,x){
  const g=new T.PlaneGeometry(.779,1.943,32,5)
  const p=g.attributes.position,uv=g.attributes.uv
  const shade=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),theta=14*Math.PI*u+.41*v+Math.sin(11*u)
    const fold=Math.cos(theta)
    p.setXYZ(i,p.getX(i)+(.041+.069*u+.032*Math.cos(9.3*u))*(1-v),
      p.getY(i)+.027*(1-v)*fold,.061*fold+.02*Math.cos(8*v+u))
    uv.setXY(i,u*1.78,v*4)
    const f=.76+.218*fold-.23*(v**7)
    shade.push(f,f,f)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.computeVertexNormals()
  k.mesh(g,x,2.01,-1.217,0x9a5f47,'cloth')
  k.box(x,3.011,-1.219,.823,.032,.032,steel,'metal')
  for(const s of [-1,1]){
    k.box(x+s*.409,3.238,-1.219,.019,.478,.02,steel,'metal')
    k.box(x+s*.409,2.013,-1.835,.023,2.017,1.071,oak,'wood')
  }
}

// Cast-iron dressmaker's stand, worn canvas torso, fitted bodice and tape.
// Profile heights measured off the sill preserve the space below the rail.
function form(k,x,base,print){
  const {mesh,cyl,box}=k
  const z=-.251
  cyl(x,base+.032,z,.193,.064,0x69503c,'iron',16,0,0,0,.132)
  cyl(x,base+.351,z,.024,.61,0xc69051,'metal',10)
  cyl(x,base+.105,z,.075,.09,0xa67646,'metal',10,0,0,0,.041)
  const rows=[[0,.645],[.163,.649],[.184,.727],[.181,.796],[.134,.941],[.142,1.019],
    [.182,1.103],[.197,1.173],[.192,1.229],[.202,1.284],[.176,1.318],[.077,1.367],[.062,1.416],[0,1.417]]
  const g=lathe(18,rows)
  const p=g.attributes.position,uv=g.attributes.uv
  const pigment=[],baseTone=new T.Color(0xf1d29c),trim=new T.Color(0x614831)
  // Drape the unfinished waistcoat against the same dress form. The
  // visible canvas wedge follows the lapels down to the first button.
  const vest=new T.Color(0x466977),edging=new T.Color(0x2b3941)
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
    const bust=Math.max(0,1-(Math.abs(X)-.083)**2*90)*Math.max(0,1-(Y-1.145)**2*78)
    const f=Z>0?.74+.19*bust:.662
    p.setZ(i,Z*f)
    uv.setXY(i,uv.getX(i)*2.2,Y*2)
    const neck=Z>0&&Math.abs(X)<(Y-1.061)*.34,hem=Y<.796
    const c=Y<.68||Y>1.4?trim:Y>1.318||neck||Y<.727?baseTone:hem?edging:vest
    const a=(.79+.115*Math.cos(Y*7))*(Math.abs(X)<.007?.75:1)
    pigment.push(c.r*a,c.g*a,c.b*a)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
  g.computeVertexNormals()
  mesh(g,x,base,z,0xffffff,'cloth')
  cyl(x,base+1.436,z,.064,.043,0xcfa15f,'metal',14,0,0,0,.043)
  k.ball(x,base+1.474,z,.039,.044,.039,0xa18454,'wood',9)
  const tape=lathe(18,[[.151,.903],[.142,.942],[.144,.969]])
  tape.scale(1,1,.764)
  mesh(tape,x,base,z,0xeec77b,'cloth')
  for(let i=-4;i<=4;i++){
    const u=.028*i
    box(x+u,base+.936,z+.116*Math.sqrt(1-u*u/.022),.004,i%2?.019:.034,.004,coal,'plain')
  }
  box(x-.07,base+.802,z+.132,.042,.254,.006,0xdc9645,'cloth',-.09,0,-.26)
  // Use vertices from the form for the folded edge, including the
  // shoulder break and bust. The right ticket is pinned through the fold.
  for(const s of [-1,1]){
    const edge=new T.PlaneGeometry(1,1,1,5),v=edge.attributes.position
    for(let j=0;j<6;j++){
      const row=10-j
      for(let l=0;l<=1;l++){
        const col=l+(row>=9?2:row>=7?1:0),u=(s<0?18-col:col)*rows.length+row
        v.setXYZ(j*2+(s<0?1-l:l),p.getX(u),p.getY(u),p.getZ(u)+.007+l*.001)
      }
    }
    edge.computeVertexNormals()
    mesh(edge,x,base,z,0x93a5a8,'cloth')
  }
  for(let i=0;i<3;i++){
    const y=[.822,.869,1.019][i],d=[.129,.118,.112][i]
    cyl(x,base+y,z+d,.009,.01,0xcca260,'metal',8,half)
  }
  k.beam([x+.076,base+1.322,z+.128],[x+.12,base+1.243,z+.165],.003,.003,coal,'plain')
  print('price',x+.129,base+1.179,z+.166,.084,.139,.165)
}

function bundle(k,x,y,z,j,color,print){
  // The fronts are rounded folds with compressed edges at the sides.
  const g=new T.BoxGeometry(.48,.089,.367,3,2,1),p=g.attributes.position
  const shade=[]
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),corner=Math.abs(v)>.04
    if(corner)p.setX(i,u*.956)
    p.setZ(i,p.getZ(i)*(corner?.925:1)+.006*Math.cos(u*16+j))
    const edge=!corner?1:v<0?.45:.75
    shade.push(edge,edge,edge)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.computeVertexNormals()
  k.mesh(g,x,y,z,color,'cloth')
  if(j===0){
    // Tuck the selvedge and size tab around the same compressed front.
    const tab=new T.PlaneGeometry(1,1,3,2),v=tab.attributes.position
    for(let i=0;i<v.count;i++){
      const n=2*(2*3+4*2)+i
      v.setXYZ(i,p.getX(n),p.getY(n),p.getZ(n)+.002)
    }
    tab.computeVertexNormals()
    print('cloth',x,y,z,0,0,0,0,tab)
  }
}

export function vintage(k,x,base,print,garment){
  const {box,plane,cyl}=k
  const rail=3.065
  box(x,rail,-.22,5.514,.032,.031,steel,'metal')
  for(const s of [-1,1])box(x+s*2.36,3.277,-.22,.024,.427,.022,steel,'metal')
  for(const [i,X] of [-2.321,-1.52,-.722,1.68,2.452].entries()){
    garment(k,x+X,-.228+(i%2)*.073,i===0||i===3,
      [0x8d5440,0x39576b,0x658993,0xbb8653,0xa84329][i],i,print)
  }
  form(k,x+.178,base,print)
  // Orphaned stacks awaiting repair at the front of the deep window ledge.
  for(const [i,n] of [3,2,4,2,3].entries()){
    const X=x+[-2.21,-1.43,-.794,1.79,2.362][i]
    for(let j=0;j<n;j++)bundle(k,X+.018*Math.sin(2*j+i),base+.044+j*.089,-.214,
      j,[0x865440,0x596f83,0xc19a6f,0x464035][(j+i)%4],print)
  }
  // Mirror with a salvaged oak frame next to the fitting-room curtain.
  const mirror=x+1.566
  box(mirror,2.013,-2.258,.748,1.738,.07,oak,'wood')
  box(mirror,2.013,-2.217,.695,1.668,.019,0xefffff,'metal')
  plane(mirror,2.013,-2.202,.662,1.635,0xffffff,'glass')
  plane(mirror,2.013,-2.197,.664,1.634,0xffffff,k.glazing('shop'))
  curtain(k,x+2.386)
  const sale=x-.637
  box(sale,1.431,-1.877,3.396,.859,.604,oak,'wood')
  box(sale,1.882,-1.877,3.433,.049,.701,0xcc9a61,'wood')
  for(const v of [-1,1])box(sale+v*.81,1.513,-1.553,1.567,.567,.044,0x705037,'wood')
  for(let i=0;i<4;i++)for(let j=0;j<2+(i%3);j++)
    bundle(k,x-2.027+i*.551,1.951+j*.089,-1.836,j,
      [0x855945,0x415972,0xb99a6c][(j+i)%3],print)
  // Local tailor's register, spring drawer, keys and card tray.
  const X=x+.524
  box(X,1.978,-1.879,.539,.139,.438,0x48524d,'metal')
  box(X,1.98,-1.645,.499,.094,.041,0x313e36,'metal')
  box(X,1.98,-1.606,.136,.017,.046,steel,'metal')
  box(X,2.108,-1.911,.478,.133,.318,0x9b9480,'metal',.16)
  box(X,2.215,-1.979,.438,.174,.134,0xac9d81,'metal')
  plane(X,2.231,-1.909,.354,.071,0x161b15,'glass')
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)
    box(X-.168+i*.054,2.125+j*.028,-1.744-j*.02,.044,.018,.038,i===6?rust:coal,'plain',-.42)
  print('alter',x+.782,2.515,-2.365,.672,.587,-.048)
  for(let i=0;i<3;i++){
    const a=x-.048+.098*i
    cyl(a,1.964,-1.76,.041,.111,[0xb48454,0xb23e31,0x376165][i],'cloth',8)
    for(const Y of [1.912,2.021])cyl(a,Y,-1.76,.045,.011,steel,'wood',9)
  }
  print('tag',x-.188,1.761,-1.529,.122,.195,.063)
}
