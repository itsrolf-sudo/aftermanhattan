// Run under Node 24+. Exercise the same colliders, door pivots, and controller
// used at runtime. Stub the browser's 2D paint API so the test needs no GPU.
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
const events=[]
let time=0
const snd={
  effect(name,point,detail){events.push({name,point,detail,time})},
  step(surface,detail){events.push({surface,detail,time})}
}
function tick(p,dt=1/120){time+=dt;p.update(time,dt)}
function run(p,duration){for(let i=0;i<Math.round(duration*120);i++)tick(p)}
function lane(kind='wood',end=-10){
  const k=createKit(new T.Scene())
  k.floor(0,1,(4+end)/2,4,4-end,kind)
  return k
}
function enter(k,x=0,z=0){
  const p=player(k,snd)
  p.look(p.yaw,p.pitch)
  p.feet.set(x,1,z)
  run(p,.05)
  events.length=0
  return p
}
for(const fps of [20,30,60,90,144]){
  const p=enter(lane())
  p.jump()
  let apex=0,eye=Infinity
  for(let i=0;i<fps;i++){
    tick(p,1/fps)
    apex=Math.max(apex,p.feet.y-1)
    eye=Math.min(eye,p.eye.y)
  }
  assert.ok(apex>.69&&apex<.71)
  assert.equal(p.feet.y,1)
  assert.ok(eye>2.59&&eye<2.63)
  assert.equal(events.filter(e=>e.detail?.impact).length,1)
}
console.log('Jump apex, impact and recovery consistent from 20 to 144 Hz.')
{
  const p=enter(lane('metal',-.31))
  p.keys.KeyW=true;run(p,.32)
  assert.ok(p.feet.y<1)
  p.jump();run(p,.18)
  assert.ok(p.feet.y>1.47)
  assert.equal(events.filter(e=>e.name==='jump').length,1)
}
{
  const p=enter(lane())
  p.jump();run(p,.56);p.jump();run(p,.22)
  assert.equal(events.filter(e=>e.name==='jump').length,2)
  assert.ok(p.feet.y>1.42)
}
{
  const k=lane()
  k.wall(0,2.45,-1,4,.18,1)
  const p=enter(k)
  p.keys.KeyC=true;p.keys.KeyW=true
  run(p,1.1)
  p.keys.KeyC=false
  run(p,.39)
  assert.ok(p.eye.y<2.12)
  run(p,.95)
  assert.ok(p.eye.y>2.65&&p.feet.z< -2)
}
console.log('Late and buffered jumps, headroom and crouch recovery passed.')
{
  const k=lane()
  k.wall(0,1.33,-.81,.84,.66,.8)
  const p=enter(k)
  p.keys.KeyW=true;p.jump()
  assert.equal(events.at(-1).detail.pull,true)
  p.keys.KeyW=false;run(p,.8)
  assert.ok(Math.abs(p.feet.y-1.66)<.001)
  assert.equal(p.collide(...p.feet),false)
  p.keys.KeyC=true;p.keys.KeyW=true
  for(let i=0;i<300;i++){
    tick(p)
    assert.ok(!p.collide(...p.feet),'Caught on crate edge at '+p.feet.toArray())
  }
  assert.ok(p.feet.z< -2&&p.feet.y===1)
}
console.log('Mantling, planting on top of a crate and stepping down passed.')
for(const offset of [.085,1.06]){
  const k=lane('wet',0)
  k.wall(0,.9,2,4,.2,4)
  const p=enter(k,0,-2)
  run(p,1)
  assert.equal(p.swimming,true)
  p.feet.z=-offset
  tick(p)
  assert.equal(p.nearby()?.text,'Climb onto dock')
  p.jump()
  for(let i=0;i<3*60;i++){
    const before=p.eye.clone()
    tick(p,1/60)
    assert.ok(before.distanceTo(p.eye)<.101)
    assert.ok(!p.collide(...p.feet),'Pier underside at '+p.feet.toArray())
  }
  assert.ok(!p.swimming&&p.feet.y===1&&p.feet.z>.3)
}
console.log('Recovery from the water clears the dock at close and extended reach.')
const k=createKit(new T.Scene())
district(k)
const p=player(k,snd)
const camera=new T.PerspectiveCamera(),pose=climbingBody(k,camera)
const rig=k.scene.getObjectByName('Ladder grip'),limbs=rig.children[0].children.slice(1)
const joint=new T.Vector3()
let routes=0,hits=0,posed=0
for(const l of k.ladders){
  p.setView(0)
  p.feet.copy(l.b)
  run(p,.14)
  for(const down of [true,false]){
    events.length=0
    assert.equal(p.nearby()?.l,l)
    p.use()
    assert.equal(p.climbing.down,down)
    // The continuous 68-route endurance run reaches the .61 fatigue speed floor.
    const deadline=Math.max(20,p.climbing.duration/.61+.1)
    for(let i=0;i<60*deadline&&p.climbing;i++){
      const before=p.eye.clone()
      tick(p,1/60)
      const a=p.climbing
      assert.ok(before.distanceTo(p.eye)<.079,'Abrupt eye displacement at '+p.feet.toArray())
      assert.ok(!p.collide(...p.feet),'Blocked on ladder at '+p.feet.toArray())
      camera.position.copy(p.eye)
      camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
      pose(a)
      if(!rig.visible)continue
      rig.updateMatrixWorld(true)
      // Verify rendered mesh origins, including the mirrored hand and
      // the world-space rotation of the rear and swimming ladders.
      if(a.blend===1){
        for(const [side,limb] of limbs.entries()){
          const [hand,,,boot]=limb.children
          assert.ok(joint.setFromMatrixPosition(hand.matrixWorld).distanceTo(a.hands[side])<1e-5)
          assert.ok(joint.setFromMatrixPosition(boot.matrixWorld).distanceTo(a.boots[side])<1e-5)
          assert.equal(hand.layers.mask,2)
        }
        posed++
      }
      if(a.blend<.999)continue
      for(const hand of a.hands){
        if(hand.release>1e-9||hand.rail)continue
        const index=(hand.y-a.datum)/a.spacing
        assert.ok(Math.abs(index-Math.round(index))<1e-5)
        assert.ok(Math.abs(hand.clone().sub(a.center).dot(a.front))<1e-5)
        hits++
      }
    }
    assert.equal(p.climbing,null)
    assert.equal(rig.visible,false)
    assert.equal(p.swimming,down&&l.a.y===0)
    if(!p.swimming)assert.ok(p.feet.distanceTo(down?l.a:l.b)<.001)
    const rungs=events.filter(e=>e.detail?.ladder).map(e=>e.detail.rung)
    assert.ok(rungs.length>=6)
    for(let i=1;i<rungs.length;i++)assert.equal(rungs[i]-rungs[i-1],down?-1:1)
    routes++
  }
}
assert.equal(routes,68)
assert.ok(hits>4000&&posed>4000)
console.log(routes,'ladder traversals with continuous collision, grip and boot timing checks passed.')

