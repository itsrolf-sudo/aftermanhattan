// Sweep both palm frames through complete periodic strokes. Check the
// deviation about each wrist axis separately, including the wrap at phase 1.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import('../dist/kit.js')
const {player}=await import('../dist/player.js')
const {climbingBody}=await import('../dist/climb-body.js')
const k=createKit(new T.Scene()),p=player(k,{step(){},effect(){}})
const camera=new T.PerspectiveCamera(79,9/16,.055,650)
const pose=climbingBody(k,camera)
const arms=[]
k.scene.traverse(skin=>{
  if(skin.name!=='Carpus and digits')return
  const hand=skin.parent
  arms.push({skin,hand,sleeve:hand.parent.getObjectByName('Storm sleeve'),last:new T.Quaternion()})
})
assert.equal(arms.length,2)
p.setView(5)
const v=new T.Vector3(),inverse=new T.Quaternion()
Object.assign(k.pov,{yaw:0,swim:1,swimming:true,velocity:new T.Vector3()})
let t=0,samples=0,side=0,flex=0,step=0,clearance=1
for(const eye of [-1,.36,.1])for(const tilt of [0,1.53,-1.53]){
  camera.rotation.set(tilt,0,0,'YXZ')
  camera.position.y=eye
  camera.updateMatrixWorld()
  for(const [x,y,z,pace] of [[0,0,-1,1],[0,-1.8,0,1],[0,1.7,0,1],
    [1,0,0,1],[0,0,1,1],[0,0,0,0],[.6,0,-.7,.7]]){
    k.pov.pace=pace
    k.pov.velocity.set(x,y,z)
    k.dive.vertical=y
    t+=1
    const dt=1/(90*(.29+.46*pace))
    for(let j=0;j<=90;j++){
      k.pov.stroke=(j%90)/90
      pose(null,t+=dt,dt)
      k.scene.updateMatrixWorld()
      for(const {hand,skin,sleeve,last} of arms){
        if(j)step=Math.max(step,hand.quaternion.angleTo(last))
        last.copy(hand.quaternion)
        v.set(0,.278,0).applyMatrix4(sleeve.matrix).sub(hand.position).negate()
        assert(Math.abs(v.length()-.294)<1e-6)
        v.normalize().applyQuaternion(inverse.copy(hand.quaternion).invert())
        assert(v.y>0,'Inverted palm')
        side=Math.max(side,Math.abs(v.x))
        flex=Math.max(flex,Math.abs(v.z))
        for(let m=0;m<skin.geometry.attributes.position.count;m+=29){
          skin.getVertexPosition(m,v).applyQuaternion(hand.quaternion).add(hand.position)
          clearance=Math.min(clearance,v.x)
        }
        samples++
      }
    }
  }
}
assert(side<.34&&flex<.54,'Excessive wrist deviation')
assert(step<.15,'Wrist snap in continuous stroke')
assert(clearance>.003,'Hands cross on recovery')
// Treading half a cycle apart at the same timestamp reverses flow
// without changing load, breathing or either elbow's hand clock.
k.pov.velocity.setScalar(0)
k.pov.pace=0
t+=1
function scull(phase){
  k.pov.stroke=phase
  pose(null,t,0)
  return arms.map(({skin})=>[1,10].map(id=>-skin.skeleton.bones[id].rotation.x))
}
const out=scull(0),back=scull(.5)
for(let i=0;i<2;i++){
  assert(out[i][0]<back[i][0]&&out[i][1]>back[i][1],'Index and little finger must respond to opposite edges')
}
assert.deepEqual(out,scull(0),'Repeated pose changed the water load')
console.log({samples,lateralDeg:Math.asin(side)*180/Math.PI,flexDeg:Math.asin(flex)*180/Math.PI,
  maxStepDeg:step*180/Math.PI,midlineClearanceMm:clearance*1000})
