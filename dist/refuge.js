import * as T from 'three'
import {refugeFront} from './refuge-front.js'
import {refugeHall} from './refuge-hall.js'
import {refugeLoft} from './refuge-loft.js'
import {refugeRoof} from './refuge-roof.js'
import {refugeStation} from './refuge-station.js'

const iron=0xa29b86,beam=0x544d44,trim=0x64594a,pi=Math.PI
const levels=[1.65,5.6,9.55,13.50,17.45]
export function refuge(k){
  const r=k.refuge={now:0,lights:true,fire:true,cooker:false,pump:true,feed:0,sound:{serial:0},targets:[],
    bulb:new T.MeshBasicMaterial({color:new T.Color(3.8,1.85,.62)}),
    use(x,y,z,label,callback,reach=1.84,kind='switch',socket=null){
      // The aiming region and the physical hardware have separate
      // anchors. Keep the original hit tests and audio locations.
      if(socket){
        socket.pos=k.world(...socket.at)
        socket.normal=new T.Vector3(Math.sin(k.yaw()),0,Math.cos(k.yaw()))
      }
      r.targets.push({pos:k.world(x,y,z),label,callback,reach,kind,socket})
    },
    seat(x,y,z,facing=0,bed=false){
      r.targets.push({pos:k.world(x,y,z),yaw:k.yaw()+facing+pi,
        label:bed?'Sleep':'Sit down',kind:bed?'sleep':'sit',reach:1.58})
      return r.targets.at(-1)
    }
  }
  r.bulb.userData.emitter=true
  let seed=18079
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  k.at(0,0,19,pi,()=>{
    k.stage('House masonry')
    shell(k)
    access(k)
    fittings(k,r,rand)
    refugeFront(k,r)
    refugeHall(k,r)
    refugeStation(k,r)
    refugeLoft(k,r)
    refugeRoof(k,r)
  })
}

