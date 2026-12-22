import {Vector3} from 'three'
import {icon,palette} from './instruments.js'
import {layout,panelMarkup,positions,settingMarkup,weatherModes,timeModes} from './panel.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const glyph=(name,size=23,ink=palette.white)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${icon(name,12,12,24,ink)}</svg>`
const num=i=>String(i).padStart(2,'0')
export function makeInterface(state,run){
  const menu=$('menu'),sheet=$('panel-position'),hud=$('hud'),canvas=$('view')
  const marker=$('marker'),hint=$('hint'),notice=$('notice'),meter=$('meter')
  let hideTimer,noteTimer,lastHint='',lastX,lastY
  const target=new Vector3()

  function render(){
    if(menu.hidden||menu.classList.contains('closing'))return
    const focus=menu.contains(document.activeElement)?document.activeElement.id:''
    const css=getComputedStyle(menu)
    const [t,r,b,l]=['Top','Right','Bottom','Left'].map(side=>parseFloat(css['padding'+side])||0)
    const geometry=layout((menu.clientWidth||innerWidth)-l-r,(menu.clientHeight||innerHeight)-t-b,state.touch)
    const {left,top,width,height}=geometry
    menu.style.overflowY=height+top+t+b>innerHeight?"auto":"hidden"
    Object.assign(sheet.style,{left:l+left+'px',top:t+top+'px',width:width+'px',height:height+'px'})
    sheet.innerHTML=panelMarkup(geometry,state)
    if(focus)$(focus)?.focus({preventScroll:true})
  }
  function open(){
    clearTimeout(hideTimer)
    notice.classList.remove('visible')
    hud.hidden=true
    interaction(null,false)
    canvas.tabIndex=-1
    menu.classList.remove('closing')
    menu.hidden=false
    menu.inert=false
    menu.scrollTop=0
    menu.focus({preventScroll:true})
    render()
  }
  function close(){
    hud.hidden=false
    canvas.tabIndex=0
    setMeter()
    if(menu.hidden||menu.classList.contains('closing'))return
    menu.inert=true
    menu.classList.add('closing')
    hideTimer=setTimeout(()=>{menu.hidden=true;menu.classList.remove('closing')},reduced.matches?0:150)
  }

  // Keep focus, animations and pointer targets intact while changing settings.
  function refresh(name){
    if(menu.hidden||menu.inert||!$(name))return
    if(name==='audio'){
      const audio=$('audio'),on=!state.muted
      audio.setAttribute('aria-checked',on)
      audio.querySelector('.lit-track').setAttribute('opacity',+on)
      const knob=audio.querySelector('.switch-knob')
      knob.setAttribute('transform',`translate(${on?19:-19} 0)`)
      knob.children[0].setAttribute('fill',on?palette.cyan:palette.gray)
      knob.children[1].setAttribute('fill',on?'#1299AD':'#354750')
      return
    }
    const template=document.createElement('template')
    template.innerHTML=`<svg>${settingMarkup($(name),state)}</svg>`
    for(const suffix of ['','Previous','Next']){
      const key=name+suffix,node=$(key),next=template.content.querySelector('#'+key)
      if(!node||!next)continue
      node.querySelector('.feedback').replaceChildren(...next.querySelector('.feedback').childNodes)
      for(const attr of ['aria-label','aria-pressed'])if(next.hasAttribute(attr))node.setAttribute(attr,next.getAttribute(attr))
    }
    $('announcement').textContent=$(name).getAttribute('aria-label')
  }
  function setMeter(){
    meter.hidden=!state.meter
    if(state.meter)meter.innerHTML='<b>– FPS</b>'
  }
  function report(fps,ms,w,h,preset,p95){
    if(!meter.hidden)meter.innerHTML=`<b>${fps} FPS</b> ${ms} MS <span>P95 ${p95} MS</span><span>${w} × ${h}</span><span class="preset">${preset}</span>`
  }
  function notify(icon,caption,value){
    clearTimeout(noteTimer)
    notice.innerHTML=glyph(icon,20)+`<b>${caption}</b> ${value}`
    notice.classList.add('visible')
    noteTimer=setTimeout(()=>notice.classList.remove('visible'),1500)
  }
  function announce(index){notify('camera',num(index+1),positions[index])}
  function weatherNotice(){notify('weather','Weather',weatherModes[state.weather??0])}
  function timeNotice(){notify('clock','Time of day',timeModes[state.timeMode??0])}
  function fullscreenError(){
    const status=$('announcement')
    status.className='glass warning'
    status.textContent='Fullscreen is unavailable in this window.'
    setTimeout(()=>{status.className='sr-only';status.textContent=''},3000)
  }
  function adjust(id,dir){
    if(id.startsWith('place'))$('place'+((Number(id[5])+dir+positions.length)%positions.length)).focus()
    else if(id==='gloves')run(id)
    else if(id.startsWith('stats'))run('stats')
    else{
      const option=id.replace(/(Previous|Next)$/,'')
      if(!['quality','weather','timeMode','cameraMotion','motionBlur'].includes(option))return false
      run(option+(dir===1?'Next':'Previous'))
    }
    return true
  }
  // A D-pad press moves between rows, skipping separate arrow hit areas.
  // Mouse, keyboard and controller all change the same setting and focus.
  const rows=['place','quality','stats','weather','timeMode','cameraMotion','motionBlur','audio','gloves','resume']
  function navigate(row,dir,activate){
    const id=document.activeElement?.closest('.command')?.id||'resume'
    const index=rows.findIndex(name=>id.startsWith(name))
    if(row){
      const name=rows[(Math.max(index,0)+row+rows.length)%rows.length]
      $(name==='place'?name+state.view:name).focus()
    }else if(dir){
      if(id==='audio')run(id)
      else adjust(id,dir)
    }else if(activate)run(id)
  }
  function keyboard(e){
    const id=document.activeElement?.closest('.command')?.id,code=e.code
    if(code==='Tab'){
      const list=Array.from(sheet.querySelectorAll('.command'))
      const i=list.indexOf(document.activeElement)
      const step=e.shiftKey?-1:1
      list[(i===-1?(step<0?list.length-1:0):(i+step+list.length)%list.length)].focus()
    }else if(code==='Enter'||code==='NumpadEnter'||(code==='Space'&&id)){
      run(id||'resume')
    }else if(id&&(code==='ArrowLeft'||code==='ArrowRight')){
      const dir=code==='ArrowLeft'?-1:1
      if(!adjust(id,dir))return false
    }else return false
    e.preventDefault()
    return true
  }
  menu.addEventListener('click',e=>{
    const action=e.target.closest('.command')
    if(action)run(action.id)
    else if(e.target===menu)run('resume')
  })

  // Only project a target if the controller reports an actionable surface.
  // The reticle follows a swinging handle without any extra render passes.
  let swimmingBefore=false,phoneBefore=false
  function interaction(a,swimming,camera,depth=0,phoneOpen=false){
    const phoneChanged=phoneOpen!==phoneBefore
    if(phoneChanged){
      phoneBefore=phoneOpen
      hint.classList.toggle('phone-action',phoneOpen)
      if(state.touch)$('phoneTouch').setAttribute('aria-pressed',String(phoneOpen))
    }
    if(swimmingBefore!==swimming&&state.touch){
      swimmingBefore=swimming
      $('diveTouch').hidden=!swimming
      $('jumpTouch').setAttribute('aria-label',swimming?'Hold to surface':'Jump or mantle')
    }
    const guidance=state.touch?'Swim • Hold ↓ to dive or ↑ to rise':'Swim • Hold C to dive or Space to rise'
    const text=a?.text||(swimming&&depth<.12?guidance:'')
    if(text!==lastHint||phoneChanged){
      lastHint=text
      hint.disabled=!a
      if(text){
        const kind=!a?'water':phoneOpen?'phone':a.d?'door':a.l&&text!=='Climb onto dock'?'ladder':'hand'
        hint.innerHTML=glyph(kind,22,a?palette.cyan:palette.warning)+(a&&!state.touch?'<kbd>E</kbd>':'')
        hint.append(text)
      }
      hint.classList.toggle('visible',!!text)
    }
    if(!a||a.stand||phoneOpen||!(a.item||a.d||a.l||a.point)){
      if(lastX!=null){marker.setAttribute('hidden','');lastX=null}
      return
    }
    if(a.point)target.copy(a.point)
    else if(a.item?.point)a.item.point(target)
    else if(a.item)target.copy(a.item.pos)
    else if(a.d){
      const {root,handle,w}=a.d
      if(handle){
        const side=root.worldToLocal(target.copy(camera.position)).z<0?-1:1
        handle.point(target,side)
      }else target.set(w-.14,1.11,0)
      root.localToWorld(target)
    }else {
      const edge=text==='Climb onto dock'
      target.copy(a.down||edge?a.l.b:a.l.a)
      target.y+=(a.down||edge) ? .12 : swimming ? .55 : 1.16
    }
    target.project(camera)
    // Invert the resolve lens in normalized device coordinates so that
    // the interaction marker stays over the physical handle.
    const radius=Math.min(.5,(target.x*target.x+target.y*target.y)*.25)
    const t=Math.max(0,Math.min(1,(radius-.07)/.21))
    const inverse=1/(1-.023*(.5-radius)*t*t*(3-2*t))
    target.x*=inverse;target.y*=inverse
    if(Math.abs(target.x)>.965||Math.abs(target.y)>.93||Math.abs(target.z)>1){
      if(lastX!=null){marker.setAttribute('hidden','');lastX=null}
      return
    }
    const x=Math.round((.5+target.x*.5)*innerWidth),y=Math.round((.5-target.y*.5)*innerHeight)
    if(x!==lastX||y!==lastY){
      if(lastX==null)marker.removeAttribute('hidden')
      marker.style.transform=`translate3d(${x}px,${y}px,0)`
      lastX=x;lastY=y
    }
  }
  if(state.touch){
    hud.classList.add('touch-controls')
    $('touch').hidden=false
    $('jumpTouch').innerHTML=glyph('jump',31)
    $('diveTouch').innerHTML=glyph('jump',31)
    $('phoneTouch').innerHTML=glyph('phone',25,'currentColor')
    $('helpTouch').innerHTML=glyph('controls',25)
    $('stick').insertAdjacentHTML('beforeend',`<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path stroke="#B4D8DE" d="M45 13l5-5 5 5M45 87l5 5 5-5M13 45l-5 5 5 5M87 45l5 5-5 5"/>
      <path stroke="#48E9F5" opacity=".5" d="M20 37l17-17h26l17 17v26L63 80H37L20 63Z" stroke-dasharray="2 3"/>
    </svg>`)
  }
  return {open,close,render,refresh,keyboard,navigate,announce,notice:text=>notify('hand','',text),weatherNotice,timeNotice,interaction,setMeter,report,fullscreenError,
    get liveMenu(){return !state.active&&!reduced.matches}}
}
