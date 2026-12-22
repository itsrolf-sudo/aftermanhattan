// Regress the skinned surface at both index densities. A correct local
// fingertip rotation alone cannot guarantee a seated keratin plate.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const g=anatomy(),hand=bindHand(g,new T.MeshStandardMaterial())
const {bones}=hand.rig
const {position,normal,skinZone,skinWeight,skinIndex}=g.attributes
const {smoothstep,clamp}=T.MathUtils
const p=new T.Vector3(),n=p.clone(),dir=p.clone(),ray=new T.Raycaster()
const elbow=new T.Vector3(.13,-1,.38).normalize()
const surface=new T.Mesh(g.clone())
const posed=surface.geometry.attributes.position
let peak=0,tested=0
for(const mode of ['swim','brace','drink','rung','point','phone','grasp','spoon']){
  hand.pose(mode,1,mode==='drink'?.041:mode==='rung'?.027:.013,.1,elbow,.57)
  for(let i=0;i<position.count;i++){
    // Reconstruct the GPU normal before normalization by subtracting
    // two positions with identical skin weights. Replicate skin.js.
    hand.mesh.getVertexPosition(i,p)
    n.fromBufferAttribute(position,i).add(dir.fromBufferAttribute(normal,i))
    hand.mesh.applyBoneTransform(i,n).sub(p)
    const strain=clamp(1-n.lengthSq(),0,.65)
    const cap=(1-skinZone.getX(i))*(1-smoothstep(skinZone.getY(i),.04,.54))*
      smoothstep(normal.getZ(i),.36,.86)*smoothstep(position.getY(i),-.03,0)
    const amount=.0048*strain*cap
    peak=Math.max(peak,amount*n.length())
    p.addScaledVector(n,amount)
    posed.setXYZ(i,p.x,p.y,p.z)
  }
  surface.geometry.computeBoundingSphere()
  for(const lod of [g,g.compact]){
    // Intersect the flesh alone. The ray points into the current
    // phalanx along the nail axis, even with a fully opposed thumb.
    surface.geometry.setIndex(lod.index)
    surface.geometry.setDrawRange(0,lod.gloveCount)
    for(let i=0;i<position.count;i++){
      if(!skinZone.getX(i))continue
      assert.equal(skinWeight.getX(i),1,'Flexible nail root')
      const id=skinIndex.getX(i)
      assert(id>=3&&id<=15&&id%3===0)
      const u=skinZone.getY(i),v=skinZone.getZ(i)
      const border=Math.abs(u)===1||v===0||v===1
      if(!border&&u!==0)continue
      p.fromBufferAttribute(posed,i)
      dir.set(0,0,1).transformDirection(bones[id].matrixWorld)
      ray.set(p.addScaledVector(dir,.01),dir.negate())
      const hit=ray.intersectObject(surface)[0]
      assert(hit,mode+' missing bed at '+i)
      const gap=hit.distance-.01
      if(border)assert(gap<=0,mode+' floating plate edge at '+i)
      else assert(gap>0&&gap<.002,mode+' buried or detached nail at '+i)
      tested++
    }
  }
}
assert(peak>.0005&&peak<.002)

// Blend after a previously locked drink pose and return to the same
// grip, checking every local finger transform against the two endpoints.
function rotations(mode,mix=0){
  hand.pose(mode,1,.041,.11,elbow,.42,mix)
  return bones.slice(1,16).map(bone=>bone.quaternion.clone())
}
const tap=rotations('point'),cup=rotations('drink')
for(let j=16;j>=0;j--){
  const mix=j/16,pose=rotations('drink',mix)
  for(let i=0;i<pose.length;i++){
    const expected=cup[i].clone().slerp(tap[i],mix)
    assert(pose[i].angleTo(expected)<1e-6,'Discontinuity during cup handoff')
  }
}
console.log(tested,'nail samples across both LODs and 17 grip blends passed.',
  'Peak volume correction',(1000*peak).toFixed(2),'mm')