function shell(k){
  const {box,wall,at,plane}=k
  box(0,-.28,-6.5,17.4,3.46,13,0x988773,'concrete')
  wall(0,-.28,-6.5,17.4,3.46,13)
  const glazing=k.glazing('shop')
  // Each opening is a real break in the masonry. The continuous wall collider
  // includes the glazing. The large industrial lights span both gallery levels.
  function elevation(span,centres,left=false){
    wall(0,9.45,0,span,16,.34)
    const rim=span*.5
    for(const [y,h,w] of [[.46,.39,.44],[1.29,.27,.51],[1.59,.12,.44],[9.45,.26,.45],[13.39,.17,.44],[17.28,.3,.53],[17.46,.13,.64]]){
      box(0,y,.032,span,h,w,0xaea291,'concrete')
    }
    for(let x=-rim+.25;x<rim;x+=2.91){
      box(x,.5,.206,.19,2.08,.14,iron,'iron')
      for(const y of [.2,1.15])box(x,y,.279,.27,.24,.04,trim,'metal')
      box(x,9.51,.177,.093,15.62,.06,iron,'iron')
    }
    for(let i of [0,2,3]){
      const base=levels[i],top=i===0?levels[2]:levels[i+1],bottom=base+(i===0?.93:.86),head=top-.66,h=head-bottom
      let edge=-rim
      function brick(a,b,l,u){
        if(b-a<=.001)return
        // Register courses to the wall, not to each pier or spandrel.
        // The return at each opening shares the same vertical datum.
        const x=(a+b)/2,y=(l+u)/2
        const g=new T.BoxGeometry(b-a,u-l,.34),{uv,position:p,normal:n}=g.attributes
        // Rising damp darkens the lowest courses. Each stone sill and
        // lintel shelters a narrow strip of mortar from direct daylight.
        const tint=new Float32Array(p.count*3)
        for(let v=0;v<p.count;v++){
          const face=n.getZ(v)||n.getY(v)
          const height=y+p.getY(v),soak=i===0&&height<base+.01?1:0
          const shade=(l===head||u===bottom)?.83:.97
          tint.set([shade-.34*soak,shade-.27*soak,shade-.38*soak],v*3)
          uv.setXY(v,(face?(x+p.getX(v))*face:-n.getX(v)*p.getZ(v))/3.25,
            (n.getY(v)?-p.getZ(v):y+p.getY(v))/3.25)
        }
        g.setAttribute('color',new T.BufferAttribute(tint,3))
        k.mesh(g,x,y,0,0xffeddf,'brick')
      }
      for(const center of centres){
        if(left&&i===0&&center>.56)continue
        const w=i===0?1.93:1.65,n=i===0?6:3,y=(bottom+head)/2
        brick(edge,center-w/2,base,top)
        brick(center-w/2,center+w/2,base,bottom)
        brick(center-w/2,center+w/2,head,top)
        edge=center+w/2
        box(center,bottom,0,w+.32,.14,.54,0xd3beaa,'concrete')
        box(center,head+.14,.05,w+.25,.28,.36,0xc6b9a9,'concrete')
        box(center,head+.149,.242,.22,.33,.052,0xd2c2ae,'concrete')
        plane(center,y,.004,w,h,0x99c3d8,glazing)
        for(let j=-2;j<=2;j++){
          let d=Math.abs(j)===1?.027:.068
          box(center+j*w/4,y,0,d,h,.094,trim,'metal')
        }
        for(let j=0;j<=n;j++)box(center,bottom+j*h/n,0,w,j%3?.035:.071,.087,trim,'metal')
        // Recessed steel sashes. The bottom half of the tall windows has
        // a salvaged hopper frame, two pivots and a central locking lever.
        const latch=bottom+h/n
        box(center,head+.09,-.182,w+.2,.175,.045,0x796956,'iron')
        box(center,bottom+.089,-.063,w,.044,.088,0x685647,'metal')
        box(center,latch-.026,-.058,w-.09,.034,.042,0x706051,'metal')
        for(const side of [-1,1]){
          const x=center+side*(w/2-.06)
          box(x,(bottom+latch)/2,-.061,.041,h/n-.11,.04,0x5b5143,'metal')
          box(x-side*.103,bottom+.116,-.098,.132,.046,.031,iron,'metal')
        }
        box(center,latch,-.087,.118,.072,.066,0xabad95,'iron')
        box(center+.047,latch-.045,-.133,.034,.163,.03,0xc0945e,'metal',0,0,.61)
      }
      brick(edge,rim,base,top)
    }
  }
  // Local outer normals face +Z.
  at(0,0,-12.83,pi,()=>elevation(17.4,[-6.83,-4.1,-1.37,1.37,4.1,6.83]))
  at(8.53,0,-6.5,pi/2,()=>elevation(12.32,[-4.52,-.48,2.1,4.7]))
  at(-8.53,0,-6.5,-pi/2,()=>elevation(12.32,[-4.7,-1.68,1.23,4.42],true))
}

