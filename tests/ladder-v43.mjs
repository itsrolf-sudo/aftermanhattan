// Sweep the posed skin through the actual support profiles, including
// intermediate rungs between catches. tests/motion.mjs separately exercises
// the controller, camera, boot timing and all 68 routes in the district.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import('../dist/kit.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {mount,advance}=await import('../dist/motion.js')
const V=T.Vector3,point=new V(),feet=new V(),normal=new V()
const k=createKit(new T.Scene()),camera=new T.PerspectiveCamera(67,16/9,.055,650)
const pose=climbingBody(k,camera),rig=k.scene.getObjectByName('Ladder grip')
const skins=rig.children[0].children.slice(1).map(o=>o.getObjectByName('Carpus and digits'))
const snd={step(){}},contact=()=>({feet:new V()})
let worstBar=0,worstPipe=0,planted=0,swings=0
for(const [base,height,dist,rail] of [[1,5.28,.97,.345],[0,1,1.07,.292],[1,8.41,1.49,.365]]){
  const l={a:new V(0,base,0),b:new V(0,height,-dist)}
  for(const down of [false,true])for(const portrait of [false,true]){
    feet.copy(down?l.b:l.a)
    if(!down&&!base)feet.y=-1.27
    const a=mount(l,down,feet,0,0),dt=1/(portrait?60:96)
    if(portrait)a.halfSpan=a.swim?.081:.104
    k.gloves=down
    let frame=0
    while(!advance(a,feet,dt,snd,contact)){
      if(a.blend!==1)continue
      camera.position.copy(feet)
      camera.position.x+=a.sway
      camera.position.z-=a.lean
      camera.position.y+=1.68-a.duck
      camera.rotation.set(down?-.67:.1,0,0)
      pose(a,a.time,dt)
      rig.updateMatrixWorld(true)
      assert(a.hands.some(h=>h.free===0&&h.release===0),'No planted hand')
      frame++
      for(const [i,hand] of a.hands.entries()){
        const skin=skins[i]
        const {position,skinZone,normal:n,tailor}=skin.geometry.attributes
        // The resolved socket sits on the rung axis, including mirrors.
        if(!hand.free){
          const radius=T.MathUtils.lerp(a.swim?.030:a.fire?.027:.037,a.swim?.032:a.fire?.044:.049,hand.rail)
          point.set(0,.085,-radius-.014).applyMatrix4(skin.matrixWorld)
          assert(point.distanceTo(hand)<1e-6,'Loaded socket moved')
          planted++
        }else if(hand.rail>0&&hand.rail<1)swings++
        // Advance the sample offset to cover the full index range.
        for(let m=frame%11;m<position.count;m+=11){
          if(k.gloves&&skinZone.getX(m)===1)continue
          point.fromBufferAttribute(position,m)
          if(k.gloves)point.addScaledVector(normal.fromBufferAttribute(n,m),tailor.getZ(m)*.001)
          skin.applyBoneTransform(m,point).applyMatrix4(skin.matrixWorld)
          const z=point.z-a.center.z,x=Math.abs(point.x)-rail
          const y=point.y-a.datum,r=Math.round(y/a.spacing),dy=Math.abs(y-r*a.spacing)
          const pipe=a.swim?.032-Math.hypot(x,z):Math.min((a.fire?.033:.030)-Math.abs(x),(a.fire?.033:.0415)-Math.abs(z))
          worstPipe=Math.max(worstPipe,pipe)
          if(x>0||r<a.first||r>a.last)continue
          // Rod on the fire escape, serrated treads at the dock,
          // extruded metal treads in the service alley.
          const bar=a.fire?.027-Math.hypot(dy,z):a.swim?Math.min(.026-Math.abs(z),.022-dy):Math.min(.032-Math.abs(z),.023-dy)
          worstBar=Math.max(worstBar,bar)
        }
      }
    }
  }
}
console.log(planted,'planted sockets,',swings,'diagonal transfer samples, sampled compression in mm',
  (worstBar*1000).toFixed(2),'treads,',(worstPipe*1000).toFixed(2),'rails')
assert(planted>2000&&swings>80)
assert(worstBar<.005&&worstPipe<.005,'Through a rung or upright')
