import * as T from 'three'
import {ratPelt} from './rat-pelt.js'

// Sections through the pelvis, flank, ribs, skull and paired whisker pads.
// Millimetres from the floor. Ventral and dorsal arcs have independent radii.
const sections=[
  [-114,39,1,1,1],[-111,43,14,16,16],[-102,50,29,28,31],
  [-84,54,43,43,40],[-61,55,46,51,43],[-40,54,44,48,43],
  [-18,52,41,41,43],[3,51,38,38,41],[23,51,35,39,38],
  [42,52,34,36,35],[58,54,33,32,32],[72,54,31,28,28],
  [84,53,28,25,26],[92,50,25,23,23],[100,47,22,18,20],
  [112,43,18,13,16],[121,40,15,10,13],[128,39,10,7,9],
  [133,39,4.5,4,5],[134,39,.5,.5,.5]
]
const {sin,cos,PI}=Math, tau=2*PI, {smoothstep}=T.MathUtils
function shape(z,t,out){
  let i=0
  while(i<sections.length-2&&sections[i+1][0]<z)i++
  const a=sections[Math.max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[Math.min(i+2,sections.length-1)]
  const s=(z-b[0])/(c[0]-b[0]),f=s*s*(3-2*s)
  function spline(k){
    const left=(c[k]-a[k])/(c[0]-a[0]),right=(d[k]-b[k])/(d[0]-b[0])
    return b[k]+f*(c[k]-b[k])+s*(1-s)*(c[0]-b[0])*((1-s)*left-s*right)
  }
  const ct=cos(t)
  let w=spline(2)
  // A fuller cheek transitions into the two pads either side of the nose.
  w+=Math.exp(-(((z-117)*.13)**2))*Math.exp(-(((ct+.14)*2.9)**2))*.98
  w+=1.65*Math.exp(-(((z+65)/28)**2))*Math.max(0,-sin(ct*PI))
  return out.set(w*sin(t),spline(1)+ct*spline(ct>0?3:4),z)
}

function anatomy(level){
  const fine=level===2,mid=level>0
  const p=[],st=[],rgb=[],area=[],idx=[],indices=[],weights=[],override=[]
  const v=new T.Vector3(),tint=new T.Color()
  let seed=81973
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // A single draw combines the fur shell, ear cartilage, eyes, muzzle
  // and vibrissae. Separate weights keep the snout and orbits rigid.
  function vert(x,y,z,u,w,col,part,bone,gain=1){
    const i=p.length/3
    p.push(x*.001,y*.001,z*.001);st.push(u,w)
    tint.set(col)
    rgb.push(tint.r*gain,tint.g*gain,tint.b*gain)
    area.push(part)
    if(bone<0){
      const a=smoothstep(z,-66,29),b=smoothstep(z,38,79),m=smoothstep(z,112,134)
      indices.push(0,1,2,9);weights.push(1-a,a-b,b-m,m)
    }else{indices.push(bone,0,0,0);weights.push(1,0,0,0)}
    return i
  }
  function quad(a,b,c,d,reverse=false){
    if(reverse)idx.push(a,c,b,c,a,d)
    else idx.push(a,b,c,c,d,a)
  }
  const white=0xffffff,spokes=fine?44:mid?22:12
  let row=0
  for(let i=0;i<sections.length;i++){
    const a=sections[i][0],b=sections[i+1]?.[0]||a
    const steps=fine?Math.max(1,Math.ceil((b-a)/5)):1
    for(let j=0;j<steps;j++){
      const z=a+(b-a)*j/steps
      for(let q=0;q<=spokes;q++){
        const t=tau*(q/spokes-.5)
        shape(z,t,v)
        const k=vert(v.x,v.y,z,(z+114)/250,q/spokes,white,0,-1,1-.29*smoothstep(-cos(t),.39,1))
        if(row&&q)quad(k-spokes-2,k-1,k,k-spokes-1)
      }
      row++
    }
  }
  // Tapered guard hairs follow the surface tangent. Bend light toward
  // the coat normal at their roots so grazing angles show individual tips.
  if(mid){
    const o=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3(),sideDir=new T.Vector3()
    for(let i=0;i<(fine?2750:210);i++){
      const z=-106+random()*230,t=(random()-.5)*5.48
      shape(z,t,o)
      const short=1-.68*smoothstep(z,56,116),len=(4.1+random()*8.3)*short
      const u=(z+114)/250,w=t/tau+.5
      const towards=t<0?-1:1
      shape(Math.max(-113,z-len),t+towards*(.14*random()+.045)*short,end)
      dir.set(sin(t),cos(t),z>70?.27:z< -80?-.47:.02).normalize()
      const strand=sideDir.set(cos(t),-sin(t),0).multiplyScalar((fine?.16:.34)*(.36+random()))
      const light=.7+.56*random()
      o.addScaledVector(dir,-.25)
      end.addScaledVector(dir,(.9+2.8*random())*short)
      const k=vert(o.x+strand.x,o.y+strand.y,z,u,w,white,4,-1,light)
      vert(o.x-strand.x,o.y-strand.y,z,u,w,white,4,-1,light)
      vert(end.x,end.y,end.z,u-.002,w,white,4,-1,light*1.16)
      idx.push(k,k+2,k+1)
      override.push(k,dir.x,dir.y,dir.z)
    }
  }

  // Local axes across, up and normal to an ellipsoid.
  function oval(x,y,z,rx,ry,rz,yaw,col,part,bone,m=fine?14:mid?9:6){
    const rows=Math.max(4,Math.floor(.68*m)),cx=cos(yaw),sx=sin(yaw)
    for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){
      const t=i*tau/m,f=PI*(j/rows-.5)
      const w=sin(t)*cos(f)*rx,l=cos(t)*cos(f)*rz
      const k=vert(x+w*cx+l*sx,y+ry*sin(f),z+l*cx-w*sx,i/m,j/rows,col,part,bone,.87+.13*sin(f))
      if(i&&j)quad(k-m-2,k-m-1,k,k-1)
    }
  }
  // Elliptical concha, thick rolled helix and a pinched inner fold.
  function ear(s){
    const points=fine?30:mid?16:9
    const rounds=[[.015,-2.6,0x814644],[.29,-2.1,0xac645c],[.52,-1.5,0xbd786c],[.67,.12,0xc98578],[.81,.8,0xd19788],[.942,1.66,0xe6af97],[1,1.01,0xb37768],[.99,.04,0x8b594d],[.67,-2.86,0xb77767],[.14,-3.61,0x87483c],[.001,-3.8,0x895146]]
    for(let j=0;j<rounds.length;j++){
      const [r,d,c]=rounds[j]
      for(let i=0;i<=points;i++){
        const a=tau*i/points,h=r*cos(a),w=r*sin(a)*(1+.22*h)
        const curl=d+1.9*sin(1.5+h*4.2)*w+.32*cos(a*5)*r
        const k=vert(s*(25+7.9*w+5.5*h+.67*curl),77+13.1*h-1.7*w,
          67.5-7.7*w-4.1*h+.74*curl,.5+.45*w,.5+.45*h,c,5,s>0?3:4,1+.043*cos(7*a))
        if(i&&j)quad(k-points-2,k-points-1,k,k-1,s<0)
      }
    }
  }
  for(let s of [1,-1]){
    ear(s)
    const eye=s>0?5:6,angle=s*.995
    oval(s*21.9,58.1,92,6.4,5.3,2.75,angle,0x493530,1,eye)
    oval(s*22.04,58.6,92.38,5.15,4.62,3.05,angle,0x0e0b0c,2,eye,fine?20:mid?12:7)
    if(mid){
      oval(s*1.86,39.65,133.25,3.32,3.41,2.83,s*.48,0xb2756a,1,9)
      oval(s*2.78,40.63,135.98,1.09,.78,.46,s*.51,0x472325,1,9,10)
      oval(s*3.12,34.6,129,3.2,.58,2.45,0,0x5b3026,1,9,8)
      // Long curved mystacial hairs, smaller above the orbit. Each hair
      // tapers along its length and follows its own pad during a sniff.
      for(let j=0;j<(fine?25:7);j++){
        const orbit=fine&&j>21,z=orbit?98:112+random()*14
        const y=orbit?64:36.2+random()*6.1
        const x=orbit?16:16-(z-112)*.46
        const length=orbit?19+random()*12:18+random()*41
        const bend=orbit?1.02:random()*.89-.25,out=random()*.97-.44
        const count=fine?8:4,col=j%3===0?0xb19a7e:0x514338
        for(let i=0;i<=count;i++){
          const u=i/count,h=(.144+random()*.026)*(1-u*.92)
          const X=s*(x+length*u),Y=y+length*(bend*u+(.18-.42*u)*u),Z=z+length*u*(out-.38*u)
          const k=vert(X,Y+h,Z-h,u,1,col,3,orbit?2:s>0?7:8)
          vert(X,Y-h,Z+h,u,0,col,3,orbit?2:s>0?7:8)
          if(i)quad(k-2,k-1,k+1,k)
        }
      }
    }
  }
  if(!mid)oval(0,39,133,5,4,3,0,0xca867b,1,9)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('tissue',new T.Uint8BufferAttribute(area,1))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(idx);g.computeVertexNormals()
  for(let i=0;i<override.length;i+=4)for(let j=0;j<3;j++)
    g.attributes.normal.setXYZ(override[i]+j,override[i+1],override[i+2],override[i+3])
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.091,0),.235)
  return g
}

