// Node 24+ and node-web-audio-api. No media downloads or output device.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {ratAudio,ratBank} from '../dist/rat-audio.js'
import {architecture} from '../dist/acoustics.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {mixer}=await import('../dist/sound-mixer.js')
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const ctx=new OfflineAudioContext(2,12000,48000)
const sounds=new Map()
const source={x:.9,y:1,z:-.5,speed:1.1,step:0,serial:0,cue:'',material:'wood'}
const k={ratSounds:[source]}
const shots=[]
const layer=ratAudio({k,play:(...a)=>shots.push(a)},ctx,sounds)
const frame={eye:{x:0,y:2.68,z:0},now:0}
function tick(dt=.3){frame.now+=dt;layer.update(frame)}
tick()
assert.equal(shots.length,0)
const waves=new Set()
let bytes=0
for(const {data,n} of sounds.values()){
  const a=data.getChannelData(0)
  assert.equal(a.length,n)
  assert.equal(Math.abs(a[0])+Math.abs(a[n-1]),0)
  const peak=Math.max(...a.map(Math.abs))
  assert(peak>.72&&peak<.74)
  waves.add(a[101]);bytes+=a.byteLength
}
assert.equal(waves.size,21)
assert(bytes<300000)
for(const surface of ['metal','wood','tile','concrete']){
  source.material=surface
  source.step++
  tick()
  assert(shots.at(-1)[0].startsWith('rat-'+surface))
  assert.equal(shots.at(-1)[1].x,.9)
}
for(const cue of ['sniff','scratch','squeak']){
  source.cue=cue
  source.serial++
  tick()
  assert(shots.at(-1)[0].startsWith('rat-'+cue))
}
assert.equal(shots.length,7)
source.x=22;source.step++;source.serial++;tick()
source.x=.9;tick()
layer.reset()
source.step++;source.serial++;tick()
source.active=false;source.step++;source.serial++;tick()
source.active=true;tick()
assert.equal(shots.length,7)
for(let j=0;j<60;j++){source.step++;tick(1/60)}
assert(shots.length>10&&shots.length<=23)
console.log(waves.size,'distinct cues,',bytes,'bytes. Distance, dormancy, mute reset and contact cadence passed.')

// Render the same alert on opposite sides of the player, then behind a
// cabinet. Keep the reverb return disconnected to isolate the direct ray.
async function energy(x,blocked){
  const audio=new OfflineAudioContext(2,12000,48000)
  const sounds=new Map()
  ratBank(audio,sounds)
  const mix=mixer(audio,{sounds},audio.destination,{wet:audio.createGain()},{
    eye:{x:0,y:0,z:0}},false)
  mix.bind(architecture({
    floors:[],doors:[],walls:blocked?[{x:x/2,y:0,z:0,dx:.24,dy:1.5,dz:1.3}]:[]
  }))
  assert(mix.play('rat-squeak1',{x,y:0,z:-.2},{gain:.017,range:6.9,ref:1.15}))
  const out=await audio.startRendering()
  const levels=[0,1].map(i=>out.getChannelData(i).reduce((s,u)=>s+u*u,0))
  mix.dispose()
  return levels
}
const left=await energy(-1.3,false),right=await energy(1.3,false),hidden=await energy(1.3,true)
assert(left[0]>left[1]&&right[1]>right[0])
assert(hidden[1]<.25*right[1]&&hidden[1]>0)
console.log('Stereo orientation and obstruction passed.',{left,right,hidden})
