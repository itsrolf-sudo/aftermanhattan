// Exercise actual wrist matrices through the spring lever handoff, then
// check a rotated bottle at transfer of ownership, in both directions.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,c,next){return next(name==='three'?three:name,c)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {manipulation}=await import('../dist/manipulation.js')
const {messKit,canteen}=await import('../dist/handling.js')
const k=createKit(new T.Scene())
const camera=new T.PerspectiveCamera(75,16/9,.055,650)
const V=T.Vector3,probe=new V(),previous=new V(),rotation=new T.Quaternion()
const pose=climbingBody(k,camera)
const rig=k.scene.getObjectByName('Ladder grip')
const skin=rig.children[0].children[2].getObjectByName('Carpus and digits')
const velocity=new V(),feet=new V(),eye=camera.position
const p=manipulation(k,feet,eye,()=>[],()=>[],()=>{})
const tap=messKit(k,-.11,1.04,-.56)
const item={pos:tap.lever.position,kind:'water',socket:{tap},callback(){}}
k.at(.14,1.14,-.56,1.36,()=>canteen(k,0,0,0))
const flask=k.handItems[0]
const shelf=flask.mesh.quaternion.clone()
const floor=flask.pos.clone().setY(flask.pos.y-.106)
k.refuge={pump:true,sound:{serial:0}}
let t=0
function tick(dt){
  p.tick(dt,0,0,false,null,null,velocity)
  pose(null,t+=dt,dt)
  rig.updateMatrixWorld(true)
}
for(const hz of [24,60,144]){
  const dt=1/hz
  camera.rotation.set(-.75,0,0,'YXZ')
  eye.set(0,1.68,0)
  p.begin(item)
  let peak=0,delta=0,samples=0
  while(p.reach){
    tick(dt)
    const age=p.reach?.age||0
    if(age<.31||age>.79)continue
    assert(rig.visible,'hand dropped between lever and cup')
    probe.setFromMatrixPosition(skin.matrixWorld)
    if(samples++){
      peak=Math.max(peak,previous.distanceTo(probe)/dt)
      delta=Math.max(delta,rotation.angleTo(skin.parent.quaternion)/dt)
    }
    previous.copy(probe)
    rotation.copy(skin.parent.quaternion)
  }
  assert(samples>9&&peak<3&&delta<16,'abrupt tap to cup handoff '+[peak,delta])
  let spin=0,error=0
  for(const placing of [false,true]){
    p.begin(flask,null,placing?floor:null)
    rotation.copy(flask.mesh.quaternion)
    while(p.reach){
      tick(dt)
      const m=flask.mesh
      spin=Math.max(spin,rotation.angleTo(m.quaternion)/dt)
      rotation.copy(m.quaternion)
      if(k.heldItem){
        probe.set(0,.085,-flask.radius-.014).applyMatrix4(skin.matrixWorld)
        error=Math.max(error,probe.distanceTo(m.position))
      }
    }
  }
  assert(spin<16&&error<.0001,'bottle wrist mismatch '+[spin,error])
  assert(flask.mesh.quaternion.angleTo(shelf)<1e-6)
  console.log(hz,'Hz, lever to cup peak speed',peak.toFixed(3),'m/s, canteen error',error.toFixed(6),'m')
}

