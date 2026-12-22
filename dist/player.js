import * as T from 'three'
import {bodyCamera,Spring} from './body-camera.js'
import {diver,SURFACE} from './dive.js'
import {views} from './world.js'
import {mount,advance} from './motion.js'
import {survival} from './survival.js'
import {sleepSequence} from './sleep.js'
import {manipulation} from './manipulation.js'
const {clamp,smoothstep}=T.MathUtils
const rad=.267, STEP=.255, GRAVITY=13.65, GRACE=.085, NEAR=.132
const damp=(dt,rate)=>1-Math.exp(-dt*rate)
const sq=x=>x*x
const noItems=[],directions=[false,true]
function spatial(items){
  const map=new Map()
  for(let a of items){
    for(let i=Math.floor((a.x-a.dx-1.7)/6);i<=Math.floor((a.x+a.dx+1.7)/6);i++)
      for(let j=Math.floor((a.z-a.dz-1.7)/6);j<=Math.floor((a.z+a.dz+1.7)/6);j++){
        const key=4096*i+j
        if(!map.has(key))map.set(key,[])
        map.get(key).push(a)
      }
  }
  return (x,z)=>map.get(Math.floor(x/6)*4096+Math.floor(z/6))||noItems
}
function nearDoor(d,x,z,a=d.root.rotation.y){
  const dx=x-d.root.position.x,dz=z-d.root.position.z
  const cos=Math.cos(a),sin=Math.sin(a),f=clamp(dx*cos-dz*sin,0,d.w)
  return Math.hypot(dx-f*cos,dz+f*sin)
}
export function player(k,snd,pad={x:0,y:0}){
  const walls=spatial(k.walls),floors=spatial(k.floors)
  // Use broad, low solid props as additional support. Thin rails, planter
  // lips and vertical partitions must never become climbable staircases.
  const props=spatial(k.walls.filter(a=>!a.slab&&a.dx>.16&&a.dz>.16&&a.dy<=.62&&a.y+a.dy>1.05))
  const ramps=spatial(k.ramps.map(r=>({
    x:(r.start.x+r.end.x)/2,z:(r.start.z+r.end.z)/2,
    dx:(Math.abs(r.start.x-r.end.x)+r.width)/2,dz:(Math.abs(r.start.z-r.end.z)+r.width)/2,r
  })))
  const keys={},feet=new T.Vector3(),eye=new T.Vector3(),velocity=new T.Vector3(),motion=new T.Vector2()
  const dive=diver(k,feet,velocity,spatial,rad)
  let yaw=0,pitch=0,swimming=false,onFloor=true,bob=0,climb=null,indoor=0,eyeHeight=1.68,walking='wood'
  let lowStance=false,mantle=null,grace=0,buffer=0,stairs=false
  const lens=bodyCamera(k,feet,eye),stance=new Spring()
  const compression=new Spring()
  let gradeLag=0,waterLimit=.117,aimYaw=0,aimPitch=0
  const contacts={step:emit}
  const launch=k.ramps.find(r=>r.launch)
  let flight=null,physicsTime=0
  const house=k.refuge
  const needs=survival(k,feet,eye,walls)
  const hands=manipulation(k,feet,eye,walls,floors,doorCue,dive.channel)
  function busy(){
    const a=hands.reach
    return !!(needs.sleeping||a&&(a.kind==='consume'||a.kind==='water'))
  }
  function phone(){
    if(!seated&&!swimming&&!climb&&!mantle)hands.phoneToggle()
  }
  let seated=null
  function emit(type,d){
    const weight=(d?.crouch ? .14 : d?.sprint ? .9 : .5)+Math.min(.5,(d?.impact||0)*.09)
    k.footNoise=Math.max(k.footNoise||0,Math.min(1,weight*(type==='metal'?1.26:type==='water' ? .78 : 1)))
    lens.hit(type,d,physicsTime,stairs)
    snd.step(type,d)
  }
  function contact(impact=0){
    return {feet:feet.clone(),yaw,impact,speed:Math.hypot(velocity.x,swimming?velocity.y:0,velocity.z),
      crouch:lowStance,sprint:!lowStance&&!!(keys.ShiftLeft||keys.ShiftRight||pad.sprint)}
  }
  // The latch travels with the leaf. The hinge remains fixed at the pivot.
  function doorCue(d,phase){
    const a=d.root.rotation.y,w=d.w-.14,p=d.root.position
    const handle=new T.Vector3(p.x+w*Math.cos(a),p.y+1.11,p.z-w*Math.sin(a))
    snd.effect(d.glass?'hinge':'door',handle,{phase,opening:!!d.goal,
      pivot:new T.Vector3(p.x,p.y+1.11,p.z),angle:d.t})
  }
  function setView(i){
    const v=views[i]
    seated?.sequence?.cancel()
    hands.reset()
    seated=null
    if(house){house.reach=null;house.fade=0}
    feet.fromArray(v)
    yaw=v[3];pitch=v[4]
    velocity.setScalar(0);swimming=i===5;onFloor=!swimming;climb=null
    dive.sync(swimming,0)
    indoor=i>=2&&!swimming?1:0
    eyeHeight=1.68;eye.copy(feet);eye.y+=eyeHeight
    bob=0;lowStance=false;mantle=null;grace=buffer=0
    stairs=false;flight=null
    gradeLag=aimYaw=aimPitch=0;waterLimit=.117;compression.reset()
    stance.reset(eyeHeight);lens.reset(yaw,pitch)
    eye.y-=.008
    if(i===2){let d=k.doors.find(d=>d.glass&&d.root.position.x<0&&d.root.position.z>-10)
      if(d){d.t=d.goal=1;d.root.rotation.y=d.angle+Math.PI/2}}
  }
  // Raw steering belongs to the player. Cosmetic roll, head movement and
  // collision offsets never feed back into movement or accumulate aim drift.
  function look(dx,dy){
    if(needs.sleeping||hands.reach?.kind==='consume'&&hands.reach.age<.48)return
    if(Number.isFinite(dx))yaw-=dx
    if(Number.isFinite(dy))pitch=clamp(pitch-dy,-1.49,1.49)
  }
  function collide(x,y,z,body=eyeHeight+.102,stepHeight=STEP){
    for(let a of walls(x,z)){
      if(y+stepHeight>=a.y+a.dy||y+body<=a.y-a.dy)continue
      let dx=Math.max(0,Math.abs(x-a.x)-a.dx),dz=Math.max(0,Math.abs(z-a.z)-a.dz)
      if(dx*dx+dz*dz<rad*rad)return true
    }
    for(let d of k.doors)if(y+body>d.root.position.y&&y<d.root.position.y+d.h&&nearDoor(d,x,z)<rad+.038)return true
    return false
  }
  function support(x,z,y,stepHeight=STEP){
    let highest=-Infinity
    stairs=false;flight=null
    for(let a of props(x,z)){
      const top=a.y+a.dy
      if(top<=y+stepHeight&&top>highest&&Math.abs(x-a.x)<=a.dx+.052&&Math.abs(z-a.z)<=a.dz+.052){
        highest=top;walking='wood'
      }
    }
    for(let a of floors(x,z)){
      if(a.y<=y+stepHeight&&a.y>highest&&Math.abs(x-a.x)<=a.dx+.052&&Math.abs(z-a.z)<=a.dz+.052){
        highest=a.y;walking=a.type
      }
    }
    for(let {r} of ramps(x,z)){
      const a=x-r.start.x,b=z-r.start.z
      if(Math.abs(a*r.dir.z-b*r.dir.x)>r.width*.5+.036)continue
      const dist=a*r.dir.x+b*r.dir.z
      if(dist<-.07||dist>r.len+.07)continue
      const height=r.start.y+clamp(dist/r.len,0,1)*(r.end.y-r.start.y)
      if(height<=y+stepHeight&&height>highest){
        highest=height;walking=r.type
        stairs=r.type==='metal'||r.type==='hardwood'||r.len>4
        flight=stairs?r:null
      }
    }
    // Retain support while the heel still overlaps an edge. Otherwise a
    // slow descent can put the player partway into a solid crate or pier.
    if(highest<y-STEP)for(const a of walls(x,z)){
      const top=a.y+a.dy
      if(top<=highest||top>y+.001)continue
      const dx=Math.max(0,Math.abs(x-a.x)-a.dx),dz=Math.max(0,Math.abs(z-a.z)-a.dz)
      if(dx*dx+dz*dz<rad*rad){
        highest=top;walking=a.dx<.12||a.dz<.12?'metal':'wood';stairs=false;flight=null
      }
    }
    return highest
  }
  function clearRoute(x,z,y,x0=feet.x,z0=feet.z){
    const n=Math.ceil(Math.hypot(x-x0,z-z0)/.085)
    for(let i=1;i<=n;i++){
      if(collide(x0+(x-x0)*i/n,y,z0+(z-z0)*i/n,1.789))return false
    }
    return true
  }
  // The catchment around the deli door overlaps a water ladder landing.
  // Resolve only close calls in favour of the projected marker. Looking
  // away never prevents an interaction, including a blind water recovery.
  function aimBonus(x,y,z){
    const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z
    const az=yaw+aimYaw,el=pitch+aimPitch
    const forward=dy*Math.sin(el)-(dx*Math.sin(az)+dz*Math.cos(az))*Math.cos(el)
    return .136*smoothstep(forward/Math.max(.001,Math.hypot(dx,dy,dz)),.42,.97)
  }
  function nearby(){
    if(busy())return null
    if(seated)return seated.returning||seated.bed||seated.time<.5?null:{stand:true,text:'Stand up'}
    if(climb||mantle||(!swimming&&!onFloor)||(swimming&&feet.y<SURFACE-.09))return null
    let action=null,score=Infinity
    for(let l of k.ladders){
      for(let down of directions){
        const p=down?l.b:l.a
        if((p.y===0)!==swimming||(!swimming&&Math.abs(feet.y-p.y)>.45))continue
        const dist=Math.hypot(feet.x-p.x,feet.z-p.z)
        if(dist>=(swimming?1.48:1.05))continue
        const rank=swimming?dist:dist-aimBonus(p.x,p.y+(down?.12:1.16),p.z)
        if(rank<score&&clearRoute(p.x,p.z,feet.y)){
          score=rank;action={l,down,text:down?'Descend':'Climb ladder'}
        }
      }
    }
    for(let d of k.doors){
      let p=d.root.position
      if(Math.abs(p.y-feet.y)>.62)continue
      const dist=Math.min(nearDoor(d,feet.x,feet.z),nearDoor(d,feet.x,feet.z,d.angle)+.14)
      if(dist>=1.45)continue
      const angle=d.root.rotation.y,handle=d.w-.14
      const rank=dist-aimBonus(p.x+handle*Math.cos(angle),p.y+1.11,p.z-handle*Math.sin(angle))
      if(rank<score){score=rank;action={d,text:d.goal?'Close door':'Open door'}}
    }
    if(house&&!swimming&&feet.z>16){
      for(const item of house.targets){
        if(item.serving?.taken)continue
        const p=item.pos,dy=p.y-feet.y
        if(dy<.05||dy>2.14)continue
        const dist=Math.hypot(p.x-feet.x,p.z-feet.z)
        if(dist>item.reach)continue
        const aim=aimBonus(p.x,p.y,p.z)
        if(aim<.066)continue
        const rank=dist*.45-aim*9
        if(rank>=score)continue
        // Reject targets through walls and tall shelving. Low furniture
        // may be approached from either side, including from a seated row.
        let blocked=false
        for(let j=1,n=Math.ceil(dist/.11);j<n-1;j++){
          const f=j/n,x=eye.x+(p.x-eye.x)*f,z=eye.z+(p.z-eye.z)*f,y=eye.y+(p.y-eye.y)*f
          for(const a of walls(x,z)){
            if(a.dy<.47||y<a.y-a.dy||y>a.y+a.dy)continue
            if(Math.abs(x-a.x)>a.dx||Math.abs(z-a.z)>a.dz)continue
            if(Math.abs(p.x-a.x)<=a.dx+.09&&Math.abs(p.z-a.z)<=a.dz+.09)continue
            blocked=true;break
          }
          if(blocked)break
        }
        if(!blocked){
          score=rank
          action={item,text:typeof item.label==='function'?item.label():item.label}
        }
      }
    }
    if(!action&&swimming){
      // Pull up at any dry, unrailed edge within arm's reach.
      for(const f of floors(feet.x,feet.z)){
        if(f.y>1.1||f.y<.3)continue
        const x=clamp(feet.x,f.x-f.dx+.34,f.x+f.dx-.34),z=clamp(feet.z,f.z-f.dz+.34,f.z+f.dz-.34)
        const dist=Math.hypot(x-feet.x,z-feet.z)
        if(dist>=1.55||dist>=score)continue
        // Swim into arm's reach first. The vertical part of the sweep must
        // clear the underside of the dock even when starting right beside it.
        const edgeX=clamp(feet.x,f.x-f.dx,f.x+f.dx),edgeZ=clamp(feet.z,f.z-f.dz,f.z+f.dz)
        const d=Math.hypot(feet.x-edgeX,feet.z-edgeZ)
        if(d<.025)continue
        const bx=edgeX+(feet.x-edgeX)*.34/d,bz=edgeZ+(feet.z-edgeZ)*.34/d
        if(collide(bx,feet.y,bz,f.y-feet.y+1.8)||!clearRoute(bx,bz,feet.y)||!clearRoute(x,z,f.y,bx,bz))continue
        score=dist
        action={l:{a:new T.Vector3(bx,feet.y,bz),b:new T.Vector3(x,f.y,z)},down:false,text:'Climb onto dock'}
      }
    }
    if(swimming)return action
    const candidate=hands.choose(action,score,aimBonus)
    if(hands.open||hands.phone||k.heldItem||hands.reach)return candidate
    return needs.choose(candidate,yaw+aimYaw,pitch+aimPitch)
  }
  function use(){
    let a=nearby()
    if(!a)return
    if(a.stand){seated.returning=true;return}
    if(hands.gear(a))return
    if(a.item){
      const {item}=a,p=item.pos
      if(item.socket?.tap&&house.pump&&needs.cistern<1){
        house.report?.('Cistern low · Rain refills the tank')
        return
      }
      if(item.yaw!==undefined){
        house.sound={kind:item.kind,serial:house.sound.serial+1,x:p.x,y:p.y,z:p.z}
        hands.begin(item)
        hands.reach.engaged=true
        const bed=item.kind==='sleep',turn=item.yaw-yaw
        seated={bed,time:0,weight:0,returning:false,eye:p.clone().setY(p.y+(bed?.41:.774)),
          turn:Math.atan2(Math.sin(turn),Math.cos(turn)),tilt:(bed?.06:-.07)-pitch}
        if(bed)seated.sequence=sleepSequence(k,item,eye,lens)
        velocity.setScalar(0);buffer=grace=0
      }else{
        if(item.kind==='consume'||item.kind==='water'){
          velocity.setScalar(0);buffer=grace=0
        }
        hands.begin(item)
      }
    }else if(a.d){
      hands.begin(null,a.d)
    }else{
      if(a.l.a.y<0){pull(a.l.b,true,a.l.a);return}
      climb=mount(a.l,a.down,feet,yaw,pitch)
      // Pick the grip width once, never shift a planted hand on resize.
      const wide=smoothstep((k.viewportWidth||2)/(k.viewportHeight||1),.52,1.12)
      const narrow=climb.swim?.081:.104
      climb.halfSpan=narrow+wide*((climb.swim?.183:.225)-narrow)
      velocity.setScalar(0);buffer=grace=0
      snd.effect('ladder',feet.clone(),{pull:false,down:a.down,swim:climb.swim})
    }
  }
  function pull(to,wet,brace=feet.clone()){
    const distance=Math.hypot(to.x-brace.x,to.z-brace.z)
    const approach=brace.distanceTo(feet)*.76
    mantle={start:feet.clone(),brace,to,wet,t:-approach,duration:(wet?.88:.29)+.34*distance,approach,duck:0}
    snd.effect('ladder',feet.clone(),{pull:true,swim:wet})
    velocity.setScalar(0);buffer=grace=0
  }
  function mantleTarget(){
    const walk=(+!!keys.KeyW-!!keys.KeyS)+motion.y+pad.y
    const side=(+!!keys.KeyD-!!keys.KeyA)+motion.x+pad.x
    const mag=Math.hypot(walk,side)
    if(mag<.1)return
    const dx=(side*Math.cos(yaw)-walk*Math.sin(yaw))/mag
    const dz=(-side*Math.sin(yaw)-walk*Math.cos(yaw))/mag
    let nearest=.88,target=null
    for(const a of props(feet.x,feet.z)){
      const h=a.y+a.dy
      if(h<=feet.y+STEP||h>feet.y+1.02)continue
      const x=clamp(feet.x,a.x-a.dx+.152,a.x+a.dx-.152)
      const z=clamp(feet.z,a.z-a.dz+.152,a.z+a.dz-.152)
      const distance=Math.hypot(x-feet.x,z-feet.z)
      if(distance>=nearest||(x-feet.x)*dx+(z-feet.z)*dz<.79*distance)continue
      // Require both headroom for the vertical pull and a clear landing.
      if(collide(feet.x,h,feet.z,1.79)||!clearRoute(x,z,h))continue
      if(Math.abs(support(x,z,h)-h)>.025)continue
      nearest=distance;target=new T.Vector3(x,h,z)
    }
    return target
  }
  function takeoff(){
    needs.leap()
    const top=onFloor&&mantleTarget()
    if(top){pull(top,false);return}
    support(feet.x,feet.z,feet.y)
    snd.effect('jump',feet.clone(),{...contact(),surface:walking})
    velocity.y=lowStance?3.67:4.38
    onFloor=false;buffer=grace=0;bob=Math.round(bob)
    lens.launch()
  }
  function jump(){
    if(busy())return
    if(seated){if(!seated.bed)seated.returning=true;return}
    if(climb||mantle)return
    if(swimming){use();return}
    if(onFloor||grace>0)takeoff()
    else buffer=.128
  }
  function land(impact,wet=false){
    const material=walking==='metal'?1.09:walking==='wet'?.89:walking==='roof'?.92:1
    const effort=impact*material*(1+.027*Math.hypot(velocity.x,velocity.z))
    emit(walking,{...contact(effort),wet})
    bob=Math.round(bob)
  }
  function traverse(dt){
    if(climb){
      const a=climb,done=advance(a,feet,dt,contacts,contact)
      const turn=smoothstep(a.time,0,a.approach)
      look(-a.angle*(turn-a.turn),-a.tilt*(turn-a.turn))
      a.turn=turn
      if(!done)return
      swimming=a.down&&a.swim;onFloor=!swimming;climb=null
      if(swimming){lens.splash(1.4);snd.effect('splash',feet.clone(),contact(1.4))}
      else{
        support(feet.x,feet.z,feet.y)
        land(1.92,a.swim)
      }
    }else{
      const a=mantle
      a.t+=dt
      if(a.t<0){
        feet.lerpVectors(a.start,a.brace,smoothstep(a.t,-a.approach,0))
        return
      }
      const u=Math.min(1,a.t/a.duration)
      // Lift over the near face before shifting weight onto the ledge.
      const h=smoothstep(u,0,.65),reach=smoothstep(u,.57,1)
      feet.lerpVectors(a.brace,a.to,reach)
      feet.y=a.brace.y+(a.to.y-a.brace.y)*h
      a.duck=(a.wet?.48:.21)*sq(Math.sin(Math.PI*u))
      if(u<1)return
      feet.copy(a.to)
      mantle=null;swimming=false;onFloor=true
      support(feet.x,feet.z,feet.y);land(1.82,a.wet)
    }
  }
  function move(dt,t){
    const crouch=!swimming&&feet.y>-.25&&(keys.KeyC||keys.ControlLeft||keys.ControlRight||pad.crouch)
    // Latch the low stance under a lintel until the whole capsule can stand.
    const low=!climb&&!mantle&&(crouch||((lowStance||eyeHeight<1.679)&&collide(feet.x,feet.y,feet.z,1.79)))
    if(!swimming&&lowStance!==!!low){
      lowStance=!!low
      snd.effect('stance',feet.clone(),contact())
    }
    eyeHeight=stance.tick(lowStance?1.07:1.68,lowStance?18:16,dt)
    if(climb||mantle){traverse(dt*(1-.39*needs.fatigue));return}
    if(busy())return
    if(buffer>0&&onFloor){
      takeoff()
      if(mantle)return
    }
    grace-=dt;buffer-=dt
    const walk=(+!!keys.KeyW-!!keys.KeyS)+motion.y+pad.y
    const side=(+!!keys.KeyD-!!keys.KeyA)+motion.x+pad.x
    const mag=Math.hypot(walk,side)
    const sprint=keys.ShiftLeft||keys.ShiftRight||pad.sprint
    const drag=onFloor?smoothstep(lens.depth,.015,1.12):0
    if(swimming){
      dive.propel(dt,t,walk,side,yaw,pitch,sprint,
        keys.Dive||keys.KeyC||keys.ControlLeft||keys.ControlRight||pad.crouch,
        keys.Rise||keys.Space||pad.rise)
    }else{
      const step=stairs&&onFloor?1.01:1.68
      const boost=(stairs&&onFloor?1.17:2.43)*(1-.72*needs.fatigue)*needs.stamina
      const pace=(lowStance?.91:step+(sprint?boost:0))*(1-.19*needs.fatigue)
      const speed=(pace+(1.02-pace)*drag)/Math.max(1,mag)
      const sx=Math.sin(yaw),cx=Math.cos(yaw)
      const vx=speed*(side*cx-walk*sx),vz=speed*(-side*sx-walk*cx)
      const reverse=velocity.x*vx+velocity.z*vz<0
      const response=onFloor?(mag<.01?21:reverse?18:sprint?10:14)*(1-.54*drag)*(1-.18*needs.fatigue):mag<.01?.92:3.35
      const factor=damp(dt,response)
      velocity.x+=(vx-velocity.x)*factor
      velocity.z+=(vz-velocity.z)*factor
    }
    const x=feet.x,z=feet.z,y=feet.y,wasGrounded=onFloor
    // Independent axes allow sliding along walls and gentle cornering.
    // Substeps keep even a sprint displacement below five centimetres.
    for(let axis=0;axis<2;axis++){
      const key=axis?'z':'x'
      if(Math.abs(velocity[key])<.000001)continue
      const next=feet[key]+velocity[key]*dt
      const X=axis?feet.x:next,Z=axis?next:feet.z
      // The submerged launch is solid from the side. Approach the
      // sloping shoe in deep water before planting a foot on the ramp.
      if(launch&&y>=SURFACE&&y<.3&&Math.abs(Z-launch.start.z)<=launch.width*.5+.036&&
          X<=launch.start.x&&X>=launch.end.x){
        const h=launch.end.y+(launch.start.y-launch.end.y)*(X-launch.end.x)/launch.len
        if(h>y+STEP){velocity[key]=0;continue}
      }
      if(swimming){
        if(dive.blocked(X,y,Z))velocity[key]=0
        else feet[key]=next
        continue
      }
      const base=onFloor?Math.max(feet.y,support(X,Z,feet.y)):feet.y
      if(!collide(X,base,Z,eyeHeight+.102,onFloor?STEP:.001))feet[key]=next
      else velocity[key]=0
    }
    const ground=support(feet.x,feet.z,feet.y,onFloor||swimming?STEP:.001)
    if(swimming){
      if(y===SURFACE&&ground>SURFACE){
        velocity.y=0
        lens.stepUp(ground-y)
        feet.y=ground;swimming=false;onFloor=true
      }else dive.descend(dt)
    }else{
      const nextY=y+(velocity.y-.5*GRAVITY*dt)*dt
      velocity.y-=dt*GRAVITY
      if(velocity.y<=0&&ground>SURFACE&&nextY<=ground+(onFloor?.23:0)){
        feet.y=ground;onFloor=true
        if(wasGrounded&&Math.abs(ground-y)>.041)lens.stepUp(ground-y)
        if(!wasGrounded&&velocity.y<-2.35)land(-velocity.y,ground<.06)
        velocity.y=0
      }else if(nextY<=SURFACE){
        feet.y=SURFACE;onFloor=false;swimming=true;bob=Math.round(bob)
        if(velocity.y< -1.1){lens.splash(-velocity.y);snd.effect('splash',feet.clone(),contact(-velocity.y))}
        velocity.y=0
      }else{
        if(velocity.y>0&&collide(feet.x,nextY,feet.z))velocity.y=0
        else feet.y=nextY
        if(onFloor)grace=GRACE
        onFloor=false
      }
    }
    const ds=Math.hypot(feet.x-x,swimming?feet.y-y:0,feet.z-z)
    const speedNow=ds/dt
    const run=smoothstep(speedNow,1.4,4.1)
    if(onFloor||swimming){
      // Distance along the stringer determines the riser cadence. Running
      // takes two treads, while sidestepping on one tread is a normal stride.
      const stride=swimming?.92:lowStance?.51:.718+.323*run-.157*drag
      let amount=swimming&&speedNow<.11?0:ds/stride
      if(onFloor&&flight){
        const along=Math.abs((feet.x-x)*flight.dir.x+(feet.z-z)*flight.dir.z)
        const tread=flight.len/(flight.type==='hardwood'?8:18)
        amount=Math.max(amount,along/(tread*(sprint?2:1)))
      }
      if(Math.floor(bob+amount)!==Math.floor(bob)){
        const d=contact()
        if(!swimming&&feet.y<.06){d.wet=true;d.depth=lens.depth}
        emit(swimming?'water':walking,d)
      }
      bob=(bob+amount)%2
    }
  }
  // Reserve a sphere around the lens enclosing every near-plane corner
  // at maximum sprint FOV, including roll, on an ultrawide viewport.
  // A soft knee starts to shorten the shoulder arm before hard contact.
  function reach(wanted,available){
    if(available<=0)return 0
    const knee=Math.min(.036,available*.5)
    if(wanted<=available-knee)return wanted
    return available-knee*Math.exp((available-knee-wanted)/knee)
  }
  function protectLens(dt){
    const originalY=eye.y
    const dx=eye.x-feet.x,dz=eye.z-feet.z
    const arm=Math.sqrt(dx*dx+dz*dz)
    let length=.129,drop=0
    // Slow the change in vertical velocity at the start and end of a
    // stringer. Individual contacts remain driven by the unfiltered tread.
    eye.y-=gradeLag
    // Bend at the knees for a low pickup. The collider and intended
    // view direction stay put. Apply the same clearance tests as walking.
    const load=hands.reach
    if(load&&!swimming&&!climb&&!mantle){
      if(load.low){
        const crouch=smoothstep(load.age,0,load.contact)*(1-smoothstep(load.age,.5,1.015))
        eye.y-=crouch*Math.max(0,eye.y-Math.max(feet.y+.79,load.target.y+.634))
      }else if(load.kind==='drawer'){
        // The workshop pull sits below hip level. Stay bent until it
        // stops, then straighten without shifting the player's footing.
        const bend=smoothstep(load.age,0,.235)*(1-smoothstep(load.age,.63,.99))
        eye.y-=bend*clamp(eye.y-load.target.y-.73,0,.195)*Math.min(1,lens.strength)
      }
    }
    for(const a of walls(feet.x,feet.z)){
      const bottom=a.y-a.dy
      if(a.y+a.dy<eye.y-NEAR||bottom>eye.y+NEAR+.07)continue
      const x=Math.max(0,Math.abs(feet.x-a.x)-a.dx)
      const z=Math.max(0,Math.abs(feet.z-a.z)-a.dz)
      const d2=x*x+z*z
      if(d2>.51*.51)continue
      // Only compress underneath a lintel, never beside a tall cabinet
      // or a beam. Anticipate the lip, then release smoothly on the far side.
      const headroom=bottom-feet.y-eyeHeight
      if(bottom>=feet.y+.8&&(headroom>0||d2<rad*rad)){
        const gap=bottom-NEAR-eye.y
        const soft=Math.max(0,-gap)+sq(Math.max(0,.066-Math.abs(gap)))/.264
        const enter=d2<rad*rad?1:smoothstep(headroom,0,.102)
        drop=Math.max(drop,soft*enter*(1-smoothstep(Math.sqrt(d2),rad,.51)))
      }else if(d2<.31*.31){
        // Allow a small stand-off for edge trim and furniture overhang.
        length=Math.min(length,Math.max(0,Math.sqrt(d2)-NEAR-.017))
      }
    }
    if(swimming&&!climb&&!mantle)for(const a of dive.channel(feet.x,feet.z)){
      if(Math.abs(eye.y-a.y)>a.dy+NEAR)continue
      const x=Math.max(0,Math.abs(feet.x-a.x)-a.dx),z=Math.max(0,Math.abs(feet.z-a.z)-a.dz)
      if(x*x+z*z<.31*.31)length=Math.min(length,Math.max(0,Math.sqrt(x*x+z*z)-NEAR-.01))
    }
    // A fully swung leaf is far from its closed collision plane. Reserve
    // its thickness plus the actual projecting handles and closer hardware.
    for(const d of k.doors){
      const p=d.root.position
      if(eye.y<p.y-NEAR||eye.y>p.y+d.h+NEAR)continue
      if(Math.abs(feet.x-p.x)>d.w+.4||Math.abs(feet.z-p.z)>d.w+.4)continue
      const distance=nearDoor(d,feet.x,feet.z)
      length=Math.min(length,Math.max(0,distance-NEAR-.123))
    }
    // Ladder marks are standing positions, offset from the actual rungs.
    // Taper the extra reach allowance out as the view clears the top rail.
    if(climb){
      const {front,center}=climb
      const d=(center.x-feet.x)*front.x+(center.z-feet.z)*front.z
      const limit=clamp(d-NEAR-.044,0,.129)
      length=Math.min(length,limit+(.129-limit)*smoothstep(eye.y-center.y,.15,.52))
    }
    if(arm>0){
      const ratio=reach(arm,length)/arm
      eye.x=feet.x+dx*ratio;eye.z=feet.z+dz*ratio
    }
    // Only the necessary clearance is imposed immediately. Removing a
    // contact cannot kick the lens upward on the first unobstructed tick.
    if(drop>compression.x)compression.reset(drop)
    eye.y-=compression.tick(drop,26,dt)
    // Retain the impact dip if a climb or a step onto the launch starts
    // before the swimmer has settled. No forced snap back to the surface.
    waterLimit=swimming?Math.max(-5.17,feet.y+.93):Math.min(.117,waterLimit+dt*1.68)
    if(swimming||feet.y<0)eye.y=Math.max(waterLimit,eye.y)
    if(lens.immersion> -2)lens.immersion+=originalY-eye.y
  }
  function update(t,dt){
    if(dt<=0)return
    const turn=(!!keys.ArrowRight-!!keys.ArrowLeft)*dt*1.47
    look(turn,(!!keys.ArrowDown-!!keys.ArrowUp)*dt*1.22)
    hands.tick(dt,yaw,bob,swimming,climb,mantle,velocity)
    for(let d of k.doors)if(d.t!==d.goal){
      let swing=dt
      if(d.delay>0){
        swing=Math.max(0,dt-d.delay)
        d.delay=Math.max(0,d.delay-dt)
        if(!swing)continue
      }
      let next=clamp(d.t+(d.goal?1:-1)*swing*1.43,0,1)
      const a=d.angle+Math.PI*.5*smoothstep(next,0,1)
      const dist=nearDoor(d,feet.x,feet.z,a)
      if(feet.y>d.root.position.y+d.h||dist>=rad+.042||dist>nearDoor(d,feet.x,feet.z)){
        d.t=next;d.root.rotation.y=a
        if(d.t===d.goal)doorCue(d,'stop')
      }else{
        d.goal=1-d.goal
        doorCue(d,'blocked')
      }
    }
    // Keep the return point attached to the original floor. Move the eye
    // to the seat and turn along the shortest arc, allowing free look.
    if(seated){
      const s=seated
      s.time+=dt
      if(s.bed){
        if(s.sequence.step(s.time)){
          hands.finish();seated=null
          lens.reset(yaw,pitch)
        }
        return
      }
      needs.tick(dt,0,false,0,false,true,indoor)
      if(s.time>.45&&(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||motion.lengthSq()>.02||Math.hypot(pad.x,pad.y)>.14))s.returning=true
      const turn=smoothstep(s.time,0,.57)-smoothstep(s.time-dt,0,.57)
      yaw+=s.turn*turn;pitch=clamp(pitch+s.tilt*turn,-1.49,1.49)
      s.weight=clamp(s.weight+dt*(s.returning?-2.33:1.91),0,1)
      eye.copy(feet);eye.y+=eyeHeight
      eye.lerp(s.eye,smoothstep(s.weight,0,1))
      lens.yaw=yaw;lens.pitch=pitch;lens.roll=lens.blur=lens.fov=0
      if(s.returning&&s.weight===0){
        seated=null;lens.reset(yaw,pitch)
      }
      return
    }
    const count=Math.ceil(dt/.012),h=dt/count
    lens.begin(yaw,pitch,dt)
    for(let i=0;i<count;i++){
      physicsTime=t-(count-1-i)*h
      const previousY=feet.y,grounded=onFloor&&!climb&&!mantle
      move(h,physicsTime)
      // A continuous slope needs a short suspension lag, while the
      // discrete steps have already gone through lens.stepUp.
      const rise=feet.y-previousY
      const slope=grounded&&onFloor&&flight&&Math.abs(rise)<=.041 ? rise/h : 0
      gradeLag+=(clamp(slope*.037,-.062,.062)-gradeLag)*damp(h,24)
      lens.tick(h,physicsTime,yaw,pitch,eyeHeight,velocity,bob,onFloor,swimming,walking,stairs,climb,mantle)
      protectLens(h)
    }
    dive.sync(swimming&&!climb&&!mantle,lens.immersion)
    needs.tick(dt,Math.hypot(velocity.x,velocity.y,velocity.z),swimming,k.dive.depth,!!(climb||mantle),false,indoor)
    if(needs.fatigue>0){
      const sway=needs.fatigue*Math.min(1,lens.strength)
      lens.roll+=sway*.008*Math.sin(t*1.73+.3*Math.sin(t*.68))
      lens.pitch+=sway*.006*Math.sin(t*3.8)
    }
    aimYaw=lens.yaw-yaw;aimPitch=lens.pitch-pitch
    const stores=feet.z<0&&feet.z>-24&&(feet.x<0||feet.z< -12)
    const cafe=feet.x>0&&Math.abs(feet.z+56)<6
    const room=feet.y<4.99&&feet.y>.5&&Math.abs(feet.x)<21&&(stores||cafe)
    const home=feet.z<31.98&&feet.y>1.36&&feet.y<17.42&&Math.abs(feet.x)<8.55
    indoor+=((home?smoothstep(feet.z,18.98,19.88):room?smoothstep(Math.abs(feet.x),9.8,11.5):0)-indoor)*(1-Math.exp(-dt*2.9))
  }
  setView(0)
  return {feet,eye,lens,keys,look,motion,setView,use,phone,busy,get phoneOpen(){return hands.open},nearby,collide,support,jump,update,get climbing(){return climb},get roll(){return lens.roll},get yaw(){return yaw},get pitch(){return pitch},get indoor(){return indoor},get swimming(){return swimming}}
}
