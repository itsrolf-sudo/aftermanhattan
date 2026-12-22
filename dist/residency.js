import * as T from 'three'

// World sheets are immutable once the district has finished painting.
// Keep their GPU storage (including anisotropy and mip levels) for the
// entire session. Only geometry is evicted on the low tier. Context loss
// always starts a new world via the reload path in main.js.
function releasePixels(texture){
  const image=texture.image
  if(!image?.width||!image.height)return
  // Keep size metadata for tools and UV transforms. The renderer has
  // finished texImage and mip generation when it invokes onUpdate.
  // Immutable generated sheets own their bottom-up RGBA buffer. Return
  // that allocation immediately, even on a long collection interval.
  if(texture.isDataTexture&&texture.userData.printSheet){
    const data=image.data
    if(data&&data.buffer.byteLength===data.byteLength)
      data.buffer.transferToFixedLength?.(0)
  }
  texture.onUpdate=null
  texture.image={width:image.width,height:image.height}
  if(texture.isCanvasTexture&&image.getContext){
    image.width=1
    image.height=1
  }
}

// Flush only finished, non-aliased print sheets. A material can change
// wrap and filtering during the construction job that paints the sheet.
// Canvas-backed sources for later composites are never in this list.
export function uploadPrints(prints,renderer){
  for(const t of prints){
    t.onUpdate=releasePixels
    renderer.initTexture(t)
  }
  prints.length=0
}

// Maximum decoded RGBA size, rounded up to MiB. Unlisted sheets fit
// within 1024². tests/residency.mjs checks every shipped file against
// these bounds. Reserve before starting a decode, including cache hits.
const sizes=new Map([
  ['canyon',18],['brick_wall_006',16],['red_bricks_04',16],['rough_wood',16],
  ['wood_planks_grey',16],['goods',16],['irradiance',10],['orchard-flat',9],
  ['frontages',8],['flatwalls',7],['flatwalls_n',7],['flatwalls_r',7],
  ['kitchen',2.25],['kitchen-n',1],['wharf',6],['loft-art',6],['room-returns',8],['lamp-depth',6]
])
const MiB=1048576,capacity=18*MiB
export function surfaceBytes(url){
  return (sizes.get(url.slice(7,-5))??4)*MiB
}

// One bounded queue for the district, lighting and actor libraries.
// Keep the manager's normal progress/error contract (including
// offline URL remapping). Only admit another decoded plate after its
// predecessor has been uploaded with its final wrap, format and mip setup.
export function surfaceQueue(renderer,limit=3,manager=T.DefaultLoadingManager){
  const queue=[],images=new T.ImageLoader(new T.LoadingManager())
  let busy=0,available=capacity
  function pump(){
    while(busy<limit&&queue.length){
      // Keep FIFO order. Even the largest atlas can always start once
      // earlier uploads have returned their space.
      if(queue[0].bytes>available)return
      const {url,texture,bytes}=queue.shift()
      available-=bytes
      busy++
      function finish(error){
        if(error)manager.itemError(url)
        manager.itemEnd(url)
        busy--
        available+=bytes
        pump()
      }
      images.load(manager.resolveURL(url),image=>{
        try{
          texture.image=image
          texture.needsUpdate=true
          renderer.initTexture(texture)
        }catch(error){
          console.error(error)
          finish(true)
          return
        }
        finish(false)
      },undefined,()=>finish(true))
    }
  }
  return {load(url){
    const texture=new T.Texture()
    texture.onUpdate=releasePixels
    manager.itemStart(url)
    queue.push({url,texture,bytes:surfaceBytes(url)})
    // Allow the caller to finish configuring the material even if the
    // browser can immediately return a cached image.
    if(queue.length===1)queueMicrotask(pump)
    return texture
  }}
}

export function staticMaps(k,shared){
  const unique=new Set(),aliased=new Set(),sources=new Set()
  function record(t){
    if(!t?.isTexture||unique.has(t)||t.onUpdate||t.isRenderTargetTexture||t.isDepthTexture)return
    if(sources.has(t.source))aliased.add(t.source)
    sources.add(t.source)
    unique.add(t)
  }
  // Explicit whitelist. Never retire the weather/cover fields read by the
  // CPU, animation palettes, live cameras or framebuffer copies.
  k.scene.traverse(o=>{
    const m=o.material
    if(!m)return
    record(m.map)
    record(m.flatSheet)
    record(m.normalMap)
    record(m.roughnessMap)
    record(m.alphaMap)
    record(m.wearMap)
    record(m.uniforms?.blockFaces?.value)
    record(m.uniforms?.fronts?.value)
    record(m.uniforms?.relief?.value)
  })
  for(const key of ['ttProbes','ttRooms','ttGround','ttLampDepth','contactAtlas'])record(shared[key]?.value)
  for(const t of unique)if(!aliased.has(t.source))t.onUpdate=releasePixels

  // Only fixed, permanently resident batches. Visibility, parcel tests
  // and the light cache all use precomputed bounds and element runs.
  // Distance-limited roof, shelter and submerged groups are hidden,
  // never disposed. Only stores with a separate silhouette can evict.
  // Keep indices, mutable positions and every evictable room CPU-side.
  for(const {mesh} of k.partitions){
    if(mesh.parent.silhouette)continue
    for(const a of Object.values(mesh.geometry.attributes)){
      if(a.usage===T.StaticDrawUsage&&!a.isInterleavedBufferAttribute)a.onUpload(dropArray)
    }
  }
}

function dropArray(){
  // Pigeon perches bind to the suspension cables on the first tick.
  // Recheck usage after binding and before giving up the CPU buffer.
  if(this.usage!==T.StaticDrawUsage)return
  const a=this.array
  if(a&&a.byteLength>=65536&&a.byteLength===a.buffer.byteLength)
    a.buffer.transferToFixedLength?.(0)
  this.array=null
}

// Water consumes the opaque scene at order -90. Only once it has
// finished, glazing (-7) takes a new snapshot that includes the waves.
// Reuse storage, never the pixels. No copy from the mirror or CCTV.
export function sceneCopy(){
  const sampler={value:null}
  function release(){
    sampler.value?.dispose()
    sampler.value=null
  }
  function capture(renderer,target){
    const {width,height,texture}=target
    let copy=sampler.value
    if(!copy||copy.image.width!==width||copy.image.height!==height||copy.type!==texture.type){
      release()
      copy=sampler.value=new T.FramebufferTexture(width,height)
      copy.minFilter=copy.magFilter=T.LinearFilter
      copy.type=texture.type
      copy.needsUpdate=true
    }
    renderer.copyFramebufferToTexture(copy)
  }
  return {sampler,release,capture}
}
