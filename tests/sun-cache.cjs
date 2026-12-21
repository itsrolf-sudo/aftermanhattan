'use strict'
// SUN_TEST=1 Q=1 W=240 node tests/renderer.cjs
// Exercise actual packed depth, GL scissoring and a door overlapping
// a scheduled light-space build. Readbacks are confined to this test.
const assert=require('node:assert/strict')
module.exports=({ren,gl,city,p,checkGL,q})=>{
  const {scene,weather,doors}=city.k
  const sun=scene.children.find(a=>a.isDirectionalLight)
  const door=doors.find(d=>Math.abs(d.root.position.z-19)<.3)
  assert(door)
  const shadow=sun.shadow,n=shadow.mapSize.x
  const dt=1/60,period=[2.2,1.35,.57][q]
  let t=1,frames=0,patches=0,published=0,maxPatch=0,staged=0
  p.setView(4)
  p.feet.set(0,1.65,21.2);p.eye.set(0,3.28,21.2)
  weather.timeMode=2
  weather.advance(p.eye,0,16,.57)
  const draw=ren.render.bind(ren)
  let patchArea,casters=0
  ren.render=(s,c)=>{
    const target=ren.getRenderTarget(),before=ren.info.render.triangles
    draw(s,c)
    if(target?.texture.name!=='Orchard sunlight')return
    const count=ren.info.render.triangles-before
    casters+=count
    if(target.scissorTest){
      patches++
      patchArea=target.scissor.clone()
      assert(target.scissor.z*target.scissor.w<n*n*.01)
      maxPatch=Math.max(maxPatch,count)
    }else if(count<150000)staged++
  }
  function frame(freeze=false){
    casters=0
    ren.info.reset()
    assert.ok(city.draw(p.eye,0,-.09,p.feet,t,freeze?0:dt,1,.57,0,freeze))
    if(city.k.shadowPublished)published++
    checkGL('sun frame '+frames++)
    assert.equal(ren.getRenderTarget(),null)
    assert.equal(shadow.map.scissorTest,false)
  }
  function read(){
    const bytes=new Uint8Array(n*n*4)
    ren.readRenderTargetPixels(shadow.map,0,0,n,n,bytes)
    checkGL('shadow pixels')
    return bytes
  }
  function swing(f){
    door.t=door.goal=f
    door.root.rotation.y=door.angle+Math.PI*.5*f
  }
  function compare(label,staged){
    // Force an immediate reconstruction at the unchanged light direction,
    // disallow the cached colour image or the preceding staging target.
    city.quality(q===1?0:1);city.quality(q)
    frame(true)
    const fresh=read()
    let changed=0,inside=0,changedLarge=0
    const {x,y,z:w,w:h}=patchArea
    for(let i=0;i<fresh.length;i+=4){
      if(fresh[i]!==staged[i]||fresh[i+1]!==staged[i+1]||fresh[i+2]!==staged[i+2]||fresh[i+3]!==staged[i+3]){
        changed++
        const a=i/4%n,b=Math.floor(i/4/n)
        if(a>=x&&a<x+w&&b>=y&&b<y+h)inside++
        const delta=256*(fresh[i]-staged[i])+fresh[i+1]-staged[i+1]
        if(Math.abs(delta)>1)changedLarge++
      }
    }
    console.log(label,changed,'different packed shadow pixels /',n*n)
    console.log({patchArea,inside,changedLarge})
    assert.equal(inside,0,'Local depth diverged from a full redraw')
    assert.ok(changedLarge<8,'Unexpected distant shadow discontinuity')
  }
  swing(0);frame()
  // Settle the main camera visibility hysteresis before comparing the
  // separate caster lists. The first shadow precedes that selection.
  city.quality(q===1?0:1);city.quality(q);frame()
  const closed=read()
  swing(.3);frame(true)
  const initialPatch=casters
  swing(.55);frame(true)
  assert(casters<initialPatch*.75,"Static door casters submitted again")
  const open=read()
  assert.ok(!Buffer.from(closed).equals(Buffer.from(open)),'Door failed to change the depth image')
  compare('moving door',open)
  const live=shadow.map
  t+=period-6.5*dt
  for(let i=0;i<7;i++){
    swing(.60+.05*i);frame()
    assert.equal(shadow.map,live,'Published partially drawn light space')
    t+=dt
  }
  frame()
  assert.notEqual(shadow.map,live)
  assert.equal(shadow.map.depthTexture,live.depthTexture)
  compare('overlapping door and staged shadow',read())
  assert.ok(patches>=9&&maxPatch<140000&&staged>=7)
  // Recenter without a cut. No all-district refresh on the crossing.
  const old=shadow.map
  let peak=0
  for(let i=0;i<11;i++){
    p.eye.x=p.feet.x=6.4+i*.05
    t+=dt;frame()
    peak=Math.max(peak,casters)
  }
  assert.notEqual(shadow.map,old)
  console.log({frames,patches,maxPatch,staged,published,peak})
  assert.ok(peak<175000,'Whole-district shadow redraw during recentering')
}
