// Headless structural tests. Run from Node 24+ with @napi-rs/canvas.
import {registerHooks,createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(x,c,n){return n(x==='three'?three:x,c)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},
 {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {outerLots}=await import('../dist/manhattan.js')
const {district}=await import('../dist/city.js')
const {createKit}=await import('../dist/kit.js')
const {visibility}=await import('../dist/visibility.js')
const k=createKit(new T.Scene())
district(k);k.batch()
const lots=k.walls.slice(-78).filter(b=>b.z>=-148).map(b=>[b.x,b.z,b.dx*2,b.dz*2])
assert.equal(lots.length,60)
// Reserve the rotated envelopes of the eight individually modelled sites.
const landmarks=[[11.7,-265,16,16],[-8,-274,19.5,19.5],[-31,-235], [66,-259],
 [-74,-247],[-29,258],[37,250],[5,295]]
for(const [x,z,w=21,d=21] of landmarks)lots.push([x,z,w,d])
outerLots((x,z,w,d,code)=>{
  assert.match(code,/^[racwlgbt][1-9][0-9]$/)
  lots.push([x,z,w,d])
})
assert.equal(lots.length,442)
for(const [i,[x,z,w,d]] of lots.entries()){
  assert(w>0&&d>0)
  for(const [X,Z,W,D] of lots.slice(i+1)){
    assert(Math.abs(X-x)>=(W+w)/2||Math.abs(Z-z)>=(D+d)/2,'Parcel overlap at '+[x,z,X,Z])
  }
}
console.log(lots.length,'separate sites including',landmarks.length,'reserved landmark footprints')
const shell=k.scene.getObjectByProperty('name','Manhattan')
const mat=shell.children.find(m=>m.material.name==='Manhattan elevations')
assert(mat)
const {position,normal,uv}=mat.geometry.attributes
const styleCounts=Array(10).fill(0)
for(let i=0;i<position.count;i++){
  const s=Math.floor((uv.getX(i)+.25)/256)
  assert(s>=0&&s<10)
  styleCounts[s]++
  const len=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
  assert(Math.abs(len-1)<.002)
}
assert(styleCounts.every(n=>n>0))
console.log('All frontage families in use. Elevation vertices by finish',styleCounts)
const horizon=k.scene.getObjectByName('Horizon')
const total=horizon.geometry.instanceCount
assert.equal(total,296)
assert.equal(horizon.castShadow,false)
const camera=new T.PerspectiveCamera(67,16/9,.055,650)
const select=visibility(k,camera)
let peak=0,min=total,tests=0
const point=new T.Vector3()
for(const pos of [[0,28,-43],[-8,19.4,11],[0,2.68,-97],[22,2.68,-43],[12,2.68,-54],[0,.21,-43]]){
  camera.position.set(...pos)
  for(let i=0;i<72;i++){
    camera.rotation.set(.09*Math.sin(i),i*Math.PI/36,0,'YXZ')
    camera.updateMatrixWorld()
    select(i%8===0,1)
    const g=horizon.geometry
    assert(g.instanceCount<=total)
    peak=Math.max(peak,g.instanceCount);min=Math.min(min,g.instanceCount)
    const indices=new Set()
    for(let j=0;j<g.instanceCount;j++)indices.add(g.attributes.corner.getX(j))
    assert.equal(indices.size,g.instanceCount)
    // Above the roofs, independently project every horizon site for
    // both views. No visible corner can be lost by sector packing.
    if(pos[1]===28)for(const group of k.horizon.groups){
      for(let j=0;j<group.corners.length;j+=4){
        const x=group.corners[j],z=group.corners[j+1]
        for(const h of [-1,1]){
          point.set(x,(group.shapes[j+2]-6)*h,z).project(camera)
          if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1){
            assert(indices.has(x),'Lost visible site on pan '+i)
            tests++
          }
        }
      }
    }
  }
}
assert(peak<total&&tests>1000)
console.log('432 selections,',tests,'visible skyline projections, active range',min,peak,'of',total)
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
for(const suffix of ['','_n']){
  const file=new URL('../dist/assets/frontages'+suffix+'.webp',import.meta.url)
  const im=await loadImage(readFileSync(file))
  const size=suffix?256:512
  assert.equal(im.width,size*4);assert.equal(im.height,size*2)
  const c=createCanvas(size,size).getContext('2d')
  for(let j=0;j<8;j++){
    c.drawImage(im,(j%4)*size,(j>>2)*size,size,size,0,0,size,size)
    const pixels=c.getImageData(0,0,size,size).data
    let lo=255,hi=0
    for(let i=suffix?2:0;i<pixels.length;i+=4){
      lo=Math.min(lo,pixels[i]);hi=Math.max(hi,pixels[i])
    }
    assert(hi-lo>110,'No mask or surface detail in tile '+j)
  }
}
console.log('Both facade textures have eight distinct usable tiles.')
