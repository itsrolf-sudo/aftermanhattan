import * as T from 'three'
import { item } from './goods.js'

// The three infill units use the original flat's joinery and countertop
// datums. Room dressing (Vega family notes, washing up, saucepan and tins)
// still belongs to the tenant rather than the permanent fixtures.
const steel='brassware', oak='walnut', enamel='metal', black=0x292622
const silver=0xd6cbb6, warm=0xb4a28a, white=0xffffff, half=Math.PI/2

// Roll a profile around the edges of an inset panel. The bands encode
// millwork, folded metal and contact darkening underneath the frame. The
// skin faces +Z, with ring depth measured from the carcass.
function surround(k,x,y,z,w,h,profile,material,tint){
  const p=[],tex=[],index=[],colors=[]
  for(const [lip,depth,factor] of profile){
    const a=w/2-lip,b=h/2-lip,m=p.length/3
    for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(sx*a,sy*b,depth)
      tex.push(.47+sx*a*.79+x,.53+sy*b*.79+y)
      const f=factor*(sy<0?.79:1)
      colors.push(f,f,f)
    }
    if(m)for(let j=0;j<4;j++){
      const r=m+j,s=m+(j+1)%4
      index.push(r-4,s-4,r,r,s-4,s)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  k.mesh(g,x,y,z,tint,material)
}

function millwork(k){
  const {box,plane}=k
  const stains=[0x9c7355,0xaf8259,0x97694b,0xb2825e,0xb7835a,0xa2724d,0x9e6a43]
  const trim=[[0,0,.67],[.003,.009,1.08],[.011,.01,.98],[.02,-.001,.45]]
  function door(x,y,z,w,h,s,i){
    // Projecting rails leave the centre field slightly recessed.
    const color=stains[i%stains.length]
    box(x,y,z-.017,w,h,.034,color,oak)
    surround(k,x,y,z,w-.084,h-.079,trim,oak,color)
    const px=x+s*(w*.5-.044),py=y+Math.sign(2-y)*(.5*h-.181)
    for(const a of [-1,1])box(px,py+a*.07,z+.018,.019,.023,.036,warm,steel)
    box(px,py,z+.041,.016,.159,.015,silver,steel)
  }
  // The gas range stands in a break in the run. A recessed plinth keeps
  // the base cabinets clear of the warped oak floor.
  for(const [left,right] of [[-3.405,-3.09],[-2.212,.061]]){
    const cx=(left+right)*.5,w=right-left
    box(cx,1.059,-10.294,w-.024,.116,.56,0x523426,oak)
    box(cx,1.407,-10.271,w,.586,.712,0x725038,oak)
    box(cx,1.789,-9.949,w,.18,.068,0x704630,oak)
    box(cx,1.79,-10.583,w,.184,.095,0x765033,oak)
    for(const u of [left+.016,right-.016])box(u,1.79,-10.27,.032,.184,.57,0x9e6b48,oak)
    k.shadow(cx,1.011,-9.938,w*1.32,.81,.667)
  }
  door(-3.248,1.5,-9.881,.30,.75,1,0)
  door(-1.149,1.489,-9.881,.495,.732,1,1)
  door(-.644,1.489,-9.881,.495,.732,-1,2)
  door(-.166,1.5,-9.881,.437,.749,-1,3)
  for(const [i,y] of [1.25,1.516,1.75].entries()){
    box(-1.813,y,-9.895,.774,i===2?.2:.255,.042,stains[1+i],oak)
    box(-1.813,y,-9.842,.207,.017,.018,silver,steel)
    for(const x of [-1.891,-1.735])box(x,y,-9.856,.018,.019,.036,warm,steel)
  }

  box(-1.67,3.365,-10.45,3.464,.682,.444,0x6b482e,oak)
  box(-1.67,3.714,-10.416,3.481,.034,.511,0x926040,oak)
  box(-1.67,3.026,-10.429,3.49,.045,.515,0x6a412c,oak)
  for(const [i,[x,w]] of [
    [-3.246,.295],[-2.875,.429],[-2.428,.449],[-1.918,.553],
    [-1.351,.563],[-.784,.551],[-.223,.553]
  ].entries())door(x,3.378,-10.194,w,.657,i%2?1:-1,6-i)
  // Low-voltage strip salvaged from the deli. The last length is missing.
  box(-1.367,2.99,-10.327,1.458,.039,.074,0x594f40,enamel)
  box(-1.367,2.965,-10.327,1.368,.014,.041,0xfce4be,k.glow(0xffebc7,1.56))
  plane(-.311,3.002,-10.409,.176,.034,0x675645,'iron',half)
}

function backsplash(k){
  // Use the actual glazed ceramic relief, including its chipped grout and
  // roughness. The lower lip and corners catch less indirect illumination.
  const g=new T.PlaneGeometry(3.475,1.049,14,4)
  const {position:p,uv}=g.attributes,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)-1.667,s=uv.getY(i)
    const lit=Math.exp(-((x+2.65)**2)*2.81)*Math.sin(s*2.63)
    const shade=(s===0?.58:s===1?.71:1)*(Math.abs(p.getX(i))>1.63?.69:1)
    colors.push(shade*(.88+lit*.25),shade*(.87+lit*.15),shade*(.86+lit*.08))
    uv.setXY(i,uv.getX(i)*14/8,.25+s*.5)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  k.mesh(g,-1.667,2.485,-10.683,white,'tile')
  k.box(-1.666,2.003,-10.66,3.475,.067,.038,0x85725b,'concrete')
  k.box(-1.856,2.39,-10.664,.103,.169,.027,0xcbbfa3,enamel)
  for(const y of [2.357,2.42]){
    k.cyl(-1.856,y,-10.646,.031,.012,0x50493d,enamel,8,half)
    for(const x of [-1.864,-1.848])k.plane(x,y,-10.639,.005,.016,0x0f100d,'plain')
  }
}

