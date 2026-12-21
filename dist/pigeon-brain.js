import {flightPath,samplePath} from './pigeon-flight.js'

const {sin,cos,atan2,hypot,abs,min,max,PI}=Math, tau=2*PI
const clamp=(x,a,b)=>min(b,max(a,x))
const ease=(h,rate)=>1-Math.exp(-rate*h)
const wrap=x=>atan2(sin(x),cos(x))
function smooth(x,l,r){
  const t=clamp((x-l)/(r-l),0,1)
  return t*t*(3-2*t)
}
function rng(b){
  b.stream=(Math.imul(b.stream,1664525)+1013904223)>>>0
  return b.stream/4294967296
}
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
const vec=()=>({x:0,y:0,z:0})

function setDown(b){
  const p=b.perch
  b.x=p.x+cos(p.yaw)*b.offset
  b.z=p.z-sin(p.yaw)*b.offset
  b.y=p.surface?p.surface(b.offset):p.y
  p.load=b.scale**3*(1+.16*b.crouch+.035*b.fluff)
}

function makeBird(perch,id){
  const b={
    id,perch,home:perch,stream:Math.imul(298973,id+13)^0x51bc82a,
    active:false,age:0,wake:0,acc:0,state:'rest',clock:0,
    airborne:false,x:0,y:0,z:0,offset:0,speed:0,walk:0,
    yaw:perch.yaw,pitch:0,bank:0,alert:0,alarm:0,crouch:0,
    spread:0,flap:0,phase:0,tuck:0,stride:0,gaze:0,look:0,
    preen:0,preenSide:1,fluff:0,call:0,step:0,coo:0,beat:0,land:0,ruffle:0,
    path:null,target:null,arc:0,turn:0,offsetY:0,glide:0,settle:0,
    next:0,aim:0,tilt:0,goal:0,duration:0,delay:0,nerve:0,
    far:vec(),lead:vec(),behind:vec(),velocity:vec()
  }
  b.scale=.896+.176*rng(b)
  b.nerve=.86+.29*rng(b)
  b.yaw+=(rng(b)-.5)*(perch.kind==='wire'?.08:.51)
  b.gaze=b.aim=(rng(b)-.5)*1.1
  b.age=rng(b)*10
  b.duration=.2+rng(b)*3
  b.next=6+42*rng(b)
  b.stride=tau*rng(b)
  b.seed=b.stream
  perch.owner=b
  setDown(b)
  return b
}

// Occlusion is only queried inside the alert radius. Never alarm birds
// through a closed storefront, parapet or intervening floor.
function exposed(k,b,eye){
  const dx=eye.x-b.x,dz=eye.z-b.z,dy=eye.y-b.y-.143
  if(eye.y<-.06)return false
  if(abs(eye.x)>10.04&&abs(b.x)<9.93&&eye.y<4.6&&abs(eye.z+43)>7)return false
  if(eye.y<b.y-1.16&&abs(eye.x)>9.94&&b.y>14)return false
  // Index nearby static colliders on first use. Seven metres covers
  // the full view ray, the walking allowance and cable deflection.
  const p=b.perch
  if(!p.nearby)p.nearby=(k.walls||[]).filter(a=>
    (a.dx>=.14||a.dz>=.14)&&a.dy>=.34&&abs(a.x-p.x)<a.dx+7&&
    abs(a.z-p.z)<a.dz+7&&abs(a.y-p.y)<a.dy+7)
  for(const a of p.nearby){
    const x=a.x-b.x,y=a.y-b.y-.143,z=a.z-b.z
    if(abs(x)>a.dx+abs(dx)||abs(z)>a.dz+abs(dz)||abs(y)>a.dy+abs(dy))continue
    const sx=1/(dx||.00001),sy=1/(dy||.00001),sz=1/(dz||.00001)
    const u=x*sx,v=y*sy,w=z*sz
    const ax=abs(a.dx*sx),ay=abs(a.dy*sy),az=abs(a.dz*sz)
    if(max(.04,u-ax,v-ay,w-az)<min(.96,u+ax,v+ay,w+az))return false
  }
  return true
}

function idle(b){
  const r=rng(b),p=b.perch
  b.state='rest';b.clock=0
  b.duration=.43+rng(b)*1.86
  b.aim=(rng(b)-.5)*2.2
  b.tilt=(rng(b)-.55)*.69
  if(r<.17){
    b.state='coo';b.coo++;b.duration=1.08
  }else if(r<.32){
    b.state='preen';b.preenSide=rng(b)<.5?1:-1
    b.duration=1.35+rng(b)*1.12;b.ruffle++
  }else if(r<.44){
    b.state='shake';b.duration=.43+rng(b)*.45;b.ruffle++
  }else if(r<.85&&p.walk>.04){
    const sign=b.offset>.035?-1:b.offset<-.035?1:rng(b)<.5?-1:1
    b.goal=sign*p.walk*(.55+.45*rng(b))
    b.state='walk';b.duration=3.95
  }
}

