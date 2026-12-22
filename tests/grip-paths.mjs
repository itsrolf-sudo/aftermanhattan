// Exercise the skinned wrist transforms against moving sockets in the
// actual district at three simulation rates. All distances are metres.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})}, {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {player}=await import('../dist/player.js')

const k=createKit(new T.Scene())
district(k)
k.weather={hour:12,daylight:1}
const p=player(k,{step(){},effect(){}})
const camera=new T.PerspectiveCamera(67,16/9,.055,650)
const body=climbingBody(k,camera)
const rig=k.scene.getObjectByName('Ladder grip')
const limbs=rig.children[0].children.slice(1)
const skins=limbs.map(o=>o.getObjectByName('Carpus and digits'))
const probe=new T.Vector3(),world=new T.Vector3()
const items=k.refuge.targets
const source=items.find(o=>o.socket?.tap),tap=source.socket.tap
const bowl=items.find(o=>o.socket?.taste)
const spoon=skins[1].parent.children.find(m=>m.isMesh&&m!==skins[1])
let t=18,dt=1/60
function tick(){
  k.refuge.now=t+=dt
  p.update(t,dt)
  for(const update of k.dynamic)update(t,dt,.6,p.feet)
  camera.position.copy(p.eye)
  camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
  body(p.climbing,t,dt)
  rig.updateMatrixWorld(true)
}
function face(item){
  p.setView(4)
  const a=-Math.PI/2+.262
  p.feet.set(item.pos.x+.72*Math.sin(a),1.65,item.pos.z+.72*Math.cos(a))
  p.look(p.yaw-a,p.pitch-Math.atan2(item.pos.y-3.27,.72))
  for(let i=0;i<.36/dt;i++)tick()
  assert.equal(p.nearby()?.item,item)
  p.use()
}
function rest(){
  assert(tap.cup.position.distanceTo(tap.base)<1e-6)
  assert(tap.cup.quaternion.angleTo(tap.rotation)<1e-6)
  assert(tap.lever.quaternion.angleTo(tap.rotation)<1e-6)
}
for(const hz of [24,60,144]){
  // A fresh ration for each independent IK playback. Removal of the
  // actual district geometry is covered by the survival test.
  k.survival.cistern=4
  k.survival.hydration=37
  bowl.serving={kind:'consume',type:'meal',id:'soup-'+hz,parts:[]}
  dt=1/hz
  let cupError=0,spoonError=0,samples=0
  k.gloves=hz===60
  k.refuge.pump=true
  face(source)
  const prev=tap.cup.position.clone()
  let lifted=false,flow=false
  while(k.pov.reach){
    tick()
    const age=k.pov.reach?.age||0
    const moving=tap.cup.position.distanceTo(tap.base)>.000001
    assert(prev.distanceTo(tap.cup.position)<4*dt,'cup jump')
    prev.copy(tap.cup.position)
    if(tap.jet.visible){flow=true;assert(!moving)}
    if(moving){
      assert(flow&&age>.8&&age<2.05)
      lifted=true
      probe.set(0,.085,-.055).applyMatrix4(skins[1].matrixWorld)
      cupError=Math.max(cupError,probe.distanceTo(tap.cup.position))
      samples++
    }
  }
  assert(lifted&&samples>hz)
  assert(k.survival.hydration>79&&k.survival.hydration<=80)
  assert(k.survival.cistern>=3&&k.survival.cistern<3.1)
  rest()
  face(source)
  for(let i=0;i<1.38/dt;i++)tick()
  assert(tap.cup.position.distanceTo(tap.base)>.22)
  p.phone();tick();rest()
  p.setView(4)
  k.survival.cistern=.05
  face(source)
  assert(!p.busy()&&!k.pov.reach)
  k.refuge.pump=false
  face(source)
  for(let i=0;i<1.35/dt;i++){
    tick()
    assert(!tap.jet.visible)
    assert(tap.cup.position.distanceTo(tap.base)<1e-6)
  }
  rest()
  face(bowl)
  let tasted=false
  while(k.pov.reach){
    tick()
    const age=k.pov.reach?.age||0
    if(age<.24||age>1.23)continue
    assert(spoon.visible)
    assert.equal(spoon.geometry.drawRange.count===Infinity,age<.851)
    const c=world.set(0,.133,0).applyMatrix4(spoon.matrixWorld)
    probe.set(0,.086,-.022).applyMatrix4(skins[1].matrixWorld)
    assert(c.distanceTo(probe)<1e-6,'stem moved')
    const tip=probe.setFromMatrixPosition(spoon.matrixWorld)
    if(age<.29||age>1.22)spoonError=Math.max(spoonError,tip.distanceTo(bowl.socket.pos))
    if(tip.distanceTo(p.eye)<.18)tasted=true
  }
  assert(tasted&&!spoon.visible)
  console.log(hz,'Hz, cup error',cupError.toFixed(5),'m, spoon to bowl',spoonError.toFixed(5),'m')
  assert(cupError<.002&&spoonError<.022)
}

