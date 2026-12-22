// Dry travel must exercise neither the hand IK nor the rig's transform tree.
// Use the real controller, projection and hand palettes at both aspect ratios.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,next){return next(id==='three'?three:id,c)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import('../dist/kit.js')
const {player}=await import('../dist/player.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {paddleWake,levelAt}=await import('../dist/water.js')

let dry=0
for(const hz of [20,60,144])for(const portrait of [false,true]){
  const k=createKit(new T.Scene()),dt=1/hz
  k.floor(0,1,0,160,160,'wood')
  k.viewportHeight=portrait?920:720
  k.refuge={pump:true,lights:true,fire:false,cooker:false}
  k.weather={hour:16,rain:0,daylight:1}
  const camera=new T.PerspectiveCamera(portrait?79:67,portrait?9/16:16/9,.055,650)
  const rigPose=climbingBody(k,camera)
  const rig=k.scene.getObjectByName('Ladder grip')
  const p=player(k,{step(){},effect(){}})
  const skins=[]
  rig.traverse(m=>{if(m.isSkinnedMesh)skins.push(m)})
  assert.equal(skins.length,2)
  let t=0,updates=0,probes=0
  const test=k.pov.blocked
  k.pov.blocked=(...args)=>{probes++;return test(...args)}
  const branch=rig.children[0],update=branch.updateMatrixWorld
  branch.updateMatrixWorld=function(force){updates++;update.call(this,force)}
  function tick(){
    p.update(t+=dt,dt)
    camera.position.copy(p.eye)
    camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
    rigPose(p.climbing,t,dt)
    rig.updateMatrixWorld(true)
  }
  // Close the field phone looking straight down. The next pass must
  // not fall through to a resting pose or revive a hidden hand.
  p.look(0,p.pitch+1.49)
  p.phone()
  for(let j=0;j<hz;j++)tick()
  assert(rig.visible&&probes&&updates)
  p.use()
  for(let j=0;j<hz*.19;j++)tick()
  assert(rig.visible&&rig.children[0].children[2].visible)
  p.phone()
  for(let j=0;j<hz*.32;j++)tick()
  const frozen=skins.flatMap(m=>m.skeleton.bones.map(b=>b.matrixWorld.clone()))
  probes=updates=0
  for(let i=0;i<6*hz;i++){
    k.gloves=i%2===1
    k.weather.rain=i>3*hz?.86:0
    p.keys.KeyW=i>=hz
    p.keys.ShiftLeft=i>=2*hz&&i<4*hz
    p.keys.KeyC=i>=4*hz&&i<5*hz
    if(i===3*hz)p.jump()
    p.look(.41*dt,p.pitch+(i<2*hz?1.49:1.49*Math.cos(i*dt*3)))
    tick()
    assert(!rig.visible,'Arm visible during exploration')
    assert.equal(k.pov.stride,0)
    dry++
  }
  assert.equal(probes,0)
  assert.equal(updates,0)
  for(const m of skins)for(const b of m.skeleton.bones)assert(b.matrixWorld.equals(frozen.shift()))
  // Rain and glove state still belong to the next intentional action.
  k.gloves=true
  p.phone()
  for(let i=0;i<hz*.5;i++)tick()
  assert(rig.visible&&skins[0].material.userData.wet.value>.28)
  assert.equal(skins[0].material.userData.gloves.value,1)
  p.setView(0);tick()
  assert(!rig.visible)
}
console.log(dry,'dry frames, zero arm draws eligible, transform updates or hand clearance probes')

// One spatial cue per catch. Check a repeated frame, a fast second
// catch, a missed frame, a cut and a subsequent deep propulsion stroke.
const cues=[],k={waterField:{paddle:(...args)=>cues.push(args)}}
const wake=paddleWake(k),tmp=new T.Object3D(),noop={set(){},setMatrixAt(){}}
function stamp(i,t,y,load,cut=false){
  wake.hand(i,t,new T.Vector3(0,y+levelAt(0,0,t,.45),0),load)
  wake.draw(t,.45,cut,1,noop,noop,tmp,0)
}
stamp(0,0,.039,.1,true)
stamp(0,.05,-.04,.5)
stamp(0,.05,-.04,.5)
stamp(0,.09,-.12,.7)
stamp(0,.15,.02,.3)
stamp(0,.21,-.03,.5)
stamp(1,.7,-1,.27,true)
stamp(1,.75,-1.06,.71)
stamp(1,.82,-1.09,.82)
stamp(1,1.3,.03,.17)
stamp(1,1.4,-.06,.84,true)
assert.deepEqual(cues.map(a=>a[0]),[-1,1])
assert.equal(cues[0][2],0)
assert(cues[1][2]>1)
console.log('Left surface entry, right submerged pull and discontinuity checks passed')
