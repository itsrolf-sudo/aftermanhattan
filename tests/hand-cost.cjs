// Isolate pose and rig propagation from graphics stalls using the same
// controller paths as hands.cjs. Node 24+. Set DIST for a different build.
'use strict'
const assert=require('node:assert/strict')
const {registerHooks}=require('node:module')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {scenarios}=require('./hands.cjs')
const root=pathToFileURL(path.resolve(process.env.DIST||path.join(__dirname,'../dist'))+'/')
const load=file=>import(new URL(file,root))
const three=new URL('three.module.min.js',root).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},
  {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
async function main(){
  const T=await import(three)
  const {createKit}=await load('kit.js'),{district}=await load('city.js')
  const {climbingBody}=await load('climb-body.js'),{player}=await load('player.js')
  const {levelAt,paddleWake}=await load('water.js')
  const portrait=process.env.PORTRAIT==='1'
  const camera=new T.PerspectiveCamera(portrait?79:67,portrait?9/16:16/9,.055,650)
  const k=createKit(new T.Scene())
  district(k)
  k.viewportHeight=portrait?416:234
  k.weather={hour:12,daylight:1}
  const p=player(k,{step(){},effect(){}})
  const pose=climbingBody(k,camera)
  k.depths={releaseAir(){}}
  k.waterField={levelAt,hand:paddleWake(k).hand}
  const rig=k.scene.getObjectByName('Ladder grip')
  const dt=1/60
  let t=18
  function tick(){k.refuge.now=t;p.update(t+=dt,dt)}
  const start=scenarios(k,p,T,true,tick)
  const actions=(process.env.ACTIONS||'walk,jump,glance,ladder,door,drawer,drink,carry,phone,swim,dive,mantle,vault').split(',')
  const rounds=Number(process.env.ROUNDS||8)
  const rows={}
  for(let pass=-3;pass<rounds;pass++){
    for(const name of actions){
      k.refuge.pump=true
      const route=start(name)
      const row=rows[name]??={dry:!!route.dry,visible:0,samples:[],slowestThreadMs:0}
      const end=Math.max(route.times.at(-1),name==='phone'?100:60)
      for(let i=1;i<=end;i++){
        route.input?.(i)
        tick()
        for(const update of k.dynamic)update(t,dt,.6,p.feet)
        camera.position.copy(p.eye)
        camera.rotation.set(p.lens.pitch,p.lens.yaw,p.roll,'YXZ')
        camera.updateMatrixWorld()
        const thread=process.threadCpuUsage()
        const then=performance.now()
        pose(p.climbing,t,dt)
        rig.updateMatrixWorld(true)
        const ms=performance.now()-then
        if(pass>=0){
          if(ms>1000/60){
            const cpu=process.threadCpuUsage(thread)
            row.slowestThreadMs=Math.max(row.slowestThreadMs,(cpu.user+cpu.system)/1000)
          }
          assert(Number.isFinite(ms))
          row.visible+=Number(rig.visible)
          row.samples.push(ms)
        }
      }
    }
  }
  function group(list){
    const sam=list.flatMap(r=>r.samples).sort((a,b)=>a-b)
    if(!sam.length)return null
    return {n:sam.length,visible:list.reduce((s,r)=>s+r.visible,0),meanMs:sam.reduce((a,b)=>a+b,0)/sam.length,
      medianMs:sam[Math.floor(.5*sam.length)],p95Ms:sam[Math.ceil(.95*sam.length)-1],
      p99Ms:sam[Math.ceil(.99*sam.length)-1],maxMs:sam.at(-1),
      peakThreadMsOverBudget:Math.max(...list.map(r=>r.slowestThreadMs)),overBudget:sam.filter(s=>s>1000/60).length}
  }
  const all=Object.values(rows)
  console.log(JSON.stringify({portrait,rounds,exploration:group(all.filter(r=>r.dry)),interactions:group(all.filter(r=>!r.dry)),
    actions:Object.fromEntries(actions.map(name=>[name,group([rows[name]])]))},null,2))
}
main().catch(e=>{console.error(e);process.exitCode=1})
