// One compact atlas for nine occupied bays. Project onto the walls of
// each room before addressing a face, so returns stay anchored as we walk.
// Three's WebP textures use bottom-up UVs. The face order and 25% overscan
// match tools/bake-rooms.cjs. No scene capture or readback at runtime.
export const roomProbe=`
#ifdef TT_GROUND
uniform sampler2D ttGround;
#endif
uniform sampler2D ttRooms;
uniform float ttReturnGain;
vec3 roomReturn(vec3 p,vec3 ray,float rough,float power){
  bool shop=p.z<0.;
  bool hall=p.y<9.5;
  bool shopFloor=p.y<13.46;
  float level=shop?0.:hall?1.:shopFloor?2.:3.;
  vec3 eye=shop?vec3(-13.46,2.49,-5.25):hall?vec3(-1.38,3.16,22.54):
           shopFloor?vec3(-4.,11.28,25.15):vec3(-3.85,15.11,27.08);
  vec3 lo=shop?vec3(-20.84,1.,-11.75):vec3(-8.36,hall?1.65:shopFloor?9.55:13.5,19.34);
  vec3 hi=shop?vec3(-10.,4.77,-.25):vec3(8.36,hall?9.35:shopFloor?13.30:17.25,31.66);
  if(shop&&p.x>0.){
    bool cafe=p.z< -40.;
    float bay=cafe?-56.:-18.;
    level=cafe?8.:7.;
    eye=cafe?vec3(13.14,2.55,-57.08):vec3(13.35,2.51,-18.58);
    lo=vec3(10.,1.,bay-5.75);
    hi=vec3(20.84,4.77,bay+5.75);
  }else if(p.z< -12.){
    bool back=p.x< -16.16;
    bool bed=back&&p.z< -19.5;
    level=bed?6.:back?5.:4.;
    eye=bed?vec3(-17.65,2.29,-21.65):back?vec3(-17.6,2.4,-16.7):vec3(-13.1,2.45,-19.6);
    lo=vec3(back?-20.71:-16.17,1.,back&&!bed?-19.5:-23.73);
    hi=vec3(back?-16.15:-10.,4.78,bed?-19.5:-14.45);
  }
  p=clamp(p,lo+.005,hi-.005);
  vec3 t=abs(mix(lo,hi,step(vec3(0.),ray))-p)/max(abs(ray),vec3(.00001));
  vec3 d=p+ray*min(min(t.x,t.y),t.z)-eye;
  vec3 a=abs(d);
  vec2 q;
  float face;
  if(a.y>max(a.x,a.z)){
    face=d.y>0.?4.:5.;
    q=vec2(d.x,sign(d.y)*d.z)/a.y;
  }else if(a.z>=a.x){
    face=d.z>0.?2.:0.;
    q=vec2(-sign(d.z)*d.x,d.y)/max(.0001,a.z);
  }else{
    face=d.x>0.?1.:3.;
    q=vec2(sign(d.x)*d.z,d.y)/a.x;
  }
  vec2 uv=(vec2(face,8.-level)+.5+.4*q)/vec2(6.,9.);
  vec3 c=textureLod(ttRooms,uv,clamp(.4+5.2*rough,.6,4.)).rgb;
  // The bake includes the film shoulder. Restore its radiance range,
  // weighting bright windowpanes toward the current daylight and dark
  // room contents toward the warm practical circuit.
  float aperture=smoothstep(.61,.96,min(c.g,c.b));
  vec3 sky=clamp(ttFill,vec3(.05),vec3(1.2))+ttFlash*.41;
  vec3 tint=mix(vec3(shop?.77:.067+.64*power)+sky*.22,sky,aperture);
  return ttReturnGain*tint*c*c*(.69+1.56*aperture);
}
`

export const roomMask=`
  bool inMarket=worldPt.x< -10.&&worldPt.x> -20.95&&abs(worldPt.z+6.)<5.8&&worldPt.y>.97&&worldPt.y<4.79;
  bool counterBay=worldPt.x>9.98&&worldPt.x<20.95&&worldPt.y>.97&&worldPt.y<4.79&&
                  min(abs(worldPt.z+18.),abs(worldPt.z+56.))<5.8;
  bool inHouse=worldPt.z>19.31&&worldPt.z<31.71&&abs(worldPt.x)<8.4&&worldPt.y>1.62&&worldPt.y<17.31;
`

