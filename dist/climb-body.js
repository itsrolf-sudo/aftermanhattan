// Climbing rig. Coordinates in the patterns are millimetres; +X is the
// outside of the right hand, +Z faces the climber. Mirror the same patterns
// at the left shoulder so each grip keeps its thumb on the inside.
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

function gauntlet(loft,cord,band){
  // Glove palm, thumb saddle, reinforced wrist closure.
  loft([[0,-99,81,25,19,.51],[0,-91,79,29,23],[0,-69,75,34,24],
    [-3,-57,69,39,23],[-4,-40,63,43,23.5],[-2,-26,58,47,23],[-1,-4,51,49,21],
    [0,14,44,49,20],[0,25,38,47,16],[0,35,30,41,10,.76]],hide,20,.79)
  loft([[-17,-61,65,19,17,.55],[-29,-49,55,21,22],[-40,-39,41,20,18],[-48,-34,26,17,16],
    [-53,-36,11,15,14],[-54,-40,1,14,13,.6],[-51,-41,-12,13,13],[-48,-37,-22,12,12],
    [-44,-34,-27,8,8],[-42,-31,-30,3,3]],suede,12,.94,true)
  cord([[-42,-40,64],[-55,-26,50],[-59,-24,32],[-63,-29,17],[-65,-36,2]],1.3,welt)
  cord([[-26,-61,85],[-34,-46,79],[-36,-31,72],[-43,-18,66],[-48,-2,58]],1.15,thread)
  loft([[-1,-55,81,25,8,.64],[0,-47,79,29,11],[-1,-32,75,34,11],
    [0,-14,68,39,11],[0,0,61,41,13],[0,15,51,42,12,.7]],grip,18,.71)
  // Segmented pad and inset flexible ribs along each metacarpal.
  for(let i=0;i<4;i++){
    const x=[-34,-11,12,34][i],z=i===0||i===3?-4:0,y=i===3?-4:i===1?1:0
    loft([[x*.76,-32,79+z,4,2,.7],[x*.89,-20,77+z,7,4],[x,-6,72+z,9,5],
      [x,2+y,68+z,10,5],[x,9+y,63+z,10,4,.6]],lining,10,.72)
    loft([[x,0+y,68+z,8,4,.6],[x,6+y,65+z,11,7.7],[x,16+y,60+z,11.3,9.3],
      [x,24+y,54+z,10.5,8],[x,32+y,46+z,8,6],[x,34+y,42+z,4,3,.6]],grip,12,.73)
    for(let j=0;j<3;j++){
      const k=j*4
      cord([[x-6,y+12+k,70-k*.6+z],[x+3,y+14+k,70-k*.6+z],[x+6,y+15+k,68-k*.6+z]],1.1,lining)
    }
    cord([[x-4,-16,80+z],[x+1,-10,79+z]],1.4,i===0?ochre:edge)
  }
  // Side gusset, palm seam and a short row of recessed saddle stitches.
  cord([[27,-61,87],[35,-36,78],[43,-20,71],[48,2,58],[46,19,50]],1.6,welt)
  for(let i=0;i<9;i++){
    const x=(i-4)*6,z=90.5-.009*x*x,y=-48+x*.12
    cord([[x-2,y,z],[x+1.7,y+.6,z]],.65,thread,5)
  }
  loft([[0,-129,81,15,15,.38],[0,-118,81,29,24,.54],[0,-101,81,35,28,.77],[0,-89,79,37,27],[0,-74,76,39,26],[0,-65,73,37,27,.66]],
    lining,18,.81)
  band(0,-76,77,41,23,30,grip,20)
  band(0,-68,77,41.4,2,30.4,edge,20)
  band(0,-84,77,41.4,1.9,30.4,welt,20)
  band(2,-76,106,24,20,3.1,rubber,12,.48)
  band(1,-76,109,20,14,2.1,edge,12,.45)
  band(0,-76,111,17,11,1.6,lining,12,.46)
  for(let x of [-10,-4,2])cord([[x,-79,113],[x+4,-73,113]],1.65,ochre)
  band(12,-76,112,1.1,4.8,1,0x6ec6bf,6)
}

