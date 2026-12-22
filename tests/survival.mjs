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

const {visibility}=await import('../dist/visibility.js')
const {interiorDepth}=await import('../dist/interior-depth.js')
const camera=new T.PerspectiveCamera(79,.5625,.055,650)
visibility(k,camera)
const coverage=interiorDepth(k,camera)
const s=k.survival
const {survival,portions}=await import('../dist/survival.js')
const lost=[],ready=new Map()
const db={
  getItem(name){return this[name]??null},
  setItem(name,data){this[name]=data}
}
s.restore(db)
const saved=()=>JSON.parse(db.getItem('after-manhattan.survival.1'))
assert.equal(new Set(k.stock.map(o=>o.id)).size,k.stock.length)
assert(k.stock.every(o=>o.id&&o.parts.length&&o.duration>0))
assert.equal(k.stock.filter(o=>o.station).length,1)
const near=k.stock
// Test by aiming at an item from accessible floor points around its footprint.
function find(item){
  const v=item.pos
  const floorY=(v.z>18.9&&v.z<32.1&&Math.abs(v.x)<8.7?[1.65,5.6,9.55,13.5,17.45].findLast(f=>f<v.y):v.y<5?1:k.floors.filter(f=>Math.abs(v.x-f.x)<f.dx+1&&Math.abs(v.z-f.z)<f.dz+1&&f.y<v.y).reduce((y,f)=>Math.max(y,f.y),-100))
  for(let r of [.73,.92,.48,1.18,1.46,1.92])for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=v.x+Math.sin(a)*r,z=v.z+Math.cos(a)*r
    const support=p.support(x,z,floorY)
    if(p.collide(x,support,z,1.79)||Math.abs(support-floorY)>.24)continue
    p.feet.set(x,support,z);p.eye.copy(p.feet);p.eye.y+=1.68
    const pitch=Math.atan2(v.y-p.eye.y,r)
    p.look(p.yaw-a,p.pitch-pitch)
    const goal=p.nearby()
    if(goal?.item===item)return [x,floorY,z,a,pitch]
  }
}
for(const item of near){
 if(item.station)continue
 const label=item.parts[0]?.section.mesh.parent.name||'other'
 if(!s.available(item))item.above.taken=true
 const f=find(item)
 if(item.above)item.above.taken=false
 if(!f){lost.push([label,item.name,...item.pos.toArray().map(v=>+v.toFixed(2))]);continue}
 if(!item.above&&!ready.has(item.type))ready.set(item.type,item)
}
assert.deepEqual(lost,[])
assert.equal(ready.size,Object.keys(portions).length)
console.log(near.length,'portions including one served at the soup station')
function checkRemoved(item){
  assert(item.taken)
  assert(!s.available(item))
  for(const part of item.parts){
    const {mesh,batch}=part.section
    function check(index){
      for(let i=0;i<index.length;i+=3){
        const a=index[i]
        if(a>=part.start&&a<part.stop)assert(a===index[i+1]&&a===index[i+2],item.id)
      }
    }
    check(mesh.geometry.index.array)
    if(batch){
      check(batch.elements)
      for(const c of batch.groups)if(c.simple)check(c.simple)
    }
  }
}
let t=0
function advance(n){
  for(let j=0;j<Math.ceil(n*60);j++)p.update(t+=1/60,1/60)
}
for(const [kind,item] of ready){
  p.setView(0)
  assert(find(item),kind)
  s.energy=44;s.hunger=s.hydration=36
  p.use()
  assert(p.busy())
  p.use();p.jump();p.phone()
  assert(!p.phoneOpen&&k.pov.reach.item===item)
  advance(.35)
  assert(!item.taken)
  advance(.12)
  checkRemoved(item)
  assert(saved().used.includes(item.id))
  assert(!s.drain(item))
  assert(s.hunger<=36&&s.hydration<=36)
  const [food,drink,energy,time]=portions[kind]
  advance(time*.54-.47)
  assert(Math.abs((s.hunger-36)-food/2)<.6)
  assert(Math.abs((s.hydration-36)-drink/2)<.6)
  p.use()
  advance(time*.49)
  assert(!p.busy()&&!k.pov.reach)
  assert(Math.abs((s.energy-44)-energy)<.6)
  assert(Math.abs((s.hunger-36)-food)<.6)
  assert(Math.abs((s.hydration-36)-drink)<.6)
}
const count=ready.size
assert.equal(saved().used.length,count)
for(let i=0;i<6;i++)p.setView(i)
assert.equal(near.filter(o=>o.taken).length,count)
const stack=near.find(o=>o.above&&!o.above.taken&&s.available(o.above))
assert(!s.drain(stack))
assert(s.drain(stack.above)&&s.available(stack))
k.weather={hour:23.18}
s.cistern=1.75;s.save()
// Replay the actual saved record on a fresh set of all district meshes.
const k2=createKit(new T.Scene())
district(k2);k2.batch()
const {solarClock}=await import('../dist/celestial.js')
solarClock(k2.weather={})
assert.equal(k2.weather.daylight,1)
const fresh=survival(k2,new T.Vector3(),new T.Vector3(),()=>[])
assert.deepEqual(k2.stock.map(o=>o.id),near.map(o=>o.id))
fresh.restore(db)
assert.equal(k2.weather.hour,23.18)
assert.equal(k2.weather.daylight,0)
for(const key of ['energy','hunger','hydration','cistern'])assert.equal(fresh[key],s[key])
assert.deepEqual(k2.stock.filter(o=>o.taken).map(o=>o.id),near.filter(o=>o.taken).map(o=>o.id))
for(const o of k2.stock)if(o.taken)checkRemoved(o)
console.log(count,'types consumed, saved and restored with shelf and reflection geometry checked')

