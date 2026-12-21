// Climbing rig. Coordinates in the patterns are millimetres; +X is the
// outside of the right hand, +Z faces the climber. Mirror the same patterns
// at the left shoulder so each grip keeps its thumb on the inside.
import {anatomy,bindHand} from './anatomy.js'
import {skinMaterial} from './skin.js'
import {fieldPhone} from './phone.js'
import * as T from 'three'

const V=T.Vector3, {sin,cos,PI,abs,pow}=Math
const {clamp,lerp,smoothstep}=T.MathUtils
const canvas=0x535648, fold=0x303632, lining=0x212424, edge=0x827560, suede=0x785337
const hide=0x664935, welt=0x392f26, grip=0x2e3030, rubber=0x212123
const ochre=0xe29b44, thread=0xb7a07d, nickel=0xa39072

// Sew cross sections along a centre line. A seam is duplicated in UV space,
// but the normals are shared. Section shade bakes short-range self-occlusion
// at the cuff, joints, etc. One indexed draw per independently posed part.
function pattern(draw){
  const p=[],u=[],c=[],indices=[],seams=[]
  const hue=new T.Color(),axis=new V(),across=new V(),front=new V()
  const signed=(v,e)=>Math.sign(v)*pow(abs(v),e)
  function loft(rows,col,n=12,e=1,bend=false,wrinkle=0){
    let v=0
    const base=p.length/3
    const width=Math.round(Math.max(...rows.map(r=>r[3]+r[4]))*PI)/136
    for(let j=0;j<rows.length;j++){
      const [x,y,z,w,d,ao=1]=rows[j],a=rows[Math.max(j-1,0)],b=rows[Math.min(j+1,rows.length-1)]
      if(j)v+=Math.hypot(x-a[0],y-a[1],z-a[2])/136
      axis.set(0,1,0)
      if(bend)axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(abs(axis.x)>.92)across.set(0,1,0)
      else across.set(1,0,0)
      across.addScaledVector(axis,-across.dot(axis)).normalize()
      front.crossVectors(across,axis)
      const start=p.length/3
      seams.push(start,start+n)
      hue.set(col)
      for(let i=0;i<=n;i++){
        const t=2*PI*(i%n)/n,crease=wrinkle*(sin(3*t+j*.83)+.52*sin(6*t-j*.38)+.33*sin(8*t+j*1.62))
        const du=(w+crease)*signed(cos(t),e),dv=(d+crease)*signed(sin(t),e)
        p.push(.001*(x+across.x*du+front.x*dv),.001*(y+across.y*du+front.y*dv+wrinkle*1.7*sin(t*2.0+.67*j)),.001*(z+across.z*du+front.z*dv))
        const g=ao*(1+.046*sin(7*t+9*j)+.045*crease)
        c.push(hue.r*g,hue.g*g,hue.b*g)
        u.push(i*width/n,v)
        if(i<n&&j){
          const q=start+i,h=q-n-1
          indices.push(h,q,h+1,h+1,q,q+1)
        }
      }
    }
    const top=base+(rows.length-1)*(n+1)
    for(let i=1;i<n-1;i++) indices.push(base,base+i,base+i+1,top,top+i+1,top+i)
  }
  function cord(points,r,col,n=6){
    loft(points.map(([x,y,z])=>[x,y,z,r,r]),col,n,1,true)
  }
  function band(x,y,z,w,h,d,col,n=16,e=.86){
    const f=h/2,b=Math.min(.32*h,1.3)
    loft([[x,y-f,z,w-b,d-b,.66],[x,y-f+b,z,w,d],[x,y+f-b,z,w,d],[x,y+f,z,w-b,d-b,.9]],col,n,e)
  }
  draw(loft,cord,band)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let i=0;i<seams.length;i+=2){
    const a=seams[i],b=seams[i+1]
    axis.fromBufferAttribute(normals,a).add(across.fromBufferAttribute(normals,b)).normalize()
    normals.setXYZ(a,axis.x,axis.y,axis.z)
    normals.setXYZ(b,axis.x,axis.y,axis.z)
  }
  geo.computeBoundingSphere()
  return geo
}

