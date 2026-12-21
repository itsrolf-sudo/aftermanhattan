// Exercise the real moving grips inside the built waterfront and shelter.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {salvage}=await import('../dist/salvage.js')
const {refuge}=await import('../dist/refuge.js')
const k=createKit(new T.Scene())
k.batch('Walks')
salvage(k)
k.batch('')
refuge(k)
k.batch()
const items=new Map(k.handItems.map(a=>[a.kind,a]))
const work=new T.Vector3(),ray=new T.Raycaster()
function tick(dt){
  for(const update of k.dynamic)update(1,dt,.1,work)
}
function matches(item,local){
  const {mesh,pos,normal,axis,radius}=item
  assert(item.point(work).distanceTo(pos)<1e-7)
  assert(mesh.localToWorld(work.copy(local)).distanceTo(pos)<1e-6)
  assert(Math.abs(axis.length()-1)<1e-6&&Math.abs(normal.dot(axis))<1e-6)
  ray.ray.origin.copy(pos).addScaledVector(normal,.09)
  ray.ray.direction.copy(normal).negate()
  const [hit]=ray.intersectObject(mesh)
  assert(hit&&Math.abs(hit.distance+radius-.09)<.0025,'grip surface missing '+item.kind)
}
for(const [kind,travel] of [['lid',.719],['drawer',.259],['cabinet',.473]]){
  const item=items.get(kind),{mesh,pos}=item
  const start=pos.clone(),grip=mesh.worldToLocal(start.clone())
  for(const hz of [30,60,120]){
    assert.match(item.label(),/^Open /)
    item.callback()
    tick(0)
    assert(pos.distanceTo(start)<1e-6)
    for(let i=0;i<hz/2;i++){
      tick(1/hz)
      matches(item,grip)
    }
    assert.match(item.label(),/^Close /)
    assert(Math.abs(pos.distanceTo(start)-travel)<.005,kind+' travel')
    item.callback()
    for(let i=0;i<hz/2;i++){
      tick(1/hz)
      matches(item,grip)
    }
    assert(pos.distanceTo(start)<1e-6)
  }
  console.log(kind,start.toArray(),'open and close passed')
}
const flask=items.get('carry'),home=flask.pos.clone()
matches(flask,new T.Vector3())
flask.callback()
assert.equal(k.heldItem,flask)
const at=new T.Vector3(-4,1.1,5)
flask.place(at)
assert.equal(k.heldItem,null)
assert(flask.pos.distanceTo(flask.mesh.position)<1e-7)
assert(Math.abs(new T.Box3().setFromObject(flask.mesh).min.y-at.y)<1e-6)
flask.callback()
flask.reset()
assert.equal(k.heldItem,null)
assert(flask.pos.distanceTo(home)<1e-6)
console.log('Canteen',home.toArray(),'pickup, release and reset passed')

// The hand rig stows the mesh while both hands are occupied, e.g. on
// ladders. A viewpoint change can release it before the next carry pose.
const {player}=await import('../dist/player.js')
const actor=player(k,{effect(){},step(){}})
actor.feet.set(2.29,1.65,22.27)
actor.eye.copy(actor.feet)
actor.eye.y+=1.68
actor.look(Math.PI/2+actor.yaw,.96+actor.pitch)
let time=0
function advance(frames){
  for(let i=0;i<frames;i++){
    time+=1/60
    actor.update(time,1/60)
  }
}
advance(1)
for(const release of ['place','reset']){
  assert.equal(actor.nearby()?.object,flask)
  actor.use()
  advance(12)
  assert.equal(k.heldItem,null,'do not grab before contact')
  advance(2)
  assert.equal(k.heldItem,flask)
  advance(50)
  flask.mesh.visible=false
  flask.mesh.position.copy(actor.eye)
  flask.mesh.rotation.set(.5,.2,.3)
  if(release==='place'){
    assert.equal(actor.nearby()?.text,'Set down canteen')
    actor.use()
    advance(65)
    assert(Math.abs(flask.pos.y-home.y)<.01,'placed on table')
  }else{
    actor.setView(0)
    assert(flask.pos.distanceTo(home)<1e-6)
  }
  assert.equal(k.heldItem,null)
  assert(flask.mesh.visible,'canteen still hidden after '+release)
  matches(flask,new T.Vector3())
}
console.log('Stowed canteen restored after placement and viewpoint switch')

// A floor placement needs time to bend, unlike a counter-height grab.
k.floor(0,1,-75,4,4,'wood')
const low=player(k,{effect(){},step(){}})
low.feet.set(0,1,-75)
low.look(low.yaw,low.pitch+1.24)
function lower(frames){
  for(let i=0;i<frames;i++)low.update(time+=1/60,1/60)
}
lower(12)
const standing=low.eye.y
flask.callback()
low.use()
lower(14)
assert.equal(k.heldItem,flask)
lower(15)
assert.equal(k.heldItem,null)
assert(Math.abs(flask.pos.y-1.106)<.001)
assert(low.eye.y<standing-.5)
lower(42)
assert(Math.abs(low.eye.y-standing)<.04)
assert.equal(low.nearby()?.object,flask)
low.use()
lower(32)
assert.equal(k.heldItem,flask)
console.log('Low placement, knee bend and recovery passed')
