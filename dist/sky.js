import * as T from 'three'
import {stormUniforms,coverShader} from './storm.js'
import {radiance} from './skylight.js'
import {erosionField,cloudDensity} from './cloud-volume.js'

// Keep the material grain and CPU shower sampler on the same seed.
export function volume(){
  let seed=32109
  const n=64,arr=new Uint8Array(n*n*n)
  for(let i=0;i<arr.length;i++)arr[i]=(seed=(seed*1664525+1013904223)>>>0)>>>24
  const v=new T.Data3DTexture(arr,n,n,n)
  v.format=T.RedFormat;v.minFilter=v.magFilter=T.LinearFilter
  v.wrapS=v.wrapR=v.wrapT=T.RepeatWrapping;v.needsUpdate=true
  return v
}
const field=`
uniform highp sampler3D air;
uniform vec3 sunRay;
uniform float clockTime;
float billow(vec3 p) {
  vec3 a=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return texture(air,(a+t+.5)/64.).r;
}
`
export const weather=field+stormUniforms+coverShader+radiance+`
uniform sampler2D irradianceMap;
uniform float sunFraction;
float sunOpening(vec3 p) {
  vec2 uv=(p.xz-sunRay.xz*(p.y/max(.062,sunRay.y))+vec2(0.,42.))/448.+.5;
  // The cloud projection has one level and is also sampled inside
  // per-receiver shadow branches, where implicit derivatives are undefined.
  vec2 openSky=textureLod(irradianceMap,uv,0.).rg;
  return mix(openSky.g,openSky.r,sunFraction);
}
float cloudShadow(vec3 p){return .188+.812*sunOpening(p);}

// One RGB-only extinction law for the city, down to the glass and iron
// attached to it. Radial distance is invariant under a turn. Keep the
// street clear and blend into the height-dependent river haze beyond it.
vec3 cityAir(vec3 light,float d,float height,vec3 toEye){
  float density=.00053+.00164*smoothstep(20.,164.,d)+.00184*ttFog+.00087*ttStorm;
  vec3 haze=ttHorizon;
  if(d>36.){
    float layer=1.-smoothstep(6.,76.,height);
    float blend=smoothstep(36.,116.,d);
    float farDensity=.00075+.00068*smoothstep(39.,181.,d)+.00146*layer+
      .0016*smoothstep(246.,403.,d)+.0023*ttFog+.00091*ttStorm;
    density=mix(density,farDensity,blend);
    haze=mix(haze,ttZenith,.48*(1.-layer)*blend);
    float az=max(0.,dot(-toEye,ttSolar));
    haze+=ttDusk*vec3(.292,.072,.014)*(az*az*az*az*az)*(1.-ttStorm)*blend;
  }
  haze+=ttFlash*vec3(.29,.32,.42);
  return mix(haze,light,exp(-max(0.,d-5.5)*density));
}
`

// Integrate the same density from each ground point to the solar disc.
// G holds the preceding measurement so a moving penumbra never steps
// between refreshes, even while the next map is only partly rendered.
const project=cloudDensity+`
uniform sampler2D prior;
uniform float resetHistory;
void main(){
  vec2 plane=(vUv-.5)*44.8;
  float boundary=max(abs(plane.x),abs(plane.y));
  float n=mix(16.,7.,smoothstep(7.,19.,boundary));
  float delta=(52.+29.*ttGrowth)/n;
  vec3 dp=sunRay/max(.062,sunRay.y);
  vec3 pos=vec3(plane.x,0.,plane.y)+dp*(51.+.5*delta);
  float mass=0.;
  for(int i=0;i<16;i++){
    if(float(i)>=n||mass>4.1)break;
    mass+=cloudDensity(pos,.59)*delta;
    pos+=dp*delta;
  }
  float incident=exp(-1.47*mass/max(.225,sunRay.y));
  float history=resetHistory>.5?incident:texture2D(prior,vUv).r;
  gl_FragColor=vec4(incident,history,0.,1.);
}`

