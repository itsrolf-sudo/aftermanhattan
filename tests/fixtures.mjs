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
const {liveFixtures,fixtureTable,columns,tile,prepareReceivers,pitch,footprint,visitCells}=await import('../dist/fixtures.js')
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
const {shape}=await import('../dist/fixture-mask.js')
assert.equal(footprint(records),shape,'Rebuild the lamp reach mask')
const direct=count*(2/pitch)**3
const run=i=>table[4*i]+256*table[4*i+1]+65536*table[4*i+2]
let peak=0,total=0,blocked=0
const used=new Uint8Array(table.length/4)
for(const bank of [0,1]){
 const sources=bank?glints:records,stride=bank?2:3
 const step=bank?2:pitch,w=nx*2/step,h=ny*2/step
 for(const {p,span} of sources){
   assert(Math.abs(p.x)+span<26&&Math.abs(p.z+32)+span<72&&Math.abs(p.y-12)+span<18)
 }
 const box=new T.Box3()
 for(let i=0;i<(bank?count:direct);i++){
   const x=i%w*step-26,y=Math.floor(i/w)%h*step-6,z=Math.floor(i/(w*h))*step-104
   box.min.set(x,y,z);box.max.set(x+step,y+step,z+step)
   const cell=i+direct*bank,n=table[4*cell+3]
   let pos=run(cell),seen=0
   if(n)assert(pos>=direct+count&&pos+n*stride<=used.length)
   for(const l of sources){
     if(box.distanceToPoint(l.p)>l.span+1e-9)continue
     const a=pos*4
     if(!bank&&(seen===n||table[a+11]!==l.id)){blocked++;continue}
     assert(Math.abs(unpack(a,0)-l.p.x)<.001&&Math.abs(unpack(a,1)-l.p.y)<.001&&Math.abs(unpack(a,2)-l.p.z)<.002)
     assert.equal(table[a+7],l.driver)
     if(bank)assert(Math.abs(l.intensity-table[a+3]/255)<.002)
     else{
       assert(Math.abs(table[a+3]/32-l.r)<.016)
       for(const [j,c] of l.c.toArray().entries())assert(Math.abs(table[a+8+j]/63-Math.sqrt(c))<.008)
       assert(drivers[l.driver])
     }
     used.fill(1,pos,pos+stride)
     pos+=stride;seen++
   }
   assert.equal(n,seen)
   if(!bank)peak=Math.max(peak,n)
   total+=n
 }
}
assert(used.subarray(direct+count).every(Boolean))
assert(blocked>0)
// Editing even one emitter must fall back to complete intersecting
// spheres until the mask has been baked again.
const edited=records.map(l=>({...l,p:l.p.clone()}))
edited[0].p.x+=.005
assert.notEqual(footprint(edited),shape)
const unmasked=fixtureTable({records:edited,glints})
let potential=0
for(let i=0;i<direct;i++)potential+=unmasked[i*4+3]
let expected=0
for(const l of edited){
  const p=l.p,span=l.span+1e-9
  for(let z=-104;z<40;z+=pitch)for(let y=-6;y<30;y+=pitch){
    const dz=Math.max(0,z-p.z,p.z-z-pitch)
    const dy=Math.max(0,y-p.y,p.y-y-pitch)
    if(dz*dz+dy*dy>span*span)continue
    for(let x=-26;x<26;x+=pitch){
      const dx=Math.max(0,x-p.x,p.x-x-pitch)
      if(dx*dx+dy*dy+dz*dz<=span*span)expected++
    }
  }
}
assert.equal(potential,expected)
// Compare work at equal spatial density. Each original two-metre query
// occupies eight new cells. This is a volume average, not a frame time.
let previousVolume=0
for(const l of records)visitCells(l,2,()=>{previousVolume+=8})
const activeVolume=expected-blocked
assert(activeVolume<previousVolume*.55,'Direct light list coverage grew')
assert(peak<=12,'Direct loop length grew')
assert(table.length<=1600*1024,'Fixture sheet exceeded 1600 KiB')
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
// Check the constant-offset kernel against independent clamped taps,
// including tile corners shared with lamps at completely different depths.
const coordinates=[0,.19,1.8,24.3,47.5,72.71,tile-1.23,tile-1]
for(const {id,r} of records){
 for(const u of coordinates)for(const v of coordinates){
   const a=Math.min(Math.floor(u),tile-2),b=Math.min(Math.floor(v),tile-2)
   const x=Math.floor(u),y=Math.floor(v)
   const d=distance(id,x,y)+.03,cos=(x+y)%7/6
   const width=.033+d*(.018+.033*(1-cos))
   const scale=1/(1.71*(.033+d*(.051-.033*cos)))
   let expected=0,received=0
   for(const i of [0,1])for(const j of [0,1]){
     const z=distance(id,Math.min(tile-1,x+i),Math.min(tile-1,y+j))
     expected+=(1-Math.abs(x+i-u))*(1-Math.abs(y+j-v))*T.MathUtils.smoothstep(z,d-2*width,d-.29*width)
     assert(a+i<tile&&b+j<tile)
     const t=T.MathUtils.clamp(distance(id,a+i,b+j)*scale+(2*width-d)*scale,0,1)
     received+=(1-Math.abs(a+i-u))*(1-Math.abs(b+j-v))*t*t*(3-2*t)
   }
   assert(Math.abs(expected-received)<1e-10,'Filter discontinuity at '+[id,u,v])
 }
}
// Sample centre rays and the edges of the interpolation footprint.
// Independently test potential receivers right out to the shadow ramp,
// including the quantised position, distance and both cable extremes.
let samples=0
for(const l of records){
 const r=Math.round(l.r*32)/32
 const x=Math.round((l.p.x+26)*512)/512,y=Math.round((l.p.y+6)*512)/512,z=Math.round((l.p.z+104)*256)/256
 for(let v=0;v<tile;v++)for(let u=0;u<tile;u++){
   const len=Math.min(r,(distance(l.id,u,v)*r/l.r+.066)/.898)
   for(let j=-1;j<=1;j++){
     let a=2*(Math.min(tile-.001,Math.max(.001,u+.5+j*.99))/tile)-1
     let c=2*(Math.min(tile-.001,Math.max(.001,v+.5+(u%2?1:-1)*j*.99))/tile)-1
     const b=Math.abs(a)+Math.abs(c)-1
     if(b>0){a-=Math.sign(a)*b;c-=Math.sign(c)*b}
     const ray=len/Math.hypot(a,b,c),s=l.driver>=6?j:0
     for(const ratio of [.43,.79,.99999]){
       const t=ray*ratio
       const i=Math.floor((x+t*a)/pitch)+52/pitch*(Math.floor((y+t*b+.11*s)/pitch)+36/pitch*Math.floor((z+t*c+.12*s)/pitch))
       const first=run(i)*4
       let p=first+11
       const end=first+table[4*i+3]*12
       while(p<end&&table[p]!==l.id)p+=12
       if(p>=end)throw Error('Missed ray '+[l.id,u,v,i].join('/'))
       samples++
     }
   }
 }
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
console.log({sources:records.length,glints:glints.length,peak,total,blocked,previousVolume,activeVolume,samples,table:table.length,bulbs:bulbs.length})
