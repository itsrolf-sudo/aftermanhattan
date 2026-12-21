import {Vector3,Quaternion,Euler} from 'three'

// Dimensions in metres, mass in grams, broadside air drag coefficient,
// effective friction (rolling resistance for cylinders), restitution,
// lift, initial submerged fraction, water uptake per second.
const stock={
  paper:  [.265,.012,.365,  9,.112,.39,.04, .51,.31,.042],
  bag:    [.260,.060,.370,  6,.118,.38,.08, .60,.16,.013],
  wrapper:[.123,.027,.185,2.6,.160,.36,.14, .39,.24,.012],
  can:    [.066,.122,.066, 14,1.12,.034,.34, 0,.28,.026],
  bottle: [.071,.222,.071, 25,.97,.053,.27,  0,.23,.002],
  box:    [.157,.069,.129, 14,.94,.31,.14,.36,.22,.024],
  cup:    [.09, .117,.09,   9,.85,.07,.22,  0,.34,.032],
  carton: [.168,.092,.073, 21,1.1,.28,.16,.22,.44,.017]
}
const {abs,min,max,sin,cos,hypot,floor,PI,exp,sqrt}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
const tau=PI*2
const band=z=>clamp(floor((z+105)*.333333333),0,47)
const cylinder=new Set(['can','bottle','cup'])

// Reuse the footprint survey and the actual seam offsets recorded as each
// deck was built. Keep the vertical space beneath a rail open for a rolling
// can. Link the three gangways to the walks without artificial edge walls.
function survey(k){
  const decks=Array.from({length:48},()=>[]),blocks=Array.from({length:48},()=>[])
  function insert(table,o){
    for(let i=band(o.z-o.dz-.44);i<=band(o.z+o.dz+.44);i++)table[i].push(o)
  }
  for(const d of k.deckProfiles)insert(decks,{...d.base,profile:d})
  for(const z of [8,-33,-67])insert(decks,{x:0,z,dx:7.6,dz:.8,y:1,arch:z===-33})
  for(const w of k.walls){
    if(w.y+w.dy<1.023||w.y-w.dy>2.55||abs(w.x)>25||w.z>17||w.z< -103)continue
    if(w.y<1.4&&w.dz>.62&&w.dx>.41&&abs(w.x)<7.61&&abs(w.z+33)<.9)continue
    const rail=w.dy<.54&&w.dy>.446&&min(w.dx,w.dz)<.05
    insert(blocks,{...w,base:rail?w.y-.221:w.y-w.dy,top:w.y+w.dy})
  }
  for(const [x,z,r] of k.pilings){
    insert(blocks,{x,z,dx:r,dz:r,base:-2,top:1.18})
  }
  for(const [l,n,r,f] of k.salvageBounds||[]){
    insert(blocks,{x:(r+l)/2,z:(n+f)/2,dx:(r-l)/2,dz:(f-n)/2,base:.96,top:1.44})
  }
  // Don't let a sheet slip in through a shop door. Glass doors swing
  // into the shops. The solid thresholds stop rolling debris.
  for(const s of [-1,1])for(const z of [-12,-74])
    insert(blocks,{x:s*15.50,z,dx:5.528,dz:24,base:-2,top:5})
  function sample(x,z,pad=0){
    let high=-10
    const list=decks[band(z)]
    for(let j=0;j<list.length;j++){
      const b=list[j]
      if(abs(x-b.x)>b.dx+pad||abs(z-b.z)>b.dz+pad)continue
      const d=b.profile
      if(!d){
        high=max(high,1+(b.arch?.466*min(1,(7.6-abs(x))/3.8):0))
        continue
      }
      const a=d.axisX?x-b.x:z-b.z,rise=d.rise
      let i=clamp(floor(a/d.step+rise.length*.5),0,rise.length-1)
      if(i>0&&a<d.seams[i-1])i--
      else if(i+1<rise.length&&a>d.seams[i])i++
      high=max(high,b.y+rise[i])
    }
    return high
  }
  function obstructed(x,z,r){
    for(const b of blocks[band(z)])if(abs(x-b.x)<b.dx+r&&abs(z-b.z)<b.dz+r)return true
    return false
  }
  return {sample,blocks,obstructed}
}

