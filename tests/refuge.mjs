// Run under Node 24+. Exercise the same colliders, door pivots, and controller
// used at runtime. Stub the browser's 2D paint API so the test needs no GPU.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})}, {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {player}=await import('../dist/player.js')
const k=createKit(new T.Scene())
district(k)
k.batch()
const p=player(k,{effect(){},step(){}})
let time=0
function tick(){p.update(time+=1/120,1/120);k.refuge.now=time}
function run(seconds){for(let i=0;i<Math.round(seconds*120);i++)tick()}
function walk(x,z){
  for(let j=0;j<4000;j++){
    const dx=x-p.feet.x,dz=z-p.feet.z
    const f=Math.hypot(dx,dz)
    if(f<.016){p.motion.set(0,0);run(.33);return}
    const a=-Math.atan2(dx,-dz),v=Math.min(1,4*f)
    p.motion.set(-Math.sin(a-p.yaw)*v,Math.cos(a-p.yaw)*v)
    tick()
  }
  throw Error('Unable to reach '+[x,z]+' from '+p.feet.toArray())
}
function use(seconds=1){
  const action=p.nearby()
  assert.ok(action,'Expected an interaction at '+p.feet.toArray())
  const door=action.d,goal=door?1-door.goal:null
  p.use();run(seconds)
  if(door) assert.equal(door.t,goal)
}
const {solarClock}=await import('../dist/celestial.js')
const {precipitationMap}=await import('../dist/storm.js')
k.weather={}
const advance=solarClock(k.weather)
k.weather.advance=(eye,t,dt)=>advance(dt)
const r=k.refuge
function go(route){
  for(let v of route)walk(...v)
}
function level(h){
  assert(Math.abs(p.feet.y-h)<.02,'unexpected level '+p.feet.toArray())
  assert(!p.collide(...p.feet))
}
const approach=[[8.3,13],[8.3,18.28],[7.12,18.28],[4.54,18.28],[0,18.28],[0,18.14]]
for(const side of [-1,1]){
  p.setView(0);p.feet.set(8.3*side,1,11.91);run(.12)
  go(approach.map(([x,z])=>[side*x,z]))
  level(1.65)
  assert(p.nearby()?.d)
  use()
  assert(r.reach.door)
  walk(0,21)
  level(1.65)
  assert(p.indoor>.83)
  walk(0,18.14)
  use()
}
console.log('Both dock approaches and returning through the moving door passed.')
p.setView(4);run(.4);level(1.65)
walk(-1.44,20.11);walk(0,20.84);walk(0,25.47);walk(7.49,25.47)
const route=[]
for(let i=0;i<4;i++){
  const upper=[[7.49,26.39],[7.49,31.01],[5.72,31.01],[5.72,26.31]]
  go(upper)
  level(5.6+i*3.95)
  route.push(...upper)
}
walk(5.72,24.25);level(17.45)
walk(5.72,26.31)
go(route.reverse())
walk(7.49,25.47);level(1.65)
console.log('Four full storeys of stairs and the roof doorway passed up and down.')
for(const s of [-1,1]){
  const x=s*7.28,X=s>0?13.25:-14.67
  p.setView(4);p.feet.set(x,17.45,20.6);run(.3)
  go([[x,14.05],[X,14.05],[X,10.01]])
  level(s>0?20.75:17.6)
  go([[X,14.05],[x,14.05],[x,20.6]]);level(17.45)
}
p.setView(4);p.feet.set(1.1,17.45,20.2);run(.3)
go([[1.1,27.9],[1.1,20.2],[-5.83,20.4],[-5.83,23.05],[-5.83,25],[-4.13,25],[-4.13,27.33],[1.1,27.33],[2.37,27.33],[2.37,29.54]])
console.log('Two rooftop bridge round trips, hydroponics and commons reached.')
// Find standing places around each prop and exercise the same prompts used by
// the keyboard, controller and touch HUD. Neither teleport nor call a callback
// directly to trigger an interaction.
function face(item){
  const target=item.pos
  const floor=[1.65,5.6,9.55,13.5,17.45].findLast(h=>h<target.y)
  for(let d of [1.09,.82,1.37,.58,1.54])for(let n=0;n<32;n++){
    const a=item.yaw??0,b=a+n*Math.PI/16
    const x=target.x-d*Math.sin(b),z=target.z-d*Math.cos(b)
    if(p.collide(x,floor,z)||Math.abs(p.support(x,z,floor)-floor)>.03)continue
    p.setView(4);p.feet.set(x,floor,z)
    p.look(p.yaw-Math.atan2(x-target.x,z-target.z),p.pitch-Math.atan2(target.y-floor-1.68,d))
    run(.14)
    if(p.nearby()?.item===item)return
  }
  assert.fail('Cannot use '+item.label+' at '+target.toArray())
}
assert.equal(r.targets.filter(item=>item.kind==='sleep').length,15)
assert.equal(r.targets.filter(item=>item.upper).length,6)
for(const item of r.targets){
  face(item)
  const {kind}=item,serial=r.sound.serial
  const state=r[kind]
  use(.8)
  assert.equal(r.sound.serial,serial+1)
  assert.equal(r.sound.kind,kind)
  if(kind==='sleep'){
    const h=k.weather.hour,reserves=k.survival
    const {energy,hunger,hydration}=reserves
    assert.equal(r.fade,0)
    assert(reserves.bedWeight>0&&reserves.sleeping)
    run(2.1)
    assert(r.fade>.99)
    assert(item.parts.some(p=>p.relief?.length))
    run(4.9)
    assert.equal(r.fade,0)
    assert.equal(k.weather.timeMode,0)
    assert(Math.abs((k.weather.hour-h+24)%24-Math.min(8,Math.max(2,Math.ceil((100-energy)/12.5))))<.001)
    assert(reserves.energy>=energy-.1&&reserves.hunger<hunger&&reserves.hydration<hydration)
    assert(!reserves.sleeping&&item.load===0)
  }else if(kind==='sit'){
    assert(p.nearby()?.stand)
    assert(Math.abs(p.eye.y-item.pos.y-.774)<.002)
    use(.7);assert(!p.nearby()?.stand)
  }else{
    assert(r.reach.target.equals(item.pos))
    if(typeof state==='boolean'&&typeof item.label==='function')assert.notEqual(r[kind],state)
    if(kind==='station')for(const f of [1,2,3,0]){
      assert.equal(r.feed,f)
      if(f)use(.68)
    }
  }
}
console.log('All',r.targets.length,'house targets operated from clear floor positions.')
const {width,data}=precipitationMap(k).image
const cover=(x,z)=>data[Math.floor(8*(x+32))+width*Math.floor(8*(z+108))]
assert(cover(-2,28)>=17.44&&cover(1,24)>19.5&&cover(0,17)>4.3&&cover(6,29)>20)
console.log('Roof, greenhouse, canopy and headhouse rain cover passed.')
