import {Vector4} from 'three'

// Only surfaces that can retain standing water compile the reflection path.
// Reuse the sky's radiance cache and the glass facade probe.
export function wetSetup(k,uniform){
  for(const key of ['timber','wood','roof','concrete','iron','metal']){
    const m=k.mats[key]
    m.defines={...m.defines,TT_POOL:1}
    if(key==='wood'||key==='timber')m.defines.TT_GRAIN=1
  }
  for(const key of ['brick','brick2']){
    const m=k.mats[key]
    m.defines={...m.defines,TT_MASONRY:1}
  }
  uniform.ttBanks={value:k.glazing('sash').blockFaces}
  // Four nearby filament glints give puddles a local source of warm light.
  // Select from the actual fixtures, including unlit gaps in the strings.
  const bulbs=uniform.ttLamps={value:Array.from({length:4},()=>new Vector4(0,0,0,0))}
  const indices=new Int32Array(4),distances=new Float32Array(4)
  const source=k.halos
  let next=0
  k.tick((t,dt,wind,feet)=>{
    if(k.weather.wet<.001||!feet)return
    if(t>=next){
      next=t+.12
      indices.fill(-1);distances.fill(170)
      for(let i=0;i<source.length;i+=6){
        const y=source[i+1]-feet.y
        if(y<.3||y>7)continue
        const d=(source[i]-feet.x)**2+(source[i+2]-feet.z)**2+.48*y*y
        if(d>=distances[3])continue
        let j=3
        while(j>0&&d<distances[j-1]){
          distances[j]=distances[j-1];indices[j]=indices[j-1];j--
        }
        distances[j]=d;indices[j]=i
      }
    }
    for(let j=0;j<4;j++){
      const i=indices[j],pos=bulbs.value[j]
      if(i<0){pos.w=0;continue}
      const x=source[i],y=source[i+1],z=source[i+2]
      const swing=source[i+5]*(1-Math.min(1,x*x/97.02))
      pos.set(x,y+swing*.012*Math.cos(t*1.19+z*.27),
        z+swing*(.025+wind*.08)*Math.sin(t*1.26+z*.54+x*.137),source[i+4])
    }
  })
}

// Windows and puddles see the same street. The old elevation scan includes
// a daytime sky between the chimneys. Use height and the blue/neutral colours
// in that source as a soft matte, retaining warm masonry and tank silhouettes.
export const streetProbe=`
vec3 ttStreetProbe(sampler2D atlas,vec3 ray,float bank,vec2 hit,float travel,
                   float lod,out float skyWeight){
  float footprint=(1.-smoothstep(17.3,24.,hit.y))*(1.-smoothstep(53.,55.,abs(hit.x+43.)))*step(.001,travel);
  vec3 wall=vec3(0.);
  if(footprint>.001){
    vec2 uv=vec2(.5+bank*(hit.x+43.)/110.,.25+.25*bank+clamp(hit.y/55.,.004,.495));
    vec3 scan=textureLod(atlas,uv,lod).rgb;
    float blueSky=smoothstep(.018,.145,scan.b-scan.r)*smoothstep(.21,.46,scan.b);
    float cloud=smoothstep(.48,.76,min(scan.r,scan.b));
    float roofline=smoothstep(10.7,16.,hit.y);
    footprint*=1.-roofline*max(blueSky,cloud);
    // Diffuse skylight remains after the direct beam goes behind cloud.
    // Project the moving cloud shadow at the reflected wall, not the eye.
    float facing=max(0.,-sunRay.x*bank);
    vec3 bounce=ttFill*mix(vec3(.43),vec3(.69,.724,.769),ttDay);
    bounce*=mix(vec3(1.),vec3(.61,.71,.82),ttStorm);
    bounce+=.255*ttHorizon;
    float beam=(.117+.51*facing)*(1.-ttStorm)*(1.-.87*ttFog)*sunOpening(vec3(bank*10.,hit.y,hit.x));
    vec3 light=bounce+ttKey*beam+vec3(.74,.88,1.1)*ttFlash;
    // Do not dim the incandescent strings with the brick around them.
    float bulb=smoothstep(.835,.985,scan.r)*smoothstep(.081,.28,scan.r-scan.b);
    wall=scan*scan*(.51+.31*scan)*mix(light,vec3(1.19,1.04,.91),bulb);
    float mist=1.-exp(-(.00069+.018*ttFog)*min(110.,max(0.,travel-3.)));
    wall=mix(wall,ttHorizon+vec3(.29,.32,.42)*ttFlash,mist);
  }
  skyWeight=1.-footprint;
  if(skyWeight<.001)return wall;
  return mix(wall,skyRadiance(ray),skyWeight);
}
`