function sleeve(loft,cord,band){
  loft([[0,-15,0,12,12],[0,-2,0,27,24],[0,10,0,33,30],[0,26,0,42,39,.67]],lining,18)
  loft([[0,25,0,42,39,.67],
    [0,50,0,47,43],[0,70,0,51,47,.71],[2,77,0,61,52],[2,89,0,58,53],
    [-1,99,0,52,45,.6],[-3,107,0,58,52],[-2,119,0,57,52],[1,133,0,54,49,.61],
    [1,151,0,62,59],[1,184,0,66,61],[2,206,1,63,60],[0,216,0,59,55,.67],
    [0,229,-2,70,65],[0,240,1,67,61],[0,252,0,62,59,.61],[0,261,0,66,64],
    [0,282,0,59,57],[0,301,0,40,41],[0,308,0,14,14]],canvas,24,.97,false,2.5)
  band(0,31,0,48,32,46,fold,20)
  for(let i=0;i<4;i++)band(0,18+i*5,0,49,3.25,47,i===0?edge:fold,20)
  band(0,51,0,53,22,50,lining,20)
  band(0,42,0,53.8,2.7,51,welt,20)
  band(0,56,0,53.8,3.7,51,ochre,20)
  band(0,64,0,54,5,51,grip,20)
  cord([[46,78,26],[43,99,27],[46,109,29],[44,134,28],[55,160,32],[53,201,36],[54,231,35]],2.4,fold)
  loft([[0,120,47,19,9,.7],[0,147,51,31,12],[0,169,50,38,16],[0,197,48,41,20],
    [0,220,47,39,18],[0,240,50,30,12]],fold,14,.86)
  for(let s of [-1,1])cord([[s*17,132,55],[s*23,159,62],[s*26,181,63],[s*29,200,64]],1.2,edge)
}

function arm(loft){
  loft([[0,-52,0,13,12],[0,-39,0,44,44],[0,-12,0,62,61],[0,24,0,65,65,.72],
    [0,49,0,70,71],[0,66,0,63,64,.67],[0,83,0,75,72],[0,156,0,82,81],
    [0,196,0,78,78],[0,251,0,90,86],[0,288,0,85,82],[0,324,0,60,65],[0,350,0,19,25]],
    canvas,18,.93,false,2.6)
}

function fieldSpoon(loft){
  // Oval bowl, narrow stem and rolled end. The steel is carried in
  // hand space so the utensil cannot leave the palm during the lift.
  loft([[0,-31,6,4,1.6],[0,-27,4,13,2.3],[0,-18,2,18,3],
    [0,0,0,21,4],[0,16,1,16,3.6],[0,29,4,8,2.3],[0,38,6,5,1.7],
    [0,64,4,5,2],[0,109,1,9,3],[0,162,0,11,4],[0,180,0,9,3],
    [0,185,0,4,2]],0xbdb4a5,12)
  loft([[0,-24,7,5,1],[0,-16,6,12,2],[0,0,6,17,2],[0,13,6,13,2],[0,20,7,5,1]],0xa8421f,8)
}
function boot(loft,cord,band){
  // Ball of the foot bears on the rung at the origin.
  loft([[0,0,61,54,132],[0,6,60,59,141],[0,25,60,61,143],[0,32,60,57,139]],rubber,18,.6)
  band(0,29,60,61,7,141,welt,16,.62)
  loft([[0,30,61,57,138],[0,55,61,57,137],[0,72,75,56,121],[0,94,94,54,101],
    [0,117,115,52,78],[0,158,129,56,62],[0,185,131,59,60]],hide,16,.69)
  loft([[0,18,-35,54,44],[0,33,-34,60,52],[0,48,-33,56,49],[0,61,-32,51,39],[0,72,-29,35,20]],grip,16,.7)
  band(0,173,130,66,32,67,grip,16)
  for(let j=0;j<5;j++){
    const y=74+16*j,z=4+13*j
    for(let s of [-1,1]){
      band(s*32,y,z+8,6,8,7,nickel,7)
      cord([[s*31,y,z+8],[0,y+6,z-5],[s*-31,y+16,z+22]],2.7,lining)
    }
  }
}
function shin(loft,cord,band){
  loft([[0,0,0,51,49],[0,48,0,60,60],[0,66,0,76,69],[0,79,0,69,64],
   [0,96,0,61,59,.65],[0,115,0,71,71],[0,168,0,79,81],[0,241,0,82,84],
   [0,270,0,72,74,.61],[0,283,0,79,77],[0,325,0,72,74],[0,365,0,61,66]],
   fold,16,.91,false,3.6)
  band(0,46,0,68,19,68,lining)
}
function thigh(loft,cord,band){
  loft([[0,-47,0,37,45],[0,-21,0,71,66],[0,5,0,80,75],[0,54,0,79,82],
   [0,77,0,74,70,.71],[0,91,0,83,79],[0,132,0,88,86],[0,208,0,95,96],
   [0,278,0,92,94],[0,354,0,101,100],[0,386,0,80,81],[0,414,0,28,29]],
   fold,18,.9,false,2.9)
  loft([[0,-54,35,31,18],[0,-38,38,63,38],[0,0,45,74,44],[0,67,47,67,39],
    [0,80,41,43,26]],grip,14,.75)
  band(0,132,0,91,21,89,lining)
  band(0,236,0,97,37,98,welt)
  band(0,236,98,27,42,7,grip,12,.53)
  band(0,236,105,19,26,4,nickel,10,.58)
}

