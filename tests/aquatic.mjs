// Project the whole posed rig at the endpoints of a swim. A camera looking
// almost straight down used to see the hands arrive in the middle of a frame.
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
const k=createKit(new T.Scene()),v=new T.Vector3()
const hull={x:0,y:-1,z:-1,dx:2,dy:2,dz:.1}
k.diveSolids=[hull]
const p=player(k,{step(){},effect(){}})
const camera=new T.PerspectiveCamera(79,9/16,.055,650)
const pose=climbingBody(k,camera)
const rig=k.scene.getObjectByName('Ladder grip')
p.setView(5)
let t=0
function draw(){
  camera.updateMatrixWorld()
  pose(null,t+=1/60,1/60)
  k.scene.updateMatrixWorld()
}
Object.assign(k.pov,{yaw:0,swim:.01,swimming:true,pace:0})
camera.position.set(0,.37,0)
for(const aspect of [2.3,16/9,9/16]){
  camera.aspect=aspect
  camera.updateProjectionMatrix()
  for(const pitch of [1.53,0,-.48,-.95,-1.31,-1.53]){
    camera.rotation.set(pitch,0,.01,'YXZ')
    draw()
    rig.traverseVisible(o=>{
      if(!o.isMesh)return
      for(let i=0;i<o.geometry.attributes.position.count;i++){
        o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).project(camera)
        assert(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1,'Visible arm on water entry')
      }
    })
  }
}

// A submerged obstacle registered only with the diving controller.
// Sample the skin and jacket, including both mirrored arms, on each stroke.
camera.rotation.set(0,0,0)
Object.assign(k.pov,{swim:1,pace:1})
let far=0
for(const distance of [.27,.32,.42,.55,.65,.75,1]){
  hull.z=-distance-hull.dz
  for(const y of [-1,.36]){
    camera.position.y=y
    for(let j=0;j<60;j++){
      k.pov.stroke=j/60
      draw()
      assert(rig.visible)
      rig.traverseVisible(o=>{
        if(!o.isMesh)return
        for(let i=0;i<o.geometry.attributes.position.count;i+=17){
          o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld)
          assert(-v.z<distance,'Swimmer penetrated hull')
          far=Math.max(far,-v.z)
        }
      })
    }
  }
}
assert(far>.71,'Open water should allow full extension')
console.log('Swim entry framing and submerged hull clearance passed.')
