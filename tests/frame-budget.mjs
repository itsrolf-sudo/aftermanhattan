import assert from 'node:assert/strict'
import {frameBudget} from '../dist/frame-budget.js'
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
