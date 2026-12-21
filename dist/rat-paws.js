import * as T from 'three'

const tau=Math.PI*2,clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep
const mix=(a,b,t)=>a+(b-a)*t

// Each limb is swept along its moving joints. The topological order is
// intentional. The forearms, haunches and pads precede the toe and claw
// indices, so the distant draw and upload can both end at the last pad.
export function ratPaws(root,nav){
  const legs=[],indices=[],tints=[],rings=[]
  function tube(sides,tones){
    const offset=tints.length/3
    const part={offset,sides,n:tones.length,points:new Float32Array(tones.length*5)}
    const basis=rings[sides]??(rings[sides]=new Float32Array(sides*2))
    for(let j=0;j<sides;j++){
      basis[2*j]=Math.cos(tau*j/sides);basis[2*j+1]=Math.sin(tau*j/sides)
    }
    const color=new T.Color()
    for(let i=0;i<tones.length;i++){
      color.set(tones[i])
      for(let j=0;j<sides;j++){
        const s=.91+.075*Math.sin(j*37+i*2.6)-.08*basis[j*2+1]
        tints.push(Math.round(color.r*s*255),Math.round(color.g*s*255),Math.round(color.b*s*255))
        if(i){
          const a=offset+(i-1)*sides+j,b=a+(j+1===sides?1-sides:1)
          indices.push(a,b,a+sides,a+sides,b,b+sides)
        }
      }
    }
    return part
  }
  for(let i=0;i<4;i++){
    const back=i>=2,sign=i%2?-1:1
    legs.push({sign,back,foot:null,arm:null,toes:[],
      x0:sign*(back?.035:.026),z0:back?-.044:.064,px:0,pz:0,heading:0,
      x:0,y:0,z:0,u:0,heel:0,lift:0,turn:0,settle:1})
  }
  for(const l of legs){
    l.arm=tube(8,[0x3d3329,0x473527,0x533e2f,0x634b39,0x725744,0x806150,0xa47b6b,0xb87d6d,0x875a4c])
    l.foot=tube(7,[0xa46f5d,0xb68570,0xc6907a,0xd9a28e,0xbc826e,0xd6a08c,0x885749])
  }
  const coarse=indices.length,small=tints.length
  for(const l of legs){
    const n=l.back?5:4
    for(let j=0;j<n;j++){
      const offset=j-(n-1)/2
      const length=(l.back?.0155:.0128)-Math.abs(offset)*.00245-(j===0&&l.back?.003:0)
      l.toes.push({offset,length,part:tube(5,[0xa86f60,0xdeaa94,0xab7566,0xd49b86,0xe3b19e,0xaf7366,0xe6c8a4,0xead9b8,0xb39976])})
    }
  }
  // A fringe of guard hairs tapers to the bare skin above the ankles.
  // Each wedge follows two neighbouring rings of the moving upper limb.
  const hairs=[]
  for(const l of legs)for(let i=2;i<6;i++)for(let j=0;j<8;j++){
    const a=l.arm.offset+i*8+j,b=l.arm.offset+i*8+(j+1)%8
    const v=tints.length/3,noise=Math.sin(i*115+j*211+l.sign*17)
    const s=.46+.36*noise,w=.078+.019*noise
    const len=(l.back?.005:.0035)*(1-.32*noise)
    hairs.push({a,b,v,s,w,len})
    indices.push(v,v+1,v+2)
    for(let m=0;m<3;m++)for(let c=0;c<3;c++)
      tints.push(Math.round(tints[a*3+c]*(m===2?1.24+.3*noise:.87+.24*noise)))
  }
  const g=new T.BufferGeometry()
  const p=new T.BufferAttribute(new Float32Array(tints.length),3).setUsage(T.DynamicDrawUsage)
  const n=new T.BufferAttribute(new Float32Array(tints.length),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',p);g.setAttribute('normal',n)
  g.setAttribute('color',new T.Uint8BufferAttribute(tints,3,true))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.075,0),.23)
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.74}))
  mesh.name='Rat • haunches and paws'
  mesh.receiveShadow=true
  root.add(mesh)

  function point(part,i,x,y,z,rx,ry){
    const a=part.points
    i*=5;a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=rx;a[i+4]=ry
  }
  // Project the side axis into each tangent plane so adjacent rings
  // turn together. The profile derivative rounds the lit knuckles.
  function sweep(t){
    const a=t.points,m=t.sides,basis=rings[m],last=(t.n-1)*5
    let j=t.offset
    for(let i=0;i<=last;i+=5){
      const prev=Math.max(0,i-5),next=Math.min(last,i+5)
      let x=a[next]-a[prev],y=a[next+1]-a[prev+1],z=a[next+2]-a[prev+2]
      const inv=1/Math.sqrt(x*x+y*y+z*z+1e-15)
      x*=inv;y*=inv;z*=inv
      const invSide=1/Math.sqrt(y*y+z*z+1e-14)
      const vy=z*invSide,vz=-y*invSide
      const ux=vy*z-vz*y,uy=vz*x,uz=-vy*x
      const du=(a[next+3]-a[prev+3])*inv,dv=(a[next+4]-a[prev+4])*inv
      for(let k=0;k<m;k++){
        const s=basis[k*2],c=basis[k*2+1],u=a[i+3]*s,v=a[i+4]*c
        p.setXYZ(j,a[i]+ux*u,a[i+1]+uy*u+vy*v,a[i+2]+uz*u+vz*v)
        const slope=du*s*s+dv*c*c
        const su=s*a[i+4],cv=c*a[i+3]
        const w=slope*Math.sqrt(su*su+cv*cv)
        const nx=su*ux-x*w,ny=su*uy+cv*vy-y*w,nz=su*uz+cv*vz-z*w
        const norm=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18)
        n.setXYZ(j,nx*norm,ny*norm,nz*norm)
        j++
      }
    }
  }
  function along(part,i,a,b,t,rx,ry,bulge=0){
    point(part,i,mix(a.x,b.x,t),mix(a.y,b.y,t)+bulge,mix(a.z,b.z,t),rx,ry)
  }
  function fringe(){
    const pos=p.array,nor=n.array
    for(let i=0;i<hairs.length;i++){
      const {a,b,v,s,w,len}=hairs[i]
      for(let j=0;j<3;j++){
        const ia=3*a+j,ib=3*b+j,iv=3*v+j
        const dir=mix(nor[ia],nor[ib],s)
        const edge=mix(pos[ia],pos[ib],s),across=w*(pos[ib]-pos[ia])
        const base=edge+dir*.00024
        nor[iv]=nor[iv+3]=nor[iv+6]=dir
        pos[iv]=base-across;pos[iv+3]=base+across
        pos[iv+6]=base+.44*(mix(pos[ia+24],pos[ib+24],s)-edge)+dir*len*.38
      }
    }
  }
  const joint=new T.Vector3(),bend=new T.Vector3(),heel=new T.Vector3(),pad=new T.Vector3()
  function sculpt(l,pose,near){
    const {back,sign,arm,foot}=l,base=back?pose.hip:pose.shoulder
    const hand=back?0:Math.max(pose.stand,pose.groom)
    const wrist=back?.038:.015
    const toeX=Math.sin(l.turn),toeZ=Math.cos(l.turn)
    const curl=l.air*.36+hand*.68
    const len=wrist*Math.cos(curl)
    pad.set(l.x,l.y,l.z)
    heel.set(l.x-toeX*len,l.y+(back?.0045:.0063)+Math.sin(curl)*wrist+l.heel*(1-l.air),l.z-toeZ*len)
    joint.set(base.x+sign*(back?.026:.020),base.y,base.z)
    // The elbow points back. Hind knees fold forward above the long
    // plantigrade hind foot, well ahead of the heel. Solve the two links
    // in the sagittal plane, allowing the extremities to abduct slightly.
    const dy=heel.y-joint.y,dz=heel.z-joint.z
    const d=Math.sqrt(dy*dy+dz*dz+1e-9)
    // In a bound the hock can pass almost directly through the hip's
    // vertical projection. Guide the bend forward instead of allowing a
    // two-link solver to invert the knee when the heel rises this high.
    const half=back?.042:.029
    const push=(back?1:-1)*Math.sqrt(Math.max(.000003,half*half-.25*d*d))
    const slope=clamp(dz/d,back?-.37:-.46,back?.22:.45)
    bend.set(mix(joint.x,heel.x,.52)+sign*(back?.003:.001),
      joint.y+.5*dy+slope*push,joint.z+.5*dz+Math.sqrt(1-slope*slope)*push)
    if(!back){
      bend.y-=.017*pose.groom
      bend.x+=.005*sign*pose.groom
    }
    const w=back?1.12:.70
    along(arm,0,joint,bend,-.55,.006*w,.007*w)
    along(arm,1,joint,bend,-.22,.014*w,.015*w)
    along(arm,2,joint,bend,.23,.016*w,.018*w)
    along(arm,3,joint,bend,.69,.014*w,.014*w)
    along(arm,4,bend,heel,.084,.011*w,.010*w)
    along(arm,5,bend,heel,.37,.0095*w,.008*w)
    along(arm,6,bend,heel,.79,.0058*w,.0056*w)
    along(arm,7,bend,heel,.98,.0052*w,.0049*w)
    along(arm,8,bend,heel,1.08,.0001,.0001)
    sweep(arm)
    const span=back?.0082:.0069
    along(foot,0,heel,pad,-.127,.00005,.00005)
    along(foot,1,heel,pad,-.019,.0048,.0042)
    along(foot,2,heel,pad,.17,.005,.0046)
    along(foot,3,heel,pad,.57,.0059,.0041,.0007)
    along(foot,4,heel,pad,.69,.0062,.0033)
    along(foot,5,heel,pad,.89,span,.0036)
    const reach=near?.001:(back?.012:.009)
    point(foot,6,pad.x+reach*toeX,pad.y-.001,pad.z+reach*toeZ,.0002,.0002)
    sweep(foot)
    if(!near)return
    for(let j=0;j<l.toes.length;j++){
      const toe=l.toes[j],t=toe.part,dx=sign*toe.offset
      const a=l.turn+dx*(.198-.068*l.air)
      const sx=Math.sin(a),sz=Math.cos(a)
      const x=pad.x+toeZ*dx*.0031,y=pad.y-.001,z=pad.z-toeX*dx*.0031
      const len=toe.length
      for(let i=0;i<9;i++){
        const f=finger[i]*len
        const bend=knuckle[i]-.0012*l.air*f/len
        const radius=width[i]
        point(t,i,x+sx*f,y+bend,z+sz*f,radius,radius*.93)
      }
      sweep(t)
    }
  }
  const finger=[-.24,.01,.17,.36,.53,.65,.70,.85,1]
  const knuckle=[0,.0006,.0001,.00098,.00019,-.00048,.0001,-.00024,-.00204]
  const width=[.0015,.00181,.00144,.00175,.00152,.00122,.00095,.00067,.00006]

  const pRange={start:0,count:0},nRange={start:0,count:0}
  let previous=0,time=0,initial=true
  return function update(r,pose,dt,near,reset){
    const {scale,yaw,speed}=r
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const stride=.105+.055*pose.run+.14*smooth(speed,1.05,2.7)
    const sprint=smooth(speed,.87,1.98)
    const duty=.609-.16*pose.run-.213*sprint
    const move=smooth(speed,.009,.176)
    const reach=.5*duty*stride*move
    const cycle=pose.phase/tau-Math.floor(pose.phase/tau)
    const start=initial||reset
    if(start)time=((r.seed||0)%997)*.031
    time+=dt
    // Contacts are tied to the actual distance phase, not elapsed time.
    if(!start&&speed>.045){
      const before=2*previous,now=2*cycle
      r.step+=Math.floor(now+(now<before?2:0))-Math.floor(before)
    }
    previous=cycle;initial=false
    const stand=Math.max(pose.stand,pose.groom)
    for(let i=0;i<4;i++){
      const l=legs[i],{sign,back}=l
      // A lateral-sequence walk gathers to a diagonal trot. In flight
      // the two hind push-offs bunch together just behind each other.
      const delay=i===0?0:i===1?.5-.408*sprint:i===2?.5:.416*sprint
      const raw=cycle-delay+(back?.058*(1-pose.run):0)
      const u=raw-Math.floor(raw)
      const side=l.x0,fore=l.z0-(back?.010*stand:0)
      const yawOffset=sign*(back?.19:.11)
      const dx=(l.px-r.x)/scale,dz=(l.pz-r.z)/scale
      const lockedX=dx*cos-dz*sin,lockedZ=dx*sin+dz*cos
      const twist=Math.atan2(Math.sin(l.heading-yaw),Math.cos(l.heading-yaw))
      let x=lockedX,z=lockedZ,angle=twist,lift=0
      if(move>.015){
        l.settle=1
        const t=clamp((u-duty)/(1-duty),0,1)
        if(u>=duty){
          // Swing from the trailing contact to the next planted position.
          // End tangents cancel the body's speed at takeoff and touchdown.
          const release=smooth(t,0,.38)
          const path=reach*(2*smooth(t,0,1)-1)-stride*move*(1-duty)*t*(1-t)*(1-2*t)
          lift=Math.sin(Math.PI*t)*move
          x=mix(lockedX,side,release)+sign*.0034*lift
          z=mix(lockedZ,fore+path,release)
          angle=mix(twist,yawOffset,release)
          if(start){
            x=side+sign*.0034*lift;z=fore+path;angle=yawOffset
          }
        }else if(start||l.u>u||l.u>=duty){
          x=side;z=fore+reach-stride*u*move;angle=yawOffset
        }
      }else{
        // A stop need not land on a particular phase. Finish the last
        // swing, then step once more if the body turns over fixed feet.
        if(start){
          x=side;z=fore;angle=yawOffset;l.settle=1
        }else{
          if(l.settle===1&&(l.lift>.03||Math.abs(lockedZ-fore)>.012+i*.002||
             Math.abs(lockedX-side)>.009+i*.001||Math.abs(twist-yawOffset)>.43)){
            l.settle=0;l.sx=l.groundX;l.sz=l.groundZ;l.sa=l.groundYaw;l.sl=l.lift
          }
          if(l.settle<1){
            l.settle=Math.min(1,l.settle+dt*(9+i*.81))
            const s=smooth(l.settle,0,1)
            x=mix(l.sx,side,s);z=mix(l.sz,fore,s);angle=mix(l.sa,yawOffset,s)
            lift=l.sl*(1-s)+Math.sin(l.settle*Math.PI)*.44
          }
        }
      }
      // Clamp reach on a rapid pivot. Replant directly in world space
      // so motion of the spine cannot drag a stationary contact around.
      x=clamp(x,side-.014,side+.014);z=clamp(z,fore-.041,fore+.041)
      l.px=r.x+(x*cos+z*sin)*scale
      l.pz=r.z+(z*cos-x*sin)*scale
      l.heading=yaw+angle;l.u=u;l.lift=lift
      l.groundX=x;l.groundZ=z;l.groundYaw=angle
      const floor=nav.height(l.px,l.pz)
      const footY=(floor-r.y)/scale
      const heelX=l.px-(back?.038:.015)*Math.sin(l.heading)*scale
      const heelZ=l.pz-(back?.038:.015)*Math.cos(l.heading)*scale
      const heelY=(nav.height(heelX,heelZ)-r.y)/scale
      l.heel=clamp(heelY-footY,-.003,.015)
      let y=footY+.00335+lift*(.009+.006*pose.run+.006*sprint)
      if(!back&&stand>.0001){
        const wave=time*24+sign*.62
        const touch=pose.groom
        const {nose,shoulder}=pose
        // Flex the wrists against the chest. While grooming the pads
        // lift on either side of the muzzle and brush back over the cheeks.
        const tuckX=shoulder.x+sign*.015
        const tuckY=shoulder.y-.023
        const tuckZ=shoulder.z+.039
        x=mix(x,mix(tuckX,nose.x+sign*(.009+.003*Math.cos(wave)),touch),stand)
        y=mix(y,mix(tuckY,nose.y-.011+.012*Math.sin(wave),touch),stand)
        z=mix(z,mix(tuckZ,nose.z-.013+.010*Math.cos(wave),touch),stand)
        angle=mix(angle,-sign*.34,stand)
        lift=mix(lift,.81,stand)
      }
      l.turn=angle;l.x=x;l.y=y;l.z=z;l.air=lift
      sculpt(l,pose,near)
    }
    if(near)fringe()
    const count=near?tints.length:small
    g.setDrawRange(0,near?indices.length:coarse)
    pRange.count=nRange.count=count
    p.clearUpdateRanges();p.updateRanges.push(pRange);p.needsUpdate=true
    n.clearUpdateRanges();n.updateRanges.push(nRange);n.needsUpdate=true
  }
}
