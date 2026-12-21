import * as T from 'three'
import {cycle} from './bike.js'

const pi=Math.PI,H=pi/2,metal='metal',rust='iron',paint='haul',galv='galvanized'
const tar=0x242522,lead=0x676965,zinc=0xbdbfb3,oxide=0x9f7053,ochre=0xffb62d,teal=0x4c665b
// City-owned standards, separate from the improvised lamp strings and
// navigation beacons. All glass, reflectors and legends use pigment alone.
// x, z, field repair number, street blade. The two older standards already
// have a deep footing and dive collider in depths.js.
const poles=[
  [-6.72,-50.8,0,'Ludlow'],[6.72,-35.5,1,'Stanton'],
  [6.96,-6.71,2,null],[-6.94,-12.85,3,null],
  [-6.97,10.84,4,'Rivington'],[6.95,-64.38,5,null],
  [-6.89,-74.65,6,null],[6.88,-96.46,7,'Delancey']
]

export function registerStandards(k){
  // Register after the timber piles have been extended into the street.
  for(const [x,z,id] of poles){
    const p=[x,z,.11]
    if(id<2)k.wall(x,.76,z,.185,4.93,.185)
    else{
      p.salvage=true
      k.wall(x,-1.1,z,.203,9.06,.203).salvage=true
    }
    k.pilings?.push(p)
  }
}

