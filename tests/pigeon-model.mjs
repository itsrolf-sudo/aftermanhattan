// Node 24+. Validate the actual mesh streams and pose palette without a GPU.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(n,c,next){return next(n==='three'?three:n,c)}})
const T=await import(three)
const {palette}=await import('../dist/pigeon-rig.js')
const {pigeons}=await import('../dist/pigeons.js')
const {pigeonBrain}=await import('../dist/pigeon-brain.js')
const {roosts}=await import('../dist/roosts.js')
T.TextureLoader.prototype.load=()=>new T.Texture()

const k={scene:new T.Scene(),viewportHeight:1080,pigeonWires:{perches:[],update(){}}}
const camera=new T.PerspectiveCamera(67,16/9,.055,650)
const update=pigeons(k,camera)
const [patch,...models]=k.scene.children
const reflected=models.pop()
assert.equal(reflected.layers.mask,4)
assert.equal(reflected.geometry.index.count,models[0].geometry.index.count)
assert.equal(models.length,3)
assert.ok(models.every(m=>m.isInstancedMesh&&m.material===models[0].material))
let previous=0
const triangles=[]
for(const {geometry:g} of models){
  const {position,normal,openNormal,opened,poseKey}=g.attributes
  assert.ok(g.index.count/3>previous)
  triangles.push(previous=g.index.count/3)
  assert.ok(g.index.array.every(i=>i<position.count))
  for(const [name,a] of Object.entries(g.attributes)){
    assert.ok(a.array.every(Number.isFinite),name)
    if(name!=='individual')assert.equal(a.count,position.count)
  }
  const bones=new Set()
  let span=0,length=0,rear=0,height=0
  for(let i=0;i<position.count;i++){
    for(const a of [normal,openNormal])assert.ok(Math.hypot(a.getX(i),a.getY(i),a.getZ(i))<=1.001)
    bones.add(poseKey.getX(i))
    assert.ok(poseKey.getZ(i)>=0&&poseKey.getZ(i)<=1)
    span=Math.max(span,2*Math.abs(opened.getX(i)))
    length=Math.max(length,position.getZ(i))
    rear=Math.min(rear,position.getZ(i))
    height=Math.max(height,position.getY(i))
  }
  assert.ok(span>600&&span<750&&length-rear>290&&length-rear<380&&height>220&&height<260)
  for(let n=0;n<=10;n++)assert.ok(bones.has(n),'missing joint '+n)
}
assert.ok(triangles[0]<640&&triangles[1]<4300&&triangles[2]<25000)

const rig=palette(3),tex=rig.map.image
const b=pigeonBrain(k,roosts(k)).birds[0]
assert.equal(tex.width,40)
for(let i=0;i<200;i++){
  const phase=i*Math.PI/25
  const airborne=i>=100
  Object.assign(b,{phase,stride:phase,preen:i<25?1:0,walk:i>=25&&i<75?1:0,
    crouch:i>=75&&i<100?1:0,tuck:airborne?1:0,spread:airborne?1:0,flap:i>=125?1:0})
  rig.set(1,b,i/50)
  assert.ok(tex.data.every(Number.isFinite))
  assert.equal(tex.data[316],b.spread)
  assert.ok(tex.data.slice(0,160).every(x=>x===0)&&tex.data.slice(320).every(x=>x===0))
  for(let j=0;j<13;j++)for(let r=0;r<3;r++){
    const p=160+12*j+4*r
    const mag=Math.hypot(tex.data[p],tex.data[p+1],tex.data[p+2])
    assert.ok(mag>=.01&&mag<=1.2,'invalid transform')
  }
}
const counts=()=>models.map(m=>m.count)
const person=(x,y,z,q)=>{
  camera.position.set(x,y,z);camera.updateMatrixWorld()
  update(1/60,1/60,0,q)
  for(const m of [patch,...models,reflected]){
    assert.equal(m.visible,m.count>0)
    assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  }
  return counts()
}
const [street,near,portrait]=person(-4.92,1.18,1.04,2)
assert.ok(street>0&&near+portrait>=3&&portrait<=2&&portrait>0&&patch.visible)
assert.ok(person(-4.92,1.18,1.04,0)[2]<=1)
camera.rotation.y=Math.PI
person(-4.92,1.18,1.04,2)
assert.ok(!models[2].visible)
assert.deepEqual(person(250,0,0,0),[0,0,0])
assert.ok(!patch.visible)
assert.ok(!reflected.visible)
console.log({triangles,poseCount:200,street,near,portrait})