function range(k){
  const {box,cyl,plane}=k
  const x=-2.651
  box(x,1.481,-10.2,.864,.954,.78,0x817664,enamel)
  box(x,1.887,-10.226,.87,.169,.88,0xa49580,steel)
  box(x,1.132,-9.788,.853,.151,.104,0x83715d,enamel)
  box(x,1.178,-9.729,.59,.021,.018,0x4d3f33,steel)
  box(x,1.503,-9.768,.851,.566,.103,0xbeb09b,enamel)
  surround(k,x,1.471,-9.714,.722,.361,[[0,0,.75],[.012,.018,1],[.03,.019,1],[.045,0,.31]],steel,0xc3b9ab)
  plane(x,1.471,-9.71,.655,.291,0x68685b,'glass')
  // Two shelf lips just visible through smoke on the inside of the glass.
  for(const y of [1.395,1.513])plane(x,y,-9.708,.596,.004,0x403e36,steel)
  for(const s of [-1,1])box(x+s*.337,1.736,-9.684,.045,.062,.075,black,enamel)
  cyl(x,1.736,-9.642,.022,.728,silver,steel,8,0,0,half)
  box(x,1.878,-9.752,.865,.149,.105,0xd3c8ab,enamel)
  for(let j=-2;j<=2;j++){
    const a=x+j*.163
    cyl(a,1.867,-9.695,.047,.012,0x746a5c,steel,12,half)
    cyl(a,1.867,-9.668,.037,.052,black,enamel,10,half,0,0,.034)
    box(a,1.873,-9.64,.018,.054,.015,0x46433d,steel)
    plane(a,1.891,-9.631,.007,.008,0xe5dabb,'plain')
    for(const side of [-1,1])plane(a+side*.042,1.906,-9.698,.005,.012,black,'plain',0,0,side*-.67)
  }
  // Four cast-iron rings. The front left trivet carries the saucepan.
  for(const z of [-10.385,-10.023])for(const a of [-2.861,-2.441]){
    cyl(a,1.975,z,.137,.012,0x45413b,steel,12)
    cyl(a,1.989,z,.063,.019,0x302c28,enamel,12)
    for(const angle of [.785,-.785])box(a,1.993,z,.317,.024,.016,black,'iron',0,angle)
  }
  for(const c of [-3.04,-2.651,-2.262])box(c,1.986,-10.217,.013,.034,.759,black,'iron')
  for(const z of [-10.59,-10.216,-9.838])box(x,1.985,z,.78,.031,.013,black,'iron')
  k.shadow(x,1.011,-9.813,1.08,.776,.667)

  // Retain the service duct and grease filter from the room's pipework.
  box(x,2.952,-10.407,.969,.149,.625,0xa79780,steel)
  box(x,2.914,-10.096,.981,.069,.053,0xd5c8b1,enamel)
  for(const side of [-1,1]){
    box(x+side*.31,2.869,-10.111,.226,.034,.057,0xe3d9b9,enamel)
    box(x+side*.31,2.85,-10.111,.196,.017,.054,white,k.glow(0xffebc7,1.56))
  }
}