// The four finger lengths, curl radii, joint folds and knuckle heights
// differ. A shared hinge under the pads opens on each transfer.
function fingers(loft,cord){
  for(let i=0;i<4;i++){
    const x=[-34,-11,12,34][i],d=[1,1.04,1,.88][i],l=[-7,-15,-10,1][i]
    const y=i===3?-2:i===1?1:0
    loft([[x,11+y,46,10*d,11*d,.58],[x,26+y,34,12*d,13*d],
      [x,38+y,20,12*d,12*d],[x,41+y,9,11.5*d,12*d],
      [x,42+y,3,10.8*d,11*d,.66],[x,41+y,-2,11.5*d,12*d],
      [x,37+y,-16,11.8*d,12*d],[x,31+y,-27,11*d,11*d],
      [x,23+y,-33,10*d,10*d,.57],[x,13+y,-37,10.8*d,11*d],[x,l+7,-38,10*d,10*d],
      [x,l,-37,8*d,8*d],[x,l-3,-36,4*d,4*d]],suede,12,.9,true)
    loft([[x,23+y,46,8*d,5],[x,34+y,37,10*d,7],[x,44+y,24,10*d,7],
      [x,49+y,14,9*d,5],[x,50+y,7,7*d,4]],hide,10,.7,true)
    cord([[x-8*d,32+y,45],[x-8*d,44+y,30],[x-8*d,50+y,15]],1,welt)
    cord([[x-6*d,47+y,26],[x,48+y,27],[x+6*d,47+y,26]],1,edge)
  }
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
  const geometries=[gauntlet,fingers,sleeve,arm,boot,shin,thigh].map(pattern)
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
    const [hand,tips,forearm,upper,shoe,calf,leg]=geometries.map(g=>{
      const m=new T.Mesh(g,material)
      m.layers.set(1)
      m.receiveShadow=true
      group.add(m)
      return m
    })
    hand.add(tips)
    return {group,hand,tips,forearm,upper,shoe,calf,leg}
  })
  const shoulder=new V(),wrist=new V(),elbow=new V(),hip=new V(),knee=new V(),ankle=new V()
  const pole=new V(),face=new V(),heel=new V(),eye=new V()
  const pivot=new V(0,.023,.038)
  function local(p,v,o,sign){
    v.subVectors(p,o.center)
    const y=v.y,x=v.dot(o.right),z=-v.dot(o.front)
    return v.set(x*sign,y,z)
  }
  const target=new V(),toward=new V(),probe=new V(),ray=new T.Ray(),bounds=new T.Box3()
  const right=halves[1]
  function fullBody(on){
    torso.visible=halves[0].group.visible=right.shoe.visible=right.calf.visible=right.leg.visible=on
  }
  // The controller has a generous activation radius, so use shoulder
  // extension for the last few cm and stay within a natural arm length.
  // Keep the wrist on the player's side of the first obstruction.
  function reach(r){
    const action=r?.reach
    if(!action)return false
    const t=r.now-action.start
    if(!(t>=0&&t<.56))return false
    const door=action.door
    eye.copy(camera.position)
    if(door){
      const side=door.root.worldToLocal(probe.copy(eye)).z<0?-1:1
      door.root.localToWorld(target.set(door.w-.14,1.11,.093*side))
    }else target.copy(action.target)
    toward.subVectors(target,eye)
    const distance=toward.length()
    if(distance<.18||distance>3)return false
    toward.divideScalar(distance)
    ray.set(eye,toward)
    let stop=Math.min(.66,distance-(door?0:.04))
    for(const b of k.walls){
      if(abs(eye.x-b.x)>b.dx+.82||abs(eye.z-b.z)>b.dz+.82||abs(eye.y-b.y)>b.dy+.82)continue
      bounds.min.set(b.x-b.dx,b.y-b.dy,b.z-b.dz)
      bounds.max.set(b.x+b.dx,b.y+b.dy,b.z+b.dz)
      if(ray.intersectBox(bounds,probe))stop=Math.min(stop,probe.distanceTo(eye)-.067)
    }
    if(stop<.155)return false
    probe.copy(toward).transformDirection(camera.matrixWorldInverse)
    // Keep the reach attached to the target as the player looks away.
    // The hand drops out of the field of view before the arm folds back.
    const lift=smoothstep(t,0,.226)*(1-smoothstep(t,.278,.56))*smoothstep(-probe.z,.36,.75)
    if(lift<=0)return false
    fullBody(false)
    root.position.copy(eye)
    root.quaternion.copy(camera.quaternion)
    settle.rotation.x=0
    settle.position.set(0,0,0)
    const {hand,tips,forearm,upper}=right
    const curve=lift*(1-lift)
    target.copy(probe).multiplyScalar(stop)
    hand.position.set(.303,-.548,-.142).lerp(target,lift)
    hand.position.x+=.162*curve
    hand.position.y+=.115*curve
    hand.rotation.set(-.36+.33*lift,.27-probe.x*.61,-.56+.39*lift,'ZYX')
    tips.rotation.x=.93-(door?.82:.49)*smoothstep(t,.144,.243)*(1-smoothstep(t,.27,.382))
    tips.position.copy(pivot).applyQuaternion(tips.quaternion).negate().add(pivot)
    wrist.set(0,-.11,.08).applyQuaternion(hand.quaternion).add(hand.position)
    shoulder.set(.204,-.227,.088-.088*lift)
    bendAt(shoulder,wrist,elbow,pole.set(.54,-1,.22),.295)
    face.set(-.3,.66,.65)
    poseLink(forearm,wrist,elbow,.275,face)
    poseLink(upper,elbow,shoulder,.289,face)
    return true
  }
  return function pose(a){
    if(!a||a.blend<.001){
      root.visible=reach(k.refuge)
      return
    }
    if(!torso.visible)fullBody(true)
    root.visible=true
    root.position.copy(a.center)
    root.rotation.set(0,Math.atan2(-a.right.z,a.right.x),0)
    local(camera.position,eye,a,1)
    // A steep look down can see a waist even after both hands are fully
    // withdrawn. Continue their arc out of the lower periphery on release
    // so switching back to the walking camera never cuts across the body.
    const release=1-smoothstep(a.blend,0,.45)
    const pitch=Math.max(0,-camera.rotation.x-.48)
    settle.rotation.x=-1.24*release*pitch
    settle.position.copy(eye).applyQuaternion(settle.quaternion).negate().add(eye)
    torso.position.set(eye.x,eye.y-.726,eye.z+.119)
    for(let i=0;i<2;i++){
      const s=i*2-1,ex=eye.x*s
      const {hand,tips,forearm,upper,shoe,calf,leg}=halves[i]
      const target=a.hands[i],step=a.boots[i]
      const rail=target.rail,lift=target.release
      const blend=a.blend,away=1-blend
      shoulder.set(ex+.208,eye.y-.226,eye.z+.094)
      local(target,hand.position,a,s)
      // On release the wrist draws back before the fingers clear the bar.
      // At the landing, let the hands settle by the climber's hips.
      hand.position.lerp(heel.set(ex+.315,eye.y-.768,eye.z+.025),away)
      const tilt=clamp((hand.position.y-eye.y)*1.54-.16,-.86,.34)
      hand.rotation.set(lerp(tilt,-.58,rail)-lift*.15,lift*.12,-rail*PI*.5+away*.22,'ZYX')
      // Square posts need a wider grasp than round rungs.
      tips.rotation.x=lerp(rail*(a.swim?.11:.38),1.08,lift)+away*.72
      tips.position.copy(pivot).applyQuaternion(tips.quaternion).negate().add(pivot)
      wrist.set(0,-.11,.08).applyQuaternion(hand.quaternion).add(hand.position)
      bendAt(shoulder,wrist,elbow,pole.set(.68,-1,.19),.302)
      elbow.z=Math.max(.105,elbow.z)
      face.set(-.3,.66,.65)
      poseLink(forearm,wrist,elbow,.275,face)
      poseLink(upper,elbow,shoulder,.289,face)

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
}