// At both water exits the last sculling wrists should carry through to
// the first reach without popping to a default pose at the state boundary.
for(const hz of [24,60,144]){
  dt=1/hz
  for(const ladder of [true,false]){
    p.setView(5)
    const l=k.ladders[14]
    const yaw=ladder?Math.atan2(l.a.x-l.b.x,l.a.z-l.b.z):Math.PI
    if(ladder)p.feet.set(l.a.x,-1.27,l.a.z)
    else p.feet.set(-4.8,-1.27,-.47)
    p.look(p.yaw-yaw,p.pitch+.21)
    for(let i=0;i<.52/dt;i++)tick()
    if(ladder){assert(p.nearby()?.l===l);p.use()}
    else{assert.equal(p.nearby()?.text,'Climb onto dock');p.jump()}
    const joints=skins.map(o=>new T.Vector3().setFromMatrixPosition(o.matrixWorld))
    let peak=0,at=0,through=0
    for(let i=0;i<.8/dt;i++){
      tick()
      const a=p.climbing||k.pov.mantle
      assert(a&&rig.visible)
      for(let j=0;j<2;j++){
        probe.setFromMatrixPosition(skins[j].matrixWorld)
        const v=joints[j].distanceTo(probe)/dt
        if(v>peak){peak=v;at=i}
        joints[j].copy(probe)
        if(!ladder&&a.t>0&&a.t<a.duration*.55){
          const hand=skins[j]
          for(let m=0;m<hand.geometry.attributes.position.count;m+=3){
            hand.getVertexPosition(m,world).applyMatrix4(hand.matrixWorld)
            // Face of the starting dock, including its front beam.
            if(world.y>.74&&world.z>0)
              through=Math.max(through,Math.min(world.z,1-world.y))
          }
        }
      }
    }
    assert(through<.004,'Palm inside dock by '+through)
    assert(peak<5.5,'Abrupt wrist transfer')
    console.log(hz,ladder?'ladder':'dock',peak.toFixed(2),'m/s, peak at',at)
  }
}

// At the workshop drawer both the open and closed detents must line
// up with the palm, including when the player disables camera motion.
const drawer=k.handItems.find(i=>i.kind==='drawer')
const mark=drawer.pos.clone().setY(9.55).addScaledVector(drawer.normal,.51)
for(const hz of [24,60,144])for(const mode of [0,3]){
  dt=1/hz
  p.setView(4)
  p.lens.setMode(mode,true)
  p.feet.copy(mark)
  p.look(p.yaw-Math.atan2(drawer.normal.x,drawer.normal.z),p.pitch+1.05)
  for(let i=0;i<.3/dt;i++)tick()
  for(const action of ['Open','Close']){
    assert.equal(p.nearby()?.object,drawer)
    assert(drawer.label().startsWith(action))
    p.use()
    let contacts=0
    while(k.pov.reach){
      tick()
      const a=k.pov.reach
      if(!a||a.age<a.contact||a.age>.604)continue
      probe.set(0,.085,-drawer.radius-.014).applyMatrix4(skins[1].matrixWorld)
      assert(probe.distanceTo(drawer.pos)<.002,'Drawer slipped '+[hz,mode,a.age,probe.distanceTo(drawer.pos)])
      contacts++
    }
    assert(contacts>hz*.32&&!rig.visible)
  }
}
console.log('Drawer held through travel with motion on and off')