function turn(b,bearing,dt,rate){
  const diff=wrap(bearing-b.yaw)
  b.yaw+=clamp(diff*ease(dt,14),-rate*dt,rate*dt)
  return diff
}

function standing(b,dt,eye,d,aware){
  const p=b.perch
  b.clock+=dt
  const f=clamp(b.clock/b.duration,0,1),pulse=sin(f*PI)
  let yaw=p.yaw,speed=0
  if(b.state==='walk'){
    const rem=b.goal-b.offset,dir=Math.sign(rem)
    yaw+=dir*PI*.5
    if(abs(rem)<.005||f>=1)b.state='rest'
    else if(abs(wrap(yaw-b.yaw))<.19)speed=dir*min(.25*b.scale,abs(rem)*9)
  }
  if(b.state==='launch')yaw=p.yaw
  const rise=turn(b,yaw,dt,b.state==='launch'?13:6.4)
  const walk=min(abs(speed)/.13,1)
  b.walk+=(walk-b.walk)*ease(dt,19)
  b.speed=abs(speed)
  if(speed){
    const stride=b.stride
    b.offset+=speed*dt
    b.stride=(stride+tau*abs(speed)*dt/(.13*b.scale))%tau
    if((stride<PI)!==(b.stride<PI))b.step++
  }
  const preening=b.state==='preen'?smooth(f,0,.19)*(1-smooth(f,.76,1)):0
  b.preen+=(preening-b.preen)*ease(dt,18)
  b.call+=((b.state==='coo'?pulse*(.65+.35*cos(f*PI*6)):0)-b.call)*ease(dt,17)
  b.fluff+=((b.state==='shake'?pulse*(.79+.21*sin(41*b.clock)):preening*.48)-b.fluff)*ease(dt,21)
  const urgency=b.state==='launch'?1:aware?smooth(6.3-d,0,3.57):0
  b.alert+=(urgency-b.alert)*ease(dt,urgency>.45?14:3.7)
  const rel=wrap(atan2(eye.x-b.x,eye.z-b.z)-b.yaw)
  const interest=aware?b.alert:0
  const gaze=(1-interest)*(b.aim+.36*rise)*(1-b.walk)+interest*clamp(rel,-1.38,1.38)
  const look=(1-interest)*b.tilt+interest*clamp(atan2(eye.y-b.y-.17,d),-.54,.52)
  b.gaze+=(clamp(gaze,-1.46,1.46)-b.gaze)*ease(dt,15)
  b.look+=(look-b.look)*ease(dt,11)
  const wire=p.kind==='wire'
  const roll=(wire?.033:.009)*sin(b.age*3.9+b.id)+.016*b.walk*sin(b.stride)
  b.bank+=(roll-b.bank)*ease(dt,10)
  b.pitch+=(.012*sin(b.age*3.3)-b.pitch)*ease(dt,11)
  const prepare=b.state==='launch'
  const crouch=prepare?smooth(f,.12,.64)*(1-.58*smooth(f,.79,1)):0
  b.crouch+=(crouch-b.crouch)*ease(dt,29)
  const spread=prepare?.56*smooth(f,.53,1):0
  b.spread+=(spread-b.spread)*ease(dt,33)
  b.flap+=((prepare?smooth(f,.36,.93):0)-b.flap)*ease(dt,35)
  if(prepare)b.phase=.13
  setDown(b)
}

function choose(b,perches,eye){
  let best=null,rank=-Infinity
  for(const p of perches){
    if(p.owner||p.group===b.perch.group||distance2(eye,p)<18)continue
    const r=distance2(b,p)
    if(r>36**2||r<10)continue
    const affinity=p===b.home?3.5:p.group===b.home.group?.9:0
    const merit=affinity+1.25*rng(b)-.0008*r-.00053*distance2(p,b.home)
    if(merit>rank){best=p;rank=merit}
  }
  return best
}

function prepare(b,delay){
  b.state='launch';b.clock=0;b.alarm=0
  b.duration=delay+abs(wrap(b.perch.yaw-b.yaw))*.068
}

