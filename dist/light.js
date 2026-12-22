import {column,liquid,focalMap} from './immersion.js'
import {lightField,probeGLSL,bounceGLSL,practicalGLSL,softShadow} from './district-light.js'
import {prepareReceivers,fixtureTable,liveFixtures,localDirect,localShadows,glintLookup} from './fixtures.js'
import {contactField,contactGLSL} from './contact.js'
import {wetHelpers,wetMaterial,wetReflection,wetSetup} from './wetness.js'
import {bindWeather,stormUniforms} from './storm.js'
import {installGlass} from './glazing.js'
import {roomProbe,roomMask,interiorFinish,interiorSheen} from './room-light.js'
import {bindFlat,flatRadiance} from './flat-light.js'
import {FXAAShader} from './FXAAShader.js'
import {staticMaps} from './residency.js'
import {sunCache} from './sun-cache.js'
import * as T from 'three'
import {celestial,lightUniforms} from './celestial.js'
import {volume,weather,sky,screenPass} from './sky.js'

// A hinge, door or wind rotor with no baked tint can use the same
// program as a coloured mesh. Supply neutral UNORM8 instead of another
// complete copy of the district lighting program. Only promote small,
// plain receivers, and only if all users of the material are eligible.
function shareFinishes(scene){
  const candidates=new Map(),excluded=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m?.isMeshStandardMaterial)return
    // Flat receiver lighting already replaces the shop mirror pass.
    if(m.flatSheet&&m.defines.TT_SILVER){
      m.defines={...m.defines}
      delete m.defines.TT_SILVER
    }
    if(m.vertexColors||m.transparent||m.alphaTest||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return
    const g=o.geometry
    if(o.isInstancedMesh||o.isSkinnedMesh||!g?.attributes.position||g.attributes.color||
       g.attributes.position.count>2048||g.morphAttributes.color){
      excluded.add(m)
      return
    }
    if(!candidates.has(m))candidates.set(m,new Set())
    candidates.get(m).add(g)
  })
  for(const [m,meshes] of candidates){
    if(excluded.has(m))continue
    for(const g of meshes){
      const colors=new Uint8Array(g.attributes.position.count*3).fill(255)
      g.setAttribute('color',new T.BufferAttribute(colors,3,true))
    }
    m.vertexColors=true
  }
}

