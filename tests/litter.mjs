// Node 24+. Exercise the game meshes' actual seam and collision surveys.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {street,registerStandards}=await import('../dist/street.js')
const {levelAt}=await import('../dist/water.js')
const {litterField}=await import('../dist/litter.js')
const k=createKit(new T.Scene())
district(k)
k.batch()
registerStandards(k)
k.waterField={levelAt}
k.weather={rain:0}
const streetKit=createKit(new T.Scene())
streetKit.batch('Walks')
street(streetKit)
streetKit.batch()
// Every municipal fixture must stay passive under every lighting preset.
assert.equal(streetKit.lights.length,0)
assert.equal(streetKit.halos.length,0)
assert.equal(streetKit.dynamic.length,0)
let fixtureTris=0,streetStock=0
streetKit.scene.traverse(o=>{
  assert(!o.isLight)
  if(!o.material)return
  // Transparent, black 64px contact decals are the only unlit material.
  if(o.material.isMeshBasicMaterial){
    assert(o.material.transparent&&!o.material.depthWrite&&o.material.map.image.width===64)
    return
  }
  assert(o.material.isMeshStandardMaterial,o.material.type)
  assert(!o.material.emissiveMap&&!o.material.emissive.getHex())
  fixtureTris+=o.geometry.index.count/3
  if(o.material===streetKit.mats.haul||o.material===streetKit.mats.galvanized)streetStock+=o.geometry.index.count/3
})
assert(streetStock>0&&fixtureTris-streetStock<30000&&fixtureTris<39000)
const count=k.walls.filter(b=>b.salvage).length
console.log('Passive street triangles',fixtureTris,'new solid props',count)
const home=new T.Vector3(-4.8,2.67,4)
const a=litterField(k)
console.log('Loaded',a.items.length,'objects,',k.salvageBounds.length,'dock arrangements,',k.looseHardware.length+k.salvageRattle.length,'rattle sources')
assert(a.items.length>=65&&a.items.length<=80)
assert.equal(new Set(a.items.map(o=>o.kind)).size,8)
const still=a.items.map(b=>b.pos.clone())
for(let i=0;i<180;i++)a.update(i/60,1/60,0,home,2)
for(let j=0;j<still.length;j++)assert(a.items[j].pos.equals(still[j]))
a.update(4,0,1,home,2)
for(let j=0;j<still.length;j++)assert(a.items[j].pos.equals(still[j]))
const sound=new Set()
k.litterSound=(kind,event,x,y,z,energy)=>{
  assert(Number.isFinite(x+y+z+energy)&&energy>0&&energy<=1)
  sound.add(event)
}
const places=[[0,3],[0,-13],[0,-28],[0,-54],[0,-72],[0,-90],[21,-10],[-21,-68]]
const flew=new Set(),water=new Set()
let worst=0,where='',samples=0,elapsed=0
for(const [x,z] of places){
  const eye=new T.Vector3(x,2.68,z)
  const field=litterField(k)
  const last=field.items.map(o=>o.pos.clone())
  const tmp=new T.Object3D()
  let draws=0,stamps=0
  const drips={setMatrixAt(i,m){assert(i<72&&m.elements.every(Number.isFinite));draws++}}
  const patch={set(x,z,r,s){assert(r>0&&s>0&&Number.isFinite(x+z+r+s));stamps++}}
  for(let i=0;i<2400;i++){
    const t=i/60
    k.weather.rain=i<1050?.03:.9
    const t0=performance.now()
    field.update(t,1/60,.78+.22*Math.sin(.89*t),eye,2)
    elapsed+=performance.now()-t0;samples++
    draws=stamps=0
    assert.equal(field.surface(patch,drips,tmp,0,2),draws)
    assert(stamps<=88)
    for(let j=0;j<field.items.length;j++){
      const b=field.items[j],p=b.pos
      if(!b.visible)continue
      if(b.air&&p.y>1.16)flew.add(b.kind)
      if(b.water)water.add(b.kind)
      assert(Number.isFinite(p.x+p.y+p.z+b.flutter)&&Math.abs(b.rot.length()-1)<1e-5)
      assert(p.y<3.7&&p.y> -5.86)
      if(b.floor>0&&!b.water)assert(p.y>=b.floor-.002)
      const d=p.distanceTo(last[j])
      if(d>worst){worst=d;where=JSON.stringify([x,z,i,j,b.kind,last[j],p])}
      last[j].copy(p)
    }
  }
}
console.log({samples,meanPhysicsMs:elapsed/samples,worst,where,flew,water,sound})
assert(worst<.26,where)
assert.equal(water.size,8)
for(const e of ['impact','flutter','roll','scrape','splash'])assert(sound.has(e),e)
// Force the same small fall for the three absorption cases.
for(const b of a.items){
  if(b.kind==='paper'||b.kind==='can'||b.kind==='bottle'){
    b.pos.set(0,.64,0)
    b.floor=-10;b.asleep=false;b.grounded=false;b.air=true
    b.vel.set(0,-.1,0)
  }
}
for(let i=0;i<2160;i++)a.update(5+i/60,1/60,0,home,1)
for(const o of a.items){
  if(o.kind==='paper')assert(o.water&&o.pos.y< -1)
  if(o.kind==='bottle')assert(o.water&&Math.abs(o.pos.y)<.09)
  if(o.kind==='can')assert(o.water&&o.submerged>o.draft)
}
console.log('Pause, wind, motion limits, spray pool, water entry, flotation, absorption and sinking passed.')
// An inactive sector should resume from its retained pose, even after a
// long absence. Never integrate seconds of hidden motion in the first tick.
const dormant=litterField(k),far=new T.Vector3(120,4,120)
const batch=dormant.items.slice()
for(let i=1;i<=600;i++)dormant.update(i/60,1/60,1,far,2)
for(const [j,o] of batch.entries()){
  assert(!o.visible&&o.pos.equals(still[j]))
  assert.equal(o.delay,0)
}
for(const hz of [30,60,90,120]){
  for(let i=0;i<hz*3;i++)dormant.update(10+i/hz,1/hz,.81,home,1)
  assert.equal(dormant.items.length,batch.length)
  for(const [j,o] of batch.entries()){
    assert.equal(o,dormant.items[j])
    assert(o.delay<.22&&Number.isFinite(o.pos.lengthSq()))
  }
}
console.log('Remote sleep, object identity and mixed render cadences passed.')
