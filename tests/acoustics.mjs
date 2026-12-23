// Node 24+. Exercise the live district, door pivots and occlusion with a paint stub.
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
const {architecture,roomAt}=await import('../dist/acoustics.js')
const {volume}=await import('../dist/sky.js')
const {weatherSystem}=await import('../dist/storm.js')
const {weatherAudio}=await import('../dist/weather-audio.js')
const k=createKit(new T.Scene())
district(k)
k.batch()
const map=architecture(k)
assert.ok(k.doors.length>=5)
for(const d of k.doors){
  const pos=d.root.position,s=Math.sin(d.angle),c=Math.cos(d.angle)
  const across=t=>({x:pos.x+c*d.w*.5+s*t,z:pos.z-s*d.w*.5+c*t,y:pos.y+1.48})
  const loss=angle=>{
    d.root.rotation.y=d.angle+angle
    return map.obstruction(across(1.36),across(-1.4))
  }
  const closed=loss(0),open=loss(Math.PI/2)
  assert.ok(closed>open+.75)
  assert.ok(d.glass?closed<1:closed>1)
  d.root.rotation.y=d.angle+d.t*Math.PI/2
}
const below={x:-14,y:1.5,z:-6},above={x:-14,y:22,z:-6}
assert.ok(map.obstruction(below,above)>.85)
assert.equal(roomAt(below),'bodega')
assert.equal(roomAt(above),'')
assert.equal(roomAt({...below,z:-15}),'apartment')
assert.equal(roomAt({x:12,y:2.5,z:-18}),'deli')
assert.equal(roomAt({x:15,y:3,z:-56}),'cafe')
assert.ok(map.exposure(below,0,1)<.2)
assert.ok(map.exposure(above,1,0)>.88)
assert.ok(k.audioShelters.length>15)
for(const s of k.audioShelters)assert.ok(map.exposure({...s,y:s.y-1},1,0)<.5)
console.log('Checked',k.doors.length,'doors, vertical obstruction, four rooms and',k.audioShelters.length,'shelters.')

// Accelerated weather soak using the renderer's exact seeded 64³ density field.
k.cloudField=volume().image.data
const beds=new Set(),shots=new Set()
const record=(id,pos,options)=>{
  if(pos)assert.ok(Number.isFinite(pos.x+pos.y+pos.z))
  assert.ok(options.gain>=0&&options.gain<1)
  return id
}
let drizzle=0,dry=0
for(const [x,y,z] of [[-8.8,2.67,-6],[-13.36,19.38,6]]){
  k.weather=weatherSystem(k)
  const weather=weatherAudio({k,play(...args){shots.add(record(...args))},
    bed(h,...args){beds.add(record(...args))}})
  for(let t=0;t<1800;t+=.125){
    const f={eye:{x,y,z},feet:{y:y-1.68},t,dt:.125,wind:.61,indoor:0,
      altitude:y>10?1:0,exposure:.72,room:''}
    f.wind=k.weather.advance(f.eye,t,f.dt,f.wind)
    weather.update(f)
    assert.equal(f.rain,k.weather.rain)
    if(f.rain>.18)drizzle++
    if(f.rain<.03)dry++
  }
}
for(const id of ['sTarp','sPaving','sGlass','sMetal','sDeck','sPond','aRain','aWind','aAir'])assert.ok(beds.has(id),id)
assert.ok(shots.has('aThunder')&&shots.has('aThunder2'))
assert.ok([...shots].some(id=>id.startsWith('wDrip')))
assert.ok(drizzle>0&&dry>drizzle*.65)
console.log('One simulated hour passed with rain on six surfaces, thunder, runoff and dry intervals.')

// Exercise browser media routing, autoplay rejection and cleanup without a
// live media device. The full decode and DSP test is in audio.mjs.
const {library}=await import('../dist/sound-mixer.js')
const {weatherBank}=await import('../dist/weather-bank.js')
const stream=weatherBank.find(b=>b.stream)
let reject=false,downloads=0,attached=false,playing=false
global.window={Audio:class{
  async play(){if(reject)throw Error('Blocked');playing=true}
  pause(){playing=false}
  removeAttribute(){}
  load(){}
}}
global.fetch=async url=>{
  assert.equal(url,stream.url)
  downloads++
  return new Response('test')
}
const media={
  createMediaElementSource(){return {connect(){attached=true},disconnect(){attached=false}}},
  async decodeAudioData(){return {sampleRate:48000,length:1058400,numberOfChannels:0}}
}
for(reject of [false,true]){
  const assets=library(media,[stream])
  assets.startStream({})
  await new Promise(resolve=>setImmediate(resolve))
  await assets.ready()
  assert.equal(assets.errors.length,0)
  assert.equal(downloads,+reject)
  assert.equal(assets.sounds.has('aAir'),reject)
  assert.equal(playing,!reject)
  assert.equal(attached,!reject)
  assets.dispose()
  assert.ok(!playing&&!attached)
}
console.log('Wind stream routing, forced decode fallback and disposal passed.')

// Overlapping downloads may complete together. Decode only two at a
// time, release slots after errors and skip queued work on teardown.
{
  const banks=Array.from({length:9},(_,i)=>({url:String(i),clips:{['cue'+i]:[0,.1]}}))
  global.fetch=async url=>({arrayBuffer:async()=>Number(url)})
  let busy=0,peak=0,calls=0
  const decoder={async decodeAudioData(i){
    calls++
    peak=Math.max(peak,++busy)
    await new Promise(resolve=>setImmediate(resolve))
    busy--
    if(i===2)throw Error('Expected test decode failure')
    return {length:4800,sampleRate:48000}
  }}
  const clips=library(decoder,banks)
  await clips.ready()
  assert.equal(peak,2)
  assert.equal(busy,0)
  assert.equal(calls,banks.length)
  assert.deepEqual(clips.errors,['2'])
  assert.equal(clips.sounds.size,8)
  clips.dispose()
  calls=0
  const cancelled=library(decoder,banks)
  await new Promise(resolve=>setImmediate(resolve))
  cancelled.dispose()
  await cancelled.ready()
  assert.equal(calls,2)
  assert.equal(cancelled.sounds.size,0)
  assert.equal(busy,0)
}
