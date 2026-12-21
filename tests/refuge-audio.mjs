// node tests/refuge-audio.mjs with the same offline device as tests/audio.mjs.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {roomAt,architecture,reflections} from '../dist/acoustics.js'
import {refugeAudio} from '../dist/refuge-audio.js'
import {plantBank} from '../dist/plant-audio.js'
import {passageBank} from '../dist/passage-bank.js'
import {weatherBank} from '../dist/weather-bank.js'
import {weatherAudio} from '../dist/weather-audio.js'
import {districtBank} from '../dist/district-audio.js'
import {waterBank} from '../dist/water-audio.js'
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const ctx=new OfflineAudioContext(2,48000,48000),sounds=new Map()
const r={lights:true,fire:true,pump:true,cooker:false}
const k={refuge:r,doors:[],audioShelters:[],weather:{rain:.9,runoff:.71,age:2,strike:0}}
const banks=[plantBank,passageBank,weatherBank,districtBank,waterBank].flat()
const shots=[],beds=new Map()
function check(id,pos,o,loop=false){
  assert(sounds.has(id)||banks.some(b=>loop?b.loops?.includes(id):b.clips[id]),id)
  if(pos)assert(Number.isFinite(pos.x+pos.y+pos.z))
  assert(o.gain>=0&&o.gain<1)
}
const api={k,bed(key,id,pos,o){check(id,pos,o,true);beds.set(key,id)},play(id,pos,o){check(id,pos,o);shots.push(id)}}
const layer=refugeAudio(api,ctx,sounds),weather=weatherAudio(api),ir=reflections(ctx,ctx.destination)
let bytes=0
for(const {data,loopStart,loopEnd} of sounds.values()){
  const a=data.getChannelData(0)
  bytes+=a.byteLength
  let peak=0
  for(const n of a)peak=Math.max(peak,Math.abs(n))
  assert(peak>.74&&peak<.76)
  if(loopEnd)assert(loopEnd>loopStart&&loopEnd<=data.duration)
}
assert(bytes>0&&bytes<800000)
const f={now:0,dt:.04,t:0,wind:.45,exposure:.09,altitude:0,submerged:0}
function run(x,y,z,room){
  f.eye={x,y,z};f.feet={x,y:y-1.62,z};f.room=roomAt(f.eye)
  assert.equal(f.room,room)
  f.indoor=room?1:0;f.t+=f.dt;f.now=f.t
  beds.clear();shots.length=0
  weather.update(f);layer.update(f);ir.update(f)
  if(room&&z>19){assert(!beds.has('membrane'));assert(!shots.some(s=>s.startsWith('wDrip')))}
}
const hall=()=>run(-6,3.28,23.58,'hall')
hall()
assert(beds.has('hearth')&&beds.has('glass0_-1')&&!beds.has('hob'))
assert(shots.some(s=>s.startsWith('rEmber')))
r.lights=r.fire=false;r.cooker=true
hall()
assert(!beds.has('hearth')&&!beds.has('ballast0')&&beds.has('hob'))
let serial=0
for(const kind of ['sit','sleep','fire','cooker','station','radio','switch','pump','medic','water']){
  r.sound={kind,x:-6,y:2.37,z:23,serial:++serial}
  const before=shots.length
  layer.update(f);assert(shots.length>before)
  const after=shots.length
  layer.update(f);assert.equal(shots.length,after)
}
run(1,7.2,23,'hall')
run(2,11.21,26,'quarters')
run(1,15.4,21,'quarters')
run(6,18.97,28,'headhouse')
run(-6.5,19.03,24,'')
assert(beds.has('cistern'))
r.pump=false
run(-6.5,19.03,24,'')
assert(!beds.has('cistern'))
run(0,3,18.8,'')
k.audioShelters.push({x:1.1,y:19.89,z:24.15,dx:2.7,dz:2.7})
run(1.2,19.03,24,'')
assert.equal(beds.get('canopy'),'sGlass')
assert(!beds.has('membrane'))
run(-14,2.6,-6,'bodega')
assert(!beds.has('landing'))
for(const y of [1.65,17.45]){
  const root={position:{x:-.7,y,z:19.17},rotation:{y:0}}
  const map=architecture({doors:[{root,w:1.4,h:2.46}],walls:[],floors:[]})
  const ray=()=>map.obstruction({x:0,y:y+1,z:18},{x:0,y:y+1,z:20})
  assert(ray()>1)
  root.rotation.y=Math.PI/2
  assert.equal(ray(),0)
}
const test=ctx.createBufferSource()
test.buffer=sounds.get('rHearth').data
test.connect(ir.wet);test.start()
const pcm=(await ctx.startRendering()).getChannelData(0)
assert(pcm.every(Number.isFinite)&&pcm.some(v=>Math.abs(v)>.0001))
console.log('Shelter transitions, occlusion, interaction cues, rain and rendered room tails passed.',bytes,'bytes of shared PCM.')
