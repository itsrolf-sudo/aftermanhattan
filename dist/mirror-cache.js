import * as T from 'three'

// The canal samples colour and oblique depth together. Prepare rigid
// geometry ahead of the existing capture deadline. Only a finished pair,
// with the exact projection used to draw it, can replace the active one.
export function mirrorCache(k,renderer,camera,mirror,makeTarget){
  const jobs=[],lights=[]
  const projected=new T.Matrix4(),frustum=new T.Frustum()
  const prior=new T.Vector3(),velocity=new T.Vector3(),eye=new T.Vector3(),heading=new T.Vector3()
  const orientation=new T.Quaternion(),previousQ=new T.Quaternion()
  const phase=3,normal=mirror.layers.mask
  let ready=false,back=null,used=0,done=0,cost=0,startTime=0,previous=-1
  let fov=0,started=false,valid=false,previousRemaining=0
  function collect(){
    // Warm only immutable, depth-writing surfaces. Moving props, the
    // horizon, live cables, glass, lights and all transparent layers
    // finish together in their normal renderer order on the due frame.
    const parts=new Map(k.partitions.map(b=>[b.mesh,b]))
    k.scene.traverse(o=>{if(o.isLight)lights.push(o)})
    for(const group of k.sections)for(const mesh of group.children){
      const m=mesh.material
      if(!mesh.isMesh||mesh.matrixAutoUpdate||!m.depthWrite||m.transparent||
         m.userData.flexibleCable||mesh.geometry.attributes.position.usage!==T.StaticDrawUsage)continue
      jobs.push({mesh,batch:parts.get(mesh),mask:0,end:0,submitted:false})
    }
    jobs.sort((a,b)=>a.mesh.renderOrder-b.mesh.renderOrder||a.mesh.material.id-b.mesh.material.id||a.mesh.id-b.mesh.id)
    ready=true
  }
  function cancel(){
    started=false
    used=done=cost=0
  }
  function reset(){
    cancel()
    previous=-1
    previousRemaining=0
    valid=false
  }
  function resize(w,h){
    reset()
    if(!ready)collect()
    // Bound spare memory on very large displays. Use the original
    // single-pass path at the requested resolution beyond this limit.
    if(w*h>1200000){
      back?.dispose()
      back=null
      return
    }
    back??=makeTarget()
    back.setSize(w,h)
    // Allocate and validate the spare outside the rolling update. If the
    // device cannot back both images, retain the original full capture.
    if(renderer.getContext){
      const gl=renderer.getContext(),old=renderer.getRenderTarget()
      let complete=false
      try{
        renderer.setRenderTarget(back)
        complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
      }finally{renderer.setRenderTarget(old)}
      if(!complete){back.dispose();back=null}
    }
  }
  function track(t,pos){
    const elapsed=t-previous
    valid=previous>=0&&elapsed>0&&elapsed<.055&&prior.distanceToSquared(pos)<.25&&
      Math.abs(previousQ.dot(camera.quaternion))>.9998
    if(valid)velocity.subVectors(pos,prior)
    prior.copy(pos)
    previousQ.copy(camera.quaternion)
    previous=t
  }
  function begin(pos,forward,t,lead){
    eye.copy(pos).addScaledVector(velocity,lead)
    if(eye.distanceToSquared(pos)>.15**2||eye.y<.05)return false
    heading.copy(forward)
    orientation.copy(camera.quaternion)
    fov=camera.fov
    startTime=t
    return true
  }
  function schedule(){
    frustum.setFromProjectionMatrix(projected.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse))
    used=done=cost=0
    for(let i=0;i<jobs.length;i++){
      const job=jobs[i],{mesh,batch}=job
      job.end=0
      job.submitted=false
      if(!mesh.visible||!mesh.parent.visible||!mesh.material.visible||
         !(mesh.layers.mask&normal)||(mesh.frustumCulled&&!frustum.intersectsObject(mesh)))continue
      const indices=batch?batch.mirror:mesh.geometry.index.count
      if(!indices)continue
      cost+=indices+2400
      job.end=cost
      used++
    }
    // A small reflected view from a room needs no extra submissions.
    started=used>=48
    return started
  }
  function draw(target,advance,first,last,contracting=false){
    const priorTarget=renderer.getRenderTarget(),auto=renderer.autoClear
    const shadows=renderer.shadowMap,automatic=shadows.autoUpdate
    // Parallax and FOV can take two ticks off the deadline in one
    // frame. On a rapidly closing interval, reserve publication time
    // for the glass, waterline, cables and moving objects. Only adjust
    // the cut in the sorted opaque list, never the predicted viewpoint.
    let stop=done
    if(!last){
      const early=first&&contracting
      const share=advance===3?(early?.47:.41):advance===2?(early?.7:.5):1
      stop+=share*(cost-done)
    }
    try{
      if(!last){
        mirror.layers.set(phase)
        for(const light of lights)light.layers.enable(phase)
      }
      // Temporary layer changes do not touch parent visibility. New
      // entrants and any unfinished opaque jobs run in the last pass.
      for(const job of jobs){
        if(!job.end||job.end>stop||last!==job.submitted)continue
        job.mask=job.mesh.layers.mask
        if(last)job.mesh.layers.mask=0
        else if(job.mask&normal&&job.mesh.visible&&job.mesh.parent.visible&&job.mesh.material.visible){
          job.mesh.layers.enable(phase)
          job.submitted=true
        }
      }
      shadows.autoUpdate=false
      renderer.autoClear=first
      renderer.setRenderTarget(target)
      renderer.render(k.scene,mirror)
    }finally{
      for(const job of jobs){
        if(job.mask){job.mesh.layers.mask=job.mask;job.mask=0}
      }
      if(!last)for(const light of lights)light.layers.disable(phase)
      mirror.layers.mask=normal
      renderer.autoClear=auto
      shadows.autoUpdate=automatic
      renderer.setRenderTarget(priorTarget)
    }
    done=stop
  }
  function render(front,t,dt,pos,forward,remaining,configure,forecast){
    track(t,pos)
    const due=remaining<=0
    const contracting=valid&&!due&&dt>0&&previousRemaining-remaining>1.4*dt
    previousRemaining=due?0:remaining
    let lead=due?0:dt>0?Math.ceil(remaining/dt-1e-6):Infinity
    if(started&&(!valid||remaining===-Infinity||t-startTime>.067||
       Math.abs(fov-camera.fov)>.22||Math.abs(orientation.dot(camera.quaternion))<.99994||
       eye.distanceToSquared(pos)>(due?.085:.19)**2)){
      cancel()
    }
    if(!due){
      if(!back||!valid||lead<1)return null
      // On approach the mirror's reuse interval shrinks each tick. Start
      // stationary work against the expected deadline, but publish only
      // when the real camera requests it. A pause must not start a job.
      if(forecast&&lead>1&&dt>0&&dt<=.054)lead=forecast(velocity,lead)
      if(lead>3||lead*dt>.054)return null
      if(!started){
        if(!begin(pos,forward,t,lead))return null
        configure(back,eye,heading)
        if(!schedule())return null
      }
      if(done<cost)draw(back,lead,!done,false,contracting)
      return null
    }
    if(started){
      draw(back,0,false,true)
      const next=back
      back=front
      cancel()
      return next
    }
    eye.copy(pos)
    heading.copy(forward)
    configure(front,eye,heading)
    draw(front,0,true,true)
    return front
  }
  return {eye,render,resize,reset}
}
