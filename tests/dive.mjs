// Node 24+. Run the live controller against real support surfaces.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {player}=await import('../dist/player.js')
const {docks}=await import('../dist/docks.js')
const {levelAt}=await import('../dist/water.js')
const {SURFACE}=await import('../dist/dive.js')
function rig(k=createKit(new T.Scene()),hz=60,mode=3){
  const sounds=[],pad={x:0,y:0}
  const p=player(k,{step(type,d){sounds.push({type,...d})},effect(){}},pad)
  const dt=1/hz
  let time=0
  p.setView(5)
  p.lens.setMode(mode,true)
  p.look(p.yaw,p.pitch)
  assert.ok(p.swimming&&k.dive.swimming&&p.feet.y===SURFACE)
  function run(seconds,inspect){
    for(let n=0;n<Math.round(seconds*hz);n++){
      const y=p.eye.y
      time+=dt
      p.update(time,dt)
      for(const tick of k.dynamic)tick(time,dt,.5,p.feet)
      if(p.swimming&&!p.climbing){
        assert.ok(Math.abs(y-p.eye.y)*hz<3.5,'Eye discontinuity '+[y,p.eye.y])
        assert.ok(p.eye.y>=-5.17)
        const depth=levelAt(p.feet.x,p.feet.z,time,.5)-p.eye.y
        assert.ok(Math.abs(Math.max(0,depth)-k.dive.depth)<1e-6)
        assert.ok(k.dive.speed>=0&&Number.isFinite(k.dive.vertical))
      }
      inspect?.()
    }
  }
  return {p,k,pad,run,sounds}
}

const results=[]
for(const hz of [20,60,144]){
  const {p,k,run,sounds}=rig(undefined,hz)
  p.keys.KeyC=true
  run(.1)
  assert.ok(k.dive.vertical<0&&k.dive.vertical> -1)
  run(1.5)
  assert.ok(k.dive.depth>1.5&&k.dive.depth<2.2)
  p.keys.KeyC=false
  const released=p.feet.y
  run(.2)
  assert.ok(p.feet.y<released-.1)
  run(2)
  assert.ok(k.dive.vertical>0&&k.dive.vertical<.08)
  assert.ok(p.feet.x> -2.14)
  p.look(0,.58)
  p.keys.KeyW=true
  const z=p.feet.z,y=p.feet.y
  run(1.5)
  assert.ok(p.feet.y<y-.76&&p.feet.z<z-1.4)
  results.push(p.feet.clone())
  p.keys.KeyW=false
  p.keys.ControlLeft=true
  run(5)
  assert.ok(k.dive.depth>4.9&&k.dive.vertical===0)
  p.keys.ControlLeft=false
  p.keys.Space=true
  p.jump()
  assert.ok(!p.climbing)
  run(5)
  assert.ok(p.swimming&&p.feet.y===SURFACE&&k.dive.vertical===0&&k.dive.depth===0)
  assert.ok(sounds.length>=8&&sounds.every(d=>d.type==='water'))
  p.setView(0)
  assert.ok(!p.swimming&&!k.dive.swimming&&!k.dive.speed&&!k.dive.depth)
}
assert.ok(results.every(v=>v.distanceTo(results[0])<.028))
console.log('Descent, stroke cadence, pitch, current, buoyancy and ascent agree at 20–144 Hz.')

for(const gamepad of [true,false]){
  const {p,k,run,pad}=rig(undefined,60,0)
  if(gamepad)pad.crouch=true
  else p.keys.Dive=true
  run(3)
  assert.ok(k.dive.depth>3.5&&p.roll===0&&p.pitch===0)
  pad.crouch=p.keys.Dive=false
  if(gamepad)pad.rise=true
  else p.keys.Rise=true
  run(4)
  assert.equal(p.feet.y,SURFACE)
}
console.log('Touch and controller holds work with camera motion disabled.')

