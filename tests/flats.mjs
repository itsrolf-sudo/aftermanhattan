// Run with Node 24 and @napi-rs/canvas after rebuilding the apartment.
import {registerHooks,createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,c,next){return next(name==='three'?three:name,c)}})
const {createCanvas,loadImage,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
global.Path2D=Path2D
global.document={createElement:()=>createCanvas(1,1),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {districtSteps}=await import('../dist/city.js')
const {extent}=await import('../dist/flat-light.js')
const {behindPartition,outsideSashes,selectRooms,visibility}=await import('../dist/visibility.js')
const scene=new T.Scene(),k=createKit(scene)
let flat
for(const stage of districtSteps(k)){
  flat??=scene.children.find(c=>c.flat)
  if(flat?.flat.counts)break
}
assert.equal(flat.name,'Inside 127 ORCHARD')
assert.equal(k.flatWalls.length,5)
const seen=new Set(),digest=createHash('sha256')
const read=async name=>loadImage(readFileSync(new URL('../dist/assets/'+name+'.webp',import.meta.url)))
const map=await read(flat.flat.address.bake)
assert.equal(map.width,extent)
assert.equal(map.height,extent)
const canvas=createCanvas(extent,extent),ctx=canvas.getContext('2d')
ctx.drawImage(map,0,0)
const rgb=ctx.getImageData(0,0,extent,extent).data
let faces=0,corners=0,empty=0,active=0
for(const m of flat.children){
  const attr=m.geometry.attributes,g=m.geometry,uv=attr.flatCoord
  if(!uv)continue
  assert.equal(m.material.defines.TT_FLAT,1)
  seen.add(m.material.flatSheet)
  for(const a of [attr.position,attr.normal,uv,g.index])digest.update(a.array)
  assert.equal(uv.count,attr.position.count)
  for(let j=0;j<g.index.count;j+=3){
    const sign=Math.sign(uv.getX(g.index.array[j]))
    for(let k=1;k<3;k++)assert.equal(Math.sign(uv.getX(g.index.array[j+k])),sign)
  }
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    assert(u!==0&&Math.abs(u)<1&&v>0&&v<1)
    if(u<0){corners++;continue}
    faces++
    if(i+3>=uv.count||uv.getX(i+1)!==u&&uv.getY(i+1)!==v)continue
    const p=new T.Vector3().fromBufferAttribute(attr.position,i)
    if(Math.abs(p.y-1.001)>.0002||attr.normal.getY(i)<.99)continue
    const x=Math.floor(u*extent),y=extent-1-Math.floor(v*extent)
    if(p.x< -16.5||p.x> -11.7||p.z< -18.65||p.z> -15)continue
    if(rgb[4*(y*extent+x)+2]>170)active++
    else empty++
  }
}
const fingerprint=digest.digest('hex')
console.log(flat.flat.counts,{faces,corners,active,empty,fingerprint})
assert.equal(seen.size,1)
assert.equal([...seen][0].generateMipmaps,false)
assert.equal(corners,flat.flat.counts.vertices)
assert.equal(faces,4*flat.flat.counts.rectangles)
assert(active>32&&active>empty*3,'Check UV origin and texel centre addressing')
assert.equal(fingerprint,'d71b6af776dfef150c2e2cab84b77a91879f5ad7ebb219bb1d6dd7f86f723f82','Apartment receivers changed. Regenerate lighting and check the room captures.')
const refl=await read('room-returns')
assert.deepEqual([refl.width,refl.height],[192*6,192*9])
for(const group of k.sections)if(group!==flat)
  for(const mesh of group.children)assert(!mesh.material?.flatSheet,'Apartment texture escaped its batch')

// Confirm rejection is valid for every eye corner over a cached frame,
// including grazing rays that can pass through the bedroom entrance.
// Pin the cache distance to the real selection behaviour checked below.
const travel=.16
let seed=747,hidden=0
function unit(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
for(let i=0;i<14000;i++){
  const x=-20.35+10*unit(),z=-23.5+11*unit()
  const c={x0:x,x1:x+.83*unit(),z0:z,z1:z+.91*unit(),y0:1.01,y1:4.61}
  const e={x:-20.42+10*unit(),z:-23.56+11*unit(),y:2.67}
  for(const slab of k.flatWalls){
    if(!behindPartition(c,e,[slab]))continue
    hidden++
    const cross=slab.dx<slab.dz,axis=cross?'x':'z',along=cross?'z':'x'
    for(const s of [-travel,travel])for(const r of [-travel,travel])
      for(const a of [0,1])for(const b of [0,1]){
        const t=(slab[axis]-e[axis]-s)/(c[axis+a]-e[axis]-s)
        assert(t>0&&t<1)
        const hit=(1-t)*(e[along]+r)+t*c[along+b]
        assert(Math.abs(hit-slab[along])<slab['d'+along])
      }
  }
}
assert(hidden>750)
// Random rays deliberately crossing the glazing from a moved eye must
// retain their exterior cells, including rays that skim the window edge.
const sash={y0:2,y1:3.865,z0:-22.908,z1:-21.404}
for(let i=0;i<12000;i++){
  const e={x:-20.5+9.95*unit(),y:1.4+3*unit(),z:-23.6+11*unit()}
  const fromX=e.x+travel*(2*unit()-1),fromZ=e.z+travel*(2*unit()-1),fromY=e.y+travel*(2*unit()-1)
  const x=-9.7+unit()*70,t=(x-fromX)/(-10.11-fromX)
  const z=fromZ+t*(sash.z0+1.504*unit()-fromZ)
  const y=fromY+t*(sash.y0+1.865*unit()-fromY)
  const cell={x0:x-.1,x1:x+.1,z0:z-.1,z1:z+.1,y0:y-.1,y1:y+.1}
  assert(!outsideSashes(cell,e,[sash]))
}
assert(outsideSashes({x0:0,x1:1,y0:1,y1:3,z0:0,z1:2},{x:-16,y:2,z:-17},[sash]))
const camera=new T.PerspectiveCamera(65,1.68,.055,650)
const select=visibility(k,camera)
function testView(x,z,yaw,blocked){
  camera.position.set(x,2.67,z)
  camera.rotation.set(-.1,yaw,0,'YXZ')
  camera.updateMatrixWorld()
  select(false,1,true)
  assert.equal(k.flatSealed,blocked)
}
testView(-12.33,-19.2,Math.PI/2,true)
// A ray that skims a jamb over the old 33 cm interval must now be
// rechecked after 16 cm. Verify both reuse and invalidation in the selector.
const origin=camera.position.z
for(const [delta,reused] of [[travel-.0001,true],[travel+.0001,false],[.33,false]]){
  camera.position.z=origin+delta
  camera.updateMatrixWorld()
  k.flatSealed=undefined
  select(false,1)
  assert.equal(k.flatSealed===undefined,reused,'Unexpected visibility cache interval')
}
function furnished(){
  const batches=k.partitions.filter(b=>b.mesh.parent===flat)
  const seats=batches.find(b=>b.mesh.material.defines?.TT_FABRIC)
  assert(seats.direct>12000,'Lounge upholstery disappeared with the water reflection')
  const lamp=k.partitions.find(b=>b.mesh.parent===flat.lamps&&b.mesh.material.userData.emitter&&b.mesh.geometry.index.count===3072)
  assert(lamp.direct>0,'The lamp is in direct view')
  assert.equal(lamp.mirror,0)
}
function fromWindow(){
  camera.position.set(-10.87,2.53,-18.9)
  camera.rotation.set(-.14,1.4538,0,'YXZ')
  camera.updateMatrixWorld()
  select(false,2,true)
  assert(k.flatSealed)
  furnished()
}
fromWindow()
camera.position.y=-2.65
camera.updateMatrixWorld()
select(false,2,true)
fromWindow()
for(const z of [-13.48,-16.174,-19.165,-22.156])testView(-11.64,z,-Math.PI/2,false)
testView(-7.6,-16,Math.PI/2,false)
for(const z of [-18,-100,-18]){
  selectRooms(k.sections,new T.Vector3(-12,1,z),0)
  assert.equal(flat.visible,z===-18)
  assert(flat.lamps.visible&&flat.lamps.parent===k.scene)
  assert.notEqual(flat.visible,flat.silhouette.visible)
}
console.log('Partition, window and streaming checks passed',hidden)