function access(k){
  const {box,rod,beam:bar,floor,ramp,wall}=k
  function slab(y,l,r,a,b,type){
    const x=(l+r)/2,z=(a+b)/2,w=r-l,d=b-a
    floor(x,y,z,w,d,type)
    wall(x,y-.1,z,w,.2,d).slab=true
    box(x,y-.122,z,w,.156,d,0xb5a18b,type==='roof'?'concrete':'timber')
    box(x,y-.022,z,w,.044,d,0xdfd5c7,type==='hardwood'?'wood':type==='metal'?'iron':type)
  }
  slab(1.65,-8.36,8.36,-12.66,-.34,'concrete')
  // U return. Landings are shared by both flights. The stair opening is
  // left clear in all decks including the bitumen roof.
  for(let i=1;i<=4;i++){
    const y=levels[i],type=i===4?'roof':'hardwood'
    slab(y,-4.85,8.36,-12.66,i===1?-7.45:-.34,type)
    slab(y,-8.36,-4.85,-7.9,-.34,type)
    if(i===1)slab(y,-4.85,-4.55,-7.45,-.34,type)
    const lower=levels[i-1],half=(lower+y)/2
    slab(half,-8.36,-4.85,-12.66,-11.38,'metal')
    for(let up of [true,false]){
      const x=up?-7.49:-5.72,base=up?lower:half,z=up?-7.9:-11.38,dir=up?-1:1
      ramp(x,base,z,x,base+1.975,z+3.48*dir,1.745,'metal')
      for(let j=0;j<11;j++){
        const a=base+(j+1)*1.975/11,b=z+(j+.5)*dir*3.48/11
        box(x,a-.043,b,1.705,.086,.326,0xa39785,'metal')
        box(x,a-.082,b-dir*.157,1.706,.142,.031,iron,'iron')
        box(x,a+.002,b-dir*.135,1.63,.008,.037,0xb39156,'metal')
      }
      for(let side of [-1,1]){
        const X=x+side*.762
        bar([X,base-.04,z],[X,base+1.935,z+dir*3.48],.104,.213,iron,'iron')
        for(let j=0;j<=4;j++)rod([X,base+.49375*j,z+dir*.87*j],[X,base+.49375*j+.94,z+dir*.87*j],.025,trim,'metal')
        rod([X,base+.94,z],[X,base+2.915,z+dir*3.48],.039,0xbb926b,'metal')
      }
    }
    for(let j=0;j<4;j++){
      const z=-8.12-j*1.28
      box(-4.86,y+.524,z,.072,1.05,.077,trim,'metal')
    }
    for(let t of [.33,.66,1.05])box(-4.86,y+t,-10.28,.071,.055,4.76,trim,'metal')
  }
  wall(-6.61,10.05,-9.64,.12,16.9,3.48)
  wall(-4.86,10.05,-10.28,.1,16.9,4.76)
  // Close the otherwise walkable wedge under the first return flight.
  wall(-5.72,2.58,-9.64,1.72,1.86,3.47)
  box(-5.72,2.585,-9.64,1.7,1.87,3.47,0x958273,'timber')
  // Reclaimed crew lockers close off the low end of the stair. Their
  // backs sit under the stringers, leaving the cross aisle unobstructed.
  for(let n=0;n<3;n++){
    const x=-6.267+.548*n
    box(x,2.59,-7.893,.533,1.765,.039,[0x455551,0x767358,0x52635b][n],'metal')
    for(const y of [1.94,3.18])for(let j=0;j<5;j++){
      box(x,y+.035*j,-7.867,.318,.016,.029,0x343c35,'iron',.24)
    }
    for(const y of [1.98,3.129])box(x-.239,y,-7.854,.037,.127,.022,iron,'metal')
    box(x,3.041,-7.868,.19,.084,.016,iron,'iron')
    box(x,3.041,-7.854,.153,.059,.012,0xc6b896,'cloth')
    for(const y of [2.45,2.59])box(x+.174,y,-7.833,.028,.032,.085,trim,'metal')
    box(x+.174,2.52,-7.794,.034,.171,.032,iron,'metal')
  }
  for(const z of [-12.54,-11.38,-10.22,-9.06,-7.934]){
    box(-4.86,10.037,z,.088,16.77,.092,iron,'iron')
    if(z< -11)box(-4.86,2.52,z+.59,.051,1.74,1.17,0x78614a,'wood')
  }
  // Roof bulkhead. Both lanes open into the same sheltered landing.
  function solid(x,y,z,w,h,d){
    box(x,y,z,w,h,d,0xccaa92,'brick2');wall(x,y,z,w,h,d)
  }
  for(const x of [-8.42,-4.75])solid(x,18.81,-9.59,.18,2.72,6.21)
  solid(-6.585,18.81,-12.785,3.85,2.72,.18)
  solid(-7.47,18.81,-6.56,1.71,2.72,.15)
  solid(-5.735,19.967,-6.56,1.76,.406,.15)
  box(-6.585,20.243,-9.65,4.12,.15,6.67,0xd8d3bc,'roof')
  k.shelter(-6.585,20.31,-9.65,4.12,6.67)
  for(const x of [-6.61,-4.87])box(x,18.62,-6.565,.09,2.34,.22,beam,'metal')
  k.spill(-5.74,19.844,-6.455,0xffdba0,1.54,3.1)
  box(-5.74,19.96,-6.455,.94,.061,.06,0xffffff,k.glow(0xffdba0,2))
}

