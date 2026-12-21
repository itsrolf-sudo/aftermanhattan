import {dimensions,titleArt,fillPath,tipAt} from './title-art.js'
import {icon} from './instruments.js'

const $=id=>document.getElementById(id)
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
export function createTitle(){
  const root=$('load'),stage=root.querySelector('.title-stage'),layer=$('title-art')
  const actions=root.querySelector('.title-actions'),begin=$('begin'),guide=$('guide')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const born=performance.now()
  let box,amount=0,goal=0,caption='Loading the waterfront…'
  let tween=0,layoutFrame=0,hideTimer=0,ended=false,failed=false,ready=false
  let startedAt=0,from=0,leftAt=null,activate,notify
  guide.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${icon('controls',12,12,24,'currentColor')}</svg>Controls`

  function render(){
    layoutFrame=0
    if(ended&&!failed)return
    const w=stage.clientWidth||innerWidth,h=stage.clientHeight||innerHeight
    if(w===box?.w&&h===box?.h)return
    if(box)root.classList.add('reflow')
    box=dimensions(w,h)
    stage.style.setProperty('--controls-y',box.cy+'px')
    layer.innerHTML=titleArt(box,Math.floor(amount),caption)
    if(ready||failed)$('loading-bar').setAttribute('aria-hidden','true')
  }
  function resize(){
    if(!layoutFrame)layoutFrame=requestAnimationFrame(render)
  }
  render()
  root.classList.add('show-title')
  window.addEventListener('resize',resize)
  // Interpolation only approaches a completed milestone. The numerical
  // readout and the luminous tip always use the same measured fraction.
  function paint(value){
    amount=value
    const n=Math.floor(amount),{width,height}=box
    const x=tipAt(width,height,amount)
    const path=fillPath(width,height,amount)
    $('progress').setAttribute('d',path)
    $('progress-clip').setAttribute('d',path)
    for(const id of ['glimmer','bar-light','ignition'])$(id).setAttribute('opacity',amount>0?1:0)
    $('bar-light').setAttribute('transform',`scale(${amount/100} 1)`)
    for(const id of ['tip','ignition','glimmer'])$(id).setAttribute('transform',`translate(${x} 0)`)
    const label=n+'%'
    if($('percent').textContent!==label){
      $('percent').textContent=label
      $('loading-bar').setAttribute('aria-valuenow',n)
    }
  }
  function advance(now){
    tween=0
    // A frame's timestamp can precede the CPU work which just finished.
    const f=Math.min(1,(Math.max(now,performance.now())-startedAt)/185)
    paint(f===1?goal:from+(goal-from)*(1-(1-f)**2))
    if(f<1)tween=requestAnimationFrame(advance)
  }
  function progress(value,message,immediate=false){
    if(ended||ready||failed)return
    if(message&&caption!==message){
      caption=message
      $('status').textContent=caption
      $('load-message').textContent=caption
    }
    goal=Math.max(goal,Math.min(100,value))
    if(goal===amount)return
    if(immediate||motion.matches){
      cancelAnimationFrame(tween);tween=0
      paint(goal)
    }else if(!tween){
      // Keep the current animation's deadline when more textures finish
      // between frames. A stream of updates must not restart it forever.
      from=amount
      startedAt=performance.now()
      tween=requestAnimationFrame(advance)
    }
  }
  async function complete(onStart,onCue){
    if(failed)return
    activate=onStart;notify=onCue
    root.classList.add('scene')
    progress(100,'Lower East Side')
    // A fast cache hit can precede the end of the lettering. Show 100%
    // during the remaining reveal, never insert a synthetic loading phase.
    const finished=performance.now()
    while(!failed&&!motion.matches&&(performance.now()<Math.max(born+2350,finished+445)))await frame()
    if(failed)return
    cancelAnimationFrame(tween);paint(100)
    ready=true
    $('loading-bar').setAttribute('aria-hidden','true')
    $('load-message').textContent='Ready. Explore or open controls.'
    root.classList.add('ready')
    actions.hidden=false
    notify('ready')
  }
  for(const button of [begin,guide]){
    button.addEventListener('click',()=>{if(ready&&!ended)activate(button===guide)})
    button.addEventListener('pointerenter',e=>{if(ready&&!ended&&e.pointerType!=='touch')notify('hover')})
  }
  function dismiss(){
    if(ended||failed)return
    ended=true
    leftAt=performance.now()
    notify?.('confirm')
    window.removeEventListener('resize',resize)
    cancelAnimationFrame(layoutFrame);cancelAnimationFrame(tween)
    root.inert=true;root.classList.add('leaving')
    hideTimer=setTimeout(()=>{
      root.className='done'
      layer.replaceChildren()
      box=null
    },motion.matches?0:960)
  }
  function failure(message){
    if(failed)return
    failed=true
    cancelAnimationFrame(tween);clearTimeout(hideTimer)
    $('hud').hidden=$('menu').hidden=actions.hidden=true
    root.inert=false
    root.className='failed reflow'
    window.addEventListener('resize',resize)
    render()
    $('recovery').hidden=false
    $('diagnosis').textContent=message
    $('retry').onclick=()=>location.reload()
    $('retry').focus()
    document.exitPointerLock?.()
  }
  // Ease the dolly into the exact player eye and heading. No second scene or
  // additional draw pass is needed. Movement is disabled for reduced motion.
  function cameraWeight(now){
    if(motion.matches)return 0
    if(leftAt===null)return 1
    const x=Math.max(0,Math.min(1,(now-leftAt)/1180))
    return 1-x*x*(3-2*x)
  }
  return {progress,complete,dismiss,failure,cameraWeight,get visible(){return !ended&&!failed},
    get ready(){return ready&&!ended&&!failed},get failed(){return failed}}
}
