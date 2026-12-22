import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {surfaceQueue,surfaceBytes,staticMaps,uploadPrints}=await import('../dist/residency.js')

// Inspect the WebP dimensions without allocating any decoded surfaces.
const root=new URL('../dist/assets/',import.meta.url)
function dimensions(data){
  assert.equal(data.toString('ascii',8,12),'WEBP')
  switch(data.toString('ascii',12,16)){
    case 'VP8X':return [data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1]
    case 'VP8 ':return [data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383]
    case 'VP8L':return [1+(data.readUInt16LE(21)&16383),1+((data.readUIntLE(22,3)>>6)&16383)]
    default:throw Error('Unexpected WebP header')
  }
}
const files=readdirSync(root).filter(f=>f.endsWith('.webp'))
const cost=new Map(),limitBytes=18*1048576
for(const file of files){
  const [w,h]=dimensions(readFileSync(new URL(file,root))),url='assets/'+file
  const actual=w*h*4
  assert(actual>0&&actual<=surfaceBytes(url)&&surfaceBytes(url)<=limitBytes,file)
  cost.set(url,actual)
}
const original=T.ImageLoader.prototype.load
try{
  // Saturate the loader with the largest images first. Complete in
  // reverse order and fail a large sheet to verify its slot recovers.
  const urls=[...cost.keys()].sort((a,b)=>cost.get(b)-cost.get(a))
  for(const limit of [2,4]){
    const pending=[]
    let active=0,peak=0,done=0,errors=0
    T.ImageLoader.prototype.load=function(url,ok,_,fail){
      active+=cost.get(url)
      peak=Math.max(active,peak)
      assert(active<=limitBytes)
      pending.push(()=>{
        if(url===urls[1])fail()
        else ok({width:1,height:1})
      })
    }
    const manager=new T.LoadingManager(()=>done++,url=>{active-=cost.get(url)},()=>errors++)
    const queue=surfaceQueue({initTexture:t=>t.onUpdate(t)},limit,manager)
    for(const url of urls)queue.load(url)
    await Promise.resolve()
    while(pending.length)pending.pop()()
    assert.equal(done,1)
    assert.equal(active,0)
    assert.equal(errors,1)
    console.log('Decoded peak with',limit,'slots across',urls.length,'surfaces',peak)
  }
  for(const limit of [2,4]){
    const files=[],list=[],failed=[]
    let current=0,peak=0,finished=0,uploads=0,progress=0
    const manager=new T.LoadingManager(()=>finished++,(_,n)=>progress=n,url=>failed.push(url))
    manager.setURLModifier(url=>'test/'+url)
    T.ImageLoader.prototype.load=function(url,ok,_,fail){
      assert(url.startsWith('test/'))
      peak=Math.max(peak,++current)
      files.push(()=>{
        current--
        if(url==='test/3')fail()
        else ok({width:1024,height:512,data:new Uint8Array(8)})
      })
    }
    const renderer={initTexture(t){
      assert.equal(t.format,T.RGFormat)
      assert(t.image.data)
      uploads++
      t.onUpdate(t)
    }}
    const queue=surfaceQueue(renderer,limit,manager)
    for(let i=0;i<19;i++){
      const texture=queue.load(String(i))
      texture.format=T.RGFormat
      list.push(texture)
    }
    await Promise.resolve()
    while(files.length){
      assert.equal(finished,0)
      files.pop()()
    }
    assert.equal(peak,limit)
    assert.equal(progress,19)
    assert.equal(finished,1)
    assert.equal(uploads,18)
    assert.deepEqual(failed,['3'])
    assert(list.every((t,i)=>i===3||t.image.width===1024&&!t.image.data))
  }
}finally{T.ImageLoader.prototype.load=original}

// The print step may discard pixels only after the driver has seen them.
// Retain an aliased backing store, e.g. a slice of a larger sprite sheet.
const whole=new Uint8Array(1024),partial=whole.subarray(0,512)
const sheets=[new T.DataTexture(partial,8,16),new T.DataTexture(new Uint8Array(512),8,16)]
for(const t of sheets)t.userData.printSheet=true
const printed=[...sheets],owned=sheets[1].image.data
let sent=0
uploadPrints(sheets,{initTexture(t){
  assert.equal(t.image.data.byteLength,512)
  sent++
  t.onUpdate(t)
  assert.equal(t.onUpdate,null)
}})
assert.equal(sent,2)
assert.equal(sheets.length,0)
assert.equal(whole.byteLength,1024)
if(owned.buffer.transferToFixedLength)assert.equal(owned.byteLength,0)
for(const t of printed)assert.deepEqual(t.image,{width:8,height:16})

// Range alone does not imply disposal. A store with a silhouette is
// evictable, while a hidden roof can reuse its original GPU buffer.
const scene=new T.Scene(),partitions=[]
for(const shop of [true,false]){
  const group=new T.Group()
  group.userData.range=30
  if(shop)group.silhouette=new T.Group()
  const mesh=new T.Mesh(new T.BoxGeometry())
  mesh.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(30000),3))
  group.add(mesh)
  scene.add(group)
  partitions.push({mesh})
}
staticMaps({scene,partitions},{})
for(const {mesh} of partitions){
  const {position,normal}=mesh.geometry.attributes
  normal.setUsage(T.DynamicDrawUsage)
  position.onUploadCallback()
  normal.onUploadCallback()
  assert(normal.array)
  assert.equal(!!position.array,!!mesh.parent.silhouette)
}
console.log('Surface queue bounds, errors, remapping, completion and resident buffer ownership passed.')

// A small, finished sign follows the same ownership path as the largest
// atlases. A shutter mask still needed by a later paint stage must remain
// drawable. Verify bottom-up upload and transparent edge pixels as well.
{
  const {createKit}=await import('../dist/kit.js')
  const {createRequire}=await import('node:module')
  const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
  const previous=global.document,prints=[]
  try{
    global.document={createElement:()=>createCanvas(1,1)}
    const kit=createKit(new T.Scene(),{load:()=>new T.Texture()},prints)
    const paint=c=>{
      c.fillStyle='#335577'
      c.fillRect(0,0,4,1)
      c.fillStyle='#7799bb'
      c.fillRect(0,2,4,1)
    }
    const sign=kit.canvas(4,3,paint).map
    const mask=kit.composite(4,3,paint).map
    assert(sign.isDataTexture&&mask.isCanvasTexture)
    assert.equal(prints.length,1)
    assert.equal(sign.colorSpace,mask.colorSpace)
    assert.equal(sign.minFilter,mask.minFilter)
    assert.equal(sign.magFilter,mask.magFilter)
    assert.equal(sign.anisotropy,mask.anisotropy)
    assert.equal(sign.generateMipmaps,mask.generateMipmaps)
    sign.wrapS=T.RepeatWrapping
    uploadPrints(prints,{initTexture(t){
      assert.equal(t,sign)
      assert.equal(t.wrapS,T.RepeatWrapping)
      const raw=t.image.data
      const pixels=mask.image.getContext('2d').getImageData(0,0,4,3).data
      for(let i=0;i<48;i++)assert.equal(raw[i],pixels[(2-Math.floor(i/16))*16+i%16])
      t.onUpdate(t)
    }})
    assert.deepEqual(sign.image,{width:4,height:3})
    assert.equal(prints.length,0)
    mask.image.getContext('2d').drawImage(mask.image,0,1)
    assert.equal(mask.image.width,4)
    console.log('Small immutable print released with intact colour, orientation and composite source.')
  }finally{global.document=previous}
}
