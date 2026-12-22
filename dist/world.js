import * as T from 'three'
import {uploadPrints} from './residency.js'
import {createKit} from './kit.js'
import {weatherSystem} from './storm.js'
import {rain} from './rain.js'
import {lightning} from './lightning.js'
import {water} from './water.js'
import {visibility,selectRooms} from './visibility.js'
import {interiorDepth} from './interior-depth.js'
import {districtSteps} from './city.js'
import {climbingBody} from './climb-body.js'
import {atmosphere} from './light.js'
import {ratColony} from './rats.js'
import {pigeons} from './pigeons.js'
import {litterField} from './litter.js'
import {litterArt} from './litter-art.js'
export const views=[
  [-4.8,1,4,.183,-.016],
  [-8.395,17.689,10.64,-.297,-.17],
  [-13.045,1,-5.48,1.88,-.176],
  [11.973,1,-57.483,-1.858,-.148],
  [-5.79,1.65,20.11,3.86,-.104],
  [-2.15,-1.27,-3.85,.24,-.27]
]
// 1 material library, 16 buildings, 2 exterior groups, Orchard House, street bed, water, visibility
// and atmosphere. Each yield represents one finished construction job.
export const sceneJobs=24
export function world(renderer,w,h,q=1){
  const stages=worldSteps(renderer,w,h,q)
  let task=stages.next()
  while(!task.done)task=stages.next()
  return task.value
}
export function* worldSteps(renderer,w,h,q=1,canPresent,loader){
  const prints=[],scene=new T.Scene(),k=createKit(scene,loader,prints)
  const camera=new T.PerspectiveCamera(58,w/h,.055,650)
  const sun=new T.Vector3(.392,.748,-.842).normalize()
  yield 'Loading the surface textures…'
  for(const job of districtSteps(k)){
    uploadPrints(prints,renderer)
    yield job
  }
  const weather=k.weather=weatherSystem(k)
  const river=water(k,renderer,camera,sun)
  k.batch()
  // District vertices are baked in world coordinates. Keep these identity
  // parents clean so Three only propagates dirty transforms through moving
  // branches, including the live player rig, on multi-camera frames.
  scene.matrixAutoUpdate=false
  for(const group of k.sections)group.matrixAutoUpdate=false
  yield 'Preparing water reflections…'
  const select=visibility(k,camera)
  yield 'Preparing the waterfront…'
  const body=climbingBody(k,camera)
  const colony=ratColony(k,camera)
  const flock=pigeons(k,camera)
  const loose=k.litter=litterField(k)
  const showLitter=litterArt(k,loose.items,camera)
  const coverage=interiorDepth(k,camera)
  uploadPrints(prints,renderer)
  const light=atmosphere(k,renderer,camera,sun)
  camera.layers.enable(1)
  const precipitation=rain(k,camera),strike=lightning(k,camera)
  function quality(level){
    q=level;light.quality(level);river.quality(level)
  }
  let field=0,lastZoom=0
  function resize(width,height){
    if(!(width>0&&height>0))return
    k.viewportWidth=width
    k.viewportHeight=height
    camera.aspect=width/height
    // ~99° horizontal on 16:9. Widen vertically on phones and cap the
    // horizontal field at 119° on ultrawide screens to limit edge stretch.
    const base=Math.min(67+12*(1-T.MathUtils.smoothstep(camera.aspect,.86,1.55)),
      360/Math.PI*Math.atan(1.70/camera.aspect))
    field=Math.tan(base*Math.PI/360)
    camera.fov=360/Math.PI*Math.atan(field*(1+lastZoom))
    camera.updateProjectionMatrix();light.resize(width,height)
  }
  quality(q);resize(w,h)
  yield 'Preparing the light…'
  function draw(eye,yaw,pitch,feet,t,dt,indoor,wind,intro=0,hold=false,climbing=null,roll=0,blur=1,zoom=0){
    // Don't let a bad camera sample propagate into temporal render targets.
    if(!Number.isFinite(eye.x+eye.y+eye.z+yaw+pitch+roll+zoom+t+dt)||zoom<=-1)return false
    // Follow relative focal length on portrait, wide and ultrawide screens.
    // Coalesce sub-pixel changes. The projected interaction marker and
    // the water camera use this same matrix in the current frame.
    if(Math.abs(zoom-lastZoom)>.00002||(!zoom&&lastZoom)){
      lastZoom=zoom
      camera.fov=360/Math.PI*Math.atan(field*(1+zoom))
      camera.updateProjectionMatrix()
    }
    camera.position.copy(eye);camera.rotation.set(pitch,yaw,roll,'YXZ')
    camera.updateMatrixWorld()
    wind=weather.advance(eye,t,dt,wind,hold)
    k.refuge.now=t
    precipitation(t,dt,q);strike(t,dt,q)
    k.depths.update(t,hold?0:dt,camera,q)
    const changed=selectRooms(k.sections,feet,q,eye)
    for(let fn of k.dynamic)fn(t,dt,wind,feet)
    body(climbing,t,dt)
    colony(hold||intro>0?0:Math.min(.1,dt),feet,q)
    flock(hold?0:Math.min(.1,dt),t,wind,q)
    loose.update(t,hold?0:dt,wind,eye,q)
    showLitter(t,wind,eye,q)
    light.prepare(t,feet,indoor,intro,hold?0:blur,hold?0:dt)
    const capture=k.stationFeed?.(renderer,camera,select,t,q)
    const reselected=select(renderer.shadowMap.needsUpdate,q,changed||!!capture)
    river.update(t,dt,wind,feet)
    coverage.update(reselected)
    try{return light.render(canPresent)}
    finally{coverage.depth.visible=false}
  }
  return {draw,camera,resize,quality,k,prepareInteractions:light.prepareInteractions}
}
