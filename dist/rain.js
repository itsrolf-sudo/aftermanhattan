import {glintLookup} from './fixtures.js'
import * as T from 'three'
import {canalDrop,waveFunction} from './water.js'

// A moving shutter projects each terminal velocity through the camera. The
// three nested volumes wrap in world space, never on screen. The first 36²
// paths instead terminate on the exact animated cells in the canal shader.
const vertex=waveFunction+canalDrop+glintLookup+`
uniform sampler2D skyline;
uniform float strength,shutterPixel,density,flash,overcast;
uniform vec2 drift,breeze;
uniform vec3 viewerSpeed,incidentRay,beamColour,skyFill;
uniform float circuit;
attribute vec4 rainSeed,variation;
varying vec4 colour;
varying vec2 coord;
varying vec3 splash;
float roof(vec2 p){
  vec2 uv=(p+vec2(32.,108.))/vec2(64.,144.);
  return texture2D(skyline,uv).r;
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  coord=position.xy;
  splash=vec3(-1.,0.,0.);
  float r=variation.x,s=variation.y;
  float speed=5.5+3.9*r;
  float age=-1.,level=0.,fade=1.;
  vec3 velocity=vec3(breeze.x,-speed,breeze.y);
  vec3 p;
  bool ripple=rainSeed.w<0.;
  if(ripple){
    vec2 id=floor(cameraPosition.xz/.74)+rainSeed.xy;
    vec4 hit=dropCell(id,sec+.49,strength);
    vec2 impact=.74*(id+hit.xy);
    float d=length(cameraPosition.xz-impact);
    age=hit.z*.825-.49;
    if(hit.w<.01||age>.125||d>13.1||abs(impact.x)>10.1||cameraPosition.y>10.)return;
    level=roof(impact);
    if(level>.05)return;
    level=field(impact).x;
    fade=hit.w*(1.-smoothstep(9.,13.1,d))*smoothstep(-.49,-.33,age);
    p=vec3(impact.x,level,impact.y)+velocity*min(age,0.);
    if(roof(p.xz)>max(.05,p.y))return;
  }else{
    // Integrate lateral drift separately from noise so gusts accelerate
    // existing drops smoothly. Smaller, slower droplets follow the air more.
    float span=rainSeed.w;
    float drag=1.19-.39*r;
    float phase=6.2832*s+sec*(1.54+variation.z);
    vec2 curl=.105*vec2(sin(phase),cos(phase*1.23));
    vec2 lateral=drift*drag+curl;
    velocity.xz=velocity.xz*drag+.216*vec2(cos(phase),-sin(phase*1.23));
    vec3 travel=vec3(lateral.x,-sec*speed,lateral.y);
    vec3 offset=span*(fract(rainSeed.xyz+(travel-cameraPosition)/span+.5)-.5);
    p=cameraPosition+offset;
    float d=length(offset);
    if(d>span*.5)return;
    fade=1.-smoothstep(.364,.5,d/span);
    fade*=smoothstep(-.052,.024,density-variation.w);
    if(span>20.)fade*=smoothstep(2.1,5.,d);
    if(span>40.)fade*=smoothstep(8.,12.,d);
    level=roof(p.xz);
    age=(level-p.y)/speed;
    if(age>=0.){
      if(age>.113||level<.05||d>12.)return;
      p.xz-=velocity.xz*age;
      if(abs(roof(p.xz)-level)>.06)return;
      p.y=level;
    }
  }
  vec3 view=(viewMatrix*vec4(p,1.)).xyz;
  float depth=-view.z;
  if(depth<.33||fade<.001)return;
  vec4 projected=projectionMatrix*vec4(view,1.);
  if(any(greaterThan(abs(projected.xy),vec2(depth+.85))))return;
  fade*=smoothstep(.33,1.1,depth);
  float pixel=depth*shutterPixel/projectionMatrix[1][1];
  vec3 ray=normalize(p-cameraPosition);
  float forward=max(0.,dot(ray,incidentRay));
  float silver=forward*forward*forward*forward;
  float sheet=.84+.16*sin(.499*p.x+.313*p.z+sec*.96+.26*sin(p.z));
  // A little of the warm, local filament light enters backlit spray.
  float tungsten=0.;
  ivec2 ids=glintRun(p);
  for(int j=0;j<ids.y;j++){
    vec4 bulb=filament(ids.x+2*j,sec,wind,circuit);
    vec3 u=p-bulb.xyz;
    tungsten+=2.*bulb.w*max(0.,1.-.31*dot(u,u));
  }
  vec3 light=vec3(.52,.666,.814)*skyFill*(.86-.16*overcast)+
    (.33+.51*(1.-overcast))*silver*beamColour*vec3(1.,1.15,1.35)+
    tungsten*vec3(1.84,.704,.125)+flash*vec3(1.05,1.24,1.54);
  if(age<0.){
    vec3 path=mat3(viewMatrix)*(velocity-viewerSpeed);
    float exposure=.014+.014*variation.z;
    vec2 flow=path.xy*depth+view.xy*path.z;
    vec2 ortho=vec2(-flow.y,flow.x)*inversesqrt(.00001+dot(flow,flow));
    float blur=1.-smoothstep(.7,2.4,depth);
    float radius=.0011+.0022*r+.003*blur;
    float width=radius+pixel*(1.58+.39*s+.68*blur);
    view+=path*(position.y-1.)*.5*exposure;
    view.xy+=ortho*width*position.x;
    float sparkle=.74+.56*variation.z;
    float weight=fade*sheet*smoothstep(0.,.08,strength)*mix(.66,1.,smoothstep(0.,.36,strength));
    weight*=(.103+.287*r*r)*sparkle*(1.-.71*smoothstep(4.,25.,depth))*(1.-.44*blur);
    colour=vec4(light,weight);
  }else{
    // An impact fans out into a low crown plus individual ballistic beads.
    // Only the geometry immediately behind a contacting drop is repurposed.
    float life=age/.113;
    float size=.056+.041*variation.z;
    float ballistic=4.*life*(1.-life);
    float lift=(.012+.027*r)*ballistic;
    float spread=size*(.214+.797*life);
    view.xy+=vec2(position.x*(spread+pixel),position.y*(size*.53+pixel)+lift*.53);
    splash=vec3(life,r,s);
    colour=vec4(light+vec3(.21),fade*(.36+.23*r)*(1.-life));
  }
  gl_Position=projectionMatrix*vec4(view,1.);
}
`
const fragment=`
varying vec4 colour;
varying vec2 coord;
varying vec3 splash;
void main(){
  float x=coord.x,y=coord.y,alpha;
  if(splash.x<0.){
    float end=1.-smoothstep(.31,1.,abs(y));
    float band=max(0.,1.-x*x);
    alpha=band*band*band*end*(.8+.19*y);
  }else{
    float t=splash.x,arc=t*(1.-t)*4.;
    float v=3.5*x+splash.y;
    float k=fract((floor(v)+splash.z)*.463);
    float bead=y-(.29+.24*k)*arc;
    vec2 d=vec2(fract(v)-.5,bead);
    float drops=max(0.,1.-dot(d,d)*13.);
    float plume=max(0.,1.-5.*abs(y-(x*x-.4)*.48*arc));
    alpha=(drops+plume*(1.-t))*(1.-smoothstep(.58,1.,abs(x)));
  }
  gl_FragColor=vec4(colour.rgb,colour.a*alpha);
}
`

