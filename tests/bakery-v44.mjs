// Run against the real shop geometry, including the transforms of the pans.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const {orchard}=await import('../dist/bakery.js')
const {food,foodMaterial}=await import('../dist/food.js')
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const records=[],loads=[]
let batch,pan
const k={
  at(x,y,z,ry,fn){
    pan={x,y,z,ry}
    assert.equal(y,.0555)
    fn()
  },
  loader:{load(url){loads.push(url);return new T.Texture()}},
  mesh(g,x,y,z,color,m,rx,ry,rz){
    assert.equal(m,batch)
    const name=g.userData.ingredient
    const {position,uv}=g.attributes
    if(!g.attributes.normal)g.computeVertexNormals()
    const a=new T.Vector3()
    const rot=new T.Euler(rx,ry,rz)
    let tile
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i).applyEuler(rot)
      a.x+=x;a.y+=y;a.z+=z
      // The outer pan has 22 sides. The dark inner disk is the stain.
      assert(Math.hypot(a.x,a.z)<.227*Math.cos(Math.PI/22),name+' must fit the pan')
      assert(a.y>=-1e-6&&a.y<.041,name+' exceeds vertical bounds')
      const u=uv.getX(i)*4,v=uv.getY(i)*4
      for(const t of [u,v]){
        const f=t-Math.floor(t)
        assert(f>=.039&&f<=.961,'Unsafe atlas border')
      }
      const slot=Math.floor(u)+(3-Math.floor(v))*4
      tile??=slot
      assert.equal(slot,tile)
    }
    const far=g.userData.shelfIndex
    if(far){
      assert(far.length<g.index.count&&far.length%3===0)
      assert(far.every(i=>i>=0&&i<position.count))
    }
    records.push({name,pan,tile,triangles:g.index.count/3,far:(far?.length??g.index.count)/3})
  }
}
batch=foodMaterial(k);orchard(k)
assert.deepEqual(loads,['assets/kitchen.webp','assets/kitchen-n.webp'])
assert.equal(new Set(records.map(r=>r.pan)).size,3)
for(const key of ['cheese','sauce','crust']){
  assert.equal(new Set(records.filter(r=>r.name===key).map(r=>r.pan)).size,3)
}
assert.equal(records.filter(r=>r.name==='pepperoni').length,26)
assert.equal(records.filter(r=>r.name==='slice').length,2)
const triangles=records.reduce((s,v)=>s+v.triangles,0)
assert(triangles<4700)
assert(records.reduce((s,v)=>s+v.far,0)<triangles*.56)
const test=new T.PlaneGeometry(.09,.09)
food(k,test,'sauce',0,.01,0,0xffffff,-Math.PI/2)
const baked=test.attributes.uv.array.slice()
food(k,test,'sauce',0,.01,0,0xffffff,-Math.PI/2)
assert.deepEqual(test.attributes.uv.array,baked)
assert.throws(()=>food(k,test,'cheese'),/baked UVs/)
for(const [i,url] of loads.entries()){
  const img=await loadImage(new URL('../dist/'+url,import.meta.url).pathname)
  const size=i?512:768
  assert.equal(img.width,size);assert.equal(img.height,size)
  if(!i)continue
  const ctx=createCanvas(size,size).getContext('2d')
  ctx.drawImage(img,0,0)
  const rough=t=>{
    const d=ctx.getImageData(8+128*t,8,112,112).data
    let total=0
    for(let k=2;k<d.length;k+=4)total+=d[k]
    return total/(d.length/4*255)
  }
  assert(rough(1)>rough(0)+.23&&rough(1)>rough(2)+.23,'Crust must be drier than cheese or sausage')
}
console.log('Three pie portions,',triangles,'triangles, shared texture pair and insulated UVs')
