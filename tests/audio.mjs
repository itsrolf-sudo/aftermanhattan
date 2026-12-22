// Node 24+ with node-web-audio-api@2.3.0 (optional test dependency).
// npm install --no-save node-web-audio-api@2.3.0
// node tests/audio.mjs [tour.wav]   Runs without a sound card, browser, network or GPU.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import * as T from '../dist/three.module.min.js'

const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const dist=new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',dist).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})}, {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
global.fetch=async url=>{
  const file=new URL(url,dist)
  assert(file.href.startsWith(dist.href),file.href)
  return new Response(await readFile(file),{headers:{'content-type':'audio/mpeg'}})
}
const fps=60,hz=48000,duration=78
const context=new OfflineAudioContext(2,duration*hz,hz)
// Exercise the desktop HRTF budget even on a low-core CI runner.
Object.defineProperty(navigator,'hardwareConcurrency',{value:8})
// Resolve this lazy native getter before the offline worker borrows the context.
const listener=context.listener
// The application should see an unlocked device. Suspend/resume is solely for
// advancing the native audio clock through the simulation, one frame at a time.
const device=new Proxy(context,{get(target,key){
  if(key==='state')return 'running'
  if(key==='listener')return listener
  const value=target[key]
  return typeof value==='function'?value.bind(target):value
}})
global.window=Object.assign(new EventTarget(),{AudioContext:class{constructor(){return device}}})
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {water}=await import('../dist/water.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {volume}=await import('../dist/sky.js')
const {player}=await import('../dist/player.js')
const {sound}=await import('../dist/sound.js')
const {weatherSystem}=await import('../dist/storm.js')
const k=createKit(new T.Scene()),camera=new T.PerspectiveCamera(63,16/9,.055,650)
district(k)
const renderer={
  extensions:{has:()=>false},shadowMap:{},getRenderTarget(){},setRenderTarget(){},
  getClearColor(){},setClearColor(){},getClearAlpha(){return 1},getDrawingBufferSize(v){v.set(960,540)},render(){}
}
const river=water(k,renderer,camera,new T.Vector3(.392,.748,-.842).normalize())
k.batch()
k.cloudField=volume().image.data
k.weather=weatherSystem(k)
let seed=20260625
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
const snd=sound(),events={}
const p=player(k,{...snd,
  step(surface,...detail){events[surface]=(events[surface]||0)+1;snd.step(surface,...detail)},
  effect(name,...detail){events[name]=(events[name]||0)+1;snd.effect(name,...detail)}
})
const pose=climbingBody(k,camera)
const sections=new Map(),costs=[]
let tick=0,ticks,depth=0,voices=0,rain=0
function mark(name){
  console.log((tick/fps).toFixed(2),name)
  sections.set(name,tick/fps)
}
async function frame(){
  assert(tick<ticks.length,'Tour exceeds render duration')
  await ticks[tick++]
  const t=tick/fps,dt=1/fps
  assert(Math.abs(t-context.currentTime)<128/hz+.00001,'Audio clock drift')
  const baseWind=.51+.213*Math.sin(.43*t)+.14*Math.sin(.181*t)+.057*Math.sin(1.03*t)
  p.update(t,dt)
  camera.position.copy(p.eye)
  camera.position.y-=depth
  camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
  camera.updateMatrixWorld()
  const wind=k.weather.advance(camera.position,t,dt,baseWind)
  for(const fn of k.dynamic)fn(t,dt,wind,p.feet)
  pose(p.climbing,t,dt)
  river.update(t,dt,wind,p.feet)
  const before=performance.now()
  snd.update(camera,p.feet,t,dt,wind,p.indoor,p.swimming)
  costs.push(performance.now()-before)
  const stats=snd.stats()
  voices=Math.max(voices,stats.voices)
  rain=Math.max(rain,stats.rain)
  assert(stats.voices<=stats.limit,'Voice budget exceeded')
  await context.resume()
}
function turn(target){
  const angle=p.yaw-target
  p.look(T.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*.084,-.041,.041),0)
}
async function wait(seconds,yaw=p.yaw){
  for(let i=0;i<Math.round(seconds*fps);i++){turn(yaw);await frame()}
}
async function walk(x,z,run=false){
  p.keys.ShiftLeft=run
  for(let i=0;i<fps*6;i++){
    const dx=x-p.feet.x,dz=z-p.feet.z
    const f=Math.hypot(dx,dz)
    if(f<.074){p.motion.set(0,0);p.keys.ShiftLeft=false;return}
    const a=-Math.atan2(dx,-dz)
    turn(a)
    const v=Math.min(1,(run?1.55:5)*f)
    p.motion.set(-Math.sin(a-p.yaw)*v,Math.cos(a-p.yaw)*v)
    await frame()
  }
  throw Error('Cannot reach '+[x,z]+' at '+p.feet.toArray())
}
// Drive the live controller through the dock, fire escape, roof, shop and canal.
// Use the normal viewpoint shortcuts for the long distances.
async function tour(){
  mark('Dock')
  await wait(3.8,-.52)
  await wait(2.5,1.53)
  mark('Planks')
  await walk(-8.47,3.85)
  await walk(-8.43,-1.73)
  await wait(1,1.5)
  mark('Ladder')
  p.use()
  await wait(4,1.85)
  await walk(-8.35,-3.52)
  await walk(-8.35,-8.48,true)
  await walk(-8.35,-9.12)
  assert(p.feet.y>8)
  await wait(1,-1.63)
  mark('Rooftop')
  p.setView(1)
  await wait(4.8,-.8)
  await wait(1.85,1.53)
  await walk(-12.26,10.72)
  await walk(-12.26,6.57)
  await walk(-16,6.57)
  await wait(2.6,-.8)
  mark('Bodega')
  p.setView(2)
  await wait(3.8,-3.88)
  await walk(-13.52,-4.09)
  await walk(-13.91,-4.84)
  await walk(-17.966,-4.84)
  assert(p.indoor>.95)
  assert.equal(snd.stats().room,'bodega')
  await wait(2,3)
  await walk(-13.65,-4.84)
  await walk(-13,-4.09)
  await walk(-9.25,-4.09)
  await wait(.3,1.6)
  mark('Door')
  assert.equal(p.nearby()?.text,'Close door')
  p.use()
  await wait(1.5,1.6)
  await walk(-7.1,-4.09)
  mark('Canal')
  await wait(.91,-1.3)
  await walk(-3.5,-4.37)
  await wait(4,.41)
  assert(p.swimming)
  mark('Submerged')
  // Diagnostic tail outside the excerpt. Force the listener below the water.
  depth=1.2
  await wait(3)
  assert(snd.stats().submerged>.95)
  depth=0
  mark('Resurface')
  await wait(2)
  assert.equal(snd.stats().submerged,0)
  p.setView(0)
  snd.mute(true)
  await wait(1)
  mark('Muted')
  await walk(-8.47,3.85)
  await wait(.75)
  mark('Restored')
  snd.mute(false)
  await wait(.45)
  p.jump()
  await wait(1)
  p.keys.KeyC=true
  await walk(-8.46,2.85)
  p.keys.KeyC=false
  await wait(.26)
  // Also exercise the secondary surface library independently of the route.
  for(const surface of ['gravel','asphalt','concrete','wetConcrete','hardwood','glass','paper','plastic']){
    snd.step(surface,{feet:p.feet,yaw:p.yaw,speed:3.6})
    await wait(.25)
  }
  while(tick<ticks.length)await frame()
}
async function render(){
  snd.intro()
  snd.bind(k)
  assert.equal(typeof k.waterField.paddle,'function')
  await snd.ready()
  assert.equal(snd.stats().errors,0)
  assert(snd.stats().clips>0)
  snd.cue('confirm')
  snd.start()
  // All suspensions must be queued before startRendering in node-web-audio-api.
  ticks=Array.from({length:duration*fps-1},(_,i)=>context.suspend((i+1)/fps))
  // Allow the native worker to register all suspension requests.
  await new Promise(resolve=>setTimeout(resolve,100))
  const audio=context.startRendering()
  await tour()
  const recording=await audio
  const stats=snd.stats()
  costs.sort((a,b)=>a-b)
  const average=costs.reduce((a,b)=>a+b)/costs.length
  console.log('Sound update in ms per frame, excluding native audio processing and graphics.',
    {mean:average.toFixed(3),p95:costs[Math.floor(costs.length*.95)].toFixed(3)})
  console.log({events,voices,rain,stats})
  snd.dispose()
  assert.equal(k.waterField.paddle,null)
  for(const name of ['wood','metal','roof','tile','water','ladder','hinge','splash','jump','stance'])assert(events[name],name)
  assert(voices>0)
  assert(rain>.05,'Cloud-driven shower did not reach the listener')
  assert.equal(snd.stats().voices,0)
  assert.equal(snd.stats().clips,0)
  return recording
}
function measure(left,right){
  const spans=Array.from(sections),report=[]
  const db=x=>20*Math.log10(Math.max(1e-8,x))
  for(const [j,[name,t]] of spans.entries()){
    const a=Math.round(t*hz),b=Math.round((spans[j+1]?.[1]??duration)*hz)
    let peak=0,l=0,r=0,side=0
    for(let i=a;i<b;i++){
      const x=left[i],y=right[i]
      peak=Math.max(peak,Math.abs(x),Math.abs(y))
      l+=x*x;r+=y*y;side+=(x-y)**2
    }
    const rms=db(Math.sqrt((l+r)/2/(b-a))),crest=db(peak)-rms
    report.push({name,start:t.toFixed(2),peak:db(peak).toFixed(1),rms:rms.toFixed(1),crest:crest.toFixed(1)})
    assert(peak<1,'Clipping or non-finite sample in '+name)
    if(name==='Muted')assert(peak<.0001,'Leaking while muted')
    else {
      assert(Math.min(l,r)/(b-a)>1e-7,'Silent output in '+name)
      assert(side/(l+r)>.0001,'No stereo separation in '+name)
      assert(crest>4,'No dynamics in '+name)
    }
  }
  console.table(report)
  // Compare high-frequency content after the immersion and resurfacing
  // fades have settled. The first difference suppresses low frequencies.
  function treble(start){
    const a=Math.round(start*hz)
    let delta=0,total=0
    for(const data of [left,right])for(let i=a;i<a+hz;i++){
      delta+=(data[i]-data[i-1])**2
      total+=data[i]**2
    }
    return delta/total
  }
  const below=treble(sections.get('Submerged')+1)
  const above=treble(sections.get('Resurface')+.5)
  assert(below<above*.5,'Underwater filter did not attenuate high frequencies')
}
// Export raw stereo PCM at native gain with short boundary fades only.
async function save(left,right,path){
  const samples=Math.round(sections.get('Submerged')*hz)
  const wav=Buffer.alloc(44+samples*4)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
  wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*4,28);wav.writeUInt16LE(4,32)
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples*4,40)
  for(let i=0;i<samples;i++){
    const fade=32767*Math.min(1,i/(.06*hz),(samples-i-1)/(.8*hz))
    wav.writeInt16LE(Math.round(fade*left[i]),44+i*4)
    wav.writeInt16LE(Math.round(fade*right[i]),46+i*4)
  }
  await writeFile(path,wav)
}
try{
  const audio=await render()
  const left=audio.getChannelData(0),right=audio.getChannelData(1)
  measure(left,right)
  if(process.argv[2])await save(left,right,process.argv[2])
}catch(err){
  // An exception with pending suspends would otherwise leave the render blocked.
  console.error(err)
  process.exit(1)
}