// Validate contacts in device coordinates after all body, reflection
// and mirrored left-hand transforms, including extreme look angles.
p.setView(0)
k.weather={hour:12,daylight:1}
const phone=rig.getObjectByName('Lower East Side relay')
const inverse=new T.Matrix4(),combined=new T.Matrix4(),tap=new T.Vector3(0,-.056,.00539)
const [left,right]=limbs.map(o=>o.getObjectByName('Carpus and digits'))
p.phone()
run(p,.5)
const shellNormal=new T.Vector3()
for(const gloved of [true,false])for(const pitch of [-1.31,0,1.2]){
  k.gloves=gloved
  p.look(.74,p.pitch-pitch)
  p.use()
  run(p,.158)
  camera.position.copy(p.eye)
  camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
  pose(null,time)
  rig.updateMatrixWorld(true)
  assert(phone.visible)
  inverse.copy(phone.matrixWorld).invert()
  let closest=Infinity
  for(const skin of [left,right]){
    combined.multiplyMatrices(inverse,skin.matrixWorld)
    const {position,normal,skinZone,tailor}=skin.geometry.attributes
    assert.equal(skin.geometry.drawRange.count,gloved?skin.geometry.gloveCount:Infinity)
    assert.equal(skin.material.userData.gloves.value,+gloved)
    for(let i=0;i<position.count;i++){
      if(gloved&&skinZone.getX(i)>.5)continue
      joint.fromBufferAttribute(position,i)
      if(gloved)joint.addScaledVector(shellNormal.fromBufferAttribute(normal,i),.001*tailor.getZ(i))
      skin.applyBoneTransform(i,joint).applyMatrix4(combined)
      if(Math.abs(joint.x)>.036||Math.abs(joint.y)>.073)continue
      if(skin===left)assert(Math.abs(joint.z)>.005,'Supporting hand through screen')
      else closest=Math.min(closest,joint.distanceTo(tap))
    }
  }
  assert(closest<.003,'Touch missing display by '+closest)
  run(p,.4)
}
assert.equal(k.pov.page,0)
p.phone()
run(p,.5)
pose(null,time)
assert(!rig.visible)
console.log('Field phone grip, page taps, stowing and aim independence passed.')
