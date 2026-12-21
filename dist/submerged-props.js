import * as T from 'three'

const H=Math.PI*.5,PI=Math.PI,TAU=PI*2,road=-5.85,walk=-5.63
const patina=0x507970,brass=0xe8bb74,wire=0xb6beb9,iron=0x997b53,black=0x282e2c,
  amber=0xf39e2c,marine=0x355d72,lacquer=0xc54734,cream=0xead9b4

// One sheet for reflective enamel, ink bleached out of newsprint and
// scraps of packaging. Leave a bleed around each UV island for the mips.
function imprint(k){
  const regions=[]
  const ink=k.canvas(1024,1024,c=>{
    let seed=1241
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const chalk='#eee6c9',red='#b4382b',charcoal='#172528',green='#196148'
    let width,height
    function text(t,x,y,size,w,col=chalk,font='sans-serif'){
      c.textAlign='center';c.textBaseline='middle'
      c.fillStyle=col;c.font='bold '+size+'px '+font
      c.fillText(t,x,y,w)
    }
    function sheet(x,y,w,h,col,fn){
      regions.push([x+2,1024-y-h+2,w-4,h-4])
      width=w;height=h
      c.save();c.translate(x,y)
      c.fillStyle=col;c.fillRect(0,0,w,h)
      fn()
      for(let i=0;i<w*h/153;i++){
        const u=rnd(),v=rnd()
        c.fillStyle=i%2?'#92563580':'#746b50a1'
        c.fillRect(u*(w-6),v*(h-10),rnd()*3+1,rnd()*8+.5)
      }
      for(let i=0;i<110;i++){
        const d=rnd()**4
        c.fillStyle=i%2?'#756743a2':'#d4b68ead'
        c.fillRect(rnd()*(w-8),h-2-d*.18*h,2+rnd()*6,d*.18*h)
      }
      c.restore()
    }
    function outline(){
      c.lineWidth=5;c.strokeStyle=chalk
      c.strokeRect(8,8,width-16,height-16)
    }
    for(const [i,s] of ['Ludlow','Stanton','Orchard','Rivington'].entries()){
      sheet(0,i*130,604,130,green,()=>{
        outline();text(s,253,69,95,411);text('St',515,57,65,67)
      })
    }
    sheet(0,520,604,166,chalk,()=>{
      c.fillStyle=charcoal;c.fillRect(10,10,584,146)
      c.fillStyle=chalk;c.beginPath();c.moveTo(31,36);c.lineTo(476,36)
      c.lineTo(476,17);c.lineTo(582,83);c.lineTo(476,149)
      c.lineTo(476,130);c.lineTo(31,130);c.fill()
      text('ONE WAY',249,88,76,394,charcoal)
    })
    sheet(612,0,200,312,chalk,()=>{
      c.fillStyle=red;c.fillRect(7,7,186,100)
      text('NO',100,32,36,150);text('PARKING',100,78,44,159)
      text('8AM – 6PM',100,149,32,154,red)
      text('MON THRU SAT',100,185,21,158,red)
      text('←',100,249,86,157,red)
    })
    sheet(824,0,200,312,chalk,()=>{
      c.fillStyle=charcoal;c.fillRect(7,7,186,298)
      c.fillStyle=chalk;c.fillRect(13,13,174,286)
      text('CITY',100,47,42,149,charcoal);text('SPEED LIMIT',100,89,27,152,charcoal)
      text('25',100,173,117,148,charcoal)
      text('UNLESS OTHERWISE',100,251,19,152,charcoal)
      text('POSTED',100,273,19,152,charcoal)
    })
    sheet(612,320,412,148,'#315540',()=>{
      text('KEEP NEW YORK',206,41,39,364);text('CLEAN',206,103,67,323)
    })
    sheet(612,476,412,116,'#913c29',()=>{
      text('ESSEX MARKET',206,48,49,378);text('ORCHARD  •  LOWER EAST SIDE',206,89,19,360)
    })
    sheet(612,600,412,110,red,()=>text('RECORD',206,60,99,366,chalk,'serif'))
    sheet(612,718,412,306,'#191f22',()=>{
      text('Subway',157,80,71,234);c.fillStyle=chalk;c.fillRect(27,148,358,5)
      for(let i=0;i<4;i++){
        c.beginPath();c.fillStyle=['#ef6733','#b2843e','#b2843e','#b2843e'][i]
        c.arc(75+i*87,227,37,0,TAU);c.fill();text('FJMZ'[i],75+i*87,230,52,59)
      }
    })
    sheet(0,696,259,328,'#d4bea0',()=>{
      c.fillStyle=red;c.fillRect(6,6,247,54)
      text('ESSEX RECORD',130,35,41,219,chalk,'serif')
      text('WATER RISES',130,88,37,227,charcoal)
      c.fillStyle='#486369';c.fillRect(14,115,230,97)
      for(let j=0;j<30;j++)c.fillRect(15+j*7.5,211-rnd()*40,6,41)
      c.fillStyle=charcoal
      for(let j=0;j<20;j++){
        const h=rnd()*63+15
        c.fillRect(15+j*11,208-h,11,h)
      }
      for(let j=0;j<3;j++)for(let a=0;a<17;a++)c.fillRect(14+78*j,223+a*5,46+rnd()*23,2)
    })
    for(const [i,label] of ['SODA','ICE','MALT'].entries()){
      sheet(267,696+i*109,337,103,[red,'#418696','#5a693a'][i],()=>{
        outline();text(label,168,52,67,198,chalk,'serif')
      })
    }
  },{roughness:.76})
  return (i,x,y,z,w,h,turn=0,tilt=0,roll=0,warp=0)=>{
    const g=new T.PlaneGeometry(w,h,warp<0?12:warp?6:1,warp>0?3:1),{position:p,uv}=g.attributes
    const [a,b,c,d]=regions[i]
    for(let j=0;j<p.count;j++){
      const u=uv.getX(j),v=uv.getY(j)
      if(warp<0){ // Follow the curved bottle or can.
        const t=(u-.5)*w/-warp
        p.setX(j,-warp*Math.sin(t));p.setZ(j,-warp*Math.cos(t))
      }else if(warp>0){
        const corner=u===0&&v===1
        p.setZ(j,warp*(.005*(1+Math.sin(9*u+v))+(corner?.021:0)))
        if(corner)p.setY(j,h*.429)
      }
      uv.setXY(j,(a+c*u)/1024,(b+d*v)/1024)
    }
    if(warp)g.computeVertexNormals()
    k.mesh(g,x,y,z,0xffffff,ink,tilt,turn,roll)
  }
}

