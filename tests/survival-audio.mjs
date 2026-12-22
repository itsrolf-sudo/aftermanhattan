// Node 24+ and node-web-audio-api. The recordings and tests are fully local.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire,registerHooks} from 'node:module'
import {survivalAudio,survivalBank} from '../dist/survival-audio.js'
import {foley,foleyBank} from '../dist/foley.js'
import {districtBank} from '../dist/district-audio.js'
import {litterBank} from '../dist/litter-audio.js'
import {architecture} from '../dist/acoustics.js'
const dist=new URL('../dist/',import.meta.url),three=new URL('three.module.min.js',dist).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const {mixer}=await import('../dist/sound-mixer.js')
const {portions}=await import('../dist/survival.js')
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const rate=48000,ctx=new OfflineAudioContext(2,rate,rate)
const bytes=await readFile(new URL(survivalBank.url,dist))
assert(bytes.length<110000)
const data=await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
assert.equal(data.numberOfChannels,1)
assert(data.length*4<2*1024*1024)
const sounds=new Map()
let end=0
for(const [id,[time,d]] of Object.entries(survivalBank.clips)){
  const start=Math.round(time*rate),n=Math.round(d*rate)
  assert(start>end&&start+n<=data.length,id)
  const a=data.getChannelData(0).subarray(start,start+n)
  const rms=Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)
  assert(rms>.034&&rms<.19,id+' RMS '+rms)
  assert(a.reduce((p,v)=>Math.max(p,Math.abs(v)),0)<1,id)
  sounds.set(id,{data,start,n})
  end=start+n
}
const pos={x:1.2,y:1,z:-.31},held={x:.22,y:1.68,z:-.32}
const s={sleeping:false,sleep:0,bedWeight:0,hunger:100,fatigue:0}
const k={pov:{reach:null},survival:s}
const shots=[],known={...foleyBank.clips,...districtBank.clips,...litterBank.clips,...survivalBank.clips}
const api={k,play(id,p,o){
  assert(id in known,id)
  assert(o.rate>.5&&o.rate<1.6&&o.gain>0&&o.gain<.2)
  if(p)assert(Number.isFinite(p.x+p.y+p.z))
  shots.push({id,p,t:k.pov.reach?.age})
}}
const track=survivalAudio(api),body=foley(api)
const f={dt:1/30,t:0,submerged:0,feet:{x:0,y:0,z:0},eye:{x:0,y:1.7,z:0}}
function sample(dt=1/30){
  f.dt=dt;f.t+=dt
  track.update(f);body.update(f)
}
const count=prefix=>shots.filter(({id})=>id.startsWith(prefix)).length
function action(a,duration,dt){
  k.pov.reach=a
  shots.length=0
  for(a.age=0;a.age<duration;a.age+=dt){
    sample(dt)
    const n=shots.length
    sample(0)
    assert.equal(shots.length,n,'Repeated frame repeated the cue')
  }
  k.pov.reach=null
  sample()
}
for(const dt of [1/60,1/25,.103]){
  for(const [type,stats] of Object.entries(portions)){
    const duration=stats[3]
    f.rain=dt===.103?1:0
    action({kind:'consume',item:{type,duration,pos},held,contact:.42},duration,dt)
    const contact=shots[0]
    assert.equal(contact?.p,pos,type)
    assert(contact.t>=.42&&contact.t<=.42+dt,type)
    assert.equal(count('nSwallow'),stats[1]>=16?2:1,type)
    for(const point of [.49,.73]){
      const bite=shots.find(({t})=>t>=point*duration&&t<=point*duration+dt+1e-6)
      assert(bite&&bite.p===null,type)
    }
    if(['water','juice','milk','soda','tin','snack','candy','cereal'].includes(type)){
      const open=shots.find(({t})=>t>=.295*duration&&t<=.295*duration+dt+1e-6)
      assert.equal(open?.p,held,type)
      assert(shots.at(-1).t>=.925*duration,type)
    }
  }
}
for(const stock of ['can','bottle']){
  const duration=portions.coffee[3]
  action({kind:'consume',item:{type:'coffee',stock,duration,pos},held,contact:.42},duration,.1)
  assert.equal(count(stock==='can'?'nPop':'nCap'),1)
}
action({kind:'water',item:{socket:{tap:true},pos},filled:true,contact:.207},2.35,.05)
assert.deepEqual(shots.map(v=>v.id.replace(/^nSwallow\d$/,'nSwallow')),['nPour','dCup1','nSip','nSwallow','dCup2'])
action({kind:'water',item:{socket:{tap:true},pos},filled:false,contact:.207},1.02,.05)
assert.equal(shots.length,0)
action({kind:'water',item:{socket:{taste:true},pos},contact:.207},1.53,.05)
assert.equal(count('nPlate'),2)
assert.equal(count('nSwallow'),1)
shots.length=0
k.pov.reach={kind:'consume',item:{type:'soda',duration:3.27,pos},age:2.94,contact:.42}
sample()
assert.equal(shots.length,0,'Muted sequence must not catch up on resume')
k.pov.reach=null
s.sleeping=true
for(const [w,c] of [[0,0],[.21,0],[.78,0],[1,.08],[1,.9],[1,1],[1,1],[1,.94],[.73,0],[.45,0],[0,0]]){
  s.bedWeight=w;s.sleep=c;sample()
}
for(const id of ['nQuilt','nMattress','fCreak'])assert.equal(count(id),2)
for(const id of ['fInhale','fExhale'])assert.equal(count(id),1)
shots.length=0
s.fatigue=1;s.hunger=8
for(let i=0;i<60;i++)sample()
assert.equal(shots.length,0)
s.sleeping=false;f.submerged=1
for(let i=0;i<60;i++)sample()
assert.equal(shots.length,0)
f.submerged=0
for(let i=0;i<300;i++)sample()
assert(count('fBreath')>=4&&count('fExhale')>=4)
assert.equal(count('nHunger'),1)

// Isolate the direct signal. Check a single can tab on either side of
// the listener, then screen it with a full-height cabinet.
async function render(x,occluded){
  const audio=new OfflineAudioContext(2,24000,rate)
  const mix=mixer(audio,{sounds},audio.destination,{wet:audio.createGain()},{eye:{x:0,y:0,z:0}},true)
  mix.bind(architecture({floors:[],doors:[],walls:occluded?[{x:x/2,y:0,z:0,dx:.17,dy:1.3,dz:1.2}]:[]}))
  assert(mix.play('nPop',{x,y:0,z:-.31},{gain:.084,priority:3,ref:1.55,range:7}))
  const result=await audio.startRendering()
  const levels=[0,1].map(i=>result.getChannelData(i).reduce((s,v)=>s+v*v,0))
  mix.dispose()
  return levels
}
const left=await render(-1.25,false),right=await render(1.25,false),screen=await render(1.25,true)
assert(left[0]>left[1]&&right[1]>right[0]&&screen[1]>0&&screen[1]<.25*right[1])
console.log(Object.keys(portions).length,'serving types at three cadences, soup, tap, sleep, fatigue, hunger, stereo and occlusion passed.')
console.log(sounds.size,'edits,',bytes.length,'bytes,',data.length*4,'bytes decoded at 48 kHz.')
