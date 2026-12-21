import * as T from 'three'

import {turning} from './turnings.js'
import {labels} from './wharf.js'
import {freight} from './freight.js'
import {marketCarts} from './market-cart.js'
import {carting} from './carting.js'

const white=0xffffff,half=Math.PI*.5,steel=0xb1ac98,sides=[-1,1]

export function salvage(k){
  const {at,box,cyl,beam,shadow,mesh,rod}=k
  const bounds=k.salvageBounds=[],chimes=k.salvageRattle=[]
  let seed=47761
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const atlas=k.mats.wharf
  function stamp(key,x,y,z,w,h,rx=0,ry=0,rz=0){
    mesh(stamp.map(new T.PlaneGeometry(w,h),key),x,y,z,white,atlas,rx,ry,rz)
  }
  stamp.material=atlas
  stamp.map=(g,key)=>{
    const [x,y,w,h]=labels[key],uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,
      (x+5+(w-10)*uv.getX(i))/1536,1-(y+h-5-(h-10)*uv.getY(i))/1024)
    return g
  }
  function decal(n,x,y,z,w,h,rx=0,ry=0,rz=0){
    const g=new T.PlaneGeometry(w,h)
    map(g,[n]);mesh(g,x,y,z,white,atlas,rx,ry,rz)
  }
  function map(g,faces){
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      const n=faces[Math.floor(i/4)%faces.length]
      uv.setXY(i,(1024+128*(n%4)+3+122*uv.getX(i))/1536,(387-128*Math.floor(n/4)+122*uv.getY(i))/1024)
    }
    return g
  }
  function fasten(x,y,z,w,h,d){
    const a=k.world(x,y,z),u=Math.abs(Math.cos(k.yaw())),v=Math.abs(Math.sin(k.yaw()))
    const dx=(u*w+v*d)/2,dz=(v*w+u*d)/2
    bounds.push([a.x-dx,a.z-dz,a.x+dx,a.z+dz])
    if(h>.25)k.wall(x,y+h*.5,z,w,h,d).salvage=true
    shadow(x,y+.009,z,w*1.47,d*1.51,.91)
  }
  function rattle(x,y,z){chimes.push(k.world(x,y,z).toArray())}
  const {papers,parcel,bottle,takeaway,pie,magazine}=freight(k,{decal,stamp,map,rand,atlas})
  const inventory={papers,parcel,bottle,sack,stamp,rattle}
  const {skip,bin}=carting(k,inventory)
  const cart=marketCarts(k,inventory)
  function pallet(){
    for(const x of [-.407,0,.407]){
      shadow(x,.003,0,.19,.742,.88)
      box(x,.048,0,.067,.095,.568,0xc8b494,'timber')
      if(x)box(x,.048,.286,.061,.076,.005,0x544531,'metal')
    }
    for(let i=0;i<7;i++){
      const x=.14*(i-3)
      box(x,.11,0,.117,.031,.606,i%3?0xd4b692:0xb09872,'wood')
      for(const s of sides)cyl(x+.019*s,.126,s*.263,.0052,.002,0x67513b,'iron',5)
    }
    for(const z of [-.225,.23])box(0,.012,z,.946,.024,.088,0x877465,'timber')
  }
  function slats(x,y,z,a,face){
    at(x,y,z,a,()=>{
      box(0,.015,0,.611,.03,.429,0xb19877,'wood')
      for(const s of sides){
        for(const e of sides)box(.277*s,.164,.177*e,.038,.284,.045,0xc4a983,'timber')
        for(let i=0;i<3;i++){
          const broken=i===2&&s>0
          box(broken?-.069:0,.066+i*.097,.208*s,broken?.472:.616,.082,.019,0xe5c6a2,'wood')
          box(.306*s,.066+i*.097,0,.019,.08,.394,0xdcae87,'wood')
        }
        for(const end of sides)for(const h of [.073,.263]){
          if(s===1&&end>0&&h>.2)continue
          cyl(.28*end,h,s*.2185,.007,.006,0xb29672,'iron',5,half)
        }
      }
      box(-.014,.142,.22,.262,.151,.005,0x816b4e,'haul')
      decal(face,-.014,.142,.223,.255,.145)
      for(const s of sides)cyl(-.014+s*.113,.205,.224,.005,.003,0xb0a998,'galvanized',5,half)
      beam([.157,.262,.204],[.296,.181,.237],.039,.018,0xaf8864,'wood')
    })
  }
  function sack(x,y,z,r,tint=0x35342f){
    // Filled lower lobes settle into a broad contact patch. Upper pleats
    // collapse into the tie, then fan out into a doubled, unsealed lip.
    const N=24,phase=rand()*Math.PI*2
    const profile=[[.018,0,.35],[.67,.002,.55],[.898,.126,.78],[1,.49,.97],
      [.969,.85,1],[.801,1.24,.93],[.54,1.46,.88],[.26,1.584,.84],
      [.122,1.687,.71],[.158,1.786,.93],[.301,1.96,1],[.254,1.939,.5],[.027,1.74,.13]]
    const g=turning(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*r)),N),
      N,[0,2,3,4,6,8,10,12],true)
    const {position:p,uv}=g.attributes,shades=[]
    for(let i=0;i<p.count;i++){
      const u=Math.floor(i/profile.length)%N,v=i%profile.length
      const a=2*Math.PI*u/N,b=profile[v][1],neck=v>6
      const lobe=Math.sin(a*3+.71*b+phase),fold=Math.cos(9*a+phase+.71*Math.sin(b*4+a))
      const radius=1+.064*lobe+.031*Math.cos(5*a-b*3)+
        fold*(neck?.178:v<3?.026:.063)+(v>8?.17*Math.sin(4*a+.71):0)
      const t=v>8?.12*lobe+.054*fold:neck?0:.041*b*Math.sin(3*a+b*1.56)
      p.setXYZ(i,p.getX(i)*radius+r*(.068*b+.19*Math.max(0,b-1.7)),
        (b+t)*r,p.getZ(i)*radius*.94+r*Math.max(0,b-.81)*.097)
      uv.setXY(i,uv.getX(i),b*.495)
      const light=profile[v][2]*(.84+.16*fold)
      shades.push(light,light,light)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
    g.computeVertexNormals()
    const n=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
    for(let i=0;i<profile.length;i++){
      const end=N*profile.length+i
      v.fromBufferAttribute(n,i).add(w.fromBufferAttribute(n,end)).normalize()
      for(const j of [i,end])n.setXYZ(j,v.x,v.y,v.z)
    }
    at(x,y,z,phase,()=>{
      mesh(g,0,0,0,tint,'film')
      const h=1.69*r
      for(const e of sides)cyl(.116*r,h+e*.025*r,.087*r,.178*r,.046*r,0xe38e38,'saddle',9,.09,0,.077*e)
      const tie=new T.TorusGeometry(.108*r,.018*r,3,8).scale(1.35,.58,1)
      mesh(tie,.382*r,h+.043*r,.091*r,0xd77c27,'saddle',.052,0,.42)
      rod([.254*r,h,.08*r],[.479*r,h-.098*r,.139*r],.003,0xcf7625,'saddle',4)
    })
  }
  function wheel(x,y,z,r){
    const tire=new T.TorusGeometry(r-.017,.017,6,14)
    const uv=tire.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)+.5,uv.getX(i)*11)
    mesh(tire,x,y,z,0x382f29,'tire',0,half)
    cyl(x,y,z,r-.031,.027,0x483e30,'saddle',14,0,0,half)
    cyl(x,y,z,r*.51,.035,0xac9379,'galvanized',10,0,0,half)
    cyl(x,y,z,r*.22,.056,0x675749,'iron',6,0,0,half)
    shadow(x,.002,z,.129,.244,.9)
  }
  function handtruck(hospital){
    for(const x of sides){
      wheel(.193*x,.099,-.142,.099)
      beam([.165*x,.086,-.14],[.165*x,1.135,-.207],.027,.034,0xb64e2b,'haul')
      rod([.165*x,1.135,-.207],[.165*x,1.114,-.332],.016,steel,'iron')
      rod([.165*x,1.114,-.332],[.165*x,1.098,-.409],.022,0x211e19,'saddle')
    }
    for(let j=0;j<4;j++)box(0,.117+.282*j,-.144-.019*j,.331,.065,.023,0x9d3824,'haul')
    box(0,.021,.015,.431,.033,.379,0x9e856e,'iron')
    rod([-.194,.098,-.14],[.194,.098,-.14],.025,steel,'metal')
    parcel(0,.038,.056,.01,.462,.296,.311,5)
    parcel(0,.334,.06,-.056,.404,.228,.329,hospital?6:4)
    if(hospital){
      box(0,.669,.07,.321,.21,.263,0xb4b2a1,'haul')
      decal(13,0,.675,.205,.124,.115)
      for(const x of sides)box(.108*x,.697,.207,.031,.076,.009,steel,'iron')
      box(0,.785,.07,.102,.019,.032,0x444038,'iron')
    }
  }
  function seat(){
    for(const x of sides){
      for(const z of sides)beam([x*.235,0,z*.225],[x*.189,.422,z*.182],.042,.042,0xa98761,'wood')
      box(x*.22,.238,0,.026,.039,.425,0xbc9663,'wood')
      beam([x*.206,.367,-.173],[x*.206,.918,-.279],.046,.042,0x95683d,'wood')
    for(const end of sides){
        shadow(x*.235,.002,end*.225,.153,.137,.81)
        cyl(x*.211,.832,-.231,.008,.008,0x9e7038,'iron',6,half-.192)
      }
    }
    box(0,.414,0,.482,.046,.445,0xc3a06b,'wood')
    // Concave, piped vinyl seat with a shallow depression under the cup.
    const seat=new T.BoxGeometry(.48,.061,.43,9,2,8),pos=seat.attributes.position
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const u=Math.abs(x/.24),v=Math.abs(z/.215)
      const bulge=.011*(1-u*u)*(1-v*v)
      const e=1-.032*Math.pow(Math.min(u,v),5)-.022*Math.abs(y/.0305)
      pos.setXYZ(i,x*e,y+(y>0?bulge:0),z*e)
    }
    seat.computeVertexNormals()
    mesh(seat,0,.458,0,0x93422b,'saddle')
    for(const s of sides){
      rod([-.229,.467,s*.214],[.229,.467,s*.214],.003,0xbd835e,'saddle',5)
      rod([.239*s,.467,-.202],[.239*s,.467,.202],.003,0xbd835e,'saddle',5)
    }
    box(0,.807,-.258,.471,.19,.041,0xb08358,'wood',-.192)
    for(let j=0;j<5;j++)box(.067*(j-2),.59,-.214,.019,.298,.025,0x997447,'wood',-.192)
    magazine(-.071,.499,.021,.162)
    takeaway(.138,.495,.063,1.09)
  }
  function umbrella(c,rail){
    // A short tie from the hook to an existing railing or storefront
    // bracket keeps the broken canopy from rolling onto the path.
    if(rail){
      const tie=[-.36,.972,-.036]
      rod([.051,.85,0],tie,.006,0x987243,'rope',5)
      mesh(new T.TorusGeometry(.042,.008,3,9),...tie,steel,'iron')
    }else{
      box(0,.862,.312,.123,.163,.09,0x877664,'iron')
      rod([0,.86,.296],[.051,.854,-.018],.011,steel,'metal',6)
      cyl(.051,.862,-.018,.012,.042,steel,'iron',6)
    }
    // A squall tore out a gore. The two free ribs bend away from the
    // pleated canopy, leaving bare wire tips and a dropped runner.
    const ribs=8
    function fold(j,v){
      const phi=j*Math.PI*2/ribs
      const r=.018+(.18+.037*Math.sin(j*3.37))*v
      return [r*Math.cos(phi),.011+.61*v+.035*Math.cos(j*3)*v,r*Math.sin(phi)]
    }
    for(let i=0;i<ribs;i++){
      const tip=fold(i,1)
      if(i===2)tip[0]-=.15
      rod([0,.011,0],tip,.0046,steel,'metal',4)
      if(i===1||i===2)continue
      const p=[],uv=[],indices=[]
      for(let j=0;j<4;j++){
        const a=fold(i,j/3),b=fold(i+1,j/3)
        p.push(...a,(a[0]+b[0])*.229,(a[1]+b[1])*.49,(a[2]+b[2])*.229,...b)
        for(let n=0;n<3;n++){
          uv.push(n*.12,j*.46)
          if(j<3&&n<2){
            const l=j*3+n
            indices.push(l,l+3,l+1,l+3,l+4,l+1)
          }
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(indices);g.computeVertexNormals()
      mesh(g,0,0,0,i%3?c:0xb69969,'cloth')
    }
    cyl(0,.416,0,.008,.829,steel,'metal',6)
    const arc=new T.TorusGeometry(.051,.012,4,9,Math.PI)
    mesh(arc,.051,.826,0,0x6f4233,'wood')
    cyl(.102,.806,0,.012,.041,0x77523a,'wood',6)
    rattle(0,.51,0)
  }
  function chain(x,z,turn){
    at(x,1,z,turn,()=>{
      // Alternate links stand on edge as the chain spills out of
      // its shackle. Both runs have their own supporting eyebolt.
      box(0,.013,0,.148,.025,.136,0x95806c,'iron')
      for(let sx of sides)for(let sz of sides)cyl(sx*.058,.029,sz*.05,.011,.012,steel,'metal',6)
      const link=new T.TorusGeometry(.023,.0053,3,8)
      link.scale(1.64,1,1)
      mesh(link,0,.044,0,steel,'iron')
      for(let j=1;j<=12;j++){
        const u=.52*Math.sin(j*.64)
        mesh(link,j*.056,j%2?.022:.031,.046*Math.sin(j*.78),j%3?0xe7b17f:steel,'iron',j%2?half:0,-u,0)
      }
      shadow(.345,.012,0,.948,.209,.66)
      rattle(.1,.04,0)
    })
  }
  function place(x,z,yaw,w,h,d,draw,y=1){
    at(x,y,z,yaw,()=>{
      fasten(0,0,0,w,h,d)
      draw()
    })
  }
  function wetBox(face=11){
    slats(0,0,0,0,face)
    bottle(-.19,.03,.04)
    bottle(.03,.03,-.03,0x935334)
    bottle(.129,.03,.062)
  }
  function boardLoad(){
    pallet()
    parcel(-.196,.126,0,.025,.452,.337,.483,5)
    parcel(.239,.126,-.012,-.095,.335,.242,.383,6)
    papers(-.21,.463,-.018,.045,1)
  }
  function pile(){
    pallet()
    slats(-.136,.126,-.051,.091,14)
    box(-.183,.317,-.077,.302,.321,.198,0x577266,'haul')
    box(-.154,.502,-.072,.135,.062,.024,0x394e49,'metal')
    cyl(-.284,.486,-.063,.036,.041,0xaa5f32,'metal')
    for(let j=0;j<2;j++)bottle(.316,.126,j*.178-.081)
  }
  function news(n){papers(0,0,0,.022,n)}
  // Loading apron and the tie-ups. Keep the radio switches, sightline
  // down the street, open edge and every ladder approach unobstructed.
  chain(-3.688,.258,2.994)
  place(-3.135,2.004,-.036,.634,.324,.448,wetBox)
  place(-3.055,4.627,.092,.331,.166,.394,()=>news(0))
  place(-6.885,5.916,.062,1.009,.641,.632,pile)
  place(6.553,-15.104,.28,.566,.715,.556,()=>bin(true))
  place(-6.832,-22.677,half,.323,.164,.383,()=>news(1))
  place(6.421,-58.761,-.112,.905,1.018,.522,()=>cart(true))

  // North block. Leave a continuous path at 9.09 m from the canal
  // centre and free the actual swing of each active shop door.
  place(-9.612,3.524,half,.384,.29,.391,pie)
  place(-9.568,.996,half,.321,.165,.392,()=>news(1))
  place(-8.177,-6.333,-half+.037,.927,1.009,.51,()=>cart(false))
  place(-9.588,-7.463,half+.01,.351,.163,.384,()=>news(0))
  place(-8.141,-18.475,.014,.583,.813,.543,()=>bin(false))
  place(-8.135,-19.045,.217,.427,.412,.414,()=>sack(0,0,0,.21))
  place(-8.251,-26.41,-half,1.456,1.31,.822,()=>skip(0x336857))
  place(-9.592,-30.141,half,.471,.382,.374,()=>parcel(0,0,0,0,.456,.377,.367,4))
  place(8.194,1.664,half+.093,.54,.928,.604,seat)
  // Tethered by the handle on the abandoned market stall.
  place(8.085,.971,.1,.429,.838,.424,()=>umbrella(0x694334,true))
  place(8.159,-6.077,half,.637,.326,.446,wetBox)
  place(8.208,-22.673,half,.485,.582,.648,()=>handtruck(false))
  place(8.191,-30.891,half,.954,.641,.619,boardLoad)

  // Hand trucks unloaded supplies for Orchard House on the front
  // apron. A second load stands by the pharmacy across the channel.
  place(-3.85,15.716,.08,1.01,.642,.616,boardLoad,1.65)
  place(3.825,15.763,-.12,.488,.791,.814,()=>handtruck(true),1.65)
  place(-9.432,-54.115,.033,.485,.79,.827,()=>handtruck(true))
  place(-9.433,-65.39,half-.034,.949,.525,.619,pile)
  place(-9.532,-77.357,half,.342,.163,.409,()=>news(0))
  place(-9.514,-82.834,half,.631,.339,.446,()=>wetBox(12))
  place(-9.407,-94.39,-half,.577,.818,.541,()=>bin(true))
  place(9.451,-55.04,-half,.572,.928,.607,seat)
  place(9.552,-59.61,-half,.396,.858,.41,()=>umbrella(0x395759))
  place(9.49,-70.181,-half,.51,.435,.441,()=>sack(0,0,0,.226,0x6a6251))
  place(9.459,-83.211,-half,.899,1.013,.502,()=>cart(true))
  place(9.471,-90.67,-half,.632,.322,.449,()=>wetBox(4))

  // Rear alleys and end walks. Keep a lane along x=±22 and each
  // bridge axis even when the player's shoulders pass the load.
  place(-21.38,1.867,-half,.643,.327,.447,()=>wetBox(12))
  place(21.42,-5.6,half,.57,.815,.521,()=>bin(false))
  place(-21.376,-26.688,-half,.428,.395,.435,()=>sack(0,0,0,.213))
  place(21.377,-20.73,half,.526,.232,.429,()=>parcel(0,0,0,0,.52,.229,.413,4))
  place(-21.42,-61.25,-half,.394,.822,.554,()=>bin(true))
  place(21.367,-74.87,half,.615,.326,.431,()=>slats(0,0,0,0,11))
  place(-21.432,-94.2,-half,.422,.384,.402,()=>sack(0,0,0,.192))
  place(21.399,-92.11,half,.416,.313,.404,()=>parcel(0,0,0,0,.413,.306,.398,6))
  place(14.36,12.355,.04,.952,.624,.61,boardLoad)
  place(-17.6,-36.351,0,.572,.814,.524,()=>bin(true))
  place(13.03,-49.624,Math.PI,.647,.327,.449,()=>wetBox(15))
  place(-13.57,-98.407,Math.PI,.947,.532,.624,pile)
}
