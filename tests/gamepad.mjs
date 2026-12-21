// Node 24+, using standard Gamepad snapshots instead of a physical device.
import assert from 'node:assert/strict'
import {gamepad} from '../dist/gamepad.js'

function hardware(id){
  return {id,mapping:'standard',connected:true,axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
}
function idle(p){
  assert.equal(p.x,0)
  assert.equal(p.y,0)
  assert.equal(p.change,0);assert.equal(p.row,0);assert.equal(p.back,false)
  assert.equal(p.lookX,0)
  assert.equal(p.lookY,0)
  for(const key of ['sprint','crouch','jump','pause','use'])assert.equal(p[key],false)
}
idle(gamepad({}).poll())
let denied=0
const blocked=gamepad({getGamepads(){denied++;throw new DOMException('Denied','SecurityError')}})
idle(blocked.poll())
idle(blocked.poll())
assert.equal(denied,1)

const left=hardware('first'),right=hardware('second')
const pads=[null,left,right]
const pad=gamepad({getGamepads:()=>pads})
assert.equal(pad.poll(),pad)
left.axes=[.1,.1,-.09,-.09]
idle(pad.poll())
left.axes=[1,-1,1,1]
pad.poll()
assert.ok(pad.x>0&&pad.y>0&&pad.lookX>0&&pad.lookY>0)
assert.ok(Math.abs(Math.hypot(pad.x,pad.y)-1)<1e-9)
assert.ok(Math.abs(Math.hypot(pad.lookX,pad.lookY)-1)<1e-9)
left.axes=[.5,0,.5,0]
pad.poll()
assert.ok(pad.x>pad.lookX&&pad.lookX>0)
left.axes=[Infinity,0,NaN,1]
idle(pad.poll())
left.axes.fill(0)
for(const [key,index] of [['sprint',10],['crouch',1],['jump',0],['use',2],['pause',9]]){
  const hold=key==='sprint'||key==='crouch'
  for(let i=0;i<2;i++){
    left.buttons[index].pressed=true
    assert.ok(pad.poll()[key])
    assert.equal(pad.poll()[key],hold)
    left.buttons[index].pressed=false
    idle(pad.poll())
  }
}
for(const [i,key,dir] of [[12,'row',-1],[13,'row',1],[14,'change',-1],[15,'change',1],[1,'back',true]]){
  left.buttons[i].pressed=true
  assert.equal(pad.poll()[key],dir)
  assert(!pad.poll()[key])
  left.buttons[i].pressed=false
  idle(pad.poll())
}
for(const [value,expected] of [[.48,false],[.61,true],[.45,true],[.33,false]]){
  left.buttons[6].value=value
  assert.equal(pad.poll().sprint,expected)
}
console.log('Gamepad analog range, radial dead zones, trigger hysteresis and button edges passed.')

// Another device cannot steal or replay held input. On focus recovery,
// re-arm controls separately as they return to neutral.
right.axes[2]=-1
assert.equal(pad.poll().lookX,-1)
left.buttons[0].pressed=true
left.axes[0]=1
assert.equal(pad.poll().lookX,-1)
assert.equal(pad.jump,false)
right.connected=false
idle(pad.poll())
left.buttons[0].pressed=false
left.axes[0]=0
idle(pad.poll())
left.axes[1]=1
assert.equal(pad.poll().y,-1)
pad.reset()
idle(pad.poll())
left.buttons[2].pressed=true
assert.equal(pad.poll().use,true)
assert.equal(pad.y,0)
pads.length=0
idle(pad.poll())
pads.push(left)
idle(pad.poll())
left.axes[1]=0
left.buttons[2].pressed=false
idle(pad.poll())
left.buttons[9].pressed=true
left.mapping=''
idle(pad.poll())
console.log('Disconnect, focus recovery, controller switching and unsupported environments passed.')
