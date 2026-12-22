import * as T from 'three'
import {legPose,gripAmount} from './pigeon-feet.js'

// All three detail levels share one palette. A row holds three affine
// rows per joint followed by the changing state, indexed by individual.
const width=40
const {sin,cos,min,max}=Math
const frame=new T.Matrix4(),body=new T.Matrix4(),head=new T.Matrix4()
const turn=new T.Euler(0,0,0,'YXZ'),wing=new T.Matrix4(),wrist=new T.Matrix4()
function pivot(m,x,y,z,rx,ry,rz,dx=0,dy=0,dz=0,sx=1,sy=1,sz=1){
  m.makeRotationFromEuler(turn.set(rx,ry,rz))
  const e=m.elements
  for(let i=0;i<3;i++){e[i]*=sx;e[4+i]*=sy;e[8+i]*=sz}
  e[12]=x+dx-e[0]*x-e[4]*y-e[8]*z
  e[13]=y+dy-e[1]*x-e[5]*y-e[9]*z
  e[14]=z+dz-e[2]*x-e[6]*y-e[10]*z
  return m
}

export function palette(capacity){
  const values=new Float32Array(capacity*width*4)
  const map=new T.DataTexture(values,width,capacity,T.RGBAFormat,T.FloatType)
  map.name='Columba livia · pose palette'
  map.needsUpdate=true
  let row=0
  function put(joint,m){
    const e=m.elements
    let p=row+12*joint
    for(let j=0;j<3;j++){
      values[p++]=e[j]; values[p++]=e[4+j]; values[p++]=e[8+j]; values[p++]=e[12+j]
    }
  }
  function set(index,b,t){
    row=index*width*4
    const id=b.id,age=t+.377*id,fly=b.tuck,ground=1-fly
    const walk=b.walk*ground,spin=b.stride,preen=ground*b.preen
    const coo=b.call*ground,look=b.alert*ground
    const compress=ground*b.crouch,fluff=ground*b.fluff
    const wingbeat=cos(b.phase)*b.flap,spread=b.spread
    const breath=sin(age*4.21+.36*sin(age*1.83))
    const clamp=gripAmount(b)
    const step=sin(spin)*walk,shuffle=walk*(.5-.5*cos(2*spin))
    const pendulum=ground*clamp*(.022*sin(age*2.7)+.012*sin(age*5.47))
    const neck=cos(age*2.09)*1.2+coo*2.2
    const expansion=.006*breath+.066*fluff+.025*coo
    const shake=fluff*sin(48*age+sin(age*6.2))
    const twist=.32*fly+.103*compress+.052*walk+.021*shuffle-.03*look-.03*coo
    pivot(body,0,115,0,twist,-.046*step+.041*shake,pendulum+.051*step+.074*shake,
      -1.6*step,breath*.52-19*compress+shuffle*2.6-2*wingbeat+fluff*2,
      4*compress,1+expansion,1+expansion*.33,1+expansion*.64)
    put(0,body)
    // Pigeons stabilise their gaze between quick forward head thrusts.
    const stab=walk*(sin(spin*2+.44)+.37*sin(4*spin+.36))
    const sweep=preen*(b.preenSide||1),comb=preen*sin(15*age)
    const yaw=b.gaze*(1-.86*preen)+2.17*sweep+.083*comb
    const nod=-b.look*(1-preen)+preen*.85+.105*comb+.058*shuffle+.078*coo-.22*fly
    pivot(head,0,194,53,nod,yaw,-.24*sweep+step*.061-pendulum,
      31*sweep+3*comb,neck+7*look-4*coo-22*preen-26*fly-5*compress+2*stab,
      9*stab+3*look+3*fly-40*preen+2*comb)
    head.premultiply(body);put(1,head)
    put(2,pivot(frame,0,187,83,.047*coo+.12*preen*(.5+.5*sin(16*age)),0,0).premultiply(head))
    const lift=(b.perch?.tailLift||0)*ground
    put(3,pivot(frame,0,83,-73,lift+.088*wingbeat+.18*compress-.05*step+.014*breath,
      -.16*b.bank+.054*step-.065*sweep,.12*b.bank).premultiply(body))
    const cycle=(age*1.2+.8*sin(age*.41)+.43*cos(age*.87))%4.36
    const shut=min(.99,max(0,1-Math.abs(cycle-.085)/.076))
    put(4,pivot(frame,0,205,63,0,0,0,0,0,0,1,1-.943*shut,1).premultiply(head))
    // The upper arm leads the stroke. Fold the wrist on the recovery
    // stroke and pronate the hand so the primaries present less area.
    for(let s=-1;s<=1;s+=2){
      const a=b.phase-s*.046*b.bank
      const push=sin(a),recovery=max(0,-push)
      const power=b.flap*spread
      const beat=power*(.192+1.032*cos(a)+.102*sin(2*a))
      const dihedral=spread*(.091+.17*(1-b.flap))+.039*shake
      const sweepBack=(.116*recovery-.119*push)*power
      pivot(wing,s*38,141,31,.054*power*push+.20*lift,s*sweepBack,s*(beat+dihedral)-.14*b.bank,
        s*fluff*2,fluff*3,0).premultiply(body)
      put(s<0?5:6,wing)
      pivot(wrist,s*153,146,11,.36*push*power,
        s*(.047+recovery*.57)*power,s*(.435*push-.39*recovery)*power)
      put(s<0?11:12,wrist.premultiply(wing))
    }
    legPose(put,b)
    const i=row+156
    values[i]=spread;values[i+1]=clamp*ground*ground
    values[i+2]=min(1,spread*(1-.66*fly)+.12*preen+.36*fly*Math.abs(b.bank))
    values[i+3]=fluff+.56*coo
  }
  return {map,set}
}

