// World-space light lists. Keep every receiver's support, including cells
// seen only by a reflection or by the station camera. Membership is fixed
// at construction. The only moving emitters are on the flexible lines.
import {Color,Vector3,Vector4} from 'three'
import {shape,mask} from './fixture-mask.js'
// Bounds include the entire support of the lamps, from the submerged
// foundations to five metres clear of the highest rooftop light string.
const nx=26,ny=18,nz=72,count=nx*ny*nz
const scale=512
export const tile=96,columns=13
export function liveFixtures(k){
  const sources=k.lights.concat(k.accents)
  // Each driver holds the displacement in metres and linear power.
  const drivers=Array.from({length:18},()=>new Vector4(0,0,0,1))
  const pulses=[],wires=[]
  const records=sources.map((l,id)=>{
    const {pos:p,distance:r,intensity:w,control}=l
    let wire=false
    for(let i=0;i<k.halos.length&&!wire;i+=6){
      const a=k.halos
      wire=a[i+5]&&Math.abs(a[i]-p.x)+Math.abs(a[i+1]-p.y)+Math.abs(a[i+2]-p.z)<.01
    }
    let driver=control==='lights'?1:control==='cooker'?5:0
    if(control==='fire'||l===k.hearthLamp||l===k.tableLamp){
      driver=1+pulses.push({l,base:w})
    }else if(wire)driver=5+wires.push({l,origin:p.clone(),offset:drivers[6+wires.length]})
    return {p:p.clone(),r,span:Math.max(r,Math.round(r*32)/32)+.004+(wire?.27:0),id,driver,c:new Color(l.color).multiplyScalar(w)}
  })
  if(pulses.length!==3||wires.length>12||records.length>255)throw Error('Fixture palette capacity')
  const glints=[]
  for(let i=0;i<k.halos.length;i+=6){
    const a=k.halos,p=new Vector3(a[i],a[i+1],a[i+2])
    // Nothing below the mill roof can reflect in outdoor rain or
    // puddles. Exclude the shaded shop interiors for the same reason.
    if((p.z>19.25&&p.y<17.45)||(Math.abs(p.x)>10.1&&p.y<5))continue
    const driver=a[i+5]?2:p.z>19.25?1:0
    glints.push({p,span:5.53,driver,intensity:a[i+4]})
  }
  function update(t,wind){
    drivers[1].w=+k.refuge.lights
    drivers[5].w=k.refuge.cooker?1:0
    for(let i=0;i<pulses.length;i++){
      const {l,base}=pulses[i]
      drivers[i+2].w=l.intensity/base*(l.control==='fire'?Number(k.refuge.fire):1)
    }
    for(const {l,origin:p,offset} of wires){
      offset.set(l.pos.x-p.x,l.pos.y-p.y,l.pos.z-p.z,1)
      if(offset.x===0&&offset.y===0&&offset.z===0){
        const a=1-Math.min(1,p.x*p.x/97.0225)
        offset.set(0,a*.012*Math.cos(t*1.19+p.z*.27),a*(.025+.08*wind)*Math.sin(t*1.26+p.z*.54+p.x*.137),1)
      }
    }
  }
  return {records,glints,drivers,update}
}

// This iteration order is shared with tools/bake-reach.mjs. Only reject
// cells where even the most optimistic depth sample cannot admit light.
export const pitch=1
const factor=2/pitch,bankSize=count*factor**3
export function footprint(records){
  return [pitch,nx,ny,nz,tile,columns,...records.map(l=>[...l.p.toArray(),l.span,l.r,l.driver].join(','))].join('/')
}
export function visitCells(l,step,emit){
  // The translation into grid coordinates can round an exact tangent
  // outwards. Include the boundary on both sides of the plane.
  const {p}=l,r=l.span+1e-9,x=p.x+26,y=p.y+6,z=p.z+104
  const w=nx*2/step,h=ny*2/step,d=nz*2/step
  for(let k=Math.max(0,Math.floor((z-r)/step));k<d&&step*k<=z+r;k++){
    const dz=Math.max(0,Math.abs(step*(k+.5)-z)-step*.5)
    for(let j=Math.max(0,Math.floor((y-r)/step));j<h&&step*j<=y+r;j++){
      const dy=Math.max(0,Math.abs(step*(j+.5)-y)-step*.5)
      for(let i=Math.max(0,Math.floor((x-r)/step));i<w&&step*i<=x+r;i++){
        const dx=Math.max(0,Math.abs(step*(i+.5)-x)-step*.5)
        if(dx*dx+dy*dy+dz*dz<=r*r)emit(i+w*(j+h*k))
      }
    }
  }
}

