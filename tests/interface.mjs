// Optional Node 24 test. jsdom provides the DOM for the production SVG and HUD.
// This exercises event handling and projection without launching the renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire,registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
import {layout,panelMarkup} from '../dist/panel.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})

const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const {window}=new JSDOM(html,{pretendToBeVisual:true})
const doc=window.document,$=id=>doc.getElementById(id)
Object.assign(globalThis,{window,document:doc,matchMedia:()=>({matches:false}),
  innerWidth:1536,innerHeight:1024,getComputedStyle:window.getComputedStyle.bind(window)})
const {makeInterface}=await import('../dist/ui.js')
const state={touch:false,canFull:true,full:false,mode:-1,weather:0,timeMode:0,cameraMotion:3,motionBlur:2,muted:false,meter:false,view:0,active:false}
const root=$('panel-position')
let cases=0
for(const [w,h] of [[320,568],[542,568],[360,740],[390,844],[480,320],[568,320],[667,375],[844,390],
                    [768,1024],[810,596],[1024,768],[1280,720],[1536,1024],[1920,1080],[2560,1440]]){
  for(const touch of [true,false]){
    const box=layout(w,h,touch)
    assert.ok(box.left>=0&&box.top>=0&&box.width+box.left<=w&&box.height+box.top<=h)
    for(const view of [0,1,2,3,4,5]){
      const svg=panelMarkup(box,{...state,touch,view,mode:view%4-1,canFull:view!==2})
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
      root.innerHTML=svg
      assert.equal(root.querySelectorAll('.selected').length,1)
      assert.equal(root.querySelector('[aria-pressed=true]').id,'place'+view)
      assert.equal(!!$('full'),view!==2)
      assert.equal($('gloves').getAttribute('aria-keyshortcuts'),'G')
      assert.equal($('gloves').getAttribute('aria-pressed'),'false')
      assert.equal($('weather').getAttribute('aria-keyshortcuts'),'R')
      assert.equal($('weather').textContent.trim(),'DYNAMIC')
      assert.ok($('weatherNext')&&$('weatherPrevious'))
      assert.equal($('timeMode').getAttribute('aria-keyshortcuts'),'T')
      assert.equal($('timeMode').textContent.trim(),'CYCLE')
      assert.ok($('timeModeNext')&&$('timeModePrevious'))
      assert.equal($('cameraMotion').textContent.trim(),'STANDARD')
      assert.ok($('cameraMotionNext')&&$('cameraMotionPrevious'))
      assert.equal($('motionBlur').textContent.trim(),'STANDARD')
      assert.ok($('motionBlurNext')&&$('motionBlurPrevious'))
      assert.ok(root.textContent.includes(touch?'Left stick':'WALK & LOOK'))
      const ids=Array.from(root.querySelectorAll('[id]'),el=>el.id)
      assert.equal(ids.length,new Set(ids).size)
      const targets=[]
      for(const el of root.querySelectorAll('.command')){
        const [x,y]=el.getAttribute('transform').slice(10,-1).split(' ').map(Number)
        const width=Number(el.firstElementChild.getAttribute('width'))
        const height=Number(el.firstElementChild.getAttribute('height'))
        assert.ok(el.getAttribute('aria-label')&&el.tabIndex===0)
        if(/^(weather|timeMode|cameraMotion|motionBlur)/.test(el.id)){
          assert.ok(width*box.width/box.w>=24&&height*box.height/box.h>=24,el.id+' target size at '+w+' × '+h)
        }
        assert.ok(x>=0&&y>=0&&width+x<=box.w&&height+y<=box.h,el.id)
        for(const target of targets){
          const dx=Math.min(x+width,target.right)-Math.max(x,target.x)
          const dy=Math.min(y+height,target.bottom)-Math.max(y,target.y)
          assert.ok(dx<.01||dy<.01,el.id+' overlaps '+target.id+' at '+w+' × '+h)
        }
        targets.push({id:el.id,x,y,right:x+width,bottom:y+height})
      }
      cases++
    }
  }
}
console.log(cases+' menu layouts passed viewport, selection and hit area checks.')
const actions=[]
const ui=makeInterface(state,id=>actions.push(id))
const key=(code,shiftKey=false)=>ui.keyboard({code,shiftKey,preventDefault(){}})
ui.open()
key('Tab',true)
assert.equal(doc.activeElement.id,'resume')
key('Enter')
assert.equal(actions.pop(),'resume')
$('gloves').focus()
key('Enter')
assert.equal(actions.pop(),'gloves')
state.gloves=true
ui.refresh('gloves')
assert.equal(doc.activeElement,$('gloves'))
assert.equal($('gloves').getAttribute('aria-pressed'),'true')
assert.equal($('announcement').textContent,'Winter gloves, on')
$('place0').focus()
key('ArrowLeft')
assert.equal(doc.activeElement.id,'place5')
$('quality').focus()
key('ArrowRight')
assert.equal(actions.pop(),'qualityNext')
state.mode=1
ui.refresh('quality')
assert.equal(doc.activeElement,$('quality'))
assert.equal($('quality').textContent.trim(),'BALANCED')
$('weather').focus()
key('ArrowRight')
assert.equal(actions.pop(),'weatherNext')
key('ArrowLeft')
assert.equal(actions.pop(),'weatherPrevious')
key('Space')
assert.equal(actions.pop(),'weather')
for(const [n,mode] of ['Dynamic','Rain','Storm','Clear','Scattered','Cloudy','Overcast','Fog'].entries()){
  state.weather=n
  ui.refresh('weather')
  assert.equal(doc.activeElement,$('weather'))
  assert.equal($('weather').textContent.trim(),mode.toUpperCase())
  assert.equal($('announcement').textContent,'weather setting, '+mode)
  assert.equal($('timeMode').textContent.trim(),'CYCLE')
}
$('weatherNext').firstElementChild.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
assert.equal(actions.pop(),'weatherNext')
$('timeMode').focus()
for(const [keyCode,id] of [['ArrowRight','timeModeNext'],['ArrowLeft','timeModePrevious'],['Enter','timeMode']]){
  key(keyCode)
  assert.equal(actions.pop(),id)
}
for(const [n,mode] of ['Cycle','Dawn','Day','Sunset','Night'].entries()){
  state.timeMode=n
  ui.refresh('timeMode')
  assert.equal(doc.activeElement,$('timeMode'))
  assert.equal($('timeMode').textContent.trim(),mode.toUpperCase())
  assert.equal($('announcement').textContent,'Time of day, '+mode)
  assert.equal($('weather').textContent.trim(),'FOG')
}
$('timeModePrevious').firstElementChild.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
assert.equal(actions.pop(),'timeModePrevious')
$('cameraMotion').focus()
for(const [keyCode,id] of [['ArrowRight','cameraMotionNext'],['ArrowLeft','cameraMotionPrevious'],['Space','cameraMotion']]){
  key(keyCode)
  assert.equal(actions.pop(),id)
}
for(const [n,mode] of ['Off','Reduced','Low','Standard','High'].entries()){
  state.cameraMotion=n
  ui.refresh('cameraMotion')
  assert.equal(doc.activeElement,$('cameraMotion'))
  assert.equal($('cameraMotion').textContent.trim(),mode.toUpperCase())
  assert.equal($('announcement').textContent,'Camera motion, '+mode)
  assert.equal($('motionBlur').textContent.trim(),'STANDARD')
  assert.equal($('weather').textContent.trim(),'FOG')
  assert.equal($('timeMode').textContent.trim(),'NIGHT')
}
$('cameraMotionPrevious').firstElementChild.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
assert.equal(actions.pop(),'cameraMotionPrevious')
$('motionBlur').focus()
for(const [keyCode,id] of [['ArrowRight','motionBlurNext'],['ArrowLeft','motionBlurPrevious'],['Space','motionBlur']]){
  key(keyCode)
  assert.equal(actions.pop(),id)
}
for(const [n,mode] of ['Off','Low','Standard'].entries()){
  state.motionBlur=n
  ui.refresh('motionBlur')
  assert.equal(doc.activeElement,$('motionBlur'))
  assert.equal($('motionBlur').textContent.trim(),mode.toUpperCase())
  assert.equal($('announcement').textContent,'Motion blur, '+mode)
  assert.equal($('cameraMotion').textContent.trim(),'HIGH')
}
$('motionBlurPrevious').firstElementChild.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
assert.equal(actions.pop(),'motionBlurPrevious')
$('weather').focus()
ui.navigate(1,0,false)
assert.equal(doc.activeElement.id,'timeMode')
ui.navigate(0,1,false)
assert.equal(actions.pop(),'timeModeNext')
ui.navigate(0,-1,false)
assert.equal(actions.pop(),'timeModePrevious')
ui.navigate(0,0,true)
assert.equal(actions.pop(),'timeMode')
ui.navigate(1,0,false)
assert.equal(doc.activeElement.id,'cameraMotion')
ui.navigate(0,1,false)
assert.equal(actions.pop(),'cameraMotionNext')
ui.navigate(0,0,true)
assert.equal(actions.pop(),'cameraMotion')
ui.navigate(1,0,false)
assert.equal(doc.activeElement.id,'motionBlur')
ui.navigate(0,-1,false)
assert.equal(actions.pop(),'motionBlurPrevious')
ui.navigate(0,1,false)
assert.equal(actions.pop(),'motionBlurNext')
ui.navigate(0,0,true)
assert.equal(actions.pop(),'motionBlur')
ui.navigate(1,0,false)
assert.equal(doc.activeElement.id,'audio')
ui.navigate(-1,0,false)
assert.equal(doc.activeElement.id,'motionBlur')
ui.navigate(-1,0,false)
assert.equal(doc.activeElement.id,'cameraMotion')
ui.navigate(-1,0,false)
assert.equal(doc.activeElement.id,'timeMode')
ui.navigate(-1,0,false)
assert.equal(doc.activeElement.id,'weather')
$('audio').firstElementChild.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
assert.equal(actions.pop(),'audio')
state.muted=true
ui.refresh('audio')
assert.equal($('audio').getAttribute('aria-checked'),'false')
state.meter=true
ui.close()
ui.weatherNotice()
assert.equal($('notice').textContent,'Weather Fog')
assert.ok($('notice').classList.contains('visible'))
ui.timeNotice()
assert.equal($('notice').textContent,'Time of day Night')
assert.ok($('notice').classList.contains('visible'))
ui.announce(1)
assert.match($('notice').textContent,/Rooftop/)
ui.report(60,'16.7',1280,720,'Balanced','18.6')
assert.match($('meter').textContent,/P95 18\.6 MS/)
assert.match($('meter').textContent,/60 FPS/)
const camera=new T.PerspectiveCamera(60,1.5,.1,100)
const door=new T.Group()
door.position.set(-.86,-1.11,-2)
const use={text:'Open door',d:{w:1,root:door}}
ui.interaction(use,false,camera)
assert.equal($('hint').disabled,false)
assert.match($('hint').textContent,/EOpen door/)
assert.equal($('marker').hasAttribute('hidden'),false)
assert.match($('marker').style.transform,/768px,\s*512px/)
ui.interaction({item:{pos:new T.Vector3(.2,0,-2)},text:'Sit down'},false,camera)
assert.equal($('marker').hasAttribute('hidden'),false)
assert.match($('hint').textContent,/ESit down/)
ui.interaction({stand:true,text:'Stand up'},false,camera)
assert.equal($('marker').hasAttribute('hidden'),true)
assert.match($('hint').textContent,/EStand up/)
door.position.z=2
ui.interaction(use,false,camera)
assert.equal($('marker').hasAttribute('hidden'),true)
ui.interaction(null,true,camera)
assert.equal($('hint').disabled,true)
assert.match($('hint').textContent,/Swim/)
ui.interaction(null,false,camera)
assert.equal($('hint').classList.contains('visible'),false)
ui.open()
await new Promise(resolve=>setTimeout(resolve,175))
assert.equal($('menu').hidden,false)
console.log('Focus, setting updates, meter, projected prompts and transitions passed.')