function effort(speed,{hz=60,rain=0,daylight=0,swim=false,depth=0,climb=false,sit=false,jump=false,indoor=0}={}){
  const a=survival({weather:{daylight,rain}})
  if(jump)a.leap()
  for(let i=0;i<60*hz;i++)a.tick(1/hz,speed,swim,depth,climb,sit,indoor)
  return a
}
const walk=effort(1.5),run=effort(3.4),idle=effort(0)
for(const key of ['energy','hunger','hydration']){
  assert(walk[key]>run[key]&&idle[key]>walk[key])
  assert(effort(0,{sit:true})[key]>idle[key])
  assert(effort(0,{climb:true})[key]<walk[key])
  assert(effort(1,{swim:true,depth:2})[key]<effort(1,{swim:true})[key])
  assert(effort(0,{jump:true})[key]<idle[key])
  for(const hz of [30,120])assert(Math.abs(effort(3.4,{hz})[key]-run[key])<.12)
}
const storm=effort(0,{rain:1})
assert(storm.energy<idle.energy&&storm.cistern>idle.cistern)
assert.equal(effort(0,{rain:1,indoor:1}).energy,idle.energy)
assert(effort(0,{daylight:1}).hydration<idle.hydration)
run.hydration=.001
for(let i=0;i<60;i++)run.tick(1/60,3,false,0,false,false,0)
assert(run.exhausted&&run.fatigue===1&&run.stamina<1)
run.swallow('water')
assert(!run.exhausted&&run.fatigue===0)
const locked=survival({})
locked.restore({getItem(){throw Error('Storage disabled')}})
locked.swallow('apple')
assert.equal(locked.hunger,92)
console.log('Activity, exposure, frame-rate independence, exhaustion and session-only fallback passed')

// Keep the camera still and reuse the same visibility masks. Picking up
// food or pressing a bed must invalidate the cached early depth indices.
const {collect,pressBed}=await import('../dist/pantry.js')
for(const b of k.partitions){
  b.mesh.parent.visible=b.mesh.visible=b.mesh.material.visible=true
  for(const cell of b.groups)cell.state=0x7fffffff
}
const depthCount=()=>coverage.depth.geometry.drawRange.count
camera.position.set(-13.045,2.7,-5.48)
coverage.update()
const stocked=depthCount()
const shelf=near.filter(o=>!o.taken&&o.invalidateDepth&&
  o.parts.some(part=>part.section.mesh.parent.userData.bounds?.containsPoint(camera.position)))
assert(shelf.length>0)
collect(shelf)
coverage.update(false)
assert(depthCount()>0&&depthCount()<stocked)
camera.position.set(-5.79,3.35,20.11)
coverage.update()
const full=depthCount()
const bed=k.refuge.targets.find(o=>o.kind==='sleep'&&o.invalidateDepth)
assert(bed)
pressBed(bed,.5)
coverage.update(false)
assert(depthCount()>0&&depthCount()<full)
pressBed(bed,0)
coverage.update(false)
assert.equal(depthCount(),full)
console.log('Cached depth follows pickups, bedding compression and recovery')