// Independent stream. Objects are persistent across visits, with no
// spawning near the camera or respawning when a prop reaches the canal.
function loadDecks(ground){
  let state=82589233
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const items=[]
  function place(kind,x,z,yaw=random()*tau){
    const [w,h,d,mass,drag,friction,bounce,lift,draft,uptake]=stock[kind]
    const round=cylinder.has(kind),sheet=kind==='paper'||kind==='wrapper'||kind==='bag'
    const r=hypot(w,round?h:d)*.48
    if(ground.obstructed(x,z,r+.028)||ground.sample(x,z,-r)<.65)return
    for(const a of items)if((x-a.pos.x)**2+(z-a.pos.z)**2<(r+a.r+.12)**2)return
    const floor=ground.sample(x,z),seed=random(),height=round?w:h
    const body={
      pos:new Vector3(x,floor+height*.5+.002,z),rot:new Quaternion(),vel:new Vector3(),
      w,h,d,height,mass,kind,r,round,sheet,seed,friction,bounce,lift,draft,uptake,
      // F = 1/2 rho Cd A |u-v|². Flexible litter catches wind on its
      // edges at first and exposes the larger folded surface as it lifts.
      drag:.604*drag*(sheet?w*d:round?w*h:max(w,d)*h)*1000/mass,
      floor,air:false,water:false,wet:0,visible:true,flutter:0,
      heading:yaw,pitch:0,roll:0,spin:random()*tau,torque:0,
      wait:.7+random()*11,life:0,period:1.2+random()*1.65,phase:random()*tau,
      exposure:.79+random()*.34,quiet:0,asleep:true,delay:0,rest:0,driftX:0,driftZ:0,
      grounded:true,entry:0,submerged:0,voice:0,busy:0
    }
    if(!round)body.spin=0
    pose(body)
    items.push(body)
    return body
  }
  // The first landing has an exposed lip and a wind shadow behind
  // the cargo boxes. The breeze can blow the newsprint back onto the
  // walk, or sweep the light packaging straight into open water.
  place('paper',-5.32,1.56,-.37)
  place('can',-4.04,1.03,-1.04)
  place('cup',-3.75,1.84,.56)
  place('wrapper',-5.92,.33,1.01)
  place('bag',-6.73,3.55,.39)
  place('box',-3.77,4.92,1.44)
  place('bottle',-6.42,5.3,-.36)
  const mix=['paper','can','bag','cup','box','bottle','wrapper','carton','paper','can','wrapper','bottle']
  let i=0
  for(const bank of [-1,1]){
    for(const start of [-36,-98]){
      for(let j=0;j<12;j++){
        const kind=mix[(i++*5+3)%mix.length]
        for(let a=0;a<9;a++){
          const x=bank*(7.89+1.45*random()),z=start+4*j+.32+random()*3.35
          if(place(kind,x,z))break
        }
      }
      for(let j=0;j<3;j++)place(mix[i++%mix.length],bank*(21.7+random()*.6),start+16*j+4+random()*10)
    }
  }
  for(const z of [8,-33,-67])for(const x of [-5.1,-1.2,3.75])
    place(mix[i++%mix.length],x+random(),z+.54*random()-.27)
  place('carton',-6.5,-22.58)
  place('paper',6.75,-15.7)
  place('bag',6.49,-59.25)
  return items
}

const euler=new Euler(0,0,0,'YXZ')
const rotation=new Quaternion(),axis=new Vector3(0,1,0)
function pose(o){
  if(o.round){
    // The local Y axis is the cylinder's long axis, and the angle
    // around it integrates travel divided by radius.
    o.rot.setFromEuler(euler.set(0,o.heading,PI/2+o.roll,'YXZ'))
    o.rot.multiply(rotation.setFromAxisAngle(axis,o.spin))
  }else{
    o.rot.setFromEuler(euler.set(o.pitch+o.spin,o.heading,o.roll,'YXZ'))
  }
}

// Water-entry stamps reuse the same local displacement texture, draw
// and spray billboards as the swimmer and drain outlets.
function impacts(){
  const pool=Array.from({length:8},()=>({age:2,x:0,z:0,power:0,phase:0}))
  let start=0
  function hit(o,force){
    const p=pool[start]
    start=(start+1)%pool.length
    p.age=0;p.x=o.pos.x;p.z=o.pos.z;p.phase=o.phase
    p.power=clamp(.46*force*sqrt(o.mass/20)+o.draft*.36,.24,1.15)
  }
  function spray(swirls,drips,tmp,falling,level){
    for(const effect of pool){
      const {age,x,z,power,phase}=effect
      if(age>=1.27)continue
      const extent=(.053+sqrt(age)*.756)*(.62+power*.38)
      swirls.set(x,z,extent,extent,0,age+.001)
      if(age<.43)for(let i=0;i<(level?9:5);i++){
        const speed=(.63+1.49*((i*7)%11)/11)*power
        const y=.007+age*(speed-4.905*age)
        if(y<=0)continue
        const a=phase+2.39996*i,r=(.023+age*(.31+(i%3)*.117))*power
        tmp.position.set(x+cos(a)*r,y,z+sin(a)*r)
        tmp.scale.set(.0035*power,.006*power*(1+abs(speed-9.81*age)),.0035*power)
        tmp.updateMatrix();drips.setMatrixAt(falling++,tmp.matrix)
      }
    }
    return falling
  }
  return {pool,hit,spray}
}

