// Exercise both index streams after compacting the real building batches.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {visibility}=await import('../dist/visibility.js')
const k=createKit(new T.Scene()),cam=new T.PerspectiveCamera(72,16/9,.055,650)
district(k);k.batch()
const food=k.partitions.filter(b=>b.mesh.material.defines?.TT_KITCHEN||b.mesh.material.defines?.TT_GOODS)
const reduced=[]
let count=0,full=0,light=0
for(const b of food)for(const c of b.groups){
  if(!c.simple)continue
  const regular=new Set()
  for(let j=c.first;j<c.last;j+=2){
    const pack=b.elements.subarray(b.starts[j],b.starts[j+2])
    for(const i of pack)regular.add(i)
    full+=pack.length
  }
  assert(c.simple.length%3===0)
  light+=c.simple.length
  for(const i of c.simple)assert(regular.has(i)&&i<b.mesh.geometry.attributes.position.count)
  if(b.mesh.material.defines.TT_KITCHEN&&c.x< -10&&c.z>2&&c.z<4)reduced.push(c)
  count++
}
assert(count>15&&light<.75*full)
// Both trays share positions across their separate UV islands. The
// smaller toppings should retire before the base at long distances.
assert.equal(reduced.length,4)
assert(reduced.every(c=>c.tray))
assert.equal(reduced.filter(c=>c.limitDistance<8).length,2)
assert(reduced.reduce((n,c)=>n+c.simple.length,0)<=1200*3)
const select=visibility(k,cam)
function check(width,height,distance,q){
  cam.aspect=width/height;cam.updateProjectionMatrix()
  k.viewportHeight=height
  cam.position.set(-10.25+distance,2.6,3.16)
  cam.lookAt(-10.25,2.12,3.16);cam.updateMatrixWorld()
  select(true,q,true)
  for(const b of food){
    const g=b.mesh.geometry
    assert(b.total<=g.index.count)
    for(let j=0;j<b.total;j++)assert(g.index.array[j]<g.attributes.position.count)
  }
  return reduced.filter(c=>c.state>0&&c.coarse).length
}
for(const [w,h,q] of [[416,234,1],[234,416,0],[1920,1080,2]]){
  assert.equal(check(w,h,.61,q),0)
  if(h===234)assert.equal(check(w,h,1.35,q),reduced.length)
  if(h<=416)assert(check(w,h,3.7,q)>0)
  assert.equal(check(w,h,.61,q),0)
}
console.log(count,'reduced cells,',full/3,'full and',light/3,'distant triangles, close detail recovered')
