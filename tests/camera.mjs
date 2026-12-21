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
const {docks}=await import('../dist/docks.js')
const {Spring}=await import('../dist/body-camera.js')

function floor(){
  const k=createKit(new T.Scene())
  k.floor(0,1,0,50,50,'wood')
  return k
}
function setup(k,fps=60,mode=3,pad){
  let time=0
  const contacts=[]
  const p=player(k,{step(type,d){contacts.push({time,type,...d})},effect(){}},pad)
  p.look(p.yaw,p.pitch)
  p.feet.set(0,1,0)
  p.lens.setMode(mode,true)
  const dt=1/fps
  function step(){
    p.update(time+=dt,dt)
    for(const update of k.dynamic)update(time,dt,.6,p.feet)
    assert(Number.isFinite(p.eye.lengthSq()+p.lens.pitch+p.lens.yaw+p.roll))
    assert(Math.hypot(p.eye.x-p.feet.x,p.eye.z-p.feet.z)<.13)
  }
  return {p,step,contacts}
}
const flat=floor()
const span=a=>Math.max(...a)-Math.min(...a)
const samples=[]
for(const fps of [20,30,60,90,120,144]){
  const spring=new Spring()
  spring.v=-3.77
  for(let i=0;i<fps/2;i++)spring.tick(.31,17,1/fps)
  const {p,step,contacts}=setup(flat,fps)
  p.keys.KeyW=true
  const y=[],r=[]
  for(let i=0;i<fps*4;i++){
    step()
    if(i>fps){y.push(p.eye.y);r.push(p.roll)}
  }
  for(let i=0;i<contacts.length;i++){
    const d=contacts[i]
    assert.equal(d.side,i%2?1:-1)
    assert(Math.abs(-d.feet.z-(i+1)*(.718+.323*T.MathUtils.smoothstep(1.68,1.4,4.1)))<.024)
  }
  samples.push([p.feet.z,p.eye.y,span(y),span(r),spring.x,contacts.length])
}
for(const [i,tolerance] of [.012,.008,.005,.004,1e-10,0].entries()){
  assert(span(samples.map(a=>a[i]))<=tolerance,JSON.stringify(samples))
}
console.log('Travel, step distance, settle, shoulder roll and eye displacement agree at 20–144 Hz.')
const magnitude=[]
for(let mode=0;mode<5;mode++){
  const {p,step}=setup(flat,60,mode)
  const h=[],tilt=[]
  for(let i=0;i<420;i++){
    if(i===180)p.keys.KeyW=true
    step()
    if(i>240){h.push(p.eye.y);tilt.push(p.roll)}
  }
  magnitude.push(span(h))
  if(mode<=1){
    assert.equal(p.lens.blur,0);assert.equal(span(tilt),0)
    assert.equal(p.lens.yaw,p.yaw);assert.equal(p.lens.pitch,p.pitch)
  }
  if(mode===0)assert.equal(span(h),0)
  if(mode===3)assert(span(tilt)>.008&&span(tilt)<.05)
  p.look(-1.32,.89);step()
  assert(Math.abs(p.lens.yaw-1.32)<.035&&Math.abs(p.lens.pitch+.89)<.052)
  p.lens.setMode(0)
  let last=p.eye.y
  for(let i=0;i<90;i++){step();assert(Math.abs(p.eye.y-last)<.017);last=p.eye.y}
  assert(Math.abs(p.roll)<1e-8)
}
assert(magnitude.every((v,i)=>!i||v>magnitude[i-1]))
assert(magnitude[1]<magnitude[3]*.2)
console.log('Five intensity settings, smooth fade, immediate aim and disabled blur passed.')
{
  const {p,step}=setup(flat)
  const y=[]
  for(let i=0;i<600;i++){step();y.push(p.eye.y)}
  assert(span(y)>.004&&span(y)<.012)
  const motion=[]
  for(const sprint of [false,true]){
    p.keys.ShiftLeft=sprint;p.keys.KeyW=true
    const heights=[]
    for(let i=0;i<180;i++){step();if(i>60)heights.push(p.eye.y)}
    motion.push(span(heights))
  }
  assert(motion[1]>motion[0]*1.18)
  p.keys.KeyW=false;p.keys.KeyS=true
  for(let i=0;i<30;i++)step()
  assert(p.eye.z>p.feet.z-.12)
}
{
  const k=floor()
  k.wall(0,2.2,-2,5,4,.1)
  const pad={x:0,y:1,sprint:true}
  const {p,step,contacts}=setup(k,60,4,pad)
  for(let i=0;i<150;i++){step();assert(p.eye.z> -1.95+.122)}
  const hits=contacts.length
  pad.crouch=true
  for(let i=0;i<90;i++)step()
  assert(p.eye.y<2.12)
  assert.equal(contacts.length,hits)
}
console.log('Breathing, sprint, reversal, analog movement and wall clearance passed.')
{
  const k=floor()
  k.ramp(0,1,0,0,4.15,-4.96,1.5,'metal')
  k.floor(0,4.15,-6,2,2.08,'metal')
  const {p,step,contacts}=setup(k)
  p.keys.KeyW=true
  for(let n=0;n<480&&p.feet.z> -5.12;n++)step()
  assert(p.feet.z<=-5.12)
  const steps=contacts.filter(d=>d.feet.z>=-4.96)
  assert(steps.length>=17&&steps.length<=18)
  for(let i=1;i<steps.length;i++)assert(Math.abs(steps[i].feet.y-steps[i-1].feet.y-3.15/18)<.012)
}
console.log('One footfall per tread on the 18-step fire escape passed.')
{
  const k=createKit(new T.Scene())
  docks(k)
  const {p,step,contacts}=setup(k)
  p.feet.set(6.34,.526,-25.5)
  p.keys.KeyA=true
  let last=0,submerged=false,returned=false
  for(let i=0;i<720;i++){
    step()
    if(i>0)assert(Math.abs(p.eye.y-last)<.055,'Vertical jump at '+p.feet.toArray())
    last=p.eye.y
    if(p.swimming&&p.feet.x<.7){
      p.keys.KeyA=false;p.keys.KeyD=true;submerged=true
    }
    if(submerged&&p.feet.x>6.02){returned=true;break}
  }
  assert(returned&&!p.swimming,'Unable to exit at '+p.feet.toArray())
  assert(contacts.some(d=>d.type==='water'))
  assert(contacts.some(d=>d.type==='wet'&&d.depth>.2&&d.depth<1))
  assert(Math.abs(p.feet.y-k.pontoon.platform.y)<.02)
}
console.log('Moving pontoon, shallow water, swimming and walking back up the launch passed.')