const step=1/60
// Simulation clock advances with the unpaused game, independently of
// presentation. 30 Hz outside the near ring. Resting bodies only sample
// the gust field, and beyond the visible extent the deck state is held.
export function litterField(k){
  const ground=survey(k),items=loadDecks(ground),entries=impacts()
  const {levelAt}=k.waterField
  let t=0,wind=0,camera,near2,reach2
  const sound=(o,event,gain)=>{
    if(o.voice>t||!o.near||gain<.05||!k.litterSound)return
    const p=o.pos
    k.litterSound(o.kind,event,p.x,p.y,p.z,min(1,gain))
    o.voice=t+(.24+.2*o.seed)*(event==='impact'?.31:event==='flutter'?1.68:1)
  }
  function strike(o,force){
    const p=o.pos,v=o.vel
    o.water=true;o.air=o.asleep=false
    o.entry=t;o.grounded=false;o.floor=-10
    o.torque*=.38
    v.y=max(-.51,v.y*.118);v.x*=.44;v.z*=.44
    // Capture the current freeboard before the can starts taking water.
    o.submerged=o.draft
    if(o.near){
      entries.hit(o,force)
      o.voice=0;sound(o,'splash',.1+force*.126+o.mass*.008)
    }
    o.spin-=tau*Math.round(o.spin/tau)
    o.flutter*=.4
  }
  function barriers(o,dt){
    const {pos:p,vel:v}=o,r=o.r
    const walls=ground.blocks[band(p.z)]
    for(let j=0;j<walls.length;j++){
      const w=walls[j]
      const a=p.x-w.x,b=p.z-w.z
      if(abs(a)>=w.dx+r||abs(b)>=w.dz+r||p.y-o.height*.5>w.top||
         p.y+o.height*.5<w.base)continue
      const dx=w.dx+r-abs(a),dz=w.dz+r-abs(b)
      let normal
      if(dx<dz){
        const side=a<0?-1:1
        p.x+=dx*side
        normal=v.x*side
        if(normal<0)v.x*=-.21
      }else{
        const side=b<0?-1:1
        p.z+=dz*side
        normal=v.z*side
        if(normal<0)v.z*=-.21
      }
      if(normal<-.21){
        o.heading+=clamp(normal*o.seed*dt*8,-.21,0)
        sound(o,'impact',-normal*.63)
      }
    }
  }
  function drift(o,dt){
    const {pos:p,vel:v}=o
    const {x,z}=p
    const isCan=o.kind==='can',pulp=o.kind==='paper'
    // An upward-facing opening retains air. On the side, each crest
    // can spill a little water over the rim. Sealed PET never floods.
    const rim=sin(o.roll)
    o.wet=min(1,o.wet+o.uptake*dt*(isCan?clamp(.68+rim*1.54+abs(v.y)*1.6,.08,1.5):1))
    const saturation=pulp?1.28:isCan?1.05:o.kind==='bottle'?.34:o.sheet?.68:.98
    o.submerged=o.draft+o.wet*(saturation-o.draft)
    const x0=.041*sin(z*.67+t*.138)+.029*cos(z*.22+x)
    const z0=.044*cos(x*.61+t*.068)-.033*sin(z*.48-.098*t)-.006
    const drag=1-exp(-dt*2.48),sail=wind*max(0,1-o.submerged)*.072
    o.driftX=x0-.57*sail;o.driftZ=z0+.82*sail
    v.x+=(o.driftX-v.x)*drag
    v.z+=(o.driftZ-v.z)*drag
    p.x+=v.x*dt;p.z+=v.z*dt
    if(p.y>-.28)barriers(o,dt)
    const surface=levelAt(p.x,p.z,t,wind)
    // Soggy newsprint descends in the same current down to street grade.
    const depth=pulp?min(5.54,max(0,t-o.entry-19.7)*.125):0
    const draft=o.height*(.50-o.submerged)
    const target=surface+draft-depth
    v.y+=(156*clamp(target-p.y,-.13,.13)-19*v.y)*dt
    p.y+=v.y*dt
    o.flutter*=exp(-4*dt)
    o.heading+=dt*(.117*sin(o.phase+t*.31)*cos(x+t*.38)+o.torque*.21)
    o.torque*=exp(-3.4*dt)
    o.spin+=(o.round?.15*sin(o.seed*9+t*1.49):0)*dt
    if(!o.round)o.spin+=(PI*Math.round(o.spin/PI)-o.spin)*drag
    const damp=1-exp(-dt*8)
    const h=o.heading
    const a=(levelAt(p.x+.112,p.z,t,wind)-surface)/.112
    const b=(levelAt(p.x,p.z+.112,t,wind)-surface)/.112
    o.pitch+=(-b*cos(h)-a*sin(h)-o.pitch)*damp
    o.roll+=(a*cos(h)-b*sin(h)+(isCan?.114*sin(o.phase+t*1.42)+o.seed*.27-.15:0)-o.roll)*damp
  }
  function advance(o,dt){
    if(o.water){drift(o,dt);return}
    const p=o.pos,v=o.vel
    // Wind across the street follows rain advection, with eddies
    // channeled by the two walls. Irregular, time-limited release of
    // the boundary layer under a folded edge produces short lift.
    o.wait-=dt
    if(o.wait<0){
      o.phase+=2.39996
      o.life=o.period*(.64+.38*sin(o.phase*.47))
      o.wait=o.life+4.8+o.seed*6+2.83*sin(o.phase*1.32)
      o.busy=o.life
    }
    const gust=o.life>0?sin(PI*o.life/o.busy)**2:0
    o.life=max(0,o.life-dt)
    const shift=t*.88+p.z*.47-p.x*.29
    const wav=.5+.3*sin(shift)+.2*cos(.51*shift+t*1.47+o.seed)
    const speed=wind*(.41+1.19*wav+gust*(4.78+1.94*wav))*o.exposure
    const flow=-.608+.51*sin(shift*.79)+gust*1.84*sin(o.phase+p.x*.29+p.z*.27)
    const u=sin(flow)*speed-v.x,w=cos(flow)*speed-v.z
    const rel=sqrt(u*u+w*w)
    const film=1+.6*(k.weather?.rain||0)*(o.sheet?1:.1)
    const force=o.drag*rel/film
    const lift=min(17.5,force*rel*o.lift*(.64+.36*gust))
    const start=o.grounded
    o.flutter=o.sheet?min(1,wind*(.21+.22*wav)+gust*.78+(o.air?.35:0)):0
    if(o.asleep&&force*rel<9.81*o.friction&&lift<=9.81)return
    o.asleep=false
    const rate=min(1,force*dt,9.8*dt/max(.01,rel))
    v.x+=u*rate;v.z+=w*rate
    const normal=max(0,9.81-lift)
    if(start&&lift<9.81){
      // Axial slip sees more friction than rolling, particularly for
      // tapered cups and bottles that veer around the neck.
      if(o.round){
        const ax=cos(o.heading),az=-sin(o.heading)
        const slip=clamp(v.x*ax+v.z*az,-dt*2.81,dt*2.81)
        v.x-=ax*slip;v.z-=az*slip
      }
      const tangential=hypot(v.x,v.z)
      const decel=o.friction*normal*dt*(tangential>.085?.72:1)
      const damp=max(0,1-decel/max(.00001,tangential))
      v.x*=damp;v.z*=damp
    }
    const speed2=hypot(v.x,v.z)
    const oldFloor=o.floor
    p.x+=v.x*dt;p.z+=v.z*dt
    const lastX=p.x,lastZ=p.z
    barriers(o,dt)
    // Test the footprint up to its trailing edge. Require sufficient
    // clearance before falling past the fascia. A returning airborne
    // body below the lip is stopped by its side rather than lifted.
    const x=p.x,z=p.z
    o.floor=ground.sample(x,z)
    if(o.floor<0)o.floor=ground.sample(x,z,o.r*.92)
    if(p.y-o.height*.5<o.floor-.019&&o.floor>0&&oldFloor<0){
      p.x=lastX;p.z=lastZ
      v.x*=-.27;v.z*=-.27;o.floor=-10
    }
    if(o.round){
      const side=v.x*sin(o.heading)+v.z*cos(o.heading)
      if(start)o.torque=-side*2/o.w
      o.spin+=o.torque*dt
      o.heading+=side*dt*(o.kind==='cup'?1.14:.12*sin(o.spin))
      o.roll=.093*min(1,speed2)*sin(o.spin*(o.kind==='bottle'?1.23:.87))
    }else{
      o.heading+=min(1,speed2)*sin(o.phase+shift)*dt*(start?.85:2)
      if(start&&gust>.42&&speed2>.54&&!o.sheet&&speed>4.35){
        // A flapping lid catches pressure and kicks the empty carton
        // over one edge. Angular momentum persists during flight.
        v.y=max(v.y,1.36+.48*gust);o.torque=(o.seed<.5?-1:1)*(7.6+2.7*gust)
      }
      if(o.sheet){
        const bend=o.flutter*(start?.026:.38)
        o.pitch=sin(shift*4+o.phase)*bend;o.roll=cos(shift*3-o.phase)*bend
      }
      if(!start)o.spin+=o.torque*dt
      if(start&&o.torque&&v.y<=0){
        o.torque=0
      }
      if(start)o.spin+=(PI*Math.round(o.spin/PI)-o.spin)*(1-exp(-12*dt))
    }
    // Drag reduces terminal velocity. Once a sheet opens in the air it
    // rapidly spills the pressure pocket and settles back towards the deck.
    const liftNow=start?lift:lift*max(.07,1.2-o.rest*2.42)
    v.y+=(liftNow-9.81-v.y*(o.sheet?2.84:.11))*dt
    p.y+=v.y*dt
    const gap=o.round?o.w*.5+abs(sin(o.roll))*o.h*.46:
      .5*(o.h*abs(cos(o.pitch+o.spin))+o.d*abs(sin(o.pitch+o.spin))+o.w*abs(sin(o.roll)))
    const contact=o.floor+.002+gap
    if(o.floor>0&&p.y<=contact){
      const impact=-v.y
      if(impact>.76)sound(o,'impact',impact*.46)
      if(o.round&&oldFloor>.5&&abs(oldFloor-o.floor)>.002&&speed2>.18){
        v.y=min(.31,speed2*.17)
        sound(o,'roll',speed2*.84)
      }else v.y=impact>.91?min(.72,impact*o.bounce):0
      p.y=contact
      o.grounded=v.y===0
    }else o.grounded=false
    o.air=!o.grounded
    o.rest=o.air?o.rest+dt:0
    if(p.y<.26&&o.floor<0){
      const surface=levelAt(p.x,p.z,t,wind)
      if(p.y-gap<=surface){
        // Resolve the crossing at the interface even on a 30 Hz step,
        // before integrating the slower submerged part of the motion.
        p.y=max(p.y,surface+gap-.015)
        strike(o,max(.17,-v.y));return
      }
    }
    o.quiet=o.grounded&&speed2<.011?o.quiet+dt:0
    if(o.quiet>.34){o.asleep=true;v.set(0,0,0);o.torque=0}
    if(o.sheet&&o.flutter>.49)sound(o,'flutter',o.flutter*.56)
    else if(start&&speed2>.13)sound(o,o.round?'roll':'scrape',min(.8,speed2*.65))
  }

  function update(time,dt,strength,eye,q){
    const delta=min(.10,max(0,dt))
    wind=strength;t=time;camera=eye
    near2=q===0?121:q===1?225:324
    reach2=q===0?625:q===1?1024:1521
    for(const p of entries.pool)if(p.age<1.27)p.age+=delta
    for(const o of items){
      const d=o.pos.distanceToSquared(camera)
      o.near=d<near2;o.visible=d<reach2
      if(!o.visible||!delta)continue
      o.delay+=delta
      const tick=o.near||o.air?step:step*2
      if(o.delay+1e-8<tick)continue
      let moved=false
      // Sleep clocks are staggered to avoid jobs waking in lockstep.
      if(o.asleep&&o.delay<(o.near?.036:.14)+o.seed*.022&&o.life<=0)continue
      if(o.asleep&&o.delay>tick*2&&o.life<=0){
        o.wait-=o.delay-tick;o.delay=tick
      }
      while(o.delay+1e-8>=tick){
        o.delay-=tick
        advance(o,tick)
        if(!o.asleep)moved=true
      }
      if(moved)pose(o)
    }
  }

  function surface(swirls,drips,tmp,falling,level){
    for(const o of items)if(o.water&&o.near&&o.pos.y>-.15){
      swirls.set(o.pos.x,o.pos.z,.21+o.r,.18+o.r,o.heading,-.6,
        o.vel.x-o.driftX,o.vel.z-o.driftZ,min(.82,abs(o.vel.y)*9))
    }
    return entries.spray(swirls,drips,tmp,falling,level)
  }
  return {items,update,surface,entries,ground}
}
