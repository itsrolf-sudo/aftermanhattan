import {registerStandards} from './street.js';
import {undersideMesh} from './immersion.js';
import * as T from 'three';
import {floodVisibility} from './flood-visibility.js';
import {mirrorCache} from './mirror-cache.js';
import {mirrorInset} from './visibility.js';
import {sceneCopy} from './residency.js';

const pi = Math.PI, tau = pi * 2, clamp = T.MathUtils.clamp;
// Amplitude, wave vector (radians/m), and angular frequency. The same
// traveling wave field is sampled by the hull probes, wakes and water mesh.
const waves = [
  [0.014, 0.57, 1.48, 1.04],
  [0.008, 2.17, -0.72, 1.59],
  [0.0055, -1.95, -3.83, 2.44],
  [0.003, 3.14, 5.11, 3.15],
  [0.0023, -6.0, 2.23, 2.85],
];
export function levelAt(x,z,t,wind) {
  let h=0;
  for (let i=0;i<waves.length;i++) {
    const a=waves[i];
    h+=a[0]*Math.sin(x*a[1]+z*a[2]+t*a[3]);
  }
  return h*(.69+.41*wind);
}
export const waveFunction = `
uniform float sec, wind;
vec3 field(vec2 p) {
  vec3 h=vec3(0.);
  float phase;
  ${waves.map(([a,x,z,f])=>`
  phase=dot(p,vec2(${x.toFixed(4)},${z.toFixed(4)}))+sec*${f.toFixed(4)};
  h+=${a.toFixed(5)}*vec3(sin(phase),cos(phase)*vec2(${x.toFixed(4)},${z.toFixed(4)}));
  `).join('')}
  return h*(.69+.41*wind);
}`;

// Salted, asynchronous water contacts. The falling foreground drops and
// the surface perturbations use identical IDs, clock, centre and lifetime.
export const canalDrop=`
vec4 dropCell(vec2 id,float time,float amount){
  float phase=fract(52.982*fract(dot(id,vec2(.06711056,.00583715))));
  float tick=time*(1./.825)+phase;
  vec3 h=fract(vec3(id,floor(tick))*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yxz+33.33);
  vec3 u=fract((h.xxy+h.yxx)*h.zyx);
  float weight=smoothstep(u.z*.87,u.z*.87+.13,amount);
  return vec4(.258+.484*u.xy,fract(tick),weight);
}`;

// Periodic, differentiable capillary normal field. Independently advect and
// shear four octaves in world space to avoid sliding highlights.
function slopes(random) {
  const N=256, size=N*N, heights=new Float32Array(size), bytes=new Uint8Array(size*4);
  for (let n=4;n<=128;n*=2) {
    const values = Float32Array.from({length:n*n},()=>random()-.5);
    const scale=n/N, amp=Math.pow(12/n,1.12);
    for(let j=0;j<N;j++) {
      let v=j*scale;
      const y0=Math.floor(v), y1=(y0+1)%n;
      v-=y0; v=v*v*(3-2*v);
      for(let i=0;i<N;i++) {
        let u=i*scale;
        const x0=Math.floor(u),x1=(x0+1)%n;
        u-=x0; u=u*u*(3-2*u);
        heights[j*N+i]+=amp*((1-v)*((1-u)*values[y0*n+x0]+u*values[y0*n+x1])+v*((1-u)*values[y1*n+x0]+u*values[y1*n+x1]));
      }
    }
  }
  for(let j=0;j<N;j++) for(let i=0;i<N;i++) {
    const p=j*N+i;
    bytes[4*p]=clamp(128+300*(heights[j*N+(i+1)%N]-heights[j*N+(i+N-1)%N]),0,255);
    bytes[4*p+1]=clamp(128+300*(heights[(p+N)%size]-heights[(p+size-N)%size]),0,255);
    bytes[4*p+2]=clamp(128+44*heights[p],0,255);
    bytes[4*p+3]=random()*255;
  }
  const tex=new T.DataTexture(bytes,N,N);
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipmapLinearFilter;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true; tex.needsUpdate=true;
  return tex;
}

const vs=`
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
${waveFunction}
varying vec3 pos;
varying vec2 slope;
varying float bed;
void main() {
  vec4 worldPosition=modelMatrix*vec4(position,1.);
  vec3 swell=field(worldPosition.xz);
  worldPosition.y+=swell.x;
  pos=worldPosition.xyz;
  bed=uv.x+worldPosition.y;
  slope=swell.yz;
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

const dryWeather=`
const float ttRain=0.,ttStorm=0.,ttFlash=0.,ttDay=1.,ttDusk=0.,ttFog=0.;
const vec3 ttBolt=vec3(0.,96.,-315.);
const vec3 ttFill=vec3(1.),ttKey=vec3(1.,.841,.633),ttHorizon=vec3(.351,.492,.667);
float rainCover(vec3 p){ return 1.; }
float sunOpening(vec3 p){ return 1.; }`;

const fs=`
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform mat4 mirrorMatrix;
uniform sampler2D ripples, reflection, submerged, mirrorDepth;
uniform vec3 reflectedEye,mirrorTint;
uniform vec4 inverseDepth;
uniform float mirrorTop,mirrorFlash;
uniform sampler2D disturbance;
uniform vec2 patchCenter;

uniform vec2 viewport;
uniform vec3 sunDir;
uniform float sec, wind, refractEnabled;
varying vec3 pos;
varying vec2 slope;
varying float bed;

