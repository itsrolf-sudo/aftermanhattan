// Exercise close-up utensils and moving liquid without a renderer.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const {messKit,turned}=await import('../dist/handling.js')
const {stew}=await import('../dist/camp.js')

const kit={
  mats:{metal:new T.MeshStandardMaterial()},scene:new T.Scene(),
  world:(...args)=>new T.Vector3(...args),yaw:()=>.47
}
const vessel=turned([[0,0,0],[37,0,0xeeeeee],[39,94,0xffffff],[0,94,0]],14)
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
const p=vessel.attributes.position,index=vessel.index.array
for(let j=0;j<index.length;j+=3){
  a.fromBufferAttribute(p,index[j])
  b.fromBufferAttribute(p,index[j+1])
  c.fromBufferAttribute(p,index[j+2])
  assert(b.sub(a).cross(c.sub(a)).length()>1e-8,'degenerate lathe cap')
}

const tap=messKit(kit,-.11,1.04,-.56)
const {position,normal}=tap.cup.geometry.attributes
const idle=position.version
for(let j=0;j<120;j++)tap.liquid(-1)
assert.equal(idle,position.version,'idle liquid should not upload')
const fixed=position.array.slice()
for(const hz of [24,60,144]){
  let high=-Infinity,low=Infinity
  for(let j=0;j<2.3*hz;j++){
    const t=j/hz,tip=T.MathUtils.smoothstep(t,.82,1.45)*(1-T.MathUtils.smoothstep(t,1.55,2.05))
    tap.cup.rotation.set(1.01*tip,.47,-.087*tip,'YXZ')
    tap.liquid(t)
    assert.equal(position.updateRanges.length,1)
    const {start,count}=position.updateRanges[0]
    assert(count<=300&&start+count===position.array.length,'update water only')
    assert.deepEqual(normal.updateRanges,position.updateRanges)
    for(let i=start/3;i<position.count;i++){
      a.fromBufferAttribute(position,i)
      b.fromBufferAttribute(normal,i).applyQuaternion(tap.cup.quaternion)
      assert(a.y>-.043&&a.y<.048&&Math.hypot(a.x,a.z)<.039,'water escaped enamel shell')
      if(tip<.68)assert(b.y>.999,'liquid not level during lift')
    }
    const centre=position.getY(position.count-1)
    high=Math.max(high,centre);low=Math.min(low,centre)
  }
  assert(high-low>.009,'water must rise when the filter opens')
  tap.reset()
  const fixedEnd=position.updateRanges[0].start
  assert.deepEqual(position.array.subarray(0,fixedEnd),fixed.subarray(0,fixedEnd))
  assert(tap.cup.position.equals(tap.base))
  assert(Math.abs(position.getY(position.count-1)-.006)<1e-6)
}
console.log('Capped profiles and cup motion passed at 24, 60 and 144 Hz')

// The four serving surfaces share the same maps and shader variant.
const batches=new Set(),loads=[]
const kitchen={
  loader:{load(url){loads.push(url);return new T.Texture()}},
  mesh(g,x,y,z,tint,material){
    batches.add(material)
    const {uv,normal}=g.attributes
    for(let i=0;i<uv.count;i++){
      assert(uv.getX(i)>.75&&uv.getX(i)<1&&uv.getY(i)>.75&&uv.getY(i)<1)
      assert(a.fromBufferAttribute(normal,i).length()>.99)
    }
  },box(){},plane(){},ball(){}
}
for(const [i,r] of [.092,.092,.147,.163].entries())stew(kitchen,0,0,0,r,i*.73)
assert.equal(batches.size,1)
assert.equal(loads.length,2)
console.log('Kitchen atlas reuse, UV gutters and serving normals passed')