export function submergedProps(k,u){
  const {box,rod,cyl,ball,at,shadow,mesh}=k
  const label=imprint(k)
  let seed=82809843
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Ends of the welded wires are buried in the heavier stock. Reuse
  // open tubes and map them at actual arc length before static batching.
  const stocks=new Map(),axis=new T.Vector3(0,1,0),span=new T.Vector3(),rot=new T.Quaternion()
  function stock(a,b,r,tint,mat='galvanized',count=r<.004?3:r<.01?4:6){
    if(!stocks.has(count))stocks.set(count,new T.CylinderGeometry(1,1,1,count,1,true))
    const g=stocks.get(count),{position:p,normal:n,uv}=g.attributes
    const len=span.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).length(),tile=mat==='haul'?1.2:.7
    rot.setFromUnitVectors(axis,span.normalize())
    for(let i=0;i<p.count;i++){
      const t=i>count?0:1
      p.setXYZ(i,r*n.getX(i),(t-.5)*len,r*n.getZ(i))
      uv.setXY(i,(i%(count+1)/count*TAU*r+a[1]+a[0])/tile,(t*len+a[2]+b[1])/tile)
    }
    mesh(g,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,tint,mat,rot)
  }
  const ring=(x,y,z,r,thick,tint,rx=H,count=16,mat='metal')=>{
    const tire=mat==='tire'&&r>.25,g=new T.TorusGeometry(r,thick,tire?6:5,count)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      if(tire)uv.setXY(i,.5+v,u*44)
      else uv.setXY(i,u*TAU*r/.7,v*TAU*thick/.7)
    }
    mesh(g,x,y,z,tint,mat,rx)
  }
  const bolts=(y,r,n)=>{
    for(let i=0;i<n;i++)cyl(Math.cos(i*TAU/n)*r,y,Math.sin(i*TAU/n)*r,.017,.039,iron,'iron',6)
  }
  function plaque(x,y,z,w,h,id,turn=0){
    at(x,y,z,turn,()=>{
      box(0,0,0,w,h,.022,wire,'haul')
      label(id,0,0,.012,w-.006,h-.006)
      for(const s of [-1,1]){
        cyl(0,s*(h*.5-.023),.015,.011,.012,iron,'metal',6,H)
        box(0,s*(h*.5-.042),-.021,w*.41,.038,.022,iron,'iron')
      }
    })
  }
  function parking(speed=false){
    box(0,1.36,0,.074,2.72,.047,wire,'galvanized')
    box(0,.08,0,.15,.146,.14,iron,'iron')
    for(const s of [-1,1])box(s*.038,1.36,-.026,.012,2.72,.021,0x869183,'metal')
    for(let i=0;i<16;i++)k.plane(0,.785+i*.075,.0245,.013,.022,black,'iron')
    for(const s of [-1,1])cyl(s*.055,.152,0,.014,.023,brass,'iron',6)
    plaque(0,2.307,.052,.451,.686,speed?6:5)
    u.solid(0,1.36,0,.088,2.72,.088)
    u.solid(0,2.307,.046,.45,.68,.035)
    shadow(0,0,0,.47,.41,.5)
  }
  function crossing(a,b,reverse=false){
    shadow(0,0,0,.91,.91,.5)
    cyl(0,1.85,0,.072,3.7,patina,'haul',10,0,0,0,.061)
    for(const [y,r,t,R] of [[.058,.257,.116,.246],[.143,.218,.072,.18],[.43,.17,.55,.146],[.74,.158,.08,.151],[.84,.149,.126,.084],[.918,.098,.052,.107],[3.69,.101,.066,.101]]){
      cyl(0,y,0,r,t,patina,'haul',14,0,0,0,R)
    }
    ball(0,3.742,0,.073,.073,.073,patina,'metal')
    bolts(.126,.215,8)
    for(let j=0;j<10;j++){
      const x=Math.cos(j*PI*.2),z=Math.sin(j*PI*.2)
      stock([x*.168,.18,z*.168],[x*.145,.704,z*.145],.011,iron,'haul',5)
    }
    for(const [h,w,id,t] of [[3.47,1.36,a,0],[3.12,1.25,b,H],[2.49,1.05,4,reverse?PI:0]]){
      const tall=id===4?.293:.284
      cyl(0,h,0,.089,.157,iron,'iron')
      for(const dir of [t,t+PI]){
        at(0,0,0,dir,()=>{
          plaque(0,h,.104,w,tall,id)
          u.solid(0,h,.104,w,tall,.045)
        })
      }
    }
    u.solid(0,1.865,0,.148,3.73,.148)
    u.solid(0,.43,0,.347,.863,.347)
  }
  function hydrant(bronze=false){
    const tint=bronze?0xa94c35:0x3a4744
    shadow(0,0,0,.73,.69,.5)
    for(let [y,r,h,m] of [[.055,.197,.11,iron],[.178,.136,.164,tint],[.269,.175,.054,iron],[.478,.142,.391,tint],[.689,.168,.06,tint],[.741,.176,.052,wire],[.855,.056,.123,brass]]){
      cyl(0,y,0,r,h,m,'haul',14)
    }
    ball(0,.773,0,.157,.105,.157,wire,'metal',12)
    bolts(.301,.148,8);bolts(.774,.146,8)
    for(let s of [-1,0,1])at(0,.502,0,s*H,()=>{
      cyl(0,0,.154,.083,.126,tint,'haul',12,H)
      cyl(0,0,.214,.094,.062,s?wire:brass,'iron',12,H)
      cyl(0,0,.259,.041,.043,brass,'metal',6,H)
      const start=[.006,-.067,.21],mid=[.025,-.174,.169],end=[.065,-.1,.124]
      rod(start,mid,.007,iron,'iron',4);rod(mid,end,.007,iron,'iron',4)
    })
    u.solid(0,.432,0,.402,.865,.405)
  }

  function lampPost(){
    // Corroded luminaire on a buckled mast. The missing junction plate and
    // a loose cable between the two fractured ends expose the old circuit.
    const green=0x51625b
    cyl(0,.06,0,.244,.12,iron,'iron',8)
    bolts(.122,.207,8)
    cyl(0,.492,0,.18,.756,green,'haul',10,0,0,0,.137)
    cyl(0,.906,0,.169,.073,wire,'iron',10)
    cyl(0,1.605,0,.086,1.371,green,'haul',10)
    for(let s of [-1,1])box(.084*s,.541,.146,.017,.288,.035,iron,'iron')
    box(0,.541,.157,.152,.267,.015,black,'metal')
    const path=[[0,2.255,0],[.025,2.35,.144],[.03,2.42,.309],[.049,2.364,.634],[.052,2.267,1.105],[.076,2.17,1.517]]
    for(let j=1;j<path.length;j++){
      const p=path[j-1],q=path[j]
      rod(p,q,.065,green,'haul',9)
      u.solid((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.129,Math.abs(q[1]-p[1])+.11,q[2]-p[2]+.091)
    }
    for(let h of [.231,.838,2.13,2.248])cyl(0,h,0,h<1?.185:.101,.047,iron,'iron',12)
    u.solid(0,1.12,0,.201,2.24,.201);u.solid(0,.461,0,.336,.922,.336)
    const cord=new T.QuadraticBezierCurve3(new T.Vector3(.033,.59,.167),new T.Vector3(.096,.162,.677),new T.Vector3(.03,.466,.17))
    mesh(new T.TubeGeometry(cord,12,.009,4),0,0,0,0x975537,'metal')
    const loose=new T.QuadraticBezierCurve3(new T.Vector3(.042,2.356,.252),new T.Vector3(.149,1.201,.53),new T.Vector3(.08,2.057,1.454))
    mesh(new T.TubeGeometry(loose,14,.008,4),0,0,0,black,'metal')
    ball(.085,2.141,1.708,.196,.114,.373,wire,'metal',12)
    ball(.085,2.069,1.745,.173,.106,.283,0xd3d5ac,'glass',10)
    for(let i=-2;i<=2;i++){
      const z=1.695+i*.093,d=.155*Math.sqrt(1-((z-1.708)/.38)**2)
      stock([.085-d,2.172,z],[.085,2.252-.013*i*i,z],.008,iron)
      stock([.085,2.252-.013*i*i,z],[.085+d,2.172,z],.008,iron)
    }
    for(let s of [-1,1])rod([.085+s*.173,2.076,1.546],[.085+s*.134,2.067,1.913],.011,iron,'iron')
    u.solid(.085,2.112,1.715,.363,.264,.659)
    shadow(0,.003,0,.935,.821,.5)
  }

  // Wheels run in the local XY plane. Each is laced to two flanges,
  // with space between the stays for the derailleur and gear cluster.
  function bicycle(paint,basket=false){
    const crank=[-.161,.288,0],rear=[-.57,.338,0],front=[.57,.338,0]
    const collar=[-.31,.78,0],head=[.353,.79,0],fork=[.418,.672,0]
    const tube=(a,b,r=.018,c=paint)=>stock(a,b,r,c,c===paint?'haul':c===black?'tire':'galvanized')
    for(const [x,y] of [rear,front]){
      ring(x,y,0,.311,.028,0x464b43,0,32,'tire')
      ring(x,y,0,.286,.013,wire,0,32,'galvanized')
      cyl(x,y,0,.031,.127,wire,'metal',8,H)
      for(let j=0;j<28;j++){
        const a=j*TAU/28,b=a+(j%4<2?.78:-.78)
        stock([x+.027*Math.cos(b),y+.027*Math.sin(b),.046*(j%2?-1:1)],
          [x+.286*Math.cos(a),y+.286*Math.sin(a),0],.0016,j%3?wire:iron)
      }
      const f=x>0?1:-1
      stock([x+.11*f,y+.26,0],[x+.094*f,y+.232,0],.004,black)
      box(x-.21,y+.078,0,.033,.064,.016,amber,'metal',0,0,.92)
      shadow(x,.005,0,.37,.25,.5)
    }
    tube(crank,collar,.022)
    tube(crank,fork,.025);tube(fork,head,.026)
    tube(collar,head,.021)
    tube([-.274,.666,.013],[.385,.68,.013],.007,black)
    for(let side of [-1,1]){
      const axle=[-.57,.338,.058*side]
      const stay=[-.386,.69,side*.047],drop=[.444,.618,.048*side]
      tube(axle,stay,.012);tube(stay,collar,.012);tube(axle,[-.206,.291,.047*side],.014)
      tube([-.206,.291,.047*side],[-.161,.288,.043*side],.014)
      tube(fork,drop,.016);tube(drop,[.491,.413,.059*side],.016)
      tube([.491,.413,.059*side],[.57,.338,.059*side],.013)
      cyl(-.57,.338,.066*side,.016,.019,iron,'iron',6,H)
      cyl(.57,.338,.066*side,.016,.019,iron,'iron',6,H)
      const x=-.161+side*.116,y=.288-side*.112
      tube([-.161,.288,side*.08],[x,y,side*.08],.015,wire)
      cyl(x,y,side*.132,.012,.103,wire,'galvanized',6,H)
      for(const d of [-1,1]){
        box(x+d*.044,y,side*.131,.012,.026,.113,black,'tire')
        box(x,y,side*(.131+d*.049),.084,.021,.012,iron,'haul')
      }
      box(x+.051,y,side*.126,.006,.011,.075,amber,'haul')
      const handle=[.422,.914,side*.119],end=[.327,.949,side*.247]
      tube([.403,.914,0],handle,.015,wire)
      tube(handle,end,.014,wire)
      rod([.382,.925,side*.19],end,.022,black,'tire',8)
      tube(handle,[.384,.872,.197*side],.007,iron)
      const p=[.439,.845,side*.19],q=[.438,.70,.10*side]
      const cable=new T.CubicBezierCurve3(...[handle,p,q,side===1?fork:[.345,.785,-.027]].map(p=>new T.Vector3(...p)))
      mesh(new T.TubeGeometry(cable,7,.0032,4),0,0,0,black,'tire')
      tube([-.423,.833,.049*side],[-.326,.854,.029*side],.005,wire)
      tube([-.326,.854,.029*side],[-.238,.859,.03*side],.005,wire)
    }
    cyl(-.161,.288,0,.037,.194,iron,'metal',10,H)
    ring(-.161,.288,.073,.087,.011,wire,0)
    for(let i=0;i<5;i++)tube([-.161,.288,.073],[-.161+.089*Math.cos(i*TAU/5),.288+.089*Math.sin(i*TAU/5),.073],.009,wire)
    cyl(-.57,.338,.068,.043,.02,iron,'iron',12,H)
    tube([-.57,.381,.075],[-.161,.374,.075],.006,black)
    tube([-.57,.297,.075],[-.161,.201,.075],.006,black)
    tube(head,[.329,.898,0],.016,wire)
    tube([.329,.898,0],[.403,.914,0],.021,wire)
    tube(collar,[-.337,.875,0],.019,wire)
    // Pear-shaped hide above the saddle rails.
    const hide=new T.LatheGeometry([[.0006,-.153],[.065,-.139],[.09,-.105],[.085,-.064],
      [.048,.004],[.036,.106],[.0006,.128]].map(([r,x])=>new T.Vector2(r,x)),12)
    const hp=hide.attributes.position
    for(let i=0;i<hp.count;i++){
      const x=hp.getY(i)
      hp.setX(i,hp.getX(i)*(x>0?.65:.42)+.69*x*x)
    }
    hide.computeVertexNormals()
    mesh(hide,-.316,.883,0,paint===marine?0x524334:0x824531,'saddle',0,0,-H)
    box(-.365,.833,0,.034,.031,.089,lacquer,'metal')
    // Lock the seat tube to the parking post behind it.
    ring(-.192,.369,-.071,.141,.012,black,H,16,'tire')
    tube([-.328,.372,-.034],[-.311,.371,.016],.016,amber)
    if(basket){
      for(let h of [.703,.841,.866]){
        for(let s of [-1,1]){
          tube([.45,h,.166*s],[.708,h,.166*s],.008,iron)
          tube([.579+.129*s,h,-.166],[.579+.129*s,h,.166],.008,iron)
        }
      }
      for(let s of [-1,1]){
        tube([.57,.338,.056*s],[.686,.706,.126*s],.009,iron)
        for(let i=0;i<=6;i++){
          tube([.45+.043*i,.703,.166*s],[.45+.043*i,.866,.166*s],.005,iron)
          tube([.579+.129*s,.703,.054*(i-3)],[.579+.129*s,.866,.054*(i-3)],.005,iron)
        }
      }
      for(let i=0;i<5;i++)tube([.456,.703,.054*(i-2)],[.707,.703,.054*(i-2)],.006,iron)
      box(.58,.745,0,.204,.074,.271,0xb19467,'pulp')
      label(11,.58,.783,0,.186,.252,0,-H,0,.48)
      for(const x of [.518,.642]){
        for(const s of [-1,1])tube([x,.704,.137*s],[x,.791,.137*s],.004,iron)
        tube([x,.791,.137],[x,.791,-.137],.004,iron)
      }
    }
    u.solid(0,.398,0,1.74,.796,.139)
    u.solid(.383,.866,0,.21,.176,.485)
    shadow(0,.001,0,2.125,.55,.333)
  }

  function bag(x,y,z,r,color){
    // The folded seam pinches in below the knot. Sag and gathers differ
    // between sides even when the sack is settled on a flat pavement.
    const profile=[[.48,0],[.86,.11],[1,.53],[.97,.97],[.72,1.29],[.24,1.61],[.071,1.78],[.246,2.02],[.024,1.85]]
    const g=new T.LatheGeometry(profile.map(([s,h])=>new T.Vector2(s*r,h*r)),20)
    const {position:p,uv}=g.attributes,ao=[]
    const seed=rand()*TAU
    for(let i=0;i<p.count;i++){
      const a=Math.atan2(p.getX(i),p.getZ(i)),f=p.getY(i)/r
      const fold=Math.sin(6*a+seed+f*.62),pinch=1+(.057+f*.053)*fold+.062*Math.cos(4*a-seed)
      const light=(.48+.25*f+.21*fold)*(i%profile.length===8?.35:1)
      ao.push(light,light,light)
      uv.setY(i,f/2.02)
      p.setXYZ(i,p.getX(i)*pinch+r*.116*f*(f-1),p.getY(i)*(1+.034*Math.sin(a+f)*(f>1.9?2:f>1.6?0:1)),
        p.getZ(i)*.915*pinch-r*.058*f)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(ao,3))
    g.computeVertexNormals()
    mesh(g,x,y,z,color,'film')
    cyl(x+.161*r,y+1.78*r,z-.103*r,.129*r,.092*r,0xb2783b,'cloth',8)
    stock([x+.19*r,y+1.78*r,z-.1*r],[x+.406*r,y+1.802*r,z-.162*r],.0034,brass,'cloth')
    if(y<.01)shadow(x,.001,z,3.24*r,2.61*r,.5)
  }
  function bottle(x,y,z,a,style){
    at(x,y,z,a,()=>{
      const col=[0x2b5641,0x6c8581,0x795529][style]
      const g=new T.LatheGeometry([[.001,-.078],[.03,-.082],[.036,-.075],[.036,.077],[.017,.113],
        [.015,.171],[.018,.181]].map(([r,h])=>new T.Vector2(r,h)),10)
      mesh(g,0,.036,0,col,'metal',H)
      cyl(0,.036,.188,.018,.016,brass,'haul',9,H)
      label(12+style,0,.036,-.003,.154,.053,0,-H,0,-.0368)
    })
  }
  function cart(loaded){
    // Tapered market trolley. Wire sides share top/bottom rails with the
    // folding rear panel. A bent tubular chassis supports both caster pairs.
    const tube=(a,b,r=.009,c=wire)=>stock(a,b,r,c,c===lacquer?'haul':'galvanized',r<.006?3:r<.014?4:6)
    const rect=(x0,x1,y0,y1,w)=>{
      for(let s of [-1,1]){
        tube([x0,y0,w*s],[x1,y1,w*.84*s],.011)
        tube([x0,y0,w*s],[x0,y0,0],.009)
        tube([x1,y1,w*.84*s],[x1,y1,0],.009)
      }
    }
    rect(-.466,.474,.196,.145,.256)
    rect(-.385,.356,.416,.457,.273)
    for(let j=1;j<5;j++){
      const f=j/5
      rect(-.385-.013*f,.356+.092*f,.416+.459*f,.457+.397*f,.273+.029*f)
    }
    rect(-.398,.448,.875,.854,.302)
    for(const s of [-1,1]){
      tube([-.332,.187,s*.239],[-.559,.986,s*.296],.024,iron)
      tube([-.31,.193,s*.24],[-.118,.431,s*.26],.018,iron)
      tube([-.398,.875,s*.302],[-.559,.986,s*.296],.016)
      tube([-.391,.834,s*.3],[.438,.819,s*.253],.009,lacquer)
      tube([.448,.854,s*.253],[.356,.457,s*.229],.011)
      for(let j=0;j<20;j++){
        const f=j/20
        tube([-.385+.741*f,.416+.041*f,.273*s*(1-.16*f)],[-.398+.846*f,.875-.021*f,.302*s*(1-.16*f)],.0039)
      }
      for(let i=s===1?0:1;i<6;i++){
        const f=i/6
        tube([-.385,.416,.273*f*s],[-.398,.875,.302*f*s],.005)
        tube([.356,.457,.229*f*s],[.448,.854,.253*f*s],.005)
        tube([-.385,.416,.273*f*s],[.356,.457,.229*f*s],.005)
      }
      for(const [x,y,z] of [[-.4,.196,.243],[.397,.152,.22]]){
        const Z=z*s
        cyl(x,.062+y*.5,Z,.029,y-.113,iron,'iron',8)
        for(const side of [-1,1])box(x-.01,.097,Z+side*.026,.032,.084,.008,wire,'galvanized',0,0,-.287)
        cyl(x-.021,.061,Z,.061,.041,black,'tire',12,H)
        cyl(x-.021,.061,Z,.032,.046,wire,'galvanized',9,H)
        cyl(x-.021,.061,Z,.011,.074,iron,'iron',6,H)
        shadow(x-.021,.003,Z,.213,.14,.5)
      }
      at(.04,.668,.273*s,s===1?.058:PI-.058,()=>{
        box(0,0,0,.394,.119,.015,lacquer,'haul')
        label(8,0,0,.01,.386,.11)
      })
      cyl(-.559,.986,.308*s,.026,.03,iron,'iron',8,H)
      stock([-.331,.188,.241*s],[-.385,.416,.273*s],.016,wire)
      stock([-.331,.188,.241*s],[.166,.448,.232*s],.015,wire)
    }
    cyl(-.559,.986,0,.022,.598,lacquer,'haul',12,H)
    if(loaded){
      bag(-.17,.428,.025,.188,0x343635)
      box(.18,.549,.003,.295,.188,.363,0xba925e,'pulp',0,0,.055)
      for(let i=0;i<5;i++)box(.182,.65+.015*i,.004,.279,.015,.354-i*.004,i%2?0xada078:0x968768,'pulp',0,.008*(i-2),.055)
      label(11,.181,.719,.004,.27,.336,-.055,-H,0,.46)
      for(const x of [.095,.253]){
        const y=.726+(x-.182)*.055
        for(const s of [-1,1])stock([x,y-.088,.18*s],[x,y,.18*s],.004,iron,'cloth')
        stock([x,y,-.18],[x,y,.18],.004,iron,'cloth')
      }
      bottle(-.289,.433,-.185,-.3,0)
    }
    u.solid(-.04,.504,0,.992,.911,.546)
    shadow(0,0,0,1.317,.89,.5)
  }

  function bin(){
    // Green wire litter basket. Concentric rings hold each diagonal strap.
    cyl(0,.052,0,.246,.102,patina,'haul',18)
    for(const [r,h] of [[.244,.097],[.278,.441],[.316,.824],[.32,.862]])ring(0,h,0,r,.018,patina,H,18,'haul')
    for(let j=0;j<18;j++){
      const a=TAU*j/18
      for(const s of [-1,1]){
        stock([.24*Math.cos(a),.088,.24*Math.sin(a)],[.315*Math.cos(a+s*.42),.84,.315*Math.sin(a+s*.42)],.009,patina,'haul')
      }
    }
    for(const s of [-1,1]){
      stock([s*.301,.844,-.126],[s*.35,.779,-.108],.012,iron)
      stock([s*.301,.844,.126],[s*.35,.779,.108],.012,iron)
      stock([s*.35,.779,-.108],[s*.35,.779,.108],.012,patina,'haul')
      for(const v of [-1,1])cyl(.181*s,.674+v*.051,.317,.008,.009,iron,'galvanized',6,H)
    }
    bag(0,.102,-.025,.238,0x343438)
    bag(-.025,.493,.036,.216,0x494638)
    box(0,.674,.298,.41,.151,.028,patina,'haul')
    label(7,0,.674,.315,.399,.142)
    u.solid(0,.43,0,.598,.871,.598)
    shadow(0,.002,0,.947,.947,.5)
  }
  function crates(n){
    for(let i=0;i<n;i++){
      at(0,i*.263,0,i*.128,()=>{
        const c=i?0x28514b:0x933c2d
        box(0,.014,0,.384,.028,.385,c,'metal')
        for(let y of [.04,.137,.23,.253])for(let s of [-1,1]){
          box(.184*s,y,0,.02,.026,.389,c,'metal')
          box(0,y,.186*s,.356,.026,.018,c,'metal')
        }
        for(let j=-3;j<=3;j++)for(let s of [-1,1]){
          box(.181*s,.135,j*.058,.013,.221,.016,c,'metal')
          box(j*.058,j===0?.081:.135,.18*s,.018,j===0?.115:.221,.014,c,'metal')
        }
        for(let s of [-1,1]){
          box(0,.221,.187*s,.122,.041,.024,c,'metal')
          box(0,.205,s*.19,.111,.012,.03,c,'metal')
          at(.199*s,.101,0,s*H,()=>label(8,0,0,0,.245,.066))
          box(.188*s,.101,0,.019,.074,.258,c,'metal')
        }
      })
    }
    shadow(0,0,0,.66,.68,.5)
    u.solid(0,.132*n,0,.395,.264*n,.394)
  }
  function newsstand(){
    box(0,.046,0,.59,.091,.471,iron,'iron')
    box(0,.284,0,.45,.402,.355,0x893b31,'haul')
    box(0,.852,0,.601,.754,.446,lacquer,'haul')
    box(0,1.249,0,.634,.057,.484,0x994535,'haul')
    box(0,1.21,.24,.631,.02,.032,iron,'galvanized')
    box(-.078,.844,.232,.418,.637,.027,0x332e26,'metal')
    label(11,-.082,.849,.247,.357,.435,0,0,0,.32)
    label(9,-.078,1.126,.256,.393,.108)
    for(const s of [-1,1]){
      box(-.078+s*.202,.844,.259,.038,.649,.025,iron,'metal')
      box(-.078,.844+s*.31,.267,.401,.037,.025,iron,'metal')
      at(s*.304,.863,0,s*H,()=>label(9,0,.14,0,.399,.15))
    }
    box(.213,.906,.249,.116,.402,.056,wire,'galvanized')
    for(const s of [-1,1]){
      cyl(-.078+s*.134,1.147,.277,.017,.08,brass,'iron',7,0,0,H)
      for(const v of [-1,1])cyl(.213+s*.044,.905+v*.185,.281,.006,.01,iron,'iron',6,H)
    }
    box(.213,.968,.29,.067,.013,.026,black,'metal')
    cyl(.208,.791,.291,.026,.024,brass,'metal',7,H)
    for(const x of [-.168,.034])box(x,.574,.296,.022,.022,.119,wire,'metal')
    box(-.067,.574,.342,.231,.024,.027,wire,'metal')
    shadow(0,0,0,1.12,.943,.5)
    u.solid(0,.638,0,.62,1.274,.491)
  }
  const shard=new T.TetrahedronGeometry(1)
  shard.scale(.043,.003,.018)
  function spill(count){
    for(let j=0;j<count;j++){
      const a=j*2.39,d=.13+.21*Math.sqrt(j)
      at(d*Math.cos(a),0,d*Math.sin(a),TAU*rand(),()=>{
        if(j===0||j===4){
          const s=.84+.43*rand()
          label(11,0,.005,0,.271*s,.368*s,0,-H,.012,j?.83:.45)
          box(0,.002,0,.275*s,.004,.372*s,0xb7a77e,'pulp')
        }else if(j%4===3)bottle(0,0,0,rand(),j%3)
        else if(j%4===1){
          const shade=j%3?lacquer:marine
          cyl(0,.034,0,.033,.109,shade,'metal',11,H)
          cyl(0,.034,0,.029,.117,wire,'galvanized',10,H)
          cyl(.007,.034,.059,.009,.002,black,'iron',7,H)
          box(-.008,.034,.06,.014,.007,.003,iron,'galvanized')
          label(12+j%2,0,.034,0,.154,.052,0,-H,0,-.0341)
        }else{
          for(let i=0;i<5;i++)mesh(shard,.3*rand()-.15,.006,.225*rand()-.112,rand()>.4?0x78aba3:0xd4d2b0,'metal',0,rand()*PI)
        }
      })
    }
  }
  function refuse(){
    bin()
    bag(.479,0,.083,.218,0x333534);bag(.419,0,-.307,.18,0x414339)
    u.solid(.434,.176,-.081,.438,.352,.797)
  }
  function bikeStand(color,basket){
    at(0,0,-.075,0,()=>parking())
    at(.219,0,.062,.056,()=>bicycle(color,basket))
  }
  function metro(){
    for(const s of [-1,1]){
      cyl(.529*s,1.25,0,.048,2.5,patina,'haul')
      cyl(.529*s,.119,0,.083,.231,iron,'iron')
      cyl(.529*s,2.52,0,.072,.063,iron,'iron')
      u.solid(.529*s,1.254,0,.11,2.51,.11)
      shadow(.529*s,0,0,.46,.46,.5)
    }
    box(0,1.972,0,1.064,.819,.063,black,'haul')
    for(const s of [-1,1]){
      box(0,1.972+s*.408,0,1.064,.029,.085,patina,'haul')
      for(let h of [1.625,2.321])cyl(.529*s,h,0,.063,.054,iron,'galvanized',10)
    }
    for(let s of [-1,1]){
      at(0,1.97,.034*s,s===1?0:PI,()=>label(10,0,0,0,1.017,.766))
    }
    u.solid(0,1.972,0,1.064,.819,.088)
  }

  k.stage('Submerged street furniture',30)
  // Delivery run cut short outside the bodega.
  at(-7.182,walk,-10.527,H,()=>bikeStand(amber,true))
  at(-7.097,walk,-13.172,.163,()=>crossing(0,1))
  at(-7.18,walk,-5.993,H,refuse)
  at(-7.157,walk,-2.204,H,()=>hydrant(true))
  at(-5.51,road,-6.74,-.645,()=>cart(true))
  at(-4.376,road,-6.895,.42,()=>spill(12))
  at(-6.213,road,-8.069,-.345,()=>crates(2))

  at(7.132,walk,-4.161,-H+.573,newsstand)
  at(6.986,walk,-8.211,-.254,()=>parking(true))
  at(7.262,walk,1.798,-H,()=>bikeStand(marine,false))
  at(6.228,road,-10.844,.302,()=>crates(1))
  at(4.568,road,-10.385,0,()=>spill(11))
  at(-7.187,walk,5.838,H,()=>parking())
  at(-5.874,road,4.525,.62,()=>cart(false))
  at(-7.148,walk,-17.987,H-.173,lampPost)
  at(-7.117,walk,-23.855,-H,()=>hydrant())
  at(-7.161,walk,-26.2,H,newsstand)
  at(7.17,walk,-20.604,-H,refuse)
  at(7.168,walk,-29.821,-H,()=>bikeStand(0x6d8064,false))
  at(1.579,road,-25.186,-.42,()=>spill(11))

  // Poles have broken off below the newer surface lights. A sign by
  // the old green iron railing marks the sealed station entrance.
  at(-7.11,walk,-34.984,.123,()=>crossing(1,0,true))
  at(7.137,walk,-51.128,.044,()=>crossing(0,1))
  at(-4.718,road,-39.437,.991,()=>cart(false))
  at(-3.509,road,-37.704,.12,()=>spill(13))
  at(-7.184,walk,-54.989,H,metro)
  at(-7.186,walk,-56.067,H,newsstand)
  at(7.137,walk,-53.955,-H,()=>hydrant(true))
  at(6.148,road,-63.654,.154,()=>cart(true))
  at(4.479,road,-63.183,.348,()=>spill(9))
  at(-7.119,walk,-64.648,H,refuse)
  at(7.155,walk,-69.958,-H-.207,lampPost)
  at(-7.135,walk,-72.073,-.095,()=>parking(true))
  at(7.138,walk,-77.186,-H,()=>bikeStand(lacquer,true))
  at(-7.155,walk,-82.183,H,()=>hydrant())
  at(-5.697,road,-84.324,.123,()=>crates(2))
  at(-3.516,road,-86.414,1.177,()=>spill(12))
  at(-7.119,walk,-91.367,.169,()=>crossing(3,0))
  at(7.144,walk,-93.277,-H,newsstand)
}
