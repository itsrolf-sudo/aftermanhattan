import * as T from 'three'
import {roosts} from './roosts.js'
import {pigeonBrain} from './pigeon-brain.js'
import {pigeonModel} from './pigeon-model.js'
import {palette,pigeonMaterial} from './pigeon-rig.js'

// One contact layer for resting birds, outside the cached shadow atlas.
// It follows the toes and fades out before the actual upward push.
function contacts(n){
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5)
  const mesh=new T.InstancedMesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`varying vec2 q;
      void main(){
        q=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q;
      void main(){
        float fall=max(0.,1.-dot(q,q));
        vec2 feet=vec2(abs(q.x)-.21,q.y);
        gl_FragColor=vec4(.007,.004,.003,.51*fall*fall+.33*exp(-43.*dot(feet,feet)));
      }`
  }),n)
  mesh.name='Pigeons · contact shade'
  mesh.layers.set(1)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

export function pigeons(k,camera){
  const wires=k.pigeonWires
  const seats=roosts(k).concat(wires.perches)
  const brain=k.pigeons=pigeonBrain(k,seats)
  const birds=k.pigeonSounds=brain.birds
  const count=birds.length,rig=palette(count),mat=pigeonMaterial(rig.map,k.loader)
  const levels=[],patch=contacts(count)
  const bounds=new T.Sphere(new T.Vector3(),.43),vp=new T.Matrix4(),frustum=new T.Frustum()
  const place=new T.Object3D(),candidates=[]
  k.scene.add(patch)
  for(let i=0;i<4;i++){
    // A reflection sees the silhouette at the distance to the virtual
    // camera, through ripples, on a lower resolution render target.
    const model=i===3?levels[0].geometry.clone():pigeonModel(i)
    const attr=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    model.setAttribute('individual',attr.setUsage(T.DynamicDrawUsage))
    const mesh=new T.InstancedMesh(model,mat,count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name='Rock doves · '+['street','near','portrait','reflection'][i]
    mesh.layers.set(i===3?2:1)
    // Perform the test per animal rather than on a single district-wide box.
    mesh.receiveShadow=true;mesh.frustumCulled=false
    k.scene.add(mesh);levels.push(mesh)
  }
  let time=0
  const variants=birds.map((b,i)=>{
    let seed=Math.imul(i+611,1640531527)>>>0
    function sample(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
    return {bird:b,row:i,pigment:.76+sample()*.52,pale:sample(),cast:2*sample()-1,
      level:-1,updated:-1,priority:0,distance:0,direct:false,reflected:false}
  })
  const sort=(a,b)=>a.priority-b.priority
  return function update(dt,t,wind,q){
    const eye=camera.position
    time+=dt
    wires.update(dt,t,wind)
    brain.update(dt,eye,q)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    candidates.length=patch.count=0
    for(const m of levels)m.count=0
    const range=q===0?34:q===1?49:63
    const focal=.5*k.viewportHeight*camera.projectionMatrix.elements[5]
    for(const v of variants){
      const b=v.bird
      if(!b.active)continue
      bounds.center.set(b.x,b.y+.12,b.z)
      const dist=bounds.center.distanceToSquared(eye)
      if(dist>range*range||eye.y<-.25&&dist>400)continue
      const height=focal*b.scale*(b.airborne?.39:.23)
      v.direct=dist*2.25<height*height&&frustum.intersectsSphere(bounds)
      v.reflected=false
      if(eye.y>=0&&dist<1156){
        bounds.center.y*=-1
        v.reflected=bounds.center.distanceToSquared(eye)*12<height*height&&frustum.intersectsSphere(bounds)
      }
      if(!v.direct&&!v.reflected)continue
      v.distance=Math.sqrt(dist);v.priority=v.direct?v.distance*(v.level>0?.91:1):Infinity
      candidates.push(v)
    }
    if(candidates.length>1)candidates.sort(sort)
    let dirty=false
    for(let i=0;i<candidates.length;i++){
      const v=candidates[i],b=v.bird
      const pixelHeight=focal*b.scale*.23/Math.max(.04,v.distance)
      const near=q===0?.88:q===1?1.45:2.1,mid=q===0?3.1:q===1?5.1:8.4
      const portrait=i<(q===2?2:1)&&v.priority<near&&(pixelHeight>84||v.distance<.55)
      const level=portrait?2:i<3+q*2&&v.priority<mid&&(pixelHeight>20||v.distance<1.85)?1:0
      const air=b.airborne
      if(level!==v.level||time-v.updated>=(level===2||air?0:level===1?.026:.092)){
        rig.set(v.row,b,time)
        v.updated=time;v.level=level;dirty=true
      }
      const tilt=b.perch.tilt?b.perch.tilt*Math.cos(b.yaw-b.perch.yaw):0
      place.position.set(b.x,b.y,b.z)
      place.rotation.set(-b.pitch,b.yaw,b.bank+tilt*(1-b.tuck),'YXZ')
      place.scale.setScalar(b.scale)
      place.updateMatrix()
      if(v.direct)submit(levels[level],v)
      if(v.reflected)submit(levels[3],v)
      if(!v.direct||air||b.perch.kind==='wire'||v.distance>8)continue
      place.position.y+=.0025
      place.rotation.set(0,b.yaw,0)
      const w=b.perch.kind==='rail'?.036:.204
      place.scale.set(.156*b.scale,1,w*b.scale)
      place.updateMatrix();patch.setMatrixAt(patch.count++,place.matrix)
    }
    if(dirty)rig.map.needsUpdate=true
    patch.visible=patch.count>0
    if(patch.visible)patch.instanceMatrix.needsUpdate=true
    for(const m of levels){
      m.visible=m.count>0
      if(m.visible){
        m.instanceMatrix.needsUpdate=true
        m.geometry.attributes.individual.needsUpdate=true
      }
    }
  }
  function submit(m,v){
    const j=m.count++
    m.setMatrixAt(j,place.matrix)
    m.geometry.attributes.individual.setXYZW(j,v.row,v.pigment,v.pale,v.cast)
  }
}
