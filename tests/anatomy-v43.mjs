// Validate the active skinned surface rather than the joint angles.
// A crease can fold back on itself even with perfect fingertip contact.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const g=anatomy(),hand=bindHand(g,new T.MeshStandardMaterial())
const {position,normal,skinIndex,skinZone,tailor}=g.attributes
const V=T.Vector3,a=new V(),b=new V(),elbow=new V(.23,-1,.47).normalize()
const points=Array.from({length:position.count},()=>new V())
const normals=points.map(()=>new V())
let sampled=0
for(const mode of ['grasp','spoon','phone','swim']){
  hand.pose(mode,1,mode==='spoon'?.011:.013,.1,elbow,.57)
  for(let i=0;i<points.length;i++){
    const p=hand.mesh.getVertexPosition(i,points[i])
    const n=normals[i].fromBufferAttribute(normal,i).add(a.fromBufferAttribute(position,i))
    hand.mesh.applyBoneTransform(i,n).sub(p)
  }
  // Compare smooth and geometric normals before the volume correction.
  for(let j=0;j<g.gloveCount;j+=3){
    const [x,y,z]=g.index.array.subarray(j,j+3)
    a.subVectors(points[y],points[x]).cross(b.subVectors(points[z],points[x]))
    b.addVectors(normals[x],normals[y]).add(normals[z])
    assert(a.dot(b)>0,mode+' reversed fold at '+j/3)
    sampled++
  }
}
console.log(sampled,'skinned faces agree with their shading normals in four poses')

// Test the grip hand as the relay moves with the eye. Distances are
// to the enclosing case dimensions. The bevel and corner radii vary.
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {manipulation}=await import('../dist/manipulation.js')
const k=createKit(new T.Scene()),camera=new T.PerspectiveCamera(75,16/9,.055,650)
k.weather={daylight:1,rain:0,wind:.2,hour:12}
const pose=climbingBody(k,camera),rig=k.scene.getObjectByName('Ladder grip')
const left=rig.children[0].children[1].getObjectByName('Carpus and digits')
const relay=rig.getObjectByName('Lower East Side relay')
const motion=manipulation(k,new V(),camera.position,()=>[],()=>[],()=>{})
const local=new T.Matrix4(),vel=new V()
let t=0,peak=0
for(const glove of [false,true])for(const pitch of [-1.38,0,1.35]){
  k.gloves=glove
  motion.reset()
  camera.rotation.set(pitch,.21,-.03,'YXZ')
  motion.phoneToggle()
  for(let j=0;j<36;j++){
    motion.tick(1/60,0,0,false,null,null,vel)
    pose(null,t+=1/60,1/60)
    rig.updateMatrixWorld(true)
  }
  assert(relay.visible)
  local.copy(relay.matrixWorld).invert().multiply(left.matrixWorld)
  const gaps=Array(5).fill(Infinity)
  for(let i=0;i<points.length;i++){
    if(skinZone.getX(i))continue
    const id=skinIndex.getY(i)
    if(id%3!==0||id===0||id>15)continue
    a.fromBufferAttribute(position,i)
    if(glove)a.addScaledVector(b.fromBufferAttribute(normal,i),tailor.getZ(i)*.001)
    left.applyBoneTransform(i,a).applyMatrix4(local)
    const gap=Math.max(Math.abs(a.x)-.037,Math.abs(a.y)-.076,Math.abs(a.z)-.0055)
    gaps[id/3-1]=Math.min(gap,gaps[id/3-1])
  }
  for(const gap of gaps)peak=Math.max(peak,Math.abs(gap))
  assert(peak<.0006,'Phone grip gap '+gaps)
  // The thumbnail faces the eye and the pulp bears against the glass.
  a.set(0,0,1).transformDirection(left.skeleton.bones[15].matrixWorld).transformDirection(local)
  assert(a.z>.55,'Thumb resting on the side of the pad')
}
console.log('Phone grip at three pitches, gloved and bare, peak case clearance', (peak*1000).toFixed(2),'mm')
