import * as T from 'three'
import {worldSteps,sceneJobs} from './world.js'
import {surfaceQueue} from './residency.js'
import {reserveDisplay} from './reserve-display.js'
import {player} from './player.js'
import {sound} from './sound.js'
import {makeInterface} from './ui.js'
import {gamepad} from './gamepad.js'
import {frameBudget,frameWindow,defaultGraphics,initialTier} from './frame-budget.js'
import {modes,weatherModes,timeModes,cameraModes,blurModes} from './panel.js'
const $=id=>document.getElementById(id),canvas=$('view')
const touch=matchMedia('(pointer: coarse)').matches
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r))
export async function init(title){
  const snd=sound()
  window.addEventListener("pagehide",e=>{if(!e.persisted)snd.dispose()})
  const {progress}=title
  let fatal=false
  function fail(msg){
    fatal=true
    snd.cue('cancel');snd.mute(true)
    title.failure(msg)
  }
  await nextFrame()
  snd.intro()
  snd.mute(document.hidden)
  const motionKey='after-manhattan.camera-motion',blurKey='after-manhattan.motion-blur'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const gearKey='after-manhattan.gloves'
  let savedMotion=-1,savedBlur=-1,gloves=false
  try{
    savedMotion=cameraModes.indexOf(localStorage.getItem(motionKey))
    savedBlur=blurModes.indexOf(localStorage.getItem(blurKey))
    gloves=localStorage.getItem(gearKey)==='on'
  }catch{}
  const state={touch,gloves,cameraMotion:savedMotion>=0?savedMotion:reduced.matches?1:3,
    motionBlur:savedBlur>=0?savedBlur:reduced.matches?0:2,
    weather:0,timeMode:0,mode:defaultGraphics(touch),view:0,active:false,meter:false,muted:false,
    canFull:!!document.fullscreenEnabled,full:!!document.fullscreenElement}
  document.addEventListener('visibilitychange',()=>snd.mute(document.hidden||state.muted||fatal))
  // Only the final, depth-independent FXAA pass reaches the canvas.
  // The scene, sun and reflection own their full depth attachments.
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'})
  if(!gl){fail('This walk requires WebGL 2. Enable hardware acceleration or open it in another browser.');return}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('The graphics device was disconnected. Reload to return to the dock.')})
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false})
  renderer.debug.onShaderError=(gl,p,v,f)=>{
    console.error(gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f))
    fail('Your graphics driver could not compile a shader. Try updating it or switching browsers.')
  }
  const gpu=gl.getExtension('WEBGL_debug_renderer_info')
  const software=gpu&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL))
  let q=initialTier(state.mode,touch,software),scale=1,lastWidth=0,lastHeight=0
  let report=0,frames=0
  const budget=frameBudget()
  let intervals=null
  const ui=makeInterface(state,command)
  function tier(){document.documentElement.dataset.tier=q===0?'low':'normal'}
  tier()
  function resetTiming(){
    report=frames=0
    intervals?.reset()
    budget.reset(q,scale)
  }
  // Scene construction dominates startup on a warm desktop cache.
  // Reserve the final 6% for the controller, viewport and first draw.
  let loading,textureFraction=0,jobs=0
  const manager=T.DefaultLoadingManager
  const total=()=>4+70*jobs/sceneJobs+20*textureFraction
  // The manager can finish several batches while the scene is built.
  // A new batch (e.g. wildlife textures) replaces the previous wait.
  manager.onStart=()=>{
    loading=new Promise(resolve=>{manager.onLoad=resolve})
  }
  manager.onProgress=(_,n,m)=>{
    textureFraction=n/m
    progress(total())
  }
  manager.onError=()=>fail('A surface texture could not load. Reload the game to try again.')
  progress(total(),'Building the neighborhood…',true)
  await nextFrame()
  const construction=worldSteps(renderer,32,18,q,()=>!fatal,surfaceQueue(renderer,touch?2:4))
  let task=construction.next(),lastYield=performance.now()
  while(!task.done){
    if(fatal)return
    jobs++
    progress(total(),task.value)
    if(jobs===1||performance.now()-lastYield>7){
      await nextFrame()
      lastYield=performance.now()
    }
    task=construction.next()
  }
  const city=task.value
  city.k.gloves=state.gloves
  city.k.weather.timeMode=state.timeMode
  snd.bind(city.k)
  if(textureFraction<1)progress(total(),'Loading the surface textures…')
  await loading
  manager.onStart=manager.onLoad=manager.onProgress=manager.onError=undefined
  if(fatal)return
  const pad=gamepad(),p=player(city.k,snd,pad)
  const house=city.k.refuge
  house.report=ui.notice
  house.wake=()=>{state.timeMode=0;ui.refresh('timeMode')}
  const survival=city.k.survival
  let saves
  try{saves=window.localStorage}catch{}
  survival.restore(saves)
  const showReserves=reserveDisplay(survival)
  const checkpoint=()=>{if(state.active)survival.save()}
  window.addEventListener('pagehide',checkpoint)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()})
  p.lens.setMode(state.cameraMotion,true)
  reduced.addEventListener?.('change',()=>{
    if(savedMotion<0){
      state.cameraMotion=reduced.matches?1:3
      p.lens.setMode(state.cameraMotion)
      ui.refresh('cameraMotion')
    }
    if(savedBlur<0){
      state.motionBlur=reduced.matches?0:2
      ui.refresh('motionBlur')
    }
  })
  // Events and the adaptive controller only request changes. A canvas
  // dimension write clears its pixels, even if the value hasn't changed.
  let pendingView=true,appliedQuality=q
  function prepareView(){
    if(!pendingView)return true
    if(!(innerWidth>0&&innerHeight>0))return false
    const maxPixels=state.mode<0&&software?460800:[1036800,2160000,4450000][q]
    const factor=Math.min(devicePixelRatio||1,Math.sqrt(maxPixels/(innerWidth*innerHeight)))*scale
    const w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor)
    if(!(w>0&&h>0))return false
    if(q!==appliedQuality){city.quality(q);appliedQuality=q}
    if(lastWidth!==w||lastHeight!==h){city.resize(w,h);lastWidth=w;lastHeight=h}
    pendingView=false
    return true
  }
  progress(total()+2,'Preparing light and reflections…',true)
  // Give the compositor a chance to show this milestone before the first
  // WebGL draw can occupy the main thread compiling shaders.
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
  if(fatal)return
  const dolly=new T.Vector3()
  let t=.4,paused=true,drag=null,locked=false,finger=null
  let missed=0
  function draw(dt){
    const wind=.51+.213*Math.sin(.43*t)+.14*Math.sin(.181*t)+.057*Math.sin(1.03*t)
    if(!paused)p.update(t,dt)
    const drift=state.view===0&&state.cameraMotion>1?title.cameraWeight(performance.now()):0
    let eye=p.eye,yaw=p.lens.yaw,pitch=p.lens.pitch
    if(drift>0){
      // A small physical camera move introduces depth parallax without
      // moving the player's collider. Both paths use the same water mirror.
      eye=dolly.set(-.28+.23*Math.sin(t*.077),.103+.04*Math.cos(t*.115),.36+.27*Math.cos(t*.07))
        .multiplyScalar(drift).add(p.eye)
      yaw+=drift*(.009+.009*Math.sin(t*.063))
      pitch+=drift*(.018+.005*Math.sin(t*.105))
    }
    // The camera rig can still suppress blur in its Off and Reduced modes.
    const blur=p.lens.blur*state.motionBlur*.5
    if(!city.draw(eye,yaw,pitch,p.feet,t,dt,p.indoor,wind,drift,paused,p.climbing,p.roll,blur,p.lens.fov)){
      pendingView=true
      if(!fatal&&++missed>=4)fail('The graphics device could not prepare a complete frame. Reload to try again.')
      return false
    }
    missed=0
    if(state.active)showReserves()
    if(state.active)snd.update(city.camera,p.feet,t,dt,city.k.weather.wind,p.indoor,p.swimming)
    return true
  }
  while(!fatal&&(!prepareView()||!draw(.016)))await nextFrame()
  if(fatal)return
  await city.prepareInteractions()
  if(fatal)return
  const keys=p.keys,stick=$('stick')
  function clear(){
    for(let key in keys)keys[key]=false
    pad.reset()
    drag=finger=null
    p.motion.set(0,0);stick.firstElementChild.style.transform=''
  }
  function showHelp(){
    if(title.visible)title.dismiss()
    checkpoint()
    paused=true;clear();resetTiming()
    snd.pause()
    if(document.pointerLockElement)document.exitPointerLock()
    ui.open()
  }
  function enter(lock=true){
    if(fatal)return
    if(title.visible)title.dismiss()
    if(paused){
      paused=false;state.active=true
      ui.close();showReserves();resetTiming()
    }
    snd.start()
    canvas.focus({preventScroll:true})
    if(lock&&!touch&&document.pointerLockElement!==canvas){
      try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}
    }
  }
  function locate(index){
    if(p.busy()){enter();ui.notice('Finish the current action first');return}
    clear();resetTiming();p.setView(index);t+=.15
    state.view=index
    enter();ui.announce(index)
  }
  function toggleMeter(){
    state.meter=!state.meter
    if(state.meter)intervals??=frameWindow()
    intervals?.reset()
    ui.setMeter();ui.refresh('stats')
    report=frames=0
  }
  function command(id){
    if(fatal)return
    if(id==='close'||id==='resume')return enter()
    if(id.startsWith('place'))return locate(Number(id[5]))
    if(id.startsWith('stats'))return toggleMeter()
    if(id==='gloves'&&p.busy())return
    if(id.startsWith('timeMode')&&survival.sleeping)return
    if(id==='gloves'){
      city.k.gloves=state.gloves=!state.gloves
      try{localStorage.setItem(gearKey,state.gloves?'on':'off')}catch{}
      if(paused)ui.refresh(id)
      else ui.notice(state.gloves?'Winter gloves on':'Winter gloves off')
      return
    }
    if(id.startsWith('cameraMotion')||id.startsWith('motionBlur')){
      const blur=id.startsWith('motionBlur'),option=blur?'motionBlur':'cameraMotion'
      const values=blur?blurModes:cameraModes,count=values.length
      const index=state[option]=(state[option]+count+(id.endsWith('Previous')?-1:1))%count
      if(blur)savedBlur=index
      else{
        savedMotion=index
        p.lens.setMode(index)
      }
      try{localStorage.setItem(blur?blurKey:motionKey,values[index])}catch{}
      ui.refresh(option)
      return
    }
    if(id.startsWith('weather')||id.startsWith('timeMode')){
      const time=id.startsWith('timeMode'),option=time?'timeMode':'weather'
      const count=(time?timeModes:weatherModes).length
      state[option]=(state[option]+count+(id.endsWith('Previous')?-1:1))%count
      city.k.weather[time?'timeMode':'mode']=state[option]
      if(paused)ui.refresh(option)
      else if(time)ui.timeNotice()
      else ui.weatherNotice()
      return
    }
    if(id==='audio'){
      state.muted=!state.muted
      snd.mute(state.muted);ui.refresh('audio')
    }else if(id.startsWith('quality')){
      const step=id==='qualityPrevious'?-1:1
      state.mode=(state.mode+1+step+modes.length)%modes.length-1
      q=initialTier(state.mode,touch,software)
      tier();ui.refresh('quality')
      scale=1;pendingView=true
      resetTiming()
    }else if(id==='full')fullscreen()
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{ui.fullscreenError()}
  }
  document.addEventListener('fullscreenchange',()=>{
    state.full=!!document.fullscreenElement
    pendingView=true
    ui.refresh('full')
  })
  document.addEventListener('pointerlockchange',()=>{
    const old=locked;locked=document.pointerLockElement===canvas
    if(locked&&paused)document.exitPointerLock()
    if(old&&!locked&&!paused&&!fatal)showHelp()
  })
  window.addEventListener('blur',clear)
  window.addEventListener('resize',()=>{
    if(fatal)return
    pendingView=true;resetTiming()
    if(paused)ui.render()
  })
  document.addEventListener('visibilitychange',()=>{clear();resetTiming();pendingView=true})
  document.addEventListener('keydown',e=>{
    if(fatal||e.repeat||e.metaKey||e.altKey)return
    if(title.visible){
      if(!title.ready)return
      if(e.code==='KeyH'||e.code==='Escape'){showHelp();return}
      if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space'){
        e.preventDefault()
        if(document.activeElement===$('guide'))showHelp()
        else enter()
        return
      }
    }else if(paused&&ui.keyboard(e))return
    if(e.code==='KeyR'&&!title.visible&&!e.ctrlKey){command('weather');return}
    if(e.code==='KeyT'&&!title.visible&&!e.ctrlKey){command('timeMode');return}
    if(e.code==='KeyG'&&!title.visible&&!e.ctrlKey){command('gloves');return}
    if(e.code==='KeyF'){toggleMeter();return}
    if(!paused&&e.code==='KeyP'&&!e.ctrlKey){e.preventDefault();p.phone();return}
    if(e.code==='KeyH'||(e.code==='Escape'&&!locked)){if(paused)enter();else showHelp();return}
    if(/^Digit[123456]$/.test(e.code)){locate(Number(e.code.slice(-1))-1);return}
    if(paused&&(state.active||e.code.startsWith('Shift')||e.code.startsWith('Control')))return
    if(['Space','KeyE','KeyC','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.code)){
      e.preventDefault();if(!state.active)enter(false)
      keys[e.code]=true
      if(e.code==='KeyE')p.use()
      if(e.code==='Space')p.jump()
    }
  })
  document.addEventListener('keyup',e=>keys[e.code]=false)
  canvas.addEventListener('pointerdown',e=>{
    if(paused)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    if(!locked){try{canvas.setPointerCapture(e.pointerId)}catch{};enter()}
  })
  document.addEventListener('mousemove',e=>{
    if(locked&&!paused&&Math.abs(e.movementX)+Math.abs(e.movementY)<800)p.look(e.movementX*.002,e.movementY*.002)
  })
  canvas.addEventListener('pointermove',e=>{
    if(locked||paused||drag?.id!==e.pointerId)return
    const sensitivity=touch?.0043:.0034
    p.look((e.clientX-drag.x)*sensitivity,(e.clientY-drag.y)*sensitivity)
    drag.x=e.clientX;drag.y=e.clientY
  })
  stick.onpointerdown=e=>{finger=e.pointerId;stick.setPointerCapture(finger);stick.onpointermove(e)}
  stick.onpointermove=e=>{
    if(e.pointerId!==finger)return
    const r=stick.getBoundingClientRect()
    p.motion.set((e.clientX-r.left-r.width*.5)/38,-(e.clientY-r.top-r.height*.5)/38).clampLength(0,1)
    stick.firstElementChild.style.transform='translate('+p.motion.x*31+'px,'+(-p.motion.y*31)+'px)'
  }
  const holds=new Map()
  for(const [id,action] of [['diveTouch','Dive'],['jumpTouch','Rise']]){
    const key=$(id)
    key.onpointerdown=e=>{
      if(paused||!p.swimming)return
      key.setPointerCapture?.(e.pointerId)
      keys[action]=true
      holds.set(e.pointerId,action)
    }
    key.onlostpointercapture=e=>release(e)
  }
  const release=e=>{
    const action=holds.get(e.pointerId)
    if(action){keys[action]=false;holds.delete(e.pointerId)}
    if(e.pointerId===drag?.id)drag=null
    if(e.pointerId===finger){finger=null;p.motion.set(0,0);stick.firstElementChild.style.transform=''}
  }
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
  $('jumpTouch').onclick=()=>{if(!p.swimming||p.nearby())p.jump()}
  $('hint').onclick=()=>p.use()
  $('phoneTouch').onclick=()=>{if(!paused)p.phone()}
  $('helpTouch').onclick=showHelp
  await nextFrame()
  if(fatal)return
  const opening=title.complete(guide=>guide?showHelp():enter(),snd.cue)
  // Aim for a 16.7 ms budget. Allow quick downshifts, require sustained
  // headroom before increasing resolution, and exclude pauses and startup.
  function timing(dt){
    if(dt>=.75){resetTiming();return}
    if(state.meter)intervals.sample(dt)
    report+=dt;frames++
    if(report>=.6){
      if(state.meter)ui.report(Math.round(frames/report),(1000*report/frames).toFixed(1),lastWidth,lastHeight,modes[q+1],intervals.p95().toFixed(1))
      frames=report=0
    }
    if(state.mode>=0||!state.active)return
    if(budget.sample(dt)){
      if(q!==budget.tier){q=budget.tier;tier()}
      scale=budget.scale
      pendingView=true
    }
  }
  let last=performance.now()
  function loop(now){
    if(fatal)return
    const dt=Math.max(.00001,(now-last)*.001)
    if(!document.hidden&&document.hasFocus()){
      pad.poll()
      if(paused){
        const start=title.visible?title.ready&&(pad.pause||pad.jump):pad.pause||pad.back
        if(start){
          enter(false);pad.reset()
        }else if(title.visible){
          if(title.ready&&pad.use)showHelp()
        }else if(pad.row||pad.change||pad.jump){
          ui.navigate(pad.row,pad.change,pad.jump)
          if(!paused)pad.reset()
        }
      }else if(pad.pause)showHelp()
    }
    // Keep the live title view moving. Allow extra time on lower tiers.
    // A player-initiated pause always freezes gameplay.
    if(!document.hidden&&(!paused||pendingView||(ui.liveMenu&&dt>=(q?.016:software?.09:.032)))&&prepareView()){
      last=now
      const delta=Math.min(dt,.095)
      if(!paused){
        p.look(pad.lookX*2.85*delta,pad.lookY*2.05*delta)
        // D-pad up is edge-triggered and still navigates rows when paused.
        if(pad.row<0)p.phone()
        if(pad.jump)p.jump()
        if(pad.use)p.use()
      }
      t+=delta
      if(draw(delta)&&!paused){
        timing(dt)
        ui.interaction(p.nearby(),p.swimming,city.camera,city.k.dive?.depth,p.phoneOpen)
      }
    }else if(!ui.liveMenu||document.hidden||pendingView)last=now
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  await opening
}