// A single opaque enamel sheet. The pedestrian display has
// unpowered orange and white dot matrices behind cracked smoked glass.
function signage(k){
  const slots={},W=1536,Y=1024
  const sheet=k.canvas(W,Y,c=>{
    let seed=3589
    const r=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
    const ivory='#e9e3cb',ink='#131a1b',red='#ae3127'
    function text(t,x,y,size,max,col=ivory,font='Arial, sans-serif'){
      c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
      c.font='bold '+size+'px '+font;c.fillText(t,x,y,max)
    }
    function strip(x,y,w,h,a){c.fillStyle=a;c.fillRect(x,y,w,h)}
    function tile(name,x,y,w,h,bg,fn,wear=.8){
      slots[name]=[x+4,Y-y-h+4,w-8,h-8]
      c.save();c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip();strip(0,0,w,h,bg);fn()
      c.globalAlpha=wear
      // Scored enamel, worn edges and rain washed oxides. The drip trails
      // begin at the fasteners and sheared edge of each individual blade.
      if(name!=='cross'){
        for(let i=0;i<w*.22;i++){
          const a=r()*w,b=r()*h,l=.5+35*r()**4
          c.lineWidth=.45+r();c.strokeStyle=i%4?'#4d413854':'#fef4d267'
          c.beginPath();c.moveTo(a,b);c.lineTo(Math.min(w,a+l),Math.max(0,b-l*r()*.71));c.stroke()
        }
        for(let x of [16,w-16]){
          for(let j=0;j<21;j++){
            const y=h*.5+r()*4
            strip(x+(r()-.5)*14,y,1+r()*1.4,(h-y)*r(),'#7d482217')
          }
        }
      }
      for(let i=0;i<w*h/95;i++){
        const a=r()*(w-7),b=r()*(h-7)
        strip(a,b,r()*4+.45,r()*4+.65,i%2?'#a0877044':'#372b2482')
      }
      for(let j=0;j<w*.2;j++){
        const a=r()*(w-11),b=r()**4*h*.22
        strip(a,h-2-b,r()*7+1,b+1,j%3?'#56281188':'#d6af815e')
        if(j%4===0)strip(a,0,1+r()*2,r()*h*.65,'#67321b44')
      }
      for(let x of [16,w-16]){
        strip(x-3,h*.5,7,7,'#483529')
        strip(x-2,h*.5,5,3,'#a89980')
        strip(x-3,h*.5+7,4,h*.5-7,'#50331f66')
      }
      c.restore()
    }
    for(const [i,name] of ['Stanton','Ludlow','Rivington','Delancey'].entries()){
      tile(name,0,152*i,720,152,i===1?'#195347':'#116247',()=>{
        c.lineWidth=4;c.strokeStyle=ivory;c.strokeRect(11,11,698,130)
        text(name,314,79,109,521)
        text('St',629,68,81,95)
      })
    }
    for(let i=0;i<2;i++)tile('way'+i,0,608+196*i,720,196,ivory,()=>{
      strip(12,12,696,172,ink)
      c.save();if(i){c.translate(720,0);c.scale(-1,1)}
      c.fillStyle=ivory;c.beginPath();c.moveTo(36,39);c.lineTo(548,39);c.lineTo(548,21)
      c.lineTo(679,98);c.lineTo(548,175);c.lineTo(548,158);c.lineTo(36,158);c.fill();c.restore()
      text('ONE WAY',i?415:305,104,89,451,ink)
    })
    tile('park',728,0,248,364,ivory,()=>{
      strip(11,11,226,135,red)
      text('NO',124,48,58,187);text('STANDING',124,111,49,213)
      text('7am – 7pm',124,188,38,188,red);text('EXCEPT SUNDAY',124,231,26,189,red)
      text('←',124,285,101,177,red);text('NYC   /   147821',124,337,15,187,ink)
    })
    tile('park2',980,0,248,364,ivory,()=>{
      strip(13,13,222,338,red);strip(18,18,212,327,ivory)
      text('NO',124,69,76,161,red);text('PARKING',124,131,49,196,red)
      text('Tuesday • Friday',124,193,29,193,red);text('8:30 – 10am',124,232,34,194,red)
      text('↔',124,284,102,195,red);text('STREET CLEANING',124,328,16,183,ink)
    })
    tile('press',1232,0,304,362,'#c9bb9b',()=>{
      strip(8,8,288,62,'#762525')
      text('The Ledger',152,40,44,260,ivory,'Georgia, serif')
      text('FERRY SERVICE',152,102,31,267,ink)
      text('SUSPENDED',152,139,48,258,ink)
      strip(18,165,267,98,'#656760')
      for(let j=0;j<15;j++)strip(19+j*18,210-r()*43,16,54,'#262b2c')
      strip(18,230,267,36,'#474e4d')
      for(let j=0;j<30;j++)strip(31+r()*192,232+r()*30,r()*56,1,ivory)
      for(let j=0;j<11;j++)for(let x=18;x<280;x+=91)strip(x,275+j*6,49+r()*37,4,ink)
    })
    tile('cross',728,372,462,380,'#141615',()=>{
      text("DON'T",231,85,141,396,'#653e30')
      text('WALK',231,261,162,398,'#77776c')
      c.fillStyle='#090a0bc9'
      for(let x=2;x<462;x+=7)c.fillRect(x,0,2.4,378)
      for(let y=2;y<380;y+=7)c.fillRect(0,y,462,2.4)
      for(let n=0;n<10;n++){
        const a=n*.632;c.beginPath();c.moveTo(121,184)
        for(let i=1;i<=7;i++)c.lineTo(121+Math.cos(a)*14*i+r()*9,184+Math.sin(a)*19*i+r()*10)
        c.lineWidth=1.8;c.strokeStyle='#979285ab';c.stroke()
      }
    },.37)
    tile('contract',1196,372,340,380,'#213539',()=>{
      text('CITY OF',170,64,43,250);text('NEW YORK',170,111,66,298)
      strip(24,162,292,6,ivory)
      text('FACADE REPAIRS',170,198,35,271)
      text('SITE SAFETY',170,238,31,264)
      text('PERMIT  4715-B',170,281,24,256)
      text('CALL 311',170,337,44,262)
    })
    tile('hazard',728,760,804,132,ivory,()=>{
      for(let j=0;j<7;j++){
        const a=112*j+8
        c.fillStyle='#d25e23';c.beginPath();c.moveTo(a,126);c.lineTo(a+54,126)
        c.lineTo(a+110,4);c.lineTo(a+56,4);c.fill()
      }
    })
    tile('power',728,899,122,68,ivory,()=>{
      strip(5,5,112,29,red);text('DANGER',61,21,22,99);text('HIGH VOLTAGE',61,48,18,98,ink)
    })
    // Put the old traffic light's moulded fresnel prisms in the space
    // next to the warning sticker. Lens colour comes from the glass.
    c.save();c.translate(907,957)
    strip(-53,-53,106,106,'#393533')
    for(let j=0;j<13;j++)for(let i=0;i<13;i++){
      const x=i*8-52,y=j*8-52
      strip(x,y,7.4,7.6,'#afa599');strip(x,y+3,7.4,3,'#ede4d8')
      strip(x+1,y+1,2,3,'#ffffff96')
    }
    for(let j=0;j<8;j++){
      c.beginPath();c.arc(0,0,5+j*6,0,pi*2);c.lineWidth=1;c.strokeStyle='#1b1d244d';c.stroke()
    }
    c.restore()
    tile('news',966,899,570,118,'#86201a',()=>text('The Ledger',285,63,91,512,ivory,'Georgia, serif'))
  },{roughness:.66,metalness:.16})
  function stamp(name,x,y,z,w,h,yaw=0,roll=0){
    const [u,v,s,t]=slots[name],g=new T.PlaneGeometry(w,h),a=g.attributes.uv
    for(let i=0;i<4;i++)a.setXY(i,(u+a.getX(i)*s)/W,(v+a.getY(i)*t)/Y)
    k.mesh(g,x,y,z,0xffffff,sheet,0,yaw,roll)
  }
  stamp.sheet=sheet
  return stamp
}

