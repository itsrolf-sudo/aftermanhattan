import * as T from 'three'
import {turning} from './turnings.js'

const half=Math.PI/2,sides=[-1,1],steel=0xe4dbcc
const front=-.391,lip=-.445,floor=.411,rim=.807,tail=.295,pivot=.318
const pitch=Math.atan2(front-lip,rim-floor)
const labelAngle=new T.Quaternion().setFromEuler(new T.Euler(0,-half,pitch,'ZYX'))

// Drawn steel rods. Preserve axial normals even around the bends, with a
// separate UV seam and a different strip of zinc on each run. The first
// welds at the base of the basket have lost their plating to standing water.
function loom(k,offset){
  const axis=new T.Vector3(),side=axis.clone(),up=axis.clone(),normal=axis.clone()
  let p=[],n=[],uv=[],rgb=[],index=[]
  function run(points,r,steps=4,tarnish=.48){
    const a=points[0],b=points[points.length-1],dx=b[0]-a[0],dz=b[2]-a[2]
    const vertical=Math.abs(b[1]-a[1])>Math.hypot(dx,dz)
    let along=(offset+=.137)
    for(let i=0;i<points.length;i++){
      const v=points[i],before=points[i-1]||v,after=points[i+1]||v
      const dy=v[1]-before[1]
      if(i)along+=Math.hypot(v[0]-before[0],dy,v[2]-before[2])/.7
      axis.set(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize()
      up.set(0,vertical?0:1,vertical?1:0)
      side.crossVectors(up,axis).normalize()
      up.crossVectors(axis,side)
      const wear=tarnish*Math.max(.06,Math.min(1,(.77-v[1])*2.7))
      for(let j=0;j<=steps;j++){
        const theta=j/steps*2*Math.PI
        normal.copy(side).multiplyScalar(Math.cos(theta)).addScaledVector(up,Math.sin(theta))
        const id=p.length/3,prev=id-steps-1
        p.push(v[0]+r*normal.x,v[1]+r*normal.y,v[2]+r*normal.z)
        n.push(normal.x,normal.y,normal.z)
        uv.push(offset+theta*r/.7,along)
        rgb.push(1-.47*wear,.98-.73*wear,.93-.83*wear)
        if(j<steps&&i)index.push(prev,prev+1,id,prev+1,id+1,id)
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [name,array] of [['position',p],['normal',n],['color',rgb],['uv',uv]]){
      g.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv'?2:3))
    }
    g.setIndex(index)
    k.mesh(g,0,0,0,0xfffcf5,'galvanized')
    p=[];n=[];uv=[];rgb=[];index=[]
  }
  return {run,finish}
}

export function marketCarts(k,{papers,parcel,bottle,sack,stamp,rattle}){
  const {at,box,cyl,mesh,rod,beam,shadow}=k
  // Tread with two chamfers, recessed centre and an axle shared by both
  // sides of the fork. One profiled source serves all twelve worn wheels.
  const tyre=new T.LatheGeometry([[.031,-.014],[.052,-.014],[.058,-.009],
    [.058,.009],[.052,.014],[.031,.014]].map(p=>new T.Vector2(...p)),14)
  const {uv}=tyre.attributes
  turning(tyre,14,[0,1,4,5],true)
  // The tread sheet runs across U, with eight repeats around the wheel.
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*8)
  function caster(x,z,steer,swivel){
    at(x,0,z,steer,()=>{
      const cx=swivel?.022:0
      mesh(tyre,cx,.058,0,0x4f443a,'tire',half)
      shadow(cx,.004,0,.15,.074,.83)
      cyl(cx,.058,0,.032,.029,0xb3a690,'galvanized',10,half)
      cyl(cx,.058,0,.017,.038,0x876a4d,'iron',8,half)
      cyl(cx,.058,0,.009,.058,steel,'galvanized',6,half)
      for(const s of sides){
        const z=.02*s
        beam([cx,.046,z],[0,.129,z],.032,.007,0xad9681,'galvanized')
      }
      box(0,.126,0,.046,.01,.049,steel,'galvanized')
      cyl(0,.136,0,.024,.013,0xb39776,'iron',9)
    })
  }
  return function cart(green){
    const location=k.world(0,0,0).z
    const far=location< -70
    const paint=green?far?0x3a7758:0x32705d:0xde3b21
    const {run,finish}=loom(k,location*.536)
    // Two separate tapered sections, fixed tub and rear swinging gate.
    // The side ties run on the outside of the uprights. Bottom rods run
    // just above the inner rails, supporting the load at y=.421.
    for(const s of sides){
      for(let j=0;j<=20;j++){
        const f=j/20
        run([[front+(tail-front)*f,floor,s*(.167+.033*f)],
          [lip+(pivot-lip)*f,rim+.08*f,s*(.195+.046*f)]],j%20?.0033:.0065)
      }
      for(let j=0;j<=6;j++){
        const f=j/6,edge=j===6||j===0
        run([[front+(lip-front)*f,floor+(rim-floor)*f,(.172+.028*f)*s],
          [tail+(pivot-tail)*f,floor+(.887-floor)*f,(.205+.041*f)*s]],
          edge?.008:.0034,edge?7:4)
      }
      finish()
    }
    for(const rear of [false,true]){
      const x=rear?tail:front,X=rear?pivot:lip,Y=rear?.887:rim
      const z=rear?.2:.167,Z=rear?.241:.195,sign=rear?1:-1
      for(let j=-5;j<=5;j++){
        run([[x,floor,z*j/6],[X,Y,Z*j/6]],.0032)
      }
      for(let j=0;j<=6;j++){
        const f=j/6,edge=j===6||j===0
        const u=x+(X-x)*f+.005*sign,v=floor+(Y-floor)*f,w=z+(Z-z)*f
        run([[u,v,-w],[u,v,w]],edge?.008:.0034,edge?7:4)
      }
      finish()
    }
    for(let j=0;j<=20;j++){
      const f=j/20,x=front+(tail-front)*f,z=.167+.033*f
      run([[x,.417,-z],[x,.417,z]],.004,4,.73)
    }
    finish()
    // Curved stays, low bulk carrier, socketed handle, folding seat.
    for(const s of sides){
      run([[-.416,.155,.165*s],[.294,.155,.18*s]],.014,8,.63)
      run([[-.27,.158,.169*s],[.063,.386,.184*s],[.114,.402,.184*s],[.282,.402,.199*s]],.013,6)
      run([[.232,.155,.18*s],[.355,.895,.23*s],[.403,.979,.234*s],[.427,.991,.234*s]],.015,8)
      run([[.27,.402,.197*s],[.313,.402,.199*s],[.32,.436,.2*s]],.013,6)
      run([[pivot,.887,.24*s],[.358,.903,.23*s]],.012,6)
      run([[.21,.678,.185*s],[.253,.68,.185*s],[.303,.866,.195*s],[.32,.887,.22*s]],.006)
      for(const j of [.061,.121])run([[-.416,.154,j*s],[.294,.154,j*s]],.005)
      finish()
      caster(-.394,.165*s,s*(far?.13:-.19)+(green?.19:.11),true)
      caster(.284,.18*s,0,false)
      // Crimped rail caps and the pin that lets the gate fold inwards.
      cyl(-.413,.155,.165*s,.016,.019,0xac9484,'galvanized',8,0,0,half)
      cyl(.291,.155,.18*s,.016,.019,0x947a5a,'galvanized',8,0,0,half)
      cyl(pivot,.887,.237*s,.013,.03,0xb39272,'galvanized',8,half)
      cyl(lip,.807,.193*s,.011,.025,0xddc1a7,'galvanized',8,half)
      cyl(.427,.991,.238*s,.024,.015,paint,'haul',12,half)
      cyl(.427,.991,.247*s,.013,.006,0x7c6a54,'galvanized',8,half)
    }
    for(const x of [-.416,-.18,.096,.294]){
      const z=x>0?.183:.167
      run([[x,.155,-z],[x,.155,z]],x===-.416||x===.294?.011:.005,6)
    }
    run([[.212,.678,-.185],[.212,.678,.185]],.008,6)
    finish()
    rod([.427,.991,-.232],[.427,.991,.232],.021,paint,'haul',15)
    box(.267,.749,0,.014,.154,.369,paint,'haul',0,0,-.27)
    // Enamel sign sits proud of the mesh. The printed face and all four
    // rivets follow the angle of the actual front panel.
    const y=.695,x=front-(y-floor)*Math.tan(pitch)-.016
    box(x,y,0,.014,.159,.314,paint,'haul',0,0,pitch)
    stamp(green?'market':'supply',x-.008,y-.001,0,.293,.143,labelAngle)
    for(const s of sides)for(const t of sides){
      cyl(x-.009-s*.067*Math.sin(pitch),y+s*.067*Math.cos(pitch),t*.143,
        .0047,.007,0x9b866b,'galvanized',6,0,0,half+pitch)
    }
    if(green){
      sack(far?.046:-.126,.421,0,.161,far?0x3d3936:0x49454a)
      bottle(far?-.257:.148,.421,far?-.074:.087)
    }else{
      parcel(-.147,.421,-.004,-.023,.408,.278,.311,4)
      papers(-.147,.699,-.004,-half,1)
      bottle(.122,.421,.081,0x734128)
      bottle(.166,.421,-.054)
    }
    rattle(.34,.91,0)
  }
}
