import * as T from 'three'
const {smoothstep,clamp}=T.MathUtils
const V=T.Vector3
// Input and latch timing live on the simulation clock. Paused camera
// draws and reflection captures cannot repeat or advance an interaction.
export function manipulation(k,feet,eye,walls,floors,cue,channel){
  const p=k.pov={feet,eye,phone:0,open:false,page:0,tap:1,reach:null,wet:0,
    stride:0,stow:0,swim:0,stroke:0,pace:0,bob:0,mantle:null,swimming:false,yaw:0,swing:0,dip:0,reset,begin,
    tick,choose,gear,phoneToggle,blocked,finish}
  const phoneHint={text:'Next page'},carryHint={text:'Set down canteen'}
  const tmp=new V()
  function finish(){
    const a=p.reach
    if(a?.door){
      a.door.handle?.turn(0)
      a.door.delay=0
    }
    a?.item?.socket?.tap?.reset()
    p.reach=null
  }
  function reset(){
    finish()
    k.heldItem?.reset()
    p.phone=p.swim=p.stroke=p.wet=p.page=p.bob=p.pace=0
    p.swing=p.dip=p.stride=p.stow=0
    p.open=p.swimming=false;p.mantle=null;p.tap=1
  }
  function phoneToggle(){
    if(p.reach?.kind==='consume'||p.reach?.item?.socket?.taste)return
    if(!p.open&&p.reach&&p.reach.age<p.reach.contact+.15)return
    p.open=!p.open
    if(!p.open)p.tap=1
  }
  // Line test against the local spatial buckets. Account for a small
  // volume around the wrist without touching the player collider.
  const ray=new T.Ray(),box=new T.Box3(),hit=new V()
  function blocked(origin,to,pad){
    ray.origin.copy(origin);ray.direction.subVectors(to,origin)
    const d=ray.direction.length()
    ray.direction.multiplyScalar(1/(d||1))
    let limit=d
    // The finite reach segment is much smaller than the collision grid,
    // especially at a fitted counter or ladder. Reject disjoint boxes
    // before doing the same padded wrist ray test.
    const x0=Math.min(origin.x,to.x)-pad,x1=Math.max(origin.x,to.x)+pad
    const y0=Math.min(origin.y,to.y)-pad,y1=Math.max(origin.y,to.y)+pad
    const z0=Math.min(origin.z,to.z)-pad,z1=Math.max(origin.z,to.z)+pad
    // The diver's index already includes low walls, moving pontoons and
    // wrecks. The ladder volume is a broad torso stop around open rungs.
    const underwater=p.swimming&&channel&&origin.y+pad<.75&&to.y+pad<.75
    const candidates=(underwater?channel:walls)(origin.x,origin.z)
    for(const a of candidates){
      if(underwater&&a.ladder)continue
      if(a.x-a.dx>x1||a.x+a.dx<x0||a.z-a.dz>z1||a.z+a.dz<z0||
         a.y-a.dy>y1||a.y+a.dy<y0)continue
      box.min.set(a.x-a.dx-pad,a.y-a.dy-pad,a.z-a.dz-pad)
      box.max.set(a.x+a.dx+pad,a.y+a.dy+pad,a.z+a.dz+pad)
      if(ray.intersectBox(box,hit))limit=Math.min(limit,origin.distanceTo(hit))
    }
    return limit
  }
  function choose(action,score,aim){
    if(p.open)return phoneHint
    if(k.heldItem&&(!action||action.item||action.l?.a.y<0))return carryHint
    if(!k.handItems||k.heldItem)return action
    for(const o of k.handItems){
      const v=o.pos
      if(Math.abs(v.x-feet.x)>o.reach||Math.abs(v.z-feet.z)>o.reach||v.y-feet.y>2.1||v.y<feet.y+.03)continue
      const dist=Math.hypot(v.x-feet.x,v.z-feet.z),f=aim(v.x,v.y,v.z)
      if(dist>o.reach||f<.113)continue
      if(o.kind==='carry'&&dist>.76)continue
      const rank=dist*.45-f*9+.095
      if(rank>=score||blocked(eye,v,0)<eye.distanceTo(v)-.135)continue
      action={object:o,text:o.label(),point:v};score=rank
    }
    return action
  }
  function begin(item,door=null,place=null){
    finish()
    const kind=door?door.handle?.kind||'pull':place?'place':item.kind
    const side=door&&door.root.worldToLocal(tmp.copy(eye)).z<0?-1:1
    // Freeze the side of the leaf at engagement. The handle remains on
    // the same face as the door swings through the original sight line.
    const target=door?door.root.localToWorld(door.handle?.point(new V(),side)||new V(door.w-.14,1.11,side*.093)):
      place?place.clone().addScaledVector(T.Object3D.DEFAULT_UP,.106):item.pos.clone()
    const low=(kind==='consume'||kind==='carry'||kind==='place')&&target.y<feet.y+.59
    const a=p.reach={kind,side,age:0,item,door,target,place,engaged:false,start:k.refuge?.now||0,
      contact:kind==='consume'?.42:low?.467:.207,low,
      effort:kind==='lid'?.015:door?.011:item?.axis?.009:kind==='water'?.008:.004}
    if(kind==='carry'||place)a.restYaw=item.restYaw??item.mesh?.rotation.y??0
    if(door){
      // Freeze local +X for the duration of a grasp. A leaf can cross
      // the eye plane while it swings, reversing its projected axis.
      a.axisSign=Math.cos(door.root.rotation.y-p.yaw)<0?-1:1
    }
    if(k.refuge)k.refuge.reach=a
    if(door){
      door.goal=1-door.goal
      door.delay=.224
    }
  }
  // Find a dry patch of support under the intended placement. Resolve the
  // full bottle footprint and vertical clearance, never drop it in midair.
  function placement(){
    const x=-Math.sin(p.yaw),z=-Math.cos(p.yaw)
    for(let r=.57;r>=.289;r-=.055){
      const a=feet.x+x*r,b=feet.z+z*r
      let top=-Infinity
      for(const f of floors(a,b))if(f.y<=feet.y+.25&&Math.abs(a-f.x)<f.dx-.043&&Math.abs(b-f.z)<f.dz-.043)top=Math.max(top,f.y)
      const nearby=walls(a,b)
      for(const f of nearby){
        const y=f.y+f.dy
        if(y>top&&y<feet.y+1.09&&Math.abs(a-f.x)<f.dx-.043&&Math.abs(b-f.z)<f.dz-.043)top=y
      }
      if(top<feet.y-.18||top<.16)continue
      if(nearby.some(f=>Math.abs(a-f.x)<f.dx+.043&&Math.abs(b-f.z)<f.dz+.043&&f.y-f.dy<top+.255&&f.y+f.dy>top+.001))continue
      tmp.set(a,top+.112,b)
      if(blocked(eye,tmp,.036)<eye.distanceTo(tmp)-.014)continue
      return new V(a,top,b)
    }
  }
  function gear(a){
    if(p.open){if(p.tap>.28&&p.phone>.67)p.tap=0;return true}
    if(a!==carryHint&&!a.object)return false
    if(p.reach&&p.reach.age<p.reach.contact+.065)return true
    if(a===carryHint){
      const spot=placement()
      if(spot)begin(k.heldItem,null,spot)
      else k.refuge?.report?.('Find a clear, dry surface')
    }else begin(a.object)
    return true
  }
  function engage(a){
    a.engaged=true
    if(a.door){cue(a.door,'handle');return}
    const i=a.item,r=k.refuge
    if(a.kind==='consume'){
      if(!k.survival.drain(i))finish()
      return
    }
    if(a.place)i.place(a.place)
    else {
      const result=i.callback()
      if(i.socket?.tap){
        a.filled=!!r?.pump
        if(a.filled&&k.survival){
          k.survival.cistern=Math.max(0,k.survival.cistern-1)
          k.survival.save()
        }
      }
      if(result)r?.report?.(result)
    }
    if(r){
      const pos=a.target
      r.sound={kind:i.kind,serial:r.sound.serial+1,x:pos.x,y:pos.y,z:pos.z}
    }
  }
  function tick(dt,yaw,bob,swimming,climb,mantle,velocity){
    const afloat=swimming&&!climb&&!mantle
    // Auto-stow cancels an in-flight page tap just like phoneToggle().
    // A stopped tap clock must never strand the right hand offscreen.
    if(swimming||climb||mantle){p.open=false;p.tap=1}
    // Arm inertia is independent of view steering. Bound impulses on
    // discontinuous turns and let them settle on the simulation clock.
    if((p.phone||k.heldItem)&&dt>0){
      const delta=yaw-p.yaw,rate=Math.atan2(Math.sin(delta),Math.cos(delta))/dt
      const side=velocity.x*Math.cos(yaw)-velocity.z*Math.sin(yaw)
      const spring=1-Math.exp(-dt*13)
      p.swing+=(clamp(.147*rate-.19*side,-1,1)-p.swing)*spring
      p.dip+=(clamp(-.25*velocity.y,-1,1)-p.dip)*spring
      const speed2=velocity.x*velocity.x+velocity.z*velocity.z
      p.stride+=(Math.min(1,Math.sqrt(speed2)*.24)-p.stride)*(1-Math.exp(-dt*10))
    }else if(dt>0)p.swing=p.dip=p.stride=0
    p.velocity=velocity
    p.mantle=mantle;p.yaw=yaw;p.bob=bob;p.swimming=afloat
    if(p.phone||p.open){
      p.phone=clamp(p.phone+dt*(p.open?2.95:-3.71),0,1)
      if(p.tap<.158&&p.tap+dt>=.158)p.page=(p.page+1)%3
      p.tap=Math.min(1,p.tap+dt)
    }
    // The field phone occupies the left hand. The right can lower
    // the canteen while it rises, then recover it as the phone leaves.
    // After a two-handed action lift it back from below the lens.
    if(k.heldItem){
      const busy=swimming||climb||mantle||p.swim||p.reach?.door
      if(busy)p.stow=1
      else if(p.open)p.stow=Math.min(1,p.stow+dt*4.9)
      else p.stow=Math.max(0,p.stow-dt*3.61)
    }else p.stow=0
    if(swimming||climb?.swim)p.wet=1
    else{
      p.wet=Math.max(0,p.wet-dt*.052)
      // Sample the same rain shelter field as footsteps. A roof stops
      // new drops, while water already on the skin evaporates gradually.
      const sky=k.weather
      if(sky?.rain>.01){
        const cover=sky.cover?.image?.data
        const i=Math.floor((eye.x+32)*8)+512*Math.floor((eye.z+108)*8)
        if(!cover||cover[i]<=eye.y+.11)
          p.wet+=Math.max(0,.71*sky.rain-p.wet)*(1-Math.exp(-dt*3))
      }
    }
    if(!afloat&&!p.swim&&!p.reach&&!mantle&&!climb)return
    // Scull on approach until the first catch. After contact the pose
    // solver transfers each wrist to its own rail or dry landing.
    const approach=mantle?.wet&&mantle.t<=0||climb?.swim&&!climb.down&&climb.time<climb.approach-.32
    p.swim=clamp(p.swim+dt*(afloat||approach?3.5:-3.65),0,1)
    if(p.swim>0){
      p.pace+=(Math.min(1,velocity.length()*.69)-p.pace)*(1-Math.exp(-dt*6))
      p.stroke=(p.stroke+dt*(.29+.46*p.pace))%1
    }
    const a=p.reach
    if(!a)return
    a.age+=dt
    if(!a.engaged&&a.age>=a.contact)engage(a)
    if(a!==p.reach||a.kind==='sleep')return
    if(a.kind==='consume'){
      const phase=a.age/a.item.duration
      if(!a.first&&phase>=.49){a.first=true;k.survival.swallow(a.item.type,.5)}
      if(!a.last&&phase>=.73){a.last=true;k.survival.swallow(a.item.type,.5)}
      if(!a.discarded&&phase>=.937){
        a.discarded=true
        k.discard?.(a,feet,yaw,floors,walls)
      }
      if(phase>=1)finish()
      return
    }
    if(k.survival&&!a.first){
      if(a.filled&&a.age>=1.59){
        a.first=true;k.survival.swallow('water')
      }else if(a.item?.socket?.taste&&a.item.serving&&a.age>=.88){
        a.first=true
        if(k.survival.drain(a.item.serving))k.survival.swallow('meal')
      }
    }
    if(a.door){
      const grip=smoothstep(a.age,.178,.304)*(1-smoothstep(a.age,.405,.561))
      a.door.handle?.turn(grip,a.side)
    }
    // All phases use the simulation clock. Cancelling a drink stows
    // the real cup before another action can claim the right hand.
    if(a.filled&&(swimming||climb||mantle||p.open)){finish();return}
    if(a.age>=(a.filled?2.35:a.item?.socket?.taste?1.53:1.02))finish()
  }
  return p
}