// A solid hanging over the route, a foundation at the end, and a wreck
// underneath the channel test all three movement axes and escape paths.
{
  const k=createKit(new T.Scene())
  k.diveSolids=[
    {x:-2,y:-.8,z:-7,dx:1.6,dy:.8,dz:1},
    {x:-2,y:-3,z:-10,dx:3,dy:3,dz:.1},
    {x:-2,y:-5,z:-3.8,dx:1.7,dy:.8,dz:.97}
  ]
  const {p,run}=rig(k)
  p.keys.ControlRight=true
  run(5)
  assert.ok(p.eye.y> -4&&p.eye.y< -3.4)
  p.keys.ControlRight=false
  p.keys.KeyW=true
  run(2)
  assert.ok(Math.abs(p.feet.z+7)<.45)
  p.keys.KeyW=false
  p.keys.Rise=true
  run(2.5,()=>assert.ok(p.eye.y< -1.73))
  assert.ok(p.eye.y> -2.1)
  p.keys.KeyW=true
  run(4)
  assert.ok(p.feet.z> -9.64&&p.feet.z< -9.6&&p.feet.y===SURFACE)
}
console.log('Swam over a wreck, below a ceiling and along a foundation without lens penetration.')

{
  const k=createKit(new T.Scene())
  k.floor(-2.15,1,-6,2.4,1.8,'wood')
  k.ladder(-2.15,0,-4.5,-2.15,1,-5.57)
  const {p,run}=rig(k)
  assert.ok(p.nearby())
  p.keys.Dive=true
  run(1.6)
  p.keys.Dive=false
  p.use()
  p.jump()
  assert.ok(!p.nearby()&&!p.climbing)
  p.keys.Space=true
  run(3)
  p.keys.Space=false
  p.jump()
  assert.ok(p.climbing)
  run(4)
  assert.ok(!p.climbing&&!p.swimming&&p.feet.y===1)
}
console.log('No mid-water teleport to ladders. Surface climb restored.')

{
  const k=createKit(new T.Scene())
  docks(k)
  const {p,run}=rig(k)
  p.feet.set(.75,SURFACE,-25.5)
  p.keys.Dive=true
  run(3)
  p.keys.Dive=false
  p.keys.KeyD=true
  run(3.6)
  assert.ok(p.feet.x>5.67&&p.feet.x<6.5,p.feet.toArray())
  p.keys.KeyD=false
  p.keys.Space=true
  run(4,()=>assert.ok(p.eye.y<0))
  p.keys.KeyW=true
  run(4)
  assert.ok(p.feet.y===SURFACE&&p.feet.z< -27.4,p.feet.toArray())
}
console.log('Traversed the launch, rose against a float and swam clear of the pontoon.')

// Exercise the authored approaches and submerged collisions in world
// space, including rotated shop fronts and the real position of the cab.
{
  const {district}=await import('../dist/city.js')
  const k=createKit(new T.Scene())
  district(k)
  assert.ok(k.depths&&k.diveSolids.length>100)
  const p=player(k,{step(){},effect(){}})
  let time=0
  function run(sec){
    for(let i=0;i<60*sec;i++)p.update(time+=1/60,1/60)
  }
  const ladders=k.ladders.filter(l=>l.a.y===0)
  assert.equal(ladders.length,16)
  for(const l of ladders){
    p.setView(5)
    p.feet.set(l.a.x,SURFACE,l.a.z)
    p.keys.Dive=true;run(3);p.keys.Dive=false
    assert.ok(k.dive.depth>2)
    p.keys.Rise=true;run(4);p.keys.Rise=false
    assert.equal(p.nearby()?.l,l)
  }
  p.setView(5)
  p.keys.Dive=true;run(4);p.keys.Dive=false
  assert.ok(k.dive.depth>4.9)
  p.keys.KeyW=true;run(6);p.keys.KeyW=false
  assert.ok(p.feet.z< -8&&p.feet.z> -9.3,p.feet.toArray())
  p.setView(5)
  p.feet.set(0,SURFACE,10)
  p.look(p.yaw,p.pitch)
  p.keys.Dive=true;run(3.6);p.keys.Dive=false
  p.keys.KeyS=true;run(2.5);p.keys.KeyS=false;run(.5)
  assert.ok(p.feet.z>13.4)
  p.keys.Rise=true;run(4);p.keys.Rise=false
  p.keys.Dive=true;run(2);p.keys.Dive=false
  p.keys.KeyW=true;run(3);p.keys.KeyW=false
  assert.ok(p.feet.z<11.5,p.feet.toArray())
}
console.log('All 16 ladder approaches, the Canal start, the taxi and the Orchard House stairs passed.')
