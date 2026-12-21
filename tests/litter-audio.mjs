// Node 24+, node-web-audio-api. No audio device or network requests.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {readFile} from 'node:fs/promises'
import {litterAudio,litterBank} from '../dist/litter-audio.js'
import {waterBank} from '../dist/water-audio.js'
import {architecture} from '../dist/acoustics.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {mixer}=await import('../dist/sound-mixer.js')
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const hz=48000
let seed=262535
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const ctx=new OfflineAudioContext(2,hz,hz)
const bytes=await readFile(new URL('../dist/'+litterBank.url,import.meta.url))
const data=await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
assert(bytes.length<96000&&data.numberOfChannels===1&&data.duration<9.1)
const sounds=new Map()
let previous=0
for(const [id,[offset,length]] of Object.entries(litterBank.clips)){
  const start=Math.round(offset*hz),n=Math.round(length*hz)
  assert(start>=previous&&start+n<=data.length)
  previous=start+n
  const pcm=data.getChannelData(0).subarray(start,start+n)
  assert(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1),id)
  assert(pcm.subarray(0,Math.floor(.072*hz)).some(x=>Math.abs(x)>.09),'Late attack '+id)
  const rms=Math.sqrt(pcm.reduce((total,v)=>total+v*v,0)/n)
  assert(rms>.056&&rms<.18,id+' RMS '+rms)
  sounds.set(id,{data,start,n})
}
assert.equal(sounds.size,27)
console.log(sounds.size,'regions,',bytes.length,'bytes compressed,',data.length*4,'bytes decoded at 48 kHz.')

const frame={eye:{x:0,y:2.6,z:0},now:0,t:0,wind:0,submerged:0,waterline:-2.6}
const k={weather:{wet:0},looseHardware:[{x:4,y:3,z:2}],salvageRattle:[[-3,1.7,1]]}
const shots=[]
const layer=litterAudio({k,play(id,p,o){
  assert(sounds.has(id)||waterBank.clips[id],id)
  assert(o.gain>0&&o.gain<.15&&o.rate>0&&o.rate<2)
  shots.push({id,x:p.x,y:p.y,z:p.z,...o})
}})
function tick(dt=1/30){
  frame.now+=dt;frame.t=frame.now
  layer.update(frame)
}
tick()
function hear(kind,event,power=.65){
  tick(.44)
  const n=shots.length
  k.litterSound(kind,event,1.54,1.04,-.8,power)
  tick()
  assert.equal(shots.length,n+1)
  assert.equal(shots[n].x,1.54)
  return shots[n]
}
for(const [kind,event,prefix] of [
  ['can','roll','lRoll'],['can','impact','lTin'],['bottle','roll','lPET'],
  ['cup','roll','lCup'],['box','scrape','lSkid'],['carton','impact','lBox'],
  ['paper','flutter','lNews'],['wrapper','flutter','lFilm'],['bag','flutter','lFilm'],
  ['wrapper','splash','wDrip'],['bottle','splash','wSplash']
]){
  const a=hear(kind,event),b=hear(kind,event)
  assert(a.id.startsWith(prefix),kind+' '+a.id)
  assert.notEqual(a.id,b.id)
}
const dry=hear('box','scrape')
k.weather.wet=1
const damp=hear('box','scrape')
assert(damp.gain<dry.gain&&damp.cutoff<dry.cutoff)
const quiet=hear('paper','flutter')
frame.wind=.24
assert(hear('paper','flutter').gain>quiet.gain)
tick(.45)
shots.length=0
for(let i=0;i<900;i++)k.litterSound('can','roll',7,1,2,.53)
k.litterSound('can','impact',1,1,2,.98)
k.litterSound('paper','splash',-2,.01,.1,.59)
tick()
assert.equal(shots.length,2)
assert(shots.some(a=>a.id.startsWith('lTin')&&a.x===1))
assert(shots.some(a=>a.id.startsWith('w')&&a.x===-2))
shots.length=0
for(let i=0;i<60;i++){
  for(let j=0;j<38;j++)k.litterSound('can','roll',1,1,1,.62)
  tick()
}
assert(shots.length>=4&&shots.length<=15)
console.log('Collision and splash selection, material response and burst budget passed.',shots.length,'rolls in 2s.')
tick(.46)
shots.length=0
k.litterSound('can','impact',-26,1,2,1);tick()
k.litterSound('paper','flutter',1,1,2,.51);tick(.66)
k.litterSound('bottle','splash',1,.01,0,.63);layer.reset()
assert.equal(k.litterSound,null)
tick()
frame.submerged=1
k.litterSound('can','impact',1,1,2,.91);tick()
assert.equal(shots.length,0)
const splash=hear('can','splash')
assert(splash.id.startsWith('wBubble')&&splash.liquid)
frame.waterline=4
tick()
assert.equal(k.litterSound,null)
frame.submerged=frame.waterline=0
frame.wind=1
shots.length=0
for(let i=0;i<1050;i++)tick()
assert(shots.length>=2&&shots.length<=11)
assert(shots.some(a=>a.x===4)&&shots.some(a=>a.x===-3))
assert(shots.every(a=>a.id.startsWith('lBracket')))
console.log('Remote culling, reset, underwater bus and gusts at both hardware types passed.')

