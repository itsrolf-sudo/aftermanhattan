// Run with Node 24. No browser, audio device or downloaded assets needed.
import assert from 'node:assert/strict'
import {diveAudio} from '../dist/dive-audio.js'
import {waterBank} from '../dist/water-audio.js'
import {districtBank} from '../dist/district-audio.js'
import {foleyBank} from '../dist/foley.js'

const sounds=new Map()
let bytes=0
const ctx={createBuffer(channels,n,hz){
  assert.equal(channels,1)
  const data=new Float32Array(n)
  bytes+=data.byteLength
  return {sampleRate:hz,getChannelData(){return data}}
}}
const k={dive:{breath:0,vertical:0,speed:0},waterField:{pillars:[[7,3,.3],[-70,0,.2]]}}
const clips={...waterBank.clips,...districtBank.clips,...foleyBank.clips}
const events=[],beds={}
const api={
  k,
  play(id,position,options){
    assert(id in clips||sounds.has(id),id)
    events.push({id,position,...options})
  },
  bed(handle,id,position,options){
    assert(id in clips||sounds.has(id),id)
    assert(options.liquid&&options.gain>0&&options.rate>0)
    beds[handle]={...options}
  }
}
const layer=diveAudio(api,ctx,sounds)
assert(bytes<512*1024)
assert.equal(sounds.size,5)
diveAudio(api,ctx,sounds)
assert(bytes<512*1024,'rebinding duplicated the bank')
for(const {data,loopStart,loopEnd} of sounds.values()){
  const samples=data.getChannelData(0)
  assert(samples.every(s=>Math.abs(s)<.76))
  assert(samples.some(s=>Math.abs(s)>.73))
  if(loopEnd)assert(Math.abs(samples[Math.round(loopStart*data.sampleRate)]-samples.at(-1))<.05)
}
const frame={eye:{x:0,y:.22,z:0},t:0,dt:1/30,waterline:0,submerged:0}
function tick(line,n=1){
  frame.eye.y=-line;frame.waterline=line
  frame.submerged=line>0?1:0
  for(let i=0;i<n;i++){
    frame.t+=frame.dt
    layer.update(frame)
  }
}
const count=prefix=>events.filter(e=>e.id.startsWith(prefix)).length
tick(-.22,24)
for(let i=0;i<12;i++){tick(.023);tick(-.021)}
assert.equal(events.length,0,'crest triggered multiple transitions')
k.dive.vertical=-1.9;k.dive.speed=1.9
tick(.06,3);tick(.82,8)
assert.equal(count('wSplash'),1)
assert.equal(count('uAir'),1)
layer.step({side:1});layer.step({side:1})
tick(2.3,15);layer.step({side:-1})
const strokes=events.filter(e=>e.id.startsWith('wSwim'))
assert.equal(strokes.length,2)
assert(strokes.every(e=>e.liquid)&&strokes[0].pan*strokes[1].pan<0)
const fast=beds.wDeep
k.dive.vertical=0;k.dive.speed=0
tick(3.5,36)
assert(beds.wDeep.rate<fast.rate&&beds.wDeep.cutoff<fast.cutoff)
assert(beds.uPressure.gain>0)
k.dive.breath++
tick(4,129)
assert.equal(count('uAir'),2,'one sound per visible exhalation')
const remote=events.find(e=>e.position)
assert(remote?.liquid&&remote.position.x===7&&remote.position.z===3)
const vent={x:2.2,y:-4.5,z:1.4}
k.leaks=[{x:14,y:-4,z:0},vent]
tick(4,96)
assert(events.some(e=>e.id.startsWith('uAir')&&e.position===vent&&e.liquid))
tick(2,8)
k.dive.vertical=1.9
tick(.05,6)
for(let i=0;i<9;i++){tick(-.026);tick(.023)}
assert.equal(count('fInhale'),0)
tick(-.13,10)
assert.equal(count('wSplash'),2)
assert.equal(count('fInhale'),1)
assert.equal(count('wDrip'),1)
const total=events.length
frame.eye.x=25
tick(.15,3)
layer.reset()
k.dive.breath++
tick(-.2,8)
assert.equal(events.length,total,'camera cut or mute replayed an obsolete transition')
console.log('Wave hysteresis, submerged strokes, flow, exhalation sync, positional creaks, surfacing and resets passed.',bytes,'bytes of shared PCM.')
