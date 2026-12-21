import assert from 'node:assert/strict'
import {frameBudget,frameWindow,defaultGraphics,initialTier} from '../dist/frame-budget.js'
assert.equal(defaultGraphics(false),1)
assert.equal(defaultGraphics(true),-1)
for(const software of [true,false]){
  assert.equal(initialTier(defaultGraphics(false),false,software),1)
  assert.equal(initialTier(defaultGraphics(true),true,software),0)
  assert.equal(initialTier(-1,false,software),software?0:1)
  assert.equal(initialTier(2,true,software),2)
}
const b=frameBudget()
function drive(count,frame){
  let changes=0
  for(let i=0;i<count;i++)if(b.sample(typeof frame==='function'?frame(i):frame))changes++
  return changes
}
for(const tier of [0,1]){
  b.reset(tier,1)
  assert.equal(drive(600,i=>i%40===8?.135:1/60),0)
  assert.equal(drive(120,1/120),0)
  assert.equal(drive(35,1/35),1)
  assert.ok(b.scale<1&&b.scale>=.8)
  const reduced=b.scale
  b.sample(8)
  assert.equal(b.scale,reduced)
  assert.equal(drive(270,1/60),0)
  assert.ok(drive(350,1/60)>0)
  assert.ok(b.scale>reduced)
  let old=b.scale
  for(let i=0;i<460;i++){
    b.sample(1/30)
    assert.ok(old>=b.scale&&b.scale>=.68)
    old=b.scale
  }
  assert.equal(b.tier,0)
  assert.equal(b.scale,.68)
  drive(5000,1/60)
  assert.equal(b.scale,1)
}
b.reset(1,1)
assert.equal(drive(360,i=>i%6===5?1/30:1/60)>0,true)
assert.ok(b.scale<1)
b.reset(1,1)
assert.equal(drive(401,1/59.94),0)
console.log('Budget holds steady cadence, filters single stalls and adapts to sustained load and recovery.')

const intervals=frameWindow()
assert.equal(intervals.p95(),null)
for(let i=0;i<240;i++)intervals.sample(i<12?.034:.016)
assert.equal(intervals.p95(),16)
intervals.sample(.048)
assert.equal(intervals.p95(),16)
for(let i=0;i<12;i++)intervals.sample(.045)
assert.equal(intervals.p95(),45)
intervals.reset()
intervals.sample(.017)
assert.equal(intervals.p95(),17)
const recent=[]
for(let i=0;i<1000;i++){
  const ms=(i*41)%61+1
  intervals.sample(ms/1000)
  recent.push(ms)
  if(recent.length>240)recent.shift()
  if(i%25===0&&i>239)assert.equal(intervals.p95(),recent.slice().sort((a,b)=>a-b)[Math.ceil(.95*recent.length)-1])
}
console.log('Rolling p95, reset and partial window passed.')