// Salvaged canvas, once the sign of a fruit wholesaler on Orchard Street.
// The two branching systems are painted into the same cloth as the hem.
function standard(k,rand){
  const cloth=k.canvas(512,832,(ctx,w,h)=>{
    ctx.fillStyle='#c8b297';ctx.fillRect(0,0,w,h)
    const ring=(radius,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(256,369,radius,0,2*pi);ctx.fill()
    }
    ring(219,'#273032');ring(213,'#b09b81');ring(209,'#20292a')
    for(let i=0;i<98;i++){
      const a=i*2*pi/98
      ctx.fillStyle='#a69476'
      ctx.fillRect(254+198*Math.cos(a),367+198*Math.sin(a),3,4)
    }
    ctx.strokeStyle='#b99a6b';ctx.lineCap='round'
    function branch(x,y,t,len,r,depth){
      const dx=Math.cos(t)*len,dy=Math.sin(t)*len,a=x+dx,b=y+dy
      ctx.lineWidth=r
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.quadraticCurveTo(x+dx*.42+dy*(rand()-.5)*.5,y+dy*.52+dx*(rand()-.5)*.5,a,b);ctx.stroke()
      if(!depth||Math.hypot(a-256,b-369)>170)return
      branch(a,b,t+.06+rand()*.64,len*.731,r*.695,depth-1)
      branch(a,b,t-.06-rand()*.56,len*.813,r*.71,depth-1)
    }
    branch(256,452,-pi/2,85,25,7)
    for(let i=-2;i<=2;i++){
      branch(255,437,-pi*.5+i*.528,53,13,6)
      branch(255,450,pi*.5+i*.64,32,11,4)
    }
    ctx.strokeStyle='#785a42';ctx.lineWidth=2;ctx.setLineDash([6,3]);ctx.strokeRect(6,9,500,813)
    for(let j=0;j<17000;j++){
      const y=rand()*h
      ctx.fillStyle=rand()<.7?'rgba(49,29,12,.095)':'rgba(252,207,160,.19)'
      ctx.fillRect(rand()*w,y,rand()*3,rand()*(2+15*(y/h)**9))
    }
  },{side:T.DoubleSide,roughness:1})
  const g=new T.PlaneGeometry(1.68,2.66,44,30),p=g.attributes.position
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),f=(1.33-y)/2.66
    p.setXYZ(j,x+.042*f*Math.sin(y*3),y-.069*(1-x*x)+.036*Math.cos(15*x)+f**14*.052*rand(),
      .039*Math.sin(x*16+.62*y)+.018*Math.sin(x*32-y*2)+.094*f*f)
  }
  g.computeVertexNormals()
  const flag=new T.Mesh(g,cloth)
  flag.position.copy(k.world(-.78,5.419,-7.251))
  flag.rotation.y=k.yaw();flag.castShadow=flag.receiveShadow=true
  k.scene.add(flag)
  k.tick((t,dt,wind,feet)=>{
    flag.visible=feet.z> -22&&feet.y<11
    if(flag.visible)flag.rotation.x=.012*wind*Math.sin(t*1.65)
  })
  k.rod([-1.83,6.855,-7.26],[.27,6.855,-7.26],.036,iron,'metal')
  for(let x of [-1.5,-1.07,-.5,-.064])k.box(x,6.73,-7.253,.064,.29,.064,0xae916e,'cloth')
}

