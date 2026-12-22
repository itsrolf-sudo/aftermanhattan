// Verify the hand's direct hinge propagation against the full Three.js
// hierarchy. A forced traversal exercises every transform from scratch.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const geometry=anatomy(),material=new T.MeshStandardMaterial()
material.userData.gloves={value:0}
const {pose,rig}=bindHand(geometry,material)
const {bones,boneMatrices}=rig,elbow=new T.Vector3()
const packed=geometry.attributes.skinIndex
assert.equal(packed.array.BYTES_PER_ELEMENT,1)
assert.equal(packed.normalized,false)
assert(packed.array.every(id=>id<bones.length))
assert.equal(geometry.compact.attributes.skinIndex,packed)
const palette=boneMatrices.slice()
const world=bones.map(()=>new T.Matrix4())
const modes=['grasp','swim','rung','phone','point','drink','brace','rest','spoon']
for(let i=0;i<4096;i++){
  const mode=modes[Math.floor(i/100)%modes.length]
  const radius=mode==='spoon'?.011:mode==='drink'?.041:mode==='rung'?.032:.017
  const breath=Math.sin(i*.03),load=.5+.42*Math.cos(i*.11)
  const pressure=mode==='phone'?.87:mode==='swim'?0:Math.min(1,(i%100)/84)
  material.userData.gloves.value=i&1
  pose(mode,pressure,radius,breath,elbow.set(.25*load,-1,.16*breath).normalize(),load)
  rig.update()
  palette.set(boneMatrices)
  for(let j=0;j<bones.length;j++)world[j].copy(bones[j].matrixWorld)
  bones[0].updateMatrixWorld(true)
  rig.update()
  for(let j=0;j<bones.length;j++)assert(world[j].equals(bones[j].matrixWorld),mode+' joint '+j)
  assert(palette.every((v,j)=>v===boneMatrices[j]),mode+' palette changed')
}
console.log('4096 poses match full matrix propagation. Joint index bytes saved',packed.array.byteLength)