${dryWeather}
${canalDrop}
// Project a radial wave packet directly onto the displaced surface. The
// outer lip travels at roughly 23 cm/s. Trailing capillary waves disperse
// as the cone widens. Keep the packet within its jittered source cell.
vec4 rainPacket(vec2 grid,float time,float rain,float pixel,vec2 flow){
  vec4 hit=dropCell(floor(grid),time,rain);
  vec2 offset=fract(grid)-hit.xy;
  float dist=length(offset),age=hit.z;
  // Stretch older wavelets across the changing local slope. Use a
  // correlated width per impact, ranging from a fine hit to a fat drop.
  offset+=flow*age;
  float r=length(offset)*(1.+.4*(hit.x-.5));
  float reach=.018+age*(.252-.059*age);
  float u=reach-r;
  float front=1.-smoothstep(.009,.041,-u);
  float back=1.-smoothstep(.017,.137,u);
  float amp=hit.w*front*back*smoothstep(0.,.028,r)*(1.-smoothstep(.23,.997,age));
  amp*=1.-smoothstep(.177,.256,dist);
  // Attenuate wavelets below one pixel rather than aliasing at grazing angles.
  float size=.052+.027*age;
  float wave=cos(u*6.2831853/size);
  float lip=1.-smoothstep(.001,.011+.24*pixel,abs(u));
  float train=.65*(1.-smoothstep(.003,.018+.28*pixel,abs(u-size)));
  float energy=amp*(1.-smoothstep(.003,size*.73,pixel));
  float splash=(1.-smoothstep(.04,.168,age))*(1.-smoothstep(.009,.057,r))*hit.w;
  vec2 slope=offset/max(r,.003)*energy*(.097*wave+.036*lip);
  return vec4(slope,energy*(lip+train),splash);
}
float distribution(float n, float width) {
  float x=1.+n*n*(width-1.);
  return width/(3.14159*x*x);
}
void main() {
  vec3 eye=cameraPosition-pos;
  float d=length(eye);
  vec3 V=eye/d;
  vec2 P=pos.xz;
  float footprint=length(fwidth(P));
  float unresolved=smoothstep(.016,.112,footprint);
  // Only a clear line of sight to the solar or lunar disc produces
  // sharp highlights. Diffuse overcast light still reaches the sediment.
  float opening=sunOpening(pos);
  float shadow=getShadowMask()*opening*(1.-smoothstep(.09,.93,ttStorm))*(1.-.87*ttFog);
  vec3 beam=ttKey*shadow;
  vec3 fill=.736*ttFill+.502*ttHorizon+vec3(.64,.79,1.)*ttFlash;
  float pier=(1.-smoothstep(2.3,3.4,abs(P.x+5.)))*(1.-smoothstep(3.,4.6,abs(P.y-3.15)));
  float sides=smoothstep(5.7,9.6,abs(P.x))*(1.-smoothstep(12.,19.,abs(P.x)))*smoothstep(5.,7.2,abs(P.y+43.));
  float shore=max(pier,sides);
  vec4 noise=texture2D(ripples,P*.052+sec*vec2(.002,.005));
  vec2 localUV=.5+(P-patchCenter)/19.;
  vec4 contact=texture2D(disturbance,clamp(localUV,.001,.999));
  float margin=max(abs(localUV.x-.5),abs(localUV.y-.5));
  contact*=1.-smoothstep(.39,.49,margin);
  vec2 p=P+noise.rg*.065;
  vec2 a=texture2D(ripples,p*vec2(.109,.245)+sec*vec2(-.006,.039)).rg-.502;
  mat2 spin=mat2(.8,.6,-.6,.8);
  vec2 b=texture2D(ripples,spin*p*vec2(.21,.49)+sec*vec2(.012,-.049)).rg-.502;
  vec4 micro=texture2D(ripples,p*vec2(.52,1.04)+sec*vec2(-.051,.078));
  vec2 small=texture2D(ripples,spin*p*1.42+sec*vec2(.097,.093)).rg-.502;
  float strength=(.73+.57*wind)*(.74+noise.b*.64);
  vec2 grad=slope+strength*(a*vec2(.056,.105)+(b*spin)*vec2(.055,.084)+(micro.rg-.502)*vec2(.034,.062)+small*.028);
  // A band of short capillaries carries the thin horizontal streaks
  // of reflected cornices and window light across broader swells.
  float shortCrests=sin(dot(p,vec2(6.4,35.1))+4.4*a.y+sec*4.11);
  float crossing=sin(dot(p,vec2(-9.7,54.8))+3.5*b.y-sec*5.8);
  grad+=vec2(.16,1.)*(shortCrests*.009+crossing*.006)*strength*(1.-unresolved);
  grad*=.96-.61*smoothstep(6.,65.,d);
  grad+=contact.xy;
  vec4 drops=vec4(0.);
  if(ttRain>.002){
    float wet=rainCover(pos);
    // Wind roughens the whole fetch. Larger, individually resolved drops
    // nearer the lens share their impact point with the falling particle.
    grad+=wet*ttRain*((micro.rg-.502)*.028+small*.041);
    if(d<24.&&wet>0.&&footprint<.049){
      vec2 flow=grad*.46+small*.029;
      drops=rainPacket(P/.74,sec,ttRain,footprint/.74,flow);
      vec2 q=spin*P;
      vec4 fine=rainPacket(q/.483+13.27,sec*1.39,ttRain,footprint/.483,spin*flow);
      fine.xy=fine.xy*spin;
      drops+=fine*.765;
      if(footprint<.016){
        vec4 tiny=rainPacket((P*spin)/.314-11.43,sec*1.847,ttRain,footprint/.314,flow*spin);
        tiny.xy=spin*tiny.xy;
        drops+=tiny*.58;
      }
      drops*=wet*(1.-smoothstep(12.,24.,d))*(1.-smoothstep(.017,.049,footprint));
      grad+=drops.xy;
    }
  }
  vec3 N=normalize(vec3(-grad.x,1.,-grad.y));
  float ndv=clamp(dot(N,V),.001,1.);
  float fresnel=.021+.979*pow(1.-ndv,3.92);
  // Preserve the broad sky lobe at grazing angles even below a pixel.
  fresnel+=.046*(1.-fresnel)*(1.-ndv);
  vec3 ray=reflect(-V,N);
  vec3 delta=ray-vec3(-V.x,V.y,-V.z);
  // Reproject cached radiance using the previous mirror's oblique depth.
  // Nearby piles displace very little, while the sky follows the full
  // reflected ray. Direction changes are covered by the guard band.
  vec4 base=mirrorMatrix*vec4(P.x,0.,P.y,1.);
  vec2 ndc=base.xy/max(.001,base.w);
  float depth=texture2D(mirrorDepth,clamp(ndc*.5+.5,.001,.999)).r;
  float hitDistance=dot(inverseDepth,vec4(ndc,depth*2.-1.,1.));
  float parallax=depth>.99998?1.:clamp(1.-base.w*hitDistance,0.,1.);
  vec3 drift=(reflectedEye-cameraPosition)*vec3(1.,-1.,1.);
  vec3 correction=(drift+delta*d*.77)*mix(.11,.97,parallax);
  vec4 clip=base+mirrorMatrix*vec4(correction,0.);
  vec2 uv=.5+.5*clip.xy/max(.01,clip.w);
  vec3 reflected=texture2D(reflection,clamp(uv,vec2(.001),vec2(.999,mirrorTop))).rgb;
  // A far-field colour correction interpolates time-of-day changes
  // between captures. Local lights and silhouettes retain their colour.
  reflected*=mix(vec3(1.),mirrorTint,smoothstep(.92,1.,parallax));
  reflected*=mix(.72,1.08,smoothstep(.004,.33,dot(reflected,vec3(.23,.67,.1))));
  // Between planar captures track the brightness falloff of a discharge
  // at the full display rate. Preserve the low, warm shop reflections.
  if(mirrorFlash>ttFlash+.001){
    float facing=max(0.,dot(ray,normalize(ttBolt-pos+vec3(0.,77.,0.))));
    float decay=(mirrorFlash-ttFlash)/max(.35,mirrorFlash);
    float excess=.25+.71*smoothstep(.16,1.37,reflected.b);
    reflected*=1.-excess*decay*(.39+.61*pow(facing,13.));
  }
  float fogDepth=clamp((1.-ndv)*1.6,.0,1.);
  // A dark contact line is bordered by a broken rim of trapped air.
  // It moves with the same pressure field as hull wakes and post eddies.
  float meniscus=smoothstep(.14,.36,contact.b);
  float lip=meniscus*(1.-smoothstep(.32,.52,contact.b));
  // Absorption through suspended sediment. Only the top of submerged
  // infrastructure stays visible when looking down from the quay.
  float sediment=clamp(.13*shore+.19*contact.b+.87*noise.b*noise.b,0.,1.);
  vec3 water=mix(vec3(.0024,.029,.022),vec3(.029,.045,.009),sediment);
  water*=(.42*fill+beam*vec3(.84,.96,1.23))*mix(1.,.19,shore);
  water+=vec3(.001,.005,.006)*fill*fogDepth;
  // The effective optical path shortens over the curb, the sloping
  // launch, and near piles. Refraction bends the ray toward vertical.
  float column=bed;
  if(abs(P.y+25.5)<.84&&P.x>1.86&&P.x<5.6){
    float draft=1.28-.523*(P.x-1.95)+pos.y;
    float board=(1.-smoothstep(.64,.82,abs(P.y+25.5)))*smoothstep(1.87,2.05,P.x);
    column=mix(column,clamp(draft,.048,1.55),board);
  }
  float thickness=column*(1.-.69*meniscus)*inversesqrt(.438+.562*ndv*ndv);
  float turbid=.92+.34*sediment;
  thickness*=turbid;
  vec3 color;
  float transmittance;
  if (refractEnabled>.5) {
    vec2 screenUV=gl_FragCoord.xy/viewport;
    vec2 offset=(mat3(viewMatrix)*vec3(grad.x,0.,grad.y)).xy*
        (.32*min(1.,thickness)/max(2.7,d));
    vec3 under=texture2D(submerged,clamp(screenUV+offset,.001,.999)).rgb;
    vec3 transmission=exp(-vec3(1.71,1.14,1.32)*thickness);
    vec3 medium=mix(water,min(under,vec3(.46)),transmission);
    color=mix(medium,reflected*.96,fresnel);
    transmittance=0.;
  }else{
    // Premix only the non-transmitted portion of the diffuse term.
    // Keep the reflected skyline at its Fresnel strength on all tiers.
    transmittance=exp(-1.27*thickness)*(1.-fresnel);
    float weights=fresnel/(1.-transmittance);
    color=mix(water,reflected*.96,weights);
  }
  // Narrow glints from the solar disc and a wider lobe from the sky
  // immediately surrounding it, with the scene's directional shadows.
  vec3 H=normalize(V+sunDir);
  float nh=max(.0,dot(H,N));
  // Conserve glint energy as capillary facets fall below a pixel.
  float variance=.00029+.0016*unresolved+.00024*ttRain;
  float glints=distribution(nh,variance)*.114+distribution(nh,.018)*.037;
  // A sparse population of steeper capillary facets broadens the
  // glitter path downwind. Sample their slope separately from the
  // lower-frequency surface used for architectural reflections.
  vec2 capillary=grad*vec2(3.16,5.55)+(micro.rg-.502)*vec2(.38,.47)+small*vec2(.21,.31);
  capillary.y+=.023*crossing*shortCrests;
  float facet=max(0.,dot(H,normalize(vec3(-capillary.x,1.,-capillary.y))));
  float glitter=distribution(facet,variance+.00004)*.21;
  glints+=glitter*(1.-smoothstep(20.,48.,d));
  glints*=1.-.55*smoothstep(5.,17.,cameraPosition.y);
  float spark=smoothstep(.33,.88,micro.b)*smoothstep(.37,.73,noise.b+micro.a*.17);
  color+=beam*glints*1.63*(.65+spark);
  if(ttRain>.002){
    // Broken highlights distributed along each rim. The actual image
    // reflected in the film above is disturbed by the same signed slope.
    float rim=smoothstep(.27,.73,micro.a+small.y+.43*a.y);
    float crest=drops.z*(.025+.42*rim)+drops.w*(.54+1.21*micro.a);
    vec3 skylight=fill*(.154+.059*fresnel)+.128*beam+vec3(.19,.24,.32)*ttFlash;
    color+=vec3(.72,.863,.97)*crest*skylight*(1.-.62*shore);
  }
  if(ttFlash>.002){
    // Broad cool light under the cloud and a broken, elongated path aimed
    // at the discharge. The exact fork is in the planar reflection.
    vec3 toStrike=normalize(ttBolt-pos+vec3(0.,68.,0.));
    float lobe=distribution(max(0.,dot(N,normalize(V+toStrike))),.011);
    float path=pow(max(0.,dot(normalize(toStrike.xz),ray.xz)),24.);
    float glow=.012+.011*lobe*min(1.,3.*fresnel)+.27*path*fresnel;
    color+=vec3(.545,.745,1.)*glow*(1.-.79*shore)*ttFlash;
  }
  color*=1.-clamp(contact.b,.0,.68);
  float bubbles=smoothstep(.46,.84,micro.b*.54+micro.a*.59);
  float froth=(contact.a*.31+.47*lip)*bubbles;
  color=mix(color,vec3(.39,.43,.385)*(.39*fill+beam),min(froth,.62));
  float film=smoothstep(.74,.95,noise.b)*(.015+.06*shore);
  color+=film*(.55+.45*cos(vec3(2.,4.,7.)+34.*micro.b))*beam;
  gl_FragColor=vec4(color,1.-transmittance);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    // Planar radiance already contains mist along the reflected ray.
    float extinction=(1.-fresnel)*(1.-exp(-(.0023+.018*ttFog)*max(0.,vFogDepth-2.)));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,extinction);
  #endif
}`;

export function floodplain() {
  // Compressed central grid follows the canal, with an extended skirt
  // beyond the visible district. Smoothly reduce density in the distance.
  // Keep the 26 cm spacing through the canal. The outer six strips
  // on each bank cover water behind the retaining walls and skyline.
  const g=new T.PlaneGeometry(2,2,92,216).rotateX(-Math.PI/2);
  const v=g.getAttribute('position');
  for(let i=0;i<v.count;i++) {
    const x=v.getX(i)*.92,z=v.getZ(i);
    const edgeX=Math.max(0,Math.abs(x)-.8)/.12,edgeZ=Math.max(0,Math.abs(z)-.935)/.065;
    const wx=13*x+Math.sign(x)*187*edgeX**4,wz=z*60+Math.sign(z)*225*edgeZ**4-42;
    v.setXYZ(i,wx,0,wz);
    // Store the submerged roadway profile in the unused grid U coordinate.
    // There is a four-way intersection between the two raised sidewalks.
    const edge=Math.abs(wx),junction=wz< -35&&wz> -51;
    const raised=!junction&&edge>6.69&&edge<10.52;
    g.attributes.uv.setX(i,raised?5.63:5.85);
  }
  return g;
}

function foundation(k) {
  const {box,rod,ball,cyl}=k;
  // Continuous floor below the detailed road, also visible from the dry side.
  box(0,-6.1,-43,192,.26,265,0x243c35,'concrete');
  registerStandards(k);
  for(let i=0;i<=20;i++){
    const z=-54-i*.18;
    cyl(-6.24,-.97,z,.024,1.47,0x1c352b,'metal');
    if(i===0||i===20) {
      cyl(-6.24,-.79,z,.081,1.81,0x24382e,'metal');
      ball(-6.24,.17,z,.111,.105,.111,0x405641,'metal');
    }
  }
  rod([-6.24,-.23,-54],[-6.24,-.23,-57.6],.052,0x24382e,'metal');
}

// Radii of horizontal displacement probes, height, initial bulk density and
// saturation rate. Closed bottles and empty tins sit higher than wet pulp.
const hulls={
  bottle:[.146,.041,.084,280,0],can:[.079,.037,.075,355,0],
  carton:[.185,.142,.135,535,1.2],paper:[.17,.128,.019,605,4],
  foam:[.124,.095,.077,176,0],bag:[.174,.129,.237,584,0],
  crate:[.324,.234,.372,752,.15], plank:[.36,.074,.074,591,.34],
  cup:[.081,.044,.093,410,.62],leaf:[.062,.031,.009,410,2.1],
  pallet:[.52,.384,.147,730,.22],bucket:[.166,.165,.255,677,0],
};

// Index the two moulded ends only. The paper wrap overlaps both shoulders
// and completely occludes the centre section. Creases catch light at the
// edges of each pressure ridge even when the sides are almost transparent.
function petGeometry() {
  const profile=[[0,-.097],[.03,-.112],[.041,-.104],[.041,-.086],
    [.036,-.08],[.041,-.073],[.041,-.055],[.036,-.049],[.041,-.043],
    [.041,-.028],[.041,.028],[.042,.046],[.036,.052],[.04,.058],
    [.037,.073],[.02,.092],[.016,.101],[.016,.114]];
  const shape=new T.LatheGeometry(profile.map(x=>new T.Vector2(...x)),10);
  const index=[];
  for(let i=0;i<shape.index.count;i+=6)if((i/6)%(profile.length-1)!==9)
    for(let j=0;j<6;j++)index.push(shape.index.getX(i+j));
  shape.setIndex(index);
  const p=shape.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const fold=Math.sin(197*x+119*z+y*113)*.052;
    const dent=.4*Math.exp(-Math.pow((y+.068)*56,2))*Math.max(0.,x/.039);
    const crease=y>.09?0:fold;
    const foot=y<-.103?.005*Math.cos(Math.atan2(x,z)*5):0;
    p.setXYZ(i,x*(1.-dent+crease)+.003*Math.sin(y*31),y+foot,z*(1.-.46*dent-crease));
  }
  shape.computeVertexNormals();
  return shape;
}

// Thin stamped parts share one chamfered block. Preserve a broad seam
// on the takeaway lid yet round only the very ends of the metal straps.
function pressing(){
  const p=[],uv=[],idx=[];
  for(const [height,width] of [[-.5,.436],[-.364,.5],[.39,.5],[.5,.443]]){
    const ring=p.length/3;
    for(let i=0;i<8;i++){
      const j=Math.floor(i/2),c=Math.cos(j*pi/2),s=Math.sin(j*pi/2);
      const x=width*(i%2?1:.82),z=width*(i%2?.82:1);
      p.push(x*c+z*s,height,z*c-x*s);
      uv.push(i/8,.5+height);
      if(ring){
        const a=ring+i,b=ring+(i+1)%8;
        idx.push(a-8,b-8,a,b-8,b,a);
      }
    }
  }
  for(let i=1;i<=6;i++)idx.push(0,i+1,i,24,24+i,25+i);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

// Each board uses a continuous stretch along the sawn grain. The board
// length, thickness and edge grain have different UV scales.
function salvage(){
  const g=new T.BoxGeometry(1,1,1),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const u=i<8?p.getZ(i)*.065:p.getX(i)*.39;
    const v=i>=8&&i<16?p.getZ(i)*.065:p.getY(i)*.045;
    uv.setXY(i,.321+v,.424+u);
  }
  return g;
}
function leafGeometry(){
  const g=new T.PlaneGeometry(2,2,2,2).rotateX(-pi/2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=p.getX(i);
    p.setXYZ(i,z,.73*z*z+.45*x*x+.35*x,-x);
  }
  g.computeVertexNormals();
  return g;
}

function crumple() {
  const mesh=new T.IcosahedronGeometry(1,1),v=mesh.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const f=1+.132*Math.cos(x*24+y*13+z*9)+.046*Math.sin(z*31);
    v.setXYZ(i,f*x,y*f+Math.sin(5*x)*.1,z*f);
  }
  mesh.computeVertexNormals();
  return mesh;
}

// A sodden page floats around the displaced water height. Its folded
// corner and the ridge along the centre catch a grazing reflection as
// the hull pitches. Twelve triangles, the same as the previous slab.
function foldedPage(){
  const g=new T.PlaneGeometry(1,1,3,2).rotateX(-pi/2);
  const p=g.attributes.position;
  const creases=[1.42,.05,.84,-.16,.36,-.2,.53,.26,.15,.4,.82,1.08];
  for(let i=0;i<p.count;i++){
    const corner=i===0?.045:i===11?-.033:0;
    p.setXYZ(i,p.getX(i)+corner,creases[i],p.getZ(i)+corner*.66);
  }
  g.computeVertexNormals();
  return g;
}

function packaging(k) {
  // Salt bloom, crushed folds, mineral tide marks and scratches remain
  // fixed on each wrapper as the object rolls through a patch of light.
  function soak(c,w,h,absorbent){
    const grad=c.createLinearGradient(0,0,w*.12,h);
    grad.addColorStop(.02,absorbent?'#5b453661':'#7a756629');
    grad.addColorStop(.53,'#907d6400');
    grad.addColorStop(.83,absorbent?'#69492644':'#3e352113');
    grad.addColorStop(1,absorbent?'#332e24bf':'#7163543d');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<290;i++){
      const x=w*(.5+.496*Math.sin(i*2.6713)),y=h*(.5+.493*Math.cos(i*7.865));
      const dark=absorbent?'#53361c4b':'#221e1a50';
      c.fillStyle=i%3===0?'#ffedcf6b':dark;
      c.fillRect(x,y,1+i%4,1+i%5);
      if(i%7===0){
        c.strokeStyle=dark;c.lineWidth=1+i%3;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+16*Math.sin(i),y+h*.118);c.stroke();
      }
    }
  }
  const wraps=k.canvas(512,544,(c,w,h)=>{
    c.save();
    h=160;
    c.fillStyle='#e0e8dc';c.fillRect(0,0,w,h);
    c.fillStyle='#256185';c.fillRect(0,10,w,h-20);
    c.fillStyle='#68adc0';c.fillRect(0,h-31,w,12);
    c.fillStyle='#dcecec';c.font='italic bold 58px sans-serif';c.fillText('RIVER',16,85);
    c.font='bold 16px sans-serif';c.fillText('NATURAL SPRING WATER',16,111);
    c.fillStyle='#eee6d6';c.fillRect(260,24,97,89);
    c.fillStyle='#193339';for(let i=0;i<25;i++)c.fillRect(268+i*3.2,32,1+i%2,62);
    c.fillStyle='#d3eced';for(let i=0;i<8;i++)c.fillRect(370,34+9*i,102+19*Math.sin(i),3);
    soak(c,w,h,false);
    c.restore();c.save();c.translate(0,168);
    h=240;c.scale(w/448,1);w=448;
    c.fillStyle='#e9dfd6';c.fillRect(0,0,w,h);
    c.fillStyle='#af2c1e';c.fillRect(0,9,w,221);
    c.strokeStyle='#ebb05c';c.lineWidth=6;c.beginPath();c.moveTo(0,191);c.bezierCurveTo(150,76,230,234,448,136);c.stroke();
    c.save();c.translate(21,167);c.rotate(-.31);
    c.fillStyle='#fff9d1';c.font='italic bold 89px serif';c.fillText('Cola',0,0);c.restore();
    c.fillStyle='#f6ead2';c.font='bold 17px sans-serif';c.fillText('EAST  FOURTH',48,55);
    c.fillRect(272,25,109,136);c.fillStyle='#1d2522';for(let i=0;i<11;i++)c.fillRect(280,36+i*10,85+6*Math.sin(i),3);
    c.fillStyle='#ebd5bd';c.fillRect(268,178,119,40);c.fillStyle='#271d1b';
    for(let i=0;i<33;i++)c.fillRect(276+i*3.1,181,1+i%2,31);
    soak(c,w,h,false);
    c.restore();c.save();c.translate(0,416);
    w=512;h=128;
    c.fillStyle='#286878';c.fillRect(0,0,w,h);
    c.fillStyle='#ede1c0';c.fillRect(0,21,w,86);
    for(const y of [3,109])for(let x=0;x<512;x+=16){
      c.fillRect(x,y,14,3);c.fillRect(x,y,3,14);c.fillRect(x,y+12,10,3);
      c.fillRect(x+6,y+6,10,3);c.fillRect(x+12,y,3,8);
    }
    c.fillStyle='#b8492e';
    c.font='bold 22px serif';c.textAlign='center';
    for(const x of [128,384]){
      c.fillText('ORCHARD',x,48);
      c.font='italic bold 43px serif';c.fillText('Coffee',x,87);
      c.font='bold 22px serif';
    }
    soak(c,w,h,true);c.restore();
  },{roughness:.38,metalness:.08});
  // All three cylindrical prints occupy the same instanced draw. Leave
  // a gutter on each side of every artboard for the smaller mip levels.
  wraps.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 printBand;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv.y=printBand.x+vMapUv.y*printBand.y;
    `);
  };
  const news=k.canvas(512,384,(c,w,h)=>{
    c.fillStyle='#b7ae93';c.fillRect(0,0,w,h);
    c.fillStyle='#31332f';c.font='bold 46px serif';c.fillText('THE   VILLAGER',28,64);
    c.fillRect(15,78,482,4);c.fillRect(15,89,482,1);
    c.font='bold 28px sans-serif';c.fillText('EAST RIVER AT RECORD HIGH',19,126);
    c.fillRect(18,145,193,109);
    c.fillStyle='#888276';for(let i=0;i<18;i++)c.fillRect(23+i*10,154,9,56+36*Math.sin(i*3.55));
    c.fillStyle='#453f34';for(let j=0;j<5;j++)for(let i=0;i<30;i++)if(j>1||i>16)c.fillRect(16+j*98,146+i*7,78+12*Math.sin(i+j),3);
    c.fillStyle='#604c3236';for(let i=0;i<58;i++)c.fillRect(Math.sin(i*.598)*248+249,174*Math.cos(i*32)+176,42,17);
    c.fillStyle='#7a3223';c.font='bold 14px sans-serif';
    c.fillText('EMERGENCY EDITION',330,28);
    c.fillStyle='#31281c40';c.fillRect(332,0,9,h);
    c.fillStyle='#e8dfb443';c.fillRect(341,0,5,h);
    soak(c,w,h,true);
  },{roughness:.41});
  const board=k.canvas(512,256,(c,w,h)=>{
    c.fillStyle='#ecd3a4';c.fillRect(0,0,w,h);
    c.fillStyle='#69421d22';for(let i=0;i<w;i+=4)c.fillRect(i,0,1,h);
    c.fillStyle='#c9b68d';c.fillRect(246,0,42,h);
    c.strokeStyle='#927444';c.lineWidth=4;c.strokeRect(7,9,499,239);
    c.fillStyle='#483424';c.font='bold 26px sans-serif';c.fillText('FRAGILE',23,188);
    c.font='bold 11px sans-serif';c.fillText('KEEP DRY   •   6 x 1 L',23,202);
    c.fillStyle='#f8ecd4';c.fillRect(323,67,146,99);
    c.fillStyle='#3b372f';for(let i=0;i<39;i++)c.fillRect(331+i*3.25,83,1+i%2,52);
    c.fillRect(336,143,72,6);
    soak(c,w,h,true);
  },{roughness:.55});
  const pet=new T.MeshStandardMaterial({roughness:.095,metalness:.11,transparent:true,opacity:.48,depthWrite:false});
  pet.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float glint=pow(max(0.,dot(ray,normalize(vec3(.31,.87,.26)))),18.);
      outgoingLight+=vec3(.68,.85,.96)*(.93*rim+glint*.88);
      diffuseColor.a=.34+.5*rim;
      #include <opaque_fragment>
    `);
  };
  const timber=k.mats.wood.clone();
  timber.defines={...k.mats.wood.defines};timber.vertexColors=false;
  return [pet,wraps,timber,news,board];
}

// Sample the solved palms once per scene frame. Store impacts in canal
// coordinates so the wake stays where the hand entered, even on a turn.
// The same fixed-size pools serve both bare hands and gloves.
export function paddleWake(k){
  const hands=[-1,1].map(side=>({side,p:new T.Vector3(),previous:new T.Vector3(),
    frame:-1,last:-Infinity,hit:-Infinity,pull:-Infinity,height:0,load:0,lastLoad:0,air:0}));
  const crests=Array.from({length:8},()=>({t:-Infinity,x:0,y:0,z:0,vx:0,vz:0,power:0}));
  let slot=0,until=-Infinity;
  function hand(i,t,p,load){
    const h=hands[i];
    h.p.copy(p);h.load=load;h.frame=t;
  }
  function draw(t,wind,cut,quality,swirls,drips,tmp,falling){
    if(cut){
      until=-Infinity;
      for(const a of crests)a.t=-Infinity;
      for(const h of hands){h.last=h.hit=h.pull=-Infinity;h.air=0}
    }
    for(const h of hands){
      if(h.frame!==t){h.last=-Infinity;h.air=0;continue}
      const {p,previous}=h,dt=t-h.last;
      const offset=p.y-levelAt(p.x,p.z,t,wind);
      if(dt>0&&dt<.16&&p.distanceToSquared(previous)<.36*.36){
        const vx=(p.x-previous.x)/dt,vz=(p.z-previous.z)/dt;
        const vy=(offset-h.height)/dt,speed=Math.hypot(vx,vy,vz);
        if(Math.abs(offset)<.103&&speed>.08){
          // The displaced ridge travels with a shallow sculling palm.
          const force=(1-Math.abs(offset)/.103)*Math.min(1,speed);
          swirls.set(p.x,p.z,.35,.29,Math.atan2(-vz,vx),-.6,vx*force,vz*force,force);
        }
        if((offset<0)!==(h.height<0)&&t-h.hit>.135){
          // Interpolate the crossing between consecutive samples. The
          // fingertips shedding a film throw less water than the catch.
          const u=h.height/(h.height-offset);
          const a=crests[slot++%crests.length];
          a.x=previous.x+vx*dt*u;a.z=previous.z+vz*dt*u;
          a.t=h.hit=t-dt*(1-u);until=t+1.06;
          a.y=levelAt(a.x,a.z,a.t,wind);
          a.vx=.26*vx;a.vz=.26*vz;
          a.power=clamp(.12+.71*Math.abs(vy)+.16*speed,.14,1.23)*(vy<0?1:.72);
          if(vy<0){
            h.air+=5*a.power;
            if(vy<-.11&&speed>.24&&t-h.pull>.32){
              h.pull=t;
              k.waterField?.paddle?.(h.side,speed,0);
            }
          }
        }
        // Underwater the hands never cross the surface. Trigger on the
        // pressure stroke instead. Avoid a second cue after a surface catch.
        if(h.lastLoad<.65&&h.load>=.65&&offset<-.078&&speed>.28&&t-h.pull>.62){
          h.pull=t;
          k.waterField?.paddle?.(h.side,speed,-offset);
        }
        // Entrained air off the leading edge and small beads released
        // during the pull. Integrate by distance, including low frame rates.
        if(offset<0&&k.depths?.releaseAir){
          h.air+=dt*h.load*clamp(speed-.39,0,2.7)*(quality===0?3.2:5.1);
          while(h.air>=1){
            h.air--;
            const a=t*37+h.air*2.4;
            k.depths.releaseAir(p.x+.046*Math.cos(a),p.y-.021,p.z+.046*Math.sin(a),
              .22*vx,.18*vy,.22*vz,.0018+.0034*Math.cos(a*3.3)**2);
          }
        }else h.air=0;
      }else if(dt!==0)h.air=0;
      previous.copy(p);h.height=offset;h.lastLoad=h.load;h.last=t;
    }
    if(t>until)return falling;
    for(const a of crests){
      const age=t-a.t;
      if(age<0||age>1.06)continue;
      const r=.13+Math.sqrt(age)*(.45+.41*a.power);
      swirls.set(a.x,a.z,r,r*.92,Math.atan2(-a.vz,a.vx),age*1.36+.001,0,0,a.power);
      if(age>.47||a.power<.24)continue;
      const n=Math.ceil((quality===0?6:12)*Math.min(1,a.power));
      for(let i=0;i<n;i++){
        const speed=(.78+1.03*((i*7)%13)/13)*a.power;
        const y=a.y+.008+age*(speed-4.905*age);
        if(y<-.045)continue;
        const angle=a.t*2.87+2.399963*i,d=.043+age*(.19+.12*(i%4))*a.power;
        const x=a.x+a.vx*age+d*Math.cos(angle),z=a.z+a.vz*age+d*Math.sin(angle);
        if(y<.042&&y<levelAt(x,z,t,wind))continue;
        const size=(.0016+.0024*((i*5)%11)/11)*Math.sqrt(a.power);
        tmp.position.set(x,y,z);
        tmp.scale.set(size,size*(1+.64*Math.abs(speed-9.81*age)),size);
        tmp.updateMatrix();drips.setMatrixAt(falling++,tmp.matrix);
      }
    }
    return falling;
  }
  return {hand,draw,stamps:crests.length+2,drops:crests.length*12};
}

function litter(k,uniforms,renderer,camera) {
  const view=new T.Frustum(),wide=new T.Matrix4(),volume=new T.Sphere();
  const {rand, pick,scene}=k;
  const batches=[],bodies=[],parts=[];
  const containers=[
    pressing(),new T.CylinderGeometry(1,1,1,8),
    new T.CylinderGeometry(1,.72,1,12,1,true),
    crumple(),leafGeometry(),
    petGeometry(),new T.CylinderGeometry(1,1,1,12,1,true),
    salvage(),foldedPage(),new T.BoxGeometry(1,1,1),
  ];
  const tmp=new T.Object3D(), frame=new T.Matrix4(), tm=new T.Matrix4();
  const colors=[0x84342b,0xa43c32,0x548398,0x597a5c,0xddd7c0];
  function spawn(type,x,z,scale=1,angle=rand()*tau) {
    const [a,b,h,density,rate]=hulls[type];
    const sid=rand();
    const f=scale*(.89+rand()*.28);
    const mass=8*a*b*h*.5*density*f*f*f;
    const body={type,x,z,y:0,r:Math.max(a,b)*f*.92,a:a*f,b:b*f,h:h*f,mass,density,rate,
      angle,vy:0,vx:0,vz:0,omega:0,pitch:0,roll:0,seed:sid*100,parts:[],f};
    bodies.push(body);
    function part(g,c,x0,y,z0,w,v,d,rx=0,ry=0,rz=0,detail=false) {
      tmp.position.set(x0,y,z0);
      tmp.scale.set(w,v,d);
      tmp.rotation.set(rx,ry,rz);
      tmp.updateMatrix();
      const p={g,tint:new T.Color(c),m:tmp.matrix.clone(),detail};
      if(g===6){
        const [top,height]=type==='bottle'?[0,160]:type==='can'?[168,240]:[416,128];
        p.v0=1-(top+height-3)/544;p.dv=(height-6)/544;
      }
      parts.push(p); body.parts.push(p);
    }
    const wood=[0xd7ae8a,0xe0c2a2,0xf8d9ba,0xdebd95,0xcda984];
    const label=pick(colors);
    switch(type) {
      case 'bottle':
        part(5,pick([0xbcd0cf,0xaec2d5,0xe1e2cf]),0,0,0,1,1,1,0,0,-pi/2);
        part(6,sid>.5?0xfaffff:0xd6d3c4,0,.001,0,.044,.064,.043,.05,-.48,-pi/2);
        part(1,label,.122,.004,0,.019,.024,.019,0,0,-pi/2);
        part(1,0xe0ddcb,.11,.003,0,.019,.0032,.019,0,0,-pi/2);
        break;
      case 'can':
        part(6,0xfcfcfa,0,0,0,.038,.132,.038,0,.26,pi/2);
        for(const s of [-1,1])part(1,0xcecfce,s*.069,0,0,.038,.006,.038,0,0,pi/2);
        part(1,0x828580,.072,0,0,.033,.003,.033,0,0,pi/2,true);
        part(1,0x26201b,.074,.016,0,.009,.003,.013,0,0,pi/2,true);
        part(0,0xbabcb2,.075,-.006,0,.004,.022,.013,0,0,0,true);
        part(1,0x646962,.077,-.01,0,.005,.001,.004,0,0,pi/2,true);
        break;
      case 'carton':
        // Split corrugation, a collapsed top flap and a strip of parcel
        // tape. The hinge line is the upper long edge of the wet end.
        part(9,0xa17e59,0,-.043,0,.364,.012,.282);
        part(9,0xd1b894,-.141,.044,0,.007,.2,.278,0,0,-.4);
        part(9,0x926d47,.012,.01,-.137,.354,.119,.008,.31);
        part(9,0xe8c796,.013,.005,.146,.332,.111,.007,.22,.063);
        part(9,0xa88659,.167,.006,.004,.012,.106,.267,0,0,.22);
        part(9,0xe0c3a1,-.05,.14,0,.104,.007,.278,0,0,.074);
        part(0,0xb79b72,-.023,.146,0,.031,.003,.274,0,0,.074,true);
        part(9,0xb49a71,.064,.058,-.093,.19,.008,.122,-.19,.027);
        break;
      case 'paper':
        part(8,0xf8eede,0,.003,0,.341,.012,.256,0,.08,0);
        break;
      case 'foam':
        part(0,0xc6c5b5,0,-.021,0,.208,.048,.162);
        part(0,0xf8f5e8,0,.016,0,.22,.039,.171);
        part(0,0xe7e4db,0,.003,0,.249,.008,.187);
        part(0,0xe7e4da,0,.039,0,.174,.015,.136);
        for(const z of [-1,1]){
          part(0,0xeae8dc,.007,.004,z*.095,.046,.015,.013,0,0,0,true);
          part(0,0xd4cfb8,.003,.047,z*.023,.068,.002,.009,0,0,0,true);
        }
        break;
      case 'bag': {
        const bag=pick([0x232326,0x1d2125,0xd5d1bf,0xa8b5b4]);
        part(3,bag,0,-.038,0,.167,.131,.128,.64,0,.11);
        part(3,bag,-.055,.015,.038,.118,.093,.088,-.37,0,-.26);
        part(3,bag,.042,.108,.021,.034,.064,.017,0,0,-.59,true);
        part(3,bag,.006,.118,.014,.029,.056,.026,0,0,.56,true);
        part(1,0x74674d,.019,.092,.021,.035,.012,.034);
        break;
      }
      case 'pallet':
      case 'crate':{
        const crate=type==='crate';
        for(let i=0;i<6;i++)part(7,pick(wood),0,-h*.5+.021,b*(i-2.5)/3,a*2,.04,b*.274);
        for(let s of [-1,1]) {
          if(crate) {
            for(let i=0;i<3;i++){
              part(7,pick(wood),s*(a-.014),i*.12-.107,0,b*2-.05,.086,.025,0,pi/2);
              part(7,pick(wood),0,i*.12-.107,s*(b-.014),2*a,.087,.024);
            }
            for(let q of [-1,1]){
              const x=s*(a-.05),z=q*(b-.049);
              part(7,pick(wood),x,.017,z,h-.036,.046,.046,0,0,pi/2);
              part(0,0x635846,x,.145,q*(b-.001),.067,.058,.006,0,0,0,true);
              for(const u of [-1,1])part(1,0x91816a,x+.02*u,.143,q*(b+.003),.004,.004,.004,pi/2,0,0,true);
            }
            part(7,0xe1bc8f,0,.182,s*(b-.023),a*2,.014,.047);
          }else{
            part(7,pick(wood),s*a*.74,0,0,b*2,.067,.088,0,pi/2);
          }
        }
        if(!crate){
          part(7,0xb99e7b,0,0,0,b*2,.067,.086,0,pi/2);
          for(let i=0;i<6;i++){
            const z=b*(i-2.5)/3,short=i===4?.093:0;
            part(7,pick(wood),-short,h*.5-.02,z,(a-short)*2,.04,b*.264,0,i===4?.018:0);
            for(const s of [-1,0,1])if(!short||s!==1)part(1,0x5d4e3b,s*a*.74,h*.5,z,.005,.004,.005,0,0,0,true);
          }
        }
        break;
      }
      case 'plank':
        part(7,pick(wood),0,0,0,.713,.073,.142);
        part(7,0x987250,-.383,.026,-.047,.067,.021,.026,.07,.14,0,true);
        part(1,0x50382c,.242,.037,.009,.007,.005,.007,0,0,0,true);
        part(1,0x785746,-.307,.054,.023,.0028,.04,.0028,0,0,.26,true);
        break;
      case 'cup':
        part(2,0xcfbf9e,0,0,0,.045,.146,.045,0,0,1.571);
        part(6,0xf7e5c9,0,0,0,.042,.057,.042,0,0,1.571);
        part(1,0xf2ead5,-.074,0,0,.048,.01,.048,0,0,1.571);
        part(1,0xc3bca8,.072,0,0,.033,.005,.033,0,0,1.571);
        part(1,0xebe8da,-.08,0,0,.042,.01,.042,0,0,1.571,true);
        part(1,0x3e341b,-.086,.029,0,.005,.003,.01,0,0,1.571,true);
        break;
      case 'leaf':
        part(4,pick([0xffbf56,0xffac45,0xfbd08f,0xb8a067,0xc8f478,0xffefa2]),0,.003,0,.057,.008,.04);
        break;
      case 'bucket':
        part(2,label,0,0,0,.159,.249,.159);
        part(1,0x957b56,0,.127,0,.165,.012,.165);
        part(1,0x242825,0,.134,0,.149,.004,.149);
        part(1,0x85745d,0,-.124,0,.117,.009,.117);
        for(const y of [.088,.107])part(1,label,0,y,0,.161,.006,.161,0,0,0,true);
        for(const s of [-1,1]){
          part(1,0xb2a488,s*.16,.079,0,.014,.021,.014,0,0,pi/2,true);
          part(1,0x776c59,s*.133,.131,.089,.003,.22,.003,1.065,0,s*.34,true);
        }
        part(1,0x968874,0,.181,.177,.003,.202,.003,0,0,pi/2,true);
        part(1,0x554b40,0,.181,.177,.009,.089,.009,0,0,pi/2,true);
        break;
    }
  }

  // Denser wrack lines along dock edges, with open lanes mid-channel.
  for(const [name,x,z,scale] of [
    ['carton',-6.45,-3.24,1.45],['bottle',-5.94,-3.08,1.66],['foam',-5.25,-5.06,1.35],['can',-.65,-3.59,1.53],
    ['bottle',-6.38,-5.34,1.43],['bag',-.91,-5.61,1.23],['paper',2.27,-7.2],
    ['plank',-1.8,-14.47],['cup',-6.96,-3.05,1.16],['crate',-3.72,-10.56],['bucket',5.5,-6.7],
    ['pallet',3.89,-18.1],['bag',4.63,-13.09],['bottle',-4.19,-6.3,1.33],['can',-6.53,-7.64],
    ['bottle',-2.51,-3.53,1.64],['paper',-2.11,-3.77,1.38],['carton',-.38,-8.22,1.29],
    ['bottle',-1.04,-8.77,1.22],['cup',.25,-6.8,1.18],['can',-4.04,-7.93,1.24],
  ])spawn(name,x,z,scale);
  for(let i=0;i<144;i++){
    const z=9-108*rand();
    let x=(rand()<.5?1:-1)*(rand()<.63?4.2+2.4*rand():rand()*5.26);
    if (z>-9 && z<.5 && x<1.9) continue;
    spawn(pick(['bottle','can','bag','foam','bottle','cup','plank','paper','paper','carton','can','bag','cup','bucket']),x,z);
  }
  for(let i=0;i<42;i++) {
    const x=rand()*12.9-6.45,z=rand()*107-98;
    for(let j=0;j<6;j++)spawn('leaf',x+rand()*1.16-.54,z+rand()*2-1);
  }
  const labels=packaging(k);
  const printBand=new T.InstancedBufferAttribute(new Float32Array(parts.filter(p=>p.g===6).length*2),2);
  containers[6].setAttribute('printBand',printBand.setUsage(T.DynamicDrawUsage));
  for (let g=0;g<containers.length;g++) {
    const list=parts.filter(p=>p.g===g);
    const mat=g===4?new T.MeshStandardMaterial({map:k.mats.leaf.map,alphaTest:.37,side:T.DoubleSide,roughness:.38}):
      labels[g-5]||new T.MeshStandardMaterial({roughness:g===1?.24:g===3?.16:.61,metalness:g===1?.13:0});
    const mesh=new T.InstancedMesh(containers[g],mat,list.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    if(list.length)mesh.setColorAt(0,list[0].tint);
    mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
    mesh.count=0;
    if(g===5)mesh.renderOrder=2;
    batches.push(mesh);
    scene.add(mesh);
  }

  const pillars=k.pilings||[];
  const drains=[[-7.13,-4.2],[7.12,-9.3],[-7.15,-18.8],[7.14,-32.2],[-7.17,-61.8],[7.15,-78.4]];
  // Observation only. Audio samples the same wave field as the hulls, and
  // sees pre-impulse contact speeds before the solver dissipates them.
  const palms=paddleWake(k);
  const field=k.waterField={levelAt,pillars,drains,bodies,contact:null,drop:null,hand:palms.hand};
  let previousT=-Infinity,playerX=0,playerZ=0,playerVX=0,playerVZ=0;
  for (let i=0;i<drains.length;i++) {
    const [x,z]=drains[i], side=Math.sign(x);
    k.rod([side*9.97,.55,z],[x,.55,z],.061,0xb68b69,'iron',10);
    for(const bx of [7.81,9.21]){
      k.rod([side*(bx-.03),.55,z],[side*(bx+.03),.55,z],.077,0x796955,'metal',10);
      for(const q of [-1,1]) {
        k.box(side*bx,.733,z+.071*q,.035,.385,.023,0x7e6955,'iron');
        k.box(side*bx,.921,z+.071*q,.192,.027,.086,0x876857,'metal');
      }
    }
    k.cyl(x,.47,z,.062,.173,0xa58473,'iron',10);
    k.ball(x,.55,z,.063,.063,.063,0x87654e,'metal',8);
    k.cyl(x,.39,z,.073,.035,0x755646,'iron',10);
    k.cyl(x,.37,z,.046,.009,0x201e1c,'plain',10);
  }
  // One instanced spray. A soft highlight and a transparent centre keep
  // fast droplets legible even as the lens breaks the surface.
  const drips=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{gain:{value:1}},
    vertexShader:`
      varying vec2 st;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        st=position.xy;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float gain;
      void main(){
        float r=dot(st,st);
        float edge=1.-smoothstep(.48,1.,r);
        float glint=1.-smoothstep(.06,.48,length(st-vec2(-.18,.4)));
        float ring=1.-smoothstep(.0,.47,abs(.52-r));
        vec3 tint=mix(vec3(.091,.158,.173),vec3(.64,.85,.94),.36+.36*st.y);
        gl_FragColor=vec4((tint+glint*1.4)*gain,(.105+ring*.19+glint*.54)*edge);
      }`
  }),drains.length+84+8*9+palms.drops);
  drips.instanceMatrix.setUsage(T.DynamicDrawUsage);
  drips.layers.set(1);drips.renderOrder=8;
  drips.frustumCulled=false; scene.add(drips);
  const swirls=contacts(renderer,uniforms,bodies.length+pillars.length+drains.length+3+88+palms.stamps);
  let splashX=0,splashZ=0,born=-100,force=0,under=false,wasAfloat=false;
  const lastLens=new T.Vector3(0,50,0);
  const region=[
    [-7.7,-2.36,-.06,6.36], [-7.73,-5.56,-25.1,-19.9],
    [5.5,7.7,-17.1,-12.9],[5.5,7.7,-62.1,-56.9],[5.3,7.7,-27.15,-23.85],
  ];
  // Keep the shallow, exposed section of the hinged launch clear of hulls.
  const slip=k.ramps?.find(r=>r.launch);
  if(slip)region.push([slip.start.x-1.34,slip.start.x,slip.start.z-slip.width/2,slip.start.z+slip.width/2]);
  for (const [x,z,r] of pillars) if(Math.abs(x)<7.8) region.push([x-r,x+r,z-r,z+r]);
  // Two-metre strips along the canal form a broad phase for both timber
  // and moving debris. No per-frame allocation in the contact solver.
  const band=z=>clamp(Math.floor((z+104)*.5),0,61);
  const soft=Array.from({length:62},()=>[]);
  const solid=Array.from({length:62},()=>[]);
  for(const r of region) for(let i=band(r[2]-.8);i<=band(r[3]+.8);i++) solid[i].push(r);
  function separate(a,b,r,vx,vz,bounce=.28,player=false) {
    const q=vx*vx+vz*vz;
    if(q>=r*r || q<.00000001) return;
    const d=Math.sqrt(q),nx=vx/d,nz=vz/d;
    const w=b?b.mass/(a.mass+b.mass):1;
    const overlap=r-d, speed=(a.vx-(b?b.vx:0))*nx+(a.vz-(b?b.vz:0))*nz;
    // An impact with a swimmer transfers a fraction of the relative
    // closing speed. The hollow can yields well before a waterlogged skid.
    const push=player?clamp(playerVX*nx+playerVZ*nz,0,2.8)*.39/(1+.045*a.mass):0;
    const force=Math.max(push-speed,0)*(1+bounce);
    if(field.contact && a.type!=='leaf' && b?.type!=='leaf' &&
        (a.x-cameraPosition.x)**2+(a.z-cameraPosition.z)**2<256){
      const closing=player?playerVX*nx+playerVZ*nz-speed:-speed;
      if(closing>.006){
        const tangent=Math.abs((a.vx-(player?playerVX:b?.vx||0))*nz-(a.vz-(player?playerVZ:b?.vz||0))*nx);
        field.contact(a,b,a.x-nx*a.r,a.z-nz*a.r,closing,tangent,player);
      }
    }
    if(force>0&&a.type!=='leaf'){
      const spin=(nz*Math.cos(a.angle)+nx*Math.sin(a.angle))*(a.a-a.b)/a.r;
      a.omega=clamp(a.omega+spin*force*w,-.55,.55);
    }
    a.x+=nx*overlap*w;a.z+=nz*overlap*w;
    a.vx+=nx*force*w;a.vz+=nz*force*w;
    if(b) {
      b.x-=nx*overlap*(1-w); b.z-=nz*overlap*(1-w);
      b.vx-=nx*force*(1-w); b.vz-=nz*force*(1-w);
    }
  }
  function walls(o) {
    for(const [x1,x2,z1,z2] of solid[band(o.z)]) {
      if(o.z<z1-o.r||o.z>z2+o.r||o.x<x1-o.r||o.x>x2+o.r) continue;
      let dx=o.x-clamp(o.x,x1,x2),dz=o.z-clamp(o.z,z1,z2);
      if(!dx&&!dz) {
        const min=Math.min(o.x-x1,x2-o.x,o.z-z1,z2-o.z);
        if(min===o.x-x1)o.x=x1-o.r;
        else if(min===x2-o.x)o.x=x2+o.r;
        else if(min===o.z-z1)o.z=z1-o.r;
        else o.z=z2+o.r;
      } else separate(o,null,o.r,dx,dz);
    }
    o.x=clamp(o.x,-7.49+o.r,7.49-o.r);
    o.z=clamp(o.z,-99.85+o.r,11.9-o.r);
  }
  bodies.forEach(walls);
  let started=false;
  return function move(t,dt,wind,feet,forward,quality,sealed) {
    const swimming=feet && feet.y<.08 && feet.y>-1.98;
    const step=Math.min(.06,dt);
    if(swimming && step>0 && (feet.x-playerX)**2+(feet.z-playerZ)**2<.25){
      playerVX=(feet.x-playerX)/step; playerVZ=(feet.z-playerZ)/step;
    }else playerVX=playerVZ=0;
    playerX=swimming?feet.x:Infinity; playerZ=swimming?feet.z:Infinity;
    for(const mesh of batches)mesh.count=0;
    const detailRange=quality===0?4.7:quality===1?7.4:11.9;
    swirls.begin(cameraPosition,forward,quality,sealed);
    const immersed=cameraPosition.y<.08&&levelAt(cameraPosition.x,cameraPosition.z,t,wind)-cameraPosition.y>(under?-.042:.045);
    const afloat=k.dive?.swimming;
    const cut=lastLens.distanceToSquared(cameraPosition)>3.25||t<previousT;
    if(cut)born=-100;
    else if((afloat&&!wasAfloat)||(under!==immersed&&afloat)){
      force=clamp(Math.abs(lastLens.y-cameraPosition.y)/Math.max(.012,dt)*.21+.44,.58,1.4);
      splashX=cameraPosition.x;splashZ=cameraPosition.z;born=t;
    }
    under=immersed;wasAfloat=afloat;lastLens.copy(cameraPosition);
    // Hold the motion of every floating object, including those behind
    // the player. Stream instance attributes only for hulls inside the
    // guard band shared by the primary view and the canal reflection.
    wide.copy(camera.projectionMatrix);
    wide.elements[0]*=.77;wide.elements[5]*=.77;
    view.setFromProjectionMatrix(wide.multiply(camera.matrixWorldInverse));
    for(let i=0;i<soft.length;i++)soft[i].length=0;
    for(let i=0;i<bodies.length;i++){
      const o=bodies[i],{x,z,a,b,h,seed}=o;
      const dist=(x-cameraPosition.x)**2+(z-cameraPosition.z)**2;
      const near=dist<34*34;
      const rho=Math.min(902,o.density+t*o.rate),exposed=1-rho*.001;
      const lx=.041*Math.sin(z*.67+t*.138)+.029*Math.cos(z*.22+x)+.044*exposed*wind;
      const lz=.044*Math.cos(x*.61+t*.068)-.033*Math.sin(z*.48-.098*t)-.006;
      const drag=1-Math.exp(-step*(.42+.26/Math.sqrt(o.mass+.02)));
      o.vx+=(lx-o.vx)*drag;o.vz+=(lz-o.vz)*drag;
      o.x+=o.vx*step;o.z+=o.vz*step;
      o.omega+=(.079*Math.cos(seed+x*.58+t*.5)*Math.sin(z*.46+t*.41)-o.omega)*drag;
      o.angle+=clamp(o.omega,-.34,.34)*step;
      if(near) {
        if(swimming) separate(o,null,.28+o.r,o.x-feet.x,o.z-feet.z,.28,true);
        for(let bucket=band(o.z-o.r-.62);bucket<=band(o.z+o.r+.62);bucket++) {
          const strip=soft[bucket];
          for(let j=0;j<strip.length;j++) {
            const other=strip[j], r=other.r+o.r, dz=o.z-other.z;
            if(Math.abs(dz)<r) separate(o,other,r,o.x-other.x,dz);
          }
        }
      }
      walls(o);
      soft[band(o.z)].push(o);
      const range=o.type==='leaf'?22:quality===0?35:quality===1?51:76;
      if(dist>=range*range)continue;
      // A body out of view still drifts and collides. Beyond the near
      // field neither its hull probes nor its patch can reach this frame.
      volume.center.set(o.x,0,o.z);
      volume.radius=o.r*1.55+.34;
      const onscreen=!sealed&&view.intersectsSphere(volume);
      if(!near&&!onscreen)continue;
      const A=Math.cos(o.angle),B=Math.sin(o.angle);
      let surface=levelAt(o.x,o.z,t,wind), u=0, v=0;
      if(near) {
        const xa=levelAt(o.x+a*A,o.z-a*B,t,wind),xb=levelAt(o.x-a*A,o.z+a*B,t,wind);
        const za=levelAt(o.x+b*B,o.z+b*A,t,wind),zb=levelAt(o.x-b*B,o.z-b*A,t,wind);
        surface=(surface*2+xa+xb+za+zb)/6;
        u=(xa-xb)/(2*a);v=(zb-za)/(2*b);
      }
      const target=surface+h*(.5-rho/1000);
      if(!started || !near) o.y=target;
      // Damped Archimedes spring with stiffness inversely proportional to
      // draft. Capped to remain stable with irregular frame intervals.
      const stiffness=clamp(9810/(rho*h),26,155), decay=2*Math.sqrt(stiffness)*.62;
      if(near){
        const ss=step*.5;
        for(let j=0;j<2;j++) {
          o.vy+=(clamp(target-o.y,-h,h)*stiffness-decay*o.vy)*ss;
          o.y+=o.vy*ss;
        }
      }
      const inertia=1-Math.exp(-step*(6-.8*Math.min(4,o.mass)));
      o.pitch+=(v-o.pitch)*inertia;
      o.roll+=(u-o.roll)*inertia;
      if(dist<625 && o.type!=='leaf')swirls.set(o.x,o.z,a+.29,b+.22,o.angle,-.6,
        o.vx-lx,o.vz-lz,Math.min(1,Math.abs(o.vy)*24));
      if(!onscreen)continue;
      // Limit the list of a long floating load by its available freeboard.
      // Saturating paper follows the local wave slope with no static trim.
      const rise=h*Math.min(.36,exposed);
      tmp.rotation.set(o.pitch+Math.min(.13,rise/b)*Math.sin(seed),o.angle,
        o.roll+Math.min(.18,rise/a)*Math.cos(seed*.91),'YXZ');
      if(o.type==='leaf'||o.type==='paper')tmp.rotation.set(v,o.angle,u,'YXZ');
      tmp.position.set(o.x,o.y,o.z);
      tmp.scale.setScalar(o.f*Math.min(1,(range-Math.sqrt(dist))*.14));tmp.updateMatrix();
      frame.copy(tmp.matrix);
      for(const p of o.parts){
        if(p.detail&&dist>detailRange*detailRange)continue;
        const mesh=batches[p.g],idx=mesh.count++;
        if(p.g===6)printBand.setXY(idx,p.v0,p.dv);
        mesh.setColorAt(idx,p.tint);
        mesh.setMatrixAt(idx,tm.multiplyMatrices(frame,p.m));
      }
    }
    if(swimming)swirls.set(feet.x,feet.z,1.31,1.31,0,0,playerVX,playerVZ);
    for(const [x,z,r] of pillars) {
      if((x-cameraPosition.x)**2+(z-cameraPosition.z)**2<625) swirls.set(x,z,r*3.6+.21,r*3.87+.22,0,-1);
    }
    let falling=0;
    tmp.quaternion.identity();
    // Reuse the drain spray pool and the near-field ripple atlas.
    const age=t-born;
    if(age<1.36){
      const extent=.16+Math.sqrt(age)*1.36;
      swirls.set(splashX,splashZ,extent,extent,0,age+.001);
      if(age>.085)swirls.set(splashX,splashZ,extent*.68,extent*.68,0,age-.084);
      if(age<.9)for(let i=0;i<(quality===0?36:84);i++){
        const angle=2.399963*i,velocity=(1.28+1.87*((i*67)%83)/83)*force;
        const y=.018+age*(velocity-4.905*age);
        if(y<0)continue;
        const size=.00088+.0035*((i*23)%31)/31;
        const r=.18+.147*((i*41)%53)/53+(.38+.84*((i*11)%43)/43)*age;
        tmp.position.set(splashX+r*Math.cos(angle),y,splashZ+r*Math.sin(angle));
        tmp.scale.set(size,size*(1.+Math.abs(velocity-9.81*age)*.58),size);
        tmp.updateMatrix();drips.setMatrixAt(falling++,tmp.matrix);
      }
    }
    for(let i=0;i<drains.length;i++) {
      const [x,z]=drains[i];
      const age=(t+i*3.481)%(1.55+i*.29);
      if(age<.276) {
        tmp.position.set(x,.37-4.905*age*age,z);
        tmp.scale.set(.01,.015+.031*age,.01); tmp.updateMatrix();
        drips.setMatrixAt(falling++,tmp.matrix);
      }else if(age<1.41) {
        if(age-.276<t-previousT && t-previousT<.25) field.drop?.(x,z,i);
        const extent=.032+(age-.276)*.48;
        swirls.set(x,z,extent,extent,0,age);
      }
    }
    falling=palms.draw(t,wind,cut,quality,swirls,drips,tmp,falling);
    if(k.litter&&!sealed)falling=k.litter.surface(swirls,drips,tmp,falling,quality);
    previousT=t;
    drips.count=falling;drips.visible=!sealed&&falling>0;
    if(drips.visible){
      drips.material.uniforms.gain.value=.085+.915*(k.weather?.daylight??1)+(k.weather?.flash||0);
      drips.instanceMatrix.clearUpdateRanges();
      drips.instanceMatrix.addUpdateRange(0,16*falling);
      drips.instanceMatrix.needsUpdate=true;
    }
    swirls.commit();
    for(const m of batches){
      m.visible=m.count>0;
      if(m.visible){
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
      }
    }
    if(batches[6].visible)printBand.needsUpdate=true;
    started=true;
  }
}

const cameraPosition=new T.Vector3();
// Rasterize a camera-local field of flow gradients, occlusion and foam.
// The visible water samples this field before computing its reflected ray.
// A single instanced pass handles all hulls, piles and impacting drops.
function contacts(renderer,uniforms,n) {
  const floatRT=renderer.extensions.has('EXT_color_buffer_float');
  const patch=new T.WebGLRenderTarget(384,384,{
    type:floatRT?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false
  });
  uniforms.disturbance.value=patch.texture;
  const origin=uniforms.patchCenter.value;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material=new T.ShaderMaterial({
    uniforms:{sec:uniforms.sec,patchCenter:uniforms.patchCenter},
    transparent:true, depthWrite:false,depthTest:false,
    blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec2 patchCenter;
      varying vec2 st, axis, world, radius;
      varying vec3 slip;
      varying float impact;
      void main(){
        st=uv*2.-1.;
        impact=instanceMatrix[3].y;
        axis=normalize(instanceMatrix[0].xz);
        vec2 span=vec2(length(instanceMatrix[0].xz),length(instanceMatrix[2].xz));
        radius=impact<-.85?max(vec2(.14),(span-.21)/3.7/span):
          impact<0.?(span-vec2(.29,.22))/span:vec2(.228);
        slip=instanceMatrix[1].xyz;
        vec4 p=instanceMatrix*vec4(position,1.);
        world=p.xz;
        gl_Position=vec4((p.xz-patchCenter)*(2./19.),0.,1.);
      }`,
    fragmentShader:`
      varying vec2 st, axis, world, radius;
      varying vec3 slip;
      varying float impact;
      uniform float sec;
      void main(){
        float dist=length(st);
        if(dist>1.)discard;
        float phase=sec*1.83+dot(world,vec2(2.89,4.54));
        float r=dist+.045*sin(phase*1.3+st.x*4.7)*cos(st.y*6.-phase);
        float fade=1.-smoothstep(.28,.97,r);
        vec2 q=vec2(st.x,-st.y);
        vec2 radial=mat2(axis,-axis.y,axis.x)*q/max(.03,dist);
        // Anisotropic waterline and ambient occlusion. A floating plank
        // displaces a ribbon of water, a pail a circle of similar width.
        float edge=length(st/radius);
        float hull=1.-smoothstep(.64,1.91,edge);
        float crest=sin(30.*r-phase*2.);
        float slope=crest*.062*fade;
        float foam=max(0.,crest-.31)*fade;
        if(impact>0.) {
          float pulse=1.-smoothstep(.04,.25,abs(dist-.76));
          float wave=sin(dist*31.-.75)*pulse*(1.-smoothstep(.4,1.45,impact));
          if(slip.z>0.)wave*=slip.z;
          slope=.104*wave;
          foam=.37*max(0.,wave);
          hull=0.;
        }
        else if(impact<-.85) {
          // A stalled current wraps around the leading face of a post.
          // Bias the surface normal into the meniscus at the timber.
          float upwash=smoothstep(-.2,1.,sin(phase*.91+st.y*2.));
          slope=slope*(.74+.65*upwash)-.12*hull*fade;
          foam*=.46+.78*upwash;
          foam+=upwash*(1.-smoothstep(.16,.53,abs(edge-1.)))*.73;
        }else{
          // A moving body pushes a small bow ridge and leaves a pair of
          // trailing wakes. Keep the crest aligned to drift relative to
          // the local current, independent of the yaw of the hull.
          float speed=length(slip.xy);
          float front=dot(radial,slip.xy)/max(.015,speed);
          float thrust=smoothstep(.012,impact<0.?.38:1.5,speed);
          float train=1.-smoothstep(.045,.223,abs(front+.723));
          float moving=thrust*(train+.47*max(front,0.));
          float heave=.23+.51*slip.z+.43*thrust;
          slope=slope*heave+.07*fade*moving*crest-.05*hull;
          foam=foam*heave*.45+fade*moving*(.44+.28*crest);
        }
        gl_FragColor=vec4(radial*slope,hull*.52,foam);
      }`
  });
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-pi/2),material,n);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  const helper=new T.Object3D(),clearColor=new T.Color();
  let active=0,visible=true,latest=-100;
  return {
    begin(eye,forward,quality,sealed) {
      active=0;
      visible=!sealed&&eye.y<12.&&(eye.y<.064?forward.y>-.67:forward.y<.57);
      if(!visible) {origin.set(1e4,1e4);return;}
      const side=[224,384,576][quality],snap=19/side;
      const stamp=uniforms.sec.value;
      const close=Math.abs(origin.x-eye.x-forward.x*4)<.53 && Math.abs(origin.y-eye.z-forward.z*4)<.53;
      if(side===patch.width && close && stamp>=latest && stamp-latest<[.047,.029,.014][quality]) {
        visible=false;
        return;
      }
      latest=stamp;
      if(side!==patch.width)patch.setSize(side,side);
      origin.set(Math.round((eye.x+forward.x*4)/snap)*snap,Math.round((eye.z+forward.z*4)/snap)*snap);
    },
    set(x,z,w,d,a,impact=0,vx=0,vz=0,heave=0) {
      if(!visible || Math.abs(x-origin.x)>10.75 || Math.abs(z-origin.y)>10.75)return;
      helper.position.set(x,impact,z);helper.scale.set(w,1,d);helper.rotation.y=a;
      helper.updateMatrix();
      // The stamp is planar. Its unused Y basis carries the relative
      // velocity and heave without another instance attribute or pass.
      const m=helper.matrix.elements;
      m[4]=vx;m[5]=vz;m[6]=heave;
      mesh.setMatrixAt(active++,helper.matrix);
    },
    commit(){
      if(!visible)return;
      mesh.count=active;
      mesh.instanceMatrix.needsUpdate=true;
      const prev=renderer.getRenderTarget(),sm=renderer.shadowMap;
      const auto=sm.autoUpdate,update=sm.needsUpdate;
      renderer.getClearColor(clearColor);
      const alpha=renderer.getClearAlpha(),autoClear=renderer.autoClear;
      try {
        renderer.setRenderTarget(patch);
        renderer.setClearColor(0,0);
        renderer.autoClear=true;
        sm.autoUpdate=false;sm.needsUpdate=false;
        renderer.render(scene,cam);
      } finally {
        renderer.setRenderTarget(prev);
        renderer.setClearColor(clearColor,alpha);
        renderer.autoClear=autoClear;
        sm.autoUpdate=auto;sm.needsUpdate=update;
      }
    }
  };
}

