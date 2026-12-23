import * as T from 'three'
import {keyAt} from './celestial.js'

// Directional light has parallel rays. As in Three's shadow pass, draw
// back faces for closed geometry, both sides for foliage and cloth.
// Reject only axis-aligned faces guaranteed to lose to rasterizer culling.
function facing(v){
  return 0x7f81|(v.x<.0001?2:0)|(v.x>-.0001?4:0)|(v.y<.0001?8:0)|
    (v.y>-.0001?16:0)|(v.z<.0001?32:0)|(v.z>-.0001?64:0)
}

function outside(c,planes){
  for(let i=0;i<6;i++){
    const p=planes[i],n=p.normal
    if(n.x*(n.x>0?c.x1:c.x0)+n.y*(n.y>0?c.y1:c.y0)+
       n.z*(n.z>0?c.z1:c.z0)+p.constant<-.08)return true
  }
  return false
}

// Hold only a second element list. Vertex storage is the exact buffer
// used by the material pass. Batches that have never reached this light
// volume need no GPU allocation. Reuse the same list on stable coverage.
function shadowGeometry(source,batch,fixed){
  if(!fixed)return source.geometry
  const g=new T.BufferGeometry(),base=source.geometry
  g.setAttribute('position',base.attributes.position)
  if(source.material.alphaTest&&base.attributes.uv)g.setAttribute('uv',base.attributes.uv)
  if(!batch)g.setIndex(base.index)
  g.boundingSphere=base.boundingSphere
  g.boundingBox=base.boundingBox
  // Releasing a distant room's vertex storage must retire the associated
  // depth VAO too. GL will rebind both from CPU data on the next visit.
  base.addEventListener('dispose',()=>{g.dispose()})
  return g
}

function pack(job,view,planes){
  const {groups}=job.batch,g=job.proxy.geometry
  const mask=job.cull?view.mask:0x7fff
  // A removed provision changes the index stream even if the shadow
  // camera and its visibility masks did not move between updates.
  let changed=!g.index||job.batch.castersDirty
  job.batch.castersDirty=false
  for(const c of groups){
    const x=view.eye.x-c.x,y=view.eye.y-c.y,z=view.eye.z-c.z
    const d=x*x+y*y+z*z
    const scale=c.limitDistance<=35&&c.limitDistance!==18?view.fine:view.range
    const limit=c.limitDistance===23?23:c.limitDistance*scale
    const reach=limit+c.r+((c.state>0&&(c.state&32767))?.27:0)
    const sealed=c.inside&&c.y1<4.7&&(c.x0>view.east||c.x1< -view.west)
    // Include visible geometry beyond the regular caster radius, just
    // as the shared colour/shadow list does for low, grazing light.
    const eligible=(!sealed&&d<(53+c.r)**2)||(c.state>0&&(c.state&0x3fffffff))
    const bits=eligible&&d<reach*reach&&!outside(c,planes)?c.mask&mask:0
    if(c.simple&&bits){
      // The sun pass runs before colour selection. Use its previous
      // visible tier in the hysteresis band, then test the current eye.
      const previous=c.state>0&&(c.state&0x3fffffff)?c.coarse:c.sunFar
      const far=d>(c.r+view.fine*(previous?8.1:9.4))**2
      if(far!==c.sunFar){changed=true;c.sunFar=far}
    }
    if(c.sunBits!==bits){changed=true;c.sunBits=bits}
  }
  if(!changed)return g.drawRange.count
  const {starts,elements}=job.batch
  let count=0
  for(const c of groups){
    if(!c.sunBits)continue
    if(!g.index){
      const src=job.source.geometry.index.array
      g.setIndex(new T.BufferAttribute(new src.constructor(src.length),1).setUsage(T.DynamicDrawUsage))
    }
    if(c.sunFar){
      g.index.array.set(c.simple,count)
      count+=c.simple.length
      continue
    }
    const out=g.index.array
    for(let j=c.first;j<c.last;j+=2)if(starts[j+1]&c.sunBits){
      const end=starts[j+2]
      for(let i=starts[j];i<end;i++)out[count++]=elements[i]
    }
  }
  g.setDrawRange(0,count)
  if(count){
    g.index.clearUpdateRanges()
    g.index.addUpdateRange(0,count)
    g.index.needsUpdate=true
  }
  return count
}

