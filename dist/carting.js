import * as T from 'three'
import {turning} from './turnings.js'

const half=Math.PI/2, ends=[-1,1], scale=1.2
const oxide=0x926447, rail=0x6f6b5e, zinc=0xbfb6a1, enamel='haul', bare='galvanized'

// Profile includes the inner skin. Use arc length round the can, and
// distance along the folded sheet for V. The dark returns under each
// bead and the shade in the well are baked into the vertex colours.
function pressed(profile,tint,phase,N,lid=false){
  const p=[],uv=[],colors=[],indices=[]
  const paint=new T.Color(tint),rust=new T.Color(oxide),a=new T.Color()
  let v=0
  for(let j=0;j<profile.length;j++){
    const [r,h,light,wear=0,crease=0]=profile[j]
    if(j)v+=Math.hypot(r-profile[j-1][0],h-profile[j-1][1])
    for(let i=0;i<=N;i++){
      const angle=i*Math.PI*2/N,s=Math.sin(angle),c=Math.cos(angle)
      const scar=Math.max(0,Math.cos(angle-phase+1.4*h)*5-4)
      const wall=lid?0:Math.sin(h*Math.PI/.71)
      const dent=wall*(.0025*Math.sin(3*angle+phase)-.022*scar*scar)
      const radius=r+dent-(i%2)*crease
      p.push(radius*s,h+(lid||h===0?0:.002)*c*scar,radius*c)
      uv.push(phase+i/N,(v+.132*phase)/scale)
      a.copy(paint).lerp(rust,wear*(.62+.35*Math.sin(angle*9+phase)))
      a.multiplyScalar(light*(1-.14*scar-.12*crease/.006*(i%2)))
      colors.push(a.r,a.g,a.b)
      if(j&&i){
        const b=j*(N+1)+i
        indices.push(b-N-2,b-N-1,b,b-N-2,b,b-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const n=g.attributes.normal,normal=new T.Vector3(),other=new T.Vector3()
  for(let i=0;i<n.count;i+=N+1){
    normal.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,i+N)).normalize()
    n.setXYZ(i,normal.x,normal.y,normal.z)
    n.setXYZ(i+N,normal.x,normal.y,normal.z)
  }
  return g
}

export function carting(k,{sack,bottle,parcel,stamp,rattle}){
  const {at,box,cyl,rod,mesh,shadow}=k
  // Copy the two fluted courses beneath the print, so the enamel
  // stencil follows the local dent instead of bridging it in midair.
  function stencil(drum,offset){
    const g=new T.PlaneGeometry(1,1,4,1)
    const p=g.attributes.position,wall=drum.attributes.position
    const a=new T.Vector3(),b=new T.Vector3()
    for(let i=0;i<10;i++){
      const col=(offset+i%5+26)%28
      a.fromBufferAttribute(wall,11*29+col)
      b.fromBufferAttribute(wall,12*29+col)
      a.lerp(b,i<5?.61:.19)
      p.setXYZ(i,a.x*1.009,a.y,a.z*1.009)
    }
    g.computeVertexNormals()
    stamp.map(g,'bin')
    mesh(g,0,0,0,0xddd4bb,stamp.material)
  }
  let closed=0,open=0
  function bin(lidded){
    const j=lidded?closed++:open++
    const tint=lidded?[0xacaa95,0x819088,0xb1a698,0x667b73][j%4]:j%2?0x728379:0x86967a
    const phase=.17+j*2.16
    const body=[
      [.207,.006,.29,.7],[.221,0,.48,.74],[.225,.008,.92,.47],
      [.223,.028,.73,.5],[.216,.032,.32,.9],[.218,.051,.63,.49],
      [.22,.142,.85,.2,.005],[.225,.149,.98,.7],[.225,.155,.58,.41],
      [.221,.16,.65,.1],[.222,.176,1,0,.006],[.23,.36,.97,0,.006],
      [.238,.607,1,0,.006],[.239,.631,.61,.23],[.244,.636,.9,.71],
      [.244,.641,1,.6],[.24,.645,.65,.4],[.241,.678,.52,.3],
      [.25,.686,.69,.7],[.253,.696,1.1,.22],[.249,.704,1.25,.48],
      [.239,.706,1,.51],[.232,.7,.6,.88],[.231,.68,.32,.4]
    ]
    // An installed lid conceals the rolled top return entirely.
    if(lidded)body.splice(18,6,[.249,.697,.32,.4])
    else body.push([.226,.607,.26,.33],[.217,.36,.135,.55],
      [.21,.176,.09,.72],[.207,.057,.058,.82],[.194,.024,.04,.84])
    const drum=pressed(body,tint,phase,lidded?28:32)
    turning(drum,lidded?28:32,lidded?[0,1,3,7,11,14,18]:[0,1,3,7,11,14,19,21,23,27,28])
    mesh(drum,0,0,0,0xffffff,enamel)
    if(lidded&&j%2===0)stencil(drum,j===0?0:14)
    cyl(0,.014,0,.208,.021,0x4a392d,bare,20)
    for(const s of ends){
      // Bent bail with a loose knuckle and a rolled grip.
      box(.233*s,.57,0,.022,.058,.146,rail,enamel)
      cyl(.248*s,.572,0,.012,.121,zinc,bare,8,half)
      for(const end of ends){
        rod([s*.248,.572,.062*end],[s*.281,.503,.049*end],.006,zinc,bare)
        cyl(.245*s,.59,.052*end,.008,.006,oxide,bare,6,0,0,half)
      }
      cyl(.281*s,.503,0,.009,.106,rail,bare,8,half)
    }
    if(lidded){
      const lid=pressed([
        [.236,.688,.34,.8],[.26,.688,.7,.6],[.26,.698,.98,.5],
        [.255,.703,.7],[.254,.732,.92,.4],[.243,.738,1.08,.25],
        [.181,.755,1,.1],[.17,.752,.6,.75],[.165,.75,.93]
      ],tint,phase,28,true)
      mesh(lid,0,0,0,0xffffff,enamel)
      const cap=new T.CircleGeometry(.166,28),uv=cap.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.332/scale+phase,uv.getY(i)*.332/scale)
      mesh(cap,0,.75,0,tint,enamel,-half)
      at(0,0,0,phase*.6,()=>{
        for(const s of ends){
          box(s*.068,.778,0,.012,.055,.024,rail,bare)
          box(s*.081,.754,0,.042,.009,.032,oxide,enamel)
        }
        box(0,.806,0,.149,.014,.024,zinc,bare)
      })
    }else{
      // An actual carton under the sack keeps the wall visible down
      // to the floor. Leave a crescent of space alongside the plastic.
      const top=j%2?.445:.535
      parcel(0,.025,0,phase,.224,top-.025,.25,7)
      sack(-.011,top,.012,.18,0x302d2b)
    }
    rattle(.199,.56,0)
  }

  // One panel in local +Z. Catch the shade cast by the folded lip,
  // the welds and each reinforcing strip without another shadow pass.
  function shell(color,longSide,phase,inside){
    const reach=longSide?.668:.367, z=longSide?.367:.668
    const columns=inside?[-reach,.095-reach,0,reach-.095,reach]:
      longSide?[-reach,-.59,-.463,-.42,-.378,-.049,0,.049,.378,.42,.463,.59,reach]:
        [-reach,-.289,-.18,0,.18,.289,reach]
    const rows=inside?[.939,.865,.597,.31,.18]:[.939,.873,.716,.472,.27,.18]
    const g=new T.PlaneGeometry(1,1,columns.length-1,rows.length-1)
    const {position:p,uv}=g.attributes,colors=[]
    const light=inside?[.29,.48,.22,.11,.055]:[.29,.97,1,.99,.89,.33]
    const rust=new T.Color(0xaf7649),shade=new T.Color()
    for(let i=0;i<p.count;i++){
      const col=i%columns.length,row=Math.floor(i/columns.length),y=rows[row],x=columns[col]
      const seam=col===0||col===columns.length-1||(!inside&&longSide&&(x===0||Math.abs(x)===.42))
      const stain=Math.sin(61*x+phase)*.5+.5
      const crease=seam?.4:1
      const wear=seam?.53:row===rows.length-1?.78:row===rows.length-2?.18:.03
      shade.set(color).lerp(rust,wear*(.32+.68*stain)).multiplyScalar(light[row]*crease)
      colors.push(shade.r,shade.g,shade.b)
      const dent=(y===.27||y===.31)?.007*stain:0
      p.setXYZ(i,x,y,inside?.011-z+dent:z-dent)
      uv.setXY(i,x/scale+phase,y/scale+.35*phase)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    mesh(g,0,0,0,0xffffff,enamel,0,inside?Math.PI:0)
  }

  function plate(mark,x,y,z,w,h){
    box(x,y,z+.005,w+.007,h+.007,.011,rail,bare)
    stamp(mark,x,y,z+.012,w,h)
    for(const sx of ends)for(const sy of ends){
      cyl(x+sx*(w/2-.012),y+sy*(h/2-.012),z+.013,.0045,.004,zinc,bare,6,half)
    }
  }

  function skip(color){
    // A pressed pan above the four caster yokes. The inside bottom sits
    // 78 cm below the rim, with a dark sediment line in all four corners.
    box(0,.157,0,1.34,.052,.736,rail,enamel)
    const floor=new T.PlaneGeometry(1.32,.716,5,4)
    const floorColors=[]
    for(let i=0;i<30;i++){
      const edge=i%6===0||i%6===5||i<6||i>=24
      const a=edge?.09:.29+.09*Math.sin(3.1*i)
      floorColors.push(a,a*.8,a*.6)
    }
    floor.setAttribute('color',new T.Float32BufferAttribute(floorColors,3))
    mesh(floor,0,.184,0,0xc2aa8f,'concrete',-half)
    for(const s of ends)for(const j of ends){
      const x=.577*s,z=.284*j
      box(x,.137,z,.112,.018,.132,rail,bare)
      cyl(x,.065,z,.065,.055,0x474038,'tire',12,0,0,half)
      cyl(x,.065,z,.039,.067,rail,bare,10,0,0,half)
      for(const sign of ends)box(x+.036*sign,.099,z,.009,.079,.054,rail,enamel)
      cyl(x,.065,z,.013,.096,zinc,bare,6,0,0,half)
    }
    for(const s of ends){
      at(0,0,0,s===1?0:Math.PI,()=>{
        for(const inside of [false,true])shell(color,true,s*.235,inside)
        box(0,.936,.369,1.431,.064,.064,rail,enamel)
        box(0,.16,.367,1.4,.064,.061,rail,enamel)
        for(const x of [-.67,-.42,0,.42,.67]){
          const corner=Math.abs(x)>.5
          const depth=corner?.062:.024
          const face=corner?.396:.389
          box(x,.548,face-depth/2,corner?.061:.034,.712,depth,corner?rail:0x456151,enamel)
          for(const y of [.218,.534,.876]){
            cyl(x,y,face+.003,corner?.012:.009,.01,y===.218?oxide:zinc,bare,6,half)
          }
        }
        if(s===1){
          plate('essex',.209,.666,.367,.337,.206)
          plate('lid',-.21,.429,.367,.167,.106)
        }else plate('caution',.21,.615,.367,.263,.165)
      })
      at(0,0,0,s*half,()=>{
        for(const inside of [false,true])shell(color,false,s*.621,inside)
        box(0,.936,.669,.674,.064,.068,rail,enamel)
        box(0,.16,.668,.673,.064,.063,rail,enamel)
        // Rolled fork pocket, open all the way through.
        box(0,.558,.674,.403,.167,.015,0x435849,enamel)
        box(0,.558,.721,.38,.121,.013,rail,enamel)
        for(const sign of ends){
          box(0,.558+sign*.054,.698,.38,.013,.034,rail,bare)
          for(const edge of ends)cyl(sign*.166,.558+edge*.069,.684,.009,.011,zinc,bare,6,half)
        }
        plate('serial',.046,.763,.668,.212,.049)
      })
    }
    box(0,.936,0,.035,.064,.674,rail,enamel)
    lids()
    discards()
    rattle(-.252,1.207,.327)
  }

  function lids(){
    // Taper the pressed ribs at both ends, clear of the pins and grip.
    function leaf(x,y,z,length,a,reverse=false){
      const cos=Math.cos(a),sin=Math.sin(a)
      function part(dx,dy,dz,w,h,d,c){
        box(x+dx,y+dy*cos-dz*sin,z+dz*cos+dy*sin,w,h,d,c,enamel,a)
      }
      part(0,0,0,.68,.032,length,0x333638)
      for(const s of ends)part(s*.321,.023,0,.024,.018,length-.014,0x55564e)
      for(let i=-2;i<=2;i++){
        const dx=i*.12,d=length-.127
        const rib=new T.BoxGeometry(.07,.029,d)
        const {position:p,uv}=rib.attributes,shade=[]
        for(let j=0;j<p.count;j++){
          const high=p.getY(j)>0,u=p.getX(j)*(high?.78:1)
          const v=p.getZ(j)*(high?1-.021/d:1)
          p.setXYZ(j,u,p.getY(j),v)
          uv.setXY(j,(j<8?v:u)/scale+x+dx,(j>=8&&j<16?v:p.getY(j))/scale+z)
          const light=high?1:.54
          shade.push(light,light,light)
        }
        rib.setAttribute('color',new T.Float32BufferAttribute(shade,3))
        rib.computeVertexNormals()
        mesh(rib,x+dx,y+.0295*cos,z+.0295*sin,0x575951,enamel,a)
      }
      if(reverse){
        for(const s of ends)part(.259*s,-.024,0,.029,.017,length-.045,rail)
        part(0,-.024,length*.5-.028,.537,.017,.028,rail)
      }
    }
    leaf(.353,.984,.007,.766,0)
    leaf(-.353,.984,-.187,.375,0)
    // The left leaf folds back on its own second hinge, leaving the
    // mouth clear without raising the rear edge above the old collider.
    const angle=-2.56
    leaf(-.353,1.057-.194*Math.sin(angle),.004+.194*Math.cos(angle),.388,angle,true)
    cyl(0,.988,-.374,.014,1.436,zinc,bare,10,0,0,half)
    for(const x of [-.667,-.055,.055,.667]){
      box(x,.976,-.374,.043,.042,.044,rail,bare)
      cyl(x,.988,-.374,.027,.054,oxide,enamel,10,0,0,half)
    }
    for(const s of ends){
      const x=-.353+s*.252
      box(x,1.025,.002,.036,.074,.026,rail,enamel)
      cyl(x,1.056,.002,.023,.086,oxide,enamel,10,0,0,half)
      const grip=.353+s*.099
      box(grip,1.01,.363,.022,.043,.027,rail,bare)
    }
    cyl(.353,1.028,.363,.012,.211,zinc,bare,8,0,0,half)
  }

  function discards(){
    const y=.184
    parcel(-.393,y,-.079,.076,.418,.293,.391,6)
    shadow(-.383,y+.293,-.079,.39,.34,.83)
    sack(-.382,y+.293,-.069,.217,0x302e2d)
    parcel(.392,y,-.116,-.09,.39,.289,.34,7)
    shadow(-.343,y,.242,.38,.148,.83)
    bottle(-.378,y,.246,0x67756f,true,-.14)
    bottle(-.55,y,.19,'can',true,.28)
    // Splayed carton flaps on a stained open produce box.
    at(-.01,y,.134,-.13,()=>{
      const board=0x815e40
      box(0,.004,0,.228,.008,.242,0x574432,'pulp')
      for(const s of ends){
        box(0,.083,s*.119,.224,.165,.006,board,'pulp')
        box(s*.111,.085,0,.006,.161,.233,board,'pulp')
        box(s*.129,.208,0,.005,.094,.222,0xae8c64,'pulp',0,0,-s*.38)
      }
      box(0,.204,-.15,.218,.104,.006,0xb4936a,'pulp',-.64)
      box(0,.174,.161,.216,.086,.006,board,'pulp',1.34)
      stamp('barcode',-.028,.098,.123,.104,.074)
      bottle(.01,.008,-.024,'can',true,-.68)
    })
    // Small chips collect under the seam rather than floating halfway
    // up a wall. The fixed sequence leaves district random state intact.
    for(let j=0;j<11;j++){
      const x=-.621+.015*Math.sin(4*j),z=.316-.058*j+.013*Math.sin(j)
      box(x,y+.002,z,.016+.011*Math.sin(j),.005,.023,j%3?0x56452c:0x908270,'cloth',0,1.47*j)
    }
  }
  return {skip,bin}
}