const common=`
uniform sampler2D radiance;
uniform highp sampler2D depths;
uniform vec2 pixel, lowPixel;
uniform float exposure, inside;
uniform int quality;
uniform mat4 invProj, eyeMatrix;
varying vec2 vUv;
float linearDepth(float d){
  return (.055*650.)/(650.-d*(650.-.055));
}
float rangeZ(vec2 q){
  return linearDepth(texture2D(depths,q).r);
}
vec3 positionVS(vec2 uv){
  // The volume buffer is smaller than the nearest-filtered depth texture.
  // Match its actual texel centres for both derivatives and spiral samples.
  uv=(floor(uv/pixel)+.5)*pixel;
  return vec3((uv*2.-1.)*vec2(invProj[0].x,invProj[1].y),-1.)*rangeZ(uv);
}
float noiseAtPixel(){
  uvec2 v=uvec2(gl_FragCoord.xy);
  uint state=v.x*1597334677u+v.y*3812015801u;
  state=(state^(state>>16u))*2246822519u;
  return float(state^(state>>13u))/4294967296.;

}
`
// Shadow-sampled single scattering with height-dependent mist. Keeping the
// integration in world space lets a window, a tarp or a tower block the sun.
const airFrag=weather+common+`
#include <packing>
uniform sampler2D shade;
uniform mat4 sunMatrix;
${column}
float obscurance(vec3 pos,float z,float jitter){
  vec3 grad=cross(dFdx(pos),dFdy(pos));
  vec3 normal=grad*inversesqrt(max(1.e-16,dot(grad,grad)));
  if(z>51.)return 1.;
  float occ=0.;
  // Concentrate the near spiral around contact edges on counters and
  // shelves, preserving the tap count at each graphics setting.
  float nearby=1.-smoothstep(1.5,5.5,z);
  // Keep a real-world sampling footprint as resolution changes. A
  // bottle foot needs a tighter contact patch than a building cornice.
  // Close contacts are centimetres wide. A scene-sized kernel can
  // otherwise stamp the phone silhouette across a thumb or forearm.
  float closeUp=1.-smoothstep(.26,.73,z);
  float radius=clamp((.29-.18*nearby-.078*closeUp)/(max(.32,invProj[1].y)*pixel.y*z),3.5,116.);
  vec2 dir=vec2(cos(jitter*6.28),sin(jitter*6.28));
  const mat2 rot=mat2(-.7374,.6755,-.6755,-.7374);
  float count=quality==0?6.:quality==1?10.:16.;
  for(int i=0;i<16;i++){
    if(float(i)>=count)break;
    float f=(float(i)+.45)/count;
    vec2 uv=vUv+pixel*dir*(1.24+f*f*radius);
    vec3 dp=positionVS(uv)-pos;
    float len=length(dp);
    occ+=max(0.,dot(normal,dp)/max(.0001,len)-.052)*(1.-smoothstep(.056-.04*closeUp,.54-.19*nearby-.262*closeUp,len));
    dir=rot*dir;
  }
  return clamp(1.-(3.65+.91*nearby-1.19*closeUp)*occ/count,.29,1.);
}
float shafts(vec3 origin,vec3 dir,float dist,float jitter){
  // The bodega and flat are closed on five sides. Project both endpoints to
  // the ceiling. When even the frontmost ray hits solid concrete, the
  // entire segment is in shade. Retain a margin around the lintel.
  float bank=sign(origin.x);
  float bay=bank>0.?(origin.z< -40.?56.:18.):(origin.z< -12.?18.:6.);
  float along=abs(origin.z+bay);
  // Apply the same end-point test to the opposite shopfronts. Only
  // skip a march when both ends are in the occluded half-space.
  if(abs(origin.x)>10.1&&abs(origin.x)<20.7&&along<5.7&&origin.y>1.&&origin.y<4.8){
    vec3 endPt=origin+dir*dist;
    float slope=max(0.,-bank*sunRay.x)/max(.062,sunRay.y);
    float farX=max(-bank*origin.x+(4.89-origin.y)*slope,-bank*endPt.x+max(0.,4.89-endPt.y)*slope);
    if(farX< -10.14&&bank*endPt.x<20.99&&abs(endPt.z+bay)<5.96&&endPt.y<4.92)return 0.;
  }
  // Reallocate the outdoor steps over the shorter visible path in a
  // room. Keep the same budget and taper continuously in the doorway.
  float room=inside*max(smoothstep(18.5,19.6,origin.z),
    smoothstep(9.9,11.,abs(origin.x))*(1.-smoothstep(5.7,6.,along)));
  float maxLen=min(mix(54.,13.,room),dist);
  float budget=quality==0?9.:quality==1?17.:29.;
  float steps=min(budget,ceil(3.+7.*room+maxLen*(quality==2?1.75:1.1)));
  float spacing=maxLen/steps;
  // Spend a larger fraction of the existing march on shafts near a
  // storefront. Fixed stratification keeps a stationary view quiet.
  float squeeze=inside*.74-.56*room;
  float dt=spacing*(1.-squeeze)+squeeze*spacing/steps;
  float grow=2.*spacing*squeeze/steps;
  float t=0.,lit=0.;
  vec3 base=(sunMatrix*vec4(origin,1.)).xyz;
  vec3 rate=(sunMatrix*vec4(dir,0.)).xyz;
  float phaseJitter=.5+(.72-.46*room)*(jitter-.5);
  float humidity=.96+.76*ttWet+1.82*ttFog;
  for(int i=0;i<29;i++){
    if(float(i)>=steps)break;
    float sampleT=t+dt*phaseJitter;
    float ds=dt;
    t+=dt;dt+=grow;
    vec3 v=base+rate*sampleT;
    float vis=step(v.z-.000065,unpackRGBAToDepth(texture2D(shade,v.xy)));
    float border=max(abs(v.x-.5),abs(v.y-.5));
    vec3 p=origin+dir*sampleT;
    float altitude=smoothstep(4.,21.,p.y);
    vis=mix(vis,.052+.51*altitude,smoothstep(.452,.501,border));
    if(vis<=.001)continue;
    float incident=sunOpening(p);
    // Visible crepuscular rays require both an open path to the sun
    // and suspended moisture. Suppress the veil in a clear high sky.
    float mist=1.-smoothstep(.16,10.,p.y);
    float grain=texture(air,(p*vec3(.082,.152,.082)+vec3(.069,0.,.033)*clockTime)/64.).r;
    float density=(.48+.86*mist+.67*grain)*humidity;
    density*=1.-.67*altitude;
    float enclosed=max(smoothstep(9.3,11.,abs(p.x)),smoothstep(18.9,20.8,p.z));
    density+=inside*mix(29.,21.7,room)*(1.-smoothstep(2.1,6.+3.*room,sampleT))*enclosed;
    lit+=ds*vis*(.013+.987*incident)*density/(1.+.011*sampleT);
  }
  float mu=max(dot(dir,sunRay),0.);
  float phase=.126+.33*mu*mu*mu+1.26*pow(mu,17.);
  float local=lit*.00268*mix(phase,min(phase,.41),room);
  if(dist>54.&&dir.y>-.06){
    float trace=min(min(dist,190.),(103.-origin.y)/max(.001,dir.y))-54.;
    int n=quality==0?7:quality==1?13:22;
    float stride=max(.0,trace)/float(n);
    vec3 p=origin+dir*(54.+stride*phaseJitter);
    float farBeams=0.,blocked=0.;
    for(int i=0;i<22;i++){
      if(i>=n)break;
      float opening=sunOpening(p);
      float high=smoothstep(11.,28.,p.y);
      farBeams+=opening*opening*high;
      blocked+=(1.-opening)*high;
      p+=dir*stride;
    }
    float breaks=smoothstep(.021,.42,blocked/float(n));
    float scatter=farBeams*stride*(.00024+ttCloud*(.00114+.0098*breaks))*phase;
    local+=scatter/(1.+1.51*scatter);
  }
  return local;
}
void main(){
  vec3 p=positionVS(vUv);
  float hash=noiseAtPixel();
  float ao=obscurance(p,-p.z,hash);
  vec3 dir=normalize(mat3(eyeMatrix)*p);
  if(immersion>.044){
    float beams=waterBeams(eyeMatrix[3].xyz,dir,length(p),hash);
    gl_FragColor=vec4(ao,0.,log2(1.-p.z)*.1,beams);
    return;
  }
  float light=0.;
  if(ttStorm<.86&&ttKey.x>.02)light=shafts(eyeMatrix[3].xyz,dir,length(p),hash)*(1.-smoothstep(.105,.86,ttStorm));
  // Only the slow-moving variation in the fog bank can be shared across
  // pixels. A thin tank support and the sky just behind it need separate
  // optical distances, even if the shaft pass didn't hit the support.
  float drift=.5;
  if(ttFog>.012){
    vec3 centre=eyeMatrix[3].xyz+dir*min(32.,length(p)*.43);
    drift=billow(centre*vec3(.026,.055,.026)+vec3(ttShear*.047,0.,ttShear*.023));
  }
  gl_FragColor=vec4(ao,light,log2(1.-p.z)*.1,drift);
}`
// The two bytes retain fine adaptation steps even on devices without float
// targets. Both the log-average and its history stay on the GPU.
const metering=`
uniform sampler2D meter;
float previousGain(){
  return dot(texture2D(meter,vec2(.5)).rg,vec2(1.,1./255.))+.65;
}`
const meterFrag=metering+`
uniform sampler2D radiance;
uniform vec2 adaptRate;
uniform float exposure;
void main(){
  float mean=0.,weights=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
    vec2 p=vec2(float(x),float(y));
    vec3 c=texture2D(radiance,vec2(.5)+.175*p).rgb;
    float luminance=dot(c,vec3(.2126,.7152,.0722))*exposure;
    // A single bare bulb or a bright water glint should not close the iris.
    // Bias metering a little below eye level, away from the sky.
    // Softly roll off isolated windows before averaging in log space.
    float weight=(3.-abs(p.x))*(3.-abs(p.y))*(1.-.13*p.y);
    weight/=1.+.44*max(0.,luminance-.78);
    mean+=weight*log2(clamp(luminance,.012,1.63));
    weights+=weight;
  }
  float stops=clamp((log2(.134)-mean/weights)*.17,-.39,.43);
  float old=log2(previousGain());
  float delta=stops-old;
  // Drive iris travel in exposure stops. A small dead zone keeps
  // footsteps, swinging lights and reflections from making it hunt.
  float rate=delta>0.?adaptRate.x:adaptRate.y;
  float response=mix(.20,1.,smoothstep(.006,.084,abs(delta)));
  float gain=exp2(old+delta*rate*response);
  float packedGain=(gain-.65)*255.;
  gl_FragColor=vec4(floor(packedGain)/255.,fract(packedGain),0.,1.);
}`
const postFrag=common+stormUniforms+lightUniforms+metering+`
uniform mat4 previousClip;
uniform float shutter;
${liquid}
vec3 exposedSample(float depth,float z){
  vec3 center=texture2D(radiance,vUv).rgb;
  if(shutter<=0.)return center;
  // One short symmetric exposure, reconstructed from the current depth.
  // No color history, so disocclusion can't leave a trailing ghost.
  vec2 ndc=vUv*2.-1.;
  vec4 before=previousClip*vec4(ndc,depth*2.-1.,1.);
  if(before.w<=.01)return center;
  vec2 extent=(before.xy/before.w-ndc)*(.5*shutter)/pixel;
  float r2=dot(extent,extent);
  float threshold=quality==0?.56:.13;
  if(r2<=threshold)return center;
  // Keep the central fixation region readable while peripheral
  // detail follows the full projected velocity.
  float limit=(quality==0?1.56:2.64)*min(1.,.61+.61*dot(ndc,ndc));
  vec2 offset=pixel*extent*(limit*inversesqrt(max(r2,limit*limit)));
  vec2 a=vUv+offset,b=vUv-offset;
  vec2 dz=abs(vec2(rangeZ(a),rangeZ(b))-z);
  vec2 w=1.-smoothstep(vec2(.014+.025*z),vec2(.038+.095*z),dz);
  w*=.197*smoothstep(threshold,threshold+.75,r2);
  return center*(1.-w.x-w.y)+texture2D(radiance,a).rgb*w.x+texture2D(radiance,b).rgb*w.y;
}
uniform sampler2D aerial, bright;
vec3 lighting(vec2 uv,float z){
  // Joint bilateral reconstruction prevents the sunlit sky bleeding into
  // dark railings, shop windows and other close silhouettes.
  vec2 q=uv/lowPixel-.5, f=fract(q);
  vec2 base=(floor(q)+.5)*lowPixel;
  vec4 accum=vec4(0.);
  for(int i=0;i<4;i++){
    vec2 corner=vec2(float(i%2),float(i/2));
    vec4 data=texture2D(aerial,base+corner*lowPixel);
    vec2 w=mix(1.-f,f,corner);
    float d=(data.b-z)*230.;
    float weight=(.045+w.x*w.y)/(1.+d*d);
    accum+=vec4(data.rga,1.)*weight;
  }
  return (accum.xyz+vec3(.0016,0.,.0008))/(accum.w+.0016);
}
// Integral of 1-smoothstep(0,33,h). Accumulate the mist along the actual
// ray instead of thinning it out again behind the first row of buildings.
float riverLayer(float h){
  float t=clamp(h/33.,0.,1.);
  return min(0.,h)+33.*t*(1.-t*t*(1.-.5*t));
}
vec3 film(vec3 x){
  x=max(vec3(0.),x-.0021);
  // Preserve separation at the shoulder of the response curve. A small
  // toe carries the texture of damp iron and timber through deep shade.
  vec3 f=(x*(2.39*x+.076))/(x*(2.383*x+.641)+.172);
  f+=vec3(.00142,.00169,.00192)/(1.+18.*x);
  return clamp(f,0.,1.);
}
void main(){
  float depth=texture2D(depths,vUv).r;
  float z=linearDepth(depth);
  float hash=noiseAtPixel();
  vec3 c=exposedSample(depth,z);
  vec3 light=lighting(vUv,log2(1.+z)*.1);
  c*=light.x;
  c+=ttKey*light.y;
  // The sky dome already has its own atmospheric extinction. Distinguish
  // it by clear depth, never by a cutoff inside the inhabited skyline.
  vec3 ray=mat3(eyeMatrix)*vec3((2.*vUv-1.)*vec2(invProj[0].x,invProj[1].y),-1.);
  if(immersion<=.044&&ttFog>.012&&depth<1.){
    float dist=length(ray)*z;
    float path=min(350.,dist);
    float h=eyeMatrix[3].y,dy=ray.y*z*(path/dist);
    float layer=abs(dy)<.05?1.-smoothstep(0.,33.,h+.5*dy):
      (riverLayer(h+dy)-riverLayer(h))/dy;
    float tau=max(0.,path-1.9-inside*5.1)*ttFog*(.0042+layer*(.007+.012*light.z));
    c=mix(ttHorizon+ttFlash*vec3(.27,.32,.5),c,exp(-tau));
  }
  vec3 glow=texture2D(bright,vUv).rgb;
  c+=glow*(.041+.058*ttRain);
  if(immersion<=.044&&ttRain>.01&&depth<1.){
    // A thin veil of suspended spray, confined to exterior sight lines.
    float path=max(0.,min(length(ray)*z,144.)-2.4-inside*4.);
    float veil=1.-exp(-path*(.00274+.00314*ttStorm)*ttRain);
    vec3 scatter=.78*ttHorizon+ttFlash*vec3(.25,.29,.38);
    c=mix(c,scatter,veil*.72);
  }
  // As the eye adapts inside, let outdoor highlights roll off more slowly
  // than the shadows in the deep aisle.
  float hall=smoothstep(18.9,19.7,eyeMatrix[3].z);
  c*=1.+inside*(1.43-.49*hall)*smoothstep(3.4,9.,z)/(1.+1.6*dot(c,vec3(.22,.68,.10)));
  if(immersion>-.115)c=waterColour(c,ray,z,vec3(light.xy,immersion>.044?light.z:0.));
  if(wetLens<2.8&&immersion<.015){
    c=drain(c,7.,wetLens);
    if(quality>0)c=drain(c,17.,wetLens);
  }
  float luma=dot(c,vec3(.23,.68,.09));
  // Cool diffuse shade and a nearly neutral shoulder. Weight this with
  // the sky contribution so local lamp colours survive in the dark.
  float low=1.-smoothstep(.018,.23,luma);
  c*=1.+vec3(-.039,.027,.083)*low*(.93-.48*inside);
  c=mix(c,vec3(luma),.026+.053*inside+.131*smoothstep(.38,2.4,luma));
  vec2 v=vUv-.5;
  c=film(c*(exposure*previousGain())*(1.-.43*dot(v,v)));
  c=pow(c,vec3(.452))+.0045*(hash-.5);
  gl_FragColor=vec4(c,1.);
}`
const brightFrag=common+`
void main(){
  vec3 bloom=vec3(0.);
  for(int i=0;i<8;i++){
    float a=float(i)*2.39996;
    vec2 uv=vUv+pixel*vec2(cos(a),sin(a))*(1.+float(i)*1.48);
    vec3 light=texture2D(radiance,uv).rgb;
    bloom+=clamp(light-.98,0.,5.);
  }
  gl_FragColor=vec4(bloom*.125,1.);
}`
// Air scattering at individual bulbs. One small, depth-tested point batch
// keeps the light local even as the strand moves across the skyline.
function filaments(k,uniform){
  const buffer=new T.InterleavedBuffer(new Float32Array(k.halos),6)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
  geometry.setAttribute('bulb',new T.InterleavedBufferAttribute(buffer,3,3))
  const points=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:uniform,
    vertexShader:`attribute vec3 bulb;
      uniform float clockTime,frameHeight,gust;
      uniform vec3 housePower;
      varying float intensity;
      void main(){
        vec3 p=position;
        if(bulb.z>.5){
          float a=1.-pow(clamp(abs(p.x)/9.85,0.,1.),2.);
          p.z+=sin(clockTime*1.26+p.z*.54+p.x*.137)*a*(.025+gust*.08);
          p.y+=cos(clockTime*1.19+p.z*.27)*a*.012;
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float radius=frameHeight*projectionMatrix[1][1]*bulb.x/max(-mv.z,.1);
        mv.xyz*=1.-min(.35,bulb.x*.19/max(.05,length(mv.xyz)));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(radius,3.,136.);
        float on=p.z>19.25&&p.y>17.45?housePower.x:1.;
        intensity=on*bulb.y*smoothstep(1.1,8.,radius)*smoothstep(.23,.85,-mv.z);
      }`,
    fragmentShader:`varying float intensity;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float light=(exp(-r*164.)+.21*exp(-r*25.))*intensity;
        gl_FragColor=vec4(vec3(1.,.414,.104)*light,1.);
      }`
  }))
  points.name='Lamp scatter'
  points.renderOrder=4
  k.scene.add(points)
}
export function atmosphere(k,renderer,camera,sunRay){
  const scene=k.scene
  const uniform={intro:{value:0},sunRay:{value:sunRay},air:{value:volume()},clockTime:{value:0},quality:{value:1}}
  k.cloudField=uniform.air.value.image.data
  const sync=bindWeather(uniform,k.weather)
  const updateSkyLight=k.updateSkyLight=celestial(k,uniform)
  updateSkyLight()
  const advance=sky(scene,renderer,uniform,k)
  Object.assign(uniform,{frameHeight:{value:1},gust:{value:.4}})
  k.tick((t,dt,wind)=>{uniform.gust.value=wind})
  filaments(k,uniform)
  k.waterWeather?.(weather,uniform)
  const {ShaderChunk}=T
  // Buoyant motes drift through the bands of sunlight inside the shop fronts.
  const dust=[]
  for(const [x,z] of [[-11,-5.5],[11,-18],[-11,-14.5],[11.3,-56.5]])for(let n=0;n<320;n++)dust.push(x+3*(k.rand()-.5),1.1+k.rand()*3.2,z+6*(k.rand()-.5))
  // Reuse the dust draw for sparse backlit particles at the dock. Keep
  // the chapter's seeded placement and the underwater reflection budget.
  for(let i=0;i<1152;i++)dust.push(15.9*(k.rand()-.5),1.94+k.rand()*(i%3?5.35:14.8),19.65+k.rand()*11.62)
  const shopParticles=dust.length/3
  for(let i=0;i<84;i++)dust.push(-4.8+8*(k.rand()-.5),1.3+k.rand()*4.33,3.5-k.rand()*6.3)
  // Put part of the low motes in the window displays and part of
  // the gallery cloud beside the workshop and study sashes. Reuse the
  // same seed and particle batch, including the original dock range.
  for(let i=0;i<1280;i++){
    const j=i*3,side=Math.sign(dust[j])
    if(i%7===0){
      dust[j]=side*(10.35+Math.abs(dust[j]-11*side)*.93)
      dust[j+1]=1.45+.52*(dust[j+1]-1.)
      dust[j+2]=(side<0?5.6:i%2?6:-30)+(dust[j+2]-Math.round(dust[j+2]/6)*6)
    }else dust[j]=side*(10.48+2.44*Math.abs(dust[j]-11*side))
  }
  for(let i=1280;i<shopParticles;i+=4){
    const j=i*3
    dust[j+1]=(i%8?9.96:13.87)+(dust[j+1]%2.78)
    dust[j+2]=i%12?19.92+Math.abs(dust[j+2]-25.5)*.44:29.44+Math.abs(dust[j+2]-25.5)*.263
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const suspended=new T.Points(motes,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:uniform,
    vertexShader:probeGLSL+`uniform float clockTime, intro,ttDay,ttStorm;
      varying float a;
      void main(){
        vec3 p=position;
        float t=clockTime*.33;
        p+=vec3(.33*sin(t+p.z),.2*cos(1.41*t+p.y),.28*sin(1.7*t+p.x+p.y));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        a=(.022+.126*ttDay*(1.-ttStorm))*pow(abs(sin(t*1.4+p.x+p.y+p.z)),6.)*(1.-smoothstep(1.,7.,-mv.z));
        if(position.z<12.&&position.x>-8.85 && position.x<0.)a*=intro*3.;
        else if(a>.0004){
          // Sample the same window field as the opaque room, once per
          // drifting particle. Dust behind a divider remains in shade.
          vec4 field=indirectField(p,vec3(0.));
          float daylight=max(0.,(field.a*255.-143.)/111.);
          a*=.19+2.47*daylight*daylight+field.b*(p.z>19.?housePower.x:1.);
        }
        gl_PointSize=clamp(3.5/(-mv.z),1.,3.7);
      }`,
    fragmentShader:`varying float a;void main(){gl_FragColor=vec4(1.2,1.,.6,a*(1.-smoothstep(.05,.48,length(gl_PointCoord-.5))));}`
  }))
  scene.add(suspended)
  ShaderChunk.fog_fragment=`
    #ifdef USE_FOG
      float fogStrength=1.-exp(-max(0.,vFogDepth-5.5)*(.00078+.00158*smoothstep(20.,164.,vFogDepth)+fogDensity));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogStrength);
    #endif`
  scene.fog=new T.FogExp2(new T.Color(.34,.469,.63),.0052)
  const hemi=new T.HemisphereLight(0xd4e7ff,0xc3aa93,1.73)
  const sun=new T.DirectionalLight(0xffebce,8.94)
  scene.add(hemi,sun,sun.target)
  sun.castShadow=true
  const s=sun.shadow
  Object.assign(s.camera,{left:-34,right:34,bottom:-34,top:34,near:2,far:164});s.camera.updateProjectionMatrix()
  s.normalBias=.021;s.bias=-.000074
  k.skylineLight?.(uniform,s)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
  const sunlight=sunCache(k,renderer,camera,sun)
  wetSetup(k,uniform)
  const fixtures=liveFixtures(k)
  const lampDepth=k.loader.load('assets/lamp-depth.webp')
  lampDepth.format=T.RedFormat
  lampDepth.minFilter=lampDepth.magFilter=T.LinearFilter
  lampDepth.generateMipmaps=false
  uniform.ttLampDepth={value:lampDepth}
  uniform.ttDriver={value:fixtures.drivers}
  uniform.contactAtlas=k.lampGrid={value:contactField(k.walls,fixtureTable(fixtures))}
  uniform.ttProbes=lightField(k.loader)
  uniform.ttRooms={value:k.loader.load('assets/room-returns.webp')}
  const receivers=k.loader.load('assets/penumbra.webp')
  receivers.generateMipmaps=false
  receivers.minFilter=T.LinearFilter
  uniform.ttGround={value:receivers}
  for(const m of [k.mats.concrete,k.mats.wood,k.mats.tile])m.defines.TT_GROUND=1
  staticMaps(k,uniform)
  uniform.ttReturnGain=k.returnGain={value:1}
  uniform.housePower={value:new T.Vector3(1,1,0)}
  const pcf=ShaderChunk.shadowmap_pars_fragment.replace(
    /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/,
    '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n'+softShadow+'\n')
  const direct=ShaderChunk.lights_fragment_begin
    // Do not sample a shadow filter or evaluate specular on the dark side.
    .replace(/(getDirectionalLightInfo\( directionalLight, directLight \);)([\s\S]*?RE_Direct\([^;]+;)/,
      '$1 if(dot(geometryNormal,directLight.direction)>0.&&openToKey){ directLight.color*=cloudShadow(worldPt); $2 }')
  // Keep the world-space view available for the bounce and wet terms.
  // Accumulate the fixture contributions just before totals are combined
  // so material temporaries do not have to survive the whole lamp loop.
  const litDirect=direct+'\n vec3 localView=transpose(mat3(viewMatrix))*geometryViewDir;\n'
  shareFinishes(scene)
  const matSet=new Set()
  scene.traverse(a=>{
    const m=a.material
    if(!m?.isMeshStandardMaterial||matSet.has(m))return
    matSet.add(m)
    const rounded=!!a.geometry.attributes.rimSpan
    if(rounded)m.defines.TT_ARRIS=1
    // Iron and enamel use the same packed channels, lighting and edge
    // treatment. Switch only the finish with a per-material uniform so
    // a railing and its rusted brackets can reuse one linked program.
    const metalFinish=m.defines.OXIDE||m.defines.TT_ENAMEL
    const oxide=!!m.defines.OXIDE
    if(metalFinish){
      m.defines={...m.defines,TT_METAL_FINISH:1}
      delete m.defines.OXIDE
      delete m.defines.TT_ENAMEL
    }
    const original=m.onBeforeCompile, key=m.customProgramCacheKey()+(m===k.mats.leaf?'/rippling':'')+(m.alphaTest>0?"/translucent":"")
    m.customProgramCacheKey=()=>key
    m.onBeforeCompile=function(shader,r){
      original.call(this,shader,r)
      if(metalFinish){
        shader.uniforms.ironFinish={value:oxide}
        shader.fragmentShader='uniform bool ironFinish;\n'+shader.fragmentShader
      }
      if(m.flatSheet)bindFlat(shader,m.flatSheet)
      if(rounded){
        shader.vertexShader='attribute vec2 rimSpan; varying vec4 toEdge;\n'+shader.vertexShader.replace('#include <color_vertex>',`
          #include <color_vertex>
          vColor.rgb*=vColor.rgb;
          vec2 span=exp2(abs(rimSpan)*.125);
          vec2 end=sign(rimSpan);
          toEdge=vec4(span*(-min(end,0.)),span*max(end,0.))+vec4(1.-abs(end),1.-abs(end));
        `)
        shader.fragmentShader='varying vec4 toEdge;\n'+shader.fragmentShader
      }
      if(m===k.mats.film){
        shader.vertexShader='uniform float gust, clockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          // The loaded foot and knot are pinned. The film between them
          // can flutter a few millimetres in a gust.
          float pulse=sin(clockTime*4.+position.z*21.+position.x*14.);
          pulse+=.33*sin(clockTime*7.4+position.y*45.);
          transformed+=normal*.0048*pulse*smoothstep(.22,.94,gust)*
            (smoothstep(.1,.36,uv.y)*(1.-smoothstep(.51,.78,uv.y))+.67*smoothstep(.82,1.,uv.y));
        `)
      }
      if(m===k.mats.leaf){
        shader.vertexShader='uniform float gust, clockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float bend=sin(1.8*clockTime+.94*position.z+.57*position.y);
          bend+=.39*sin(3.67*clockTime+position.x*1.93+position.y);
          transformed+=vec3(.012,.008,-.024)*gust*bend*uv.y*uv.y;
        `)
      }
      Object.assign(shader.uniforms,uniform)
      const normals=ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',`
        #ifdef TT_KITCHEN
          // Blue stores the variation in roughness across the surface.
          float foodRoughness=clamp(.5*mapN.z+.5,.17,.95);
          mapN.z=sqrt(max(.08,1.-dot(mapN.xy,mapN.xy)));
        #endif
        #if defined(STREET_PACK) && !defined(TT_WHARF)
          float micro=.21*(1.-smoothstep(1.5,7.,length(vViewPosition)));
          if(micro>0.&&quality>0){
            vec2 poreN=texture2D(normalMap,vNormalMapUv*5.8+vec2(.43,.29)).xy*2.-1.;
            mapN.xy+=micro*poreN;
          }
        #endif
        mapN.xy *= normalScale;
        #ifdef TT_PELT
          if(part>.5)mapN=vec3(0.,0.,1.);
        #endif
        #ifdef TT_ARRIS
          // Roll the lighting normal into the adjacent face. Radius is
          // authored in object space. Fade before the rim becomes subpixel.
          vec4 band=max(1.-toEdge,vec4(0.));
          vec2 roll=(band.xy-band.zw)*(1.-smoothstep(2.4,10.,length(vViewPosition)));
          float rubbed=dot(roll,roll);
          mapN.xy=mapN.xy*(1.-.43*rubbed)+.91*roll;
        #endif
      `)
      shader.fragmentShader=weather+'uniform int quality;\n'+roomProbe+glintLookup+contactGLSL+probeGLSL+localShadows+wetHelpers+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',pcf).replace('#include <normal_fragment_maps>',normals).replace('#include <lights_physical_fragment>',`
        float ttRange=length(vViewPosition);
        vec3 worldPt=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        #ifdef TT_PELT
          // Thin guard hairs inherit the underlying coat normal on
          // both sides, including those that silhouette against the sky.
          if(abs(part-4.)<.5&&!gl_FrontFacing)normal=-normal;
        #endif
        vec3 nWorld=transpose(mat3(viewMatrix))*normal;
        #ifdef TT_KITCHEN
        roughnessFactor=foodRoughness;
        float stain=foodRoughness,grainNoise=.5;
        #elif defined(STREET_PACK) && !defined(TT_PLASTER) && !defined(TT_MASONRY)
        // On interior trim the baked wear mask already follows the
        // moulding and weave. Derive its grain from the same texel.
        float stain=clamp(.62+.53*(texelRoughness.g-.54),.2,.9);
        float grainNoise=clamp(.5+1.75*(texelRoughness.r-.94),.18,.84);
        #else
        float stain=billow(worldPt*vec3(3.7,.63,3.7)+1.);
        float grainNoise=.5;
        if(ttRange<19.)grainNoise=mix(billow(worldPt*17.),.5,smoothstep(12.,19.,ttRange));
        #endif
        // Vary the roughness of solid colours and enamel edge bands at
        // close range, without printing a noise overlay on the label atlas.
        #if !defined(STREET_PACK) && !defined(USE_MAP)
          float touch=(grainNoise-.5)*(1.-smoothstep(2.,8.,ttRange));
          roughnessFactor=clamp(roughnessFactor+.17*touch+.06*(stain-.5),.11,.98);
          diffuseColor.rgb*=1.+.077*touch;
        #endif
        float cavities=1.;
        #ifdef TT_GOODS
          // Formed lid rims, crimp troughs, and creased corners share
          // the printed stock's material texel, including in reflections.
          cavities=texelRoughness.r;
          diffuseColor.rgb*=mix(vec3(.63,.55,.49),vec3(1.),cavities);
        #endif
        #ifdef TT_PLASTER
          // Capillary rise above the skirting, and thin ceiling leaks where
          // the lime skim is already lifting. Keep the dry wall between.
          float base=1.-smoothstep(1.03,1.68,worldPt.y+.35*(stain-.6)+.1*grainNoise);
          float leak=smoothstep(4.24,4.86,worldPt.y+.62*(stain-.6)+.2*(grainNoise-.5));
          float lift=smoothstep(.52,.73,stain+.25*(grainNoise-.5));
          diffuseColor.rgb*=vec3(.88,.92,.96)*(1.-(base+leak)*(.18+.46*lift));
        #endif
        #ifdef TT_ARRIS
          float edgeWear=min(1.,rubbed*(.35+grainNoise+stain));
          #ifdef TT_CARTING
            // Exposed chips carry their own oxide colour independent of the
            // paint tint. Conserve the per-vertex attenuation in recesses.
            vec3 stock=sampledDiffuseColor.rgb;
            float rust=smoothstep(.078,.248,stock.r-stock.b);
            float litStock=min(1.,length(vColor.rgb)*5.2);
            vec3 oxide=stock*vec3(.91,.57,.34)*litStock;
            diffuseColor.rgb=mix(diffuseColor.rgb,oxide,rust);
            float scuff=edgeWear*(.49+.51*stain);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.39,.25)*litStock,scuff*.86);
            metalnessFactor=mix(clamp(texelRoughness.b+(metalness-.24)*(1.-rust),.02,.84),.76,scuff);
            roughnessFactor=mix(roughnessFactor,.27,scuff);
          #endif
          #ifdef TT_METAL_FINISH
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.398,.315),.43*edgeWear);
            texelRoughness.b=mix(texelRoughness.b,.86,edgeWear);
            roughnessFactor=mix(roughnessFactor,.287,edgeWear);
          #elif defined(TT_GRAIN)
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.283,.17),edgeWear*.25);
            roughnessFactor*=1.-.18*edgeWear;
          #endif
        #endif
        #ifdef STREET_PACK
          cavities=mix(.25,1.,texelRoughness.r);
          float nearWear=1.-smoothstep(4.,14.,ttRange);
          // Chalk collects in the joints of the two brick scans. Dry exposed
          // grain catches the light on its ridges, with dark unpolished pores.
          #ifdef TT_MASONRY
            float lime=(1.-cavities)*smoothstep(.34,.79,stain)*nearWear;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.323,.247),.46*lime);
            roughnessFactor+=.16*lime;
            // Remnants of limewash and dark moisture around the base of
            // the mill. Use the same mortar cavities as the brick scan.
            if(worldPt.z>19.26&&worldPt.z<31.82&&abs(worldPt.x)<8.49&&worldPt.y<17.42){
              float salt=billow(worldPt*vec3(.93,.61,.93))+.43*stain+.28*grainNoise;
              float chalk=smoothstep(1.01,1.19,salt+.15*(1.-cavities));
              float tide=1.-smoothstep(1.83,2.21,worldPt.y-.27*stain);
              float luma=dot(diffuseColor.rgb,vec3(.26,.67,.07));
              diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.58,.72,.77),vec3(luma),.29);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.204,.164)*(.38+2.*luma),chalk*.78);
              diffuseColor.rgb*=1.-tide*vec3(.51,.38,.46);
            }
          #endif
          #ifdef TT_GRAIN
            float wear=nearWear*(grainNoise-.42)*(1.-.35*stain);
            diffuseColor.rgb*=1.+vec3(.074,.108,.142)*wear;
            roughnessFactor=clamp(roughnessFactor-.125*wear+.21*(1.-cavities),.23,1.);
          #endif
          #ifdef TT_METAL_FINISH
            if(ironFinish){
              float oxide=nearWear*smoothstep(.29,.73,stain)*(1.-texelRoughness.b);
              diffuseColor.rgb*=mix(vec3(1.),vec3(1.09,.74,.56),oxide);
              metalnessFactor=.08+.76*texelRoughness.b;
              roughnessFactor=mix(roughnessFactor,.89,oxide*.62);
            }else{
              metalnessFactor=texelRoughness.b;
            }
          #endif
          #ifdef TT_FABRIC
            roughnessFactor=max(.71,roughnessFactor);
          #endif
        #endif
        // Capillary fringe and mineral salts follow a single receded water
        // level across building boundaries. Low timber remains saturated.
        float surfaceWet=0.;
        #ifndef TT_ANIMAL
        if(worldPt.y<1.79){
          float vertical=1.-abs(nWorld.y);
          float h=worldPt.y+.23*(stain-.5)+.076*(grainNoise-.5);
          float soaked=1.-smoothstep(.75,1.47,h);
          float fray=1.-smoothstep(.018,.073,abs(h-1.38));
          float silt=soaked*vertical;
          float algae=(1.-smoothstep(.1,.83,h))*smoothstep(.27,.83,stain);
          float below=1.-smoothstep(-1.9,-.33,h);
          silt*=1.-below*.46;
          algae*=1.-below*.81;
          diffuseColor.rgb*=1.-.29*silt;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.077,.023),.68*algae);
          float protectedDepth=smoothstep(10.1,13.,abs(worldPt.x));
          diffuseColor.rgb+=vec3(.135,.118,.085)*fray*vertical*(.18+.68*grainNoise)*(1.-.66*protectedDepth);
          surfaceWet=soaked*(1.-smoothstep(10.,14.,abs(worldPt.x)))*(.5+.5*stain);
          roughnessFactor=mix(roughnessFactor,min(.23,roughnessFactor),surfaceWet);
        }
        #endif
        `+roomMask+wetMaterial+interiorFinish+`
        #include <lights_physical_fragment>
      `).replace('#include <lights_fragment_begin>',`
        // Reject deep shadow behind the bodega lintel before the nine
        // sun-map taps. Reflected window light is evaluated separately.
        bool openToKey=!(inMarket||counterBay)||
          (4.89-worldPt.y)*max(0.,-sign(worldPt.x)*sunRay.x)>(abs(worldPt.x)-10.14)*sunRay.y;
        `+(m.flatSheet?`
          openToKey=(4.75-worldPt.y)*max(0.,sunRay.x)>(-10.14-worldPt.x)*sunRay.y;
        `+direct+flatRadiance:litDirect+`
        `+bounceGLSL+`
        vec3 reflectedDir=reflect(-viewDirWorld,nWorld);
        float edge=pow(1.-clamp(dot(viewDirWorld,nWorld),0.,1.),4.);
        float spec=1.-.87*roughnessFactor;
        float refSky=smoothstep(-.3,.75,reflectedDir.y);
        vec3 sheen=mix(vec3(.084,.066,.049),vec3(.28,.404,.56),refSky)*ttFill;
        sheen*=(.047+.47*edge+.32*surfaceWet)*spec*spec*ambientVisibility*skyView*cavities;
        #ifdef TT_KITCHEN
          // Approximate warm wrap on thin, moist edges with existing local irradiance.
          sheen+=ttFill*diffuseColor.rgb*vec3(.19,.104,.053)*edge*(1.-foodRoughness)*ambientVisibility;
        #endif
        #ifdef TT_POLY
          // Warm light through the thin gathered neck. Keep an opaque
          // depth-writing shell, so the contents never bleed through.
          sheen+=ttFill*vec3(.053,.036,.027)*edge*smoothstep(.74,.98,vMapUv.y)*skyView;
        #endif
        `+interiorSheen+`
        #ifdef TT_PIGEON
          if(layer>5.5&&layer<6.5){
            float bead=max(0.,dot(reflectedDir,normalize(vec3(.19,.74,-.58))));
            sheen+=ttFill*(.043*refSky+1.5*pow(bead,92.))*(.28+.72*shelter);
          }
        #endif
        #ifdef TT_PELT
          // Skylight along the tips, warm transmission through the ear,
          // and a tight corneal reflection that moves with the observer.
          if(part<.5||abs(part-4.)<.5){
            sheen+=sqrt(max(diffuseColor.rgb,vec3(0.)))*ttFill*edge*(.018+.11*shelter);
          }else if(part>4.5){
            sheen+=vec3(.285,.076,.036)*max(0.,dot(-nWorld,sunRay))*shelter*ttKey;
          }else if(abs(part-2.)<.5){
            float gleam=max(0.,dot(reflectedDir,vec3(-.154,.717,.68)));
            sheen+=ttFill*(vec3(.063,.086,.115)*refSky*refSky+vec3(1.8)*pow(gleam,74.))*(.48+.52*shelter);
          }
        #endif
        #ifdef TT_FABRIC
          // Loose fibres pick up the luminous sky along the fold, only
          // on the dry side of the cloth.
          sheen+=sqrt(max(diffuseColor.rgb,vec3(.0)))*ttFill*edge*(.033+.165*shelter)*cavities*(1.-ttFilm);
        #endif
        if(metalnessFactor>.13){
          float card=smoothstep(.018,.62,reflectedDir.y);
          vec3 studio=mix(vec3(.14,.085,.052),vec3(.28,.38,.49),card);
          sheen+=studio*ttFill*diffuseColor.rgb*metalnessFactor*spec*(.21+.63*shelter)*local;
        }
        // Analytic image of the glazed opening reflected in local metal,
        // ceramic and wet surfaces. Ray hit positions remain fixed to the
        // facade as the camera moves. Rough surfaces soften the mullions.
        if(wall>.02&&spec>.37&&ttRange<10.&&quality>0){
          float side=sign(worldPt.x);
          float dist=max(0.,abs(worldPt.x)-10.)/max(.025,-side*reflectedDir.x);
          vec2 hit=worldPt.zy+reflectedDir.zy*dist+vec2(bay,-2.54);
          float blur=.037+.17*roughnessFactor*dist;
          vec2 opening=1.-smoothstep(vec2(5.57,.96)-blur,vec2(5.57,.96)+blur,abs(hit));
          float post=abs(fract((hit.x*side+.61)/1.5625+.5)-.5);
          float reflection=opening.x*opening.y*(.35+.65*smoothstep(.0,.09+blur*.24,post));
          reflection*=smoothstep(.09,.5,-side*reflectedDir.x)*(1.-smoothstep(7.,10.,ttRange));
          vec3 frameColor=mix(vec3(.12,.14,.13),vec3(.85,.92,1.04),smoothstep(-.68,.83,hit.y));
          sheen+=frameColor*ttFill*reflection*spec*spec*(.165+.77*metalnessFactor+edge*.46)*cavities*(1.-ttStorm*.51);
        }
        if(worldPt.y<5.&&abs(worldPt.x)<13.5){
          // Water return fades across the windowsill and into each room.
          vec2 q=worldPt.xz+worldPt.y*vec2(.57,.82);
          float wave=sin(q.x*7.+clockTime+2.4*sin(q.y*4.+clockTime*.73))+sin(q.y*9.+clockTime*1.13);
          float fold=1.-smoothstep(.08,.43,abs(wave+.4*stain));
          float aperture=(1.-smoothstep(10.,13.5,abs(worldPt.x)))*(1.-smoothstep(.31,4.9,worldPt.y));
          // Glancing caustics collect on jambs and undersides. The warm
          // fixture term below stays independent of the sky and water.
          // The canopy cuts the reflected cone. Rough floodwater
          // broadens the glints at the expense of peak intensity.
          float reflected=max(0.,canalFace-.73*nWorld.y);
          float returnCone=wall*reflected*paneAccess;
          irradiance+=vec3(.12,.262,.234)*aperture*(.21+returnCone*.44+
              fold*fold*(1.52-.72*facingUp+returnCone*(3.23-1.91*ttRain)));
        }
        // The storm mutes reflected sun but leaves powered fixtures alive.
        irradiance*=cavities*ttFill*mix(vec3(1.),vec3(.72,.82,.97),ttStorm);
        irradiance+=ttFlash*vec3(1.28,1.47,2.)*ambientVisibility*(.29+facingUp);
        `+practicalGLSL+wetReflection)+`
      `).replace('#include <aomap_fragment>','$&'+(m.flatSheet?'':'\n'+localDirect)).replace('#include <opaque_fragment>',`
        outgoingLight=outgoingLight*mottled+sheen;
        // A soft, short-throw dive light recovers lettering and warm
        // pigment within arm’s reach, including during a power outage.
        if(cameraPosition.y<.04&&worldPt.y<.0){
          float lamp=1.-smoothstep(-.62,.04,cameraPosition.y);
          float reach=dot(vViewPosition,vViewPosition);
          float falloff=lamp*(1.-smoothstep(11.,43.,reach))/(1.+.23*reach);
          float slope=max(.0,dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*vec3(1.,.915,.706)*falloff*cavities*(.38+.96*slope);
        }
        #include <opaque_fragment>
      `).replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          gl_FragColor.rgb=cityAir(gl_FragColor.rgb,ttRange,worldPt.y,viewDirWorld);
        #endif
      `)
    }
  })
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  const target=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const resetGlass=installGlass(scene,uniform,camera,target,k.refraction)
  const aerial=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const bright=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type})
  const postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={...uniform,radiance:{value:target.texture},depths:{value:target.depthTexture},shade:{value:null},sunMatrix:{value:s.matrix},invProj:{value:camera.projectionMatrixInverse},eyeMatrix:{value:camera.matrixWorld},pixel:{value:new T.Vector2()},lowPixel:{value:new T.Vector2()},aerial:{value:aerial.texture},bright:{value:bright.texture},exposure:{value:1},inside:{value:0}}
  const previousVP=new T.Matrix4(),oldPosition=new T.Vector3(),oldRotation=new T.Quaternion()
  const readings=Array.from({length:2},()=>new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  }))
  let write=0,elapsed=0,measure=false,resized=true
  u.meter={value:null}
  u.adaptRate={value:new T.Vector2()}
  u.previousClip={value:new T.Matrix4()}
  u.shutter={value:0}
  u.immersion={value:-2}
  u.caustic={value:focalMap()}
  u.wetLens={value:3}
  let dunked=false,emerged=-10,diving=false
  const meterPass=screenPass(meterFrag,u)
  const airPass=screenPass(airFrag,u),post=screenPass(postFrag,u),glare=screenPass(brightFrag,u)
  const filmTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const aa=new T.Scene()
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...FXAAShader,uniforms:{tDiffuse:{value:filmTarget.texture},resolution:u.pixel},depthWrite:false,depthTest:false}))
  resolve.frustumCulled=false;aa.add(resolve)
  const lastLight=new T.Vector3()
  let prev=-10
  const lastEye=new T.Vector3(0,-100,0)
  let lastSample=-1
  function buffers(w,h){
    const factor=[.31,.425,.58][u.quality.value]
    aerial.setSize(Math.max(1,Math.ceil(w*factor)),Math.max(1,Math.ceil(h*factor)))
    u.lowPixel.value.set(1/aerial.width,1/aerial.height)
    bright.setSize(Math.ceil(w/5),Math.ceil(h/5))
  }
  function resize(w,h){
    if(target.width!==w||target.height!==h)k.refraction.release()
    resized=true
    uniform.frameHeight.value=h
    target.setSize(w,h);filmTarget.setSize(w,h);u.pixel.value.set(1/w,1/h)
    buffers(w,h)
  }
  function quality(level){
    u.quality.value=level;buffers(target.width,target.height)
    const res=Math.min(renderer.capabilities.maxTextureSize,[1536,2560,4096][level])
    if(s.mapSize.x!==res){
      sunlight.resize(res);prev=-10
    }
  }
  function optics(cut,dt,blur,flash,teleport){
    const rotation=Math.abs(oldRotation.dot(camera.quaternion))
    const travel=oldPosition.distanceToSquared(camera.position)
    const moving=travel>1e-7||rotation<.99999999
    // Convert scene velocity to a shutter interval. Never blur a view
    // switch, a screen rotation, a long pause or a discontinuous turn.
    u.shutter.value=0
    if(blur>0&&dt>0&&dt<.1&&!cut&&!resized&&moving&&rotation>.90&&travel<1){
      // Shorten the exposure under direct sun and during a fast flick.
      // Reprojection handles the actual pixel velocity and object depth.
      const fast=T.MathUtils.smoothstep(1-rotation,dt*dt*.78,dt*dt*5.)
      const light=uniform.ttDay.value*(1-.52*k.weather.storm)*(1-u.inside.value)
      u.shutter.value=(.0032-.00105*light)*blur*(1-.48*fast)/dt
      u.previousClip.value.multiplyMatrices(previousVP,camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    }
    previousVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    oldRotation.copy(camera.quaternion);oldPosition.copy(camera.position)
    resized=false

    // Meter at most 30 times/s. Adapt quickly to the
    // sun and more slowly to a dark room. Hold through lightning pulses.
    elapsed+=Math.min(.075,Math.max(0,dt))
    const first=!u.meter.value
    const hold=flash>0||u.immersion.value>-.07
    measure=first||(!hold&&dt>0&&(cut||elapsed>=1/30-.00001))
    if(measure){
      if(first||teleport)u.adaptRate.value.set(1,1)
      else u.adaptRate.value.set(1-Math.exp(-elapsed/.91),1-Math.exp(-elapsed/.29))
      elapsed=0
    }else if(hold)elapsed=0
  }
  function prepare(t,player,indoor,intro,blur=1,dt=1/60){
    sync()
    const {storm,rain,flash}=k.weather
    const overcast=storm*storm*(3-2*storm)
    updateSkyLight()
    const {daylight,dusk,fog}=k.weather
    const key=uniform.ttKey.value,haze=uniform.ttHorizon.value
    sun.intensity=12.24*(1-.978*overcast*overcast)*(1-.87*fog)
    sun.color.setRGB(key.x,key.y*.973,key.z*.926)
    hemi.intensity=1.54+.236*overcast+flash*2.25
    hemi.color.setRGB(.665+.182*dusk,.797-.139*dusk,1.-.28*dusk)
    scene.fog.density=.00184*fog+.00076*storm
    scene.fog.color.setRGB(haze.x+.29*flash,haze.y+.32*flash,haze.z+.42*flash)
    suspended.visible=rain<.47||indoor>.25
    resetGlass()
    uniform.intro.value=intro
    motes.setDrawRange(0,shopParticles+(intro>0?(u.quality.value===0?24:84):0))
    u.clockTime.value=t;u.exposure.value=1.14+.21*indoor+.254*(1-daylight);u.inside.value=indoor
    advance(t,u.quality.value)
    const dirty=diving!==k.depths.last
    diving=k.depths.last
    // The shadow map and the directional light move together. Refresh
    // faster during a time preset change, slower in diffuse conditions.
    const swinging=lastLight.distanceToSquared(sunRay)>.00039
    const period=swinging?(storm>.78?.19:.087):u.quality.value===0?2.2:u.quality.value===1?1.35:.57
    const next=sunlight.advance(sunRay,dt,u.quality.value,period-(t-prev),
      dirty||lastLight.dot(sunRay)<.81,swinging,player)
    if(next){lastLight.copy(next);prev=t}
    k.shadowPublished=!!next
    if(k.refuge.lights)k.refuge.bulb.color.setRGB(3.8,1.85,.62)
    else k.refuge.bulb.color.setRGB(.073,.067,.061)
    uniform.housePower.value.set(+k.refuge.lights,+k.refuge.fire,k.refuge.lights?0:.81)
    fixtures.update(t,uniform.gust.value)
    prefetch?.(camera.position,camera,dt,k.shadowPublished||renderer.shadowMap.needsUpdate)
    const teleport=lastEye.distanceToSquared(player)>4
    const cut=teleport||t-lastSample>.3||t<=lastSample
    const eye=camera.position
    u.immersion.value=eye.y<.18?(k.waterField?.levelAt(eye.x,eye.z,t,k.weather.wind)??0)-eye.y:-2
    if(cut){dunked=false;emerged=-10}
    if(u.immersion.value>.064){dunked=true;emerged=-10}
    if(dunked&&u.immersion.value<-.023){emerged=t;dunked=false}
    u.wetLens.value=t-emerged
    optics(cut,dt,blur,flash,teleport)
    lastEye.copy(player);lastSample=t
  }
  // Three allocates attachments on first bind and disposes them on
  // resize. Check only new allocations, never poll GPU state per draw.
  const gl=renderer.getContext(),verified=new WeakSet()
  for(const buffer of [target,aerial,bright,filmTarget,...readings]){
    buffer.addEventListener('dispose',()=>verified.delete(buffer))
  }
  function pass(buffer,view,eye=postCamera){
    renderer.setRenderTarget(buffer)
    if(!verified.has(buffer)){
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        renderer.setRenderTarget(null)
        buffer.dispose()
        return false
      }
      verified.add(buffer)
    }
    renderer.render(view,eye)
    return true
  }
  let presentedWidth=0,presentedHeight=0
  function render(canPresent){
    const clear=renderer.autoClear
    try{
      if(!pass(target,scene,camera)||!s.map)return false
      // From this point each draw replaces its entire colour-only target.
      // Leave the world, the planar mirror and the sun depth clears alone.
      renderer.autoClear=false
      u.shade.value=s.map.texture
      if(!pass(aerial,airPass)||!pass(bright,glare))return false
      if(measure){
        const next=readings[write]
        if(!pass(next,meterPass))return false
        u.meter.value=next.texture
        write=1-write
      }
      if(!pass(filmTarget,post))return false
    }finally{
      renderer.autoClear=clear
      renderer.setRenderTarget(null)
    }
    if(gl.isContextLost()||(canPresent&&!canPresent()))return false
    // Only now replace the drawing buffer. The opaque FXAA quad covers
    // every pixel without depth testing. No clear, copy or extra pass.
    const {width,height}=filmTarget
    if(width!==presentedWidth||height!==presentedHeight){
      renderer.setSize(width,height,false)
      presentedWidth=width;presentedHeight=height
    }
    try{
      renderer.autoClear=false
      renderer.render(aa,postCamera)
    }finally{
      renderer.autoClear=clear
    }
    return true
  }
  // Three includes the output colour space in the program key. Warming
  // against the canvas compiles sRGB variants that no world draw uses.
  // Compile against the live light set and stage the buffers on that
  // same linear target, without ever touching the presentation canvas.
  let prefetch
  async function prepareInteractions(){
    const rig=scene.getObjectByName('Ladder grip')
    if(!rig)return
    const actors=new T.Group()
    // A carried object can move from a hidden room to the near plane.
    // Warm its actual geometry at load together with the two hand LODs.
    const grips=new T.Group()
    for(const item of k.handItems||[])grips.children.push(item.mesh)
    for(const item of k.refuge?.targets||[]){
      const tap=item.socket?.tap
      if(tap)grips.children.push(tap.cup,tap.lever,tap.jet)
    }
    actors.children.push(rig,grips)
    for(const door of k.doors)actors.children.push(door.root)
    prefetch=prepareReceivers(k,renderer,actors)
    const previous=renderer.getRenderTarget()
    let pending
    try{
      renderer.setRenderTarget(target)
      pending=renderer.compileAsync(actors,camera,scene)
    }finally{
      renderer.setRenderTarget(previous)
    }
    await pending
    // compileAsync links programs but does not send attributes, index
    // buffers or bone palettes. Submit the existing meshes just once
    // inside a one-pixel scissor while the title is still up. Reference
    // them directly so visibility and rig parenting remain unchanged.
    const warm=new T.Scene(),states=[]
    warm.matrixWorldAutoUpdate=false
    warm.fog=scene.fog
    warm.children.push(hemi,sun)
    const clear=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate
    const rect=target.scissor.clone(),test=target.scissorTest
    try{
      const prime=mesh=>{
        if(!mesh.isMesh)return
        states.push([mesh,mesh.visible,mesh.frustumCulled])
        mesh.visible=true;mesh.frustumCulled=false
        warm.children.push(mesh)
      }
      rig.traverse(prime)
      grips.traverse(prime)
      renderer.shadowMap.needsUpdate=false
      renderer.autoClear=false
      target.scissorTest=true
      target.scissor.set(0,0,1,1)
      renderer.setRenderTarget(target)
      renderer.render(warm,camera)
    }finally{
      for(const [mesh,visible,cull] of states){
        mesh.visible=visible;mesh.frustumCulled=cull
      }
      target.scissor.copy(rect)
      target.scissorTest=test
      renderer.autoClear=clear
      renderer.shadowMap.needsUpdate=shadow
      renderer.setRenderTarget(previous)
    }
  }
  return {prepare,render,quality,resize,prepareInteractions}
}