// Append both tables to the resident RGBA8 contact sheet. Each header
// stores a run offset (24 bits) and length. Record positions are fixed
// point, in the SAME world frame on either side of a cell boundary.
export function fixtureTable({records,glints}){
  const reach=shape===footprint(records)?atob(mask):null
  const lists=new Map()
  let bit=0
  function append(cell,id){
    lists.set(cell,(lists.get(cell)||'')+String.fromCharCode(id))
  }
  for(const l of records)visitCells(l,pitch,cell=>{
    if(!reach||(reach.charCodeAt(bit>>3)&(1<<(bit&7))))append(cell,l.id)
    bit++
  })
  glints.forEach((l,i)=>visitCells(l,2,cell=>append(bankSize+cell,i)))

  // Neighbours often have exactly the same ordered lights. Point them
  // at one run so the extra spatial precision fits in the resident map.
  const runs=[new Map(),new Map()]
  let size=bankSize+count
  for(const [cell,ids] of lists){
    const bank=+(cell>=bankSize)
    if(runs[bank].has(ids))continue
    runs[bank].set(ids,size)
    size+=ids.length*(bank?2:3)
  }
  const bytes=new Uint8Array(4*size)
  for(const [cell,ids] of lists){
    const start=runs[+(cell>=bankSize)].get(ids)
    bytes[4*cell]=start;bytes[4*cell+1]=start>>8;bytes[4*cell+2]=start>>16;bytes[4*cell+3]=ids.length
  }
  for(const bank of [0,1]){
    const sources=bank?glints:records
    for(const [ids,first] of runs[bank]){
      for(let i=0;i<ids.length;i++){
        const l=sources[ids.charCodeAt(i)],{p}=l
        const start=4*(first+i*(bank?2:3))
        const u=Math.round((p.x+26)*scale),v=Math.round((p.y+6)*scale),w=Math.round((p.z+104)*256)
        bytes[start]=u>>8;bytes[start+1]=v>>8;bytes[start+2]=w>>8
        bytes[start+3]=bank?Math.round(l.intensity*255):Math.round(l.r*32)
        bytes[start+4]=u;bytes[start+5]=v;bytes[start+6]=w;bytes[start+7]=l.driver
        if(bank)continue
        bytes[start+8]=Math.round(Math.sqrt(l.c.r)*63)
        bytes[start+9]=Math.round(Math.sqrt(l.c.g)*63)
        bytes[start+10]=Math.round(Math.sqrt(l.c.b)*63)
        bytes[start+11]=l.id
      }
    }
  }
  return bytes
}

export const fixtureLookup=`
uniform highp sampler2D contactAtlas;
vec4 lampWord(int i){
  return round(texelFetch(contactAtlas,ivec2(i&511,1152+(i>>9)),0)*255.);
}
ivec2 lampRun(vec3 p,int bank){
  ivec3 dim=ivec3(${nx},${ny},${nz})*(bank==0?${factor}:1);
  ivec3 v=ivec3(floor((p+vec3(26.,6.,104.))*(bank==0?${(1/pitch).toFixed(1)}:.5)));
  if(any(lessThan(v,ivec3(0)))||any(greaterThanEqual(v,dim)))return ivec2(0);
  vec4 head=lampWord(bank+v.x+dim.x*(v.y+dim.y*v.z));
  return ivec2(dot(head.xyz,vec3(1.,256.,65536.)),head.w);
}
vec3 bulbPosition(vec3 hi,vec3 lo){
  return (hi*256.+lo)*vec3(1./512.,1./512.,1./256.)-vec3(26.,6.,104.);
}
`

