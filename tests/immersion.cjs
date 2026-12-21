'use strict';
// IMMERSION=1 W=288 node tests/renderer.cjs
// Run real wave crossings using the controller, depth texture and HDR scene.
// Readbacks and tier changes are intentionally outside timing measurements.
const assert=require('node:assert/strict')
module.exports=function checkDive({ren,gl,city,p,checkGL,w,h}){
  const render=ren.render.bind(ren),cam=city.camera
  const k=city.k,top=k.scene.getObjectByName('Flood level · planar reflection and refraction')
  const back=k.scene.getObjectByName('Flood level · Snell window')
  const sections=k.sections.filter(g=>g.userData.submerged)
  assert.ok(sections.length>=8)
  assert.equal(back.geometry,top.geometry)
  let u,count=0,crossings=0,submergence=-2
  const rgba=new Uint8Array(4*w*h)
  ren.render=(scene,camera)=>{
    const value=render(scene,camera)
    const uniforms=scene.children[0]?.material?.uniforms
    if(uniforms?.wetLens)u=uniforms
    return value
  }
  function frame(sample=false){
    const t=++count/15,dt=1/15
    p.update(t,dt)
    city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,dt,p.indoor,.57,0,false,p.climbing,p.roll,p.lens.blur,p.lens.fov)
    if(p.swimming&&cam.position.y<.15){
      assert(Math.abs(p.lens.immersion-u.immersion.value)<.015)
      if((submergence>0)!==(u.immersion.value>0))crossings++
    }
    submergence=u.immersion.value
    if(submergence>.18){
      assert(!top.visible)
      assert(sections.some(g=>g.visible))
    }
    if(sample){
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      let lo=255,hi=0
      for(let j=1;j<rgba.length;j+=4){lo=Math.min(lo,rgba[j]);hi=Math.max(hi,rgba[j])}
      assert(hi-lo>10,'Flat image on frame '+count)
    }
    checkGL('dive '+count)
  }
  p.setView(0);frame()
  assert(!back.visible&&!sections.some(g=>g.visible))
  p.setView(5);frame(true)
  assert(top.visible&&!back.visible)
  p.keys.KeyC=true
  for(let i=0;i<51;i++)frame(i===6||i===14||i===42)
  assert(submergence>4.15)
  p.keys.KeyC=false
  // Look out through the underside of the same surface at every tier.
  p.look(0,p.pitch-.93)
  for(const tier of [0,1,2]){
    city.quality(tier)
    for(const weather of [3,2,7]){
      k.weather.mode=weather
      k.weather.advance(p.eye,count/15,15,.57)
      frame(true)
      assert(back.visible&&!top.visible)
    }
  }
  p.look(0,p.pitch+.05)
  p.keys.Space=true
  for(let i=0;i<51;i++)frame(i===36)
  assert(crossings>=2&&p.eye.y>.1&&u.wetLens.value<2.8)
  p.keys.Space=false
  for(let i=0;i<45;i++)frame()
  assert(u.wetLens.value>2.8&&!back.visible)
  p.setView(2);frame(true)
  assert(!sections.some(g=>g.visible))
  console.log('Immersion, shaft tiers, visibility and lens drainage passed.',{count,crossings})
}
