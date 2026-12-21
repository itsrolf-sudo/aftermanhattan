// Exercise the actual moving leaf, both before and after fitDoor merges
// the hardware into a larger buffer. Verify finger targets against the mesh.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {fitDoor}=await import('../dist/interior.js')
const k=createKit(new T.Scene())
const probe=new T.Raycaster(),point=new T.Vector3(),out=new T.Vector3(),origin=new T.Vector3()
let samples=0
for(const [w,mat,kind,fit] of [[1.4,'store','pull',false],[1.876,'store','pull',true],
    [1.125,'store','lever',true],[1.108,'walnut','lever',true],[1,'walnut','knob',true]]){
  k.door(3,1,-2,w,2.45,mat)
  const d=k.doors.at(-1)
  if(fit)fitDoor(k,d)
  const h=d.handle,g=h.geometry,mesh=d.root.children.find(o=>o.geometry===g)
  assert(mesh&&mesh.castShadow&&mesh.receiveShadow)
  assert.equal(h.kind,kind)
  const {position,normal}=g.attributes
  const p=position.array.slice(),n=normal.array.slice()
  for(const side of [-1,1])for(const swing of [0,.53,Math.PI*.5]){
    d.root.rotation.y=1.26+swing
    d.root.updateMatrixWorld()
    for(const t of [0,.25,.5,.75,1,.8,.6,.4,.1,0]){
      h.turn(t,side)
      if(kind==='lever')assert.equal(h.rotation,.49*t)
      if(kind==='knob')assert(h.rotation===.88*t*side)
      h.point(point,side)
      assert(Math.abs(point.z)===h.z&&point.y<=h.y)
      d.root.localToWorld(point)
      out.set(0,0,side).transformDirection(d.root.matrixWorld)
      origin.copy(point).addScaledVector(out,.16)
      probe.set(origin,out.negate())
      const hit=probe.intersectObject(mesh,false)[0]
      assert(hit&&Math.abs(.16-hit.distance-h.r)<.0025,kind+' lost the grip surface')
      samples++
    }
    assert.deepEqual(position.array,p)
    assert.deepEqual(normal.array,n)
  }
}
console.log(samples,'grip contacts matched on both sides of moving doors')