function takeOff(b,perches,eye){
  const p=b.perch,to=choose(b,perches,eye)
  if(!to){b.state='rest';b.clock=0;b.duration=.53;b.settle=.62;return false}
  b.path=flightPath(b,p,to,2*rng(b)-1,rng(b)<.5?-1:1,10.03+2.83*rng(b))
  b.state='flight';b.airborne=true;b.clock=0;b.walk=0
  b.arc=0;b.turn=0;b.offsetY=0;b.crouch=0;b.phase=0;b.flap=1
  b.glide=.8+rng(b)*1.09
  b.cruise=7.34+1.83*rng(b)
  b.rate=5.04+rng(b)*1.17
  b.target=to;b.beat++
  p.owner=null;p.load=0;to.owner=b
  b.speed=2.9
  return true
}

function alight(b){
  const p=b.perch=b.target
  b.state='rest';b.clock=0;b.duration=.58+rng(b)
  b.land++;b.crouch=.84;b.speed=b.offset=b.tuck=0
  b.airborne=false;b.path=null;b.target=null
  b.next=16+38*rng(b);b.settle=1.35;b.tilt=.11;b.aim=(rng(b)-.5)*.73
  turn(b,p.yaw+PI,1/60,4)
  setDown(b)
}

function fly(b,dt,birds){
  b.clock+=dt
  const {path,target,lead,behind,far}=b
  const left=path.length-b.arc
  const launch=1-smooth(b.clock,0,.93)
  const brake=1-smooth(left,0,5.61)
  const turnRate=abs(b.turn)
  const targetSpeed=min(b.cruise-4.94*launch,1.25+1.6*left,9.27/(1+.23*turnRate))
  b.speed+=(targetSpeed-b.speed)*ease(dt,brake>.28?9:4)
  b.arc+=dt*b.speed
  if(b.arc>=path.length){alight(b);return}
  samplePath(path,b.arc,target,b)
  samplePath(path,b.arc-.37,target,behind)
  samplePath(path,b.arc+.56,target,lead)
  samplePath(path,b.arc+1.55,target,far)
  const dx=lead.x-behind.x,dy=lead.y-behind.y,dz=lead.z-behind.z
  const yaw=atan2(dx,dz)
  const bend=wrap(atan2(far.x-b.x,far.z-b.z)-yaw)
  b.turn+=(clamp(bend*1.39*b.speed,-6.4,6.4)-b.turn)*ease(dt,10)
  turn(b,yaw,dt,9)
  b.bank+=(-clamp(.205*b.turn,-.91,.91)*(1-brake)-b.bank)*ease(dt,13)
  b.gaze+=(clamp(bend,-.58,.58)-b.gaze)*ease(dt,12)
  b.look+=(-.061-b.look)*ease(dt,11)
  b.alert*=Math.exp(-2.1*dt)
  const quiet=Math.exp(-18*dt)
  b.preen*=quiet;b.call*=quiet;b.fluff*=quiet
  const slope=atan2(dy,hypot(dx,dz))
  b.pitch+=(clamp(.41*slope+.17*launch+.68*brake,-.33,.51)*smooth(left,0,.56)-b.pitch)*ease(dt,10)
  b.spread+=(1-b.spread)*ease(dt,30)
  b.tuck=smooth(b.clock,.055,.29)*smooth(left,.43,2.59)
  b.glide-=dt
  if(b.glide<-.64)b.glide=.67+1.38*rng(b)
  const power=launch>.03||brake>.04||slope>.28||turnRate>2.6||b.glide>0
  b.flap+=((power?1:.014)-b.flap)*ease(dt,12)
  if(left<2.6){b.perch=target;b.state='approach'}
  const f=b.rate+2.6*launch+1.72*brake
  const old=b.phase
  b.phase=(old+dt*tau*f*b.flap)%tau
  if(!power)b.phase=(b.phase+wrap(1.41-b.phase)*ease(dt,16)+tau)%tau
  // Last upstroke clears the ledge while the feet are extended.
  if(left<.18)b.phase+=wrap(.3-b.phase)*ease(dt,56)
  else if(power&&old>b.phase&&b.flap>.36)b.beat++
  // Predict the closest pass before two fast, crossing birds have
  // already met. Only change altitude in the unobstructed flight band.
  // Stay on the high or low side of the other bird's planned route.
  const speed=b.speed/max(.001,hypot(dx,dy,dz)),v=b.velocity
  v.x=dx*speed;v.y=dy*speed;v.z=dz*speed
  let avoid=0
  if(b.y>8.17&&b.y<14.2&&abs(b.x)<5.65){
    for(const a of birds)if(a!==b&&a.airborne){
      const x=b.x-a.x,z=b.z-a.z
      if(x*x+z*z>36)continue
      const u=v.x-a.velocity.x,w=v.z-a.velocity.z
      const lead=clamp(-(x*u+z*w)/(.02+u*u+w*w),0,.27)
      const lateral=(x+lead*u)**2+(z+lead*w)**2
      if(lateral>2.25)continue
      const y=b.y-a.y+a.offsetY+lead*(v.y-a.velocity.y)
      const side=abs(y)<.068?(b.id<a.id?-1:1):Math.sign(y)
      avoid+=side*(1-smooth(lateral,.16,2.25))*max(0,.9-abs(y))*.62
    }
  }
  // Limit vertical speed when the closest neighbour changes mid-turn.
  b.offsetY+=clamp((clamp(avoid,-.55,.55)-b.offsetY)*ease(dt,14),-3.4*dt,3.4*dt)
  b.y+=(b.offsetY+.017*b.flap*sin(b.phase-.76))*smooth(left,0,1.67)*smooth(b.arc,0,.71)
}

