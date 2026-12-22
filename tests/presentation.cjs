'use strict'
// Run the packaged game's actual rAF and event handlers. Native GLES has
// a fixed pbuffer, so model the canvas spec's reset on either dimension.
// node tools/offline.cjs /tmp/after.html && node tests/presentation.cjs /tmp/after.html
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {JSDOM}=require('jsdom'),{createCanvas,Path2D,Image}=require('@napi-rs/canvas')
// Both layouts measure decoded image bytes waiting on the first
// texture upload, independent of the driver's own allocations.
const portrait=process.env.PORTRAIT_BOOT==='1'
const width=portrait?234:384,height=portrait?416:216
const decoded=new WeakSet()
let waiting=0,highWater=0,loaded=0,uploaded=0
const gl=require('node-gles-webgl2').createWebGLRenderingContext({width,height,majorVersion:3,minorVersion:0})
const html=fs.readFileSync(process.argv[2],'utf8')
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))
const dom=new JSDOM(html.slice(0,html.indexOf('<script>'))+'</body></html>',{
  runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/'
})
const w=dom.window,d=w.document,$=id=>d.getElementById(id)
const canvas=gl.canvas=$('view')
canvas.getContext=()=>gl
let resets=0,draws=0,cleared=false,watch=false,screen=true
for(const key of ['width','height']){
  const desc=Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype,key)
  Object.defineProperty(canvas,key,{get:desc.get,set(value){
    desc.set.call(this,value)
    if(!watch)return
    resets++
    cleared=true
    const active=gl.getParameter(gl.FRAMEBUFFER_BINDING)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    const prior=gl.getParameter(gl.COLOR_CLEAR_VALUE)
    gl.clearColor(0,0,0,1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.clearColor(...prior)
    gl.bindFramebuffer(gl.FRAMEBUFFER,active)
  }})
}
for(const name of ['drawArrays','drawElements','bindFramebuffer']){
  const call=gl[name].bind(gl)
  Object.defineProperty(gl,name,{value:(...args)=>{
    if(name==='bindFramebuffer'){
      if(args[0]!==gl.READ_FRAMEBUFFER)screen=!args[1]
    }else if(watch&&screen){cleared=false;draws++}
    return call(...args)
  }})
}

// Supply DOM image loading and pixel upload on the native GL driver.
const create=d.createElement.bind(d),createNS=d.createElementNS.bind(d)
d.createElement=(name,...args)=>name==='canvas'?createCanvas(1,1):create(name,...args)
d.createElementNS=(ns,name,...args)=>{
  if(name!=='img')return createNS(ns,name,...args)
  const image=new Image()
  image.addEventListener=(n,fn)=>{
    image['on'+n]=n!=='load'?fn:function(...args){
      decoded.add(image)
      loaded++
      waiting+=4*image.width*image.height
      highWater=Math.max(highWater,waiting)
      fn.apply(image,args)
    }
  }
  image.removeEventListener=()=>{}
  return image
}
for(const name of ['texImage2D','texSubImage2D']){
  const call=gl[name].bind(gl)
  Object.defineProperty(gl,name,{value:(...args)=>{
    const image=args.at(-1)
    if(image instanceof Image||image?.getContext){
      const {width:x,height:y}=image
      if(decoded.delete(image)){
        waiting-=4*x*y
        uploaded++
      }
      const ctx=createCanvas(x,y).getContext('2d')
      ctx.drawImage(image,0,0)
      const data=ctx.getImageData(0,0,x,y).data,raw=new Uint8Array(data.length)
      for(let i=0;i<y;i++)raw.set(data.subarray(4*x*i,4*x*(i+1)),4*x*(y-i-1))
      args.pop()
      if(args.length<8)args.splice(name==='texSubImage2D'?4:3,0,x,y,...(name==='texSubImage2D'?[]:[0]))
      if(args.at(-2)===gl.RED){
        for(let i=0;i<raw.length/4;i++)raw[i]=raw[i*4]
        args.push(raw.subarray(0,raw.length/4))
      }else if(args.at(-2)===gl.RG){
        for(let i=0;i<raw.length/2;i+=2){raw[i]=raw[i*2];raw[i+1]=raw[i*2+1]}
        args.push(raw.subarray(0,raw.length/2))
      }else args.push(raw)
    }
    return call(...args)
  }})
}
const pending=new Map()
let token=0,now=0
Object.assign(w,{innerWidth:width,innerHeight:height,devicePixelRatio:1,console,TextEncoder,TextDecoder,
  Image,HTMLImageElement:Image,HTMLCanvasElement:createCanvas(1,1).constructor,Path2D,WeakMap:Map,
  matchMedia:q=>({matches:portrait&&q.includes('pointer: coarse')}),Uint8Array,Int8Array,Uint32Array,Int32Array,Float32Array,Float64Array,
  Int16Array,Uint16Array,Uint8ClampedArray,ArrayBuffer,DataView,
  requestAnimationFrame:fn=>{pending.set(++token,fn);return token},
  cancelAnimationFrame:i=>pending.delete(i)})
