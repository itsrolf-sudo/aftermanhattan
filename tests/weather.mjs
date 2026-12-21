// Deterministic world-clock and mixer synchronization tests. No GPU or audio device.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {weatherSystem,bindWeather}=await import('../dist/storm.js')
const {weatherAudio}=await import('../dist/weather-audio.js')
const {volume}=await import('../dist/sky.js')
const {lightning}=await import('../dist/lightning.js')
const {rain}=await import('../dist/rain.js')
const eye=new T.Vector3(-4.8,2.68,4),feet=new T.Vector3(-4.8,1,4)
const k={floors:[{x:-4,y:1,z:4,dx:2,dz:1,type:'wood'}],walls:[],doors:[],halos:[],
  audioShelters:[{x:-10,y:4,z:-2,dx:1,dz:2}],cloudField:volume().image.data,scene:new T.Scene()}
const camera=new T.PerspectiveCamera()
camera.position.copy(eye)
const w=k.weather=weatherSystem(k),u={},sync=bindWeather(u,w)
const show=rain(k,camera),flash=lightning(k,camera)
const particles=k.scene.getObjectByName('Rain and rebound spray')
const bolt=k.scene.getObjectByName('Lightning channels')
const strikes=[]
const sound=weatherAudio({k,bed(){},play(id,point,opts){
  if(!id.startsWith('aThunder'))return
  assert.equal(w.strike,strikes.length+1)
  assert.equal(w.bolt.x,point.x)
  assert.equal(w.bolt.z,point.z)
  assert.equal(opts.elapsed,w.age)
  assert.ok(w.flash>0)
  strikes.push({id,point})
}})
function run(seconds,hold=false,listen=true){
  const dt=1/60
  for(let i=0;i<Math.round(seconds/dt);i++){
    const t=w.elapsed+dt
    const wind=w.advance(eye,t,dt,.55,hold)
    if(hold)continue
    show(t,dt,1);flash(t,dt,1);sync()
    assert.equal(u.ttFlash.value,w.flash)
    assert.equal(u.ttRain.value,w.rain)
    assert.equal(u.ttWet.value,w.wet)
    for(const value of [w.storm,w.rain,w.wet,w.puddles,w.runoff,wind,w.flash])
      assert.ok(value>=0&&value<=1)
    if(w.flash>.01){
      assert.ok(bolt.visible&&bolt.geometry.instanceCount>0)
      assert.ok(bolt.geometry.instanceCount<=768)
    }
    if(i%2===1&&listen){
      const f={t,dt:2*dt,eye,feet,wind,indoor:0,exposure:.53,altitude:0}
      sound.update(f)
      assert.equal(f.rain,w.rain)
    }
  }
}
run(1,true)
assert.equal(w.elapsed,0)
run(13)
assert.equal(strikes.length,1)
assert.ok(w.storm>.8&&w.wet>.85)
assert.ok(particles.visible)
const d=w.cover.image.data
const height=(x,z)=>d[(z+108)*8*512+(x+32)*8]
assert.equal(height(-10,-2),4)
assert.equal(height(-4,4),1)
assert.equal(height(0,1),0)
w.mode=1
run(39)
assert.ok(w.rain>.35&&w.rain<.65)
assert.equal(strikes.length,1)
w.mode=2
run(12)
assert.ok(w.rain>.9&&w.puddles>.7)
assert.equal(strikes.length,2)
const wet=w.wet
w.mode=3
run(8)
assert.ok(!particles.visible&&!bolt.visible)
assert.ok(w.rain===0&&w.wet>.7&&w.wet<wet&&w.puddles>.35)
run(140)
assert.ok(w.puddles<.01&&w.wet<.06)
assert.equal(strikes.length,2)
w.mode=2
run(7,false,false)
run(1)
assert.equal(w.strike,3)
assert.equal(strikes.length,2,'An old thunderclap replayed after unmuting')
console.log('Weather controls, shared rainfall, lightning, delayed drying, shelter map and mute recovery passed.')

