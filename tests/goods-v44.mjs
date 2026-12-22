// Run with Node 24+. Check the real retail builders and buffers without a GPU.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {item,chips,stockShelf,coolerRow,impulse}=await import('../dist/goods.js')

const materials=new Set(),models=new Set(),textures=[]
let latest
const kit={
  loader:{load(url){textures.push(url);return new T.Texture()}},
  world:()=>({x:-2}),shadow(){},
  mesh(g,x,y,z,tint,material,rx,ry,rz){
    for(const n of [x,y,z,rx,ry,rz])assert(Number.isFinite(n))
    materials.add(material)
    models.add(g)
    latest=g
  }
}
const types=['chips','cereal','bar','tin','jar','can','bottle','carton','sauce','soap','box']
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3()
for(const type of types)for(let i=0;i<8;i++)for(const damaged of [false,true]){
  const place=()=>item(kit,type,0,0,0,i,0,1,damaged)
  place()
  const original=latest
  place()
  assert.equal(original,latest,'reuse mesh for repeated facings')
  const pos=original.attributes.position
  if(type==='bottle'){
    const far=original.userData.shelfIndex
    assert.equal(far.length,76*3)
    assert(far.every(i=>i>=0&&i<pos.count))
  }
  if(type==='chips'){
    // Front and back seals must align even on a crumpled bag.
    for(let j=0;j<7;j++)for(let l=0;l<7;l++){
      if(j*l*(6-j)*(6-l)!==0)continue
      A.fromBufferAttribute(pos,j*7+l)
      B.fromBufferAttribute(pos,49+j*7+6-l)
      assert(A.distanceTo(B)<1e-7,'open bag seam')
    }
  }
}
for(let i=0;i<8;i++){
  for(let j=0;j<5;j++)chips(kit,j*.197,0,0,i)
  impulse(kit,0,0,0,i)
}
for(let style=0;style<3;style++)for(let bay=0;bay<3;bay++)for(let j=0;j<6;j++)coolerRow(kit,0,0,bay,j,style)
for(let rack=0;rack<10;rack++)for(let j=0;j<6;j++)stockShelf(kit,rack<5?2:4,0,j,rack>=5)
let triangles=0,vertices=0
for(const g of models){
  const {position,normal,color,uv}=g.attributes
  assert.equal(position.count,normal.count)
  vertices+=position.count
  triangles+=g.index.count/3
  g.computeBoundingBox()
  if(position.count!==4)assert(Math.abs(g.boundingBox.min.y)<1e-6,'stock not resting on shelf')
  for(const n of uv.array)assert(n>=0&&n<=1,'UV outside print atlas')
  for(const n of color.array)assert(n>=0&&n<=1,'invalid vertex coloration')
  for(let j=0;j<normal.count;j++)assert(Math.abs(N.fromBufferAttribute(normal,j).length()-1)<1e-5)
  for(let j=0;j<g.index.count;j+=3){
    const [a,b,c]=g.index.array.subarray(j,j+3)
    A.fromBufferAttribute(position,a)
    B.fromBufferAttribute(position,b).sub(A)
    C.fromBufferAttribute(position,c).sub(A)
    const cross=B.cross(C)
    assert(cross.lengthSq()>1e-18,'degenerate package triangle')
    N.fromBufferAttribute(normal,a).add(A.fromBufferAttribute(normal,b)).add(C.fromBufferAttribute(normal,c))
    assert(cross.dot(N)>0,'inverted package normal')
  }
}
// Original v43 budget for this mixed stock fixture, including damaged,
// stacked, sideways and reduced-detail stock in the back rows.
assert(models.size<=281)
assert(triangles<=17794)
assert(vertices<=19554)
assert.equal(materials.size,1)
assert.deepEqual(textures,['assets/goods.webp'])
const [mat]=materials
assert.equal(mat.transparent,false)
assert.equal(mat.roughnessMap,mat.metalnessMap)
for(const t of [mat.normalMap,mat.roughnessMap])assert.equal(t.image.data.byteLength,512*512*4)
console.log({uniqueMeshes:models.size,triangles,vertices})