export function coat(loader){
  const {map,normalMap}=ratPelt(loader)
  const geometry=[0,1,2].map(anatomy)
  const mat=new T.MeshStandardMaterial({map,normalMap,vertexColors:true,
    normalScale:new T.Vector2(.46,.46),side:T.DoubleSide,roughness:.92})
  mat.defines.TT_PELT=1
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float tissue;varying float part;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npart=tissue;')
    shader.fragmentShader='varying float part;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 pigment=texture2D(map,vMapUv).rgb;
        if(part<.5||abs(part-4.)<.5)diffuseColor.rgb*=pigment*vec3(.625,.596,.578);
        else if(part<1.5||part>4.5)diffuseColor.rgb*=.75;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(part>.5)roughnessFactor=abs(part-2.)<.5?.092:(part>4.5?.59:.67);
      `)
  }
  return {geometry,mat}
}

const rig=[
  [-1,0,55,-56],[0,0,-4,100],[1,0,5,22],
  [2,20,11,0],[2,-20,11,0],[2,21.8,2.5,26],[2,-21.8,2.5,26],
  [2,12,-16,51],[2,-12,-16,51],[2,0,-17,63]
]
export function ratModel(root,shared){
  const body=new T.SkinnedMesh(shared.geometry[0],shared.mat)
  body.boundingSphere=shared.geometry[0].boundingSphere
  const bones=[]
  for(const [parent,x,y,z] of rig){
    const b=new T.Bone()
    b.position.set(.001*x,.001*y,.001*z)
    ;(bones[parent]||body).add(b)
    bones.push(b)
  }
  body.bind(new T.Skeleton(bones))
  root.add(body)
  body.receiveShadow=true
  const [hip,rib,skull,left,right,eyeA,eyeB,wA,wB,snout]=bones
  const inv=new T.Matrix4()
  return function poseBody(p,r,level){
    const {stand,groom,run,phase,freeze}=p
    const time=r.age+.03*(r.seed%3100)
    const gait=smoothstep(r.speed,.004,.24)
    const shift=gait*sin(phase),suspension=gait*((1-run)*-cos(phase*2-.38)+run*sin(phase+.48))
    const breath=sin(5.41*time+.32*sin(time*2.5))
    const sniff=(1-freeze)*(1-.77*gait)*(r.state==='sniff'?1:.48)
    const smell=sin(time*38+.46*cos(time*3.2))
    const bob=groom*sin(time*16)
    const rise=-1.03*stand-.67*groom
    const tuck=run*gait*cos(phase)
    hip.position.set(shift*.0024,.055+.004*suspension+.006*stand-.004*groom,-.056-.003*tuck)
    hip.rotation.set(rise+.052*tuck,shift*.067,.045*shift)
    rib.position.set(-.004*shift,-.004+.002*breath,.1-.01*tuck)
    rib.scale.set(1+.016*breath,1+.023*breath,1)
    rib.rotation.set(-.09*stand+.12*groom-.115*tuck,-shift*.15,-shift*.096)
    skull.rotation.set(.51*stand+.9*groom+.12*bob+.047*sniff*smell-.034*sniff-.124*freeze+.031*suspension,
      r.head+.059*shift,-.23*r.head+.044*sniff*cos(5.3*time),'YXZ')
    const bl=1-.967*smoothstep(Math.cos(time*1.38+.41*sin(1.71*time)),.994,.9997)
    eyeA.scale.y=eyeB.scale.y=bl
    const twitch=sin(56*time)*smoothstep(cos(3.37*time),.81,.98)
    left.rotation.x=.14*twitch+.19*run
    right.rotation.x=.21*sin(49*time)*smoothstep(cos(4.21*time),.74,.96)+.2*run
    left.rotation.z=-.08*freeze-.092*twitch
    right.rotation.z=.084*freeze+.038*twitch
    wA.rotation.y=-.27*sniff*smell+.26*run
    wB.rotation.y=.26*sniff*smell-.25*run
    snout.position.y=-.017+sniff*smell*.00132
    snout.position.z=.063+.00084*sniff*cos(38*time)
    body.geometry=shared.geometry[level]
    // Use the posed skeleton as the IK anchors. Mesh transforms are
    // absolute in world space, paw and tail solvers work in body space.
    root.updateMatrixWorld(true)
    inv.copy(root.matrixWorld).invert()
    p.hip.setFromMatrixPosition(hip.matrixWorld).applyMatrix4(inv)
    p.shoulder.setFromMatrixPosition(rib.matrixWorld).applyMatrix4(inv)
    p.nose.set(0,-.002,.005).applyMatrix4(snout.matrixWorld).applyMatrix4(inv)
    p.tail.set(0,-.018,-.052).applyMatrix4(hip.matrixWorld).applyMatrix4(inv)
  }
}