function fittings(k,r,rand){
  const {box,rod,wall,cyl,light,plane}=k
  k.shelter(0,4.78,1.39,5.18,2.67)
  k.shelter(-1.1,20.21,-5.15,5.4,5.4)
  k.shelter(-1.275,20.17,-10.585,5.35,3.49)
  k.stage('Gallery structure')
  function girder(x,y,z,w,d){
    box(x,y,z,w,.24,d,iron,'iron')
    for(const a of [-.13,.13])box(x,y+a,z,w+.13,.038,d+.13,0x75695a,'metal')
  }
  for(let x of [-4.55,3.63]){
    const z=-7.455
    box(x,5.5,z,.24,7.7,.26,iron,'iron')
    wall(x,5.5,z,.27,7.7,.29)
    for(const y of [1.739,5.12,5.54,9.18])box(x,y,z,.35,.178,.36,trim,'metal')
    for(let side of [-1,1]){
      box(x+side*.132,5.5,z,.051,7.78,.3,0xa09078,'iron')
      for(let y of [1.92,4.88,5.87,9.09])cyl(x+side*.088,y,z+.145,.036,.04,0x948575,'metal',6,pi/2)
    }
  }
  for(let i=1;i<5;i++){
    const y=levels[i]-.337
    girder(1.75,y,-7.45,13.05,.13)
    girder(-4.55,y,-3.925,.084,7.04)
    if(i>1)girder(1.85,y,-3.56,12.83,.11)
    for(let j=0;j<17;j++){
      let x=-7.93+j*.956
      const front=i===1&&x> -4.55
      const end=x< -4.84?-7.9:-12.66,start=front?-7.45:-.34
      box(x,y+.049,(end+start)/2,.113,.176,start-end,0xb59c83,'timber')
    }
  }
  function railing(w){
    wall(0,6.108,0,w,1.016,.089)
    box(0,6.637,0,w,.079,.096,0xba9571,'timber')
    for(let y of [5.72,6.59])box(0,y,0,w,.047,.05,trim,'metal')
    const posts=Math.round(w/.194)
    for(let i=0;i<=posts;i++){
      const x=w*i/posts-w/2
      if(!(i%7)){
        box(x,6.102,0,.084,1.013,.076,iron,'iron')
        box(x,5.65,0,.17,.094,.15,iron,'iron')
      }else rod([x,5.72,0],[x,6.59,0],.013,trim,'metal',5)
    }
  }
  k.at(1.905,0,-7.485,0,()=>railing(12.91))
  k.at(-4.59,0,-3.9,pi/2,()=>railing(7.12))
  // Hydronic lines, insulated riser and bolted collars under the exposed joists.
  for(let [z,radius,y] of [[-7.92,.088,4.95],[-8.17,.065,4.95],[-2.3,.106,8.85],[-2.57,.055,8.85],[-10.8,.083,8.82]]){
    rod([-4.72,y,z],[8.36,y,z],radius,0x8f4934,'metal',10)
    for(let j=-4;j<8;j+=1.65){
      cyl(j,y,z,radius*1.215,.083,iron,'iron',10,0,0,pi/2)
      box(j,y+.19,z,.027,.39,.036,trim,'metal')
    }
  }
  k.stage('Gallery finish',33)
  const guide=k.canvas(512,768,(c,w,h)=>{
    c.fillStyle='#132625';c.fillRect(0,0,w,h)
    c.strokeStyle='#c2b491';c.lineWidth=5;c.strokeRect(12,12,w-24,h-24)
    c.font='bold 41px sans-serif';c.fillStyle='#ffcc72'
    c.fillText('ORCHARD HOUSE',45,79,419)
    c.fillRect(45,116,420,4)
    const uses=['Garden roof','Library','Repairs','First aid','Commons']
    for(let i=0;i<5;i++){
      const y=206+111*i
      c.fillStyle='#efc67e';c.font='bold 43px monospace';c.fillText('0'+(5-i),45,y)
      c.fillStyle='#ece3c8';c.font='48px sans-serif';c.fillText(uses[i],147,y,315)
      c.fillRect(45,y+33,420,2)
    }
    for(let i=0;i<4300;i++){
      c.fillStyle=i%2?'rgba(43,22,14,.26)':'rgba(210,194,140,.11)'
      c.fillRect(rand()*w,rand()*h,rand()*3,rand()*5)
    }
  })
  box(-4.429,3.26,-7.29,.537,.79,.071,0x705c46,'metal')
  plane(-4.429,3.26,-7.246,.503,.754,0xffffff,guide)
  for(let s of [-1,1])for(let t of [-1,1])cyl(-4.429+s*.236,3.26+t*.347,-7.243,.012,.017,iron,'metal',6,pi/2)
  standard(k,rand)
  for(const [x,z] of [[-4.35,-7.36],[-2.18,-7.32],[1.19,-7.36],[3.58,-7.3],[6.92,-7.38],[-4.47,-3.11]]){
    box(x,5.78,z-.142,.627,.34,.32,0x8a6044,'timber')
    for(let j=-2;j<=2;j++){
      let a=x+j*.14,b=5.97,c=z
      const count=6+rand()*19
      for(let h=0;h<count;h++){
        const X=a+.083*(rand()-.5),Y=b-.061-rand()*.052,Z=c+.068*(rand()-.423)
        rod([a,b,c],[X,Y,Z],.009,0x565021,'plain',4)
        for(let s of [-1,1])plane(X+s*.054,Y,Z,.14+rand()*.095,.18+rand()*.081,rand()>.5?0xdabe66:0x91aa58,'leaf',rand()-.2,s*rand()*1.7,s*(.38+rand()))
        a=X;b=Y;c=Z
      }
    }
  }
  // Spun enamel reflectors with a rolled lip and a separate cage.
  // Keep the shade in the metal batch and fit the wire to the same bulb.
  const reflector=new T.LatheGeometry([[.28,-.014],[.29,-.008],[.29,.004],
    [.225,.091],[.162,.136],[.079,.16],[.072,.226]].map(p=>new T.Vector2(...p)),20)
  const guard=new T.TorusGeometry(.119,.007,3,12)
  function pendant(x,y,z,drop){
    rod([x,y,z],[x,y+drop,z],.015,beam,'metal')
    cyl(x,y+drop-.047,z,.112,.054,trim,'iron',10)
    cyl(x,y+.212,z,.065,.164,trim,'metal',12)
    cyl(x,y+.234,z,.087,.026,iron,'metal',12)
    k.mesh(reflector,x,y,z,0x524939,'metal')
    cyl(x,y+.004,z,.278,.012,0xffc67d,r.bulb,20)
    k.ball(x,y-.029,z,.073,.095,.073,0xfff4e2,r.bulb)
    const cage=y>6&&y<7
    for(let j=0;j<(cage?8:4);j++){
      const a=j*pi/(cage?4:2),c=Math.cos(a),s=Math.sin(a)
      rod([x+.211*c,y+.007,z+.211*s],[x+.12*c,y-.135,z+.12*s],.0055,0x362d21,'metal',4)
    }
    k.mesh(guard,x,y-.138,z,trim,'metal',pi/2)
    if(cage){
      for(let j=0;j<10;j++){
        const a=j*pi*.2,b=a+pi*.2
        rod([x+.171*Math.cos(a),y-.064,z+.171*Math.sin(a)],[x+.171*Math.cos(b),y-.064,z+.171*Math.sin(b)],.008,0x483730,'metal',4)
      }
    }
    light(x,y-.154,z,0xffb866,8.6,6.41);k.lights.at(-1).control='lights'
  }
  for(let y of levels.slice(0,4)){
    pendant(-6.7,y+3.19,-6.55,.61)
    if(y>9)for(let x of [-2.47,4.47])for(let z of [-3.63,-9.44])pendant(x,y+3.02,z,.8)
    if(y<9)pendant(.72,y+3.08,-9.12,.721)
    // Flush switches on the stair return pier and an independent always-on pilot.
    k.at(-8.36,y+1.29,-6.774,pi/2,()=>switchBox())
  }
  function switchBox(){
    box(0,0,0,.243,.34,.154,iron,'iron')
    box(0,0,.081,.205,.269,.018,0x827563,'metal')
    box(0,0,.103,.092,.116,.049,0xf4e0bb,'plain',-.21)
    k.spill(0,.101,.16,0x62f9ef,.056,.66)
    box(0,.101,.1,.106,.014,.015,0xffffff,k.glow(0x62f9ef,2.1))
    rod([0,.17,0],[0,2.4,0],.019,trim,'metal')
    r.use(0,0,.15,()=>r.lights?'Switch lights off':'Switch lights on',()=>{
      r.lights=!r.lights
      return r.lights?'House lights on':'Emergency lights only'
    },1.84,'switch',{at:[0,.014,.129]})
  }
  k.at(1.22,2.94,-.457,pi,switchBox)
  for(let x of [-3.71,3.18])pendant(x,6.88,-3.75,2.46)
  box(-4.388,4.18,-7.26,.054,1.24,.066,0xffffff,r.bulb)
  light(-4.144,4.18,-6.999,0xffac56,5.62,5.35);k.lights.at(-1).control='lights'
}
