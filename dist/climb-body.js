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
  function loft(rows,col,n=12,e=1,bend=false,wrinkle=0,reinforce=false){
    let v=0
    const base=p.length/3
    const edges=reinforce?[[],[]]:null
    const width=Math.round(Math.max(...rows.map(r=>r[3]+r[4]))*PI)/245
    for(let j=0;j<rows.length;j++){
      const [x,y,z,w,d,ao=1]=rows[j],a=rows[Math.max(j-1,0)],b=rows[Math.min(j+1,rows.length-1)]
      if(j)v+=Math.hypot(x-a[0],y-a[1],z-a[2])/245
      axis.set(0,1,0)
      if(bend)axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(abs(axis.x)>.92)across.set(0,1,0)
      else across.set(1,0,0)
      across.addScaledVector(axis,-across.dot(axis)).normalize()
      front.crossVectors(across,axis)
      const start=p.length/3
      seams.push(start,start+n)
      hue.set(rows[j][6]??col)
      for(let i=0;i<=n;i++){
        const t=2*PI*(i%n)/n,crease=wrinkle*(sin(3*t+j*.83)+.52*sin(6*t-j*.38)+.33*sin(8*t+j*1.62))
        // Stitch through the actual garment folds. Extrude the elbow
        // panel on the same surface instead of overlapping the shell.
        const offset=i-n*.25
        const patch=reinforce&&j>=6&&j<=14&&abs(offset)<=2
        if(reinforce)hue.set(patch?fold:col)
        const du=(w+crease)*signed(cos(t),e),dv=(d+crease+(patch?4.1:0))*signed(sin(t),e)
        p.push(.001*(x+across.x*du+front.x*dv),.001*(y+across.y*du+front.y*dv+wrinkle*1.7*sin(t*2.0+.67*j)),.001*(z+across.z*du+front.z*dv))
        if(patch&&abs(offset)===2)edges[+(offset>0)].push(p.slice(-3).map(x=>1000*x))
        const g=ao*(1+.046*sin(7*t+9*j)+.045*crease)
        c.push(hue.r*g,hue.g*g,hue.b*g)
        u.push(i*width/n,v)
        if(i<n&&j){
          const q=start+i,h=q-n-1
          indices.push(h,q,h+1,h+1,q,q+1)
        }
      }
    }
    if(edges)for(const path of edges){
      cord(path,1.9,welt,6)
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],count=Math.max(1,Math.round((b[1]-a[1])/6))
        const at=t=>a.map((v,i)=>lerp(v,b[i],t)+(i===2?1.63:0))
        for(let i=0;i<count;i++)cord([at((i+.12)/count),at((i+.76)/count)],.69,thread,4)
      }
    }
    const top=base+(rows.length-1)*(n+1)
    for(let i=1;i<n-1;i++) indices.push(base,base+i,base+i+1,top,top+i+1,top+i)
    return indices.length
  }
  function cord(points,r,col,n=6){
    loft(points.map(([x,y,z])=>[x,y,z,r,r]),col,n,1,true)
  }
  function band(x,y,z,w,h,d,col,n=16,e=.86){
    const f=h/2,b=Math.min(.32*h,1.3)
    loft([[x,y-f,z,w-b,d-b,.66],[x,y-f+b,z,w,d],[x,y+f-b,z,w,d],[x,y+f,z,w-b,d-b,.9]],col,n,e)
  }
  const empty=draw(loft,cord,band)
  const geo=new T.BufferGeometry()
  if(empty)geo.userData.emptyCount=empty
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

