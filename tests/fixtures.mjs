import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {liveFixtures,fixtureTable,columns,tile,prepareReceivers}=await import('../dist/fixtures.js')
const {contactField}=await import('../dist/contact.js')
const {visibility,selectRooms}=await import('../dist/visibility.js')
const k=createKit(new T.Scene())
district(k);k.batch()
const lights=liveFixtures(k),table=fixtureTable(lights)
const {records,glints,drivers}=lights
const nx=26,ny=18,nz=72,count=nx*ny*nz
const field=contactField([],table)
assert(field.image.height<=2048)
assert.deepEqual(field.image.data.subarray(512*1152*4,512*1152*4+table.length),table)
const unpack=(u,j)=>((table[u+j]<<8)+table[u+4+j])/(j===2?256:512)-[26,6,104][j]
// Independently enumerate sphere/box intersections, including the rounded
// radius and cable margin. On both sides of a boundary the light's position,
// phase, colour and visibility address must be identical.
let peak=0,total=0,end=2*count
for(const bank of [0,1]){
 const sources=bank?glints:records,stride=bank?2:3
 for(const {p,span} of sources){
   assert(Math.abs(p.x)+span<26&&Math.abs(p.z+32)+span<72&&Math.abs(p.y-12)+span<18)
 }
 const box=new T.Box3()
 for(let i=0;i<count;i++){
   const x=i%nx*2-26,y=Math.floor(i/nx)%ny*2-6,z=Math.floor(i/(nx*ny))*2-104
   box.min.set(x,y,z);box.max.set(x+2,y+2,z+2)
   const h=(i+count*bank)*4,n=table[h+3]
   assert.equal(table[h]+256*table[h+1]+65536*table[h+2],end)
   let seen=0
   for(const l of sources){
     if(box.distanceToPoint(l.p)>l.span)continue
     const a=end*4
     assert(Math.abs(unpack(a,0)-l.p.x)<.001&&Math.abs(unpack(a,1)-l.p.y)<.001&&Math.abs(unpack(a,2)-l.p.z)<.002)
     assert.equal(table[a+7],l.driver)
     if(bank)assert(Math.abs(l.intensity-table[a+3]/255)<.002)
     else{
       assert.equal(table[a+11],l.id)
       assert(Math.abs(table[a+3]/32-l.r)<.016)
       for(const [j,c] of l.c.toArray().entries())assert(Math.abs(table[a+8+j]/63-Math.sqrt(c))<.008)
       assert(drivers[l.driver])
     }
     end+=stride;seen++
   }
   assert.equal(n,seen)
   if(!bank)peak=Math.max(peak,n)
   total+=n
 }
}
assert.equal(4*end,table.length)
const power=c=>drivers[records[k.lights.concat(k.accents).findIndex(l=>l.control===c)].driver].w
lights.update(0,.6)
assert.equal(power('lights'),1);assert.equal(power('fire'),1);assert.equal(power('cooker'),0)
const line=records.find(l=>l.driver>=6)
k.lights[line.id].pos.y-=.09
Object.assign(k.refuge,{cooker:true,lights:false,fire:false})
lights.update(1,.3)
assert.equal(power('lights'),0);assert.equal(power('fire'),0);assert.equal(power('cooker'),1)
assert.equal(drivers[0].w,1)
assert(Math.abs(drivers[line.driver].y+.09)<1e-6)
assert.deepEqual(fixtureTable(lights),table)
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const image=await loadImage(readFileSync(new URL('../dist/assets/lamp-depth.webp',import.meta.url)))
assert.equal(image.width,columns*tile)
assert.equal(image.height,Math.ceil(records.length/columns)*tile)
const ctx=createCanvas(image.width,image.height).getContext('2d')
ctx.drawImage(image,0,0)
const depth=ctx.getImageData(0,0,image.width,image.height).data
function distance(i,u,v){
 const x=i%columns*tile+u,y=image.height-1-(Math.floor(i/columns)*tile+v)
 return depth[4*(x+y*image.width)]*records[i].r/255
}
// Four landings, the open double-height hall, the bodega ceiling, the
// transparent shop window and the solid outer brick wall opposite it.
for(const i of [76,78,80,85]){
 assert(Math.abs(distance(i,48,48)-3.04)<.09)
 assert(Math.abs(distance(i,95,48)-1.66)<.09)
 assert(distance(i,0,0)<.4)
}
assert(Math.abs(distance(91,48,48)-5.08)<.1)
assert(Math.abs(distance(7,0,0)-1.24)<.08)
assert(distance(12,95,48)>5.8)
assert(distance(9,0,48)<1.75)
const bulbs=[]
k.scene.traverse(o=>{if(o.material?.userData.emitter)bulbs.push(o)})
assert(bulbs.length>0&&bulbs.length<=24,'Steady lamp batching regressed')
visibility(k,new T.PerspectiveCamera())
selectRooms(k.sections,new T.Vector3(0,1,-94),0)
for(const b of bulbs)assert(b.parent.visible)
for(const b of k.partitions)if(b.mesh.material.userData.emitter)for(const g of b.groups)assert.equal(g.limitDistance,Infinity)
// Crossing an upload boundary changes residency only. Aim can change
// priority but neither a heavy shadow job nor a paused clock admits work.
const loaded=[],programs=new T.Group()
const resident=new Map()
const gpu={properties:{get(item){return resident.get(item)||{}}},
  initTexture(t){loaded.push(t.name);resident.set(t,{__webglTexture:true})}}
const testScene=new T.Scene()
for(const z of [12,-12,-72]){
  const group=new T.Group()
  group.name='Inside '+z
  group.userData.bounds=new T.Box3(new T.Vector3(-2,0,z-1),new T.Vector3(2,4,z+1))
  const map=new T.Texture({width:64,height:64})
  map.name=String(z);map.onUpdate=()=>{}
  group.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map})))
  testScene.add(group)
}
const warm=prepareReceivers({scene:testScene,sections:testScene.children},gpu,programs)
const cam=new T.PerspectiveCamera()
cam.position.y=2
assert.equal(programs.children.length,3)
warm(cam.position,cam,1/60,true)
warm(cam.position,cam,0,false)
assert.equal(loaded.length,0)
warm(cam.position,cam,1/60,false)
assert.deepEqual(loaded,['-12'])
warm(cam.position,cam,1/60,false)
warm(cam.position,cam,1/60,false)
assert.deepEqual(loaded,['-12','12'])
cam.position.z=-40
warm(cam.position,cam,1/60,false)
assert.deepEqual(loaded,['-12','12','-72'])
console.log({sources:records.length,glints:glints.length,peak,total,table:table.length,bulbs:bulbs.length})
