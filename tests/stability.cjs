'use strict'
// STABILITY=1 W=320 node tests/renderer.cjs
// Keep synchronous GL diagnostics and readbacks out of production and timing runs.
const assert=require('node:assert/strict')
module.exports=function stability({ren,gl,city,p,checkGL,w,h}){
  const render=ren.render.bind(ren),bind=ren.setRenderTarget.bind(ren),size=ren.setSize.bind(ren)
  const pixels=new Uint8Array(w*h*4),weather=city.k.weather,dt=1/30
  let t=.4,frames=0,passes=0,screens=0,resizes=0,minMean=255,minRange=255,flashes=0
  let lastTarget,film,breakFilm=false,stage='idle'
  ren.setSize=(x,y,...args)=>{
    assert.equal(stage,'offscreen','Canvas changed outside presentation')
    assert.equal(ren.getRenderTarget(),null)
    assert.ok(x>0&&y>0&&x<=w&&y<=h)
    resizes++
    return size(x,y,...args)
  }
  ren.setRenderTarget=(target,...args)=>{
    bind(target,...args)
    if(breakFilm&&target?.texture===film){
      // Deliberately make the newly allocated color-only FBO incomplete.
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0)
      assert.notEqual(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE)
      breakFilm=false
    }
  }
  ren.render=(scene,camera)=>{
    const target=ren.getRenderTarget()
    assert.equal(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE,'Rendering into incomplete target')
    assert.notEqual(stage,'presented','Pass submitted after presentation')
    if(!target){
      assert.equal(stage,'offscreen')
      film=scene.children[0].material.uniforms.tDiffuse.value
      assert.equal(film,lastTarget.texture,'Resolve sampled a stale image')
      assert.equal(ren.autoClear,false)
      assert.equal(scene.children[0].material.depthTest,false)
      assert.equal(scene.children[0].material.depthWrite,false)
      assert.equal(gl.canvas.width,lastTarget.width)
      assert.equal(gl.canvas.height,lastTarget.height)
      screens++
      stage='presented'
    }else stage='offscreen'
    const result=render(scene,camera)
    lastTarget=target
    checkGL('pass '+(++passes))
    return result
  }
  function read(){
    const {width,height}=gl.canvas
    const out=pixels.subarray(0,4*width*height)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,out)
    checkGL('pixels '+frames)
    return out
  }
  function frame(yaw=p.lens.yaw,pitch=p.lens.pitch,expect=true){
    const old=screens,before=resizes
    stage='begin'
    const done=city.draw(p.eye,yaw,pitch,p.feet,t+=dt,dt,p.indoor,.58)
    assert.equal(done,expect)
    assert.equal(ren.getRenderTarget(),null)
    assert.equal(ren.autoClear,true)
    assert.equal(screens-old,Number(expect))
    stage='idle'
    checkGL('frame '+frames)
    if(!expect){assert.equal(resizes,before);return}
    frames++
    const bytes=read()
    let sum=0,high=0,low=255
    for(let i=0;i<bytes.length;i+=4){
      const value=(bytes[i]+2*bytes[i+1]+bytes[i+2])*.25
      high=Math.max(high,value);low=Math.min(low,value)
      sum+=value
    }
    const mean=sum*4/bytes.length
    assert.ok(high-low>8&&mean>1,'Blank or flat frame '+frames+' at '+[high,low,mean])
    minMean=Math.min(minMean,mean);minRange=Math.min(minRange,high-low)
    if(weather.flash>.1)flashes++
    return mean
  }
  p.setView(0);frame()
  const previous=read().slice()
  city.resize(w-12,h-8)
  frame(NaN,0,false)
  assert.deepEqual(read(),previous,'Bad camera sample replaced the visible frame')
  breakFilm=true
  frame(undefined,undefined,false)
  assert.equal(breakFilm,false)
  assert.deepEqual(read(),previous,'Incomplete postprocessing replaced the visible frame')
  frame()
  assert.equal(gl.canvas.width,w-12)
  // Repeated up- and downshifts on one view must not flash black or white.
  let largestDelta=0,prior=frame()
  for(let i=0;i<36;i++){
    const scale=[1,.81,.68,.91][i%4]
    city.resize(Math.round(w*scale),Math.round(h*scale))
    const current=frame()
    largestDelta=Math.max(largestDelta,Math.abs(current-prior))
    prior=current
  }
  assert.ok(largestDelta<10,'Unstable brightness during resizes '+largestDelta)
  // Three quality levels, every weather mode and every starting point.
  // Exercise quick turns, time changes, water crossings and shadow refreshes.
  for(const tier of [0,2,1]){
    city.quality(tier)
    for(let mode=0;mode<8;mode++){
      weather.mode=mode
      weather.timeMode=(mode+tier)%5
      weather.advance(p.eye,t,mode===2?3.46:9,.58)
      for(let view=0;view<6;view++){
        p.setView(view)
        const scale=[1,.8,.95,.68][(view+mode)%4]
        city.resize(Math.round(w*scale),Math.round(h*scale))
        for(let turn=0;turn<3;turn++){
          if(view===5)p.eye.y=[.06,-.13,-3.7][turn]
          frame(p.lens.yaw+[0,1.38,-2.93][turn],[p.lens.pitch,-.65,.72][turn])
        }
      }
    }
    if(process.env.ROOMS==='1'){
      // Force every reflection bay on each tier. Include both sides of
      // the stair landing and the active monitor, hearth and cooler.
      const house=city.k.refuge
      const route=[
        [-8.65,1,2.55,1.571,-.13],[8.2,1,8.2,-1.571,-.13],[8.5,1,-30,-1.571,-.23],
        [12.72,1,-18,-1.63,-.14],[13.8,1,-57.44,-1.7,-.24],
        [-12.86,14.54,-3.26,1.57,-.25],[1.26,17.494,27.79,3.14,-.36],
        [-9.35,1,-27.4,-2.299,-.56],[-8.69,1,-20.03,-2.291,-.58],
        [-8.71,1,-7.31,-2.638,-.7],[-3.94,1,5.7,-1.0,-.88],
        [-10.92,1,-18.9,1.45,-.14],[-14.05,1,-16.06,.2,-.14],
        [-15.45,1,-18.85,2.15,-.19],[-16.77,1,-20.52,1.18,-.26],
        [-12.59,1,-4.84,1.87,-.16],[-11.27,1,-4.92,.29,-.19],
        [-12.97,1,-4.572,-2.902,-.21],[-14.24,1,-5.48,2.2,-.26],
        [-5.29,1.65,19.97,3.86,-.11],[-6.13,1.65,23.62,1.507,-.218],
        [1.105,1.65,21.77,-1.932,-.117],[-3.92,1.65,27.54,2.648,-.196],
        [.47,5.6,27.32,-2.761,-.151],[-3.312,9.55,24.64,2.635,-.181],
        [-1.88,13.50,25.49,3.229,-.145],[-1.68,13.50,26.31,3.22,-.183]
      ]
      for(let state=0;state<3;state++){
        weather.mode=[4,2,7][state]
        weather.timeMode=[2,4,1][state]
        weather.advance(p.eye,t,14,.58)
        house.lights=state!==2
        house.fire=state!==2
        house.cooker=state===1
        for(const [x,y,z,a,b] of route){
          p.setView(y>14?1:Math.abs(x)<10&&z<18?0:z<0?2:4)
          p.feet.set(x,y,z)
          p.eye.set(x,y+1.665,z)
          frame(a,b)
          frame(a+.112,b-.061)
        }
      }
      house.lights=house.fire=true
      house.cooker=false
    }
    console.log('Verified tier',tier,'through frame',frames)
  }
  assert.ok(flashes>0,'No lightning sampled')
  assert.equal(frames,screens)
  console.log(JSON.stringify({frames,passes,screens,resizes,flashes,minMean,minRange,largestDelta}))
}