export function water(k,renderer,camera,sunDir) {
  foundation(k);
  const mirror=new T.PerspectiveCamera();
  mirror.layers.enable(2);
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  function makeTarget(){
    const target=new T.WebGLRenderTarget(1,1,{
      type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true,
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    });
    target.texture.name='Ludlow St / reflected radiance';
    return target;
  }
  let reflected=makeTarget();
  const cache=mirrorCache(k,renderer,camera,mirror,makeTarget);
  const matrix=new T.Matrix4(),inverse=new T.Vector4(),direction=new T.Vector3();
  let top;
  const common={sec:{value:0},wind:{value:.5},disturbance:{value:null},patchCenter:{value:new T.Vector2()}};
  const refraction=k.refraction=sceneCopy();
  const uniforms={
    ...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]), ...common,
    sunDir:{value:sunDir},mirrorMatrix:{value:new T.Matrix4()},
    reflection:{value:reflected.texture},ripples:{value:slopes(k.rand)},
    inverseDepth:{value:new T.Vector4()},mirrorDepth:{value:reflected.depthTexture},
    reflectedEye:{value:new T.Vector3()},mirrorTop:{value:1},mirrorFlash:{value:0},
    mirrorTint:{value:new T.Vector3(1,1,1)},
    submerged:refraction.sampler,viewport:{value:new T.Vector2()},refractEnabled:{value:0},
  };
  const material=new T.ShaderMaterial({uniforms, lights:true, fog:true,
    transparent:true,depthWrite:true,vertexShader:vs,fragmentShader:fs});
  k.waterWeather=(glsl,shared)=>{
    Object.assign(uniforms,shared);
    material.fragmentShader=fs.replace(dryWeather,glsl);
    material.needsUpdate=true;
  };
  const surface=new T.Mesh(floodplain(),material);
  surface.name='Flood level · planar reflection and refraction';
  surface.receiveShadow=true;
  surface.renderOrder=-90;
  const selectWater=floodVisibility(surface.geometry);
  const underside=undersideMesh(surface.geometry,uniforms,waveFunction);
  k.scene.add(surface,underside);

  const animate=litter(k,common,renderer,camera);
  const lastEye=new T.Vector3(),lastForward=new T.Vector3();
  const lastHorizon=new T.Vector3(1,1,1),mirrorTint=uniforms.mirrorTint.value;
  // Force a fresh capture after graphics context restoration.
  renderer.domElement?.addEventListener?.('webglcontextrestored',()=>{hidden=true;cache.reset();});
  const bufferSize=new T.Vector2();
  const atRest=[.48,.28,.135],inMotion=[.122,.074,.042];
  const sizeLimit=[544,1056,1776],scale=[.46,.76,.96];
  const forward=new T.Vector3(),up=new T.Vector3(0,1,0),lookAt=new T.Vector3();
  const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  let litMirror=false,rough=false,lastCircuit=-1;
  let level=1,prevTime=-100,aspect=0,mode=-1,prevFov=-1,hidden=true;
  const hideMirror=()=>{
    hidden=true;
    cache.reset();
    surface.visible=false;
  };
  // Capture opaque underwater objects from this camera before the water
  // pass, avoiding an extra full-scene draw and any framebuffer feedback.
  let copied=false;
  underside.onBeforeRender=surface.onBeforeRender=renderer=>{
    if(copied)return;
    copied=true;
    uniforms.refractEnabled.value=0;
    const target=renderer.getRenderTarget();
    if(!target || target.samples || (level===0&&!underside.visible) || target.texture.format!==T.RGBAFormat) return;
    if(cameraPosition.y>4.9 || (level===1 && Math.abs(cameraPosition.x)>10.6)) return;
    refraction.capture(renderer,target);
    uniforms.viewport.value.set(target.width,target.height);
    uniforms.refractEnabled.value=1;
  };

  function quality(which){
    level=clamp(Math.round(which),0,2);
    if(level===0)refraction.release();
  }
  const estimated=new T.Vector3();
  let floorPeriod,scaleReuse,limitTravel,angularCost,age,tick;
  function forecast(velocity,lead){
    if(!scaleReuse||floorPeriod-age>3*tick)return lead;
    for(let i=1;i<lead&&i<=3;i++){
      if(age+i*tick<floorPeriod)continue;
      estimated.copy(cameraPosition).addScaledVector(velocity,i);
      const parallax=lastEye.distanceToSquared(estimated)/limitTravel;
      const budget=Math.max(0,1-Math.max(parallax,angularCost));
      if(age+i*tick>=floorPeriod*(1+budget*scaleReuse))return i;
    }
    return lead;
  }
  function update(t,dt,wind,feet) {
    camera.updateMatrixWorld();
    camera.getWorldPosition(cameraPosition);
    camera.getWorldDirection(forward);
    common.sec.value=t;
    common.wind.value=wind;
    const ax=Math.abs(cameraPosition.x),z=cameraPosition.z;
    const inside=cameraPosition.y>1.14&&cameraPosition.y<4.72&&ax>10.54&&ax<20.65&&
      (Math.abs(z+18)<5.65||Math.abs(z+(cameraPosition.x<0?6:56))<5.65);
    // The four stores have solid floors, side and rear walls. Skip the
    // water passes only when even the most grazing frustum corner points
    // inward. Include roll and projection changes in both axis tests.
    const mtx=camera.matrixWorld.elements,inv=camera.projectionMatrixInverse.elements;
    const sealed=k.flatSealed||inside&&Math.sign(cameraPosition.x)*forward.x>
      Math.abs(mtx[0]*inv[0])+Math.abs(mtx[4]*inv[5])+.01;
    // Rain is on the exterior-only layer. Its velocity history continues
    // updating, so looking back out of a shop never resets the drops.
    if(sealed&&k.rainMesh)k.rainMesh.visible=false;
    copied=false;
    underside.visible=cameraPosition.y<.065&&forward.y+Math.abs(mtx[1]*inv[0])+Math.abs(mtx[5]*inv[5])>-.018;
    if(underside.visible)selectWater(camera);
    animate(t,dt,wind,feet,forward,level,sealed);
    if(sealed||forward.y>Math.abs(mtx[1]*inv[0])+Math.abs(mtx[5]*inv[5])+.012)return hideMirror();
    // During a hard entry the camera briefly sees the underside of the
    // waterline. Attenuation is applied in the existing depth resolve.
    if(cameraPosition.y<.05&&cameraPosition.y<levelAt(cameraPosition.x,cameraPosition.z,t,wind)-.023)
      return hideMirror();
    if(!underside.visible)selectWater(camera);

    // Quantize dimensions in 64 px steps. A small change of adaptive
    // resolution should not cause a new render-target allocation every frame.
    // The visible canvas still holds the previous frame during a resize.
    // Match the new scene targets, including the very first reflection.
    if(!k.viewportWidth)renderer.getDrawingBufferSize(bufferSize);
    const viewWidth=k.viewportWidth||bufferSize.x;
    // In rain, capillary waves break up reflected detail far below the
    // capture's pixel footprint. Preserve fine glints, drop normals and
    // refraction at display resolution. Use hysteresis across the front.
    const roughness=k.weather.rain+.16*k.weather.wind;
    rough=roughness>(rough?.195:.376);
    const reflectedScale=rough?(level===2?.847:.72):1;
    const width=clamp(Math.round(viewWidth*scale[level]*reflectedScale/64)*64,288,sizeLimit[level]);
    const height=clamp(Math.round(width/camera.aspect),160,1416);
    const resize=mode!==level || Math.abs(reflected.width-width)>=96 ||
      Math.abs(reflected.height-height)>=96 || Math.abs(aspect-camera.aspect)>.018;
    if(resize) {
      mode=level; aspect=camera.aspect;
      reflected.setSize(width,height);
      cache.resize(width,height);
    }
    const travel=lastEye.distanceToSquared(cameraPosition);
    const alignment=forward.dot(lastForward);
    // On the rise and fall of a flash, reschedule the existing capture now
    // so the cached skyline cannot leave a bolt hanging on the water.
    const flash=uniforms.ttFlash?.value||0;
    const struck=flash>(litMirror ? .079 : .20);
    // Do not publish a half-old reflection across a breaker or fire change.
    const circuit=(k.refuge?.lights?1:0)+(k.refuge?.fire?2:0)+(k.refuge?.cooker?4:0);
    const invalid=hidden || resize || lastCircuit!==circuit || struck!==litMirror || t<prevTime || Math.abs(prevFov-camera.fov)>.5 ||
      travel>.19 || alignment<.9958;
    const horizonColor=uniforms.ttHorizon?.value;
    hidden=false;
    surface.visible=true;
    let remaining=-Infinity;
    if(!invalid) {
      const moving=travel>.00048 || alignment<.99968;
      // At the back of a room water is visible through a narrow band of
      // glass. Its parallax is small. Keep the animated wave normals and
      // screen projection live, but amortize the planar capture over more
      // frames. A sudden turn, camera cut or lightning still bypasses this.
      const shelter=inside?clamp((ax-10.75)*.51,0,1):0;
      // Reproject breathing and gentle strides into the current mirror.
      // The farther the eye is above the canal, the smaller the change in
      // parallax for the same displacement. Preserve full refresh for
      // nearby water, running, fast turns, and changes in field of view.
      const height=clamp((cameraPosition.y-1.8)*.076,0,1);
      const parallax=travel/(.027+.126*height);
      const sweep=(1-alignment)*1250;
      const steady=clamp(1-Math.max(parallax,sweep,Math.abs(camera.fov-prevFov)*3),0,1);
      const reuse=steady*(level===2?.45:1)*(.54+height*1.08);
      const interval=Math.min(atRest[level],moving?inMotion[level]*(1+reuse):atRest[level])*
        (1+shelter*(level===2?.25:.69));
      // Keep heavy shadow-map and reflection updates on separate frames.
      const delay=k.shadowPublished||renderer.shadowMap.needsUpdate?Math.min(.024,interval*.4):0;
      age=t-prevTime;
      remaining=interval+delay-age;
      if(remaining>0){
        tick=dt;
        floorPeriod=inMotion[level]*(1+shelter*(level===2?.25:.69));
        scaleReuse=moving&&reuse>0?(level===2?.45:1)*(.54+height*1.08):0;
        limitTravel=.027+.126*height;
        angularCost=Math.max(sweep,Math.abs(camera.fov-prevFov)*3);
      }
    }
    // Cuts, discharges and hard turns always get an immediate full capture.
    // The hand and body camera are excluded from all mirror layers.
    let next;
    surface.visible=false;
    try{next=cache.render(reflected,t,dt,cameraPosition,forward,remaining,configure,forecast);}
    finally{surface.visible=true;}
    if(!next){
      if(horizonColor)mirrorTint.copy(horizonColor).addScalar(.012).divide(lastHorizon).clampScalar(.38,2.6);
      return;
    }
    reflected=next;
    uniforms.reflection.value=next.texture;
    uniforms.mirrorDepth.value=next.depthTexture;
    uniforms.mirrorMatrix.value.copy(matrix);
    uniforms.inverseDepth.value.copy(inverse);
    uniforms.mirrorTop.value=top;
    uniforms.reflectedEye.value.copy(cache.eye);
    if(horizonColor)lastHorizon.copy(horizonColor).addScalar(.012);
    mirrorTint.setScalar(1);
    uniforms.mirrorFlash.value=flash;
    lastCircuit=circuit;
    litMirror=struck;
    prevFov=camera.fov;
    lastForward.copy(forward);
    lastEye.copy(cameraPosition);
    prevTime=t;
  }
  function configure(target,eye,heading){
    mirror.position.copy(eye);
    mirror.position.y=-Math.max(eye.y,.08);
    direction.copy(heading);
    direction.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);
    mirror.up.y*=-1;
    lookAt.copy(mirror.position).add(direction);
    mirror.lookAt(lookAt);
    mirror.near=camera.near;mirror.far=camera.far;
    mirror.updateMatrixWorld();
    const projection=mirror.projectionMatrix.copy(camera.projectionMatrix);
    // A guard border allows waves at frame edges to sample objects just
    // outside the player's frustum.
    const m=projection.elements;
    m[0]*=mirrorInset[level];m[5]*=mirrorInset[level];
    matrix.multiplyMatrices(projection,mirror.matrixWorldInverse);
    // Do not shade the half of the reflected sky that the plane cannot
    // reach. Keep extra coverage for ripples and camera motion.
    const horizon=.5+.5*m[5]*direction.y/Math.max(.01,Math.hypot(direction.x,direction.z));
    const rows=Math.ceil(target.height*clamp(horizon+.116,.14,1));
    target.scissor.set(0,0,target.width,rows);
    target.scissorTest=true;
    top=(rows-1)/target.height;
    // Oblique near plane at the flood surface removes the submerged street
    // without editing or recompiling any of the surrounding materials.
    plane.set(up,-.012).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    clip.multiplyScalar(2/clip.dot(corner));
    m[2]=clip.x; m[6]=clip.y; m[10]=clip.z+1; m[14]=clip.w;
    mirror.projectionMatrixInverse.copy(projection).invert();
    const im=mirror.projectionMatrixInverse.elements;
    inverse.set(im[3],im[7],im[11],im[15]);
  }
  return {update,quality};
}