function sleeve(loft,cord){
  // A single rolled knit cuff. Continuous rings replace capped bands
  // that formerly intersected the coat when the elbow was folded.
  loft([[0,1,0,26,21,.28],[0,0,0,34,28,.42],[0,1,0,41,34,.85],
    [0,4,0,44,37,1,edge],[0,6,0,44,38,.95],[0,8,0,42,36,.58],
    [0,11,0,45,39],[0,14,0,43,37,.58],[0,17,0,46,41],[0,20,0,44,39,.56],
    [0,23,0,46,41],[0,26,0,44,39,.5],[0,30,0,47,43],[0,34,0,45,41,.6],
    [0,36,0,49,46,.96,welt],[0,39,0,52,48,1,lining],[0,43,0,52,48,.82,lining],
    [0,44,0,52,48,.9,ochre],[0,47,0,52,48,1,ochre],[0,48,0,52,48,1,lining],
    [0,57,0,53,49,.84,lining],[0,59,0,54,50,1,hide],[0,62,0,54,50,.89,welt],
    [0,64,0,52,48,.62,lining],[0,68,0,47,43,.45]],fold,20,.9)
  loft([[0,58,0,43,39,.42],[0,70,0,51,47,.71],[2,77,0,61,52],[2,89,0,58,53],
    [-1,99,0,52,45,.6],[-3,107,0,58,52],[-2,119,0,57,52],[1,133,0,54,49,.61],
    [1,151,0,62,59],[1,184,0,66,61],[2,206,1,63,60],[0,216,0,59,55,.67],
    [0,229,-2,70,65],[0,240,1,67,61],[0,252,0,62,59,.61],[0,261,0,66,64],
    [0,282,0,59,57],[0,301,0,40,41],[0,308,0,14,14]],canvas,24,.97,false,2.5,true)
  // Stitched webbing tab, rolled rim and a recessed blackened stud.
  loft([[3,36,48,13,1,.48],[2,39,49,17,3,.96],[0,49,50,18,3],
    [-2,59,50,16,3],[-3,62,49,12,2,.78]],hide,12,.58)
  for(const side of [-1,1]){
    cord([[15*side+2,40,51],[15*side,49,52],[13*side-2,59,52]],.78,thread,5)
  }
  loft([[0,49,51,6,6],[0,49,54,6,6,1,nickel],[0,49,55,4.3,4.3,1,lining],
    [0,49,56,3.7,3.7,1,grip]],welt,12,1,true)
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
  const empty=loft([[0,-31,6,4,1.6],[0,-27,4,13,2.3],[0,-18,2,18,3],
    [0,0,0,21,4],[0,16,1,16,3.6],[0,29,4,8,2.3],[0,38,6,5,1.7],
    [0,64,4,5,2],[0,109,1,9,3],[0,162,0,11,4],[0,180,0,9,3],
    [0,185,0,4,2]],0xbdb4a5,12)
  loft([[0,-24,7,5,1],[0,-16,6,12,2],[0,0,6,17,2],[0,13,6,13,2],[0,20,7,5,1]],0xa8421f,8)
  return empty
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

// Reuse the district's woven cotton scans and material program. The
// smaller garment pattern is authored in the mesh UVs, never by changing
// a shared texture transform. No pose-time texture updates.
function fabric(k){
  const m=k.mats.cloth.clone()
  m.color.setRGB(3.09,3.34,3.86)
  m.normalScale.set(.91,.91)
  m.roughness=.84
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
  // The district's scene parent is static. Secondary camera passes can
  // visit this tree several times between poses. Refresh once per pose
  // and still honour forced propagation when the parent transform changes.
  let dirty=true
  root.updateMatrixWorld=function(force){
    if(!this.visible||!(dirty||force||this.matrixWorldNeedsUpdate))return
    update.call(this,force)
    dirty=false
  }
  function activeBranch(force){if(this.visible)update.call(this,force)}
  phone.root.updateMatrixWorld=activeBranch
  const halves=[-1,1].map(side=>{
    const group=new T.Group()
    group.layers.set(1)
    group.updateMatrixWorld=activeBranch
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
    forearm.name='Storm sleeve'
    return {group,hand,fingers,forearm,upper,shoe,calf,leg,
      scull:new V(),scullTurn:new T.Quaternion()}
  })
  // Both index buffers are present at warmup. The first live pose
  // selects by projected size, independent of this initial choice.
  halves[1].fingers.mesh.geometry=hands.compact
  const rest=new V(0,-1,0)
  // Prime the shared joint solver and both contact lists at startup.
  // Each action is procedural, with no clip downloads or lazy rig binds.
  for(const mode of ['brace','swim','grasp','phone','drink','spoon']){
    halves[0].fingers.pose(mode,.76,mode==='drink'?.041:mode==='spoon'?.011:.017,.2,rest,.31)
  }
  halves[0].fingers.pose('rung',1,.032,0,rest)
  halves[1].fingers.pose('point',.5,.017,0,rest)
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
  function solve(i,mode,curl,radius,extension=0,load=0,pointMix=0){
    const {hand,fingers,forearm,upper}=halves[i],skin=fingers.mesh
    wrist.copy(skin.position).applyQuaternion(hand.quaternion).add(hand.position)
    // Full detail at close range. At distance only switch the index
    // list, with hysteresis through rolling and body-camera motion.
    if(mode!=='rung'&&mode!=='phone'&&k.viewportHeight){
      midPalm.set(0,.074,0).applyQuaternion(hand.quaternion).add(wrist)
      midPalm.x*=2*i-1
      midPalm.applyQuaternion(view)
      const width=.041*k.viewportHeight*camera.projectionMatrix.elements[5]/Math.max(.06,-midPalm.z)
      skin.geometry=width<(skin.geometry===hands?44:57)?hands.compact:hands
    }else skin.geometry=hands
    reachDir.subVectors(wrist,shoulder)
    const d=reachDir.length()
    if(d>.567)shoulder.addScaledVector(reachDir,Math.min(d-.567,.153+extension)/d)
    // The elbow abducts as the arm lifts, then tucks against the
    // ribs as the wrist crosses the chest. A lateral pole keeps the
    // bend plane stable at near-vertical pitch.
    const lift=clamp(reachDir.y/.54,-1,1)
    pole.set(.82+.23*lift+.13*load,-1+.19*curl,.29-.23*lift)
    if(mode==='swim')pole.copy(swimPole)
    bendAt(shoulder,wrist,elbow,pole,.294)
    if(mode==='rung')elbow.z=Math.max(.103,elbow.z)
    toward.subVectors(elbow,wrist).normalize()
    // Move the two cloth sections together; the sleeve ends under a
    // rolled cuff approximately a hand-width behind the radiocarpal joint.
    cuff.copy(wrist).addScaledVector(toward,.043)
    // Roll the cuff with pronation. Keep the upper seam close to the elbow.
    face.copy(Z).applyQuaternion(hand.quaternion).multiplyScalar(.33)
    face.x-=.32;face.y+=.62;face.z+=.72
    poseLink(forearm,cuff,elbow,.278,face)
    // Gather the ribbed knit under a flexed wrist. Let the jacket fill
    // out at the elbow as the two sewn lengths fold against one another.
    // The longitudinal scale and both ends stay on the solved limb axis.
    const flex=clamp(1+toward.dot(face.copy(Y).applyQuaternion(hand.quaternion)),0,1)
    const folded=clamp(1+reachDir.dot(toward)/.58,0,1)
    const gather=clamp(.9-forearm.scale.y,-.11,.1)*.32+.035*folded
    forearm.scale.x=1+gather+.034*flex
    forearm.scale.z=1+gather-.021*flex
    upper.scale.z=1+.046*folded
    if(mode!=='rung'){
      // A shoulder rolls forward when reaching. Run the back of the
      // jacket into the torso behind the lower edge of the view, even
      // looking straight down. Leave the solved wrist and elbow alone.
      const sign=2*i-1
      viewShoulder.copy(shoulder)
      viewShoulder.x*=sign
      viewShoulder.applyQuaternion(view)
      viewShoulder.y=Math.min(-.172,viewShoulder.y)
      viewShoulder.z=Math.max(.055+.69*viewShoulder.y,viewShoulder.z)
      shoulder.copy(viewShoulder).applyQuaternion(aim)
      shoulder.x*=sign
    }
    poseLink(upper,elbow,shoulder,.289,face.set(-.32,.62,.72))
    toward.applyQuaternion(inverse.copy(hand.quaternion).invert())
    fingers.pose(mode,curl,radius,breath,toward,load,pointMix)
  }
  // The last free stroke is relative to the shoulders. Preserve both
  // its position and rotation as the grip migrates to a fixed support.
  let crossing=false,lastSwimY=0
  function fromSwim(i,weight){
    const {hand,fingers,scull,scullTurn}=halves[i]
    if(!crossing||weight>=1)return
    // Ladder transforms use the bar as the origin, swimming uses the wrist.
    tip.copy(fingers.mesh.position).applyQuaternion(hand.quaternion)
    hand.position.add(tip).lerp(scull,1-weight)
    hand.quaternion.slerp(scullTurn,1-weight)
    hand.position.sub(tip.copy(fingers.mesh.position).applyQuaternion(hand.quaternion))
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
      // Take the first bar with the higher hand. The trailing shoulder
      // follows while the other side carries the load. Stagger only the
      // travel, never the actual point of contact with the ladder.
      const other=a.hands[1-i]
      const leadingHand=clamp((grip.y-other.y)/a.spacing,-1,1)
      const seat=blend+.34*leadingHand*blend*away
      const free=grip.free??smoothstep(lift,.02,.79)
      const strain=seat*(1-free)*(.32*(grip.load||0)+.68*other.release)
      const liftOff=seat*lift
      shoulder.set(ex+.199-.014*strain+.013*liftOff,
        eye.y-.232+.032*strain+.027*liftOff,eye.z+.082-.019*strain-.046*liftOff)
      local(grip,hand.position,a,s)
      if(!crossing)hand.position.lerp(heel.set(ex+.306,eye.y-.69,eye.z-.025),1-seat)
      const tilt=clamp((hand.position.y-eye.y)*1.32-.46,-1.29,-.18)
      const radius=lerp(a.swim?.026:a.fire?.027:.032,a.swim?.032:a.fire?.039:.046,rail)
      // Release before sliding up the rail. Pronation follows the elbow
      // in flight and rotates about the rung axis under load.
      const force=smoothstep(seat,.43,.984)*(1-free)
      hand.rotation.set(lerp(tilt,-1.57,rail)-liftOff*(a.down?.14:.26)+.061*strain+.034*a.lean,
        -.137*liftOff*(1-rail),-rail*PI*.5+(1-seat)*.19+.077*liftOff,'ZXY')
      fingers.gripCenter(fingers.mesh.position,radius).negate()
      if(crossing&&blend<1){
        const {scull}=halves[i]
        scull.x+=ex;scull.y+=eye.y;scull.z+=eye.z
        fromSwim(i,seat)
        scull.x-=ex;scull.y-=eye.y;scull.z-=eye.z
      }
      solve(i,'rung',force,radius,0,liftOff)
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
    // Centre the distal pad, rather than the end of the nail, on the
    // contact. Neither flex in the other fingers nor glove trim moves it.
    pivot.set(-.031,.172,-.001)
  }
  // target is a contact in the horizontal body frame. pivot is the same
  // contact on the anatomical model in wrist coordinates.
  const tapWrist=new V(),tapRotation=new T.Quaternion()
  function shoulderDrop(){
    // When reduced motion holds the lens still, the working shoulder
    // can continue down toward a hip-height handle independently.
    const drawer=k.pov?.reach?.kind==='drawer'
    return .114*smoothstep(-target.y,.58,1.04)+(drawer?clamp(-target.y-.735,0,.188):0)
  }
  function reach(i,mode,amount,press,r=.017,load=0,transfer=1){
    if(amount<.001&&!(mode==='brace'&&crossing))return
    visible(i,true)
    const {hand,fingers}=halves[i]
    shoulder.set(.187,-.204-shoulderDrop(),.069)
    end.copy(target).sub(tip.copy(pivot).applyQuaternion(q))
    toHand.subVectors(end,shoulder)
    const length=toHand.length()
    // Lean into low counters with the shoulder girdle. Keep the elbow
    // and forearm at their solved lengths as the cup leaves its stand.
    const counter=mode==='spoon'||mode==='drink'
    const shift=counter?clamp(length-.72,0,.112):mode==='grasp'||mode==='point'?clamp(length-.708,0,.086):0
    if(shift)shoulder.addScaledVector(toHand,shift/length)
    const maxLength=mode==='brace'?.85:counter?.806:.765
    if(length-shift>maxLength)end.copy(shoulder).addScaledVector(toHand,maxLength/length)
    const arc=amount*(1-amount)
    hand.position.copy(end)
    hand.quaternion.copy(q)
    if(arc>0){
      // The sleeve starts alongside the hip. Looking down moves the
      // launch point behind the lower edge, even at portrait FOV.
      const down=smoothstep(-camera.rotation.x,.09,1.08)
      const sign=2*i-1
      eye.set(.268*sign,-.493,-.038).applyQuaternion(aim)
      eye.x*=sign
      hand.position.set(.284,-.545,-.074).lerp(eye,down).lerp(end,amount)
      shoulder.z+=.172*down*(1-amount)*(1-amount)
      // Sweep around a counter, or tuck the reaching elbow in for a tap.
      hand.position.x+=(counter?.206:mode==='point'?.069:.126)*arc
      hand.position.y+=(counter?.258:.152)*arc
      hand.position.z+=(mode==='grasp'?.139:.052)*arc
      // The hand turns ahead of the forearm on approach. The additional
      // rotation vanishes at both endpoints without easing the hardware.
      hand.quaternion.copy(neutral).slerp(q,amount+.29*arc)
      hand.quaternion.multiply(turn.setFromAxisAngle(Y,-.31*arc))
    }else if(transfer<1){
      // Move from the spring lever to the waiting cup in a single
      // sweep. Both endpoints are wrist sockets, not object centres.
      hand.position.lerp(tapWrist,1-transfer)
      hand.position.z+=.25*transfer*(1-transfer)
      hand.position.y+=.105*transfer*(1-transfer)
      hand.quaternion.slerp(tapRotation,1-transfer)
    }
    fingers.mesh.position.setScalar(0)
    if(mode==='brace'&&crossing){
      // One envelope, from the last actual paddle to the dry support.
      // Clear the vertical face of the dock before extending over its lip.
      hand.position.copy(end)
      hand.quaternion.copy(q)
      fromSwim(i,amount)
      const back=.245*smoothstep(amount,0,.575)*(1-smoothstep(amount,.79,1))
      hand.position.x-=(2*i-1)*along.x*back
      hand.position.z-=along.z*back
      const a=k.pov.mantle
      const lift=smoothstep(a.t,-Math.min(.22,a.approach)+i*.014,.288+i*.026)
      const above=.043*(1-smoothstep(amount,.8,1))
      hand.position.y=lerp(lastSwimY-root.position.y+halves[i].scull.y,end.y+above,lift)
    }
    solve(i,mode,press,r,.086,load,1-transfer)
  }
  function grip(r,mode){
    halves[1].fingers.gripCenter(pivot,r,mode)
  }
  function map(v){return v.sub(root.position).applyQuaternion(toLocal)}
  function holdPhone(p,t){
    const mix=smoothstep(p.phone,0,1),tap=p.tap
    const a=phone.root
    a.visible=true
    phone.update(t,p.page,p.feet)
    // A thumb around the near rim and four fingers behind the shell.
    // The screen and grip use one wrist transform, even as the eye rolls.
    // Both hands use the same moving phone frame. A small yielding
    // movement under the tap has no screen-space finger slip.
    const yieldTap=smoothstep(tap,.121,.171)*(1-smoothstep(tap,.171,.29))
    const sway=p.swing||0,drop=p.dip||0
    const z=-.238+.003*breath-.0017*yieldTap
    a.position.set(-.025+.0025*breath+.009*sway,-.021-.56*(1-mix)+.0016*sin(2.4*t)+.009*drop,z+.128*(1-mix))
    a.position.applyQuaternion(aim)
    tmpWorld.copy(a.position).applyQuaternion(root.quaternion).add(root.position)
    const space=p.blocked(root.position,tmpWorld,.056)
    a.position.clampLength(0,Math.max(.165,space))
    a.quaternion.copy(aim).multiply(turn.setFromEuler(xyz.set(-.105-.027*breath-.68*(1-mix)-.025*drop,.096+.037*sway,.042+.017*breath-.043*sway,'YXZ')))
    // Mirror the *frame* as well as the contact for the left wrist.
    target.set(-.026,-.027,-.025).applyQuaternion(a.quaternion).add(a.position)
    target.x*=-1
    q.set(a.quaternion.x,-a.quaternion.y,-a.quaternion.z,a.quaternion.w)
    q.multiply(turn.setFromEuler(xyz.set(-.049,PI,1.006,'ZXY')))
    pivot.set(0,.069,0)
    reach(0,'phone',1,.87,.016)
    const poke=smoothstep(tap,0,.155)*(1-smoothstep(tap,.187,.418))
    if(poke>0){
      // Aim the rounded index pad, not the nail, at the glass. Clear
      // the raised case on the way in and on the lift after a press.
      const pad=k.gloves?.0084:.0072
      target.set(-.0044,-.0558,pad+.138*(1-poke)).applyQuaternion(a.quaternion).add(a.position)
      alignPoint(toward.set(-.51,.34,-.91))
      q.premultiply(a.quaternion)
      reach(1,'point',poke,yieldTap)
    }
  }
  function carry(p,a){
    const item=k.heldItem||a.item
    const putting=a?.kind==='place',taking=a?.kind==='carry'
    const progress=putting?smoothstep(a.age,0,a.contact):taking?1-smoothstep(a.age,a.contact+.023,a.contact+.366):0
    const release=putting?smoothstep(a.age,a.contact+.054,a.contact+.333):taking?1-smoothstep(a.age,0,a.contact):0
    const gripForce=putting?1-smoothstep(a.age,a.contact,a.contact+.115):taking?smoothstep(a.age,a.contact-.076,a.contact):1
    const sway=(p.swing||0)*(1-progress),dip=(p.dip||0)*(1-progress)
    const step=sin(p.bob*PI-.27)*(p.stride||0)
    const lower=p.stow?smoothstep(p.stow,0,1)*(1-progress):0
    target.set(.075+.094*wide+.004*breath+.019*sway+.006*step,-.116+.006*step+.018*dip,-.331).applyQuaternion(aim)
    // Keep a held bottle on the near side of a wall or a counter.
    tmpWorld.copy(target).applyQuaternion(root.quaternion).add(root.position)
    const stop=p.blocked(root.position,tmpWorld,.085)
    target.clampLength(0,Math.max(.119,stop))
    if(lower>0)target.lerp(end.set(.237,-.428,.035).applyQuaternion(aim),lower)
    if(progress>0){
      // Lift the bottom ring clear before drawing the bottle back. On
      // placement the same path sets it down vertically and unloads it.
      const y=target.y
      target.lerp(map(end.copy(a.target)),smoothstep(progress,0,.89))
      target.y=lerp(y,end.y,progress)+.186*progress*(1-progress)
    }
    // Rotate the bottle and the grip about one pivot, keeping the
    // bottle upright as it lands on the support.
    const pitch=.047*dip+.027*(breath+step)*(1-progress),bank=-.093*sway
    const tilt=turn.setFromEuler(xyz.set(pitch,0,bank,'ZXY'))
    if(k.heldItem){
      const m=item.mesh
      m.visible=true
      m.position.copy(target).applyQuaternion(root.quaternion).add(root.position)
      let spin=PI
      if(progress>0&&a.restYaw!==undefined){
        const delta=a.restYaw-p.yaw-PI
        // Keep the same winding if the player turns through the back
        // of the shelf during a pickup, including across +/- pi.
        a.turns??=Math.round(delta/(2*PI))
        spin+=(delta-a.turns*2*PI)*progress
      }
      m.quaternion.copy(root.quaternion).multiply(tilt).multiply(inverse.setFromAxisAngle(Y,spin))
    }
    q.setFromEuler(xyz.set(-1.31+.043*breath*(1-progress),0,-PI*.5,'ZXY')).premultiply(tilt)
    grip(item.radius,'drink')
    reach(1,'drink',1-release,gripForce,item.radius,.29+.34*progress+.12*abs(step))
  }
  const tmpWorld=new V()
  // The bowl and stem of the spoon move as one with
  // the grasp. Pass through the bowl, lift clear, pause, then put it back.
  function taste(t){
    const amount=smoothstep(t,0,.204)*(1-smoothstep(t,1.246,1.52))
    if(amount<.001)return
    const up=smoothstep(t,.292,.736),down=smoothstep(t,.915,1.237)
    const lift=up-down,tipIn=smoothstep(t,.63,.805)*(1-smoothstep(t,.89,1.016))
    const dip=smoothstep(t,.15,.23)*(1-smoothstep(t,.247,.34))
    const arc=4*lift*(1-lift)
    q.setFromEuler(xyz.set(-PI*.5,-.57-.19*arc,.24-.2*lift+.114*arc,'YXZ'))
    turn.setFromEuler(xyz.set(-1.42+.23*tipIn,-.59,-.072,'YXZ')).premultiply(aim)
    q.slerp(turn,lift)
    target.y+=.071*arc-.012*dip
    target.x+=.017*dip+.027*arc
    target.lerp(end.set(.004,-.096+.019*tipIn,-.159+.029*tipIn).applyQuaternion(aim),lift)
    grip(.011,'spoon')
    pivot.x-=.133
    spoon.position.copy(pivot)
    // The liquid is the final index range in the same draw. Keep
    // only the steel visible as the spoon approaches or returns empty.
    spoon.geometry.setDrawRange(0,t>=.215&&t<.851?Infinity:spoon.geometry.userData.emptyCount)
    spoon.visible=true
    reach(1,'spoon',amount,.98+.02*smoothstep(t,.12,.249),.011,arc)
  }
  const cupTilt=new T.Quaternion(),cupToBody=new T.Quaternion()
  function drink(t,tap){
    // Release the spring tap, sweep across the drainboard, and close
    // the fingers before moving the cup. Pull it clear of the spout
    // horizontally before raising the elbow. Reverse on set-down.
    const amount=1-smoothstep(t,2.092,2.341)
    const pressure=smoothstep(t,.652,.782)*(1-smoothstep(t,2.044,2.166))
    const transfer=smoothstep(t,.408,.731)
    if(transfer<1){
      // The valve has just sprung back. Reconstruct its final pointing
      // pose from the actual tip, even when simulation skips a frame.
      map(target)
      alignPoint(toward.copy(target).sub(tip.set(.195,-.245,0)))
      tapRotation.copy(q)
      tapWrist.copy(target).sub(tip.copy(pivot).applyQuaternion(q))
      shoulder.set(.187,-.204-shoulderDrop(),.069)
      tapWrist.sub(shoulder).clampLength(0,.851).add(shoulder)
    }
    const lift=smoothstep(t,.811,1.303)*(1-smoothstep(t,1.565,2.041))
    const tipIn=smoothstep(t,1.186,1.44)*(1-smoothstep(t,1.545,1.791))
    const clear=smoothstep(lift,0,.31)*(1-smoothstep(lift,.31,1))
    const r=.041,{cup,base,rotation}=tap
    map(target.copy(base))
    cupToBody.copy(toLocal).multiply(rotation)
    target.addScaledVector(normal.copy(Z).applyQuaternion(cupToBody),.114*clear)
    target.y+=.018*clear
    target.lerp(end.set(.028+.012*(1-tipIn),-.109+.027*tipIn,-.201+.051*tipIn)
      .applyQuaternion(aim),smoothstep(lift,.105,1))
    cupTilt.copy(cupToBody).slerp(turn.setFromEuler(xyz.set(.36+.65*tipIn,.073,-.087,'YXZ'))
      .premultiply(aim),smoothstep(lift,.35,1))
    cup.position.copy(target).applyQuaternion(root.quaternion).add(root.position)
    cup.quaternion.copy(root.quaternion).multiply(cupTilt)
    q.setFromEuler(xyz.set(-1.321+.099*tipIn,0,-PI*.5,'ZXY')).premultiply(cupTilt)
    grip(r,'drink')
    reach(1,'drink',amount,pressure,r,.18+.5*tipIn,transfer)
  }
  function operate(a){
    const {age:t,door,item,side}=a,handle=door?.handle
    const socket=item?.socket,tap=socket?.tap
    if(socket?.taste){map(target.copy(socket.pos));taste(t);return}
    if(tap){
      tap.press(smoothstep(t,.17,.24)*(1-smoothstep(t,.28,.408)),target)
      if(a.filled&&t>=.408){drink(t,tap);return}
    }
    const hardware=!!(door||item.axis||socket?.radius)
    const stop=door?.523:hardware?.632:tap?.408:.309
    const lift=smoothstep(t,0,a.contact)*(1-smoothstep(t,stop,stop+(tap?.16:.271)))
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
    }else if(!tap)target.copy(socket?.pos||a.target)
    map(target)
    const press=smoothstep(t,hardware?.139:.111,a.contact)*(1-smoothstep(t,tap?.28:stop-.026,tap?.408:stop+.106))
    const facing=-target.z/Math.max(.01,target.length())
    // Judge the reach cone against the gaze as well as the torso.
    // Looking down at a moving drawer foreshortens its horizontal span.
    const sight=hardware?-tmpWorld.copy(target).applyQuaternion(view).z/Math.max(.01,target.length()):facing
    const active=tap?lift:lift*smoothstep(Math.max(facing,sight),-.32,.29)
    if(hardware){
      normal.applyQuaternion(toLocal)
      const vertical=a.kind==='pull'||a.kind==='cabinet'||socket?.vertical
      // Roll under load about the axis of the fitting. The pivot is
      // solved after this rotation so even a thin lever stays seated.
      const load=press*smoothstep(t,a.contact,stop)
      if(vertical){
        sideward.set(0,-1,0)
        along.crossVectors(normal,sideward).normalize()
        q.setFromRotationMatrix(axes.makeBasis(sideward,along,normal))
        const follow=door?(door.goal?1:-1)*side:-1
        q.multiply(turn.setFromAxisAngle(X,-1.02+.083*press+.157*follow*load))
      }else{
        bar.applyQuaternion(toLocal)
        a.axisSign??=bar.x<0?-1:1
        if(a.axisSign<0)bar.negate()
        along.crossVectors(normal,bar).normalize()
        q.setFromRotationMatrix(axes.makeBasis(bar,along,normal))
        const angle=a.kind==='lid'?-.81:a.kind==='knob'?-.48:a.kind==='drawer'?-.93:-.64
        const roll=a.kind==='lid'?.174:a.kind==='drawer'?-.113:socket?.dial?.041:-.066
        q.multiply(turn.setFromAxisAngle(X,angle-.094*(1-press)+roll*load))
      }
      // Unload a receding handle before it pulls the wrist past arm
      // extension. Follow its moving surface exactly while planted.
      grip(r)
      // Measure from the lowered shoulder used by reach(), including
      // the extra reach gained by bending down to a low fitting.
      const drop=shoulderDrop()
      const span=tip.copy(pivot).applyQuaternion(q).add(end.set(.187,-.204-drop,.069)).distanceTo(target)
      const tension=Math.min(1,press*smoothstep(span,.36,.74)+load*(a.kind==='lid'?.28:.113))
      const release=1-smoothstep(t,a.contact,stop)*smoothstep(span,.764,.93)
      reach(1,'grasp',active*release,press*release,r,tension)
    }else if(a.kind==='sit'||a.kind==='sleep'){
      q.setFromEuler(xyz.set(-1.53,.13,-.19))
      pivot.set(0,.09,-.014)
      reach(1,'brace',active,0)
    }else{
      alignPoint(toward.copy(target).sub(tip.set(.195,-.245,0)))
      if(a.kind==='water'){
        // Follow the cold lever a short way around its spindle.
        q.multiply(turn.setFromAxisAngle(Y,-.077*press))
      }
      // Approach the switch along the last phalanx, then unload
      // before lifting the finger. A rotary tap follows its actual tip.
      if(!tap)target.addScaledVector(along,-.014*(1-press))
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
      target.y+=.027
      const plant=a.wet?smoothstep(a.t,-Math.min(.22,a.approach)+i*.014,.369+i*.034)
        :smoothstep(u,.005+i*.034,.237+i*.036)
      const blend=plant*(1-smoothstep(u,.56+i*.044,.86+i*.067))
      q.setFromEuler(xyz.set(-1.555,Math.atan2(-sign*fwd.x,-fwd.z),-.057,'YXZ'))
      pivot.set(0,.081,0)
      reach(i,'brace',blend,0,.017,blend)
    }
  }
  // Right wrist in the swimmer's frame, followed by downward pitch,
  // inward yaw, pronation, finger load and elbow lift. The surface crawl
  // is measured from the waves. A submerged pull recovers under the chest.
  const crawl=[
    [.196, .034,-.505,.29,.18,-.22,.34,.33], // entry
    [.185,-.031,-.551,.22,.08,-.04,.64,.24], // extension
    [.246,-.122,-.438,.76,.13,.13,.99,.31], // catch
    [.237,-.218,-.218,1.17,.31,.22,.94,.37],
    [.304,-.173,-.073,1.32,.50,.44,.63,.36], // push past the ribs
    [.421,-.032,-.116,.99,.49,.17,.21,.58],
    [.381, .081,-.264,.53,.42,-.39,.06,.73], // elbow leads the wrist
    [.269, .106,-.392,.34,.35,-.49,.11,.52]
  ]
  const pull=[
    [.133,-.154,-.553,.05,.04,.21,.18,.03], // glide
    [.171,-.159,-.562,.10,.03,.16,.31,.08],
    [.308,-.196,-.489,.34,-.16,-.22,.72,.14],
    [.413,-.269,-.367,.76,.02,-.43,.97,.21], // outsweep
    [.358,-.352,-.241,1.07,.33,.07,.91,.32],
    [.226,-.361,-.235,.65,.40,.65,.73,.15], // insweep
    [.149,-.279,-.322,.04,.24,1.03,.29,-.23],
    [.121,-.188,-.476,-.06,.12,.66,.12,-.18]
  ]
  const swimPole=new V(),air=new Float32Array(8),water=new Float32Array(8)
  const neutralTurn=new T.Quaternion(),diveTilt=new T.Quaternion()
  function sampleStroke(path,phase,out){
    // Periodic Catmull-Rom keeps entry velocity continuous across a lap.
    const u=8*phase,i=Math.floor(u),f=u-i
    const a=path[(i+7)&7],b=path[i&7],c=path[(i+1)&7],d=path[(i+2)&7]
    for(let j=0;j<8;j++)out[j]=b[j]+.5*f*(c[j]-a[j]+f*(2*a[j]-5*b[j]+4*c[j]-d[j]+
      f*(3*(b[j]-c[j])+d[j]-a[j])))
  }
  let strokeTime=-Infinity,heading=0,steer=0,rise=0,strafe=0,back=0,neck=0,depthBlend=0
  function stroke(p,t){
    const dt=t-strokeTime,blend=smoothstep(p.swim,0,1)
    const field=k.waterField,v=p.velocity,sx=sin(p.yaw),cx=cos(p.yaw)
    const lateral=v?clamp((v.x*cx-v.z*sx)*.74,-1,1):0
    const reverse=v?smoothstep(v.x*sx+v.z*cx,.08,1.27):0
    const waterline=(field?.levelAt(root.position.x,root.position.z,t,k.weather?.wind??.4)??0)-root.position.y
    const depth=smoothstep(waterline,-.255,.195),look=camera.rotation.x
    const vertical=clamp((k.dive?.vertical||0)*.71,-1,1)
    if(dt<0||dt>.2||blend<.01){
      rise=vertical;steer=0;strafe=lateral;back=reverse;neck=look;depthBlend=depth
    }else if(dt>0){
      const dy=p.yaw-heading,rate=Math.atan2(sin(dy),cos(dy))/dt
      steer+=(clamp(rate*.39,-1,1)-steer)*(1-Math.exp(-dt*8))
      const response=1-Math.exp(-dt*9)
      rise+=(vertical-rise)*response
      strafe+=(lateral-strafe)*response
      back+=(reverse-back)*response
      neck+=(look-neck)*response
      depthBlend+=(depth-depthBlend)*response
    }
    strokeTime=t;heading=p.yaw
    // Torso pitch trails the head, especially when reversing depth. A
    // crest passing the lens mustn't flip both arms between stroke paths.
    const deep=abs(depth-depthBlend)<.0001?depth:.31*depth+.69*depthBlend
    const pitch=deep*clamp(.24*look+.47*neck+.44*rise,-1.22,1.15)
    diveTilt.setFromAxisAngle(X,pitch)
    const drive=smoothstep(p.pace,.055,.95)*(1-.86*back)*(1-.57*abs(strafe))
    const line=clamp(waterline,-.43,-.265),drift=.009*breath
    const push=Math.max(0,rise)*deep,plunge=Math.max(0,-rise)*deep
    // Start behind the lower edge of the lens, even when the player
    // watches the water directly underfoot. Finish in the same posture.
    const tuck=clamp(look+.08,-1.46,0)
    for(let i=0;i<2;i++){
      const sign=i*2-1,bank=sign*steer,side=sign*strafe
      const phase=p.stroke+.006*sign*breath+.026*bank+.043*side
      // A small pause at full extension, then a brisker draw under
      // load. Hold the streamline longer on the way down. Rising hands
      // start the outsweep a fraction earlier to press water downwards.
      const a=(phase+i*.063)*2*PI,s=sin(a),c=cos(a),arc=2*s*c,cross=c*c-s*s
      const glide=phase-(.023+.011*plunge)*s+.014*push
      if(deep<1){
        sampleStroke(crawl,phase+i*.5-.013*arc,air)
        air[1]+=line
      }
      if(deep>0)sampleStroke(pull,glide+.013*sign,water)
      if(deep===0)water.set(air)
      else if(deep<1)for(let j=0;j<8;j++)water[j]=lerp(air[j],water[j],deep)
      // Scull in a shallow figure eight. Turn the edges of the hands
      // into each reversal and load the outside arm when changing course.
      const reach=lerp(.281+.092*s,water[0],drive)
      // Sculling sideways lengthens one sweep. In reverse the loaded
      // palm presses forward below the surface, then feathers back.
      const load=clamp(lerp(.27+.34*c*c+.37*back*s-.29*side*c,water[6],drive)+.14*bank,0,1)
      // Ease the wrists apart before the thumbs can meet on recovery.
      const span=reach-(1-wide)*.061+.038*bank+.038*push-.022*plunge+.073*side-.147
      target.set(.147+.5*(span+Math.sqrt(span*span+.00054)),
        lerp(lerp(line,-.242,deep)+.027*arc-.069*back*s,water[1],drive)+drift-.081*push*load,
        lerp(-.416-.052*cross+.121*back*c,water[2],drive)-.047*bank-.045*plunge*(1-load)+.05*push)
      target.applyQuaternion(diveTilt)
      const scoop=lerp(.083+.18*arc-.53*back*s,water[3],drive)+.17*push
      const inward=lerp(.28-.18*s,water[4],drive)+.07*bank
      const roll=lerp(-.62*c+.12-.49*side,water[5],drive)+.15*bank+.13*(push-plunge)*(1-load)
      q.setFromEuler(xyz.set(-PI*.5-scoop,inward,0,'YXZ'))
        .multiply(turn.setFromAxisAngle(Y,roll)).premultiply(diveTilt)
      // Pad the ray for the width of the palm and the arc swept by the
      // fingertips as the wrist feathers around an obstacle.
      tip.copy(Y).applyQuaternion(q).multiplyScalar(.178)
      end.addVectors(target,tip)
      tmpWorld.set(sign*end.x,end.y,end.z).applyQuaternion(root.quaternion).add(root.position)
      const limit=p.blocked(root.position,tmpWorld,.134)
      const amount=(blend+sign*.31*blend*(1-blend))*smoothstep(limit/Math.max(.01,end.length()),.1,1)
      const {hand,fingers}=halves[i]
      visible(i,true)
      hand.position.set(.325,-.608,-.042)
      if(amount<1&&tuck)hand.position.applyAxisAngle(X,tuck)
      hand.position.lerp(target,amount)
      fingers.mesh.position.setScalar(0)
      // Lead the recovery at the elbow, and protract the shoulder
      // towards the catch before loading the fingers and forearm.
      const lift=lerp(-.29,water[7],drive)
      const lead=smoothstep(-water[2],.31,.58)*drive
      const retreat=-tuck*(1-amount)
      shoulder.set(.19+.014*lift,-.211+.021*bank+.037*lift+.019*lead,
        .066-.056*lead+.018*load+.08*retreat).applyQuaternion(diveTilt)
      swimPole.set(1,lift+.25*retreat,.34-.12*lead+.48*retreat).applyQuaternion(diveTilt)
      // Preview the same bend as solve(), allowing the shoulder to roll
      // forward. The digits follow the forearm when leaving the water
      // instead of bending a fixed world-space paddle through the wrist.
      toHand.subVectors(hand.position,shoulder)
      const length=toHand.length()
      if(length>.567)shoulder.addScaledVector(toHand,(length-.567)/length)
      bendAt(shoulder,hand.position,elbow,pole.copy(swimPole),.294)
      hand.quaternion.copy(neutral).slerp(q,amount)
      along.copy(Y).applyQuaternion(hand.quaternion)
      toward.subVectors(hand.position,elbow).normalize()
      const angle=along.angleTo(toward)
      turn.setFromUnitVectors(along,toward).slerp(neutralTurn,Math.min(.81,.61/Math.max(.01,angle)))
      hand.quaternion.premultiply(turn)
      solve(i,'swim',0,.017,0,load)
      // Sample the actual solved metacarpals, including mirrored arms,
      // obstacle retraction, shoulder roll and the entry/exit blend.
      if(field?.hand&&p.swimming&&amount>.73){
        midPalm.set(0,.087,-.008).applyQuaternion(hand.quaternion).add(hand.position)
        midPalm.x*=sign
        midPalm.applyQuaternion(root.quaternion).add(root.position)
        field.hand(i,t,midPalm,load)
      }
    }
  }
  let wasSwimming=false
  return function pose(a,t=0,dt=0){
    const p=k.pov
    // Pitch, stride and proximity to an interactable can never opt the rig
    // into a frame. Clear a finished action once. Leave both palettes and
    // all child transforms alone on subsequent exploration frames.
    const climbing=a?.blend>.001
    const edge=a?.swim&&!a.down||p?.mantle?.wet
    const active=climbing||(p&&(a?edge&&p.swim:
      p.reach||p.mantle||p.phone||p.swim||k.heldItem))
    if(!active){
      if(root.visible)root.visible=spoon.visible=phone.root.visible=false
      if(k.heldItem)k.heldItem.mesh.visible=false
      wasSwimming=false
      return
    }
    const thermal=k.gloves?1:0
    if(surface.userData.gloves.value!==thermal){
      surface.userData.gloves.value=thermal
      hands.setDrawRange(0,thermal?hands.gloveCount:Infinity)
      hands.compact.setDrawRange(0,thermal?hands.compact.gloveCount:Infinity)
    }
    spoon.visible=phone.root.visible=false
    dirty=true
    surface.userData.wet.value=p?.wet||0
    if(k.heldItem)k.heldItem.mesh.visible=false
    const catching=edge&&(a?a.blend>.001:p.mantle.t>=-Math.min(.22,p.mantle.approach))
    crossing=!!(catching&&wasSwimming&&(a?a.blend<1:p.mantle.t<.404))
    if(!crossing)wasSwimming=false
    root.visible=false
    breath=.64*sin(t*1.76)+.36*sin(t*2.59+.46)
    if(climbing){ladder(a);return}
    torso.visible=false
    visible(0,false);visible(1,false)
    root.position.copy(camera.position)
    root.quaternion.setFromAxisAngle(Y,p.yaw)
    toLocal.copy(root.quaternion).invert()
    settle.rotation.set(0,0,0);settle.position.setScalar(0)
    aim.copy(toLocal).multiply(camera.quaternion)
    view.copy(aim).invert()
    wide=smoothstep(camera.aspect,.52,1.12)
    const act=p.reach
    if(p.phone>0){
      holdPhone(p,t)
      if(k.heldItem&&p.stow<1&&p.tap>=.42)carry(p,act)
    }
    else if(p.mantle&&(!edge||catching))brace(p.mantle)
    else if(p.swim>0){
      stroke(p,t)
      if(p.swimming||edge){
        wasSwimming=true;lastSwimY=root.position.y
        for(let i=0;i<2;i++){
          const {hand,scull,scullTurn}=halves[i]
          scull.copy(hand.position)
          scullTurn.copy(hand.quaternion)
        }
      }
    }
    else if(act&&act.kind!=='carry'&&act.kind!=='place')operate(act)
    else if(act||k.heldItem&&p.stow<1)carry(p,act)
    root.visible=halves[0].group.visible||halves[1].group.visible||phone.root.visible
  }
}
