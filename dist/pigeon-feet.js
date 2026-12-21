import {Matrix4} from 'three'

const {PI,sin,cos}=Math,tau=2*PI,pivot=4.3

// Each foot has three forward digits and one opposing hallux. These
// measurements are in the same millimetre space as the bird's plumage.
export function feet(b,level){
  const close=level===2
  function shade(col,f){
    return (Math.min(255,(col>>16)*f)<<16)|(Math.min(255,((col>>8)&255)*f)<<8)|Math.min(255,(col&255)*f)
  }
  // A swept cross section has basis U x V pointing along the limb.
  function ring(n,prev,emit){
    const row=[]
    for(let j=0;j<n;j++){
      const a=tau*j/n
      row.push(emit(cos(a),sin(a),j/n))
    }
    if(prev)for(let j=0;j<n;j++){
      const next=(j+1)%n
      b.quad(prev[j],prev[next],row[next],row[j])
    }
    return row
  }
  for(let i=0;i<2;i++){
    const side=i?1:-1,x0=16*side,leg=7+i,foot=9+i
    if(!level){
      // Keep the silhouette grounded even when another bird takes the
      // last close-detail slot. Carry the same leg, toe and grip poses.
      const heel=ring(3,null,(u,v,s)=>
        b.v(x0+6*u,2.5,-6*v,0xb66b62,8,s,0,foot))
      const ankle=ring(3,heel,(u,v,s)=>
        b.v(x0+2*side+6*u,35,-10-6*v,0xaf7575,8,s,1,leg))
      ring(3,ankle,(u,v,s)=>
        b.v(x0+2*side+15*u,69,-4-17*v,0x79777a,8,s,0,leg,1,0))
      const top=b.v(x0,7,0,0xca8279,8,.5,.5,foot)
      const left=b.v(x0-7,0,0,0x944b44,8,0,.5,foot)
      const right=b.v(x0+7,0,0,0x944b44,8,1,.5,foot)
      const front=b.v(x0,.3,24,0xa8645c,8,.5,1,foot,0,0,x0,-7,14)
      const back=b.v(x0,.3,-16,0x9b5f59,8,.5,0,foot,0,0,x0,-4,-12)
      b.tri(top,left,front);b.tri(top,front,right)
      b.tri(top,right,back);b.tri(top,back,left)
      continue
    }
    // The metatarsal pad merges into the heel. Scutes along the front
    // of the shank overlap at a shallow angle, thinning toward the rear.
    let row
    function shank(y,rx,rz,color,ridge=0){
      const t=(y-pivot)/35
      row=ring(close?8:5,row,(u,v,s)=>{
        const lip=ridge*(.65-.35*v)
        const x=x0+u*(rx+lip)+side*1.9*t
        const z=-10.6*t+.74*sin(PI*t)-v*(rz+lip)
        const tone=shade(color,1-.085*v+.027*sin(y*2+7*u))
        return b.v(x,y-.37*v,z,tone,8,s,t,leg,Math.max(0,Math.min(1,(11-y)/7)),foot)
      })
    }
    shank(.56,2.6,2.5,0x804837)
    shank(3.94,4.9,5.9,0xab6157)
    shank(7.41,3.89,4.14,0xc46c64)
    if(close)for(let j=0;j<10;j++){
      const a=j/10,y=8.2+a*28,r=3.1+.66*cos(a*PI)**2
      shank(y,r-.17,r-.04,0x9e5156)
      shank(y+.49,r+.04,r+.14,0xe6a094,.18)
      shank(y+2.55,r,r+.12,shade(0xc37070,.95+.043*sin(5.1*j+i)))
    }
    shank(35.98,4.14,4.25,0xa0594e)
    shank(40,4.56,5.02,0x86594e)
    // Grey feather trousers. Skin into the hip as the leg bends so the
    // joint can tuck under the rump without opening a gap in the belly.
    row=null
    function cuff(y,z,r,depth,w,c){
      row=ring(close?12:5,row,(u,v,s)=>
        b.v(x0+1.9*side+r*u,y,z-depth*v,shade(c,1-.077*v+.056*sin(s*35)),1,s,(81-y)/46,leg,w,0))
    }
    cuff(35,-9,4.3,5.1,0,0x797578)
    if(close)cuff(39,-10,7,7.8,.07,0x928d89)
    cuff(46,-9.42,10.3,11,.24,0x928e8b)
    if(close)cuff(56,-7.2,13.72,15.64,.53,0x8e8987)
    cuff(66,-4.2,15,18,.83,0x726c69)
    cuff(81,2,13,15,1,0x514d4c)
    if(close)for(let j=0;j<33;j++){
      const a=j*2.3999632+i,p=sin(a*11.42),h=49+j%3*5.5+p*2.65
      const width=.348+.073*cos(j*4.3),len=14.9+1.45*p
      const color=shade(0x938f8e,.965+.14*sin(5.7*j+i))
      const feather=(s,v)=>{
        const y=h-v*len,rad=6+(y-34)*.433+v*(1.6+1.56*s*s)
        const u=a+s*width,z=-10+.123*(y-39)
        return b.v(x0+1.9*side+cos(u)*rad,y,z-sin(u)*rad*1.135,
          shade(color,.79+.26*v+.04*p),1,.5+s*.5,v,leg,Math.max(0,(y-36)*.023),0)
      }
      const start=feather(0,0),l=feather(-1,.61),m=feather(0,.6),r=feather(1,.61)
      const a0=feather(-.6,.93),end=feather(.025,1.08),a1=feather(.58,.965)
      b.tri(l,m,start);b.tri(m,r,start)
      b.quad(a0,end,m,l);b.quad(end,a1,r,m)
    }

    function digit(dx,dz,length,width,scales,reach){
      row=null
      const d=Math.hypot(dx,dz),u=side*dx/d,v=dz/d
      // A single rest mesh has separate flat and cylindrical contacts.
      // Wrap the foretoes and hallux around opposite sides of the wire.
      function arc(distance,y,r,h,color,claw=false){
        const a=distance/length
        row=ring(close?6:4,row,(c,s,f)=>{
          const x=x0+distance*u+c*r*v
          const z=distance*v-c*r*u
          const height=Math.max(0,y+s*h)
          const theta=z/16.05
          const rgb=shade(color,1+.097*s+.031*cos(19*a+7*c))
          return b.v(x,height,z,rgb,claw?9:8,f,a,foot,0,0,x,
            (14+height)*cos(theta)-14,(14+height)*sin(theta))
        })
      }
      arc(.04,4.08,3.07,2.28,0x99544b)
      arc(4.5,3.05,width*1.14,3.62,0xb3625d)
      if(close)for(let j=0;j<scales;j++){
        const t=j/scales,l=5.73+t*(length-6.27)+.165*sin(j*7.7+length)
        const joint=.5+.5*cos(4*PI*t+.36*scales)
        const r=width*(.94-.34*t+.082*joint),y=r+.42
        arc(l,y,r*.963,r+.26,0xa45d60)
        arc(l+.43,y+.02,r*1.017,r+.43,joint>.48?0xd99489:0xca766e)
      }
      arc(length-1.36,2.07,1.75,2.52,0xca8771)
      if(close)arc(length-.34,2.14,1.66,1.88,0xa96f61)
      arc(length,2.28,1.32,1.41,0x614b41,true)
      if(close){
        arc(length+.87,2.55,1.23,1.23,0x886f5c,true)
        arc(length+reach*.54,2.24,.784,.89,0x79634d,true)
      }
      arc(length+reach*.89,1.09,.53,.57,0x493c33,true)
      arc(length+reach,.142,.12,.15,0x322d2b,true)
      for(let j=2;j<row.length;j++)b.tri(row[0],row[j-1],row[j])
    }
    digit(-.63,1,19.5,2.13,6,4.75)
    digit(.116,1,27.44,2.33,9,5.58)
    digit(.856,1,20.75,2.08,7,4.01)
    digit(-.14,-1,15.97,2.22,5,4.45)
  }
}

