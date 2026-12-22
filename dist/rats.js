import * as T from 'three'
import {ratBrain} from './rat-brain.js'
import {ratModel,coat} from './rat-model.js'
import {ratPaws} from './rat-paws.js'
import {ratTail} from './rat-tail.js'

const {smoothstep}=T.MathUtils
const tau=2*Math.PI
// The contact patch tracks the underside of the pelvis when the rat
// stands up. Keeping it separate from the cached sun map prevents a
// shadow being left on the boards after a sudden sprint.
function contact(){
  const g=new T.PlaneGeometry(.192,.354,4,6).rotateX(-Math.PI/2)
  const m=new T.ShaderMaterial({
    vertexShader:`varying vec2 q;
      void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
      void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(.009,.004,.001,.84*a*a);}`,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  })
  return new T.Mesh(g,m)
}
export function ratColony(k,camera){
  const {rats,nav,update}=ratBrain(k)
  k.ratSounds=rats
  const shared=coat(k.loader),pool=[],candidates=[],shadow=contact()
  const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),.39)
  // The district has many home ranges but only four physical rigs. A
  // dormant animal holds a path, a few scalars and no graphics buffers.
  for(let i=0;i<4;i++){
    const root=new T.Group(),patch=shadow.clone()
    const model=ratModel(root,shared),paws=ratPaws(root,nav),tail=ratTail(root,nav)
    root.traverse(o=>{
      if(o.material){
        o.material.defines.TT_ANIMAL=1
        o.castShadow=false
      }
    })
    root.visible=false;root.name='Norway rat'
    root.add(patch);k.scene.add(root)
    pool.push({root,patch,model,paws,tail,owner:null,timer:0,level:0})
  }
  for(const r of rats){
    r.slot=null;r.distance2=0;r.previousX=r.x;r.previousZ=r.z
    r.pose={phase:0,run:0,stand:0,groom:0,freeze:0,hip:new T.Vector3(),shoulder:new T.Vector3(),tail:new T.Vector3(),nose:new T.Vector3()}
  }
  function release(s){
    s.root.visible=false
    if(s.owner)s.owner.slot=null
    s.owner=null
  }
  function byDistance(a,b){return a.priority-b.priority}
  return function animate(dt,feet,q){
    update(dt,feet,k.footNoise||0);k.footNoise=0
    const eye=camera.position
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    candidates.length=0
    for(const r of rats){
      r.draw=false
      if(!r.active)continue
      const p=r.pose,d=Math.hypot(r.x-r.previousX,r.z-r.previousZ)
      r.previousX=r.x;r.previousZ=r.z
      p.run=smoothstep(r.speed,.32,1.35)
      const stride=r.scale*(.105+.055*p.run+.14*smoothstep(r.speed,1.05,2.7))
      const phase=p.phase
      p.phase=(phase+tau*d/stride)%tau
      const blend=1-Math.exp(-dt*(r.speed>.1||r.freeze?21:7.2))
      p.stand+=(r.stand-p.stand)*blend
      p.groom+=(r.groom-p.groom)*blend
      p.freeze+=(r.freeze-p.freeze)*(1-Math.exp(-dt*21))
      bounds.center.set(r.x,r.y+.072,r.z)
      r.distance2=bounds.center.distanceToSquared(eye)
      if(r.distance2>(q===0?64:121)||!frustum.intersectsSphere(bounds)){
        // Still audible immediately behind the listener. Advance the
        // contact counter without evaluating IK or uploading any geometry.
        if(r.distance2<25&&((phase<Math.PI)!==(p.phase<Math.PI)))r.step++
        continue
      }
      r.priority=r.distance2*(r.slot?.81:1)
      candidates.push(r)
    }
    if(candidates.length>1)candidates.sort(byDistance)
    const count=Math.min(candidates.length,q===0?2:q===1?3:4)
    for(let i=0;i<count;i++)candidates[i].draw=true
    for(const s of pool)if(s.owner&&!s.owner.draw)release(s)
    for(let i=0;i<count;i++){
      const r=candidates[i],reset=!r.slot
      if(reset){
        for(const s of pool)if(!s.owner){s.owner=r;r.slot=s;s.timer=0;s.level=0;break}
      }
      const s=r.slot,d=r.distance2
      const close=q===0?1.4:q===1?2.1:2.7
      const level=d<(close+(s.level===2?.19:0))**2?2:d<(s.level?30:25)?1:0
      s.timer+=dt
      if(!reset&&(dt===0||level===s.level&&s.timer<(level===2?0:level===1?.031:.066)&&r.speed<1))continue
      const {root,patch}=s,p=r.pose
      root.visible=true
      root.position.set(r.x,r.y,r.z);root.rotation.y=r.yaw
      root.scale.setScalar(r.scale)
      patch.position.set(0,.007,-.008-.038*p.stand)
      patch.scale.z=1-.37*p.stand
      s.model(p,r,level)
      s.paws(r,p,s.timer,level===2,reset)
      s.tail(r,p,s.timer,level===2,reset)
      s.level=level;s.timer=0
    }
  }
}