function fixtures(k,stamp){
  const {box,rod,mesh,cyl,at}=k
  const loose=(x,y,z)=>k.looseHardware.push(k.world(x,y,z))
  function cable(path,size=.012,tint=tar,n=9,mat=metal){
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
    const tube=new T.TubeGeometry(curve,n,size,size>.032?7:4)
    const uv=tube.attributes.uv,scale=mat===paint?1.2:.7
    const span=curve.getLength()/scale
    for(let i=0;i<uv.count;i++){
      const band=(uv.getY(i)*pi*2*size+path[0][0]%scale)/scale
      uv.setXY(i,band,(path[0][1]%scale)/scale+uv.getX(i)*span)
    }
    mesh(tube,0,0,0,tint,mat)
  }
  function plate(name,y,w,h,angle=0,tilt=0){
    at(0,y,0,angle,()=>{
      for(const s of [-1,1]){
        box(0,0,s*.119,w,h,.023,lead,galv,0,0,tilt)
        box(0,0,s*.09,.214,.077,.043,zinc,rust)
        // Dome-head carriage bolts in the rolled edges of the blade.
        for(const end of [-1,1]){
          const u=(w*.5-(w>1?.026:.019))*end
          cyl(u*Math.cos(tilt),u*Math.sin(tilt),s*.135,.0105,.009,zinc,galv,6,s*H,0,0,.007)
        }
        stamp(s<0&&name==='way0'?'way1':name,0,0,s*.133,w-.006,h-.006,s<0?pi:0,s*tilt)
      }
    })
  }
  function pendant(id,y){
    // Top hoods are thin, open castings with scratched black insides.
    const center=y-.757,missing=id===0
    const yaw=[.32,-.08,-.335,.11,.45,0,0,-.14][id]
    at(-2.06,center,0,yaw,()=>{
      // Extend the swivel shaft through the housing. Its full extent
      // keeps the connection in the same visibility tier as the pendant.
      cyl(0,.205,0,.063,1.127,lead,rust,8)
      cyl(0,.757,0,.087,.163,ochre,paint,10,H)
      cyl(0,.757,.084,.038,.025,zinc,galv,6,H)
      cyl(0,.567,0,.083,.044,oxide,rust,8)
      for(const y of [-.18,.18])box(0,y,-.027,.369,.022,.219,tintFor(id),metal)
      for(let s of [-1,1]){
        box(.129*s,0,-.076,.039,1.008,.074,ochre,paint)
        box(.164*s,.074,.019,.037,.384,.114,oxide,rust)
      }
      for(let i=-1;i<=1;i++){
        const h=.355*i,empty=i===-1&&missing
        const tint=tintFor(id)
        box(0,h,0,.35,.351,.272,tint,paint)
        box(0,h,.139,.341,.34,.023,0xb36e17,rust)
        box(0,h,.154,.334,.334,.021,tint,paint)
        box(-.159,h,.153,.041,.144,.042,oxide,rust)
        box(.168,h-.05,.165,.031,.065,.027,zinc,galv)
        for(const s of [-1,1])cyl(s*.151,h+.137,.167,.012,.018,zinc,galv,6,H)
        cyl(0,h,.172,.156,.022,tar,metal,14,H)
        if(!empty){
          const broken=i===id%3-1
          const filter=[0x358078,0xad6b2f,0x9b3230][i+1]
          const lens=new T.CircleGeometry(.135,16),p=lens.attributes.position
          if(broken)for(let j=0;j<6;j++){
            const f=j%2?.31:.7
            p.setXY(2+j,p.getX(2+j)*f,p.getY(2+j)*f)
          }
          p.setZ(0,.028)
          const uv=lens.attributes.uv
          for(let j=0;j<uv.count;j++){
            uv.setXY(j,(907+p.getX(j)*378)/1536,(67+p.getY(j)*378)/1024)
          }
          lens.computeVertexNormals()
          mesh(lens,0,h,.185,filter,stamp.sheet)
          // Open rolled rim. Only the outer half of the bead stands
          // proud of the filter seat and can catch a reflection.
          const lip=new T.TorusGeometry(.141,.007,2,16)
          const rp=lip.attributes.position,rn=lip.attributes.normal
          for(let j=17;j<rp.count;j++){
            const a=(j%17)*pi/8,b=Math.floor(j/17)*H
            const rad=.141+.007*Math.cos(b)
            rp.setXYZ(j,rad*Math.cos(a),rad*Math.sin(a),.007*Math.sin(b))
            rn.setXYZ(j,Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b))
          }
          mesh(lip,0,h,.186,broken?oxide:lead,galv)
          // A crushed reflector catches a few highlights inside the
          // broken opening. No emissive texture, point light or halo.
          if(broken){
            const shards=new T.RingGeometry(.018,.123,5,1,.38,1.97)
            const v=shards.attributes.position
            for(let j=0;j<6;j++){
              const d=j%2?.45:.88
              v.setXYZ(j+6,v.getX(j+6)*d,v.getY(j+6)*d,(j%2-.5)*.006)
            }
            shards.computeVertexNormals()
            mesh(shards,0,h,.186,0x847c6c,metal)
          }
          const arc=broken?2.46:pi*1.14
          for(const lining of [true,false]){
            const hood=new T.CylinderGeometry(lining?.145:.148,lining?.149:.152,.187,10,1,true,-arc/2,arc)
            const uv=hood.attributes.uv
            for(let j=0;j<uv.count;j++)uv.setXY(j,.37*id+uv.getX(j)*.125*arc,.18*i+uv.getY(j)*.156)
            hood.rotateX(-H)
            if(lining){
              const ix=hood.index
              for(let j=0;j<ix.count;j+=3){
                const q=ix.getX(j);ix.setX(j,ix.getX(j+1));ix.setX(j+1,q)
              }
              for(let j=0;j<hood.attributes.normal.count;j++){
                const a=hood.attributes.normal;a.setXYZ(j,-a.getX(j),-a.getY(j),-a.getZ(j))
              }
            }
            mesh(hood,0,h,.267,lining?tar:ochre,paint,broken?.223:0,0,broken?.36:0)
          }
          const bead=new T.RingGeometry(.149,.152,10,1,H-arc*.5,arc)
          bead.translate(0,0,.0935)
          mesh(bead,0,h,.267,broken?oxide:zinc,galv,broken?.223:0,0,broken?.36:0)
        }else cable([[0,h,.189],[.08,h-.1,.25],[.06,h-.32,.24],[-.03,h-.5,.22]],.009,oxide)
      }
      box(.005,0,-.148,.245,1.015,.032,ochre,paint)
      for(const h of [-.35,0,.35])box(0,h,-.17,.207,.053,.025,0xbd801d,paint)
      loose(0,0,0)
    })
  }
  function tintFor(id){return id===4?0xe89b22:ochre}
  function pedestrian(id){
    const y=id===0?.228:1.05
    cable([[-.44,y-.21,0],[-.44,y-.29,0],[-.377,y-.32,0],[-.139,y-.32,0],
      [-.052,y-.236,0],[-.036,y+.215,0],[-.139,y+.32,0],[-.377,y+.32,0],
      [-.44,y+.29,0],[-.44,y+.21,0]],.034,lead,14)
    for(const s of [-1,1]){
      cyl(-.444,y+s*.275,0,.044,.125,zinc,galv)
    }
    at(-.444,y,0,id===0?.53:-.29,()=>{
      box(0,0,0,.558,.46,.248,ochre,paint)
      box(0,0,.125,.54,.446,.031,lead,rust)
      stamp('cross',0,0,.143,.506,.414)
      box(0,.22,.195,.554,.025,.16,0xce8f2b,paint,id===0?.065:-.06)
      for(const s of [-1,1])box(s*.263,0,.185,.021,.423,.099,0xb97c26,paint)
      for(let j=0;j<4;j++)box(0,.083-.023*j,-.13,.28,.009,.012,lead,rust)
    })
    if(id===0)k.wall(-.445,y,0,.557,.468,.439).salvage=true
  }
  function cobra(id){
    // Collapsed davit on the northern bank. The intact curves follow
    // the two different arm radii of the short and long outreach masts.
    const bent=id===6,broken=id===2||id===6||id===4
    const h=bent?.46:id===1?4.78:id===3?5.98:5.29
    const base=bent?1.87:3.19
    const end=bent?-3.36:-2.97
    cable([ [0,base-.03,0],bent?[-.126,2.043,0]:[-.013,base+.29,0],bent?[-.463,1.83,0]:[-.31,base+.365+(h-base)*.335,0],
      [-1.21,.74*h+.26*base+.163,0],[end+.48,h,0],[end,h,0] ],.064,0xc1b9a8,12,paint)
    if(!bent)rod([0,base+.09,0],[-1.21,.74*h+.26*base+.163,0],.028,lead,galv)
    cable([[0,base-.14,.04],[-.362,base-.15,.068],[-.964,bent?.721:h-1.14,.083],[end-.14,h-.076,0]],.014,tar,11)
    // Pressed cobrahead casing, gasket seam, charred reflector,
    // photocell and dangling supply on the fixtures with blown covers.
    at(end-.24,h-.055,0,0,()=>{
      const sections=[[-.51,.048,.065],[-.367,.202,.091],[-.013,.239,.113],[.262,.162,.106],[.412,.085,.061]]
      const arr=[],idx=[],uv=[]
      for(let i=0;i<sections.length;i++){
        const [x,w,v]=sections[i]
        for(let j=0;j<8;j++){
          const a=j*pi/4
          arr.push(x,v*Math.sin(a),w*Math.cos(a));uv.push(i*.25,j*.125)
          const a0=i*8+j,b0=i*8+(j+1)%8
          if(i)idx.push(a0-8,a0,b0,b0,b0-8,a0-8)
        }
      }
      for(let i=1;i<7;i++)idx.push(0,i,i+1,32,33+i,32+i)
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(arr,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(idx)
      mesh(g,0,0,0,0xafa99a,paint,0,0,bent?.182:.09)
      // Photocell with a translucent cap, cast latch and a folded
      // alloy band retaining the reflector against its neoprene gasket.
      cyl(.132,.098,0,.066,.062,lead,galv)
      cyl(.132,.142,0,.056,.036,0x73999d,metal,8,0,0,0,.049)
      box(-.487,-.058,0,.074,.028,.081,zinc,galv,0,0,.14)
      for(const side of [-1,1]){
        const lip=[[-.46,-.052,.1],[-.31,-.071,.197],[-.042,-.064,.225],[.2,-.034,.17],[.35,-.011,.1]]
        cable(lip.map(([x,y,z])=>[x,y,z*side]),.008,lead,5,galv)
      }
      k.ball(-.117,-.064,0,.331,.055,.2,tar,metal,7)
      if(!broken)k.ball(-.117,-.089,0,.271,.075,.169,0x637072,galv,9)
      else{
        cable([[.11,-.084,0],[-.027,-.299,.14],[-.245,-.501,.093],[-.31,-.715,.061]],.012,0xa66540)
        cable([[.113,-.084,.008],[-.043,-.257,.062],[-.156,-.473,.042],[-.155,-.574,.084]],.01,tar)
      }
      if(bent)k.wall(-.06,-.04,0,.91,.46,.43).salvage=true
    })
    if(bent){
      k.wall(-2.35,.816,0,2.098,.787,.147).salvage=true
      loose(-3,h,0)
    }
  }
  for(const [x,z,id,blade] of poles){
    const bent=id===6
    at(x,0,z,x<0?pi:0,()=>{
      const base=id<2?-1.48:-5.63,h=bent?1.9:3.303
      cyl(0,(h+base)*.5,0,.148,h-base,0xb0aea3,paint,11,0,0,0,.082)
      if(id>1){
        cyl(0,base+.091,0,.255,.18,lead,rust,9)
        cyl(0,base+.52,0,.201,.683,teal,paint,9,0,0,0,.153)
        cyl(0,base+.912,0,.184,.083,oxide,rust,9)
      }
      cyl(0,-.262,0,.151,.909,0x4c5434,rust,10,0,0,0,.121)
      for(const s of [-1,1])cyl(0,s*.159,0,.149,.053,oxide,rust)
      for(const y of bent?[1.64,h-.05]:[1.79,2.86,h-.05])cyl(0,y,0,.124,.103,lead,galv)
      if(bent){
        plate('way0',.093,1.144,.302,-.21,-.42)
        k.wall(0,.09,0,1.092,.647,.346).salvage=true
      }
      if(!bent&&id!==5){
        // Service fuse, hinge knuckles and retaining screws are visible
        // at waist height on the failing standards.
        for(const j of [-1,1]){
          cyl(.13,.875+.17*j,.269,.012,.082,oxide,rust,6)
          if(id%2){
            box(-.032,.875+.073*j,.285,.093,.071,.035,0x989389,galv)
            cyl(-.032,.875+.073*j,.305,.016,.014,tar,metal,6,H)
          }else cyl(-.086,.875+.204*j,.299,.009,.012,zinc,galv,6,H)
        }
        box(0,.875,.17,.271,.531,.163,0x928d80,paint)
        box(0,.875,.258,.246,.504,.025,0x423b33,rust)
        if(id%2){
          box(.198,.875,.353,.263,.486,.027,zinc,galv,0,-.949)
          cable([[.046,1.066,.276],[.13,.706,.335],[.034,.385,.263],[-.035,.303,.208]],.009,tar)
          cable([[.035,.98,.283],[.114,.77,.349],[-.014,.61,.354],[-.057,.81,.262]],.009,0x955426)
        }else{
          box(0,.875,.282,.237,.48,.029,zinc,galv)
          stamp('power',0,.936,.298,.206,.1)
        }
      }
      if(id===0||id===1||id===2||id===4||id===7){
        rod([.125,3.18,0],[-2.282,3.18,0],.048,zinc,galv,9)
        for(let y of [2.85,3.18]){
          box(-.077,y,.006,.131,.169,.198,lead,rust)
          for(let s of [-1,1])cyl(-.09,y,.112*s,.029,.034,zinc,galv,6,H)
        }
        rod([0,2.85,0],[-1.23,3.18,0],.026,lead,galv)
        cable([[.01,3.189,.058],[-.73,3.025,.072],[-1.33,3.113,.057],[-2.054,3.17,.051]])
        pendant(id,3.18)
        pedestrian(id)
      }
      if(blade)plate(blade,2.268,1.494,.299,id===4?.6:-.21,id===0?-.13:.017)
      if(id===0||id===1||id===4)plate('way0',1.781,1.013,.264,id===1?-.27:.31,id===0?.196:-.042)
      if(id===3||id===2||id===5){
        plate(id===3?'park':'park2',2.11,.398,.589,id===3?1.234:-.844,id===2?-.281:.095)
        loose(0,2.11,0)
      }
      if(id!==0&&id!==7)cobra(id)
      else{
        cable([[0,3.3,0],[-.03,3.68,0],[-.242,3.786,.021],[-.35,3.67,.06]],.059,lead,7)
        cable([[-.35,3.67,.06],[-.383,3.588,.104],[-.42,3.166,.092],[-.56,2.654,.14]])
      }
    })
  }
  // Put slack into the two cut feeder lines. Stay clear of the lower
  // festoon lighting, their perches, rooftop bridges and escape landings.
  for(const [x,z,d,dx] of [[-6.94,-12.85,-10,-6.25],[6.95,-64.38,-9,6.2]]){
    const s=Math.sign(x)
    for(const o of [0,.167])cable([[x,3.267,z],[dx,3.69+o,z+d*.38],[dx,4.612+o,z+d*.83],[9.979*s,5.677+o,z+d]],.016,tar,17)
    box(9.921*s,5.687,z+d,.167,.436,.342,lead,rust)
  }
}

