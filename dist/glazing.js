import * as T from 'three'
import {weather} from './sky.js'
import {streetProbe} from './wetness.js'
import {roomProbe} from './room-light.js'

// The four channels control surface deposits, reflectivity, optical thickness
// (metres) and the fraction of unobstructed sky seen by each family of panes.
const recipes={
  sash:[.73,.78,.004,.89],shop:[.59,.78,.009,.85],aged:[1.21,1.02,.007,.83],
  cooler:[.55,.49,.012,.11],pond:[.18,1.32,0,1]
}
const vertexShader=`
varying vec3 P,N;
varying vec2 st,pane;
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=transpose(mat3(viewMatrix))*normalMatrix*normal;
  st=uv;
  // Metres relative to the glass, so beads travel with a swinging door.
  pane=vec2(dot(position.xz,vec2(normal.z,-normal.x)),position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragmentShader=weather+streetProbe+roomProbe+`
uniform sampler2D blockFaces,background;
uniform vec3 housePower;
float lampReturn(vec3 offset,vec3 ray){
  float range=dot(ray,offset);
  vec3 delta=offset-ray*range;
  float r=dot(delta,delta);
  return step(.01,range)*(.47/(.23+r)+1.25*(1.-smoothstep(.002,.045,r)));
}
uniform float transmit;
uniform int quality;
uniform vec4 finish;
varying vec3 P,N;
varying vec2 st,pane;
vec3 beadSeed(vec2 cell){
  vec3 n=fract(cell.xyx*vec3(.1031,.11369,.13787));
  n+=dot(n,n.yzx+23.75);
  return fract((n.xxy+n.yzz)*n.zyx);
}
// Analytic surface slopes and coverage. Water gathers in pinned beads.
// A passing runner clears them, leaving a thin tapering film which breaks
// into smaller beads as the track dries.
vec3 paneWater(vec2 p,float px,float load){
  float column=floor(p.x*12.);
  vec3 seed=beadSeed(vec2(column,89.));
  float bend=.0024*sin(p.y*41.+seed.z*15.)+.0008*sin(p.y*122.);
  float x=p.x-(column+.2+.6*seed.x)/12.-bend;
  float stroke=clockTime*(.21+.49*seed.y)+seed.z;
  float slide=stroke-.125*sin(6.2831853*stroke);
  float phase=p.y*2.35+slide+.1;
  vec3 packet=beadSeed(vec2(column,floor(phase)));
  float y=(fract(phase)-.1)/2.35;
  float activeFlow=smoothstep(.08,.74,ttRain)*smoothstep(.19,.61,seed.y);
  activeFlow*=smoothstep(.09,.53,packet.x);
  float wake=activeFlow*smoothstep(-.003,.012,y)*(1.-smoothstep(.05,.302,y));
  float width=.0008+.0011*seed.z+.00054*sin(226.*p.y);
  float film=1.-smoothstep(width-px,width+px,abs(x));
  float trail=wake*film*min(1.,width/px);
  vec2 head=vec2(x,y*(.48+.24*packet.y))/(.0037+.0025*packet.z);
  float cap=activeFlow*(1.-smoothstep(.64,1.12+px*130.,length(head)));
  vec3 flow=vec3(head*cap+vec2(x*430.,.08)*trail,max(cap,trail));

  vec2 tile=p*vec2(47.,39.);
  vec3 id=beadSeed(floor(tile));
  vec2 delta=(fract(tile)-.2-.6*id.xy)/vec2(47.,39.);
  float r=.00086+.00346*id.z*id.z;
  float aa=min(px,.93*r);
  float drop=(1.-smoothstep(r-aa,r+aa,length(delta)))*min(1.,r/px);
  drop*=smoothstep(.22,.62,id.z+.44*load)*(1.-wake*(1.-smoothstep(.003,.009,abs(x))));
  return (flow+vec3(delta/r,1.)*drop*(1.-flow.z))*load;
}
// Concentric rings on the pre-existing roof drain pools. Each cycle
// changes the impact origin while the previous wave dies away.
vec2 drainRing(vec2 p,float t){
  vec3 id=beadSeed(floor(p));
  float age=fract(t+id.x);
  vec2 d=fract(p)-.29-.42*beadSeed(vec2(id.x,floor(t+id.x))).yz;
  float r=length(d),wave=r-.29*age;
  float envelope=(1.-smoothstep(.012,.085,abs(wave)))*(1.-smoothstep(.37,.99,age));
  return d/max(.016,r)*sin(wave*111.)*envelope*(1.-smoothstep(.26,.29,r));
}
// Intersect the ray with the physical wall on the opposite side. The two
// street elevations are baked from the game. Sky, sun and waves remain live.
vec3 street(vec3 r,float blur,out float skyWeight){
  float bank=r.x<0.?-1.:1.;
  float t=(10.*bank-P.x)/(bank*max(.0001,abs(r.x)));
  vec2 hit=P.zy+r.zy*t;
  float below=1.-smoothstep(-.23,.16,hit.y);
  if(below>.001){
    vec3 q=P-r*(P.y/min(-.001,r.y));
    float a=billow(q*vec3(1.3,1.,3.7)+clockTime*.52);
    hit.y=abs(hit.y)+(a-.5)*1.7;
    hit.x+=.13*sin(q.z*18.+clockTime)+.24*a;
  }
  float lod=clamp(.36+blur+.038*t,0.,5.);
  vec3 lit=ttStreetProbe(blockFaces,vec3(r.x,abs(r.y),r.z),bank,hit,t,lod,skyWeight);
  // A ray that bounces off floodwater loses energy on the second
  // reflection. There is no fixed daylight tint after sundown.
  vec3 sediment=vec3(.019,.042,.038)*(.04+.68*ttDay+.57*ttHorizon);
  return mix(lit,lit*.47+sediment,below);
}
void main(){
  vec3 V=normalize(cameraPosition-P);
  vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
  float dist=distance(P,cameraPosition);
  float px=clamp(.52*length(fwidth(pane)),.00013,.012);
  // As grit falls below a pixel, integrate it into the haze. A folded
  // glint or a distant pane should not scintillate as the camera moves.
  float detail=1.-smoothstep(.0019,.0075,px);
  float run=.5,fine=.5;
  if(px<.012)run=mix(.5,billow(P*vec3(87.,2.1,87.)),1.-smoothstep(.005,.012,px));
  if(detail>0.)fine=mix(.5,billow(P*234.),detail);
  float smear=billow(P*5.1);
  float rim=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
  float deposit=(1.-smoothstep(0.,.066,rim))*(.22+.41*smear);
  float speck=smoothstep(.74,.95,fine)*smoothstep(.28,.85,smear);
  float stain=finish.x*(.06+.095*smear+.42*speck+deposit*.49+.16*smoothstep(.64,.9,run));
  // Failed seals and a rusty frame leave a feathered tide at the foot
  // of the pane. The edge is anchored to the glass, even on a door.
  if(finish.z>0.&&finish.w>.5){
    float scale=min(st.x,1.-st.x);
    float tide=st.y+(.49-smear)*.052+(.5-run)*.018;
    float stainFoot=1.-smoothstep(.021,.116,tide+.084*scale);
    stain+=stainFoot*finish.x*(.12+.36*fine);
    stain+=.097*(1.-smoothstep(.004,.017+px,abs(tide-.065)));
  }
  // Metal sash edges cool first. A film develops across the lower corners,
  // interrupted by narrow drainage tracks. Reuse the rain noise at pane
  // scale so the inside film persists while exterior drops slide over it.
  float fogged=0.;
  if(finish.x>.65 && dist<19.){
    float side=min(st.x,1.-st.x);
    float seal=min(st.y+.49*side,side+.43*st.y);
    float track=smoothstep(.58,.87,run);
    float film=1.-smoothstep(.045,.33,seal+.18*(smear-.5)+.053*(fine-.5));
    fogged=film*(1.-.8*track)*(.13+.39*ttWet+.19*ttStorm);
    fogged*=finish.x*finish.x*(1.-smoothstep(11.,19.,dist));
    stain+=fogged;
  }
  // Residue in the low corners of refrigerator doors, breath and touch marks
  // stay attached to the pane, including when the door swings open.
  float cooler=1.-smoothstep(.1,.28,finish.w);
  stain+=cooler*(1.-smoothstep(.03,.41,st.y+.12*smear))*(.19+.31*fine);
  if(dist<3.5){
    vec2 rel=(st-vec2(.827,.493))*vec2(1.,1.55);
    float ridge=length(rel+vec2(.14*rel.y,rel.x*rel.x*4.));
    stain+=.108*(1.-smoothstep(.009,.026,ridge))*(.55+.45*sin(ridge*1680.)*detail)*(1.-smoothstep(2.,3.5,dist));
  }
  // Older pressed panes bulge between their rails, with a much smaller
  // normal perturbation than the rain. Keep the frame contacts still.
  vec3 waviness=vec3(run-.5,fine-.5,smear-.5)*(.006+.009*stain);
  if(finish.x>.65){
    vec2 sag=(st-.5)*smoothstep(0.,.11,rim)*.025*finish.x;
    waviness+=vec3(N.z*sag.x,sag.y,-N.x*sag.x)*sign(dot(n,N));
  }
  n=normalize(n+waviness);
  vec3 lens=vec3(0.);
  float liquid=0.;
  // A cold display case sweats on the room side even in dry weather.
  // Keep the middle clear where shoppers have wiped the glass. Reuse the
  // drop refraction path but pin this finer film to the condenser edge.
  if(cooler>.5&&dist<3.6){
    float damp=(1.-smoothstep(.02,.235,rim+.062*(smear-.5)))*(1.-smoothstep(1.4,3.6,dist));
    float track=1.-.8*smoothstep(.55,.92,run);
    // Let cabinet cold collect at the bottom gasket. The wiped central
    // strip still reveals the merchandise and the scratches on the far pane.
    fogged=(.21+.22*(1.-smoothstep(.02,.4,st.y)))*damp*track;
    stain+=fogged;
    if(quality>0&&damp>.03){
      vec2 cell=pane*vec2(82.,64.);
      vec3 seed=beadSeed(floor(cell));
      vec2 q=fract(cell)-.22-.56*seed.xy;
      float radius=.046+.129*seed.z*seed.z;
      float aa=min(radius,px*75.);
      liquid=(1.-smoothstep(radius-aa,radius+aa,length(q)))*damp*track*min(1.,radius/(px*75.));
      lens=vec3(n.z*q.x,q.y,-n.x*q.x)*(liquid/radius);
      n=normalize(n+.29*lens);
    }
  }
  if(ttWet+ttRain>.005&&cooler<.5&&dist<7.){
    float fade=1.-smoothstep(quality==0?1.75:3.1,quality==0?3.7:7.,dist);
    if(finish.z>0.&&abs(N.y)<.2&&fade>0.){
      // Recessed sashes see the rain just outside the wall. A projecting
      // canvas awning stops direct rain but allows some wind-blown spray.
      vec3 outer=normalize(N);
      float exposed=rainCover(P+outer*.46);
      float spray=mix(.29+.18*ttStorm,1.,exposed)*(.78-.22*outer.x);
      float load=clamp(.68*ttWet+.66*ttRain,0.,1.)*fade*spray;
      vec3 w=paneWater(pane,px,load);
      lens=vec3(outer.z*w.x,w.y,-outer.x*w.x);
      liquid=min(1.,w.z);
      n=normalize(n+.36*lens);
      stain*=1.-.42*liquid;
    }else if(finish.z==0.&&ttRain>.01){
      vec2 ripples=drainRing(P.xz*2.95,clockTime*1.78);
      if(quality>0)ripples+=drainRing(P.zx*4.7+.85,clockTime*2.74).yx;
      n=normalize(n+vec3(ripples.x,0.,ripples.y)*(.092*ttRain*fade*rainCover(P)));
    }
  }
  float cosIn=clamp(dot(n,V),.0001,1.);
  float edge=pow(1.-cosIn,5.);
  vec3 ray=reflect(-V,n);
  float streetSide=finish.w*smoothstep(-.2,.12,-P.x*ray.x);
  bool hall=P.z>18.8&&P.z<32.2&&abs(P.x)<8.81&&P.y<17.43;
  bool interior=hall&&cameraPosition.z>19.17&&cameraPosition.z<31.86&&abs(cameraPosition.x)<8.47;
  // At the threshold the reflected scene changes hemispheres. Hold the
  // indoor return on internal cabinet panes even from across the street.
  float side=sign(P.x);
  float district=side<0.?6.:(P.z< -40.?56.:18.);
  bool market=abs(P.x)>9.84&&abs(P.z+district)<5.85&&P.y<4.79;
  float turnIn=market?max(cooler,smoothstep(9.58,10.43,cameraPosition.x*side)):0.;
  float roomView=interior?1.:turnIn;
  streetSide*=1.-roomView;
  if(finish.z==0.)streetSide=1.;
  // The chilled cabinets have local lamps. Exterior dust and drops
  // follow skylight and lightning instead of glowing through the night.
  vec3 ambient=.8*ttFill+.39*ttHorizon;
  ambient=mix(ambient,vec3(.88,.93,1.),cooler)+vec3(.74,.9,1.12)*ttFlash;
  vec3 reflection=vec3(.054,.043,.032)*ambient;
  if(streetSide>.002){
    float skyWeight;
    reflection=mix(reflection,street(ray,stain*2.2,skyWeight),streetSide);
    float alignment=dot(ray,sunRay);
    if(skyWeight>.001&&alignment>.973){
      float glint=pow(alignment,800.)*sunOpening(P)*streetSide*skyWeight;
      reflection+=ttKey*glint*2.36*(1.-ttStorm)*(1.-.87*ttFog);
    }
  }
  if(roomView>.001&&dist<14.){
    reflection+=roomView*(1.-smoothstep(8.,14.,dist))*roomReturn(P,ray,.135+.4*stain,housePower.x);
  }
  if(interior&&P.y<9.55){
    float lamps=lampReturn(vec3(3.71,6.88,22.75)-P,ray)+lampReturn(vec3(-3.18,6.88,22.75)-P,ray);
    float fire=lampReturn(vec3(-7.85,2.35,23.6)-P,ray);
    reflection+=housePower.x*vec3(1.52,.79,.32)*lamps+housePower.y*vec3(2.8,.75,.18)*fire*(1.+.11*sin(12.*clockTime));
  }
  // Dirty panes return a broader reflection. Preserve a narrow
  // grazing highlight but attenuate the skyline beneath condensation.
  float fresnel=clamp((.112+.835*edge)*finish.y*(1.-.19*fogged)+.16*liquid,0.,.96);
  vec3 grime=vec3(.134,.116,.097)*(.6+.6*smear);
  grime+=vec3(.084,.118,.156)*fogged;
  // Retain the salt band and heavy film around putty, while the centres
  // of the display windows have been wiped down from the boardwalk.
  if(finish.z>.006&&finish.w>.5&&abs(P.x)>9.7&&P.y<4.4){
    float swept=smoothstep(.045,.23,rim+.05*(run-.5))*smoothstep(1.31,2.3,P.y);
    stain*=1.-.49*swept;
    fresnel*=1.-.22*swept*(1.-edge);
  }
  float haze=min(stain,.65)*(1.-fresnel);
  vec3 radiance=reflection*fresnel+grime*haze*ambient;
  // The lower lip of a curved drop collects the broad light of the sky
  // even when the camera sees the interior-facing side of the glass.
  radiance+=vec3(.34,.43,.52)*liquid*(.09+1.9*max(0.,-lens.y))*ambient;
  float opacity=fresnel+haze;
  if(transmit>.5&&dist<4.8&&finish.z>0.){
    // Parallel interfaces: the exit ray is parallel to the original but
    // displaced by the travel through the glass (IOR 1.52).
    vec3 bent=refract(-V,n,.658);
    vec3 exitPt=P+bent*(finish.z/max(.25,-dot(bent,n)))-.006*min(1.,dist)*lens;
    vec4 clip=projectionMatrix*viewMatrix*vec4(exitPt,1.);
    vec2 uv=clip.xy*.5/clip.w+.5;
    float weight=(1.-smoothstep(3.,4.8,dist))*(1.-opacity);
    radiance+=texture2D(background,uv).rgb*vec3(.958,.99,.979)*weight;
    opacity+=weight;
  }
  gl_FragColor=vec4(cityAir(radiance/max(.001,opacity),dist,P.y,V),opacity);
}`
export function glazingBank(loader=new T.TextureLoader()){
  const blockFaces=loader.load('assets/canyon.webp')
  const variants=new Map()
  return kind=>{
    if(!variants.has(kind)){
      const mat=new T.ShaderMaterial({
        name:'Glass / '+kind,transparent:true,side:T.DoubleSide,depthWrite:false,
        vertexShader,fragmentShader:'uniform mat4 projectionMatrix;\n'+fragmentShader,
        uniforms:{finish:{value:new T.Vector4(...(recipes[kind]||recipes.sash))},blockFaces:{value:blockFaces}}
      })
      mat.forceSinglePass=true;mat.userData.glazing=kind
      mat.blockFaces=blockFaces
      variants.set(kind,mat)
    }
    return variants.get(kind)
  }
}
// One scene-colour copy for all close panes on High. Never read from the
// active draw texture, or capture the canal's inverted reflection camera.
export function installGlass(scene,shared,camera,target,refraction){
  const transmit={value:0},background=refraction.sampler
  let copied=false
  function capture(renderer,scene,eye){
    if(eye!==camera||renderer.getRenderTarget()!==target||copied)return
    if(shared.quality.value<2||Math.abs(eye.position.x)<5.1||Math.abs(eye.position.x)>24)return
    refraction.capture(renderer,target)
    transmit.value=1;copied=true
  }
  scene.traverse(obj=>{
    const m=obj.material
    if(!m?.userData.glazing)return
    Object.assign(m.uniforms,shared,{transmit,background})
    obj.onBeforeRender=capture
    obj.renderOrder=-7
  })
  return ()=>{transmit.value=0;copied=false}
}
