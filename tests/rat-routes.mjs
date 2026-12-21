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
const {player}=await import('../dist/player.js')
const k=createKit(new T.Scene())
district(k)
k.batch()
const {ratRoutes}=await import('../dist/rat-routes.js')
const nav=ratRoutes(k)
for(const {x,z} of nav.starts){
  assert(nav.clear(x,z,.16))
  assert(Math.abs(nav.height(x,z)-1)<.05)
}
assert.equal(nav.material(-10.04,-4.4),'metal')
assert.equal(nav.material(-10.05,-13.4),'concrete')
assert.equal(nav.material(-11.5,-4.4),'tile')
assert.equal(nav.material(-8.5,-4.4),'wood')
assert(!nav.clear(0,-4.4))
assert(nav.clear(0,-33))
assert(nav.height(0,-33)>1.46&&nav.height(6,-33)>1.17)
const entrance=k.doors[0],x=-9,z=-4.4
assert(nav.line(x,z,-11.8,z))
entrance.root.rotation.y=entrance.angle
nav.update()
assert(!nav.line(x,z,-11.8,z))
assert(!nav.path(x,z,-11.8,z,.125,170))
// A 2 mm incursion near the middle of a swinging door must slide to
// the panel edge rather than snapping to a 5 cm grid centre.
{
  const r=.085,u=Math.cos(entrance.angle),v=-Math.sin(entrance.angle)
  const px=entrance.root.position.x+u*entrance.w*.5-v*(r+.046)
  const pz=entrance.root.position.z+v*entrance.w*.5+u*(r+.046)
  const p={x:px,z:pz}
  assert(!nav.clear(px,pz,r))
  nav.project(p,r)
  assert(nav.clear(p.x,p.z,r))
  assert(Math.hypot(p.x-px,p.z-pz)<.0022)
}
const tip={x:entrance.root.position.x,z}
nav.project(tip,.005)
assert(nav.clear(tip.x,z,.005))
entrance.root.rotation.y+=Math.PI/2
nav.update()
assert(nav.line(x,z,-11.8,z))
let paths=0,covered=0,under=0
for(const a of nav.starts){
  for(let i=0;i<36;i++){
    const x=a.x+Math.sin(i*2.399)*2.26,z=a.z+Math.cos(i*2.399)*2.26
    const result=nav.path(a.x,a.z,x,z,.124,170)
    if(!result)continue
    paths++
    let prev=a
    for(const b of result){
      assert(nav.line(prev.x,prev.z,b.x,b.z,.124))
      prev=b
    }
    assert.equal(prev.x,x);assert.equal(prev.z,z)
    if(nav.hide(x,z))covered++
    if(!nav.canStand(x,z))under++
  }
}
assert(paths>100&&covered>6&&under>0)
console.log('Rat cover, portals, thresholds, ramp and tail checks passed.',{paths,covered,under})

// Exercise the complete skin, tail, contact and limb pool with a real
// shop, dock, and player. Include a paused update and a vertical cut.
const {ratColony}=await import('../dist/rats.js')
const camera=new T.PerspectiveCamera(67,1.7,.055,650)
const animate=ratColony(k,camera),a=k.ratSounds[0]
const user=player(k,{step(){},effect(){}})
user.setView(0)
const pool=k.scene.children.filter(o=>o.name==='Norway rat')
assert.equal(pool.length,4)
camera.position.set(a.x,1.24,a.z-.43)
camera.lookAt(a.x,a.y+.05,a.z)
camera.updateMatrixWorld()
animate(0,user.feet,2)
assert(a.slot&&a.slot.level===2)
const still=a.age,rest=a.pose.nose.clone()
animate(0,user.feet,2)
assert(a.age===still&&a.pose.nose.equals(rest))
let tick=0,contacts=0
for(let i=0;i<480;i++){
  const q=Math.floor(i/160)
  camera.position.set(a.x+.2,1.17,a.z-.45);camera.lookAt(a.x,a.y+.05,a.z)
  camera.updateMatrixWorld()
  if(i===70)k.footNoise=1
  animate(1/60,user.feet,q)
  assert.equal(k.footNoise,0)
  assert(pool.filter(o=>o.visible).length<=q+2)
  assert(a.slot)
  a.slot.root.traverse(m=>{
    if(!m.geometry)return
    if(m.isSkinnedMesh){
      m.skeleton.update()
      assert(m.skeleton.boneMatrices.every(Number.isFinite))
      assert.equal(m.skeleton.bones.length,10)
    }else if(i%19===0)assert(m.geometry.attributes.position.array.every(Number.isFinite))
  })
  assert(Math.abs(a.pose.hip.distanceTo(a.pose.shoulder)-.1)<.016)
  if(a.step!==contacts)tick++
  contacts=a.step
}
assert(tick>=4)
user.setView(1)
animate(.016,user.feet,2)
assert(!pool.some(o=>o.visible))
console.log('Full rig, live pool, footstep counter, paused pose and rooftop dormancy passed.')