// Keep a continuous silhouette from the jacket to the trouser legs even
// when the player is looking almost straight down past the waist.
function waist(loft,cord,band){
  loft([[0,-91,0,111,73,.42],[0,-66,0,156,92],[0,8,0,182,101],[0,69,0,175,113],
    [0,104,0,162,108]],fold,20,.86)
  band(0,68,0,181,54,120,welt,24)
  band(0,70,-120,43,56,7,nickel,12,.46)
  band(0,70,-127,35,40,6,grip,12,.46)
  for(let s of [-1,1]){
    const x=105*s
    band(x,56,-93,54,92,38,fold,14,.73)
    band(x,74,-113,53,51,23,canvas,14,.73)
    band(x,51,-136,11,45,4,welt,10,.63)
    band(x,55,-140,6,11,2,nickel,8)
    band(x,85,-118,17,4,20,lining,10)
  }
  loft([[0,85,0,154,102,.6],[0,103,0,171,121],[0,146,7,183,128],[0,171,13,177,126,.73],
    [0,188,21,189,134],[0,282,40,198,123],[0,359,37,214,131],[0,419,42,208,132],[0,487,48,194,119],
    [0,524,49,109,77]],canvas,24,.9,false,3.3)
  // Storm flap and zipper run past the last visible fold of the jacket.
  const zip=[[0,94,-125],[0,152,-123],[0,199,-117],[0,282,-89],[0,358,-102],[0,427,-98],[0,477,-81],[0,503,-56]]
  cord(zip,9,welt,8)
  cord(zip.map(([x,y,z])=>[x+1,y,z-8]),2.25,nickel)
  for(let s of [-1,1])cord(zip.map(([x,y,z])=>[x+s*8,y,z-3]),3.3,lining)
  band(0,357,-111,7,19,5,nickel,8,.61)
  cord([[0,352,-114],[0,355,-126],[7,324,-124]],3.8,grip)
  cord([[6,324,-124],[7,318,-123]],4.1,ochre)
  for(let s of [-1,1])cord([[92*s,106,-100],[119*s,220,-81],[141*s,365,-65],[150*s,456,-53]],14,fold)
}

// Shared, mipmapped twill/grain tile. Keep the district's cloth shader
// variant (storm light, rain, shafts and surface response).
function fabric(k){
  const size=128,rgba=new Uint8Array(size*size*4),xyz=new Uint8Array(rgba.length)
  let seed=94523
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4
    const weft=(x+y)%4===0
    const g=197+(weft?-37:0)+59*(random()-.5)+8*sin(.147*x+.39*y)
    rgba[i]=rgba[i+1]=rgba[i+2]=g
    xyz[i]=128+80*(random()-.5)+(weft?32:-9)
    xyz[i+1]=128+98*(random()-.5)+(weft?26:-9)
    xyz[i+2]=246
    rgba[i+3]=xyz[i+3]=255
  }
  const tile=data=>{
    const img=new T.DataTexture(data,size,size)
    img.minFilter=T.LinearMipmapLinearFilter;img.magFilter=T.LinearFilter
    img.wrapS=img.wrapT=T.RepeatWrapping
    img.generateMipmaps=true
    img.needsUpdate=true
    return img
  }
  const m=k.mats.cloth.clone()
  m.map=tile(rgba)
  m.map.colorSpace=T.SRGBColorSpace
  m.normalMap=tile(xyz)
  m.normalScale.set(.62,.62)
  m.roughness=.73
  m.vertexColors=true
  return m
}