// Running changes the lens projection only. Crouching, resting, riding a
// floating support and an accessibility setting cannot enlarge the view.
for(const fps of [20,30,60,90,120,144]){
  let reference
  for(const mode of [0,1,2,3,4]){
    const {p,step}=setup(flat,fps,mode)
    p.keys.KeyW=p.keys.ShiftLeft=true
    let last=0
    for(let i=0;i<fps*3;i++){
      if(i===fps)p.keys.ShiftLeft=false
      step()
      assert(Math.abs(p.lens.fov-last)<.154/fps)
      assert(p.lens.fov>=0&&p.lens.fov<.045)
      if(mode<2)assert.equal(p.lens.fov,0)
      if(i===fps-1&&mode===3)assert(p.lens.fov>.033&&p.lens.fov<=.034)
      last=p.lens.fov
    }
    assert.equal(last,0)
    if(!mode)reference=p.feet.clone()
    assert(reference.distanceTo(p.feet)<1e-9,'View setting changed the route')
    p.setView(1)
    assert.equal(p.lens.fov,0)
    assert.equal(p.roll,0)
  }
}
console.log('Sprint optics, five intensity settings, route parity and camera cuts passed.')

// Change direction under load, then release the controls. The difference
// between steering and the view should decay to resting posture without
// absorbing look input or altering the intended heading.
for(const fps of [20,30,60,90,120,144]){
  const {p,step}=setup(flat,fps)
  let peakRoll=0,peakPitch=0
  for(let i=0;i<5*fps;i++){
    const t=i/fps
    p.keys.KeyW=t<1.5
    p.keys.KeyD=t>=1.5&&t<2
    p.keys.KeyS=t>=2&&t<2.5
    p.keys.ShiftLeft=t<1.5
    p.keys.KeyC=t>=2.5&&t<3
    if(t>=.5&&t<1.5)p.look(-Math.PI/(2*fps),-.23/fps)
    step()
    const expected=Math.min(1,Math.max(0,(i+1)/fps-.5))
    assert(Math.abs(p.yaw-Math.PI*.5*expected)<1e-10)
    assert(Math.abs(p.pitch-.23*expected)<1e-10)
    assert(Math.abs(p.lens.yaw-p.yaw)<=.027001)
    peakRoll=Math.max(peakRoll,Math.abs(p.roll))
    peakPitch=Math.max(peakPitch,Math.abs(p.lens.pitch-p.pitch))
  }
  assert(peakRoll>.01&&peakRoll<=.039001)
  assert(peakPitch>.004&&peakPitch<=.046001)
  assert(Math.abs(p.roll)<.002&&Math.abs(p.lens.pitch-p.pitch)<.004)
  assert(Math.abs(p.lens.yaw-p.yaw)<.002&&p.lens.fov===0)
}
console.log('Moving corner, strafe, backstep, crouch and aim recovery passed.')

// Measure physical impact response in isolation on a long level lane.
function landing(drop,mode=3,wet=false){
  const k=wet?createKit(new T.Scene()):flat
  const {p,step,contacts}=setup(k,120,mode)
  p.feet.y+=drop
  let low=Infinity,under=0
  for(let i=0;i<420;i++){
    step()
    if(p.swimming||contacts.length)low=Math.min(low,p.eye.y)
    if(p.lens.immersion>0)under++
  }
  assert.equal(p.swimming,wet)
  if(!wet){
    assert.equal(contacts.length,1)
    assert(Math.abs(p.eye.y-2.672)<.012)
  }else assert(p.eye.y>.21&&p.eye.y<.45)
  return {low,under}
}
const small=landing(.45),large=landing(2.7)
assert(small.low>large.low+.026&&large.low>2.50)
const submerged=landing(1.4,3,true)
assert(submerged.under>8&&submerged.under<65)
for(const mode of [0,1])assert.equal(landing(1.4,mode,true).under,0)
console.log('Drop-height response, impact dip, resurfacing and motion-sensitive water entry passed.')
