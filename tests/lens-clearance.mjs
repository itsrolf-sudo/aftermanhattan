// Node 24+. Run the live controller against real support surfaces.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {player}=await import('../dist/player.js')
const {levelAt}=await import('../dist/water.js')
const R=.132
function lane(){
  const k=createKit(new T.Scene())
  k.floor(0,1,0,8,20)
  return k
}
function rig(k,fps=60,mode=4){
  const p=player(k,{effect(){},step(){}})
  p.lens.setMode(mode,true)
  p.look(p.yaw,p.pitch)
  p.feet.set(0,1,0)
  let time=0
  const dt=1/fps
  function tick(){
    p.update(time+=dt,dt)
    assert.ok(Number.isFinite(p.eye.lengthSq()))
    assert.ok(Math.hypot(p.eye.x-p.feet.x,p.eye.z-p.feet.z)<=.129001)
    if(p.feet.y<.1){
      const water=levelAt(p.feet.x,p.feet.z,time,.5)
      assert.ok(Math.abs(water-p.eye.y-p.lens.immersion)<1e-6)
    }
  }
  return {p,tick}
}

// A crouched player has less headroom than the diameter of the wide
// near plane. The viewport must stay below the soffit without an exit pop.
for(const fps of [20,60,144]){
  const k=lane(),bottom=2.177
  k.wall(0,bottom+.11,-1.55,2,.22,1.36)
  const {p,tick}=rig(k,fps)
  p.keys.KeyC=true
  p.look(0,-1.23)
  for(let i=0;i<fps;i++)tick()
  p.keys.KeyW=true
  let under=0
  for(let i=0;i<4*fps;i++){
    const previous=p.eye.y
    tick()
    if(Math.abs(p.eye.z+1.55)<=.68+R){
      assert.ok(p.eye.y+R<=bottom+1e-6)
      under++
    }
    assert.ok(Math.abs(previous-p.eye.y)<.59/fps,'Soffit discontinuity at '+p.feet.toArray())
  }
  assert.ok(under>fps&&p.feet.z< -3)
}
console.log('Crouch clearance and smooth soffit release passed at 20, 60 and 144 Hz.')

// Test a closing door, a failed swing and an approach along the leaf
// normal. The moving handle and closer project beyond the door itself.
{
  const k=lane()
  k.door(-.91,1,-.81,1.12,2.31,'store')
  const d=k.doors[0]
  const {p,tick}=rig(k)
  function check(){
    const a=d.root.rotation.y,dx=p.eye.x-d.root.position.x,dz=p.eye.z-d.root.position.z
    const x=T.MathUtils.clamp(dx*Math.cos(a)-dz*Math.sin(a),0,d.w)
    const distance=Math.hypot(dx-x*Math.cos(a),dz+x*Math.sin(a))
    assert.ok(distance>=R+.101-1e-6)
  }
  p.keys.KeyC=true;p.keys.KeyW=true
  for(let i=0;i<150;i++){tick();check()}
  p.keys.KeyW=false
  p.use()
  for(let i=0;i<75;i++){tick();check()}
  assert.equal(d.t,1)
  p.keys.KeyW=true
  for(let i=0;i<42;i++){tick();check()}
  p.keys.KeyW=false
  p.use()
  for(let i=0;i<100;i++){tick();check()}
  assert.equal(d.t,1,'The door should yield on player contact')
}
console.log('Hinged leaf, handle projection and interrupted swing passed.')

// Door and ladder distances are identical. Resolve only the near tie.
// Input arriving between the last draw and Interact still reaches the hint.
{
  const k=lane()
  k.door(-.9,1,-.98,1.04,2.2,'store')
  k.ladder(.98,1,0,.98,5.28,-.97)
  const {p,tick}=rig(k,60,0)
  tick()
  assert.equal(p.nearby()?.d,k.doors[0])
  p.look(Math.PI/2,0)
  assert.equal(p.nearby()?.l,k.ladders[0])
  p.look(-Math.PI/2,0)
  assert.equal(p.nearby()?.d,k.doors[0])
  const yaw=p.yaw,pitch=p.pitch
  p.look(NaN,Infinity);tick()
  assert.equal(p.lens.yaw,yaw)
  assert.equal(p.lens.pitch,pitch)
}
console.log('Close interaction scoring and direct aim passed.')

// A high fall drives the camera below the waterline. A recovery while
// the impact is still settling cannot abruptly lift the view out of it.
{
  const k=createKit(new T.Scene())
  k.floor(0,1,2,4,4)
  k.wall(0,.9,2,4,.2,4)
  const {p,tick}=rig(k,60,3)
  p.feet.set(0,5.28,-.34)
  let dipped=false,recovered=false
  for(let i=0;i<250;i++){
    const y=p.eye.y
    tick()
    if(dipped)assert.ok(Math.abs(p.eye.y-y)<.124,'A pull-up snapped the view')
    if(!dipped&&p.swimming&&p.lens.immersion>0){
      dipped=true
      assert.equal(p.nearby()?.text,'Climb onto dock')
      p.use()
    }
    assert.ok(p.eye.y>=-.34)
    if(dipped&&!p.swimming&&p.feet.y===1)recovered=true
  }
  assert.ok(dipped&&recovered)
}
console.log('Impact immersion and immediate water recovery passed.')

// Full-strength leaning at the first and last rungs, in both directions.
// Check actual clearance normal to the rung plane, not only arm length.
{
  const k=lane()
  k.floor(0,5.28,-1.45,1.5,2,'metal')
  k.wall(0,3.11,-.45,.77,4.19,.084)
  k.ladder(0,1,0,0,5.28,-.97)
  const {p,tick}=rig(k)
  tick()
  for(const down of [false,true]){
    p.use()
    assert.equal(p.climbing.down,down)
    let checked=0
    for(let i=0;i<360&&p.climbing;i++){
      const start=p.eye.clone()
      tick()
      assert.ok(p.eye.distanceTo(start)<.079)
      const a=p.climbing
      if(a&&p.eye.y<a.center.y+.12){
        assert.ok(a.center.clone().sub(p.eye).dot(a.front)>=R+.044)
        checked++
      }
    }
    assert.ok(!p.climbing&&checked>80)
  }
}
console.log('Bidirectional rung clearance and continuous ladder dismounts passed.')

// Swimming into a submerged pile or a sea ladder must stop the view
// before contact and keep a ladder available from that distance.
for(const ladder of [false,true]){
  const k=createKit(new T.Scene())
  if(ladder)k.ladder(0,0,-1,0,1,-2.07)
  else k.pilings=[[0,-1.324,.10]]
  const {p,tick}=rig(k)
  for(let i=0;i<110;i++)tick()
  p.keys.KeyW=true
  for(let i=0;i<160;i++){
    tick()
    assert.ok(p.eye.z>=-1.324+(ladder?.032:.1)+R)
  }
  assert.ok(p.feet.z<-.8)
  if(ladder)assert.equal(p.nearby()?.l,k.ladders[0])
}
console.log('Free swimming beside sea ladders and dock pilings passed.')
