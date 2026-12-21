import {ratRoutes} from './rat-routes.js'

const clamp=(a,l,h)=>Math.max(l,Math.min(a,h))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const tau=2*Math.PI
const ease=(rate,t)=>1-Math.exp(-rate*t)
function random(a){
  a.stream=(Math.imul(1664525,a.stream)+1013904223)>>>0
  return a.stream/4294967296
}
function cue(a,key){a.cue=key;a.serial++}
function enter(a,state,t){
  a.state=state
  a.elapsed=0
  a.duration=t
  a.nextSound=.08+random(a)*.44
  a.blocked=0
}

// One home range per animal. Never advance the district's placement RNG.
// No simulation interval or object pool is attached to the render camera.
export function ratBrain(k){
  const nav=ratRoutes(k)
  nav.update()
  // The leaf sweeps a quarter-circle about the hinge. Cross its arc
  // only in transit. Do not stop to groom inside an open doorway.
  const doors=(k.doors||[]).map(d=>({d,x:d.root.position.x,z:d.root.position.z,
    c:Math.cos(d.angle),s:Math.sin(d.angle),angle:d.root.rotation.y,moving:false}))
  let movingDoors=false
  function swing(x,z){
    for(const b of doors){
      const dx=x-b.x,dz=z-b.z
      if(dx*dx+dz*dz<(b.d.w+.21)**2&&dx*b.c-dz*b.s>-.21&&-dx*b.s-dz*b.c>-.21)return b
    }
  }
  const rats=nav.starts.map((home,i)=>{
    const {x,z,yaw}=home
    const seed=(Math.imul(i+1,1597334677)^0x8b1353)>>>0
    const a={x,z,y:nav.height(x,z),yaw,home,seed,stream:seed,
      material:nav.material(x,z),state:'sniff',speed:0,step:0,serial:0,cue:'',
      head:0,stand:0,groom:0,freeze:0,active:false,
      calm:0,interval:0,path:null,index:0,aim:0,pace:0}
    a.scale=.92+.14*random(a)
    a.radius=.123*a.scale
    a.nerve=.87+.26*random(a)
    a.phase=random(a)*tau
    a.age=0
    a.awake=0
    enter(a,'sniff',2.8+random(a)*2.7)
    return a
  })
  // Reuse the search space across animals. Sample in expanding rings so
  // that a close hiding place on either side of a post beats a long dash.
  const goals=Array.from({length:42},()=>({x:0,z:0,score:0}))
  function route(a,feet,flee){
    const px=feet.x-a.x,pz=feet.z-a.z,danger=Math.hypot(px,pz)
    const away=Math.atan2(-px,-pz)
    const start=(flee?away:a.yaw)+(random(a)-.5)*.49
    const sprint=flee||random(a)<.27
    const radius=a.radius
    const circles=flee?6:4
    const step=flee?.53:sprint?.69:.37
    const base=Math.hypot(a.x-a.home.x,a.z-a.home.z)
    const explore=!flee&&base<4&&random(a)<.24
    let n=0
    for(let i=0;i<circles*7;i++){
      const ring=(i/7)|0
      const angle=start+i*2.3999632297
      const r=(ring+1.22+.52*random(a))*step
      const x=a.x+r*Math.sin(angle),z=a.z+r*Math.cos(angle)
      if(!nav.clear(x,z,radius)||swing(x,z))continue
      const safety=Math.hypot(feet.x-x,feet.z-z)
      if(safety<Math.min(.82,danger+.14))continue
      const cover=nav.cover(x,z),hide=nav.hide(x,z)
      let score
      if(flee){
        const gain=clamp(safety-danger,-1,1.38)
        // Favour cover but never double back towards the disturbance
        // just to reach a slightly closer crevice.
        score=(hide?2.6:0)+1.8*cover+1.28*gain-.55*r+.43*Math.cos(angle-away)
      }else{
        const offset=Math.hypot(a.home.x-x,a.home.z-z)
        const pull=Math.max(0,offset-4.2)
        score=(explore?.45:1.5)*cover+.27*Math.cos(angle-a.yaw)+
          1.2*random(a)-.51*pull+(sprint?.21:-.09)*r
      }
      for(const b of rats)if(b!==a&&(b.x-x)**2+(b.z-z)**2<.30)score-=5
      const g=goals[n++]
      g.x=x;g.z=z;g.score=score
    }
    // Bound work even in a blind alley. Most excursions and escape
    // routes require only an unobstructed line, no grid search.
    let searches=0
    while(n){
      let best=0
      for(let j=1;j<n;j++)if(goals[j].score>goals[best].score)best=j
      const g=goals[best]
      goals[best]=goals[--n];goals[n]=g
      const {x,z}=g
      let path
      if(nav.line(a.x,a.z,x,z,radius))path=[{x,z}]
      else if(searches++<2)path=nav.path(a.x,a.z,x,z,radius,170)
      if(!path?.length)continue
      let length=0,bad=false,prev=a
      for(const p of path){
        const dx=p.x-prev.x,dz=p.z-prev.z,len=Math.hypot(dx,dz)
        const s=clamp(((feet.x-prev.x)*dx+(feet.z-prev.z)*dz)/(len*len||1),0,1)
        if(Math.hypot(prev.x+s*dx-feet.x,prev.z+s*dz-feet.z)<Math.min(.44,danger-.01)){
          bad=true;break
        }
        length+=len;prev=p
      }
      if(bad||length>5.25||length<.18)continue
      a.path=path;a.index=0
      a.pace=flee?1.92+.71*random(a):sprint?.66+.36*random(a):.23+.30*random(a)
      enter(a,flee?'flee':sprint?'trot':'walk',length/a.pace+1.5+path.length*.35)
      return true
    }
    return false
  }

  function wait(a,escaped){
    a.path=null
    a.aim=(random(a)-.5)*.82
    if(escaped){
      a.calm=1.5+random(a)*2.1
      enter(a,'hide',a.calm+.67+random(a)*1.5)
    }else{
      const chance=random(a)
      if(chance<.38&&nav.canStand(a.x,a.z)&&nav.clear(a.x,a.z,a.radius+.023)&&!swing(a.x,a.z)){
        if(chance<.17)enter(a,'stand',.85+random(a)*1.45)
        else enter(a,'groom',1.68+random(a)*2.3)
      }else enter(a,'sniff',.54+random(a)*2.42)
    }
  }

  function scare(a,feet,d){
    a.path=null
    a.aim=clamp(wrap(Math.atan2(feet.x-a.x,feet.z-a.z)-a.yaw),-.88,.88)
    enter(a,'freeze',d<.5?.07:.13+.19*random(a))
    if(random(a)<.21)cue(a,'squeak')
  }

  function step(a,h,feet){
    const flee=a.state==='flee'
    let goal=0
    if(a.path){
      const path=a.path,i=a.index
      let p=path[i],dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)
      // Round a corner only when the whole arc lies in navigable space.
      // Dynamic door leaves are tested again at the actual paw position.
      if(i+1<path.length&&d<.085+a.speed*.14){
        const q=path[i+1]
        if(nav.line(a.x,a.z,q.x,q.z,a.radius)){
          p=q;a.index++
          dx=p.x-a.x;dz=p.z-a.z;d=Math.hypot(dx,dz)
        }
      }
      const last=a.index===path.length-1
      if((last&&d<.028)||a.elapsed>a.duration){
        wait(a,flee)
      }else{
        const bearing=Math.atan2(dx,dz)
        const diff=wrap(bearing-a.yaw)
        const turn=flee?14.7:8.8
        const delta=clamp(diff*ease(flee?24:17,h),-turn*h,turn*h)
        a.yaw+=delta
        a.aim=clamp(.48*diff,-.55,.55)
        goal=Math.min(a.pace,Math.sqrt(Math.max(0,(flee?25:7)*(d-(last?.014:0)))))
        goal*=Math.max(0,Math.cos(diff))**2
      }
    }
    const fast=flee||a.state==='freeze'
    a.speed+=clamp(goal-a.speed,-(fast?17:5.6)*h,(fast?11.7:3.8)*h)
    if(a.speed<.0001){a.speed=0;return}
    const s=a.speed*h
    const x=a.x+Math.sin(a.yaw)*s,z=a.z+Math.cos(a.yaw)*s
    let blocked=!nav.clear(x,z,a.radius)
    if(movingDoors&&!blocked&&swing(x,z)?.moving&&!swing(a.x,a.z))blocked=true
    if(!blocked){
      const old=(a.x-feet.x)**2+(a.z-feet.z)**2
      if((x-feet.x)**2+(z-feet.z)**2<Math.min(.29**2,old)&&Math.abs(feet.y-a.y)<.43)blocked=true
      for(const b of rats)if(a!==b&&b.active&&(x-b.x)**2+(z-b.z)**2<.21**2)blocked=true
    }
    if(!blocked){
      a.x=x;a.z=z;a.blocked=0
      a.y=nav.height(x,z)
      a.material=nav.material(x,z)
    }else{
      a.speed=0
      a.blocked+=h
      if(a.blocked>.09&&a.path){
        if(!flee||!route(a,feet,true))wait(a,flee)
      }
    }
  }

  // Player motion is measured from the feet, without camera bob. Ignore
  // discontinuous jumps between the game's four observation points.
  let lx=0,ly=0,lz=0,prior=false,speed=0
  function update(dt,feet,heard=0){
    nav.update()
    movingDoors=false
    for(const b of doors){
      const current=b.d.root.rotation.y
      b.moving=b.d.t!==b.d.goal||Math.abs(current-b.angle)>.0001
      if(b.moving)movingDoors=true
      b.angle=current
    }
    const {x,y,z}=feet
    const travel=prior?Math.hypot(x-lx,y-ly,z-lz):0
    prior=true;lx=x;ly=y;lz=z
    const cut=travel>.76||dt<=0
    dt=clamp(dt,0,.1)
    const impulse=cut?0:clamp(heard,0,1)
    speed=cut?0:speed+(travel/dt-speed)*ease(16,dt)
    for(const a of rats){
      const dx=x-a.x,dz=z-a.z,dy=y-a.y
      const d2=dx*dx+dz*dz+dy*dy
      if(d2>(a.active?256:196)||Math.abs(dy)>8){
        a.active=false;a.awake=0
        continue
      }
      a.active=true
      if(!dt)continue
      a.age+=dt;a.awake+=dt;a.elapsed+=dt;a.calm-=dt;a.interval-=dt
      const d=Math.sqrt(d2)
      if(movingDoors&&a.state!=='flee'&&a.state!=='freeze'&&swing(a.x,a.z)?.moving){
        // Jump clear immediately. Waiting for the alarm pose to finish
        // here could leave the animal behind a moving panel.
        if(!route(a,feet,true))scare(a,feet,d)
      }
      // A closing door can sweep over a sleeping rat while a different
      // camera is active. Resolve against the new leaf before steering.
      if(!nav.clear(a.x,a.z,a.radius)){
        const q=nav.nearest(a.x,a.z,a.radius,.33)
        if(q){
          a.x=q.x;a.z=q.z;a.y=nav.height(q.x,q.z);a.material=nav.material(q.x,q.z)
          a.path=null;a.speed=0
          if(!movingDoors||!route(a,feet,true))scare(a,feet,d)
        }
      }
      if(a.state!=='flee'&&a.state!=='freeze'&&Math.abs(dy)<1.8&&
          (a.awake>.92||impulse>.08||speed>1.25||d<.67)&&(a.calm<=0||d<.42)){
        const near=1.09*a.nerve
        const audible=(1.44+3.24*impulse)*a.nerve
        const running=Math.min(3.55,.81+.54*speed)*a.nerve
        if(d<near||(impulse>.04&&d<audible)||(speed>1.25&&d<running)){
          if(a.interval<=0||impulse>.04){
            a.interval=.105
            // Shelving, closed doors and party walls attenuate sound.
            const clear=nav.line(a.x,a.z,x,z,.023)
            if(clear||d<.75||d<Math.max(near,running,impulse>.04?audible:0)*.50)scare(a,feet,d)
          }
        }
      }
      if(a.state==='freeze'){
        a.aim=clamp(wrap(Math.atan2(dx,dz)-a.yaw),-.9,.9)
        if(a.elapsed>=a.duration&&!route(a,feet,true))wait(a,true)
      }else if(!a.path){
        if(a.elapsed>=a.nextSound){
          if(a.state==='groom')cue(a,'scratch')
          else if(a.state==='sniff'||a.state==='stand')cue(a,'sniff')
          a.nextSound=a.elapsed+.71+random(a)*1.13
        }
        if(a.elapsed>=a.duration&&!route(a,feet,false))wait(a,false)
      }
      // Bound the maximum translation per sweep below the nav-cell width.
      for(let left=dt;left>1e-7;left-=1/60)step(a,Math.min(left,1/60),feet)
      if((a.state==='stand'||a.state==='groom')&&!nav.canStand(a.x,a.z))
        enter(a,'sniff',.78+random(a))
      const motion=a.state
      const alert=motion==='freeze'
      const scan=a.path||alert?0:.19*Math.sin(a.age*2.17+a.phase)+.1*Math.sin(a.age*4.01)
      a.head+=(a.aim+scan-a.head)*ease(alert?24:9,dt)
      a.stand=+(motion==='stand')
      a.groom=+(motion==='groom')
      a.freeze=+alert
    }
  }
  return {rats,nav,update}
}
