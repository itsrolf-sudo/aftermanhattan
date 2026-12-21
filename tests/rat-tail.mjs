// Exercise the caudal chain at several update rates without a GL context.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,n){return n(id==='three'?three:id,c)}})
const {ratTail}=await import('../dist/rat-tail.js')

const pose={tail:new T.Vector3(0,.037,-.108),hip:new T.Vector3(0,.055,-.056)}
const r={x:0,y:1,z:0,yaw:0,speed:0,scale:1,seed:555}
const nav={
  wall:-5,
  clear(x,z,r){return z>=this.wall+r},
  project(p,r){p.z=Math.max(this.wall+r,p.z)},
  height(){return 1}
}
const root=new T.Group(),update=ratTail(root,nav)
assert.equal(root.children.length,1)
const g=root.children[0].geometry,p=g.attributes.position
const temp=new T.Vector3()
function centre(i,out){
  const j=i*11
  return out.fromBufferAttribute(p,j).add(temp.fromBufferAttribute(p,j+5)).multiplyScalar(.5)
}
const a=new T.Vector3(),b=new T.Vector3(),previous=new T.Vector3()
let samples=0
function check(){
  let len=0
  for(let i=0;i<=24;i+=2){
    centre(i,b)
    if(i===0)assert(b.distanceTo(pose.tail)<1e-6)
    else len+=a.distanceTo(b)
    a.copy(b)
    assert(b.y>0&&b.z+r.z>=nav.wall)
    samples++
  }
  assert(Math.abs(len-.205)<.0001)
}
for(const fps of [30,60,90,120,144]){
  r.z=0
  for(let i=0;i<=6*fps;i++){
    r.speed=(i>2*fps&&i<4*fps)?1.46:0
    r.z+=r.speed/fps
    update(r,pose,1/fps,true,i===0)
    check()
    if(i)assert(b.distanceTo(previous)*fps<2.6)
    if(i===3*fps)assert(b.z<-.29&&Math.abs(b.x)<.01)
    if(i===6*fps)assert(Math.abs(b.x)>.08)
    previous.copy(b)
  }
}
const full=g.drawRange.count
update(r,pose,0,false,false)
assert(g.drawRange.count<.3*full)
update(r,pose,0,true,false)
assert(g.drawRange.count===full&&centre(24,a).distanceTo(previous)<1e-6)
nav.wall=-.185;r.z=0
for(let i=0;i<180;i++){
  update(r,pose,1/60,true,i===0)
  check()
}
console.log(samples,'joint samples passed for sprinting, rest, pause, LOD and a corner at 30–144 Hz.')