// Analytic two-link solve. Roll follows the bend plane, so the knee guard
// and outside seam stay facing the same way while the limb changes length.
const dir=new V(),lateral=new V(),out=new V(),basis=new T.Matrix4()
function bendAt(start,end,joint,pole,length){
  dir.subVectors(end,start)
  const d=dir.length()
  dir.divideScalar(d||1)
  pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  const height=Math.sqrt(Math.max(.002,length*length-d*d*.25))
  joint.lerpVectors(start,end,.5).addScaledVector(pole,height)
}
function poseLink(mesh,from,to,len,normal){
  mesh.position.copy(from)
  dir.subVectors(to,from)
  const d=dir.length()
  dir.divideScalar(d||1)
  lateral.crossVectors(dir,normal).normalize()
  out.crossVectors(lateral,dir)
  mesh.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,dir,out))
  mesh.scale.y=d/len
}

export function climbingBody(k,camera){
  const root=new T.Group(),material=fabric(k)
  const surface=skinMaterial(k),hands=anatomy(),phone=fieldPhone(k)
  const geometries=[sleeve,arm,boot,shin,thigh].map(pattern)
  root.name='Ladder grip'
  k.scene.add(root)
  root.visible=false
  const torso=new T.Mesh(pattern(waist),material)
  torso.layers.set(1)
  torso.receiveShadow=true
  const settle=new T.Group()
  settle.layers.set(1)
  settle.add(torso)
  root.add(settle)
  root.layers.set(1)
  // Keep the entire rig outside scene updates while detached.
  const update=T.Group.prototype.updateMatrixWorld
  root.updateMatrixWorld=function(force){if(this.visible)update.call(this,force)}
  const halves=[-1,1].map(side=>{
    const group=new T.Group()
    group.layers.set(1)
    group.scale.x=side
    settle.add(group)
    const hand=new T.Group(),fingers=bindHand(hands,surface)
    hand.layers.set(1)
    hand.add(fingers.mesh)
    group.add(hand)
    const [forearm,upper,shoe,calf,leg]=geometries.map(g=>{
      const m=new T.Mesh(g,material)
      m.layers.set(1)
      m.receiveShadow=true
      group.add(m)
      return m
    })
    return {group,hand,fingers,forearm,upper,shoe,calf,leg}
  })
  const spoon=new T.Mesh(pattern(fieldSpoon),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.32,metalness:.61}))
  spoon.layers.set(1)
  spoon.receiveShadow=true
  spoon.rotation.z=-PI*.5
  halves[1].hand.add(spoon)
  root.add(phone.root)
  const shoulder=new V(),wrist=new V(),elbow=new V(),hip=new V(),knee=new V(),ankle=new V()
  const pole=new V(),face=new V(),heel=new V(),eye=new V(),cuff=new V()
  const target=new V(),toward=new V(),pivot=new V(),toHand=new V(),reachDir=new V()
  const inverse=new T.Quaternion(),q=new T.Quaternion(),turn=new T.Quaternion()
  const xyz=new T.Euler(),Y=new V(0,1,0),Z=new V(0,0,1),X=new V(1,0,0)
  const axes=new T.Matrix4(),viewShoulder=new V(),view=new T.Quaternion()
  function local(p,v,o,sign){
    v.subVectors(p,o.center)
    const y=v.y,x=v.dot(o.right),z=-v.dot(o.front)
    return v.set(x*sign,y,z)
  }
  const anchor=new V(),up=new V(),along=new V(),sideward=new V(),midPalm=new V()
  const neutral=new T.Quaternion().setFromEuler(new T.Euler(-1.25,.1,-.28,'YXZ'))
  let breath=0,wide=1
  function visible(i,on,legs=false){
    const half=halves[i]
    half.group.visible=on
    half.calf.visible=half.shoe.visible=half.leg.visible=legs
  }
  // All targets are expressed in one orthonormal frame per pose. Only
  // after solving the arm do we derive the wrist-relative forearm bone.
  function solve(i,mode,curl,radius,extension=0){
    const {hand,fingers,forearm,upper}=halves[i],skin=fingers.mesh
    wrist.copy(skin.position).applyQuaternion(hand.quaternion).add(hand.position)
    // Full detail at close range. At distance only switch the index
    // list, with hysteresis through rolling and body-camera motion.
    if(mode!=='rung'&&mode!=='phone'&&k.viewportHeight){
      midPalm.set(0,.074,0).applyQuaternion(hand.quaternion).add(wrist)
      midPalm.x*=2*i-1
      midPalm.applyQuaternion(view.copy(aim).invert())
      const width=.041*k.viewportHeight*camera.projectionMatrix.elements[5]/Math.max(.06,-midPalm.z)
      skin.geometry=width<(skin.geometry===hands?44:57)?hands.compact:hands
    }else skin.geometry=hands
    reachDir.subVectors(wrist,shoulder)
    const d=reachDir.length()
    if(d>.567)shoulder.addScaledVector(reachDir,Math.min(d-.567,.153+extension)/d)
    bendAt(shoulder,wrist,elbow,pole.set(.76,-1,.21),.294)
    if(mode==='rung')elbow.z=Math.max(.103,elbow.z)
    toward.subVectors(elbow,wrist).normalize()
    // Move the two cloth sections together; the sleeve ends under a
    // rolled cuff approximately a hand-width behind the radiocarpal joint.
    cuff.copy(wrist).addScaledVector(toward,.059)
    face.set(-.32,.62,.72)
    poseLink(forearm,cuff,elbow,.278,face)
    if(mode!=='rung'){
      // A shoulder rolls forward when reaching. Run the back of the
      // jacket into the torso behind the lower edge of the view, even
      // looking straight down. Leave the solved wrist and elbow alone.
      const sign=2*i-1
      viewShoulder.copy(shoulder)
      viewShoulder.x*=sign
      viewShoulder.applyQuaternion(view.copy(aim).invert())
      viewShoulder.y=Math.min(-.172,viewShoulder.y)
      viewShoulder.z=Math.max(.055+.69*viewShoulder.y,viewShoulder.z)
      shoulder.copy(viewShoulder).applyQuaternion(aim)
      shoulder.x*=sign
    }
    poseLink(upper,elbow,shoulder,.289,face)
    toward.applyQuaternion(inverse.copy(hand.quaternion).invert())
    fingers.pose(mode,curl,radius,breath,toward)
  }
  function ladder(a){
    root.visible=torso.visible=true
    root.position.copy(a.center)
    root.rotation.set(0,Math.atan2(-a.right.z,a.right.x),0)
    local(camera.position,eye,a,1)
    const release=1-smoothstep(a.blend,0,.45)
    const pitch=Math.max(0,-camera.rotation.x-.48)
    settle.rotation.x=-1.24*release*pitch
    settle.position.copy(eye).applyQuaternion(settle.quaternion).negate().add(eye)
    torso.position.set(eye.x,eye.y-.726,eye.z+.119)
    for(let i=0;i<2;i++){
      visible(i,true,true)
      const s=i*2-1,ex=eye.x*s
      const {hand,fingers,shoe,calf,leg}=halves[i]
      const grip=a.hands[i],step=a.boots[i]
      const rail=grip.rail,lift=grip.release
      const blend=a.blend,away=1-blend
      shoulder.set(ex+.199,eye.y-.232,eye.z+.082)
      local(grip,hand.position,a,s)
      hand.position.lerp(heel.set(ex+.306,eye.y-.69,eye.z-.025),away)
      const tilt=clamp((hand.position.y-eye.y)*1.32-.46,-1.29,-.18)
      const radius=lerp(a.swim?.026:a.fire?.027:.032,a.swim?.026:a.fire?.039:.046,rail)
      const force=blend*(1-smoothstep(lift,.02,.79))
      hand.rotation.set(lerp(tilt,-1.57,rail)-lift*.165+.034*a.lean,0,-rail*PI*.5+away*.19,'ZXY')
      fingers.gripCenter(fingers.mesh.position,radius).negate()
      solve(i,'rung',force,radius)
      hip.set(ex+.109,eye.y-.726,eye.z+.119)
      local(step,shoe.position,a,s)
      // Roll the leading foot over the landing instead of letting the
      // toe slide into the steel lip. Reverse the curve for descent.
      const crest=eye.y>0
      const floor=crest?0:a.low.y-a.center.y
      const lead=crest&&i===0
      shoe.position.lerp(heel.set(ex+.106,floor,lead?-.15:eye.z-.01),away)
      shoe.position.y+=away*blend*(lead?.48:.18)
      shoe.rotation.set(-step.release*.13,-.057*step.release,0)
      ankle.set(0,.124,.13).applyQuaternion(shoe.quaternion).add(shoe.position)
      bendAt(hip,ankle,knee,pole.set(.64,0,-1),.401)
      // Never push the padded knee or shin through a rung, even at the lip.
      knee.z=Math.max(.122,knee.z)
      face.set(.34,.06,-1)
      poseLink(calf,ankle,knee,.364,face)
      poseLink(leg,knee,hip,.37,face)
    }
  }
  const toLocal=new T.Quaternion(),aim=new T.Quaternion()
  const end=new V(),tip=new V(),normal=new V(),bar=new V()
  function alignPoint(direction){
    along.copy(direction).normalize()
    sideward.crossVectors(along,up.set(.07,1,.16)).normalize()
    if(sideward.lengthSq()<.01)sideward.copy(X)
    up.crossVectors(sideward,along).normalize()
    q.setFromRotationMatrix(axes.makeBasis(sideward,along,up))
    pivot.set(-.028,.172,-.006)
  }
  // target is a contact in the horizontal body frame. pivot is the same
  // contact on the anatomical model in wrist coordinates.
  function reach(i,mode,amount,press,r=.017){
    if(amount<.001)return
    visible(i,true)
    const {hand,fingers}=halves[i]
    shoulder.set(.187,-.204-.114*smoothstep(-target.y,.58,1.04),.069)
    end.copy(target).sub(tip.copy(pivot).applyQuaternion(q))
    toHand.subVectors(end,shoulder)
    const length=toHand.length()
    const maxLength=mode==='brace'?.85:.765
    if(length>maxLength)end.copy(shoulder).addScaledVector(toHand,maxLength/length)
    const arc=amount*(1-amount)
    hand.position.set(.295,-.627,-.105).lerp(end,amount)
    hand.position.x+=.128*arc
    hand.position.y+=.151*arc
    hand.quaternion.copy(neutral).slerp(q,amount)
    fingers.mesh.position.setScalar(0)
    solve(i,mode,press,r,.086)
  }
  function grip(r){
    halves[1].fingers.gripCenter(pivot,r)
  }
  function map(v){return v.sub(root.position).applyQuaternion(toLocal)}
  function holdPhone(p,t){
    const mix=smoothstep(p.phone,0,1),tap=p.tap
    const a=phone.root
    a.visible=true
    phone.update(t,p.page,p.feet)
    // A thumb around the near rim and four fingers behind the shell.
    // The screen and grip use one wrist transform, even as the eye rolls.
    const z=-.238+.003*breath
    a.position.set(-.025+.0025*breath,-.021-.56*(1-mix)+.0016*sin(2.4*t),z+.128*(1-mix))
    a.position.applyQuaternion(aim)
    tmpWorld.copy(a.position).applyQuaternion(root.quaternion).add(root.position)
    const space=p.blocked(root.position,tmpWorld,.056)
    a.position.clampLength(0,Math.max(.165,space))
    a.quaternion.copy(aim).multiply(turn.setFromEuler(xyz.set(-.105-.027*breath-.68*(1-mix),.096,.042+.017*breath,'YXZ')))
    // Mirror the *frame* as well as the contact for the left wrist.
    target.set(-.026,-.027,-.025).applyQuaternion(a.quaternion).add(a.position)
    target.x*=-1
    q.set(a.quaternion.x,-a.quaternion.y,-a.quaternion.z,a.quaternion.w)
    q.multiply(turn.setFromEuler(xyz.set(-.049,PI,1.006,'ZXY')))
    pivot.set(0,.069,0)
    reach(0,'phone',1,.87,.016)
    const poke=smoothstep(tap,0,.155)*(1-smoothstep(tap,.187,.418))
    if(poke>0){
      target.set(0,-.056,.006).applyQuaternion(a.quaternion).add(a.position)
      alignPoint(toward.set(-.51,.34,-.91).applyQuaternion(a.quaternion))
      reach(1,'point',poke,0)
    }
  }
  function carry(p,a){
    const item=k.heldItem||a.item
    const putting=a?.kind==='place',taking=a?.kind==='carry'
    const progress=putting?smoothstep(a.age,0,a.contact):taking?1-smoothstep(a.age,a.contact,a.contact+.333):0
    const release=putting?smoothstep(a.age,a.contact+.013,a.contact+.333):taking?1-smoothstep(a.age,0,a.contact):0
    target.set(.075+.094*wide+.004*breath,-.116+.006*sin(p.bob*PI),-.331).applyQuaternion(aim)
    // Keep a held bottle on the near side of a wall or a counter.
    tmpWorld.copy(target).applyQuaternion(root.quaternion).add(root.position)
    const stop=p.blocked(root.position,tmpWorld,.085)
    target.clampLength(0,Math.max(.119,stop))
    if(progress>0)target.lerp(map(end.copy(a.target)),progress)
    if(k.heldItem){
      const m=item.mesh
      m.visible=true
      m.position.copy(target).applyQuaternion(root.quaternion).add(root.position)
      m.quaternion.copy(root.quaternion).multiply(turn.setFromAxisAngle(Y,PI))
    }
    q.setFromEuler(xyz.set(-1.31,0,-PI*.5,'ZXY'))
    grip(item.radius)
    reach(1,'grasp',1-release,smoothstep(1-release,.57,1),item.radius)
  }
  const tmpWorld=new V()
  function taste(t){
    const lift=smoothstep(t,.224,.697),amount=smoothstep(t,0,.201)*(1-smoothstep(t,.744,1.009))
    if(amount<=0)return
    const tilt=.29-.19*lift
    q.setFromEuler(xyz.set(-PI*.5,-.57,tilt,'YXZ'))
    target.lerp(end.set(0,-.112,-.115).applyQuaternion(aim),lift)
    target.y+=.069*4*lift*(1-lift)
    grip(.011)
    pivot.x-=.133
    spoon.position.copy(pivot)
    spoon.visible=true
    reach(1,'grasp',amount,1,.011)
  }
  function operate(a){
    const {age:t,door,item,side}=a,handle=door?.handle
    const socket=item?.socket
    if(socket?.taste){map(target.copy(socket.pos));taste(t);return}
    const hardware=!!(door||item.axis||socket?.radius)
    const stop=door?.5:hardware?.61:.309
    const lift=smoothstep(t,0,.208)*(1-smoothstep(t,stop,stop+.271))
    if(lift<=0)return
    let r=.017
    if(door){
      door.root.localToWorld(handle?handle.point(target,side):target.set(door.w-.14,1.11,.093*side))
      normal.set(0,0,side).applyQuaternion(door.root.quaternion)
      bar.set(1,0,0).applyAxisAngle(Z,handle?.rotation||0).applyQuaternion(door.root.quaternion)
      r=handle?.r||.015
    }else if(socket?.radius){
      target.copy(socket.pos)
      normal.copy(socket.normal)
      r=socket.radius
      bar.crossVectors(Y,normal)
      if(socket.dial)bar.applyAxisAngle(normal,.57*smoothstep(t,.153,.373))
    }else if(hardware){
      item.point(target);bar.copy(item.axis);normal.copy(item.normal)
      r=item.radius
    }else target.copy(socket?.pos||a.target)
    map(target)
    const press=smoothstep(t,.132,.236)*(1-smoothstep(t,stop-.044,stop+.148))
    const facing=-target.z/Math.max(.01,target.length())
    const active=lift*smoothstep(facing,-.32,.29)
    if(hardware){
      normal.applyQuaternion(toLocal)
      const vertical=a.kind==='pull'||a.kind==='cabinet'||socket?.vertical
      if(vertical){
        sideward.set(0,-1,0)
        along.crossVectors(normal,sideward).normalize()
        q.setFromRotationMatrix(axes.makeBasis(sideward,along,normal))
        q.multiply(turn.setFromAxisAngle(X,-1.02+.083*press))
      }else{
        bar.applyQuaternion(toLocal)
        if(bar.x<0)bar.negate()
        along.crossVectors(normal,bar).normalize()
        q.setFromRotationMatrix(axes.makeBasis(bar,along,normal))
        q.multiply(turn.setFromAxisAngle(X,a.kind==='lid'?-.81:a.kind==='knob'?-.48:-.64))
      }
      grip(r)
      reach(1,'grasp',active,press,r)
    }else if(a.kind==='sit'||a.kind==='sleep'){
      q.setFromEuler(xyz.set(-1.53,.13,-.19))
      pivot.set(0,.09,-.014)
      reach(1,'brace',active,0)
    }else{
      alignPoint(toward.copy(target).sub(tip.set(.195,-.245,0)))
      reach(1,'point',active,press)
    }
  }
  function brace(a){
    const u=clamp(a.t/a.duration,0,1)
    const span=along.subVectors(a.to,a.brace).setY(0).normalize()
    const distance=a.wet?.34:.152
    const fwd=span.applyQuaternion(toLocal)
    map(anchor.copy(a.to))
    for(let i=0;i<2;i++){
      const sign=i*2-1
      target.copy(anchor).addScaledVector(fwd,-distance+.062)
      target.x=sign*target.x-.165*fwd.z
      target.z+=sign*.165*fwd.x
      target.y+=.019
      const blend=smoothstep(u,.005+i*.034,.237+i*.036)*(1-smoothstep(u,.56+i*.044,.86+i*.067))
      q.setFromEuler(xyz.set(-1.555,Math.atan2(-sign*fwd.x,-fwd.z),-.057,'YXZ'))
      pivot.set(0,.081,0)
      reach(i,'brace',blend,0)
    }
  }
  function stroke(p,t){
    const power=p.pace,blend=smoothstep(p.swim,0,1)
    for(let i=0;i<2;i++){
      const phase=(p.stroke+i*.5)*2*PI
      const f=.5+.5*cos(phase),s=sin(phase)
      const pull=.46+.54*power
      target.set(.142+.06*wide+.096*pull*s,-.121-.177*(1-f)-.052*s+.009*breath,-.229-(.192+.207*power)*f)
      target.applyAxisAngle(X,clamp(camera.rotation.x*.77,-.87,.82))
      tmpWorld.set((2*i-1)*target.x,target.y,target.z).applyQuaternion(root.quaternion).add(root.position)
      const limit=p.blocked(root.position,tmpWorld,.069)
      target.clampLength(0,Math.max(.101,limit))
      q.setFromEuler(xyz.set(-1.68-.61*s+.56*camera.rotation.x,.18-.31*s,.175+.52*pull*s,'YXZ'))
      pivot.set(0,.153,0)
      reach(i,'swim',blend,0)
    }
  }
  return function pose(a,t=0,dt=0){
    const p=k.pov
    spoon.visible=phone.root.visible=false
    breath=.64*sin(t*1.76)+.36*sin(t*2.59+.46)
    surface.userData.wet.value=Math.max(p?.wet||0,.71*(k.weather?.rain||0))
    if(k.heldItem)k.heldItem.mesh.visible=false
    if(a?.blend>.001){ladder(a);return}
    root.visible=false
    if(a||!p||!(p.phone||p.swim||p.mantle||p.reach||k.heldItem))return
    torso.visible=false
    visible(0,false);visible(1,false)
    root.position.copy(camera.position)
    root.quaternion.setFromAxisAngle(Y,p.yaw)
    toLocal.copy(root.quaternion).invert()
    settle.rotation.set(0,0,0);settle.position.setScalar(0)
    aim.copy(toLocal).multiply(camera.quaternion)
    wide=smoothstep(camera.aspect,.52,1.12)
    const act=p.reach
    if(p.phone>0)holdPhone(p,t)
    else if(p.mantle)brace(p.mantle)
    else if(p.swim>0)stroke(p,t)
    else if(act&&act.kind!=='carry'&&act.kind!=='place')operate(act)
    else if(k.heldItem||act)carry(p,act)
    root.visible=halves[0].group.visible||halves[1].group.visible||phone.root.visible
  }
}