function sink(k){
  const {box,cyl}=k
  const x=-.897,z=-10.206
  // Sawn stone sections leave a genuine hole for the dropped basin.
  function slab(x0,x1,z0=-10.65,z1=-9.841){
    box((x0+x1)/2,1.926,(z0+z1)/2,x1-x0,.092,z1-z0,0xe4d5ba,'concrete')
  }
  slab(-3.435,-3.088)
  slab(-2.214,x-.347)
  slab(x+.347,.087)
  slab(x-.347,x+.347,-10.65,z-.204)
  slab(x-.347,x+.347,z+.204,-9.841)
  for(const [l,r] of [[-3.435,-3.088],[-2.214,.087]]){
    box((l+r)/2,1.901,-9.838,r-l,.028,.017,0x827767,steel)
  }

  const points=[],indices=[],colors=[],uv=[]
  for(const [w,d,y,t] of [[.407,.255,1.971,.64],[.39,.25,1.989,1],[.342,.192,1.987,.89],
    [.329,.179,1.968,.59],[.312,.166,1.801,.32],[.29,.146,1.786,.42]]){
    const count=points.length/3
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      points.push(w*a,y,d*b)
      colors.push(t,t,t);uv.push(.5+w*a,.5+d*b)
    }
    if(count)for(let n=0;n<4;n++){
      const i=count+n,j=count+(n+1)%4
      indices.push(i-4,i,j-4,j-4,i,j)
    }
  }
  indices.push(20,22,21,20,23,22)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  k.mesh(g,x,0,z,silver,steel)
  cyl(x,1.789,z-.024,.064,.007,0x777262,steel,12)
  cyl(x,1.794,z-.024,.041,.006,black,enamel,10)
  for(let i=-1;i<2;i++)box(x+i*.019,1.799,z-.024,.007,.005,.076,0xa39b84,steel)
  const tap=-10.501
  box(x,1.984,tap,.386,.024,.086,warm,steel)
  for(const s of [-1,1]){
    const a=x+s*.146
    cyl(a,2.033,tap,.029,.083,silver,steel,8)
    box(a+s*.028,2.078,tap,.112,.024,.025,silver,steel)
    cyl(a,2.094,tap,.014,.007,s<0?0x963923:0x3a6577,enamel,6)
  }
  cyl(x,2.062,tap,.029,.142,silver,steel,8)
  const curve=new T.CatmullRomCurve3([[0,2.105,0],[0,2.334,.043],[0,2.36,.182],[0,2.273,.216]].map(v=>new T.Vector3(...v)))
  k.mesh(new T.TubeGeometry(curve,10,.017,7,false),x,0,tap,silver,steel)
  cyl(x,2.254,tap+.216,.023,.041,warm,steel,9)
  cyl(x,2.232,tap+.216,.016,.007,black,enamel,7)
  // Bread board with a laminated stripe and a recessed hanging eye.
  k.at(-.116,1.974,-10.521,.033,()=>{
    box(0,.178,0,.265,.36,.031,0xcc9d69,oak,-.164)
    box(.069,.178,.016,.013,.36,.003,0x955a33,oak,-.164)
    box(0,.399,-.036,.081,.122,.028,0xb88a59,oak,-.164)
    cyl(0,.425,-.024,.016,.008,0x453321,'wood',9,half-.164)
  })
}

function refrigerator(k,label){
  const {box,plane,cyl}=k
  const x=.605
  box(x,1.967,-10.171,.926,1.838,.856,0xb4afa4,steel)
  box(x,1.045,-10.131,.862,.085,.842,0x474440,enamel)
  box(x,1.096,-9.686,.876,.075,.111,0x786f63,steel)
  for(let i=0;i<3;i++)plane(x,1.074+i*.022,-9.628,.791,.011,black,'plain')
  for(const [y,h] of [[1.733,1.188],[2.61,.544]]){
    box(x,y,-9.731,.889,h-.05,.036,0x433e35,enamel)
    // Rolled door skin around the gasket. The centre is flush with
    // the family magnets, while the rim catches the work light.
    box(x,y,-9.674,.914,h,.08,0xb3ada2,steel)
    surround(k,x,y,-9.635,.913,h-.001,
      [[0,0,.66],[.002,.008,.82],[.008,.014,.93],[.016,.0165,1]],steel,0xd5cdc1)
    plane(x,y,-9.6185,.881,h-.033,0xd5cdc1,steel)
    const grip=y>2?2.556:2.038
    for(const s of [-1,1]){
      box(.221,grip+s*.153,-9.594,.046,.044,.06,0x6c675e,steel)
      cyl(.221,grip+s*.153,-9.557,.021,.023,0x3a342e,enamel,8)
    }
    cyl(.221,grip,-9.557,.017,.29,0xbab3a5,steel,8)
    box(1.064,y+h/2-.063,-9.745,.027,.077,.136,0x5d5951,steel)
  }
  // Magnetic keepsakes and existing handwritten notes share the same datum.
  label(k,'les',.721,2.526,-9.615,.176,.197,0,.12)
  box(.351,2.787,-9.612,.243,.059,.013,0x63594b,enamel)
  for(const s of [-1,1])plane(.351,2.787+s*.013,-9.604,.182,.004,silver,steel)
  for(const [i,a,z] of [[0,.294,-9.887],[1,.414,-9.893],[3,.33,-9.992]]){
    item(k,'tin',a,2.886,z,i,i*.26,1,false,()=>k.shadow(a,2.887,z,.175,.183,.5))
  }
  k.shadow(x,1.011,-9.81,1.39,.72,.667)
}

