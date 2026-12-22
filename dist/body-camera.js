// The controller owns aim, ground contact and travel. All lens offsets here
// are in metres or radians. Run this on the controller's physics substeps.
import {MathUtils} from 'three'
import {footing} from './footing.js'
const {clamp,smoothstep}=MathUtils
const {sin,cos,PI,exp}=Math
const amplitude=[0,.17,.55,1,1.35]
const rotation=[0,0,.45,1,1.32]
const shutter=[0,0,.56,1,1.12]

// Exact solution for a critically damped mass against a piecewise constant
// rest position. Contacts change velocity, never position.
export class Spring {
  x=0
  v=0
  reset(x=0){this.x=x;this.v=0}
  tick(goal,w,dt){
    const x=this.x-goal,b=this.v+w*x,e=exp(-dt*w)
    this.v=(this.v-b*w*dt)*e
    return this.x=goal+(x+b*dt)*e
  }
}

export function bodyCamera(k,feet,eye){
  const probe=footing(k)
  const lift=new Spring(),lateral=new Spring(),fore=new Spring()
  const neck=new Spring(),bank=new Spring(),nod=new Spring()
  const shift=new Spring(),floor=new Spring(),heave=new Spring()
  const stride=new Spring(),exertion=new Spring(),turn=new Spring(),tilt=new Spring()
  const focus=new Spring(),dive=new Spring(),brace=new Spring(),pull=new Spring()
  const support=new Spring(),load=new Spring(),heel=new Spring()
  const moving=[lift,lateral,fore,neck,bank,nod,shift,floor,heave,stride,exertion,turn,tilt,
    focus,dive,brace,pull,support,load,heel]
  const settings=new Spring(),rotations=new Spring()
  let mode=3,clock=0,breath=0,lastVX=0,lastVZ=0,lastYaw=0,lastPitch=0
  let pan=0,scan=0,foot=1,stepBias=0,submerged=0,stepCount=0,landing=0
  let previousY=0,slope=0,waist=0,posture=0,aimSettle=0
  const lens={yaw:0,pitch:0,roll:0,blur:1,fov:0,depth:0,immersion:-2,strength:1,
    reset,setMode,begin,tick,hit,launch,splash,stepUp}
  function setMode(value,instant=false){
    mode=value
    lens.blur=shutter[mode]
    if(instant){
      lens.strength=amplitude[mode]
      settings.reset(lens.strength)
      rotations.reset(rotation[mode])
      if(!rotation[mode])lens.fov=0
    }
  }
  function reset(yaw,pitch){
    for(const s of moving)s.reset()
    lastVX=lastVZ=pan=scan=stepBias=submerged=slope=waist=landing=0
    lastYaw=lens.yaw=yaw;lastPitch=lens.pitch=pitch
    lens.depth=lens.roll=lens.fov=0
    lens.immersion=-2
    previousY=feet.y
    clock=breath=stepCount=posture=aimSettle=0;foot=1
    setMode(mode,true)
  }
  function begin(yaw,pitch,dt){
    // Filter only the small reaction of the mount. Even a fast flick gets
    // its complete input rotation in the very next rendered frame.
    pan=clamp((yaw-lastYaw)/dt,-5,5)
    scan=clamp((pitch-lastPitch)/dt,-4,4)
    lastYaw=yaw;lastPitch=pitch
  }
  function launch(){
    lift.v-=3.92;nod.v-=.31;fore.v+=.29
    landing=0
  }
  function splash(speed){
    // The torso carries some downward momentum past the waterline.
    // Keep impact compression separate from a sustained, controlled dive.
    dive.reset(Math.min(0,dive.x))
    dive.v=-Math.min(11.8,speed*1.16)*smoothstep(speed,2.8,6.35)
    heave.v-=Math.min(.95,.13*speed)
    nod.v-=Math.min(.51,.066*speed)
    fore.v-=Math.min(.84,speed*.095)
  }
  function stepUp(rise){
    floor.x=clamp(floor.x-rise,-.26,.26)
  }
  function hit(type,d,t,stair){
    foot=d.side=d.ladder?(d.rung%2===0?-1:1):-foot
    const s=probe(d.feet,type,t,d.yaw,type==='water',foot,d)
    // Pressure varies with the actual surface, the leg in support and
    // breathing at the instant the foot lands. No free-running bob clock.
    stepCount++
    stepBias=clamp((s.impact-1)*.29+s.height*2+.055*sin(stepCount*2.39996)+
      .035*sin(breath+.56*foot)+.019*foot,-.21,.19)
    if(type==='water'){
      heave.v+=.27*(1+stepBias)
      bank.v+=foot*.148
      fore.v-=.226
      return
    }
    const soft=s.compliance
    const force=(d.crouch?.48:1)*(d.ladder?.64:stair?.94:1)*
      (1+smoothstep(d.speed,1.55,4.1)*.68)*s.impact*(1-.50*submerged)*(1+stepBias)
    // A long landing bends the knees, with a smaller, shorter pulse
    // transmitted through the sole. Firm landings have a slower recovery.
    const j=d.impact?Math.min(6.48,d.impact*.79*s.impact):.60*force
    if(d.impact)landing=smoothstep(d.impact,1.6,7.4)
    lift.v-=j*(1-.17*soft)
    heel.v-=Math.min(1.15,j)*(.48-.39*soft)
    nod.v-=.113*j
    bank.v+=foot*(d.impact?.026*j:.068*force)
    lateral.v+=foot*.071*force
    fore.v+=d.impact?.125*j:-.068*force
  }

  function tick(dt,time,yaw,pitch,height,v,bob,grounded,swim,material,stair,climb,mantle){
    clock+=dt
    const power=lens.strength=settings.tick(amplitude[mode],17,dt)
    const angular=rotations.tick(rotation[mode],17,dt)
    const sx=sin(yaw),cx=cos(yaw)
    const ground=grounded&&!climb&&!mantle, afloat=swim&&!climb&&!mantle
    const surface=probe(feet,material,time,yaw,afloat)
    const depth=lens.depth=ground||afloat?surface.depth:0
    const water=afloat?1:smoothstep(depth,.06,1.26)
    submerged+=(water-submerged)*(1-exp(-dt*9))
    const floating=ground?surface.floating:0
    const softness=ground?surface.compliance:0
    const deep=afloat?smoothstep(-feet.y-1.27,.16,1.24):0
    const waves=1-.94*deep
    const speed=Math.sqrt(v.x*v.x+v.z*v.z+deep*v.y*v.y)
    const sideSpeed=v.x*cx-v.z*sx,forward=-v.x*sx-v.z*cx
    const sprint=smoothstep(speed,1.67,4.04)
    const crouch=smoothstep(1.68-height,0,.61)
    const walk=stride.tick((ground||afloat)?smoothstep(speed,.035,1.21):0,21,dt)
    const drive=walk*(1-.51*crouch)*(1-.72*submerged)*(1+.38*sprint)
    const work=exertion.tick(climb?.73:clamp(speed*.21+submerged*walk*.42,0,1),1.26,dt)
    // Avoid a zoom pulse on every push-off. This is fractional lens
    // widening, independent of display aspect and user aim.
    const effort=sprint*(.42+.58*smoothstep(forward,.8,3.3))*(ground?1:.4)
    const target=.034*effort
    const widening=focus.tick(target,target>focus.x?8.9:6.3,dt)*angular
    lens.fov=widening>.00001?widening:0
    lens.blur=shutter[mode]*(.78+.22*effort)

    // A longer exhale follows effort. Slowly varying postural targets
    // settle during a deliberate pan, and resume after the eyes refocus.
    breath+=dt*(1.44+work*1.77+.089*sin(clock*.74)+.061*sin(clock*.289))
    const inhale=(sin(breath)+.116*sin(2*breath+.69))*(1+work*1.22)
    const follow=turn.tick(pan,15,dt),look=tilt.tick(scan,18,dt)
    aimSettle+=(smoothstep(Math.abs(follow)+Math.abs(look),.12,1.6)-aimSettle)*(1-exp(-dt*7))
    const balance=sin(clock*.87+.29*sin(clock*.31))+.53*sin(clock*1.72+1.74)
    posture+=(balance*(1-walk*.72)*(1-aimSettle)-posture)*(1-exp(-dt*3.2))

    // Support transfers across the planted foot before heel release. The
    // height arc follows travel over that foot, shortened on stairs and
    // while backpedalling. At rest the suspended load returns to centre.
    const p=bob%1
    const phase=p+(stepBias+.041*foot)*p*(1-p)
    const handoff=1-2*smoothstep(phase,.13,.98)
    const sideWeight=sideSpeed/Math.max(1.3,speed)
    const back=smoothstep(-forward,.05,1.68)
    const transfer=shift.tick(foot*handoff*drive*(1+stepBias)*(1-.24*Math.abs(sideWeight)),22,dt)
    const heightGain=.0134+.0098*sprint
    const arc=1-2*(2*phase-1)**2
    const gait=heightGain*drive*(arc-.19)*(1-.15*back-.21*softness)*(stair?.69:1)*(1+stepBias)
    // Dampen vertical travel relative to a moving tread. A landing on
    // rising planks should not have the same response as a rigid roof.
    const rise=clamp((feet.y-previousY)/dt,-2.4,2.4)
    previousY=feet.y
    slope+=((ground&&stair?rise:0)-slope)*(1-exp(-dt*11))
    const deckHeight=ground?surface.height-.038*rise*floating:0
    const flex=support.tick(deckHeight,27-10*floating,dt)
    landing*=exp(-dt*4.25)
    const dx=v.x-lastVX,dz=v.z-lastVZ
    lastVX=v.x;lastVZ=v.z
    const side=dx*cx-dz*sx,ahead=-dx*sx-dz*cx
    lateral.v-=side*.34
    fore.v-=ahead*.38
    bank.v+=side*.087
    nod.v+=ahead*.097
    // The torso takes a little longer to follow the gaze than the neck.
    // Centripetal lean is present only when actually rounding a corner.
    waist+=(follow-waist)*(1-exp(-dt*6.3))
    const corner=clamp(waist*forward,-5,5)
    const lean=load.tick(sideWeight*(.005+.005*sprint)+.0027*corner,10,dt)
    const rail=climb?climb.sway:0,reach=climb?climb.lean:0
    const arm=brace.tick(rail,35,dt),chest=pull.tick(reach,29,dt)
    const duck=climb?climb.duck:mantle?mantle.duck:0
    // The hand clock keeps a slow catch in phase even during a head
    // turn. At depth the bilateral pull replaces the alternating roll.
    const pov=k.pov
    const swing=walk*submerged
    let stroke=0,shoulderRoll=0
    if(swing>.0001){
      const cycle=afloat&&pov?pov.stroke*PI*2:phase*PI
      stroke=sin(2*cycle-.7)
      if(deep>0)stroke+=(sin(cycle-.7)-stroke)*deep
      shoulderRoll=swing*(1-deep)*sin(cycle+.44)
    }
    const act=ground&&pov?.reach
    let workLean=0
    if(act){
      // Press into the fitting, then yield to its motion. Apply to the
      // existing dampers so camera settings and wall clearance still apply.
      const t=act.age-act.contact
      workLean=act.effort*smoothstep(t,-.19,.016)*(1-smoothstep(t,.032,.39))
      if(act.filled)workLean-=.008*smoothstep(act.age,1,1.45)*(1-smoothstep(act.age,1.54,1.97))
      else if(act.item?.socket?.taste)workLean-=.005*smoothstep(act.age,.43,.76)*(1-smoothstep(act.age,.91,1.18))
    }
    const airborne=!ground&&!afloat&&!climb&&!mantle?clamp(v.y/4.4,-1,1):0
    const x=lateral.tick(.023*transfer+.0031*posture+.0028*waist+.006*inhale*submerged-
      .43*lean+.022*shoulderRoll+.32*workLean,20-6*submerged,dt)
    const z=fore.tick(.005*inhale+.023*sprint+.027*crouch+.074*duck-.011*back+
      .023*swing*stroke+workLean-.0035*look+.009*slope,19-6*submerged,dt)
    const bounce=lift.tick(gait+.0036*inhale+(stair?.003*transfer:0)-.009*slope,
      21.6-5.1*landing-2.8*softness,dt)
    const contact=heel.tick(0,48-13*softness,dt)
    const buoyancy=heave.tick(submerged*(waves*(surface.wave+.011*inhale)-.074)+(.032-.018*deep)*swing*stroke,9,dt)
    const plunge=dive.tick(0,7.3,dt)
    // The head counter-rotates against torso translation, keeping a
    // distant fixation point steady. Close contact still moves the lens.
    const roll=bank.tick(-lean+.0088*transfer+.00088*posture+.0019*waist+
      .46*arm+.014*shoulderRoll-.19*workLean+((ground||afloat) ? .74*waves*surface.roll : 0),17,dt)
    const swivel=neck.tick(-.0042*transfer+.091*x+.00074*posture-.0018*(follow-.54*waist)+
      .23*arm+.008*shoulderRoll,19,dt)
    const tiltGoal=.00145*inhale-.0018*look-.103*bounce-.009*sprint-.006*crouch-
      .043*duck-.24*workLean+.014*airborne+.007*swing*stroke+.006*deep*v.y+.009*slope+((ground||afloat) ? .66*waves*surface.pitch : 0)
    const pitchDelta=nod.tick(tiltGoal,20,dt)
    lens.yaw=yaw+angular*clamp(swivel,-.027,.027)
    lens.pitch=clamp(pitch+angular*clamp(pitchDelta,-.046,.046),-1.53,1.53)
    lens.roll=angular*clamp(roll,-.039,.039)
    const sway=clamp(power*x,-.066,.066)
    const thrust=clamp((.061*cos(pitch)+z)*power,-.048,.106)
    eye.x=feet.x+cx*sway-sx*thrust
    eye.z=feet.z-sx*sway-cx*thrust
    eye.y=feet.y+height-.008+floor.tick(0,23,dt)-duck+
      clamp(power*(bounce+contact+flex+buoyancy+.019*sin(pitch)),-.166,.086)+plunge*Math.min(power,1)
    if(climb)eye.addScaledVector(climb.right,arm*power).addScaledVector(climb.front,chest*power)
    lens.immersion=feet.y<.1?surface.wave-eye.y:-2
  }
  reset(0,0)
  return lens
}
