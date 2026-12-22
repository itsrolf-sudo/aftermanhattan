// Node 24+. Additional contact checks for the shaped utensil and cup.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const g=anatomy(),hand=bindHand(g,new T.MeshStandardMaterial()),bones=hand.rig.bones
const {position,normal,skinZone,tailor,skinWeight,skinIndex}=g.attributes
const V=T.Vector3,p=new V(),offset=new V(),grip=new V(),elbow=new V(0,-1,0)
assert(g.index.count/3<=4750&&g.compact.index.count/3<=2600)
hand.rig.computeBoneTexture()
assert.equal(hand.rig.boneTexture.image.width,12)

const digits=new Int8Array(position.count).fill(-1)
const nails=Array.from({length:5},()=>new Set())
for(let i=0;i<position.count;i++){
  const id=skinWeight.getX(i)>skinWeight.getY(i)?skinIndex.getX(i):skinIndex.getY(i)
  if(id>=3&&id<=15&&id%3===0)digits[i]=id/3-1
  if(skinZone.getX(i)!==1)continue
  const u=skinZone.getY(i),v=skinZone.getZ(i)
  assert(Math.abs(u)<=1&&v>=0&&v<=1)
  if(Math.abs(u)===1&&(v===0||v===1))nails[digits[i]].add(u+','+v)
}
assert(nails.every(set=>set.size===4),'Incomplete plate coordinates')
function pose(mode,f,r,load=0,breath=.4){
  hand.pose(mode,f,r,breath,elbow,load)
  hand.gripCenter(grip,r,mode)
  for(let i=0;i<5;i++){
    const cap=bones[18+i],hinge=bones[2+3*i]
    assert.equal(cap.parent,hinge.parent)
    assert(cap.position.equals(hinge.position))
    const q=cap.quaternion.clone().multiply(cap.quaternion)
    assert(q.angleTo(hinge.quaternion)<1e-6,'Knuckle cap detached')
  }
}
pose('rest',0,.017,0,0)
const resting=[2,5,8,11].map(id=>-bones[id].rotation.x)
assert(resting.every((x,i)=>!i||x>resting[i-1]))
elbow.set(.13,-1,.28).normalize()
pose('rest',.5,.017,1)
assert(resting.every((x,i)=>-bones[2+3*i].rotation.x>x+.1))
elbow.set(0,-1,0)

// Sample the same bind-space shell displacement as the skin shader.
// Measure clearance in millimetres in the carried prop's frame.
let peak=0,poses=0
for(const gloved of [false,true]){
  for(const mode of ['drink','spoon']){
    const cup=mode==='drink',radius=cup?.041:.011
    for(const force of cup?[0,.25,.5,.75,1]:[1]){
      pose(mode,force,radius,.4)
      const pads=Array(5).fill(Infinity)
      for(let i=0;i<position.count;i++){
        if(gloved&&skinZone.getX(i)===1)continue
        p.fromBufferAttribute(position,i)
        if(gloved)p.addScaledVector(offset.fromBufferAttribute(normal,i),tailor.getZ(i)*.001)
        hand.mesh.applyBoneTransform(i,p).sub(grip).multiplyScalar(1000)
        let gap
        if(cup){
          const h=-p.x,d=Math.hypot(p.y,p.z)
          if(h< -50||h>51)continue
          const wall=39+3*T.MathUtils.clamp((h+46)/91,0,1)
          gap=d-wall
          assert(Math.hypot(h-48,d-41)>3,'Hand caught on rolled rim')
        }else{
          // Sample the oval section through the field spoon's neck and
          // widened end. Scale the ellipse residual by its minor radius.
          const y=p.x+133
          if(y<64||y>162)continue
          const a=Math.max(0,(109-y)/45),b=Math.max(0,(y-109)/53)
          const w=9-4*a+2*b,d=3-a+b,z=1+3*a-b
          gap=d*(Math.hypot(p.y/w,(p.z-z)/d)-1)
        }
        peak=Math.max(peak,-gap)
        const digit=digits[i]
        if(digit>=0)pads[digit]=Math.min(pads[digit],gap)
      }
      assert(peak<2,mode+' excessive compression, '+peak+' mm')
      if(force===1)assert(pads.every(d=>Math.abs(d)<2),mode+' missed contact '+pads)
      if(!force)assert(pads.every(d=>d>2),'Grip never released')
      poses++
    }
  }
}

// A switch in grip type invalidates the stationary grip even if the
// fixture radius is identical. Elbow motion alone must leave it planted.
pose('rung',1,.034)
const first=bones[1].quaternion.clone()
pose('drink',1,.034)
assert(first.angleTo(bones[1].quaternion)>.001)
first.copy(bones[1].quaternion)
elbow.set(.2,-1,.4).normalize()
pose('drink',1,.034,.85,-.7)
assert(first.equals(bones[1].quaternion))
console.log('Nails, resting cascade and knuckle helpers passed.',poses,
  'food and drink grips, maximum sampled compression',peak.toFixed(2),'mm')