function workLight(k){
  const {cyl,box}=k
  const x=-1.348,z=-7.683
  // Narrow industrial cage, held by the salvaged central conduit.
  cyl(x,4.768,z,.092,.075,black,'iron',9)
  cyl(x,4.225,z,.013,1.091,black,enamel)
  box(x,3.692,z,.208,.077,.117,0x675945,enamel)
  box(x,3.63,z,1.066,.059,.346,0x816d4e,enamel)
  for(const s of [-1,1]){
    box(x+s*.521,3.553,z,.041,.144,.348,0x6a5b48,enamel)
    box(x,3.601,z+s*.164,1.052,.068,.027,0x998969,enamel,-s*.23)
    box(x,3.505,z+s*.141,1.048,.017,.015,black,enamel)
    cyl(x,3.552,z+s*.074,.041,1.016,white,k.glow(0xffebc7,1.56),8,0,0,half)
  }
  for(let i=-4;i<=4;i++){
    const u=x+i*.105
    box(u,3.491,z,.008,.009,.286,0x514736,enamel)
    for(const s of [-1,1])box(u,3.534,z+s*.151,.008,.088,.008,0x514736,enamel,s*.231)
  }
  k.light(x,3.353,z,0xffcb94,8.13,4.552)
}

// Cookware on a length of salvaged brass pipe. The turned cross section
// includes the blackened foot, rolled rim and silver lining of each pan.
function pantry(k){
  const {box,beam,rod,at,shadow}=k
  at(-3.48,0,-7.934,half,()=>{
    box(0,2.693,.109,1.638,.043,.218,0x986440,oak)
    box(0,2.703,.217,1.65,.044,.016,0x735032,oak)
    for(const x of [-.719,.719]){
      box(x,2.526,.031,.047,.292,.054,0x40362b,'iron')
      beam([x,2.425,.034],[x,2.664,.195],.024,.022,0x624736,'iron')
      rod([x,2.562,.052],[x,2.562,.132],.013,warm,steel)
    }
    rod([-.787,2.562,.113],[.787,2.562,.113],.014,0xcd9861,steel,7)
    for(const [x,r,c] of [[-.456,.123,0x503d30],[-.115,.156,0xac6841],[.235,.111,0x473e36]]){
      rod([x,2.562,.123],[x,2.511,.153],.009,warm,steel,5)
      const y=2.33-r
      box(x,2.43,.153,.033,.198,.022,c,oak)
      box(x,2.331,.153,.045,.052,.025,warm,steel)
      const profile=[[0,.004],[.76,.004],[.96,.025],[1,.052],[1,.061],
                     [.947,.061],[.904,.026],[.749,.013],[0,.013]]
      const g=new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(r*u,v)),16)
      k.mesh(g,x,y,.096,c,enamel,half)
      // A narrow steel lip catches the light from the ceiling.
      const edge=new T.RingGeometry(r*.947,r,16)
      k.mesh(edge,x,y,.158,silver,steel)
    }
    // Empty bays in the row are left between opened jars and reserve tins.
    for(const [i,x] of [-.692,-.574,-.417,-.294,.179,.322,.484,.616].entries()){
      const z=.097+.022*Math.sin(i*5)
      item(k,['jar','jar','tin','tin','carton','jar','tin','sauce'][i],x,2.7145,z,i,.41*Math.cos(i*7),1,false,
        ()=>shadow(x,2.7145,z,.146,.138,.5))
    }
  })
}

export function kitchen(k,label){
  k.wall(-1.682,1.444,-10.272,3.493,.889,.712)
  k.wall(.605,1.943,-10.171,.926,1.886,.856)
  millwork(k)
  backsplash(k)
  range(k)
  sink(k)
  pantry(k)
  refrigerator(k,label)
  workLight(k)
}