// The middle digit has the greatest reach. Intersect the path of
// its claw tip with the top arc of a round perch. The shorter digits
// then follow that curl. On broad, flat handrails all pads stay down.
const tip=32.81,dy=14*(cos(tip/16.05)-1),dz=14*sin(tip/16.05)-tip
const norm2=dy*dy+dz*dz
export function gripAmount(bird){
  const seat=bird.perch
  if(seat?.kind==='wire')return 1
  if(seat?.kind!=='rail'||seat.width)return 0
  const r=1000*(seat.radius||.024)/(bird.scale||1)
  const d=-(r*dy+tip*dz)
  // Limit the arc at the pad as well on wide, shallow-crowned pipes.
  const pad=16.05*16.05/(14*r+2*16.05*(16.05-14)+10)
  return Math.min(pad,tip*tip/(d+Math.sqrt(Math.max(0,d*d-norm2*tip*tip))))
}

const limb=new Matrix4(),balance=new Matrix4(),rotate=new Matrix4()
// Pose in local millimetres. The first half of a stride is phase locked
// to forward travel. The return arc matches the stance velocity at both
// ends so the opposite foot is already loaded when a toe leaves the ground.
export function legPose(put,bird){
  const tuck=bird.tuck,walk=bird.walk*(1-tuck),crouch=bird.crouch*(1-tuck)
  const pull=sin(tuck*PI)
  // Scale the wrapped digits around the top tangent, so small birds
  // grip the same cable without sinking into it. Use the actual radius
  // of the copper string or the thicker lamp cable.
  const radius=bird.perch?.kind==='wire'?bird.perch.span?.radius:0
  const grip=radius?1+(radius/(.014*(bird.scale||1))-1)*(1-tuck)**2:1
  // The parent frame includes postural sway. Unwind just its roll and
  // pitch at contact, preserving the pitch of the cable itself.
  const seat=bird.perch
  const tilt=seat?.tilt?seat.tilt*cos(bird.yaw-seat.yaw)*(1-tuck):0
  const stay=(1-tuck)**2
  balance.makeRotationZ(-tilt-(bird.bank||0)*stay)
  balance.multiply(rotate.makeRotationX((bird.pitch||0)*stay))
  if(tilt)balance.multiply(rotate.makeRotationZ(tilt))
  for(let i=0;i<2;i++){
    const phase=((bird.stride/PI+1-i)%2+2)%2
    const swing=Math.max(0,phase-1)
    const recovery=swing*swing*(3-2*swing)
    const stride=walk*(32.5-65*phase+130*recovery)
    const lift=walk*sin(PI*swing)
    const y=pivot+lift*16.8+tuck*66.8+pull*16.2
    const z=stride-51*tuck-7.1*pull
    const angle=.957*tuck-.0152*stride-.464*crouch-.19*lift
    const scale=1-.094*crouch
    const c=cos(angle),s=sin(angle)
    limb.set(1,0,0,0, 0,c*scale,-s,y-c*scale*pivot, 0,s*scale,c,z-s*scale*pivot, 0,0,0,1)
    put(7+i,limb.premultiply(balance))
    // Toe-off first, trailing toes while airborne, then splay before
    // contact. Toes fold rearward against the tail coverts during flight.
    const toe=.234*walk*sin(tau*swing)+3.46*tuck
    const ct=cos(toe)*grip,st=sin(toe)*grip
    limb.set(1,0,0,0, 0,ct,-st,y+(grip-1-ct)*pivot, 0,st,ct,z-st*pivot, 0,0,0,1)
    put(9+i,limb.premultiply(balance))
  }
}
