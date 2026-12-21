import {lightUniforms} from './celestial.js'

// Octahedral hemisphere. The zenith is a single point at the centre, no
// longitude seam or special case at the pole. The atlas stores optical
// properties, leaving illumination responsive throughout a slow sky update.
export const radiance=lightUniforms+`
uniform sampler2D cloudOld,cloudNew;
uniform float cloudMix;
uniform vec2 cloudAge;
vec2 domeAddress(vec3 d){
  vec2 q=d.xz/max(.000001,abs(d.x)+abs(d.z)+max(0.,d.y));
  return vec2(q.x-q.y,q.x+q.y)*.5+.5;
}
vec4 cloudSample(sampler2D atlas,vec2 at,float h){
  #ifdef TT_SKY_DOME
    // Four bilinear taps over the grazing-angle footprint. Reflections
    // already have their own roughness filtering and only need the centre.
    vec2 dx=vec2(.38+.35*(1.-smoothstep(.08,.53,h)),0.)/float(textureSize(atlas,0).x);
    vec2 a=dx+dx.yx,b=dx-dx.yx;
    return .25*(texture2D(atlas,at+a)+texture2D(atlas,at-a)+texture2D(atlas,at+b)+texture2D(atlas,at-b));
  #else
    return texture2D(atlas,at);
  #endif
}
vec4 reconstruct(vec3 d){
  // Reproject both histories toward the current air parcel. No screen
  // history is retained when turning, entering a room or crossing water.
  vec3 p=cameraPosition-vec3(0.,0.,-42.);
  vec3 base=d+vec3(p.x,0.,p.z)*(.00132*d.y)+vec3(0.,p.y*.00132*d.y,0.);
  vec3 drift=vec3(.57,0.,.246)*(.0133*d.y);
  vec4 a=cloudSample(cloudOld,domeAddress(base+drift*cloudAge.x),d.y);
  vec4 b=cloudSample(cloudNew,domeAddress(base+drift*cloudAge.y),d.y);
  // High-contrast disocclusions should show one edge, not two ghost rims.
  float edge=smoothstep(.105,.75,abs(b.x-a.x));
  float f=mix(cloudMix,smoothstep(.15,.85,cloudMix),edge*.69);
  return mix(a,b,f);
}
vec3 skyRadiance(vec3 d){
  float h=clamp(d.y,.0,1.);
  float day=ttDay,gold=ttDusk,storm=smoothstep(.13,1.,ttStorm);
  float mu=max(dot(d,sunRay),0.);
  float toward=max(dot(d,ttSolar),0.);
  float disk=dot(d-sunRay,d-sunRay);
  float skyMix=1.-exp(-h*8.25);
  vec3 sky=mix(ttHorizon,ttZenith,skyMix);
  // Forward aerosol scattering, a long warm belt at the solar horizon,
  // and the blue shadow of the earth on the opposite side at twilight.
  float amber=gold*(1.-storm);
  vec3 band=vec3(2.33,.778,.098)*pow(toward,4.)+vec3(.245,.071,.122);
  sky+=amber*band*exp(-h*4.68);
  sky+=vec3(.052,.036,.061)*gold*exp(-abs(h-.24)*9.)*(1.-toward);
  vec3 beam=ttKey*(1.-.973*storm)*(1.-.87*ttFog);
  float lobe=pow(mu,17.);
  float glare=.025*pow(mu,3.)+.124*lobe*lobe+1.8*exp(-disk*243.);
  sky+=beam*(glare+(1.-smoothstep(.000022,.000046,disk))*13.);
  if(ttLunar>.001){
    float disc=1.-smoothstep(.000043,.000075,disk);
    sky+=vec3(.57,.695,.89)*ttLunar*(1.-.977*storm)*(disc*5.9+.074*pow(mu,28.));
  }
  if(h>.004){
    vec4 medium=reconstruct(d);
    float opacity=medium.x;
    float depth=medium.w;
    // Premultiplied single scattering, diffuse skylight, and the return
    // from the ground. Dense cloud undersides catch sodium-lit city glow.
    vec3 shade=mix(vec3(.009,.014,.031),vec3(.025,.047,.093),day);
    vec3 high=mix(vec3(.014,.026,.054),vec3(.288,.398,.539),day);
    shade+=vec3(.019,.009,.003)*(1.-day)*(1.-.6*h);
    shade=mix(shade,vec3(.066,.044,.088),amber*.72);
    high=mix(high,vec3(.647,.258,.155),amber*(.61+.26*toward));
    vec3 fogged=shade*opacity+high*medium.z;
    fogged*=1.-storm*.53;
    float rim=4.*opacity*(1.-opacity);
    float phase=.78+.34*pow(mu,3.)+1.47*lobe+2.2*exp(-disk*115.);
    phase*=.91+.58*rim;
    fogged+=medium.y*(beam*phase+vec3(.61,.189,.037)*amber*(.47+.68*toward));
    fogged+=vec3(.555,.157,.053)*amber*depth*(.63+.56*toward);
    float highVeil=exp(-h*7.2)*.59;
    fogged=mix(fogged,ttHorizon*opacity,highVeil);
    sky=mix(sky,sky*(1.-opacity)+fogged,smoothstep(.004,.155,h));
    if(ttFlash>.0){
      vec3 origin=normalize(ttBolt+vec3(0.,77.,0.)-cameraPosition);
      float cone=max(0.,dot(origin,d));
      float scatter=.065+.24*pow(cone,7.)+.72*pow(cone,55.);
      sky+=vec3(.68,.78,1.)*ttFlash*scatter*(.33+.45*opacity+medium.z);
    }
  }
  // The extinction gradient approaches the same horizon as scene fog.
  float air=exp(-ttFog*(.44+1.91*exp(-h*3.4)));
  return mix(ttHorizon,sky,air*smoothstep(-.015,.038,h));
}
`