export function street(k){
  k.looseHardware=[]
  const stamp=signage(k)
  fixtures(k,stamp)
  furniture(k,stamp)
}
function furniture(k,stamp){
  const {box,cyl,ball,mesh,rod,at,beam,shadow}=k
  const loose=(x,y,z)=>k.looseHardware.push(k.world(x,y,z))
  function bend(path,r,c=oxide,n=9,m=rust){
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v))),n,r,5),0,0,0,c,m)
  }

  // Residents retrieved part of the old sidewalk equipment. Steel angles
  // anchored into the dock fascia keep everything clear of the footpath.
  function ledge(side,z,w,d,h,fn){
    at(side*(7.6-d*.5),h,z,-side*H,()=>{
      for(let s of [-1,1]){
        const x=w*.373*s
        box(x,-.078,-.042,.079,.082,d+.116,oxide,rust)
        const top=.914-h,bottom=h<0?-.545:-.696
        box(x,(top+bottom)*.5,-d*.5-.023,.085,top-bottom,.077,lead,rust)
        beam([x,-.096,d*.4],[x,bottom+.016,-d*.5-.031],.044,.044,lead,rust)
        cyl(x,.838-h,-d*.5+.019,.036,.026,zinc,galv,6,H)
      }
      for(let i=-1;i<=1;i++)box(0,-.027,(d/3)*i,w,.054,d/3-.006,i===1?0xb59c7e:0xb9aa8b,'timber')
      // Most shelves are at deck height. One press rack and one hydrant
      // are half underwater, with surface and diving collision coverage.
      k.wall(0,.36,0,w,.834,d).salvage=true
      fn()
    })
  }
  function newspaper(col,broken){
    box(0,.054,0,.434,.108,.36,oxide,rust)
    box(0,.313,0,.237,.416,.23,col,paint)
    box(0,.774,0,.54,.574,.399,col,paint)
    box(0,1.07,0,.561,.055,.421,oxide,rust)
    box(0,.785,.203,.485,.41,.018,tar,metal)
    box(0,.92,.218,.468,.108,.031,col,paint)
    stamp('news',0,.918,.236,.447,.093)
    for(let s of [-1,1])box(.232*s,.723,.222,.023,.295,.023,lead,rust)
    for(let i=0;i<6;i++)box(0,.598+.006*i,.219,.401-i*.004,.005,.032,i%2?0x918270:0xd6c69f,'pulp',0,.004*i)
    for(const x of [-.241,.241])cyl(x,.785,.232,.011,.009,zinc,galv,6,H)
    box(.157,.732,.226,.059,.124,.036,0xa89573,galv)
    box(.16,.754,.247,.031,.006,.003,tar,metal)
    cyl(.16,.711,.25,.014,.013,0xcaba95,galv,6,H)
    if(!broken){
      stamp('press',-.089,.751,.218,.199,.229)
      stamp('press',.098,.753,.22,.177,.223,0,-.064)
    }else{
      box(0,.596,.307,.452,.208,.015,col,paint,1.44)
      loose(0,.59,.361)
    }
    // Hasp, handle, coin slot and the small inspection decal.
    box(.182,.725,.241,.017,.107,.057,zinc,galv)
    box(0,.974,-.206,.465,.116,.015,col,paint)
    stamp('news',0,.976,-.216,.443,.089,pi)

    box(.276,.793,0,.036,.136,.207,tar,metal)
    stamp('news',.295,.802,.003,.195,.041,H)
    shadow(0,.001,0,.621,.478,.5)
  }
  function standpipe(worn){
    // Repurposed hydrant with a riser through the boards, missing the
    // large pumper cap and one of the smaller side plugs.
    const body=worn?0x546261:0xc44829
    cyl(0,-.437,0,.115,.974,0x87644a,rust)
    cyl(0,.326,0,.124,.606,body,paint,12)
    for(const [h,r] of [[.033,.195],[.137,.142],[.184,.157],[.581,.162],[.651,.171]]){
      cyl(0,h,0,r,.061,oxide,rust,11)
    }
    ball(0,.665,0,.151,.125,.151,body,paint,10)
    cyl(0,.804,0,.054,.116,zinc,galv,5)
    for(let i=0;i<7;i++){
      const a=2*pi*i/7
      cyl(.14*Math.cos(a),.677,.14*Math.sin(a),.018,.035,lead,galv,5)
    }
    for(let i=-1;i<2;i++)at(0,.403,0,i*H,()=>{
      const r=i?.066:.113
      cyl(0,0,.158,r,.126,body,paint,10,H)
      cyl(0,0,.221,r+.005,.042,oxide,rust,11,H)
      if(!i||i===1&&worn){
        cyl(0,0,.243,r-.016,.005,tar,metal,10,H)
        bend([[r,-.026,.135],[r*.86,-.149,.188],[0,-.204,.193],[-r*.82,-.162,.182],[-r,-.036,.17]],.007,lead)
      }else cyl(0,0,.26,.042,.057,lead,galv,6,H)
    })
    shadow(0,.001,0,.556,.52,.5)
  }
  // Clear the direct drop into the water opposite the bodega door.
  ledge(-1,-2.15,.716,.572,.952,()=>newspaper(0x883924,false))
  ledge(1,-73.98,.691,.6,-.473,()=>newspaper(0x394e54,true))
  ledge(1,-21.05,.612,.555,.977,()=>standpipe(false))
  ledge(-1,-59.31,.553,.53,-.328,()=>standpipe(true))

  // Seized single-speed and the frame of a courier bike. The chain hangs
  // off the rear sprocket. Both are locked to bent inverted-U racks.
  ledge(-1,-18.919,1.886,.568,.966,()=>cycle(k,0xb54e31,false))
  ledge(1,-84.44,1.883,.592,.951,()=>cycle(k,0x367f87,true))

  function cone(x,y,z){
    at(x,y,z,.17,()=>{
      box(0,.023,0,.344,.046,.344,tar,'tire')
      cyl(0,.304,0,.144,.551,0xfc6024,paint,9,0,0,0,.041)
      for(let h of [.264,.384])cyl(0,h,0,.161-h*.187,.063,0xd6d1c1,metal,9,0,0,0,.15-h*.187)
      cyl(0,.582,0,.029,.007,tar,metal,9)
      shadow(0,.001,0,.486,.445,.5)
    })
  }

  // Orange road barricade tied across the remains of the failed berth.
  // The surviving tubes of the footbridge retain their original collision.
  at(-7.518,0,-30.503,H,()=>{
    box(0,1.644,0,2.961,.261,.071,0xbba37d,'wood',0,0,.033)
    for(let s of [-1,1]){
      box(s*1.397,1.416,-.104,.083,.943,.095,0x9d866c,'wood')
      stamp('hazard',0,1.644,.038*s,2.905,.249,s<0?pi:0,s*.033)
    }
    loose(0,1.64,0)
  })
  ledge(-1,-31.39,.497,.47,.91,()=>cone(0,0,0))
  ledge(1,-89.704,.575,.465,.951,()=>cone(0,0,0))

  // The outer uprights are bolted to rail posts. A projecting side
  // platform leaves the original awnings, signs and alleys unobstructed.
  function rig(side,z,len,n){
    const top=4.292,deck=top-.138
    at(side*7.584,0,z,-side*H,()=>{
      for(let i=0;i<=n;i++){
        const x=len*(i/n-.5),end=.79
        // Channel iron ties back into surviving masonry above the windows.
        beam([x,deck-.25,0],[x,5.164,-2.41],.064,.058,lead,galv)
        box(x,5.164,-2.376,.212,.124,.067,oxide,rust)
        box(x,.869,-.087,.182,.303,.167,lead,rust)
        cyl(x,3.04,0,.035,4.48,0xbab5a9,galv,7)
        cyl(x,4.719,end,.032,1.467,zinc,galv,6)
        rod([x,deck-.087,-.182],[x,deck-.087,end+.108],.031,lead,rust,6)
        rod([x,2.77,0],[x,deck-.111,end],.035,zinc,galv)
        for(const h of [1.215,2.731,deck-.134,4.697,5.241]){
          cyl(x,h,0,.059,.073,oxide,rust,6)
          box(x,h,.051,.046,.062,.048,lead,galv)
        }
        for(let h of [4.66,5.227])cyl(x,h,end,.05,.078,oxide,rust,6)
        if(i){
          const p=x-len/n
          for(let h of [4.66,5.227])rod([x,h,end],[p,h,end],.024,lead,galv,5)
          rod([p,deck+.04,end-.037],[x,5.199,end-.037],.018,oxide,rust,5)
          for(let j=0;j<4;j++)box(x-len/n*.5,deck,j*.19+.076,len/n-.004,.073,.182,j%2?0x938979:0xdcb585,'timber')
          box(x-len/n*.5,deck+.098,end+.029,len/n-.006,.202,.042,teal,paint)
          if(i===1){
            box((x+p)*.5,4.873,end+.045,.646,.704,.046,lead,galv)
            stamp('contract',(x+p)*.5,4.873,end+.071,.631,.693)
          }else stamp('hazard',(x+p)*.5,deck+.098,end+.052,1.061,.157)
        }
        k.wall(x,2.5,.005,.081,3.14,.068).salvage=true
      }
    })
  }
  rig(1,-83.12,4.84,2)
  rig(-1,-26.252,2.34,1)
}