const {createTitle}=await import('../dist/title.js')
const {dimensions,tipAt,titleArt,fillPath}=await import('../dist/title-art.js')
const reduce={matches:false}
let frame
Object.assign(globalThis,{
  matchMedia:()=>reduce,
  requestAnimationFrame:callback=>{frame=callback;return 1},
  cancelAnimationFrame:()=>{frame=null}
})
for(const [w,h] of [[320,568],[390,844],[568,320],[768,1024],[1366,768],[1614,974],[2560,1080],[3440,1440]]){
  const box=dimensions(w,h)
  const svg=titleArt(box,72,'Loading the surface textures…')
  const ids=Array.from(svg.matchAll(/\bid="([^"]+)"/g),m=>m[1])
  assert.equal(new Set(ids).size,ids.length,'SVG paint and clipping IDs must be unique')
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
  assert.ok(svg.includes('72%')&&svg.includes('AFTER MANHATTAN'))
  assert.equal([...svg.matchAll(/class="glyph"[^>]*>(.)<\/text>/g)].map(m=>m[1]).join(''),'AFTERMANHATTAN')
  assert.ok(box.width<w&&box.height<h)
  const end=tipAt(box.width,box.height,100)
  assert.ok(end<box.width-2.5*box.height,'Keep the tip clear of 100% with fallback fonts')
}
const opening=createTitle()
for(const g of doc.querySelectorAll('#loading-bar [clip-path]')){
  const id=g.getAttribute('clip-path').slice(5,-1)
  assert.equal($(id)?.localName,'clipPath','Loading highlights must resolve to a clip path')
}
assert.equal($('percent').textContent,'0%')
assert.ok(doc.querySelector('.title-actions').hidden)
// A cached desktop startup can credit several assets every frame. Keep
// advancing even when the browser supplies a timestamp from before the
// latest construction job. Only the highlights depend on the clip path.
const realClock=globalThis.performance
let clock=0,last=0
try{
  globalThis.performance={now:()=>clock}
  const box=dimensions(innerWidth,innerHeight)
  assert.equal($('progress').closest('defs'),null)
  opening.progress(4,'Building the neighborhood…',true)
  for(let i=1;i<=12;i++){
    opening.progress(4+5*i)
    clock+=16
    frame(clock-17)
    const n=parseInt($('percent').textContent)
    assert.ok(n>=last&&n<=4+5*i)
    assert.equal(Number($('loading-bar').getAttribute('aria-valuenow')),n)
    assert.equal($('progress').getAttribute('d'),$('progress-clip').getAttribute('d'))
    last=n
  }
  assert.equal(last,64)
  assert.equal($('progress').getAttribute('d'),fillPath(box.width,box.height,64))
  assert.equal($('tip').getAttribute('transform'),`translate(${tipAt(box.width,box.height,64)} 0)`)
}finally{globalThis.performance=realClock}
opening.progress(72,'Loading the surface textures…')
frame(performance.now()+90)
assert.ok(parseInt($('percent').textContent)>0&&parseInt($('percent').textContent)<=72)
frame(performance.now()+210)
opening.progress(12)
assert.equal($('percent').textContent,'72%')
assert.equal($('loading-bar').getAttribute('aria-valuenow'),'72')
globalThis.innerWidth=390;globalThis.innerHeight=844
window.dispatchEvent(new window.Event('resize'))
frame(performance.now())
assert.equal($('percent').textContent,'72%')
assert.ok($('title-art').firstElementChild.getAttribute('viewBox').includes('390 844'))
assert.equal(opening.cameraWeight(performance.now()),1)
const events=[]
reduce.matches=true
assert.equal(opening.cameraWeight(performance.now()),0)
await opening.complete(guide=>{events.push(guide?'controls':'play');opening.dismiss()},cue=>events.push(cue))
assert.equal($('percent').textContent,'100%')
assert.equal(doc.querySelector('.title-actions').hidden,false)
$('begin').click()
await new Promise(resolve=>setTimeout(resolve,5))
assert.deepEqual(events,['ready','play','confirm'])
assert.equal($('title-art').childElementCount,0)
opening.failure('Device lost')
assert.equal($('recovery').hidden,false)
assert.equal($('diagnosis').textContent,'Device lost')
assert.equal($('menu').hidden,true)
console.log('Title layout, measured progress, resize, reduced motion, handoff and recovery passed.')
window.close()
