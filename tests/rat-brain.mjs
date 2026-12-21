// Uses the same baked district and search as the live scene. Door sweeps
// and collisions with moving door panels are exercised in rat-routes.mjs.
import assert from 'node:assert/strict'
import {ratBrain} from '../dist/rat-brain.js'

const player=(x,z,y=1)=>({x,y,z})
const first=ratBrain({})
const dock=player(-4.8,4)
const starts=first.rats
assert(starts.length>=4)
assert.equal(new Set(starts.map(a=>a.seed)).size,starts.length)
assert.equal(new Set(starts.map(a=>a.duration)).size,starts.length)
for(const a of starts){
  assert(first.nav.clear(a.x,a.z,a.radius))
  assert(Number.isFinite(a.x+a.y+a.z+a.yaw+a.scale))
}
for(let i=0;i<360;i++)first.update(1/60,player(-8,10.64,17.689),1)
assert(starts.every(a=>!a.active&&a.age===0&&a.serial===0))
first.update(0,dock)
assert(starts[0].active)
assert(starts.every(a=>a.age===0&&a.serial===0))
assert(starts.some(a=>!a.active))
console.log(starts.length,'independent animals, sleeping and held-camera tests passed.')

// Observe the same escape from the landing at three different cadences.
for(const hz of [30,60,120]){
  const {rats,update,nav}=ratBrain({})
  const a=rats[0],states=[]
  let peak=0,frozen=0
  for(let i=0;i<hz*3;i++){
    update(1/hz,dock,i===hz?1:0)
    if(states.at(-1)!==a.state)states.push(a.state)
    peak=Math.max(peak,a.speed)
    if(a.freeze)frozen+=1/hz
    assert(nav.clear(a.x,a.z,a.radius))
  }
  assert.deepEqual(states,['sniff','freeze','flee','hide'])
  assert(frozen>=.11&&frozen<.35)
  assert(peak>1.5&&peak<2.65)
  assert(nav.hide(a.x,a.z))
}
console.log('Footstep, orientation, alarm and flight to cover passed at 30, 60 and 120 Hz.')

// Start each player near another animal's home range. Sample long enough
// to observe the return from hiding to autonomous foraging and grooming.
const modes=new Set(),sounds=new Set(),materials=new Set()
let checked=0,covered=0,runs=0,hidden=0
for(let i=0;i<starts.length;i++){
  const {rats,update,nav}=ratBrain({})
  const a=rats[i]
  const near=nav.nearest(a.x+.85*Math.sin(a.yaw),a.z+.85*Math.cos(a.yaw),.10,.53)||{x:a.x+.78,z:a.z}
  near.y=1
  const observer=player(a.x+5,a.z+3)
  let alarmed=false,escaped=false
  for(let frame=0;frame<1800;frame++){
    const dt=frame%6===0?.045:.031
    const x=a.x,z=a.z,yaw=a.yaw
    update(dt,frame<110?near:observer,frame===30?1:0)
    assert(Number.isFinite(a.x+a.y+a.z+a.head+a.speed+a.yaw))
    assert(Math.hypot(a.x-x,a.z-z)<=2.64*dt)
    assert(Math.abs(a.yaw-yaw)<=14.71*dt)
    assert(nav.clear(a.x,a.z,a.radius))
    assert.equal(a.material,nav.material(a.x,a.z))
    assert(Math.abs(a.y-nav.height(a.x,a.z))<.001)
    if(a.stand)assert(nav.canStand(a.x,a.z))
    materials.add(a.material);modes.add(a.state)
    if(a.cue)sounds.add(a.cue)
    if(a.freeze)alarmed=true
    if(a.state==='flee'&&alarmed&&!escaped){runs++;escaped=true}
    if(a.state==='hide'&&escaped){if(nav.hide(a.x,a.z))hidden++;escaped=false;alarmed=false}
    if(nav.cover(a.x,a.z)>.5)covered++
    checked++
  }
}
for(const name of ['walk','trot','stand','groom','sniff','freeze','flee','hide'])assert(modes.has(name),name)
for(const key of ['scratch','sniff','squeak'])assert(sounds.has(key),key)
assert(materials.has('wood')&&materials.has('tile'))
assert(runs>=starts.length*.9)
assert(hidden>=runs*.72)
assert(covered>checked*.53)
console.log({checked,covered,runs,hidden,states:[...modes],cues:[...sounds],materials:[...materials]})