// Inspect actual deformed vertices, including the sleeve seam, at the
// first 60 Hz drawing tick. The arm should still be below the frame.
k.weather={daylight:1,hour:12,rain:0}
const button={pos:new V(.05,1.17,-.51),kind:'switch',callback(){}}
for(const [fov,aspect] of [[67,16/9],[68,2.52],[79,9/16]]){
  camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix()
  for(const pitch of [0,-.42,-.75,-.9,-1,-1.36,-1.45]){
    camera.rotation.set(pitch,0,0,'YXZ')
    camera.updateMatrixWorld(true)
    for(const object of [button,flask,null]){
      p.reset()
      if(object)p.begin(object)
      else p.phoneToggle()
      tick(1/60)
      rig.traverseVisible(mesh=>{
        if(!mesh.isMesh)return
        for(let i=0;i<mesh.geometry.attributes.position.count;i++){
          mesh.getVertexPosition(i,probe).applyMatrix4(mesh.matrixWorld).project(camera)
          assert(Math.abs(probe.x)>=1||Math.abs(probe.y)>=1||Math.abs(probe.z)>=1,
            'arm entered on the first tick at pitch '+pitch)
        }
      })
    }
  }
}
console.log('63 offscreen wrist entries checked')

// Evaluate the same glove expansion as the vertex shader. The nearest
// pad should reach the glass on a tap without passing through the case.
const screen=rig.getObjectByName('Relay screen')
const toScreen=new T.Matrix4(),offset=new V()
for(const gloves of [false,true])for(const pitch of [-1.38,-.42,0,.65,1.35]){
  k.gloves=gloves
  p.reset()
  camera.rotation.set(pitch,0,0,'YXZ')
  p.phoneToggle()
  for(let j=0;j<24;j++)tick(1/60)
  p.tap=0
  let gap=Infinity
  for(let j=0;j<22;j++){
    tick(1/60)
    toScreen.copy(screen.matrixWorld).invert().multiply(skin.matrixWorld)
    const {position,normal,tailor,skinZone}=skin.geometry.attributes
    for(let i=0;i<position.count;i++){
      if(gloves&&skinZone.getX(i)>.5)continue
      probe.fromBufferAttribute(position,i)
      if(gloves)probe.addScaledVector(offset.fromBufferAttribute(normal,i),tailor.getZ(i)*.001)
      skin.applyBoneTransform(i,probe).applyMatrix4(toScreen)
      if(Math.abs(probe.x)<.036&&Math.abs(probe.y)<.073)gap=Math.min(gap,probe.z)
    }
  }
  assert(gap>=-.0001&&gap<.001,'screen clearance '+gap+' m at pitch '+pitch)
}
console.log('Phone screen contact within 1 mm at five camera angles with and without gloves')

// A carried canteen stays gripped as the left hand raises the phone.
// Hiding and retrieving the mesh must only happen below the frame.
p.reset()
camera.rotation.set(-.25,0,0,'YXZ')
p.begin(flask)
for(let i=0;i<72;i++)tick(1/60)
assert.equal(k.heldItem,flask)
for(const open of [true,false]){
  let samples=0
  p.phoneToggle()
  for(let i=0;i<30;i++){
    tick(1/60)
    if(!flask.mesh.visible)continue
    probe.set(0,.085,-flask.radius-.014).applyMatrix4(skin.matrixWorld)
    assert(probe.distanceTo(flask.mesh.position)<.0001,'stow lost grip')
    if(p.phone)samples++
  }
  assert.equal(flask.mesh.visible,!open)
  assert(samples>=9)
}
console.log('Canteen stow and retrieval with phone passed')

// A mantle, ladder or swim can interrupt a tap before the page changes.
// After landing the phone must not keep the other hand stowed.
for(const mode of ['swim','ladder','mantle']){
  const dt=1/60
  p.phoneToggle()
  for(let i=0;i<28;i++)tick(dt)
  const page=p.page
  p.gear(p.choose(null))
  assert.equal(p.tap,0)
  for(let i=0;i<42;i++)p.tick(dt,0,0,mode==='swim',mode==='ladder'?{}:null,mode==='mantle'?{}:null,velocity)
  for(let i=0;i<64;i++)tick(dt)
  assert.equal(p.page,page)
  assert(!p.open&&p.phone===0&&p.stow===0)
  assert.equal(k.heldItem,flask)
  assert(flask.mesh.visible)
}
console.log('Interrupted phone tap returned the canteen after swimming, climbing and vaulting')
