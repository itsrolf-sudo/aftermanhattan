// Inspect the actual pastry and sandwich sweeps before the kit packs
// them. Their crown must face the player in BOTH index streams.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const context=new Proxy({
  measureText:()=>({width:67}),
  getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})
},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {interior}=await import('../dist/interior.js')
const {coffeeHouse}=await import('../dist/mercer.js')
const {foodMaterial}=await import('../dist/food.js')
const k=createKit(new T.Scene()),mesh=k.mesh,prior=new WeakMap()
const counts=new Map(),batch=foodMaterial(k)
assert(batch.normalMap&&batch.map&&!batch.transparent)
let crowns=0,coarse=0
function inspect(g,name,indices){
  const {position}=g.attributes
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let up=0,down=0
  for(let j=0;j<indices.length;j+=3){
    a.fromBufferAttribute(position,indices[j])
    b.fromBufferAttribute(position,indices[j+1])
    c.fromBufferAttribute(position,indices[j+2])
    const y=b.sub(a).cross(c.sub(a)).y
    assert(Number.isFinite(y),name+' has an invalid vertex or index')
    if(y>0)up+=y
    else down-=y
  }
  if(g.type==='PlaneGeometry'&&(name==='pastry'||name==='roll')&&g.boundingBox.min.y>.04){
    // Only the rolled undercut of each shoulder should face down.
    assert(up>.025&&down<up*.2,'Sandwich top faces inward or no longer covers lunch meat')
    crowns++
  }
}
k.mesh=(g,x,y,z,col,mat,...angles)=>{
  const name=g.userData.ingredient
  if(name){
    assert.equal(mat,batch)
    counts.set(name,(counts.get(name)||0)+1)
    const {uv,normal}=g.attributes
    if(prior.has(g))assert.deepEqual(uv.array,prior.get(g),'Repeated ingredients were remapped')
    else{
      prior.set(g,uv.array.slice())
      assert(normal.array.every(Number.isFinite))
      for(let axis=0;axis<2;axis++){
        const cell=Math.floor(uv.array[axis]*4)
        for(let j=axis;j<uv.array.length;j+=2){
          const f=uv.array[j]*4-cell
          assert(f>.03&&f<.97,name+' UV crosses a gutter')
        }
      }
      g.computeBoundingBox()
      inspect(g,name,g.index.array)
      if(g.userData.farIndex){
        assert(g.userData.farIndex.length<g.index.count)
        inspect(g,name,g.userData.farIndex)
        coarse++
      }
    }
  }
  mesh(g,x,y,z,col,mat,...angles)
}
for(const [kind,x,z] of [['bodega',-10,-6],['deli',10,-18],['cafe',10,-56]]){
  k.at(x,0,z,-Math.sign(x)*Math.PI/2,()=>{
    if(kind==='cafe')coffeeHouse(k)
    else interior(k,{kind})
  })
  k.batch()
}
for(const name of ['pastry','roll','crumb','cocoa','coffee','ham','lettuce','slice','orange','tomato'])
  assert(counts.has(name),name+' missing from all display cases')
assert(crowns>0&&coarse>0)
console.log('Shared ingredient material, UV gutters, upward-facing crusts and reduced indices passed',
  {crowns,coarse,placements:Object.fromEntries(counts)})
