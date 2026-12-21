// Node 24+, @napi-rs/canvas. No WebGL required.
import {registerHooks,createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {labels} from '../dist/wharf.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,next){return next(id==='three'?three:id,c)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const {visibility}=await import('../dist/visibility.js')
async function scene(root){
  const {createKit}=await import(new URL('kit.js',root))
  const {salvage}=await import(new URL('salvage.js',root))
  const {street}=await import(new URL('street.js',root))
  const k=createKit(new T.Scene())
  k.batch('Walks');street(k);salvage(k);k.batch()
  return k
}
const k=await scene(new URL('../dist/',import.meta.url))
assert.equal(k.salvageBounds.length,43)
if(process.env.PAIR_DIST){
  const old=await scene(pathToFileURL(resolve(process.env.PAIR_DIST)+'/'))
  for(const key of ['salvageBounds','salvageRattle','looseHardware','walls','floors','ladders','ramps']){
    assert.equal(JSON.stringify(k[key]),JSON.stringify(old[key]),key)
  }
  assert.equal(k.rand(),old.rand())
  console.log('Prop footprints, solid volumes, rattle anchors and random stream match')
}
const get=name=>loadImage(readFileSync(new URL('../dist/assets/'+name+'.webp',import.meta.url)))
const atlas=await get('wharf')
assert.deepEqual([atlas.width,atlas.height],[1536,1024])
for(const [id,[x,y,w,h]] of Object.entries(labels)){
  assert(x>=0&&y>=0&&x+w<=atlas.width&&y+h<=atlas.height)
  for(const [key,[a,b,c,d]] of Object.entries(labels)){
    if(key!==id)assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y,key+' / '+id)
  }
}
for(const [name,size] of Object.entries({carting:896,retread:128,polyfilm:384,hide:256})){
  const c=createCanvas(size,size).getContext('2d')
  for(const ext of ['','_n','_r']){
    const img=await get(name+ext)
    assert.equal(img.width,size);assert.equal(img.height,size)
    c.drawImage(img,0,0)
    const pixels=c.getImageData(0,0,size,size).data
    let lo=[255,255,255],hi=[0,0,0]
    for(let i=0;i<pixels.length;i+=4){
      assert.equal(pixels[i+3],255)
      for(let j=0;j<3;j++){
        lo[j]=Math.min(lo[j],pixels[i+j]);hi[j]=Math.max(hi[j],pixels[i+j])
      }
    }
    assert(hi[0]-lo[0]>19&&hi[1]-lo[1]>20,name+ext)
    if(name==='carting'&&ext==='_r')assert(hi[2]-lo[2]>80)
  }
}
assert.equal(k.mats.haul.map,k.mats.galvanized.map)
assert.equal(k.mats.pulp.normalMap,k.mats.saddle.normalMap)
const walk=k.sections.find(g=>g.name==='Walks')
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function hit(x,z){
  ray.ray.origin.set(x,3.5,z)
  return ray.intersectObjects(walk.children,false).find(h=>!h.object.material.transparent)
}
// A solid roof under the open lid would give the right height but make
// the refuse impossible to see. Probe the load and a gap beside it.
const closed=hit(-8.395,-26.123),open=hit(-8.45,-26.77),bag=hit(-8.14,-18.47)
assert(closed.point.y>1.97&&closed.point.y<2.09)
assert(open.point.y<1.59&&open.point.y>1.15)
assert.equal(bag.object.material,k.mats.film)
const ties=hit(-8.17,-6.48)
assert.equal(ties.object.material,k.mats.wharf)
assert(Math.abs(ties.point.y-1.855)<.01)
console.log('Top hits',...[closed,open,bag,ties].map(h=>h.point.y.toFixed(3)))
const eye=new T.PerspectiveCamera(64,1.66,.055,260)
k.viewportHeight=720
const select=visibility(k,eye)
let near=0,far=0,cells=0
for(const b of k.partitions)for(const c of b.groups)if(c.simple){
  cells++
  const count=c.runs.reduce((r,x,j)=>j%2?r+x.length:r,0)
  near+=count/3;far+=c.simple.length/3
  assert(c.simple.length<count&&c.simple.length%3===0)
  const p=b.mesh.geometry.attributes.position
  for(const v of c.simple)assert(v<p.count)
}
assert(cells>10&&far<near*.45)
const centre=new T.Vector3(-8.142,1.37,-18.48)
const cans=k.partitions.find(b=>b.mesh.material===k.mats.haul)
const can=cans.groups.find(c=>c.simple&&Math.abs(c.z-centre.z)<.53&&Math.abs(c.x-centre.x)<.28)
assert(can)
for(let q=0;q<3;q++){
  let changes=0,was
  for(let i=0;i<=120;i++){
    const dist=1+Math.min(i,120-i)*.4
    eye.position.set(centre.x,1.67,centre.z-dist)
    eye.lookAt(centre);eye.updateMatrixWorld()
    select(i%11===0,q,true)
    assert(can.state>0)
    if(was!==undefined&&was!==can.coarse)changes++
    was=can.coarse
    for(const b of k.partitions){
      assert(b.total<=b.mesh.geometry.index.count)
      assert(b.direct<=b.total&&b.first+b.mirror<=b.total)
    }
  }
  assert.equal(changes,2)
}
console.log({cells,near,far},'Continuous near / distant / near sweep passed on all three tiers')