const steps=7
export function sunCache(k,renderer,camera,sun){
  const shadow=sun.shadow,light=new T.DirectionalLight()
  light.shadow.camera.copy(shadow.camera)
  const scene=new T.Scene(),materials=new Map()
  scene.matrixWorldAutoUpdate=false
  const fixed=[],moving=[],partitions=new Map(k.partitions.map(b=>[b.mesh,b]))
  k.scene.traverse(source=>{
    if(!source.isMesh||!source.castShadow)return
    const m=source.material
    const side=m.shadowSide??(m.side===T.DoubleSide?T.DoubleSide:1-m.side)
    const key=m.alphaTest?m:side
    if(!materials.has(key)){
      materials.set(key,new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side,
        alphaTest:m.alphaTest,map:m.alphaTest?m.map:null,alphaMap:m.alphaMap}))
    }
    const batch=partitions.get(source),material=materials.get(key)
    const stationary=batch||!source.matrixAutoUpdate&&!source.isInstancedMesh
    const geometry=shadowGeometry(source,batch,stationary)
    const proxy=source.isInstancedMesh?new T.InstancedMesh(geometry,material,0):new T.Mesh(geometry,material)
    if(source.isInstancedMesh)proxy.instanceMatrix=source.instanceMatrix
    proxy.matrixAutoUpdate=false;proxy.visible=false
    proxy.frustumCulled=source.frustumCulled
    scene.add(proxy)
    const work=1200+(source.geometry.index?.count||0)
    const list=stationary&&!m.userData.flexibleCable?fixed:moving
    list.push({source,proxy,batch,work,cull:side===T.BackSide})
  })
  // Balance the large, mixed material batches across the lead-in. Leave
  // all articulated doors, turbines and floating parts for publication.
  const bins=Array.from({length:steps},()=>({work:0,jobs:[]}))
  for(const job of fixed.sort((a,b)=>b.work-a.work)){
    const bin=bins.reduce((a,b)=>a.work<=b.work?a:b)
    bin.work+=job.work
    bin.jobs.push(job)
  }
  const view={eye:new T.Vector3()},published={eye:new T.Vector3()}
  const direction=new T.Vector3(),clear=new T.Color()
  const repair=new T.Box2(),rect=new T.Box2(),projection=new T.Matrix4(),narrow=new T.Frustum()
  const doors=k.doors.map(d=>d.t),centre=new T.Vector3()
  // A hinge sweeps a fixed rectangle until the next sun publication.
  // Preserve its stationary colour AND exact depth once. Restore both
  // attachments by a local GPU blit before drawing moving casters.
  const background=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const stored=new T.Box2(),gl=renderer.getContext()
  let backgroundFB=null,publishedFB=null,pendingFB=null
  let back=null,step=-1,verified=false,recenter=false
  // Two packed, nearest-filtered colour images need only one depth
  // attachment. The published image is sampled exclusively as RGBA.
  function resize(res){
    const a=shadow.map,b=back
    shadow.map=back=null;step=-1;verified=false
    if(a&&b)a.depthTexture=null
    a?.dispose();b?.dispose()
    shadow.mapSize.set(res,res)
    background.setSize(Math.ceil(res*.085),Math.ceil(res*.085))
    backgroundFB=publishedFB=pendingFB=null
    stored.makeEmpty()
  }
  function target(){
    const n=shadow.mapSize.x
    const depthTexture=shadow.map?.depthTexture||new T.DepthTexture(n,n,T.UnsignedIntType)
    const t=new T.WebGLRenderTarget(n,n,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture})
    t.texture.name='Orchard sunlight'
    return t
  }
  function start(ray,q,shift){
    direction.copy(ray)
    recenter=shift
    if(shift)light.target.position.copy(centre)
    else light.target.position.copy(sun.target.position)
    light.position.copy(light.target.position).addScaledVector(direction,84)
    light.target.updateMatrixWorld();light.updateMatrixWorld()
    light.shadow.updateMatrices(light)
    view.mask=facing(direction)
    view.eye.copy(camera.position)
    const focal=.5*k.viewportHeight*camera.projectionMatrix.elements[5]
    view.range=q===0?.66:q===1?.93:1.61
    view.fine=view.range*Math.max(.72,Math.min(1,Math.sqrt(focal/540)))
    const incidence=direction.x/Math.max(.062,direction.y)
    view.west=10.52+3.35*Math.max(0,incidence)
    view.east=10.52+3.35*Math.max(0,-incidence)
    if(!back){back=target();verified=false}
    repair.makeEmpty()
    step=0
  }
  function submit(jobs,frustum=light.shadow.getFrustum(),state=view){
    for(const job of jobs){
      const {source,proxy,batch}=job
      let parent=source.parent
      while(parent&&parent.visible)parent=parent.parent
      if(parent||!source.material.visible||!source.castShadow)continue
      if(jobs===moving){
        if(!source.visible&&!source.material.userData.flexibleCable)continue
        source.updateWorldMatrix(true,false)
        if(source.isInstancedMesh){
          proxy.count=source.count
          proxy.boundingSphere=source.boundingSphere
        }
      }
      proxy.matrixWorld.copy(source.matrixWorld)
      if(batch&&(outside(batch.box,frustum.planes)||!pack(job,state,frustum.planes)))continue
      if(!batch&&frustum===narrow&&!frustum.intersectsObject(proxy))continue
      proxy.visible=true
    }
  }

  // The entire sweep of a moving door (including the handles) fits
  // inside a vertical cylinder about its hinge. Project that cylinder
  // into the published orthographic map. Rebuild just those texels,
  // including the geometry exposed as the old silhouette moves away.
  function doorBounds(){
    rect.makeEmpty()
    const n=shadow.mapSize.x,m=shadow.matrix.elements
    for(let i=0;i<doors.length;i++){
      const d=k.doors[i]
      if(doors[i]===d.t)continue
      doors[i]=d.t
      const p=d.root.position,r=d.w+.18,h=d.h/2+.05
      const x=(m[0]*p.x+m[4]*(p.y+d.h/2)+m[8]*p.z+m[12])*n
      const y=(m[1]*p.x+m[5]*(p.y+d.h/2)+m[9]*p.z+m[13])*n
      const dx=(Math.hypot(m[0],m[8])*r+Math.abs(m[4])*h)*n+2
      const dy=(Math.hypot(m[1],m[9])*r+Math.abs(m[5])*h)*n+2
      if(x+dx<=0||x-dx>=n||y+dy<=0||y-dy>=n)continue
      rect.min.x=Math.max(0,Math.min(rect.min.x,Math.floor(x-dx)))
      rect.min.y=Math.max(0,Math.min(rect.min.y,Math.floor(y-dy)))
      rect.max.x=Math.min(n,Math.max(rect.max.x,Math.ceil(x+dx)))
      rect.max.y=Math.min(n,Math.max(rect.max.y,Math.ceil(y+dy)))
    }
    return !rect.isEmpty()
  }
  function patch(target,cam,state,area){
    const {min,max}=area,n=target.width
    const w=max.x-min.x,h=max.y-min.y
    projection.makeScale(n/w,n/h,1).setPosition((n-max.x-min.x)/w,(n-max.y-min.y)/h,0)
    narrow.setFromProjectionMatrix(projection.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse))
    target.scissor.set(min.x,min.y,w,h)
    target.scissorTest=true
    try{
      // Unions of multiple doors can exceed the scratch tile. Rebuild
      // those, and all repairs to a pending sun map, in a single pass.
      const tile=target===shadow.map&&publishedFB&&backgroundFB&&w<=background.width&&h<=background.height
      if(tile){
        const old=renderer.getRenderTarget()
        const save=!stored.equals(area)
        if(save){
          stored.makeEmpty()
          submit(fixed,narrow,state)
          render(target,cam,true)
        }
        // setRenderTarget binds both attachments. Temporarily override
        // READ only, then put the driver back in sync with Three before
        // handing control to any other pass. No readback or GL queries.
        try{
          renderer.setRenderTarget(save?background:target)
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,save?publishedFB:backgroundFB)
          const x=save?min.x:0,y=save?min.y:0,u=save?0:min.x,v=save?0:min.y
          gl.blitFramebuffer(x,y,x+w,y+h,u,v,u+w,v+h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
          if(save)stored.copy(area)
        }finally{
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,save?backgroundFB:publishedFB)
          renderer.setRenderTarget(old)
        }
      }else submit(fixed,narrow,state)
      submit(moving,narrow,state)
      render(target,cam,!tile)
    }finally{
      target.scissorTest=false
      target.scissor.set(0,0,n,n)
    }
  }
  // Work ahead on a predictable orbit, including the change in map
  // centre on a long walk. A camera cut or accelerated clock can
  // supersede a build. Do not expose a partial colour image or matrix.
  const predicted=new T.Vector3()
  function advance(ray,dt,q,remaining,dirty,swinging,feet){
    const offset=Math.hypot(sun.target.position.x-feet.x,sun.target.position.z-feet.z)
    const shift=!shadow.map||offset>6.8
    if(shift)centre.set(Math.round(feet.x/6)*6,8,Math.round(feet.z/6)*6)
    if(offset>9||shift&&!dt)dirty=true
    if(step>=0&&recenter&&step>=steps)remaining=0
    const changed=doorBounds()
    const result=progress(ray,dt,q,remaining,dirty,swinging,shift)
    if(!result&&changed&&shadow.map){
      patch(shadow.map,shadow.camera,published,rect)
      // The two colour images share depth. If this write overlaps a
      // staged refresh, repair that exact pixel rectangle on commit.
      if(step>0)repair.union(rect)
    }
    return result
  }
  function progress(ray,dt,q,remaining,dirty,swinging,shift){
    const publish=dirty||remaining<=0||!shadow.map
    if(!publish&&step<0){
      if(!dt||swinging||!shift&&remaining>steps*dt)return false
      const time=k.weather.hour+(k.weather.timeMode?0:Math.min(steps,Math.ceil(remaining/dt))*dt/60)
      keyAt(time,predicted)
      if(predicted.dot(ray)<.999)return false
      start(predicted,q,shift)
    }
    if(publish&&(dirty||step<0||direction.distanceToSquared(ray)>1e-7))start(ray,q,shift)
    if(step<0||!publish&&step>=steps)return false
    const first=step===0,limit=publish?steps:step+1
    for(let i=step;i<limit;i++)submit(bins[i].jobs)
    if(publish)submit(moving)
    if(!render(back,light.shadow.camera,first)){
      step=-1
      if(shadow.map)back.depthTexture=null
      back.dispose();back=null
      return false
    }
    step=limit
    if(!publish)return false
    if(!repair.isEmpty())patch(back,light.shadow.camera,view,repair)
    const old=shadow.map
    sun.position.copy(light.position)
    sun.target.position.copy(light.target.position)
    sun.target.updateMatrixWorld();sun.updateMatrixWorld()
    shadow.updateMatrices(sun)
    const eye=published.eye.copy(view.eye)
    Object.assign(published,view)
    published.eye=eye
    shadow.map=back;back=old
    stored.makeEmpty()
    const previousFB=publishedFB
    publishedFB=pendingFB;pendingFB=previousFB
    // Allocate the spare during initial load or a requested quality
    // change. Never allocate a full shadow image mid-stride.
    if(!back){
      back=target()
      renderer.initRenderTarget(back)
      // Obtain GL names only on allocation. The depth format must be
      // identical to the sun map for the combined, unfiltered blit.
      const oldTarget=renderer.getRenderTarget()
      renderer.setRenderTarget(background)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)
        backgroundFB=gl.getParameter(gl.FRAMEBUFFER_BINDING)
      renderer.setRenderTarget(oldTarget)
      verified=false
    }
    step=-1
    return direction
  }
  function render(target,cam,first){
    const previous=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try{
      renderer.setRenderTarget(target)
      if(target===back&&!verified){
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
          return false
        }
        pendingFB=gl.getParameter(gl.FRAMEBUFFER_BINDING)
        verified=true
      }
      renderer.autoClear=false
      if(first){
        renderer.setClearColor(0xffffff,1)
        renderer.state.buffers.color.setMask(true)
        renderer.state.buffers.depth.setMask(true)
        renderer.clear(true,true,false)
      }
      renderer.render(scene,cam)
      return true
    }finally{
      for(const o of scene.children)o.visible=false
      renderer.setClearColor(clear,alpha)
      renderer.autoClear=auto
      renderer.setRenderTarget(previous)
    }
  }
  return {advance,resize}
}