export const wetHelpers=`
#if defined(TT_POOL) || defined(TT_CARTING) || defined(TT_POLY)
uniform sampler2D ttBanks;
uniform vec4 ttLamps[4];
${streetProbe}

// Compact, damped travelling wave train. Its support stays inside its cell.
// A second rotated field intersects it on High, without a neighbour search.
vec2 ttRing(vec2 p){
  vec2 cell=floor(p);
  vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
  seed+=dot(seed,seed.yzx+33.33);
  vec3 pick=fract((seed.xxy+seed.yzz)*seed.zyx);
  float phase=clockTime*(.81+.67*pick.z)+pick.y;
  vec2 delta=fract(p)-.34-.32*fract(pick.xy+floor(phase)*vec2(.7549,.56984));
  float r=length(delta);
  float age=fract(phase);
  float front=r-.285*sqrt(age);
  float envelope=(1.-smoothstep(.01,.067,abs(front)))*smoothstep(.0,.072,age)*(1.-age);
  return (delta/max(.022,r))*sin(front*108.)*envelope;
}

vec3 ttReflection(vec3 p,vec3 ray,float basin){
  // Ray-plane intersection in the same coordinate system as the sash glass.
  float side=ray.x<0.?-1.:1.;
  float run=(10.-p.x*side)/max(.001,abs(ray.x));
  vec2 hit=p.zy+ray.zy*run;
  float skyWeight;
  float lod=clamp(3.4-2.4*basin+.053*run,1.,5.);
  vec3 result=ttStreetProbe(ttBanks,ray,side,hit,run,lod,skyWeight);
  if(quality>0){
    float lamps=0.;
    for(int i=0;i<4;i++){
      vec3 to=ttLamps[i].xyz-p;
      float d=dot(to,to);
      float off=max(0.,1.-dot(ray,to)*inversesqrt(max(d,.01)));
      float lobe=1./(1.+off*(630.+2500.*basin));
      lamps+=ttLamps[i].w*lobe*lobe/(.52+.044*d);
    }
    result+=vec3(11.,4.75,1.12)*lamps;
  }
  return result;
}
#endif
`