// The motion of every cloud layer comes from one integral. Look cuts and
// changing direction partway through a weather transition must not reset it.
const states=['cloud','growth','fog','rain','storm','wind','wet','runoff','puddles','daylight']
const views=[[-4.8,2.68,4],[-8.395,19.369,10.64],[-13.045,2.68,-5.48]]
const climates=[0,.785,.995,.04,.24,.51,.805,.59]
const meter=particles.material.uniforms
for(let timeMode=0;timeMode<=4;timeMode++){
  const sky=k.weather=weatherSystem(k)
  sky.timeMode=timeMode
  const uniforms={},apply=bindWeather(uniforms,sky)
  const targets=['ttCloud','ttGrowth','ttFog','ttShear'].map(name=>uniforms[name])
  const dt=1/30
  for(const mode of [0,7,4,1,5,6,3,2]){
    sky.mode=mode
    const before=sky.strike
    for(let i=0;i<300;i++){
      camera.position.fromArray(views[Math.floor(i/100)])
      const shear=sky.shear,cloud=sky.cloud,growth=sky.growth,fog=sky.fog,wind=sky.wind
      sky.advance(camera.position,sky.elapsed+dt,dt,.55)
      apply()
      // Values update in place. Draw code may keep references to the wrappers.
      assert.equal(uniforms.ttCloud,targets[0])
      assert.equal(targets[0].value,sky.cloud)
      assert.equal(targets[1].value,sky.growth)
      assert.equal(targets[2].value,sky.fog)
      assert.equal(targets[3].value,sky.shear)
      for(const key of states)assert.ok(sky[key]>=0&&sky[key]<=1,key)
      assert.ok(sky.shear>shear+.439*dt&&sky.shear<shear+1.511*dt)
      assert.ok(Math.max(Math.abs(cloud-sky.cloud),Math.abs(growth-sky.growth),
        Math.abs(fog-sky.fog),Math.abs(wind-sky.wind))<.57*dt)
      for(let q=0;q<3;q++){
        show(sky.elapsed,dt,q);flash(sky.elapsed,dt,q)
        assert.equal(particles.visible,sky.rain>.006)
        if(!particles.visible)continue
        assert.equal(meter.strength.value,sky.rain)
        assert.equal(meter.overcast.value,sky.storm)
        assert.equal(meter.wind.value,sky.wind)
        assert.ok(particles.geometry.instanceCount<=16496)
      }
    }
    if(!mode)continue
    assert.ok(Math.abs(sky.cloud-climates[mode])<.032,'Cloud cover, mode '+mode)
    if(mode!==2)assert.equal(sky.strike,before,'Thunder in dry or rain-only mode')
    if(mode===2)assert.ok(sky.rain>.9&&sky.strike>before)
    if(mode>=3)assert.equal(sky.rain,0)
    if(mode===7)assert.ok(sky.fog>.94&&sky.wind<.24)
    if(mode===6)assert.ok(sky.growth<.26&&sky.storm>.67)
    if(mode===5)assert.ok(sky.growth>.7)
  }
  const frozen=[...states,'shear','age','strike','hour','elapsed']
  const snapshot=frozen.map(key=>sky[key])
  sky.advance(eye,sky.elapsed+1,1,.11,true)
  assert.deepEqual(frozen.map(key=>sky[key]),snapshot)
}
console.log('All eight regimes, five solar settings, camera cuts and three rain budgets passed.')

// Remove the moving shower field here to measure the regional pressure
// envelope separately. Check formation, persistence, clearing and cold fog.
function front(timeMode,dt){
  const sky=weatherSystem({...k,cloudField:null})
  sky.timeMode=timeMode
  const snapshots={}
  let last=0
  for(const t of [11,30,56,82,116,175,212]){
    const count=Math.round((t-last)/dt)
    for(let i=0;i<count;i++)sky.advance(eye,sky.elapsed+dt,dt,.55)
    snapshots[t]={...sky}
    last=t
  }
  return snapshots
}
const day=front(2,1/60),night=front(4,1/60),slow=front(2,1/20)
assert.equal(day[11].strike,1)
assert.ok(day[30].rain>.78&&day[30].cloud>.94)
assert.ok(day[56].rain<.12&&day[56].cloud>.6)
assert.ok(night[82].fog>.62&&day[82].fog<.24&&night[82].wind<day[82].wind)
assert.ok(day[116].cloud<.06&&day[116].rain===0)
assert.ok(day[175].cloud>.61&&day[175].rain===0)
assert.ok(day[212].storm>.9&&day[212].rain>.78)
for(const t in day)for(const key of states)
  assert.ok(Math.abs(day[t][key]-slow[t][key])<.02,key+' changed with frame rate')
const skip=weatherSystem(k)
skip.mode=2
skip.advance(eye,10,10,.55)
assert.ok(skip.strike===1&&skip.rain>.9&&skip.age>5)
skip.mode=3
skip.advance(eye,20,10,.55)
assert.ok(skip.rain===0&&skip.wet>.65&&skip.puddles>.35&&skip.cloud<.063)
console.log('Weather fronts, nocturnal fog, independent clock rates and long seeks passed.')
