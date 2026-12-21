import * as T from 'three'

// One depth-tested, instanced draw. Expand each arc in the current camera's
// image plane so its narrow core survives both FXAA and the small canal mirror.
const vertex=`
attribute vec4 arcA, arcB;
attribute float fork;
uniform vec2 screenSize;
uniform float age;
varying vec2 local;
varying vec3 strand;
void main(){
  vec4 a=projectionMatrix*viewMatrix*vec4(arcA.xyz,1.);
  vec4 b=projectionMatrix*viewMatrix*vec4(arcB.xyz,1.);
  if(min(a.w,b.w)<.1){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 edge=(b.xy/b.w-a.xy/a.w)*screenSize*.5;
  float len=max(.001,length(edge));
  vec2 dir=edge/len;
  float depth=(a.w+b.w)*.5;
  float radius=clamp(.124*screenSize.y*projectionMatrix[1][1]/depth,.38,2.6);
  float size=mix(arcA.w,arcB.w,position.x);
  float pad=1.+radius*(2.+5.8*size);
  local=vec2(position.x*(len+2.*pad)-pad,position.y*pad);
  vec4 clip=mix(a,b,position.x);
  vec2 shift=dir*(position.x*2.-1.)+vec2(-dir.y,dir.x)*position.y;
  clip.xy+=shift*pad*clip.w*2./screenSize;
  gl_Position=clip;
  // Side channels extinguish sooner than the return stroke. Dissolve
  // the upper end of the bolt into the cloud deck.
  float h=mix(arcA.y,arcB.y,position.x);
  float air=exp(-.0017*depth)*(1.-smoothstep(75.,105.,h));
  strand=vec3(len,radius*size,air*size*exp(-age*fork*4.3));
}`
const fragment=`
uniform float intensity;
varying vec2 local;
varying vec3 strand;
void main(){
  float dist=local.x-clamp(local.x,0.,strand.x);
  float d2=dot(vec2(dist,local.y),vec2(dist,local.y));
  float w2=strand.y*strand.y;
  float core=exp(-d2/(.24+.79*w2));
  float halo=exp(-d2/(.74+6.2*w2));
  float scatter=exp(-d2/(1.2+21.*w2));
  // Normalise the extended glow for short adjacent segments.
  float section=strand.x/(strand.x+3.8*strand.y+.18);
  vec3 light=vec3(6.1,6.76,8.2)*core
    +vec3(.764,1.04,2.11)*section*(halo+.22*scatter);
  gl_FragColor=vec4(light*strand.z*intensity,1.);
}`

// Subdivision creates a hierarchy of bends in three dimensions. Side
// discharges grow from actual vertices and taper along their entire path.
function trace(target,w){
  let seed=(w.strike+45)*7523|0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const jitter=()=>rand()*2-1
  const {x,y,z}=w.bolt,dist=Math.max(1,Math.hypot(x,z))
  const east=-z/dist,north=x/dist
  let cursor=0
  function put(a,r){
    target[cursor++]=x+a[0]*east+a[2]*north
    target[cursor++]=y+a[1]
    target[cursor++]=z+a[0]*north-a[2]*east
    target[cursor++]=r
  }
  function limb(a,b,ra,rb,depth,order){
    if(depth===0){
      put(a,ra);put(b,rb);target[cursor++]=order
      return
    }
    const scale=Math.hypot(b[0]-a[0],b[1]-a[1])*.23
    const m=[(a[0]+b[0])*.5+jitter()*scale,(a[1]+b[1])*.5+jitter()*.48*scale,
      (a[2]+b[2])*.5+jitter()*.89*scale]
    const rm=.5*(ra+rb)*(.92+.16*rand())
    limb(a,m,ra,rm,depth-1,order)
    limb(m,b,rm,rb,depth-1,order)
    if(depth===3&&order<2&&m[1]>17&&rand()<(order?.41:.66)){
      const size=(.33+.54*rand())*scale*6.2
      const lateral=(rand()>.5?1:-1)*size
      const end=[m[0]+lateral,m[1]-size*rand(),m[2]+size*jitter()]
      limb(m,end,.39*rm,.018,3,order+1)
    }
  }
  const hero=Math.abs(x)<7&&z< -180
  const trunk=[[0,0,0]]
  let offset=0
  for(let i=1;i<=9;i++){
    // The first cell crosses in front of the skyline, opening to the left
    // of the spire before shearing back towards the centre of the storm.
    offset=hero?[0,-2,1,-4,-5,-12,-8,-14,0,9][i]:offset+9*jitter()
    trunk.push([offset+1.6*jitter(),i*11.7+1.44*jitter(),jitter()*5.5])
    limb(trunk[i-1],trunk[i],.91+rand()*.14,.92+rand()*.13,4,0)
  }
  for(let j=0;j<5;j++){
    const start=trunk[j+4]
    const size=10+rand()*19,sign=(j%2?1:-1)
    const bend=[start[0]+sign*size*.49,start[1]-size*.32,start[2]+jitter()*6]
    const end=[start[0]+sign*size*.87,bend[1]-size*(.31+.54*rand()),bend[2]+jitter()*7]
    limb(start,bend,.48,.28,4,1)
    limb(bend,end,.28,.025,4,1)
  }
  return cursor/9
}

export function lightning(k,camera){
  const viewport=new T.Vector4(),geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,0,1,0,1,1,0],3))
  geometry.setIndex([0,1,2,2,1,3])
  // 304 primary segments plus at most 448 offshoot segments.
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(768*9),9)
  buffer.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('arcA',new T.InterleavedBufferAttribute(buffer,4,0))
  geometry.setAttribute('arcB',new T.InterleavedBufferAttribute(buffer,4,4))
  geometry.setAttribute('fork',new T.InterleavedBufferAttribute(buffer,1,8))
  geometry.instanceCount=0
  const uniforms={screenSize:{value:new T.Vector2()},intensity:{value:0},age:{value:0}}
  const bolt=new T.Mesh(geometry,new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false
  }))
  bolt.name='Lightning channels'
  bolt.frustumCulled=false
  bolt.renderOrder=-9
  bolt.onBeforeRender=renderer=>{
    renderer.getCurrentViewport(viewport)
    uniforms.screenSize.value.set(viewport.z,viewport.w)
  }
  k.scene.add(bolt)
  let last=-1,warm=true
  return function update(t,dt,q){
    const w=k.weather
    const lit=w.flash>.003&&w.age>=0&&w.age<1.5
    // Compile at scene start with no instances. Later clear frames skip
    // both the geometry upload and the draw, even in the mirror camera.
    bolt.visible=warm||lit
    warm=false
    if(!lit)return
    if(last!==w.strike){
      last=w.strike
      geometry.instanceCount=trace(buffer.array,w)
      buffer.needsUpdate=true
    }
    uniforms.age.value=w.age
    uniforms.intensity.value=(w.reduced?.19:1)*w.flash
  }
}
