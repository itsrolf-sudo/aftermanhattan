// Standalone hardware check. No WebGL readback, timer queries, quality
// changes or network requests. Never imported by the production game.
import * as T from 'three'
import {views,worldSteps} from '../dist/world.js'
import {surfaceQueue} from '../dist/residency.js'
import {player} from '../dist/player.js'
const $=id=>document.getElementById(id),canvas=$('view'),stage=$('stage')
const panel=document.querySelector('main'),button=$('start')
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const stops=['Orchard Pizza','Rooftop','Bodega','Mercer Coffee','Shelter','Workshop']
const warm=6,record=18,repeats=4
views[0]=[-8.9,1,2.77,1.5708,-.24]
views[2]=[-13.21,1,-4.84,1.56,-.18]
views[4]=[-5.29,1.65,19.97,3.86,-.108]
views[5]=[-2.54,9.55,21.89,3.20,-.29]

function summary(name,times){
  const a=Array.from(times).sort((x,y)=>x-y)
  const fps=1000*a.length/a.reduce((x,y)=>x+y,0)
  const row=document.querySelector('tbody').insertRow()
  for(const text of [name,fps.toFixed(1),a[Math.ceil(a.length*.95)-1].toFixed(1),a[a.length-1].toFixed(1)])
    row.insertCell().textContent=text
  return fps
}
async function measure(){
  button.disabled=true
  const touch=matchMedia('(pointer: coarse)').matches
  const q=touch?0:1
  const width=innerWidth,height=innerHeight
  const scale=Math.min(devicePixelRatio||1,Math.sqrt((q?2160000:1036800)/(width*height)))
  const w=Math.round(width*scale),h=Math.round(height*scale)
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'})
  if(!gl)throw Error('This test requires WebGL 2 with hardware acceleration.')
  let cancelled=false
  addEventListener('resize',()=>{cancelled=true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelled=true})
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false})
  renderer.debug.onShaderError=()=>{throw Error('A shader failed to compile.')}
  const manager=T.DefaultLoadingManager
  let loaded,fail
  manager.onStart=()=>{loaded=new Promise(resolve=>{manager.onLoad=resolve})}
  manager.onError=()=>{fail=true}
  let seed=1709
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  panel.hidden=true
  stage.hidden=false
  stage.textContent='Preparing the neighborhood…'
  await frame()
  const world=worldSteps(renderer,w,h,q,undefined,surfaceQueue(renderer,touch?2:4,manager))
  let job
  while(!(job=world.next()).done){
    stage.textContent=job.value
    await frame()
  }
  await loaded
  if(fail)throw Error('A game texture could not load.')
  const city=job.value,p=player(city.k,{effect(){},step(){}})
  p.setView(0)
  let t=.4
  if(!city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,1/60,p.indoor,.41))throw Error('Initial draw failed.')
  await city.prepareInteractions()
  const times=new Float64Array(record*repeats*stops.length)
  canvas.hidden=false
  let cursor=0
  for(let i=0;i<stops.length;i++){
    stage.textContent=(i+1)+' / 6   ·   '+stops[i]
    for(let run=0;run<repeats;run++){
      if(i===5){
        const old=views[4]
        views[4]=views[i];p.setView(4);views[4]=old
      }else p.setView(i)
      let last=await frame()
      for(let j=0;j<warm+record;j++){
        p.keys.KeyS=j>=warm+record/2
        p.keys.KeyW=!p.keys.KeyS
        t+=1/60
        const wind=.51+.213*Math.sin(.43*t)+.14*Math.sin(.181*t)+.057*Math.sin(1.03*t)
        p.look((i===1?1:-1)*.22/60,.08*Math.sin(t*2)/60)
        p.update(t,1/60)
        if(!city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,1/60,p.indoor,wind,0,false,p.climbing,p.roll,p.lens.blur,p.lens.fov))
          throw Error('The renderer could not complete the frame.')
        p.nearby()
        const now=await frame()
        if(cancelled)throw Error('The window changed or the test was interrupted. Reload to start a clean run.')
        if(j>=warm)times[cursor++]=now-last
        last=now
      }
    }
  }
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('The graphics device reported an error.')
  const m=record*repeats
  for(let i=0;i<stops.length;i++)summary(stops[i],times.subarray(i*m,(i+1)*m))
  $('heading').textContent=summary('Overall',times).toFixed(1)+' FPS'
  $('summary').hidden=false
  $('text').textContent=w+' × '+h+'  ·  '+(q?'Balanced':'Performance')+'  ·  '+cursor+' measured frames'
  $('detail').textContent='P95 is the time within which 95% of browser frames arrived. The budget at 60 FPS is 16.7 ms. Display refresh limits these readings.'
}
button.onclick=async()=>{
  button.onclick=()=>location.reload()
  try{await measure()}
  catch(error){
    $('heading').textContent='Test interrupted'
    $('text').textContent=error.message
  }finally{
    panel.hidden=false;stage.hidden=canvas.hidden=true
    button.disabled=false;button.textContent='Reset test'
  }
}
