import {TextureLoader,LinearFilter} from 'three'

// One RGBA atlas, filtered within each level. In GLSL we interpolate only
// between the two adjacent slices, even on hardware without float targets.
export function lightField(loader=new TextureLoader()){
  const atlas=loader.load('assets/irradiance.webp')
  atlas.minFilter=atlas.magFilter=LinearFilter
  atlas.generateMipmaps=false
  return {value:atlas}
}
export const probeGLSL=`
uniform sampler2D ttProbes;
uniform vec3 housePower;
vec2 cellUV(vec2 plane,float level){
  return (plane+vec2(mod(level,10.),floor(level*.1)))/vec2(10.,6.);
}
vec4 indirectField(vec3 p,vec3 normal){
  // Push towards the free side of the geometric face. Texture normals
  // would send successive pixels to opposite sides of a thin wall.
  vec3 q=p+.24*normal;
  vec3 face=abs((q-vec3(0.,12.,-32.4))*vec3(.04166667,.08333333,.01436782));
  float fade=smoothstep(.94,.99,max(face.x,max(face.y,face.z)));
  vec4 exterior=vec4(.92,1.,0.,.81);
  if(fade>=1.)return exterior;
  vec2 plane=(q.xz+vec2(24.,102.))/vec2(48.,139.2);
  float height=clamp(q.y*2.5-.5,0.,58.999);
  float lower=floor(height);
  vec4 a=textureLod(ttProbes,cellUV(plane,lower),0.);
  vec4 b=textureLod(ttProbes,cellUV(plane,lower+1.),0.);
  return mix(mix(a,b,fract(height)),exterior,fade);
}
`

// Separable quadratic kernel evaluated on a stable 3 × 3 texel grid.
// The weights soften with range, keeping the near contact under a post
// defined while suppressing moving stair steps on distant fire escapes.
export const softShadow=`
  vec2 texel=1./shadowMapSize;
  vec2 grid=shadowCoord.xy*shadowMapSize;
  vec2 f=fract(grid)-.5;
  vec2 uv=(floor(grid)+.5)*texel;
  float broad=.51*smoothstep(3.,31.,length(vViewPosition));
  vec2 lo=mix(.5*(.5-f)*(.5-f),.289-.31*f,broad);
  vec2 hi=mix(.5*(.5+f)*(.5+f),.289+.31*f,broad);
  vec2 mid=1.-lo-hi;
  float z=shadowCoord.z;
  vec3 wx=vec3(lo.x,mid.x,hi.x);
  vec2 u=vec2(texel.x,0.);
  vec2 v=vec2(0.,texel.y);
  shadow=lo.y*dot(wx,vec3(texture2DCompare(shadowMap,uv-u-v,z),
                           texture2DCompare(shadowMap,uv-v,z),
                           texture2DCompare(shadowMap,uv+u-v,z)))
        +mid.y*dot(wx,vec3(texture2DCompare(shadowMap,uv-u,z),
                            texture2DCompare(shadowMap,uv,z),
                            texture2DCompare(shadowMap,uv+u,z)))
        +hi.y*dot(wx,vec3(texture2DCompare(shadowMap,uv-u+v,z),
                           texture2DCompare(shadowMap,uv+v,z),
                           texture2DCompare(shadowMap,uv+u+v,z)));
  vec2 edge=abs(shadowCoord.xy-.5);
  shadow=mix(shadow,1.,smoothstep(.454,.5,max(edge.x,edge.y)));
`

