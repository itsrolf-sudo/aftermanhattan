// Sample wrist and elbow motion between contacts. Aim is the same as the
// render harness but the hand controller runs at the requested real rate.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
import replay from './hands.cjs'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const shape=anatomy(),grip=bindHand(shape,new T.MeshStandardMaterial())
const {position,normal,skinZone,skinIndex,skinWeight,tailor}=shape.attributes
const wrist=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3(),ball=new T.Vector3()
grip.gripCenter(ball,.028)
let compression=0,gap=0
// The optimized vertex shader relies on three nonzero slots at most and
// identity bind transforms, including the compact index buffer.
assert(grip.mesh.bindMatrix.equals(new T.Matrix4()))
assert(grip.mesh.bindMatrixInverse.equals(grip.mesh.bindMatrix))
for(let i=0;i<position.count;i++){
  assert(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)-1)<1e-6)
  assert.equal(skinWeight.getW(i),0)
}
for(const gloves of [0,1])for(let phase=0;phase<=20;phase++){
  const fingers=Array(5).fill(Infinity)
  grip.pose('knob',phase/20,.028,0,dir.set(0,-1,0))
  for(let i=0;i<position.count;i++){
    if(gloves&&skinZone.getX(i)>.5)continue
    v.fromBufferAttribute(position,i)
    if(gloves)v.addScaledVector(dir.fromBufferAttribute(normal,i),.001*tailor.getZ(i))
    const mm=grip.mesh.applyBoneTransform(i,v).distanceTo(ball)*1000-28
    compression=Math.max(compression,-mm)
    const j=skinWeight.getX(i)>.5?skinIndex.getX(i):skinIndex.getY(i)
    if(j>=3&&j<=15&&j%3===0)fingers[j/3-1]=Math.min(fingers[j/3-1],mm)
  }
  if(phase===20)gap=Math.max(gap,...fingers.map(Math.abs))
}
console.log('Spindle sphere, max compression and fingertip error (mm)',compression,gap)
assert(compression<2&&gap<2)
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},
  {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {player}=await import('../dist/player.js')
const {climbingBody}=await import('../dist/climb-body.js')
const k=createKit(new T.Scene()),camera=new T.PerspectiveCamera(67,16/9,.055,650)
district(k)
k.weather={hour:12,daylight:1}
const actor=player(k,{step(){},effect(){}}),pose=climbingBody(k,camera)
const rig=k.scene.getObjectByName('Ladder grip')
const right=rig.children[0].children[2],hand=right.getObjectByName('Carpus and digits')
const arm=hand.skeleton.bones[16],last=new T.Vector3(),rotation=new T.Quaternion()
const sleeve=right.getObjectByName('Storm sleeve')
let time=18
for(const hz of [24,60,144]){
  const dt=1/hz
  const tick=()=>{k.refuge.now=time;actor.update(time+=dt,dt)}
  const start=replay.scenarios(k,actor,T,true,tick)
  let sockets=0,bend=0,rate=0,speed=0,samples=0,lidElbow=-Infinity
  // Operate each hinged prop in both directions at every rate. The
  // reverse path starts at a different angle to the extended handle.
  for(const name of ['door','pull','close','lever','knob','crouch',
    'lid','lid','drawer','drawer','cabinet','cabinet']){
    start(name)
    let active=false
    for(let i=0;i<1.1*hz;i++){
      tick()
      for(const update of k.dynamic)update(time,dt,.6,actor.feet)
      camera.position.copy(actor.eye)
      camera.rotation.set(actor.lens.pitch,actor.lens.yaw,actor.roll,'YXZ')
      pose(actor.climbing,time,dt)
      rig.updateMatrixWorld(true)
      if(!rig.visible||!right.visible){active=false;continue}
      const a=k.pov.reach,q=arm.quaternion
      bend=Math.max(bend,Math.acos(T.MathUtils.clamp(1-2*(q.x*q.x+q.z*q.z),-1,1))*180/Math.PI)
      wrist.setFromMatrixPosition(hand.matrixWorld)
      if(active){
        rate=Math.max(rate,rotation.angleTo(hand.parent.quaternion)/dt)
        speed=Math.max(speed,last.distanceTo(wrist)/dt)
      }
      last.copy(wrist);rotation.copy(hand.parent.quaternion);active=true
      samples++
      if(name==='lid'&&a?.item&&a.item.pos.y>a.target.y){
        // Track the end of the sleeve in camera space. A raised elbow
        // passing close to the eye can obscure half the view on release.
        camera.updateMatrixWorld()
        sleeve.localToWorld(v.set(0,.278,0))
        lidElbow=Math.max(lidElbow,camera.worldToLocal(v).y)
      }
      if(a?.door&&a.age>=a.contact&&a.age<=.31){
        const h=a.door.handle
        a.door.root.localToWorld(h.point(dir,a.side))
        v.set(0,.085,-.014-h.r).applyMatrix4(hand.matrixWorld)
        assert(v.distanceTo(dir)<.002,'Socket drift at '+name+' '+hz+' Hz')
        sockets++
      }
    }
    assert(!rig.visible,'Rig at rest after '+name)
  }
  console.log({hz,samples,sockets,bend,rate,speed,lidElbow})
  assert(Number.isFinite(lidElbow)&&lidElbow<.07)
  assert(sockets>=hz*.4&&bend<75&&rate<24&&speed<8.4)
}
