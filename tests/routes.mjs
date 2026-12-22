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
// Verify every static mesh, including the rear rooms and service walks,
// before evaluating the path graph. Minuscule details can have zero
// thickness, but no collider may have negative or nonfinite dimensions.
const checked=new Set()
let vertices=0
k.scene.traverse(o=>{
  const g=o.geometry
  if(!g||checked.has(g)||!g.attributes.position)return
  checked.add(g)
  const count=g.attributes.position.count
  vertices+=count
  for(const a of Object.values(g.attributes)){
    if(a.isInstancedBufferAttribute)continue
    assert.equal(a.count,count,o.name)
    if(a.array instanceof Float32Array)assert(a.array.every(Number.isFinite),o.name)
  }
  if(g.index)assert(g.index.array.every(n=>n<count),o.name)
})
console.log(checked.size,'distinct geometry buffers and',vertices,'vertices passed.')
for(const a of [...k.walls,...k.floors]){
  assert(Number.isFinite(a.x+a.y+a.z+a.dx+a.dz+(a.dy??0)))
  assert(a.dx>0&&a.dz>0&&(a.dy??1)>0)
}
const p=player(k,{effect(){},step(){}})
const shops=k.sections.filter(s=>s.name.startsWith('Inside '))
assert.equal(shops.length,4)
const {selectRooms}=await import('../dist/visibility.js')
for(const group of shops){
  const {bounds,range}=group.userData
  const point=bounds.getCenter(new T.Vector3())
  const far=group.silhouette
  assert.equal(far.children.length,1)
  const size=far.children[0].geometry.boundingBox.getSize(new T.Vector3())
  assert(size.x>=10&&size.z>11.5&&size.y>=4.8)
  let released=0
  for(const child of group.children)child.geometry.addEventListener('dispose',()=>released++)
  for(const [offset,expected] of [[-.1,true],[2,false],[0,false],[17,false],[18,false],[-2,true]]){
    point.z=bounds.max.z+range+offset
    const prior=released
    selectRooms([group],point,0)
    assert.equal(group.visible,expected)
    assert.equal(far.visible,!expected)
    assert.equal(released-prior,offset>13?1:0)
  }
  assert.equal(group.releaseIndex,0)
}
console.log('All four distant ground floors, residency thresholds and return trips passed.')
for(const d of k.doors){
  const {x,y,z}=d.root.position
  assert(d.w>.79&&d.w<1.98&&d.h>2&&d.h<2.6)
  if(z>19){
    assert.equal(y,1.65)
    for(const zz of [z-.36,z,z+.36])assert.equal(p.support(0,zz,1.65),1.65)
    continue
  }
  assert(Math.abs(y-1)<.035)
  if(!d.glass)continue
  const mid=z-.5*Math.sin(d.angle)*d.w
  assert(Math.abs(Math.abs(x)-10)<.14)
  for(const side of [-1,1]){
    const edgeX=x+side*.329
    assert(Math.abs(p.support(edgeX,mid,1)-1)<.035,'Missing threshold at '+[x,z])
  }
}
for(const f of k.ramps.filter(r=>r.type==='metal'||r.type==='hardwood'||r.len>4)){
  if(f.start.z>17&&f.start.z<18){
    assert(Math.abs(f.len/21-.14143)<.001&&Math.abs(f.end.y-f.start.y-3.95)<.001)
    continue
  }
  const n=f.type==='hardwood'?8:f.start.z>24?11:18
  const rise=Math.abs(f.start.y-f.end.y)/n
  assert(rise>.14&&rise<=.19&&f.len/n>.264&&f.len/n<.32)
}
console.log('Interior door dimensions, thresholds and flight proportions passed.')
let time=0
function tick(){p.update(time+=1/120,1/120)}
function run(seconds){for(let i=0;i<Math.round(seconds*120);i++)tick()}
function walk(x,z){
  for(let j=0;j<16000;j++){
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
  p.use()
  // A depleted player still has to reach the same landing on every
  // route. Allow the extra climb time only on the endurance route.
  const duration=p.climbing?.duration||0
  run(seconds===20?Math.max(seconds,duration/.61+.25):seconds)
  if(duration)assert.equal(p.climbing,null)
  if(door) assert.equal(door.t,goal)
}
for(let i=0;i<5;i++){
  p.setView(i);run(.5)
  assert.equal(p.collide(...p.feet),false)
  assert.equal(p.feet.y,p.support(p.feet.x,p.feet.z,p.feet.y))
}
console.log('All five viewpoints have floor and head clearance.')
for(let s of [-1,1]){
  p.setView(0);p.feet.set(8.43*s,1,-6-4.27*s);run(.4)
  use(6)
  assert.equal(p.feet.y,5.28)
  const to=(x,z)=>walk(s*(10-z),-6+s*x)
  const n=s===1?4:3,route=[]
  for(let i=0;i<n;i++){
    route.push([-3.3,1.57],[-2.48,1.65],[2.48,1.65],[3.12,1.65])
    if(i<n-1)route.push([3.12,.63],[-3.3,.63])
  }
  route.push([3.12,-1.02])
  for(let c of route)to(...c)
  assert.ok(Math.abs(p.feet.y-(5+3.15*n))<.01)
  for(let c of route.reverse())to(...c)
  use(6)
  assert.equal(p.feet.y,1)
}
console.log('Both fire escapes work in both directions.')
const ladders=k.ladders.filter(l=>l.a.y===0)
assert.equal(ladders.length,16)
for(const l of ladders){
  p.setView(0);p.feet.copy(l.b);run(.25)
  use(4);assert.equal(p.swimming,true)
  use(4);assert.equal(p.feet.y,1)
}
p.setView(0);walk(-4.8,-.50);run(1);assert.equal(p.swimming,true)
use(3);assert.equal(p.feet.y,1)
console.log('All 16 water ladders and the open dock edge allow recovery.')
function visit(side,z,start,route){
  const where=([a,b])=>[side*(10-b),z+side*a]
  p.setView(0);const [x,Z]=where(start)
  p.feet.set(x,1,Z)
  for(const target of route)if(target==='use')use();else walk(...where(target))
  assert.equal(p.feet.y,1)
}
visit(-1,-6,[-1.91,.8],[[-1.91,-3.52],[-.37,-2.92],[-1.91,-3],[-1.91,.75],'use','use'])
visit(1,-18,[-1.91,.8],['use',[-1.91,-3.3],[-1.81,.85],'use'])
visit(-1,-18,[-4.58,.8],['use',[-4.58,-9.21],[-4.58,-3.044],[-2.38,-3.044],[-.68,-3.01],[-.24,-5.67],[2.71,-5.67],'use','use',[2.71,-7.43],[2.71,-5.636],[-.68,-5.643],[-.54,-3.021],[-4.58,-3.021],[-4.58,.812],'use'])
console.log('Bodega, deli, residential stairs, and apartment passed.')
visit(-1,-6,[-1.91,.8],[[-1.91,-3.5],[-1.16,-3.91],[-1.16,-7.966],[-.225,-8.98],[-1.16,-7.91],[-1.16,-3.65],[2.435,-3.65],[3.6,-4.514],[3.6,-8.122]])
console.log('Bodega central aisle, preparation area, side aisles and stockroom reached.')
visit(1,-18,[-1.91,.8],['use',[-1.91,-3.71],[-4.04,-4.257],[-4.009,-7.13],[.657,-7.073],[1.832,-6.421],[3.711,-6.51],[3.711,-8.113]])
console.log('Deli counter, refrigerator, side aisles and stockroom reached.')
visit(1,-56,[-1.58,.79],['use',[-1.55,-2.17],[-.52,-3.72],[2.797,-3.429],[2.784,-5.859],[-3.85,-5.879],[2.763,-5.836],[3.473,-6.813],[3.474,-8.963],[-4.83,-9.105],[3.474,-8.563],[3.487,-6.798],[2.795,-5.99],[2.798,-2.337],[-1.58,-2.332],[-1.578,.781],'use'])
console.log('Mercer Coffee door, bar, stockroom, charging station and return trip passed.')
const serviceRoutes=k.ladders.filter(l=>l.b.y>10&&l.a.y===1)
assert.equal(serviceRoutes.length,12)
for(const l of serviceRoutes){
  p.setView(0);p.feet.copy(l.a);run(.25)
  assert.ok(!p.collide(...p.feet))
  use(20)
  assert.equal(p.feet.y,l.b.y)
  assert.ok(!p.collide(...p.feet))
  walk(p.feet.x-Math.sign(p.feet.x)*1.06,p.feet.z)
  walk(l.b.x,l.b.z);use(20)
  assert.equal(p.feet.y,1)
}
console.log('All 12 rear ladders pass ascent, landing and descent.')
for (const side of [-1,1]){
  const start=side<0?.22:-3.96,end=side<0?6.75:-7.94,roof=side<0?14.45:17.6
  p.setView(0);p.feet.set(16*side,roof,-6+side*start)
  walk(16*side,-6+side*end)
  assert.ok(Math.abs(p.feet.y-17.6)<.10)
  walk(16*side,-6+side*start)
  assert.ok(Math.abs(p.feet.y-roof)<.10)
}
console.log('Both roof crossings passed in both directions.')

// The canal overlook is accessible from the rear service walk. Take the
// central aisle between the panels and water tower on the way to the ladder.
p.setView(1);run(.35)
const overlook=p.feet.clone()
const rear=serviceRoutes.find(l=>l.b.z>0&&l.b.x<0)
const aisle=[[-12.26,10.72],[-12.26,6.57],[-16.00,6.57],[-16.00,4.95],[rear.b.x,rear.b.z]]
for(let way of aisle)walk(...way)
use(20);assert.equal(p.feet.y,1)
use(20);assert.equal(p.feet.y,rear.b.y)
for(let way of aisle.reverse())walk(...way)
walk(overlook.x,overlook.z)
assert.ok(p.feet.distanceTo(overlook)<.07)
console.log('The roof lookout connects to the rear walkway in both directions.')

// Check the walkable camp floors in local building coordinates. A route
// from the shelter entrance must exist to both sides of each kitchen.
for(const [side,height,z0,goals] of [
  [-1,14.54,-6,[[-3.2,-1.58],[-2.96,-3.45],[-4.44,-1.53],[-4.44,-2.97],[-2.83,-2.21]]],
  [1,17.69,-6,[[-2.31,-2.308],[-1.569,-3.213]]],
  [1,17.69,-18,[[-2.413,-2.608],[-1.58,-3.115]]]
]){
  const blocked=(x,z)=>p.collide(side*(10-z),height,z0+side*x)
  const key=(x,z)=>x*1000+z
  const queue=[key(30,z0===-18?-60:-12)],visited=new Set(),reachable=new Set()
  for(let i=0;i<queue.length;i++){
    const id=queue[i],x=Math.round(id/1000),z=id-x*1000
    if(visited.has(id))continue
    visited.add(id)
    if(x< -60||x>=59||z<=-85||z>=0||blocked(x/10,z/10))continue
    reachable.add(id)
    queue.push(id-1000,id+1000,id-1,id+1)
  }
  for(const [x,z] of goals){
    assert.ok(!blocked(x,z),'Camp furniture blocks '+[side,z0,x,z])
    assert.ok(reachable.has(key(Math.round(x*10),Math.round(z*10))),'Cannot reach '+[side,z0,x,z])
  }
}
console.log('All three camp kitchens, the bodega lounge and bunk have clear access.')

// Exercise the full boardwalks with actual steering and no intermediate cuts.
function route(x,z,X,Z){
  p.setView(0);p.feet.set(x,1,z);run(.3)
  walk(X,Z)
  assert.ok(!p.swimming)
  walk(x,z)
  assert.ok(!p.swimming)
}
for(let z of [8,-33,-67])route(-8.8,z,8.8,z)
for(let side of [-1,1]){
  route(22*side,13,22*side,-99)
  route(9.09*side,13,9.09*side,-37)
  route(8.8*side,-49,8.8*side,-99)
  for(let z of [13,-37,-49,-99])route(8.8*side,z,22*side,z)
}
route(8.8,-25.5,6.1,-25.5)
console.log('All waterfront, bridge, pontoon and rear walkways clear.')