const integrate=cloudDensity+`
uniform float marchCount;
void main(){
  vec2 q=vUv-.5;
  vec3 d=normalize(vec3(q.x+q.y,1.-2.*max(abs(q.x),abs(q.y)),q.y-q.x));
  if(d.y<.004){gl_FragColor=vec4(0.);return;}
  // Denser close sampling, coarser near the horizon. Above the limb
  // fold in earth curvature so grazing rays have a finite intersection.
  float up=sqrt(d.y*d.y+.00178);
  vec3 ray=vec3(d.x/up,1.,d.z/up);
  float n=marchCount*(.79+.21*smoothstep(.035,.42,up));
  float dz=(52.+29.*ttGrowth)/n;
  // Stratify samples in atlas space, fixed across keyframes. A nonlinear
  // hash avoids the visible diagonal comb of a screen-space dither.
  vec3 seed=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  seed+=dot(seed,seed.yzx+33.33);
  float grain=fract((seed.x+seed.y)*seed.z)-.5;
  float jitter=.5+grain*(.69-.4*smoothstep(.09,.5,up));
  vec3 p=ray*(51.+dz*jitter);
  vec3 inc=ray*dz;
  float ds=dz/up;
  float lod=smoothstep(.118,.41,up);
  float light=0.,soft=0.,height=0.,trans=1.;
  for(int i=0;i<56;i++){
    if(float(i)>=n||trans<.004)break;
    float rho=cloudDensity(p,lod);
    if(rho>.00013){
      float segment=rho*ds;
      float absorb=1.-exp(-1.52*segment);
      float scatter=rho*1.27+cloudDensity(p+sunRay*2.35,0.)*3.6;
      scatter+=cloudDensity(p+sunRay*7.4,0.)*6.7;
      // Fade each secondary interval out before skipping it so the
      // cutoff cannot print a contour on the bottom of a storm deck.
      if(scatter<2.65)scatter+=cloudDensity(p+sunRay*16.,0.)*10.7*(1.-smoothstep(.87,2.65,scatter));
      if(scatter<2.1&&lod>.28)scatter+=cloudDensity(p+sunRay*31.,0.)*13.3*
        smoothstep(.28,.66,lod)*(1.-smoothstep(.56,2.1,scatter));
      float receive=trans*absorb;
      float high=smoothstep(53.,103.,p.y);
      float direct=exp(-1.79*scatter);
      float multiple=exp(-.47*scatter);
      light+=receive*(direct*.874+multiple*.126);
      soft+=receive*(.08+.53*high+.39*multiple);
      height+=receive*high;
      trans*=1.-absorb;
    }
    p+=inc;
  }
  if(trans>.005){
    float veil=ice(d)*trans;
    soft+=veil*.891;light+=veil*.32;height+=veil;
    trans-=veil;
  }
  gl_FragColor=vec4(1.-trans,light,soft,height);
}`
const skyFrag='#define TT_SKY_DOME\n'+field+stormUniforms+radiance+`
varying vec3 look;
void main(){
  vec3 d=normalize(look);
  vec3 c=skyRadiance(d);
  gl_FragColor=vec4(c,1.);
}`

export const fullVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function screenPass(fragmentShader,uniforms){
  const scene=new T.Scene()
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:fullVertex,fragmentShader,depthWrite:false,depthTest:false}))
  quad.frustumCulled=false;scene.add(quad)
  return scene
}

