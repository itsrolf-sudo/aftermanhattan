// DIST=/path/to/dist node --expose-gc tests/view-route.mjs
// VERIFY=0 skips checksums of submitted geometry and SHADOWS=0 omits caster refreshes.
// CPU only. No textures, GPU, wildlife, simulation, or audio. Force camera turn
// over the cache threshold on each frame to measure a sustained re-selection.
// Compare the last field for the same route and repetition on both builds.
// "built" samples the district after GC. "depth" includes scratch space
// still awaiting collection. "route" includes the full selection run.
// These samples exclude GL, audio and decoded assets.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {crc32} from 'node:zlib'
const root=process.env.DIST?pathToFileURL(resolve(process.env.DIST)+'/'):new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',root).href
const T=await import(three)
const mod=name=>import(new URL(name+'.js',root))
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
let seed=3109
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {createKit}=await mod('kit')
const {district}=await mod('city')
const {visibility,selectRooms}=await mod('visibility')
const {interiorDepth}=await mod('interior-depth')
const k=createKit(new T.Scene())
district(k);k.batch()
if(global.gc){
  global.gc()
  const {heapUsed,arrayBuffers}=process.memoryUsage()
  console.log('built',JSON.stringify({heapUsed,arrayBuffers,rssMaxKiB:process.resourceUsage().maxRSS}))
}
k.scene.matrixAutoUpdate=false
for(const g of k.sections)g.matrixAutoUpdate=false
const cam=new T.PerspectiveCamera(79,.5625,.055,650)
const select=visibility(k,cam)
const dep=interiorDepth(k,cam)
function snapshot(stage){
  const {heapUsed,arrayBuffers}=process.memoryUsage()
  const depthBytes=dep.depth.geometry.attributes.position.count*12
  console.log(stage,JSON.stringify({heapUsed,arrayBuffers,depthBytes,rssMaxKiB:process.resourceUsage().maxRSS}))
}
if(global.gc)snapshot('depth')
const batches=k.partitions
console.log('batches, groups, probes',batches.length,batches.reduce((n,b)=>n+b.groups.length,0),batches.reduce((n,b)=>n+b.passes.length,0))
const locations=[
  ['dock',-4.8,2.7,4,.183,-.016],['roof',-8.395,19.38,10.64,-.297,-.17],
  ['shop',-13.045,2.7,-5.48,1.88,-.176],['cafe',11.973,2.7,-57.483,-1.858,-.148],
  ['shelter',-5.79,3.35,20.11,3.86,-.104],['flat',-14.2,2.7,-18.7,-1.8,-.06]
]
const verify=process.env.VERIFY!=='0',n=Number(process.env.N||60)
function digest(crc){
  for(const b of batches){
    const m=b.mesh
    if(!m.visible||!m.parent.visible)continue
    crc=crc32([m.id,m.layers.mask,b.first,b.direct,b.mirror,b.total].join(',')+'|',crc)
    crc=crc32(m.geometry.index.array.subarray(0,b.total),crc)
  }
  if(dep.depth.visible)crc=crc32(dep.depth.geometry.index.array.subarray(0,dep.depth.geometry.drawRange.count),crc)
  return crc
}
function stats(times){
  const mean=a=>a.reduce((s,b)=>s+b,0)/a.length
  const t=times.slice().sort((a,b)=>a-b)
  return [mean(t),t[Math.floor(t.length*.5)],t[Math.ceil(t.length*.95)-1]]
}
function line(a){return a.map(v=>+v.toFixed(3)).join(' ')}
function test(rep){
  for(const aspect of [.5625,1.77]){
    const q=aspect<1?0:1,layout=q?'desktop':'portrait'
    cam.aspect=aspect
    cam.fov=aspect<1?79:67
    k.viewportHeight=q?234:416
    cam.updateProjectionMatrix()
    const all=[]
    for(const [name,x,y,z,yaw,pitch] of locations){
      if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
      let rooms=0,depth=0,matrices=0,crc=0
      const times=[]
      for(let i=0;i<n;i++){
        cam.position.set(x,y,z-i*.015)
        cam.rotation.set(pitch,yaw+.03*i-.9,0,'YXZ')
        cam.updateMatrixWorld()
        const t=performance.now()
        const dirty=selectRooms(k.sections,cam.position,q)
        const t0=performance.now()
        select(process.env.SHADOWS!=='0'&&i%12===0,q,dirty)
        const t1=performance.now()
        dep.update()
        const t2=performance.now()
        k.scene.updateMatrixWorld()
        const t3=performance.now()
        rooms+=t0-t
        times.push(t1-t0)
        depth+=t2-t1
        matrices+=t3-t2
        if(verify){
          for(const b of batches){
            if(!b.mesh.visible||!b.mesh.parent.visible)continue
            assert(b.first<=b.direct&&b.direct<=b.first+b.mirror&&
              b.first+b.mirror<=b.total&&b.total<=b.mesh.geometry.index.count)
          }
          crc=digest(crc)
        }
      }
      all.push(...times)
      console.log(rep,layout,name,line([...stats(times),rooms/n,depth/n,matrices/n]),verify?crc:'')
    }
    console.log(rep,layout,'ALL',line(stats(all)))
  }
}
console.log('round layout view selectAvg selectMedian selectP95 roomsAvg depthAvg matrixAvg [crc]')
for(let i=0;i<Number(process.env.REPS||2);i++)test(i+1)
if(global.gc)snapshot('route')
