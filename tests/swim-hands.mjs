// Exercise the actual first-person rig, controller and canal contacts
// without a renderer. Run with node tests/swim-hands.mjs (Node 24+).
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
const {levelAt,paddleWake}=await import('../dist/water.js')
const V=T.Vector3

for(const hz of [20,60,144]){
  const k=createKit(new T.Scene()),dt=1/hz
  const p=player(k,{step(){},effect(){}})
  const camera=new T.PerspectiveCamera(hz===60?67:79,hz===60?16/9:9/16,.055,650)
  k.viewportHeight=hz===60?900:400
  const pose=climbingBody(k,camera),wake=paddleWake(k)
  const tmp=new T.Object3D(),hands=[]
  k.scene.traverse(m=>{if(m.name==='Carpus and digits')hands.push(m)})
  assert.equal(hands.length,2)
  const samples=[new V(),new V()],last=[new V(),new V()]
  const point=new V(),wind=.4,seen=[false,false]
  let time=0,bubbles=0,droplets=0,stamps=0,impacts=0,speed=0,bend=0
  k.depths={releaseAir(x,y,z,vx,vy,vz,r){
    assert(Number.isFinite(vx+vy+vz)&&r>.001&&r<.006)
    assert(samples.some(p=>p.distanceTo(point.set(x,y,z))<.06))
    bubbles++
  }}
  const cues=[0,0],pulls=[0,0]
  k.waterField={levelAt,paddle(side,speed,depth){
    const i=side<0?0:1,{x,y,z}=samples[i]
    assert(seen[i]&&speed>0&&y<levelAt(x,z,time,wind),'Sound without underwater palm')
    if(depth===0)cues[i]++
    else pulls[i]++
  },hand(i,t,v,load){
    assert.equal(t,time)
    assert(load>=0&&load<=1)
    samples[i].copy(v)
    seen[i]=true
    wake.hand(i,t,v,load)
  }}
  const swirls={set(x,z,w,d,a,impact){
    assert(++stamps<=wake.stamps&&Number.isFinite(x+z+w+d+a+impact))
    if(impact>0&&impact<dt*1.36+.001)impacts++
  }}
  const drips={setMatrixAt(i,m){
    assert(i<wake.drops&&m.elements.every(Number.isFinite))
    const v=point.setFromMatrixPosition(m)
    assert(v.y>levelAt(v.x,v.z,time,wind)-.001)
    droplets++
  }}
  function run(seconds,inspect,turn=0){
    for(let frame=0;frame<Math.round(seconds*hz);frame++){
      time+=dt
      if(turn)p.look(turn*dt,0)
      p.update(time,dt)
      camera.position.copy(p.eye)
      camera.rotation.set(p.lens.pitch,p.lens.yaw,p.lens.roll,'YXZ')
      camera.updateMatrixWorld()
      seen.fill(false)
      pose(null,time,dt)
      k.scene.updateMatrixWorld()
      stamps=0
      wake.draw(time,wind,false,hz===20?0:1,swirls,drips,tmp,0)
      for(let i=0;i<2;i++)if(seen[i]){
        const mesh=hands[i],hand=mesh.parent
        const palm=mesh.localToWorld(point.set(0,.087,-.008))
        assert(palm.distanceTo(samples[i])<1e-6,'Water contact missed the palm')
        if(last[i].lengthSq())speed=Math.max(speed,palm.distanceTo(last[i])*hz)
        last[i].copy(palm)
        if(k.pov.swim===1){
          const sleeve=hand.parent.getObjectByName('Storm sleeve')
          const elbow=new V(0,.278,0).applyMatrix4(sleeve.matrix)
          const forearm=new V().subVectors(hand.position,elbow)
          assert(Math.abs(forearm.length()-.294)<1e-6,'Stretching forearm')
          bend=Math.max(bend,forearm.angleTo(new V(0,1,0).applyQuaternion(hand.quaternion)))
          // Check a spread of posed vertices, including both index buffers.
          if(frame%6===0)for(let j=0;j<mesh.geometry.attributes.position.count;j+=41){
            mesh.getVertexPosition(j,point).applyQuaternion(hand.quaternion).add(hand.position)
            assert(point.x>0,'Hands intersect at centre line')
          }
        }
      }
      inspect?.()
    }
  }
  p.setView(5)
  p.look(p.yaw,p.pitch+.26)
  run(.85)
  droplets=impacts=bubbles=0
  run(2)
  assert.equal(droplets,0,'Heavy spray while treading')
  const above=[0,0],below=[0,0]
  p.keys.KeyW=true
  run(4,()=>{
    samples.forEach(({x,y,z},i)=>{
      if(y>levelAt(x,z,time,wind)+.025)above[i]++
      if(y<levelAt(x,z,time,wind)-.08)below[i]++
    })
  })
  assert(above.every(n=>n>hz*.2)&&below.every(n=>n>hz*.5))
  assert(droplets&&impacts>4&&bubbles,'Missing hand contact effects')
  assert(cues.every(n=>n>=2),'Missing surface audio cues '+cues)
  const before=bubbles
  k.gloves=true
  p.keys.KeyC=true
  run(2.6)
  p.keys.KeyC=false
  const dry=droplets
  pulls.fill(0)
  run(2,()=>{assert.equal(stamps,0,'Surface ripple from deep water')},1.3)
  assert(bubbles>before&&droplets===dry)
  assert(pulls.every(n=>n>0),'Missing submerged audio cues '+pulls)
  console.log(hz,'Hz surface catches',cues,'underwater pulls',pulls)
  p.keys.KeyW=false
  p.keys.KeyD=true
  run(1)
  p.keys.KeyD=false
  p.keys.KeyS=true
  run(1)
  p.keys.KeyS=false
  p.keys.Rise=true
  run(3)
  assert.equal(k.dive.depth,0)
  assert(speed<6,'Palm jump '+speed)
  assert(bend<.62,'Wrist bend '+bend)
  console.log(hz+' Hz, peak palm speed '+speed.toFixed(2)+' m/s, wrist bend '+Math.round(bend*180/Math.PI)+' degrees')
}

// A jump between views or a paused repeat must not manufacture a splash.
{
  const wake=paddleWake({}),tmp=new T.Object3D()
  const noEffect={set(){assert.fail('False wave')},setMatrixAt(){assert.fail('False spray')}}
  for(const [t,y,cut] of [[0,.12,true],[.02,-.12,true],[.02,.12,false],[2,-.12,false]]){
    wake.hand(0,t,new V(1,y,1),1)
    assert.equal(wake.draw(t,.5,cut,1,noEffect,noEffect,tmp,0),0)
  }
}