const widths=[512,768,1216],counts=[24,34,49]
function state(texture){
  return {cloudNoise:{value:texture},sunRay:{value:new T.Vector3()},
    ttShear:{value:0},ttCloud:{value:0},ttGrowth:{value:0}}
}
function snapshot(dest,u){
  dest.ttCloud.value=u.ttCloud.value
  dest.ttGrowth.value=u.ttGrowth.value
  dest.ttShear.value=u.ttShear.value
  dest.sunRay.value.copy(u.sunRay.value)
}
function tile(renderer,pass,camera,target,row,rows){
  target.scissor.set(0,row,target.width,Math.min(target.height-row,rows))
  target.scissorTest=true
  renderer.setRenderTarget(target)
  renderer.render(pass,camera)
}
function buffer(n,name){
  const a=new T.WebGLRenderTarget(n,n,{depthBuffer:false})
  a.texture.name=name
  return a
}
export function sky(scene,renderer,shared,k){
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const targets=Array.from({length:3},()=>buffer(1,'Stratified sky'))
  const sunlight=Array.from({length:2},()=>buffer(192,'Cloud transmission'))
  const brick=erosionField()
  const u=state(brick),shadowState=state(brick)
  u.marchCount={value:0}
  shadowState.prior={value:sunlight[1].texture}
  shadowState.resetHistory={value:1}
  const atlas=screenPass(integrate,u),shadow=screenPass(project,shadowState)
  Object.assign(shared,{cloudOld:{value:null},cloudNew:{value:null},
    cloudMix:{value:0},cloudAge:{value:new T.Vector2()},sunFraction:{value:1},
    irradianceMap:{value:sunlight[1].texture}})
  const dome=new T.Mesh(new T.SphereGeometry(1,36,18),new T.ShaderMaterial({
    uniforms:shared,vertexShader:`varying vec3 look;
    void main(){look=position; vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=clip.xyww;}`,
    fragmentShader:skyFrag,side:T.BackSide,depthWrite:false
  }))
  dome.frustumCulled=false;dome.renderOrder=1000;scene.add(dome)

  let reset=true,row=0,next=1,old=0,recent=0,last=0,strip=0,active=0,blend=.2
  let previousShear=0,latestShear=0,previousT=-1,epoch=-1
  let step=1/60,multiplier=1,batch=8,seenShear=-1
  k.invalidateSky=()=>{reset=true}
  function advance(t,q){
    const shear=shared.ttShear.value
    // Weather is held under the title and while browsing controls.
    if(!reset&&shear===seenShear)return
    const previous=renderer.getRenderTarget()
    try{
      refresh(t,q,shear)
    }finally{
      renderer.setRenderTarget(previous)
    }
  }
  function refresh(t,q,shear){
    if(!reset&&t>previousT)step+=.08*(Math.min(.096,t-previousT)-step)
    seenShear=shear
    // Re-use the last good maps across tier changes. Resize only the
    // currently unused target. Never expose an incomplete row or tile.
    if(reset){
      const start=targets[0]
      start.setSize(widths[q],widths[q])
      snapshot(u,shared)
      u.marchCount.value=counts[q]
      tile(renderer,atlas,camera,start,0,start.height)
      next=1;old=recent=0;row=0;strip=0
      shared.cloudMix.value=0
      previousShear=latestShear=shear
    }else if(t>previousT){
      const a=targets[next]
      if(!row){
        // At a sustained low frame rate, spend approximately the same
        // texel budget on fewer, wider strips. Only change at a handoff.
        // Hysteresis prevents resizing when hovering near a threshold.
        if(step>.047)multiplier=.5625
        else if(step<.021)multiplier=1
        else if(step>.027&&step<.039)multiplier=.75
        const size=Math.round(widths[q]*multiplier)
        batch=Math.ceil(size/Math.round(64*multiplier*multiplier))
        a.setSize(size,size);snapshot(u,shared)
        u.marchCount.value=counts[q]
      }
      const rows=batch
      tile(renderer,atlas,camera,a,row,rows)
      row+=rows
      shared.cloudMix.value=Math.min(1,row/a.height)
      if(row>=a.height){
        old=recent;recent=next;next=(next+1)%3
        previousShear=latestShear;latestShear=u.ttShear.value
        row=0;shared.cloudMix.value=0
      }
    }
    shared.cloudOld.value=targets[old].texture
    shared.cloudNew.value=targets[recent].texture
    shared.cloudAge.value.set(shear-previousShear,shear-latestShear)
    const period=shared.ttStorm.value>.88?.52:q===0?.27:.155
    if(reset||strip||t-last>=period){
      const output=sunlight[active]
      if(!strip){
        last=t
        snapshot(shadowState,shared)
        shadowState.prior.value=reset?null:sunlight[1-active].texture
        shadowState.resetHistory.value=reset?1:0
      }
      const rows=reset?output.height:48
      tile(renderer,shadow,camera,output,strip,rows)
      strip+=rows
      if(strip>=output.height){
        shared.irradianceMap.value=output.texture
        active=1-active;strip=0;epoch=t;blend=period
      }
    }
    shared.sunFraction.value=Math.min(1,(t-epoch)/blend)
    reset=false;previousT=t
  }
  return advance
}
