// node tests/indoor-audio.mjs — exercise the spatial source controls without
// starting a renderer, downloading recordings or allocating an audio device.
import assert from 'node:assert/strict'
import {Vector3} from '../dist/three.module.min.js'
import {plantAudio} from '../dist/plant-audio.js'
import {refugeAudio} from '../dist/refuge-audio.js'

const loops=new Map(),hits=[]
const door={glass:true,t:0,root:{position:{x:-10.078,z:-3.46}}}
const k={walls:[],scene:{children:[]},doors:[door],weather:{daylight:0,cloud:0}}
const frame={eye:new Vector3(),t:0,now:0,dt:.05,wind:.5,rain:.5,indoor:1,altitude:0}
const api={k,bed(key,id,p,o){
  for(const value of Object.values(o))assert(Number.isFinite(value))
  loops.set(key,{id,p,...o})
},play(id){hits.push(id)}}
function step(layer){
  frame.t+=frame.dt;frame.now=frame.t
  loops.clear();hits.length=0
  layer.update(frame)
}

// Run the same thermostat at both extremes with identical relay timings.
function cycle(sunny){
  door.t=k.weather.daylight=+sunny
  frame.t=0
  const layer=plantAudio(api)
  // Stay clear of the dock pump, which has its own independent relay.
  frame.eye.set(-13.45,2.62,-5.11)
  step(layer)
  const front=loops.get('p0'),header=loops.get('p1')
  assert.equal(front.id,'pChiller')
  frame.eye.z=-9.11
  step(layer)
  assert(loops.get('p0').cutoff<front.cutoff*.5)
  frame.eye.z=-5.11
  let off
  while(frame.t<110){
    step(layer)
    assert(loops.size<=4)
    if(hits.includes('pOpen'))off=frame.t
    if(hits.includes('pClose')){
      assert(off>0)
      assert(loops.get('p0').gain<front.gain*.2)
      assert(loops.get('p1').gain<header.gain*.87)
      return {off,rest:frame.t-off}
    }
  }
  assert.fail('Compressor never restarted')
}
const random=Math.random
try{
  Math.random=()=>.5
  const cool=cycle(false),hot=cycle(true)
  assert(hot.off>cool.off&&hot.rest<cool.rest)
}finally{Math.random=random}

const fire={control:'fire',intensity:7},flue={x:-7.564,y:2.416,z:23.47}
const r=k.refuge={targets:[{kind:'fire',pos:flue}],fire:true,cooker:false,lights:true,feed:0,pump:true}
k.lights=[fire]
door.root.position={x:.7,z:19.17}
let crest=-.018
k.waterField={levelAt:()=>crest}
const shelter=refugeAudio(api,null,new Map([['rHearth',true]]))
frame.eye.set(-6,3.27,23.5)
frame.room='hall'
door.t=0
step(shelter)
const quiet=new Map(loops)
assert.equal(quiet.get('hearth').p,flue)
assert.notEqual(quiet.get('draft0_-1').gain,quiet.get('draft0_1').gain)
door.t=1;fire.intensity=10;crest=.018;r.cooker=true;r.feed=2
step(shelter)
assert(loops.get('landing').gain>quiet.get('landing').gain)
assert(loops.get('landing').cutoff>quiet.get('landing').cutoff)
assert(loops.get('hearth').gain>quiet.get('hearth').gain)
const simmer=loops.get('hob').gain
for(let i=0;i<120;i++)step(shelter)
assert(loops.get('hob').gain>2*simmer)
assert(loops.get('terminal').rate>quiet.get('terminal').rate)
r.cooker=r.lights=r.fire=false
r.sound={kind:'pump',serial:1,y:10.8}
step(shelter)
assert(!loops.has('hearth')&&!loops.has('hob')&&!loops.has('ballast0'))
assert.deepEqual(hits,['dPanel2'])
console.log('Bodega cooling cycles, directional grille, shelter thermal response, windows and landing passed.')