export const glintLookup=fixtureLookup+`
ivec2 glintRun(vec3 p){return lampRun(p,${bankSize});}
vec4 filament(int i,float sec,float wind,float circuit){
  vec4 hi=lampWord(i),lo=lampWord(i+1);
  vec3 p=bulbPosition(hi.xyz,lo.xyz);
  if(lo.w>1.5){
    float a=max(0.,1.-p.x*p.x/97.0225);
    p.y+=cos(sec*1.19+p.z*.27)*a*.012;
    p.z+=sin(sec*1.26+p.z*.54+p.x*.137)*a*(.025+wind*.08);
  }
  return vec4(p,hi.w/255.*(lo.w==1.?circuit:1.));
}
`

export const localShadows=`
uniform highp sampler2D ttLampDepth;
uniform vec4 ttDriver[18];
// Each stationary source owns an octahedral depth tile. Compare in
// metres with a receiver slope allowance. Clamp within the tile even
// on upward rays crossing an octahedron fold.
float lampShadow(vec3 path,float id,float radius,float d,float cosine){
  vec3 n=path/max(.001,dot(abs(path),vec3(1.)));
  vec2 uv=n.y>0.?(1.-abs(n.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xz)):n.xz;
  float row=floor(id*(1./${columns}.));
  vec2 base=vec2(id-row*${columns}.,row)*${tile}.;
  vec2 at=clamp((uv*.5+.5)*${tile}.,.5,${tile}.-.5);
  // Compare before filtering. Blending *depth* between a shelf and
  // the far wall invents a solid blocker in mid-air and a sawtooth edge.
  // All four texels lie in the old bilinear footprint, so the offline
  // reach mask is still conservative. No new atlas or shadow pass.
  // On the last row or column start one texel earlier with weight
  // one. Constant offsets keep this a single, contiguous 2x2 footprint.
  vec2 grid=at-.5;
  vec2 anchor=min(floor(grid),vec2(${tile-2}.));
  vec2 w=grid-anchor;
  ivec2 i=ivec2(base+anchor);
  vec4 taps=vec4(texelFetch(ttLampDepth,i,0).r,
                 texelFetchOffset(ttLampDepth,i,0,ivec2(1,0)).r,
                 texelFetchOffset(ttLampDepth,i,0,ivec2(0,1)).r,
                 texelFetchOffset(ttLampDepth,i,0,ivec2(1,1)).r);
  // Factor the one slope-dependent reciprocal out of four comparisons.
  float width=.033+d*(.051-.033*cosine);
  float scale=1./(1.71*width);
  vec4 t=clamp(taps*(radius*scale)+(2.*width-d)*scale,0.,1.);
  vec4 lit=t*t*(3.-2.*t);
  vec2 rows=mix(lit.xz,lit.yw,w.x);
  return mix(rows.x,rows.y,w.y);
}
`