export const bounceGLSL=`
  // R is sky visibility, G is local openness, B is the diffused power
  // of the installed light fixtures. The daylight response remains live.
  vec3 baseNormal=transpose(mat3(viewMatrix))*nonPerturbedNormal;
  vec4 cell=indirectField(worldPt,baseNormal);
  // The fourth channel carries diffuse window visibility after a bounce.
  // The bake stores amplitude. Return to energy for the directional lobe.
  float paneAccess=clamp((cell.a*255.-143.)/111.,0.,1.);
  float daylight=paneAccess*paneAccess;
  float shelter=cell.r;
  float local=cell.g;
  float wall=smoothstep(9.85,12.54,abs(worldPt.x))*(1.-smoothstep(20.1,21.6,abs(worldPt.x)))*(1.-smoothstep(4.78,5.25,worldPt.y));
  #ifdef TT_WHARF
  // Dock and street stock cannot be inside the mill. Fold out the
  // hearth, upper window and galley returns at shader compile time.
  const float mill=0.;
  #else
  float mill=smoothstep(19.12,19.4,worldPt.z)*(1.-smoothstep(31.61,31.96,worldPt.z))
            *(1.-smoothstep(8.27,8.59,abs(worldPt.x)))*step(1.6,worldPt.y)*step(worldPt.y,17.41);
  #endif
  float outdoors=(1.-wall)*(1.-mill);
  float canyon=1.-smoothstep(1.,20.,worldPt.y);
  float mottled=.835+.242*stain+.097*grainNoise;
  vec3 viewDirWorld=localView;
  float flood=smoothstep(.18,.86,worldPt.y+.21*stain);
  float facingUp=max(0.,nWorld.y);
  float contact=contactAt(worldPt,facingUp,ttRange);
  float occluded=1.-local;
  mottled*=mix(.57,1.,flood)*(1.-(.234+.11*stain)*contact);
  cavities*=(1.-.42*contact)*(1.-.34*occluded);
  float skyView=.209+.98*shelter+.27*facingUp;
  float ambientVisibility=mix(1.,.38,wall)*mix(.37,1.,smoothstep(-.16,.88,worldPt.y));
  // Sky enters the room along the street opening. Upward surfaces see
  // cool sky, sheltered surfaces receive more light from the bricks.
  vec3 tint=mix(vec3(1.,.908,.773),vec3(.815,.974,1.203),saturate(.42+shelter*.56+.31*nWorld.y));
  irradiance*=ambientVisibility*skyView*tint*(1.-.45*mill);
  float bank=sign(worldPt.x);
  float canalFace=max(0.,-nWorld.x*bank);
  // The sun-facing return changes banks during the solar cycle. Project
  // back across the canal to shadow the secondary bounce at its source.
  float facingBank=max(0.,sunRay.x*bank);
  vec3 returnLight=vec3(0.);
  if(mill<.999){
    float skylight=.31+.69*sunOpening(vec3(-bank*10.,worldPt.y+5.,worldPt.z-6.));
    returnLight=ttKey*skylight*(1.-ttStorm)*(1.-.89*ttFog);
    if(outdoors>.001){
      float facingWall=max(0.,dot(nWorld,vec3(-bank*.876,.459,.15)));
      float bounce=facingBank*facingWall*smoothstep(.15,8.,abs(worldPt.x));
      vec3 masonry=vec3(2.52,1.37,.75)*bounce*(.45+.55*canyon);
      irradiance+=masonry*returnLight*(.29+.98*shelter)*outdoors;
      irradiance+=vec3(.15,.087,.052)*canyon*outdoors*local;
      irradiance+=vec3(.22,.26,.29)*facingUp*outdoors*shelter;
      irradiance+=vec3(.139,.282,.32)*canalFace*canyon*outdoors;
    }
  }
  if(mill>.001){
    // The mill is perpendicular to the canal. Broad, cool returns from
    // the factory lights terminate at the two full-width upper decks.
    float reveal=8.36-abs(worldPt.x);
    float pane=worldPt.z<25.5?19.34:31.66;
    float front=abs(pane-worldPt.z);
    float viewSide=max(0.,nWorld.x*bank+.45*facingUp);
    float viewEnd=max(0.,nWorld.z*sign(pane-worldPt.z)+.61*facingUp);
    float openness=(.18+viewSide)/(1.+.24*reveal*reveal)+(.16+viewEnd)/(1.+.17*front*front);
    float rooms=mill*(.24+.76*local);
    // A lit window has a very different solid angle in the stairwell
    // than beside a factory sash, even at the same wall distance.
    float openSky=.28+1.64*daylight;
    vec3 panes=vec3(1.78,2.19,2.56)*(.68+1.14*shelter)*openness;
    panes*=openSky;
    if(worldPt.y<5.6&&worldPt.z<23.8){
      vec3 uv=worldPt*vec3(2.12,3.7,.76);
      float lightBand=billow(uv+vec3(.12,.39,.09)*clockTime);
      float waveLobe=max(0.,-.78*nWorld.z-.62*nWorld.y);
      panes+=vec3(.32,.61,.59)*waveLobe*paneAccess*smoothstep(.52,.78,lightBand)*
             (1.-smoothstep(19.6,23.8,worldPt.z))*(1.-smoothstep(3.,5.6,worldPt.y));
    }
    irradiance+=rooms*(panes+vec3(.31,.18,.11)*(.39+.61*paneAccess)*(.7+.3*facingUp));
  }
  #ifdef USE_ALPHATEST
    float backLight=pow(max(dot(-viewDirWorld,sunRay),0.),3.);
    irradiance+=vec3(1.55,1.61,.54)*(.19+backLight)*skyView;
  #endif
  float apt=step(worldPt.x,-9.9)*(1.-smoothstep(5.8,6.,abs(worldPt.z+18.)));
  float bay=bank<0.?6.+12.*apt:(worldPt.z< -40.?56.:18.);
  // Resolve the three shallow window rooms separately. They have
  // different sill positions, window tint and soffit lamp temperatures.
  bool display=worldPt.z>0.|| (bank>0.&&abs(worldPt.z+30.)<6.);
  if(display)bay=worldPt.z>0.?-6.:30.;
  if(wall>.001){
    float shop=1.-smoothstep(4.75,6.05,abs(worldPt.z+bay));
    float depth=max(0.,abs(worldPt.x)-10.);
    float entry=canalFace+.66*facingUp;
    float transmitted=.36+1.52*daylight;
    float aperture=shop*(1.-smoothstep(0.,display?3.25:7.,depth));
    if(display)shop*=1.-smoothstep(2.45,3.07,depth);
    // The floor and counters return a broad secondary lobe, brightest
    // on faces open to the transoms. Deep aisles see practicals instead.
    // Angular extent of the shop opening as seen from a receiver. This
    // lights the sides of fixtures, including the underside of the lintel.
    vec3 window=vec3(-bank*(depth+.38),2.72-worldPt.y,-(worldPt.z+bay)*.21);
    float r2=dot(window,window);
    float openFace=max(0.,dot(nWorld,window)*inversesqrt(r2));
    float windowFill=transmitted*shop*(.11+.89*local)*(.067+.933*openFace)/(1.+.119*r2);
    irradiance+=vec3(1.05,1.34,1.62)*transmitted*aperture*entry*(.21+1.35*shelter);
    irradiance+=vec3(1.27,1.6,2.03)*windowFill*(.52+1.8*shelter);
    // Secondary light leaves a warmer hue on ceilings and the shade
    // below service counters. The cool glazed bays return a bluer fill.
    vec3 counterTint=display&&bank>0.?vec3(.34,.44,.52):vec3(.47,.278,.132);
    float bleed=clamp(.57+.43*local-.29*nWorld.y+.41*facingUp,.18,1.16);
    irradiance+=counterTint*shop*bleed*(.48+1.15*paneAccess);
    if(display)irradiance+=vec3(1.04,1.38,1.64)*transmitted*shop*(.39+.61*openFace)*(.56+.44*local);
    else irradiance+=vec3(.21,.29,.37)*windowFill*local;
    irradiance+=returnLight*(aperture*entry+windowFill)*vec3(1.59,.91,.54)*facingBank;
    // Filter the broad transom return at the footprint of the receiving
    // pixel. The narrower, moving sunlit bars come from the shadow map.
    if(shop>.05&&worldPt.y<3.66&&depth<5.6&&apt<.5){
      float u=bank*(worldPt.z+bay-.51*depth);
      float h=worldPt.y+.584*depth;
      float door=1.-smoothstep(.81,.96,abs(u+1.59));
      float pane=smoothstep(1.85,1.96,h)*(1.-door);
      float post=abs(fract((u+.61)/1.5625+.5)-.5);
      float clear=smoothstep(.008,.07,post)*smoothstep(.01,.101,abs(h-2.696));
      float shaft=(door+pane*clear*.72)*(1.-smoothstep(3.37,3.59,h))*(1.-smoothstep(5.42,5.66,abs(u)));
      float response=max(dot(nWorld,vec3(-bank*.775,.453,-.395)),0.);
      irradiance+=vec3(4.37,3.28,2.23)*returnLight*shaft*response*smoothstep(.03,.37,depth)*(.49+facingBank)*min(1.,2.13*paneAccess);
    }
  }
`
export const practicalGLSL=`
  // Warm diffuse return from powered fixtures survives nightfall and
  // overcast skies. The fixture grid supplies the direct specular lobe.
  float indirectPower=cell.b*(.45+.55*cell.b);
  indirectPower*=1.-housePower.z*smoothstep(18.6,19.53,worldPt.z);
  vec3 warm=vec3(1.,.545,.245)*indirectPower*(1.52+1.34*wall);
  if(wall>.001){
    // Cooler tube bounce at the service line. The adjacent unpowered
    // bays keep their own amber and blue strip returns below.
    if(!display)warm*=mix(vec3(1.,.86,.75),vec3(1.16,1.36,1.63),
                        smoothstep(2.55,4.36,worldPt.y)*step(-40.,worldPt.z));
    // Light trapped under the bulkheads, independent of the eye.
    // Restrict to the actual counter bays behind the three shop windows.
    if(display&&abs(worldPt.x)<12.76&&abs(worldPt.z+bay)<5.78){
      float dz=worldPt.z+bay;
      float strip=1.-smoothstep(2.72,3.81,abs(dz));
      float ceiling=3.39-worldPt.y;
      float pool=strip*smoothstep(-.06,.23,ceiling)/(1.+.88*ceiling*ceiling);
      vec3 tint=bank<0.?vec3(1.,.63,.31):bay>0.?vec3(.54,.89,1.):vec3(1.,.85,.65);
      warm=mix(warm,tint*(indirectPower*2.86+pool*(.94+1.98*facingUp)),wall);
    }
    #ifdef TT_GOODS
      // Linear cabinet lights are recessed on the customer's side.
      // These bounds contain only the cooled facings, never dry stock.
      vec2 uv=worldPt.xz;
      vec2 cold=bank<0.?abs(uv-vec2(-11.52,-7.48))-vec2(1.11,.275):
                 bay>40.?abs(uv-vec2(16.6,-60.82))-vec2(.28,.56):
                 min(abs(uv-vec2(11.95,-12.94))-vec2(1.11,.27),abs(uv-vec2(20.08,-21.47))-vec2(.28,1.11));
      float fridge=1.-smoothstep(.0,.13,max(cold.x,cold.y));
      float facing=bank<0.?nWorld.z:(bay<40.&&uv.x<15.?-nWorld.z:-nWorld.x);
      warm+=vec3(1.2,1.86,2.15)*fridge*(.46+.54*max(0.,facing));
    #endif
  }
  if(mill>.001){
    // A weak timber return above the lit bays uses the same baked
    // occlusion and mains driver as the suspended fixtures.
    warm*=1.+mill*(1.01+.29*max(0.,-nWorld.y));
    if(worldPt.y<5.43){
      // Keep the long warm return inside the commons, below the gallery.
      vec3 stove=vec3(-7.67,2.41,23.51)-worldPt;
      vec3 galley=vec3(7.76,3.27,22.66)-worldPt;
      float fire=housePower.y*(1.+.044*sin(clockTime*8.47))/(1.+.84*dot(stove,stove));
      warm+=mill*(1.-smoothstep(4.74,5.43,worldPt.y))*(vec3(2.17,.63,.122)*fire+housePower.x*vec3(1.3,.685,.29)/(1.+.54*dot(galley,galley)));
    }
  }
  #ifdef TT_GROUND
    // Powered circuits stay independent of sky colour and cloud cover.
    irradiance+=vec3(2.9,1.55,.71)*poolEnergy*cavities;
  #endif
  irradiance+=warm*cavities*(.68+.32*local);
  sheen+=warm*spec*spec*(.024+.085*metalnessFactor);
`
