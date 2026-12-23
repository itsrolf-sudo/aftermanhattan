import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {mirrorCache}=await import('../dist/mirror-cache.js')

const camera=new T.PerspectiveCamera(),mirror=camera.clone()
mirror.layers.enable(2)
const scene=new T.Scene(),group=new T.Group(),light=new T.DirectionalLight()
scene.add(group,light)
const g=new T.BoxGeometry(),wall=new T.MeshStandardMaterial(),glass=new T.MeshStandardMaterial({transparent:true})
const masks=new Map()
for(let i=0;i<100;i++){
  const m=new T.Mesh(g,i<90?wall:glass)
  m.position.set(0,0,-10);m.updateMatrix();m.matrixAutoUpdate=false
  if(i%4===0)m.layers.set(2)
  if(i===90)m.layers.set(1)
  group.add(m)
  masks.set(m,m.layers.mask)
}
scene.updateMatrixWorld()
const canvas={},draws=[],models=new Set()
let current=canvas,fault=false,failDraw=false
const renderer={
  autoClear:true,shadowMap:{autoUpdate:true},
  getRenderTarget:()=>current,setRenderTarget:t=>current=t,
  getContext:()=>({FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>fault?0:1}),
  render(s,c){
    assert.equal(s,scene)
    assert(light.layers.test(c.layers))
    if(failDraw)throw Error('interrupted')
    const staged=c.layers.mask===8
    if(this.autoClear)models.clear()
    let count=0
    for(const o of group.children){
      if(o.visible&&o.layers.test(c.layers)){
        assert(!models.has(o),'Object drawn twice in one capture')
        assert(!staged||!o.material.transparent)
        models.add(o)
        count++
      }
    }
    draws.push({target:current,staged,count})
  }
}
const make=()=>new T.WebGLRenderTarget(1,1)
const cache=mirrorCache({scene,partitions:[],sections:[group]},renderer,camera,mirror,make)
const forward=new T.Vector3(0,0,-1),dt=1/60
camera.position.y=2
let t=0,front=make(),published=0
function restore(){
  assert.equal(current,canvas)
  assert.equal(light.layers.mask,1)
  assert.equal(mirror.layers.mask,5)
  assert(renderer.autoClear&&renderer.shadowMap.autoUpdate)
  for(const [mesh,mask] of masks)assert.equal(mesh.layers.mask,mask)
}
function run(remaining,forecast){
  const next=cache.render(front,t+=dt,dt,camera.position,forward,remaining,()=>{},forecast)
  restore()
  if(remaining>0)assert.equal(next,null)
  else{
    assert(next)
    assert.equal(models.size,99)
    front=next;published++
  }
}
cache.resize(288,512)
run(-Infinity)
for(let i=0;i<5;i++){
  const last=front
  run(3*dt)
  assert.notEqual(draws.at(-1).target,front)
  run(2*dt)
  run(dt)
  run(0)
  assert.notEqual(front,last)
  assert.deepEqual(draws.slice(-4).map(d=>d.staged),[true,true,true,false])
  assert(Math.max(...draws.slice(-4).map(d=>d.count))<50)
}
// Approach shortens reuse. An early prediction must prepare work
// before the previous interval expires, never present ahead of time.
const oldFront=front,at=draws.length
camera.position.z-=.02
run(5*dt,(velocity,lead)=>{
  assert.equal(lead,5)
  assert.equal(velocity.z,-.02)
  return 3
})
assert.equal(draws.length,at+1)
assert.equal(front,oldFront)
run(2*dt);run(dt);run(0)
assert.notEqual(front,oldFront)
// A forward stride can consume the two remaining intervals at once.
// Keep the moving objects on the due frame while balancing rigid draws.
run(4*dt)
const earlyTarget=front
run(2*dt)
assert.equal(front,earlyTarget)
assert(draws.at(-1).staged)
const advance=draws.at(-1).count
run(0)
assert(!draws.at(-1).staged)
assert.equal(advance+draws.at(-1).count,99)
assert(advance>45&&advance<70)
// After publication a fresh two-tick interval has its normal split.
run(2*dt)
assert.equal(draws.at(-1).count,45)
run(dt)
run(0)
// A jump in the eye, lighting cut, and a failed early pass cannot
// publish a partial colour/depth pair or mask the next main camera.
const old=front
run(2*dt)
camera.position.x=1
run(0)
assert.equal(front,old)
run(2*dt)
run(-Infinity)
assert.equal(front,old)
failDraw=true
assert.throws(()=>run(3*dt),/interrupted/)
restore()
failDraw=false
cache.reset()
run(-Infinity)
assert.equal(front,old)
for(const bad of [false,true]){
  fault=bad
  cache.resize(bad?288:1600,bad?512:1000)
  run(-Infinity)
  const before=draws.length
  run(2*dt);run(dt);run(0)
  assert.equal(draws.length,before+1)
  assert.equal(front,old)
}
console.log(published,'complete captures, including cut, cancellation, failed spare and large-target fallback.')