export function pigeonBrain(k,perches){
  // Reserve empty destination slots on each stretch of the canal. Only
  // the active bird or an inbound bird may own a particular support.
  const birds=[]
  for(const [i,p] of perches.entries()){
    p.owner=null;p.load=0
    p.nearby=null
    if(i%4!==3||p.group==='lookout')birds.push(makeBird(p,i))
  }
  const origin=vec()
  let prior=false,moved=false,lx=0,ly=0,lz=0,velocity=0,quiet=0
  function update(dt,eye,q=1){
    const travel=prior?hypot(eye.x-lx,eye.y-ly,eye.z-lz):0
    const cut=!prior||travel>.82
    prior=true;lx=eye.x;ly=eye.y;lz=eye.z
    dt=clamp(dt,0,.1)
    if(cut){
      quiet=1.24;velocity=0;moved=false
      origin.x=lx;origin.y=ly;origin.z=lz
    }else if(distance2(origin,eye)>.04)moved=true
    if(dt)velocity+=(min(7,travel/dt)-velocity)*ease(dt,11)
    quiet-=dt
    let flying=0
    for(const b of birds)if(b.airborne)flying++
    for(const b of birds){
      const d2=distance2(b,eye)
      const radius=(q===0?35:q===1?47:58)+(b.active?4:0)
      b.active=d2<radius*radius
      if(!b.active&&!b.airborne){b.wake=0;b.acc=0;continue}
      if(!dt){if(!b.airborne)setDown(b);continue}
      b.acc+=dt;b.wake+=dt
      if(!b.airborne&&d2>100&&b.acc<(d2>441?.19:.083)){
        if(b.perch.kind==='wire')setDown(b)
        continue
      }
      const h=b.acc;b.acc=0
      b.age+=h
      if(b.airborne){
        for(let rest=h;rest>1e-6&&b.airborne;rest-=1/60)fly(b,min(rest,1/60),birds)
        continue
      }
      const d=Math.sqrt(d2)
      b.settle-=h;b.next-=h
      const aware=d<6.5&&exposed(k,b,eye)
      if(b.state!=='launch'){
        // Cautious foot approaches get markedly closer than a sprint.
        // A viewpoint cut alone is never treated as an approaching body.
        const threat=b.nerve*(1.16+min(1.46,velocity*.32))
        const overhead=eye.y>b.y&&eye.y-b.y<2.1&&(eye.x-b.x)**2+(eye.z-b.z)**2<.55**2
        const spook=quiet<=0&&moved&&b.wake>.36&&b.settle<=0&&aware&&(d<threat||overhead)
        const disturbed=b.alarm>0&&(b.alarm-=h)<=0
        const relocation=b.next<=0&&flying<(q===0?3:5)&&d<28
        if(spook||disturbed||relocation){
          prepare(b,(spook?.133:disturbed?.096:.23)+rng(b)*.135)
        }else if(b.clock>=b.duration)idle(b)
      }
      standing(b,h,eye,d,aware)
      if(b.state==='launch'&&b.clock>=b.duration){
        // Even a single long frame cannot launch an entire row at once.
        let crowded=false
        for(const a of birds)if(a.airborne&&a.clock<.09&&a.perch.group===b.perch.group){
          crowded=true;break
        }
        if(crowded||!takeOff(b,perches,eye))continue
        flying++
        // Alarm travels outward from each genuine departure. A calm
        // relocation seldom flushes its neighbours.
        for(const n of birds){
          if(n===b||!n.active||n.airborne||n.state==='launch'||n.alarm>0||n.settle>0)continue
          const near=distance2(b,n)
          if(near>7.84)continue
          const grouped=n.perch.group===b.perch.group
          if(rng(n)<(b.alert>.34&&d<6?(grouped?.94:.42):.054))
            n.alarm=.045+.044*Math.sqrt(near)+rng(n)*.21
        }
      }
    }
  }
  return {birds,update}
}
