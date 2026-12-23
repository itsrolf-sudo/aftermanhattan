// Geometry and partial upload checks. No WebGL context required.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {collect}=await import('../dist/pantry.js')
const {interiorDepth}=await import('../dist/interior-depth.js')
const {rain}=await import('../dist/rain.js')

// Disjoint portions, a pending visibility repack and two pickups before
// one GPU upload. The middle stack and the live prefix must survive.
{
  const g=new T.BufferGeometry()
  const src=Uint16Array.from({length:30},(_,i)=>i)
  g.setIndex(new T.BufferAttribute(src.slice(),1))
  const batch={elements:src.slice(),groups:[{simple:src.slice()}]}
  const section={mesh:new T.Mesh(g),batch}
  const portion=(...ids)=>({parts:ids.map(start=>({section,start,stop:start+3}))})
  const first=portion(0,6)
  const second=portion(12)
  g.index.addUpdateRange(0,12)
  collect([first])
  assert.deepEqual(g.index.updateRanges,[{start:0,count:12}])
  assert.equal(batch.castersDirty,true)
  batch.castersDirty=false
  collect([second])
  const version=g.index.version
  assert.deepEqual(g.index.updateRanges,[{start:0,count:15}])
  assert.equal(batch.castersDirty,true)
  collect([first,second])
  assert.equal(g.index.version,version)
  for(const list of [batch.elements,batch.groups[0].simple,g.index.array]){
    for(let i=0;i<src.length;i++)
      assert.equal(list[i],i<3?0:i>=6&&i<9?6:i>=12&&i<15?12:i)
  }
}

// Two overlapping faces with different UV seams must share depth
// positions only within a cell. The full float stream must round-trip.
{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera()
  cam.position.set(0,2,0)
  const group=new T.Group()
  group.name='Walks'
  scene.add(group)
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  group.add(mesh)
  const geometry=mesh.geometry,xyz=geometry.attributes.position
  const k={scene,mats:{},partitions:[{mesh,starts:[0,1,18,1,36],elements:geometry.index.array,
    groups:[0,2].map(first=>({first,last:first+2,state:1,limitDistance:1000,z:0,r:1}))}]}
  const {depth,update}=interiorDepth(k,cam)
  update()
  const g=depth.geometry
  assert(g.attributes.position.count<xyz.count)
  assert.equal(g.drawRange.count,geometry.index.count)
  for(let i=0;i<g.drawRange.count;i++){
    const a=new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i))
    assert(a.equals(new T.Vector3().fromBufferAttribute(xyz,geometry.index.getX(i))))
  }
  const version=g.index.version
  update(false)
  assert.equal(g.index.version,version)

  // At rooftop height include only fully submitted structural surfaces.
  // A fine-grained rejection cannot become a depth-only phantom wall.
  const [wall]=k.partitions[0].groups
  wall.limitDistance=Infinity
  wall.end=9
  wall.coverage=1
  cam.position.set(-8,19,0)
  update(false)
  assert.equal(g.drawRange.count,18)
  wall.coverage=0
  update()
  assert.equal(g.drawRange.count,0)
  assert(!depth.visible)
  cam.position.set(0,2,0)
  update(false)
  assert.equal(g.drawRange.count,36)
  assert(depth.visible)
}

// Both views bind identical airborne seed data without a second VBO.
// Repeatedly cross the upper cutoff at every density and quality tier.
{
  const k={scene:new T.Scene(),weather:{rain:.4,storm:.45,flash:0,wind:.5}}
  const camera=new T.PerspectiveCamera()
  const tick=rain(k,camera)
  let t=0
  for(const q of [0,1,2])for(const amount of [.007,.4,1]){
    k.weather.rain=amount
    camera.position.y=10
    tick(t+=1/60,1/60,q)
    const low=k.rainMesh.geometry
    camera.position.y=11.1
    tick(t+=1/60,1/60,q)
    const upper=k.rainMesh.geometry,grid=36*36
    assert.equal(low.instanceCount,upper.instanceCount+grid)
    assert.equal(low.index,upper.index)
    for(const key of ['rainSeed','variation']){
      const a=low.attributes[key],b=upper.attributes[key]
      assert.equal(a.data,b.data)
      assert.equal(b.offset,a.offset+a.data.stride*grid)
      assert(b.offset+(upper.instanceCount-1)*b.data.stride+b.itemSize<=b.data.array.length)
      for(let i=0;i<upper.instanceCount;i+=37)
        assert.equal(b.getW(i),a.getW(i+grid))
    }
  }
}
console.log('Verified disjoint pickups, pending index uploads, shared depth positions and rain offsets')

// Stress every serving in the unculled district. Compare the upload
// actually requested with a full-mesh reference, including triangles
// outside the changed span. Treat each removal as a separate frame.
{
  const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},
    {get:(obj,key)=>obj[key]||(()=>ctx)})
  global.Path2D=class {}
  global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
  const {createKit}=await import('../dist/kit.js')
  const {district}=await import('../dist/city.js')
  const k=createKit(new T.Scene())
  district(k)
  k.batch()
  const ref=new Map()
  let full=0,written=0,peakFull=0,peakWritten=0
  for(const item of k.stock){
    const dirty=new Set()
    for(const {section,start,stop} of item.parts){
      if(stop<=start)continue
      const g=section.mesh.geometry
      if(!ref.has(g))ref.set(g,{mask:new Uint8Array(g.attributes.position.count),gpu:g.index.array.slice()})
      ref.get(g).mask.fill(1,start,stop)
      dirty.add(g)
    }
    collect([item])
    let bytes=0,requested=0
    for(const g of dirty){
      const {gpu,mask}=ref.get(g),index=g.index
      bytes+=gpu.byteLength
      for(const {start,count} of index.updateRanges){
        requested+=count*gpu.BYTES_PER_ELEMENT
        gpu.set(index.array.subarray(start,start+count),start)
      }
      index.clearUpdateRanges()
      for(let i=0;i<gpu.length;i+=3){
        if(mask[gpu[i]]&&(gpu[i]!==gpu[i+1]||gpu[i]!==gpu[i+2]))assert.fail('Stale triangle on pickup')
      }
      assert.deepEqual(gpu,index.array)
    }
    full+=bytes;written+=requested
    peakFull=Math.max(peakFull,bytes)
    peakWritten=Math.max(peakWritten,requested)
  }
  assert(k.stock.length>0&&written>0&&written<full)
  console.log('Stock index bytes',{portions:k.stock.length,full,written,peakFull,peakWritten})
}