export function rain(k,camera){
  let seed=528197
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const maximum=15200,grid=36*36
  // One upload for both views. The low view includes the first 36²
  // canal impacts. Above ten metres the shader always rejects those
  // instances. Start both attributes at the first airborne drop instead.
  // This changes neither the seed sequence nor the alpha blend order.
  const rows=new Float32Array((grid+maximum)*8)
  for(let i=0,j=0;i<grid+maximum;i++){
    const layer=random()
    if(i<grid){
      rows[j++]=i%36-18;rows[j++]=Math.floor(i/36)-18
      rows[j++]=0;rows[j++]=-1
    }else{
      rows[j++]=random();rows[j++]=random();rows[j++]=random()
      rows[j++]=layer<.163?12:layer<.592?31:66
    }
    rows[j++]=random();rows[j++]=random();rows[j++]=random()
    rows[j++]=Math.max(0,i-grid)/maximum
  }
  const field=new T.InstancedInterleavedBuffer(rows,8)
  const quad=new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)
  const index=new T.Uint16BufferAttribute([0,1,2,0,2,3],1)
  function view(first){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',quad)
    g.setIndex(index)
    g.setAttribute('rainSeed',new T.InterleavedBufferAttribute(field,4,8*first))
    g.setAttribute('variation',new T.InterleavedBufferAttribute(field,4,8*first+4))
    return g
  }
  const geo=view(0),upper=view(grid)
  const u={skyline:{value:k.weather.cover},sec:{value:0},wind:{value:0},
    drift:{value:new T.Vector2()},breeze:{value:new T.Vector2()},
    density:{value:0},strength:{value:0},overcast:{value:0},flash:{value:0},
    incidentRay:{value:k.keyRay},beamColour:{value:k.beamColour},skyFill:{value:k.skyFill},
    shutterPixel:{value:.002},viewerSpeed:{value:new T.Vector3()},contactAtlas:k.lampGrid,circuit:{value:1}}
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,
    depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Rain and rebound spray'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  mesh.layers.set(1)
  const viewport=new T.Vector4()
  mesh.onBeforeRender=renderer=>{
    renderer.getCurrentViewport(viewport)
    u.shutterPixel.value=2/Math.max(viewport.w,1)
  }
  k.scene.add(mesh)
  k.rainMesh=mesh
  const old=new T.Vector3(),motion=new T.Vector3()
  let last=-1
  return function update(t,dt,q){
    const {rain,storm,flash,wind}=k.weather
    mesh.visible=rain>.006
    if(!mesh.visible){last=-1;return}
    const cut=last<0||t-last>.2||dt<=0||camera.position.distanceToSquared(old)>1
    if(cut)u.viewerSpeed.value.set(0,0,0)
    else{
      motion.subVectors(camera.position,old).divideScalar(dt).clampLength(0,5)
      u.viewerSpeed.value.lerp(motion,1-Math.exp(-14*dt))
    }
    u.circuit.value=Number(k.refuge?.lights??true)
    last=t;old.copy(camera.position)
    u.sec.value=t
    u.wind.value=wind
    u.breeze.value.set(-.57,.82).multiplyScalar(wind*2.4)
    u.drift.value.addScaledVector(u.breeze.value,dt)
    u.strength.value=rain
    u.flash.value=flash
    u.overcast.value=storm
    u.density.value=Math.pow(rain,.72)*[.39,.73,1][q]
    const count=Math.ceil(maximum*Math.min(1,u.density.value+.052))
    mesh.geometry=camera.position.y>10.01?upper:geo
    upper.instanceCount=count
    geo.instanceCount=grid+count
  }
}