export const interiorFinish=`
  #if defined(TT_POOL) || defined(TT_TILE) || defined(TT_HIDE) || defined(TT_CHINA)
    float polished=0.;
    if(inHouse||inMarket||counterBay){
      float facing=step(.71,nWorld.y);
      float falloff=1.-smoothstep(10.,17.,ttRange);
      #ifdef TT_CHINA
        // Fired glaze and plated hardware catch the shape of the actual room.
        polished=.46+.61*metalnessFactor;
        roughnessFactor=clamp(roughnessFactor+.14*(grainNoise-.5)+.07*(stain-.5),.17,.53);
      #endif
      #ifdef TT_TILE
        // Damp sand collects behind the threshold. Dry grout interrupts
        // the wet film and the beaten path has a smoother glaze.
        float storefront=worldPt.x<0.?6.:(worldPt.z< -40.?56.:18.);
        float path=1.-smoothstep(.18,1.96,abs(worldPt.z+storefront+sign(worldPt.x)*1.6+.32*sin(worldPt.x)));
        float damper=ttRange<17.?billow(worldPt*vec3(1.04,.1,1.47))+.23*stain+.08*grainNoise:0.;
        float tracked=1.-smoothstep(10.,15.,abs(worldPt.x));
        float wet=smoothstep(.611,.78,damper+.071*path+(.091+.14*ttWet)*tracked);
        wet*=1.-smoothstep(.67,.98,roughnessFactor);
        polished=falloff*(.35+1.26*wet+.14*path);
        // Glaze darkens in the joints first. Preserve dry chips on the lips.
        diffuseColor.rgb*=(.705-.29*wet*falloff)*mix(vec3(1.),vec3(.78,.9,.99),path*.5);
        polished*=1.17;
        roughnessFactor=mix(roughnessFactor,.145,.83*wet*falloff);
      #endif
      #ifdef TT_POOL
        float level=mod(worldPt.y-1.65+.04,3.95)-.04;
        if(inHouse&&abs(level)<.012&&facing>.5){
          bool ground=worldPt.y<2.;
          float wear=ttRange<17.?billow(worldPt*.89)+.25*grainNoise+.23*stain:0.;
          float edgeWater=1.-smoothstep(.13,1.67,min(8.36-abs(worldPt.x),6.16-abs(worldPt.z-25.5)));
          float patchWet=smoothstep(.63,.827,wear+(ground?.13:.047)*edgeWater*(.4+.6*ttWet));
          float ridges=1.;
          if(ground&&ttRange<17.){
            vec2 cuts=abs(fract((worldPt.xz+vec2(.53,1.2))/vec2(2.76,3.11)+.5)-.5);
            ridges=smoothstep(.0006,.0024,min(cuts.x,cuts.y)+(grainNoise-.46)*.002);
            ridges=mix(1.,ridges,falloff);
            // Aggregate, crushed joint edges and worn patches in the
            // sealer share the existing concrete normal / cavity texel.
            float joints=min(cuts.x,cuts.y);
            float scuff=(1.-smoothstep(.0,.022,joints))*(1.-grainNoise);
            float pores=clamp(2.7*(1.-cavities)+.37*(grainNoise-.49),0.,1.);
            patchWet*=1.-.67*pores;
            // The wear mask can saturate at a broken joint. Keep some
            // diffuse reflection and fade with the rest of the sealer.
            float patina=max(.16,1.-.61*scuff-.77*pores);
            diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.944,.88)*patina,falloff);
          }
          diffuseColor.rgb*=mix(.32,1.,ridges)*(ground?.422:.78)*(1.-.21*patchWet*falloff);
          polished=falloff*(ground?1.29:.83)*(.49+1.32*patchWet)*ridges;
          roughnessFactor=mix(roughnessFactor,ground?.113:.228,(.615+.365*patchWet)*ridges*falloff);
        }
      #endif
    }
  #endif
`

export const interiorSheen=`
  #ifdef TT_GROUND
    // Same receiver grid as tools/courtyard.cpp. The three channels
    // separate contact, window access and filtered fixture irradiance.
    float poolEnergy=0.;
    float plane=-1.;
    vec2 groundUV=vec2(0.);
    #ifdef TT_TILE
      if(abs(worldPt.y-1.)<.012){
        plane=worldPt.x<0.?4.:(worldPt.z< -40.?6.:5.);
        groundUV=vec2((abs(worldPt.x)-10.)/11.,.5+(worldPt.z+bay)/12.);
      }
    #elif defined(TT_PIER)
      if(abs(worldPt.y-1.)<.036&&abs(worldPt.x+5.)<4.99&&abs(worldPt.z-3.)<4.99){
        plane=7.;
        groundUV=(worldPt.xz+vec2(10.,2.))*.1;
      }
    #else
      if(inHouse){
        float level=(worldPt.y-1.65)/3.95;
        if(abs(level-round(level))<.0026){
          plane=round(level);
          groundUV=(worldPt.xz+vec2(8.5,-19.))/vec2(17.,13.);
        }
      }
    #endif
    if(plane>=0.&&facingUp>.42){
      vec2 origin=vec2(mod(plane,2.),floor(.5*plane));
      vec3 hit=textureLod(ttGround,(origin+clamp(groundUV,.002,.998))*vec2(.5,.25),0.).rgb;
      float contactLight=1.-.86*hit.r;
      mottled*=contactLight;
      if(plane<7.){
        poolEnergy=hit.b*hit.b*(inHouse?housePower.x:1.);
        irradiance*=.57+.96*hit.g;
        irradiance+=vec3(2.02,2.49,3.13)*hit.g*hit.g;
        sheen+=vec3(.084,.04,.014)*poolEnergy*spec;
      }
      sheen*=contactLight;
    }
  #endif
  #ifdef TT_SILVER
    // The convex loss-prevention mirror sees the aisles, not the sky.
    if(inMarket&&worldPt.y>2.95&&worldPt.x< -16.&&worldPt.z> -1.8){
      sheen+=roomReturn(worldPt,reflectedDir,.13,1.)*.83;
    }
  #endif
  #if defined(TT_POOL) || defined(TT_TILE) || defined(TT_HIDE) || defined(TT_CHINA)
    if((inMarket||inHouse||counterBay)&&ttRange<17.){
      float response=polished*(.285+1.21*edge)+metalnessFactor*(.29+.54*edge);
      #ifdef TT_HIDE
        response+=.073+.59*edge;
      #endif
      if(response>.002){
        vec3 returned=roomReturn(worldPt,reflectedDir,roughnessFactor,housePower.x);
        sheen+=returned*spec*spec*response*(1.-smoothstep(11.,17.,ttRange))*cavities;
      }
    }
  #endif
`