// Three's direct term retains the normal map, material BRDF, skin and
// rain response. Only the specular microfacet detail is simplified at
// range. Diffuse irradiance and occlusion do not depend on the observer.
export const localDirect=`
  ivec2 lamps=lampRun(worldPt,0);
  if(lamps.y>0){
    vec3 flux=vec3(0.);
    float coarse=smoothstep(11.,27.,ttRange)*smoothstep(.58,.87,material.roughness);
    for(int i=0;i<lamps.y;i++){
      int at=lamps.x+3*i;
      vec4 hi=lampWord(at),lo=lampWord(at+1);
      vec4 drive=ttDriver[int(lo.w)];
      vec3 delta=bulbPosition(hi.xyz,lo.xyz)+drive.xyz-worldPt;
      float r=hi.w*(1./32.);
      float d2=dot(delta,delta);
      float nl=dot(nWorld,delta);
      if(d2>=r*r||nl<=0.||drive.w<=0.)continue;
      float inv=inversesqrt(max(.000001,d2)),d=d2*inv;
      vec4 rgb=lampWord(at+2);
      float visible=lampShadow(-delta,rgb.w,r,d,nl*inv);
      if(visible<=0.)continue;
      float t=d2/(r*r);
      vec3 color=rgb.xyz*(1./63.);
      vec3 lightFlux=color*color*(drive.w*visible*pow2(1.-t*t)*nl*inv/max(.029,d2));
      flux+=lightFlux;
      // Preserve sharp wet and metallic highlights at every distance.
      vec3 brdf=material.specularColor*.225;
      if(coarse<1.)brdf=mix(BRDF_GGX(delta*inv,localView,nWorld,material),brdf,coarse);
      reflectedLight.directSpecular+=lightFlux*brdf;
    }
    reflectedLight.directDiffuse+=flux*BRDF_Lambert(material.diffuseColor);
  }
`

// The source field, visibility and sky probes stay resident. Compile the
// indoor material variants into the same linear target used for play.
// Give each still-cold receiver map one upload, in approach order. The
// queue never decides whether a light is allowed to illuminate a room.
export function prepareReceivers(k,renderer,actors){
  const seen=new Set(),jobs=[],predicted=new Vector3(),last=new Vector3()
  const forward=new Vector3(),motion=new Vector3(),offset=new Vector3()
  for(const section of k.sections){
    if(!/^(Inside |Gallery |House |Refuge )/.test(section.name))continue
    const {bounds}=section.userData
    const textures=new Set()
    for(const mesh of section.children){
      const m=mesh.material
      if(!m?.isMeshStandardMaterial)continue
      if(!seen.has(m)){
        seen.add(m)
        if(!renderer.properties.get(m).currentProgram)actors.children.push(mesh)
      }
      // The apartment's irradiance UVs are required even through the glass.
      if(m.flatSheet&&!renderer.properties.get(m.flatSheet).__webglTexture)renderer.initTexture(m.flatSheet)
      for(const map of [m.map,m.normalMap,m.roughnessMap,m.wearMap]){
        if(map?.isTexture&&map.onUpdate&&!map.isRenderTargetTexture&&
           map.image?.width&&!renderer.properties.get(map).__webglTexture)textures.add(map)
      }
    }
    if(textures.size)jobs.push({bounds,maps:[...textures]})
  }
  // Exterior metalwork, wildlife and animated props can enter through
  // open doors or appear in a mirror. Share their existing program keys.
  k.scene.traverse(mesh=>{
    const m=mesh.material
    if(!m?.isMeshStandardMaterial||seen.has(m))return
    seen.add(m)
    if(!renderer.properties.get(m).currentProgram)actors.children.push(mesh)
  })
  let first=true
  return function prefetch(eye,camera,dt,heavy){
    if(!jobs.length||dt<=0)return
    if(!first&&last.distanceToSquared(eye)<1&&dt>.001){
      offset.subVectors(eye,last).multiplyScalar(1/dt)
      motion.lerp(offset,1-Math.exp(-dt*7))
    }else motion.setScalar(0)
    first=false
    last.copy(eye)
    if(heavy)return
    predicted.copy(eye).addScaledVector(motion.clampLength(0,7),1.8)
    camera.getWorldDirection(forward)
    let best=32,index=-1
    for(let i=0;i<jobs.length;i++){
      const b=jobs[i].bounds
      b.clampPoint(predicted,offset).sub(predicted)
      const d=offset.length()
      // A close window behind the player stays ready for a sudden turn.
      const cost=d-.46*offset.dot(forward)
      if(cost<best){best=cost;index=i}
    }
    if(index<0)return
    const job=jobs[index],map=job.maps.pop()
    if(!job.maps.length)jobs.splice(index,1)
    if(!renderer.properties.get(map).__webglTexture)renderer.initTexture(map)
  }
}
