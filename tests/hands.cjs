#!/usr/bin/env node
'use strict'
// Render the live first-person controller and world. Save selected moments
// only, or compare consecutive frames on the same routes via camera-pair.
// DEST=/tmp/grips W=960 ACTIONS=ladder,door,phone node tests/hands.cjs
// ACTIONS=door FRAMES=8,12,16,20,28 WEATHER=rain HOUR=4 node tests/hands.cjs
// CLIPS=1 DEST=/tmp/film W=640 ACTIONS=ladder,door,phone node tests/hands.cjs
// HANDS=1 TIMING=1 GPU_TIME=1 W=384 Q=1 WARM=5 N=16 PAIR_DIST=../old/dist OUT=/tmp/paired.json node tests/camera-pair.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const env=process.env
// Instrument the in-memory test bundle only. This clock measures the pose
// function itself, excluding matrix propagation, uploads and skinning.
let poseMs
exports.instrument=source=>{
  const patched=source.replace(/(const body\d* = )(climbingBody\(\w+, camera\));/,
    '$1module.measurePose($2);')
  assert(patched!==source,'No hand pose found in test bundle')
  return patched
}
exports.measurePose=fn=>function(climb,t,dt){
  const before=performance.now()
  fn(climb,t,dt)
  poseMs=performance.now()-before
}
exports.run=async function({city,p,ren,T,gl,checkGL,w,h,createCanvas,describe,timer,query,elapsed,result,warm,n}){
  const k=city.k,s=k.weather,dt=1/60
  k.gloves=env.GLOVES==='1'
  const timing=env.TIMING==='1',folder=env.DEST,checkAll=env.VERIFY==='1'
  const phone=typeof p.phone==='function'
  const defaults=timing?'ladder,door,switch,swim':'ladder,door,'+(phone?'phone,':'')+'close,down,rail,rear,water,switch,station,swim,dive,rise,mantle,vault'
  const actions=(env.ACTIONS||defaults).split(',')
  const overrides=env.FRAMES?.split(',').map(Number)
  const hour=Number(env.HOUR||2)
  const pixels=new Uint8Array(w*h*4),ctx=folder&&createCanvas(w,h).getContext('2d')
  const image=ctx&&ctx.createImageData(w,h)
  if(folder)fs.mkdirSync(folder,{recursive:true})
  let t=18
  if(!env.WEATHER)s.mode=4
  s.timeMode=hour
  s.advance(p.eye,t,15,.6);k.updateSkyLight();k.invalidateSky()
  result.settings.actions=actions;result.settings.hour=hour
  result.weather={mode:s.mode,rain:s.rain,storm:s.storm}
  const rig=k.scene.getObjectByName('Ladder grip')
  // WARM_RIG=1 checks the exact linked program objects, including the
  // output colour space, against the ones later selected during play.
  let warmDraws=0,finishes=0,dryDraw=false
  if(timing&&env.WARM_LIGHTS==='1'){
    // Avoid instrumenting individual draw calls in a timing comparison.
    p.setView(0)
    tick()
    assert(city.draw(p.eye,p.yaw,p.pitch,p.feet,t,dt,p.indoor,.6))
    await city.prepareInteractions()
    gl.finish()
  }
  if(env.WARM_RIG==='1'){
    assert(!timing&&rig)
    p.setView(0)
    tick()
    assert(city.draw(p.eye,p.yaw,p.pitch,p.feet,t,dt,p.indoor,.6))
    const target=ren.getRenderTarget()
    const saved=rig.children[0].children.map(o=>o.visible)
    const autoClear=ren.autoClear
    await city.prepareInteractions()
    assert.equal(ren.autoClear,autoClear)
    assert.deepEqual(rig.children[0].children.map(o=>o.visible),saved)
    const geometry=rig.getObjectByName('Carpus and digits').geometry
    const warmed=new Map(),lods=new Set()
    if(geometry.attributes.tailor){
      rig.traverse(mesh=>{
        if(mesh.isSkinnedMesh){
          assert(mesh.skeleton.boneTexture?.isDataTexture,'Missing warmed bone palette')
          const maps=[mesh.skeleton.boneTexture,mesh.material.map,mesh.material.normalMap,mesh.material.roughnessMap]
          const handles=maps.map(map=>ren.properties.get(map).__webglTexture)
          assert(handles.every(Boolean),'Missing warmed texture')
          lods.add(mesh.geometry)
          warmed.set(mesh,{material:mesh.material,handles})
        }
        if(mesh.isMesh)assert(ren.properties.get(mesh.material).currentProgram)
      })
    }
    assert.equal(ren.getRenderTarget(),target)
    const known=new Set(ren.info.programs),meshes=new Set()
    for(const root of [rig,...k.doors.map(d=>d.root)]){
      root.traverse(o=>{if(o.isMesh)meshes.add(o)})
    }
    const rigParts=new Set()
    rig.traverse(m=>{if(m.isMesh)rigParts.add(m)})
    const render=ren.renderBufferDirect.bind(ren)
    ren.renderBufferDirect=function(camera,scene,geometry,material,object,group){
      if(dryDraw)assert(!rigParts.has(object),'Body mesh submitted in exploration '+object.name)
      render(camera,scene,geometry,material,object,group)
      if(camera!==city.camera||!meshes.has(object)||material!==object.material)return
      assert(known.has(ren.properties.get(material).currentProgram),'Cold interaction program '+object.name)
      if(object.name==='Carpus and digits'){
        warmDraws++
        const ready=warmed.get(object)
        if(ready){
          assert(lods.has(geometry),'Cold hand geometry')
          assert(ready.material===material,'Replaced hand material')
          const maps=[object.skeleton.boneTexture,material.map,material.normalMap,material.roughnessMap]
          assert(maps.every((map,i)=>ren.properties.get(map).__webglTexture===ready.handles[i]),'Reallocated hand texture')
          assert.equal(material.userData.gloves.value,+k.gloves)
          assert.equal(geometry.drawRange.count,k.gloves?geometry.gloveCount:Infinity)
          finishes|=k.gloves?2:1
        }
      }
    }
  }
  function read(name,save){
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    checkGL(name)
    let min=255,max=0
    for(let j=1;j<pixels.length;j+=4){min=Math.min(min,pixels[j]);max=Math.max(max,pixels[j])}
    assert(max-min>8,'Blank frame '+name)
    if(save&&ctx){
      for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*4*w,(y+1)*4*w),(h-y-1)*4*w)
      ctx.putImageData(image,0,0)
      fs.writeFileSync(path.join(folder,name+'.jpg'),ctx.canvas.toBuffer('image/jpeg',97))
    }
  }
  function tick(){k.refuge.now=t;p.update(t+=dt,dt)}
  const start=scenarios(k,p,T,phone,tick)
  function summarize(name,samples){
    const row=describe(name,samples)
    row.poseMs=samples.reduce((sum,x)=>sum+x.poseMs,0)/samples.length
    console.log(name,'mean pose time in ms',row.poseMs.toFixed(4))
    return row
  }
  const previous=new T.Vector3()
  // Record consecutive poses at 30 fps with the regular 60 Hz player
  // simulation. Use a single draw per output frame, without interpolation.
  const clips=env.CLIPS==='1'
  const spans={glance:[1,69],ladder:[1,113],door:[1,63],lever:[1,55],drawer:[1,62],
    carry:[1,114],drink:[1,142],soup:[1,92],phone:[1,138],swim:[16,96],dive:[9,101]}
  let frameID=0
  for(const name of actions){
    if(env.GLOVES==='alternate')k.gloves=!k.gloves
    const route=start(name)
    dryDraw=!!route.dry&&env.CHECK_DRY==='1'
    const [from,to]=spans[name]||[1,route.times.at(-1)+15]
    const moments=clips?Array.from({length:Math.ceil((to-from+1)/2)},(_,j)=>from+2*j):overrides||route.times
    assert(moments.every(i=>Number.isInteger(i)&&i>0),'Bad FRAMES')
    const first=Math.max(warm+1,route.offset)
    const end=timing?first+n-1:Math.max(...moments),samples=[]
    previous.copy(p.feet)
    for(let i=1;i<=end;i++){
      route.input?.(i)
      const save=!timing&&moments.includes(i)
      if(!checkAll&&(timing?i<first-warm:!save&&(clips||!moments.includes(i+1)))){
        tick()
        // Hinges and trays advance on the world's animation tick. Preserve
        // their exact phase between captures, even with sparse readbacks.
        for(const update of k.dynamic)update(t,dt,.6,p.feet)
        previous.copy(p.feet);continue
      }
      if(process.send&&env.PAIR_RENDER==='1')await new Promise(resolve=>{
        process.once('message',resolve)
        process.send('ready')
      })
      ren.info.reset()
      const before=ren.info.render.frame
      const cpu=process.cpuUsage(),begin=performance.now()
      tick()
      const controls=performance.now()-begin
      if(timer)gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
      if(env.GLOVES==='stress')k.gloves=!k.gloves
      const ok=city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,dt,p.indoor,.6,0,false,p.climbing,p.roll,p.lens.blur,p.lens.fov)
      if(timer)gl.endQuery(timer.TIME_ELAPSED_EXT)
      p.nearby()
      const submit=performance.now()-begin
      gl.finish()
      const ms=performance.now()-begin,used=process.cpuUsage(cpu)
      const elapsedMs=timer?elapsed():undefined
      const file=clips?String(++frameID).padStart(4,'0'):name+'-'+String(i).padStart(3,'0')
      if(dryDraw)assert(!rig.visible,'Unexpected rig in '+name)
      assert(ok,'Unpresented frame '+file)
      checkGL(file)
      const {calls,triangles,frame}=ren.info.render
      assert(calls>0&&triangles>0&&ren.getRenderTarget()===null,'Incomplete draw '+file)
      if(timing&&i>=first)samples.push({ms,submit,controls,drawWait:ms-submit,elapsedMs,poseMs,cpu:used,calls,triangles,passes:frame-before,travel:previous.distanceTo(p.feet)})
      if(checkAll||save||i===end)read(file,save)
      if(save)console.log(file,name,calls,triangles,rig?.visible?'rig':'')
      previous.copy(p.feet)
    }
    if(timing){
      const row={...summarize(name,samples),samples}
      // The final readback is already required for the blank-frame check.
      // Compare every channel after timing, without retaining the pixels.
      if(env.PAIR_RENDER==='1')row.imageHash=require('node:crypto').createHash('sha256').update(pixels).digest('hex')
      // Optional separate replay for pixel-level diagnosis of a differing
      // hash. Use a different output directory for each build and keep
      // filesystem writes out of performance runs.
      if(folder)fs.writeFileSync(path.join(folder,name+'.rgba'),pixels)
      result.rows.push(row)
    }
  }
  if(env.WARM_RIG==='1'){
    assert(warmDraws>0)
    if(env.GLOVES==='stress')assert.equal(finishes,3)
    // A shared program must still receive two different finishes.
    const iron=ren.properties.get(k.mats.iron),enamel=ren.properties.get(k.mats.metal)
    assert(iron.currentProgram&&iron.currentProgram===enamel.currentProgram)
    assert.equal(iron.uniforms.ironFinish.value,true)
    assert.equal(enamel.uniforms.ironFinish.value,false)
    console.log('Hand draws using precompiled programs',warmDraws)
  }
  if(timing)result.overall=summarize('all',result.rows.flatMap(r=>r.samples))
}
// The CPU probe and renderer drive the same actions through the controller.
function scenarios(k,p,T,phone,tick){
  function run(count){for(let i=0;i<count;i++)tick()}
  function settle(view,x,y,z,yaw,pitch){
    Object.keys(p.keys).forEach(a=>{p.keys[a]=false})
    p.setView(view)
    p.feet.set(x,y,z)
    p.look(p.yaw-yaw,p.pitch-pitch)
    run(18)
  }
  function face(item,angle=Math.PI){
    const q=item.pos
    const floor=[1,1.65,5.6,9.55,13.5,17.45].findLast(y=>y<q.y&&(q.z>16||y===1))
    for(const d of [.51,.62,.72,.86,1.08,1.35])for(let i=0;i<24;i++){
      const a=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12
      const x=q.x+Math.sin(a)*d,z=q.z+Math.cos(a)*d
      if(p.collide(x,floor,z)||Math.abs(p.support(x,z,floor)-floor)>.03)continue
      settle(floor>1?4:0,x,floor,z,a,Math.atan2(q.y-floor-1.61,d))
      const hit=p.nearby()
      if(hit&&Object.values(hit).includes(item))return
    }
    throw Error('Cannot approach '+item.kind+' at '+q.toArray())
  }
  // Frame numbers are elapsed 60 Hz simulation ticks since the action.
  // A sequence may supply a per-tick input callback for swimming etc.
  function start(name){
    if(['rest','walk','sprint','jump','duck','glance'].includes(name)){
      const glance=name==='glance'
      settle(0,-4.8,1,4,.183,glance?-.16:-1.31)
      p.keys.KeyW=name==='walk'||name==='sprint'
      p.keys.ShiftLeft=name==='sprint'
      p.keys.KeyC=name==='duck'
      if(name==='jump')p.jump()
      return {times:[8,23,37],offset:9,dry:true,input:i=>{
        if(glance)p.look(0,.033*Math.sin(i*Math.PI/63))
      }}
    }
    if(name==='tread'||name==='turn'||name==='reverse'){
      settle(5,-2.15,-1.27,-3.85,.06,-.56)
      if(name==='reverse')p.keys.KeyS=true
      if(name==='turn')p.keys.KeyD=true
      return {times:[12,35,61],offset:19,input:()=>{if(name==='turn')p.look(.025,0)}}
    }
    if(['ladder','down','rail','water','rear','east'].includes(name)){
      const l=k.ladders[{ladder:2,down:2,rail:2,water:14,rear:0,east:3}[name]]
      const down=name==='down',low=l.a.y===0
      const o=down?l.b:l.a
      const yaw=Math.atan2(l.a.x-l.b.x,l.a.z-l.b.z)
      settle(low?5:0,o.x,low?-1.27:o.y,o.z,yaw,down?-.8:.02)
      assert.equal(p.nearby()?.l===l,true,'Cannot reach '+name)
      p.use()
      const a=p.climbing
      const top=Math.round((a.approach+a.vertical)*60),start=Math.round(a.approach*60)
      const times=name==='rail'?[top-27,top-12,top+4]:down?[start+56,start+89,start+126]:[start+26,start+39,start+54]
      // Turn the player's head towards the free hand during rail transfer.
      const tilt=down?-.54:name==='rail'?.32:name==='rear'?.21:0
      return {times,offset:times[0],input:i=>{if(i>start&&i<=start+20)p.look(0,tilt/20)}}
    }
    if(['door','close','lever','knob','pull','crouch'].includes(name)){
      const closed=name!=='close',side=name==='pull'?-1:1
      const d=k.doors[{door:0,close:0,pull:0,lever:3,knob:2,crouch:1}[name]]
      d.t=d.goal=closed?0:1;d.root.rotation.y=d.angle+d.t*Math.PI*.5
      const grip=d.root.localToWorld(new T.Vector3(d.w-.14,1.11,.096*side))
      const a=d.root.rotation.y+(side<0?Math.PI:0),r=.41
      const q=grip.clone().add(new T.Vector3(-.14,0,r).applyAxisAngle(new T.Vector3(0,1,0),a))
      settle(Math.abs(q.x)>10.2?3:0,q.x,1,q.z,Math.atan2(q.x-grip.x,q.z-grip.z),-.83)
      if(name==='crouch'){p.keys.KeyC=true;run(32);p.look(.22,p.pitch-.025)}
      assert.equal(p.nearby()?.d===d,true,'Cannot reach '+name)
      p.use()
      return {times:[10,16,23,31],offset:10}
    }
    if(name==='sit'||name==='sleep'){
      const item=k.refuge.targets.find(i=>i.kind===name)
      face(item,item.yaw)
      p.use()
      return {times:[9,15,23,31],offset:9}
    }
    if(name==='phone'){
      assert(phone,'No phone controller')
      settle(0,-4.8,1,4,.183,-.064)
      p.phone()
      return {times:[37,57,92,127],offset:32,input:i=>{if(i===49||i===84)p.use()}}
    }
    if(['switch','station','pump','cooker','medic','fire','journal','soup','filter','drink','linen'].includes(name)){
      const index={switch:0,station:12,pump:22,cooker:8,medic:18,fire:7,journal:29,soup:11,filter:34,drink:9,linen:15}[name]
      const item=k.refuge.targets[index]
      face(item,name==='switch'?-Math.PI/2:Math.PI)
      p.use()
      if(name==='drink')return {times:[15,44,58,68,83,102,124,141],offset:63}
      if(name==='soup')return {times:[15,27,36,49,66,75],offset:26}
      return {times:[12,17,23],offset:10}
    }
    if(['lid','carry','drawer','cabinet'].includes(name)){
      const item=k.handItems.find(it=>it.kind===name)
      assert(item,'No item '+name);face(item,Math.atan2(item.normal.x,item.normal.z));p.use()
      if(name==='carry')return {times:[18,38,66,88,98],offset:11,input:i=>{if(i===76)p.use()}}
      return {times:[14,24,34],offset:11}
    }
    if(name==='vault'){
      settle(0,-5.949,1,5.916,Math.PI/2,-1.03)
      p.keys.KeyW=true;p.jump();p.keys.KeyW=false
      return {times:[8,14,20,25],offset:6}
    }
    if(name==='mantle'){
      settle(5,-4.8,-1.27,-.47,Math.PI,.27)
      assert.equal(p.nearby()?.text,'Climb onto dock')
      p.jump()
      return {times:[19,31,42,50],offset:22,input:i=>{if(i>15&&i<=43)p.look(0,.037)}}
    }
    assert(['swim','dive','rise'].includes(name),'Unknown action '+name)
    settle(5,-2.15,-1.27,-3.85,.06,name==='rise'?.20:-.41)
    if(name!=='swim'){
      p.keys.KeyC=true;run(93);p.keys.KeyC=false
      if(name==='rise')p.keys.Space=true
    }
    p.keys.KeyW=true
    return {times:name==='rise'?[47,72,91,111]:[17,33,48,62],offset:18}
  }
  return start
}
exports.scenarios=scenarios
if(require.main===module){
  env.HANDS='1'
  require('./renderer.cjs')
}