const key=code=>d.dispatchEvent(new w.KeyboardEvent('keydown',{code,bubbles:true}))
async function step(ms=16.67){
  const jobs=[...pending.keys()]
  now=watch?now+ms:Math.max(now+ms,w.performance.now())
  for(const id of jobs){
    const job=pending.get(id)
    if(pending.delete(id))job(now)
  }
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(gl.getError(),gl.NO_ERROR)
  if($('load'))assert.equal($('load').classList.contains('failed'),false,$('diagnosis')?.textContent)
}
let probes=0,changes=0
const pixels=new Uint8Array(width*height*4)
function check(expected){
  const {width:x,height:y}=canvas
  assert.ok(!cleared,'Last screen draw was erased at sample '+probes)
  assert.equal(draws,expected,'Unexpected number of presentations at sample '+probes)
  assert.ok(resets<=2&&(!resets||expected),'Unexpected drawing buffer reset')
  gl.readPixels(0,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  let peak=0
  for(let j=0;j<x*y*4;j+=4)peak=Math.max(peak,pixels[j],pixels[j+1],pixels[j+2])
  assert.ok(peak>8,'Black image at sample '+probes)
  if(resets)changes++
  probes++
  resets=draws=0
}
function resize(x,y){
  w.innerWidth=x;w.innerHeight=y
  w.dispatchEvent(new w.Event('resize'))
  check(0)
}
async function main(){
  const saveKey='after-manhattan.survival.1'
  const resume=portrait&&process.env.PORTRAIT_ROUTE==='1'&&process.env.SAVED_BOOT==='1'
  if(resume)w.localStorage.setItem(saveKey,JSON.stringify({
    energy:18,hunger:46,hydration:9,cistern:2,hour:23.1,used:['pizza--7zu.1mt.2h5','water--7wp.1wl.2py']
  }))
  vm.runInContext(script,dom.getInternalVMContext())
  if($('stage')&&$('summary')&&$('start')){
    await new Promise(resolve=>setImmediate(resolve))
    $('start').click()
    for(let i=0;i<1500&&$('start').disabled;i++){
      if(!pending.size)await new Promise(resolve=>setTimeout(resolve,35))
      await step()
    }
    assert.equal($('summary').hidden,false,$('text').textContent)
    assert.equal(d.querySelectorAll('tbody tr').length,7)
    assert.match($('text').textContent,/432 measured frames/)
    assert.equal(uploaded,loaded)
    console.log('Device test completed six locations with',uploaded,'texture uploads.')
    return
  }
  for(let i=0;i<600&&!$('load').classList.contains('ready');i++){
    if(!pending.size)await new Promise(resolve=>setTimeout(resolve,35))
    await step()
  }
  assert.equal($('percent').textContent,'100%')
  assert.ok($('load').classList.contains('ready'))
  if(portrait){
    assert.ok(loaded>=50)
    assert.equal(uploaded,loaded,'A decoded surface was left for first use')
    assert.equal(waiting,0)
    assert(highWater<=Number(process.env.MAX_PENDING_MIB||32)*1048576,'Decoded image queue peaked at '+highWater+' bytes')
    assert.equal(canvas.width,width)
    assert.equal(canvas.height,height)
    console.log('Portrait boot',JSON.stringify({loaded,uploaded,peakDecodedBytes:highWater,pendingBytes:waiting,rssMaxKiB:process.resourceUsage().maxRSS}))
    // Retain the production loader and real rAF handlers. Visit each
    // location and return to the dock, measuring the whole process,
    // including decoded assets, the native driver and the test harness.
    if(process.env.PORTRAIT_ROUTE==='1'){
      key('Enter')
      if(resume){
        assert.equal($('hydration').dataset.low,'critical')
        assert.equal($('energy').dataset.low,'low')
        assert.equal($('hunger').querySelector('b').textContent,'46%')
      }
      watch=true
      for(const view of [1,2,3,4,5,6,1]){
        key('Digit'+view)
        key('KeyW')
        for(let i=0;i<12;i++){await step();check(1)}
        d.dispatchEvent(new w.KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))
      }
      console.log('Portrait route',JSON.stringify({probes,rssMaxKiB:process.resourceUsage().maxRSS}))
    }
    w.dispatchEvent(new w.Event('pagehide'))
    if(resume){
      const record=JSON.parse(w.localStorage.getItem(saveKey))
      assert.deepEqual(record.used,['pizza--7zu.1mt.2h5','water--7wp.1wl.2py'])
      assert(record.hour>23.1&&record.hour<23.2)
      assert(record.energy<18&&record.hydration<9)
      console.log('Nighttime survival save and low reserve HUD passed')
    }
    return
  }
  console.log('Desktop boot',JSON.stringify({loaded,uploaded,peakDecodedBytes:highWater,pendingBytes:waiting,rssMaxKiB:process.resourceUsage().maxRSS}))
  key('Enter')
  for(const [id,n] of [['energy',94],['hunger',78],['hydration',72]]){
    assert.equal($(id).getAttribute('aria-valuenow'),String(n))
    assert.equal($(id).querySelector('b').textContent,n+'%')
  }
  // Desktop starts on a fixed tier. Exercise that default first and
  // explicitly opt into the adaptive controller before testing resizes.
  watch=true
  key('KeyF')
  for(let i=0;i<8;i++){await step(90);check(1)}
  assert.match($('meter').textContent,/P95 90\.0 MS/)
  key('KeyH')
  assert.equal($('quality').textContent.trim(),'BALANCED')
  assert.equal($('gloves').getAttribute('aria-pressed'),'false')
  $('gloves').dispatchEvent(new w.MouseEvent('click',{bubbles:true}))
  assert.equal($('gloves').getAttribute('aria-pressed'),'true')
  assert.equal(w.localStorage.getItem('after-manhattan.gloves'),'on')
  key('KeyG')
  assert.equal($('gloves').getAttribute('aria-pressed'),'false')
  $('quality').focus()
  key('ArrowLeft');key('ArrowLeft')
  assert.equal($('quality').textContent.trim(),'AUTO')
  key('KeyH')
  for(let i=0;i<104;i++){await step(90);check(1)}
  assert.ok(changes>=2,'Auto resolution never changed')
  for(let i=0;i<4;i++){
    resize(312+14*i,176+4*i)
    await step();check(1)
  }
  // A minimized or hidden window must leave the last picture intact.
  resize(0,0)
  await step();check(0)
  Object.defineProperty(d,'hidden',{value:true,configurable:true})
  d.dispatchEvent(new w.Event('visibilitychange'))
  resize(332,192)
  await step();check(0)
  delete d.hidden
  d.dispatchEvent(new w.Event('visibilitychange'))
  await step();check(1)
  // Pause, coalesce manual graphics changes, then return to gameplay.
  key('KeyH')
  await step();check(0)
  resize(312,180);resize(376,210)
  $('quality').focus()
  key('ArrowRight');key('ArrowRight')
  d.dispatchEvent(new w.Event('fullscreenchange'))
  check(0)
  await step();check(1)
  assert.equal(canvas.width,376)
  await step();check(0)
  key('KeyH')
  await step();check(1)
  w.dispatchEvent(new w.Event('pagehide'))
  const saved=JSON.parse(w.localStorage.getItem('after-manhattan.survival.1'))
  assert(saved.hydration<72&&saved.hydration>69&&saved.used.length===0)
  assert.equal($('eyelids').hidden,true)
  console.log('Desktop presentation passed',JSON.stringify({probes,changes,rssMaxKiB:process.resourceUsage().maxRSS}))
}
main().catch(error=>{console.error(error);process.exitCode=1})