export const wetMaterial=`
  float ttFilm=0.,ttBasin=0.;
  // Fully enclosed bays use tracked-in water and their material's own
  // damp response. Skip the exterior rain, runoff and puddle branch.
  if(!inHouse&&!inMarket&&ttWet>.001&&worldPt.y>.05){
    vec3 face=transpose(mat3(viewMatrix))*nonPerturbedNormal;
    float exposed=rainCover(worldPt+vec3(face.x*.205,.064,face.z*.205));
    float slope=max(0.,face.y);
    float runoff=(.29+.44*stain+.19*grainNoise)*smoothstep(-.63,.06,face.y);
    #ifdef TT_MASONRY
      // Slender runoff paths follow the masonry, slowing in the joints.
      if(exposed>.01&&quality>0&&vViewPosition.z<14.&&abs(face.y)<.52){
        vec3 path=worldPt*vec3(17.4,.69,17.4);
        path.xz+=.17*stain;
        float rivulet=smoothstep(.61,.92,billow(path));
        float bead=billow(worldPt*5.2+vec3(0.,clockTime*3.8,0.));
        runoff=mix(runoff,.83+.16*bead,rivulet*ttRain*(1.-smoothstep(7.,14.,vViewPosition.z)));
      }
    #endif
    float water=ttWet*exposed;
    ttFilm=water*mix(runoff,.94+.06*stain,slope);
    // Porous stone and timber darken as their diffuse layer fills. Painted
    // surfaces and corroded metal keep their underlying metallic response.
    float darken=ttFilm*(.24+.22*roughnessFactor)*(1.-.66*metalnessFactor);
    diffuseColor.rgb*=1.-darken;
    // Unsealed fabric and uncoated paper retain broad, soft highlights.
    #if defined(TT_POOL) || defined(TT_MASONRY) || defined(TT_CARTING) || defined(TT_POLY)
      float polish=.135+.122*grainNoise;
    #else
      float polish=.357+.17*grainNoise;
    #endif
    roughnessFactor=mix(roughnessFactor,min(roughnessFactor,polish),ttFilm);
    #ifdef TT_POOL
      float level=smoothstep(.971,.999,slope);
      if(level>.001&&water>.018&&ttPuddles>.005&&vViewPosition.z<25.){
        // Stable local drainage. Height differences between adjacent boards
        // bias each one separately and the scan's cavities hold the last drops.
        vec3 loc=worldPt*vec3(.88,.31,.88);
        float hollow=.63*billow(loc)+.23*billow(loc*3.37+5.6)+.14*grainNoise;
        #ifdef TT_GRAIN
          hollow+=clamp((1.-worldPt.y)*9.,-.074,.074)*step(.62,worldPt.y)*step(worldPt.y,1.12);
          hollow+=.087*(.61-texelRoughness.g);
        #endif
        float fill=hollow+.305*ttPuddles+.142*(1.-cavities);
        float nearPool=1.-smoothstep(13.,25.,vViewPosition.z);
        ttBasin=level*nearPool*exposed*smoothstep(.005,.135,ttPuddles)*smoothstep(.725,.802,fill);
        if(ttBasin>.001){
          vec2 tilt=vec2(stain-.5,grainNoise-.5)*.009;
          if(ttRain>.015&&vViewPosition.z<9.){
            vec2 ripple=ttRing(worldPt.xz*2.5);
            if(quality>1)ripple+=.68*ttRing(mat2(2.1,-2.68,2.68,2.1)*worldPt.xz+.173);
            tilt+=ripple*.097*ttRain*(1.-smoothstep(3.,9.,vViewPosition.z));
          }
          // Water levels out the scanned normal in the deep parts but some
          // microstructure still breaks through at the thin meniscus.
          nWorld=normalize(mix(nWorld,vec3(tilt.x,1.,tilt.y),.977*ttBasin));
          normal=mat3(viewMatrix)*nWorld;
          diffuseColor.rgb*=1.-.35*ttBasin;
          roughnessFactor=mix(roughnessFactor,.065+.047*ttRain,ttBasin);
        }
      }
    #endif
  }
`

export const wetReflection=`
  #if defined(TT_CARTING) || defined(TT_POLY)
    // Use the window and water probe in daylight too. Faces pointed back
    // into the well have baked low vertex exposure, including grazing angles.
    if(vViewPosition.z<8.&&worldPt.y>.02&&roughnessFactor<.69&&quality>0){
      float f=(1.-smoothstep(3.,8.,vViewPosition.z))*spec*spec*cavities;
      vec3 image=ttReflection(worldPt,reflectedDir,0.);
      #ifdef TT_POLY
        sheen+=image*(.064+.39*edge)*f;
      #else
        sheen+=image*(.041+.38*edge+.31*metalnessFactor)*f*min(1.,length(vColor.rgb)*5.);
      #endif
    }
  #endif
  #ifdef TT_POOL
    if(ttFilm>.008&&facingUp>.65&&vViewPosition.z<25.&&reflectedDir.y>.01&&(quality>0||ttBasin>.01)){
      float film=ttFilm*smoothstep(.65,.97,facingUp)*(1.-smoothstep(13.,25.,vViewPosition.z));
      float blend=max(ttBasin,.29*film);
      float fresnel=.027+.93*edge;
      vec3 reflected=ttReflection(worldPt,reflectedDir,ttBasin);
      sheen=mix(sheen,reflected*fresnel*cavities,blend);
    }
  #endif
`
