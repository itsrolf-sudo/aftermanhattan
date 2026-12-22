// Isolate portrait dive poses when a slow frame is found in hands.cjs.
// DIST=/path/to/dist node tests/dive-pose.mjs (Node 24+).
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.env.DIST?pathToFileURL(resolve(process.env.DIST)+'/'):new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',root).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const T=await import(three)
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import(new URL('kit.js',root))
const {player}=await import(new URL('player.js',root))
const {climbingBody}=await import(new URL('climb-body.js',root))
const {levelAt}=await import(new URL('water.js',root))

const k=createKit(new T.Scene()),dt=1/60
const p=player(k,{step(){},effect(){}})
const camera=new T.PerspectiveCamera(79,9/16,.055,650)
k.viewportHeight=416
const pose=climbingBody(k,camera)
let time=18,n=0,contact=0
const state=new T.Vector3()
k.depths={releaseAir(){}}
k.waterField={levelAt,hand(i,t,v){contact|=1<<i;state.copy(v)}}
const wall=new Float64Array(12000)
// Query outside the wall timer. Coarse per-thread accounting can help
// distinguish a long pause from sustained calculation on a busy host.
let maxThreadMs=0

for(let i=-20;i<200;i++){
  p.keys.KeyW=false
  p.setView(5)
  p.feet.set(-2.15,-1.27,-3.85)
  p.look(p.yaw-.06,p.pitch+.41)
  for(let j=0;j<18;j++)p.update(time+=dt,dt)
  p.keys.KeyC=true
  for(let j=0;j<93;j++)p.update(time+=dt,dt)
  p.keys.KeyC=false
  p.keys.KeyW=true
  for(let j=0;j<60;j++){
    p.update(time+=dt,dt)
    camera.position.copy(p.eye)
    camera.rotation.set(p.lens.pitch,p.lens.yaw,p.lens.roll,'YXZ')
    camera.updateMatrixWorld()
    contact=0
    const thread=process.threadCpuUsage?.()
    const before=performance.now()
    pose(null,time,dt)
    const elapsed=performance.now()-before
    if(i>=0){
      wall[n++]=elapsed
      if(thread&&elapsed>1000/60){
        const used=process.threadCpuUsage(thread)
        maxThreadMs=Math.max(maxThreadMs,(used.user+used.system)/1000)
      }
    }
    k.scene.updateMatrixWorld()
    assert.equal(contact,3,'Both hands must be solving the stroke')
    assert(Number.isFinite(state.lengthSq()))
  }
}
assert.equal(n,wall.length)
wall.sort()
console.log({samples:n,meanMs:wall.reduce((x,y)=>x+y,0)/n,medianMs:wall[n/2],
  p95Ms:wall[.95*n],p99Ms:wall[.99*n],maxMs:wall[n-1],overBudget:wall.filter(x=>x>1000/60).length,
  maxThreadMsDuringStall:process.threadCpuUsage?maxThreadMs:null})
