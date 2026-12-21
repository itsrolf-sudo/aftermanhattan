// Node 24+ with node-web-audio-api. Uses the game's own field recordings.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {readFile} from 'node:fs/promises'
import {pigeonAudio,pigeonBank} from '../dist/pigeon-audio.js'
import {districtBank} from '../dist/district-audio.js'
import {architecture,reflections} from '../dist/acoustics.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {mixer}=await import('../dist/sound-mixer.js')
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const hz=48000
const ctx=new OfflineAudioContext(2,2*hz,hz)
const bytes=await readFile(new URL('../dist/'+districtBank.url,import.meta.url))
const data=await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const sounds=new Map()
for(const [name,[at,len]] of Object.entries(districtBank.clips)){
  sounds.set(name,{data,start:Math.round(at*hz),n:Math.round(len*hz)})
}
function bird(x){
  return {x,y:1,z:-.42,scale:.96,active:true,airborne:false,step:0,ruffle:0,coo:0,beat:0,land:0,alert:0}
}
const frame={eye:{x:0,y:1,z:0},forward:{x:0,y:0,z:-1},up:{x:0,y:1,z:0},now:0,dt:1/60,rain:0,indoor:0,altitude:0,submerged:0}
const b=bird(-2)
const k={pigeonSounds:[b],walls:[],floors:[],doors:[]}
const shots=[]
const layer=pigeonAudio({k,play:(...a)=>shots.push(a)},ctx,sounds)
function tick(dt=frame.dt){
  frame.now+=dt
  layer.update(frame)
}
tick()
assert.equal(shots.length,0)
pigeonBank(ctx,sounds)
let memory=0,recordings=0
for(const [id,{data:clip,start,n}] of sounds){
  if(!id.startsWith('p'))continue
  const pcm=clip.getChannelData(0).subarray(start,start+n)
  assert.equal(pcm.length,n)
  assert(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
  assert(pcm.some(x=>Math.abs(x)>.16))
  if(id.startsWith('pStroke')||id.startsWith('pCall')){
    assert.equal(clip,data)
    recordings++
    if(id.startsWith('pStroke')){
      assert(n/hz<=.115)
      assert(pcm.subarray(0,.031*hz).some(x=>Math.abs(x)>.07),'Late attack '+id)
    }
  }else{
    assert.equal(pcm[0]+pcm[n-1],0)
    memory+=pcm.byteLength
  }
}
assert.equal(recordings,10)
assert(memory<150000)
for(const event of ['step','ruffle','coo']){
  b[event]++;tick()
}
assert.match(shots[0][0],/^pStep/)
assert.match(shots[1][0],/^pRuffle/)
assert.match(shots[2][0],/^pCall/)
assert(!shots[2][2].expired())
b.airborne=true
assert(shots[2][2].expired())
b.beat++
tick()
assert.equal(shots[3][0],'pStroke6')
const accents=new Set()
for(let i=0;i<11;i++){
  tick()
  assert.equal(shots.length,4+i)
  b.x+=.41;b.beat++
  tick(.095)
  const [id,pos]=shots.at(-1)
  assert.match(id,/^pStroke/)
  assert.equal(pos.x,b.x)
  accents.add(id)
}
assert(accents.size>=2)
b.airborne=false;b.land++;b.step++
tick()
assert.match(shots.at(-1)[0],/^pSettle/)
const before=shots.length
b.active=false;b.beat++;tick()
b.active=true;tick()
layer.reset();b.beat++;tick()
b.z=-45;b.beat++;tick(.12)
b.z=-1;tick(.12)
frame.submerged=1;b.beat++;tick(.12)
frame.submerged=0;tick(.12)
assert.equal(shots.length,before)
for(let i=0;i<32;i++)k.pigeonSounds.push(bird(4+i*.25))
tick()
for(const p of k.pigeonSounds){p.airborne=true;p.beat++}
tick(.11)
assert.equal(shots.length-before,4)
console.log('Recorded attack alignment, landing, dormancy, resets and simultaneous cap passed.',{memory,recordings})

// Check directional panning, finite propagation delay, material occlusion,
// wet tail and interruption on the real pooled rack.
async function render(x,blocked=false,wet=false,interrupt=false){
  const audio=new OfflineAudioContext(2,Math.round(hz*1.7),hz)
  const f={...frame,now:0}
  const echoes=wet?reflections(audio,audio.destination):{wet:audio.createGain(),update(){}}
  const mix=mixer(audio,{sounds,errors:[]},audio.destination,echoes,f,true)
  const actor=bird(x)
  const local={...k,pigeonSounds:[actor],walls:blocked?[{x:x/2,y:1,z:0,dx:.24,dy:1.5,dz:1.3}]:[]}
  mix.bind(architecture(local))
  let cancel=false
  mix.begin()
  assert(mix.play('pCall0',{x,y:1,z:-.13},{gain:.105,range:22,ref:2.8,expired:()=>cancel}))
  mix.end()
  const resume=interrupt?audio.suspend(.225):null
  const promise=audio.startRendering()
  if(interrupt){
    await resume
    f.now=audio.currentTime
    cancel=true
    mix.begin();mix.end()
    await audio.resume()
  }
  const out=await promise
  function power(i,lo=0,hi=1.7){
    return out.getChannelData(i).subarray(hz*lo,hz*hi).reduce((s,v)=>s+v*v,0)
  }
  const first=out.getChannelData(1).findIndex(x=>Math.abs(x)>.00001)/hz
  const stats=mix.stats()
  assert(stats.voices<=stats.limit)
  mix.dispose()
  assert.equal(mix.stats().voices,0)
  return {left:power(0),right:power(1),tail:power(1,1.05),after:power(1,.4),first}
}
const right=await render(2),left=await render(-2),hidden=await render(2,true),far=await render(12)
const wet=await render(2,false,true),cut=await render(2,false,false,true)
assert(left.left>left.right&&right.right>right.left)
assert(hidden.right>0&&hidden.right<right.right*.29)
assert(far.first>right.first+.015&&far.right<right.right*.26)
assert(wet.tail>right.tail+1e-6)
assert(cut.after<right.after*.001)
console.log('Panning, obstruction, travel time, distance, late street reflections and interrupted coos passed.')