// Exercise the same mono buffer and directional mixer used in the game.
// Disconnect reflected paths to measure the difference in direct sound.
async function level(x,blocked){
  const audio=new OfflineAudioContext(2,hz/2,hz)
  const mix=mixer(audio,{sounds},audio.destination,{wet:audio.createGain()},{eye:{x:0,y:0,z:0}},true)
  mix.bind(architecture({doors:[],floors:[],walls:blocked?[{x:x/2,y:0,z:0,dx:.19,dy:2,dz:2}]:[]}))
  assert(mix.play('lRoll1',{x,y:0,z:-.27},{gain:.048,ref:1.64,range:12}))
  const out=await audio.startRendering()
  mix.dispose()
  return [0,1].map(c=>out.getChannelData(c).reduce((n,x)=>n+x*x,0))
}
const l=await level(-1.74,false),r=await level(1.74,false),hidden=await level(1.74,true),far=await level(7.9,false)
assert(l[0]>l[1]&&r[1]>r[0])
assert(hidden[1]<r[1]*.28&&hidden[1]>0&&far[1]<r[1]*.18&&far[1]>0)
console.log('Position, finite distance and direct occlusion passed.',{l,r,hidden,far})

// Roll a real can over the end of the first landing. Confirm the
// audible event and the water displacement are emitted together.
const {litterField}=await import('../dist/litter.js')
const {Vector3}=await import(three)
const site={walls:[],pilings:[],waterField:{levelAt:()=>0},
  deckProfiles:[{base:{x:-5,y:1,z:3,dx:2,dz:3},axisX:false,step:6,rise:[0],seams:[]}]}
const field=litterField(site)
const listener={t:0,now:0,eye:new Vector3(-4,2.63,1),wind:0,submerged:0}
const marks=[]
const soundsAtDeck=litterAudio({k:site,play(id,p){marks.push({id,x:p.x,z:p.z,t:listener.t})}})
soundsAtDeck.update(listener)
const can=field.items.find(a=>a.kind==='can'&&a.pos.z>0)
field.items.splice(0,field.items.length,can)
can.asleep=false;can.heading=0;can.vel.set(0,0,-2)
for(let i=1;i<=96;i++){
  listener.t=listener.now=i/60
  field.update(listener.t,1/60,listener.wind,listener.eye,0)
  if(i%2===0||soundsAtDeck.pending)soundsAtDeck.update(listener)
}
assert(marks[0].id.startsWith('lRoll'))
const last=marks.at(-1)
assert(last.id.startsWith('wSplash')&&last.t===can.entry&&can.water)
assert(field.entries.pool.some(p=>p.x===last.x&&p.z===last.z))
console.log('Board roll, edge release and splash aligned with physics at',last.t)