const vertex=`
attribute vec4 poseKey,opened,individual;
attribute vec3 openNormal;
uniform highp sampler2D pigeonRig;
varying vec4 plumageInfo;
varying vec3 vaneCoord;
mat4 birdBone(float part){
  int row=int(individual.x);
  int base=int(part)*3;
  return transpose(mat4(texelFetch(pigeonRig,ivec2(base,row),0),
    texelFetch(pigeonRig,ivec2(base+1,row),0),texelFetch(pigeonRig,ivec2(base+2,row),0),vec4(0.,0.,0.,1.)));
}
`
const rig=`
  vec4 pose=texelFetch(pigeonRig,ivec2(39,int(individual.x)),0);
  float joint=poseKey.x;
  bool wing=joint==5.||joint==6.;
  float deploy=wing?pose.x:joint==3.?pose.z:joint>=7.?pose.y:0.;
  vec3 rest=mix(position,opened.xyz,deploy);
  mat4 bone=birdBone(joint);
  if(wing&&opened.w>.001){
    float delay=opened.w*deploy;
    bone=bone*(1.-delay)+birdBone(joint+6.)*delay;
  }else if(poseKey.z>0.)bone=bone*(1.-poseKey.z)+birdBone(poseKey.y)*poseKey.z;
  vec3 source=normalize(mix(normal,openNormal,deploy)+vec3(1.e-7));
  if(poseKey.w<3.)rest+=source*pose.w*(.52+min(1.,uv.y)*1.62);
  vec3 objectNormal=normalize(mat3(bone)*source);
  vec3 plume=(bone*vec4(rest,1.)).xyz*.001;
  vaneCoord=vec3(uv,position.y);
  plumageInfo=vec4(poseKey.w,individual.yzw);
`

// The transverse ridges change the local normal on each vane. On neck
// feathers the apparent hue changes both with half angle and barb slope.
const fragment=`
uniform sampler2D barb;
varying vec4 plumageInfo;
varying vec3 vaneCoord;
`
const plumage=`
float layer=plumageInfo.x;
vec2 coords=vaneCoord.xy;
vec3 feather=texture2D(barb,coords,-.55).rgb;
vec3 view=normalize(vViewPosition);
if(layer<5.5){
  float along=feather.r;
  float pigment=plumageInfo.y;
  float pale=plumageInfo.z;
  vec3 tangent=normalize(cross(normal,vec3(.201,1.,.147))+vec3(1.e-6));
  vec3 across=cross(tangent,normal);
  normal=normalize(normal+(tangent*(feather.g-.5)+across*(feather.b-.5))*.62);
  float angle=clamp(dot(normal,view),0.,1.);
  float fringe=1.-smoothstep(.05,.68,angle);
  float detail=clamp(-.17+2.07*along,.36,1.83);
  diffuseColor.rgb*=detail*pigment*vec3(1.12+plumageInfo.w*.13,1.,.85-plumageInfo.w*.091);
  if(layer>3.5){
    // Blue bar, silver and dark check birds share a common silhouette.
    float mask=smoothstep(.058,.181,diffuseColor.g);
    float check=smoothstep(.16,.53,abs(coords.x-.5))*smoothstep(.37,.92,coords.y);
    diffuseColor.rgb*=1.+mask*(pale-.49)*.64;
    if(pale<.31)diffuseColor.rgb*=1.-.78*check*mask;
  }else{
    float height=vaneCoord.z+8.*(along-.5)+3.*sin(coords.x*6.28);
    float nape=smoothstep(118.,150.,height)*(1.-smoothstep(170.,193.,height));
    float angleShift=angle*.94+.27*plumageInfo.w+.11*along;
    float green=smoothstep(143.,170.,height+29.*(angleShift-.51));
    float intensity=.56+.44*sin(angleShift*5.68+.11*height);
    vec3 structural=mix(vec3(.086,.006,.065),vec3(.003,.096,.043),green);
    diffuseColor.rgb+=nape*structural*(.28+.83*intensity)*detail;
  }
  diffuseColor.rgb+=fringe*vec3(.029,.028,.026);
  roughnessFactor=.82-.21*float(layer==2.);
}else if(layer<6.5){
  roughnessFactor=.116;
}else if(layer<7.5)roughnessFactor=.41;
else{
  diffuseColor.rgb*=.66+.68*feather.r;
  roughnessFactor=.68;
}
`

export function pigeonMaterial(map,loader=new T.TextureLoader()){
  const texture=loader.load('assets/pigeon_vane.webp')
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=3
  const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83})
  material.barb=texture
  material.defines.TT_ANIMAL=1
  material.defines.TT_PIGEON=1
  material.onBeforeCompile=shader=>{
    shader.uniforms.pigeonRig={value:map}
    shader.uniforms.barb={value:material.barb}
    shader.vertexShader=vertex+shader.vertexShader
      .replace('#include <beginnormal_vertex>',rig)
      .replace('#include <begin_vertex>','vec3 transformed=plume;')
    shader.fragmentShader=fragment+shader.fragmentShader
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+plumage)
  }
  return material
}
