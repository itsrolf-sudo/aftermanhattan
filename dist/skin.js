// Shared by both hands. UVs are metres in the bind pose, so a pore or
// birthmark follows the skin as the wrist turns. skinZone holds fractional
// nail, finger-pad and forearm coverage. The substrate colours and contact
// darkening around joints are on the vertices of the anatomical mesh.
import * as T from 'three'

export function skinMaterial(k){
  const loader=new T.TextureLoader()
  function tile(file){
    const map=loader.load('assets/'+file+'.webp')
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.setScalar(1/.085)
    map.anisotropy=4
    return map
  }
  const m=new T.MeshStandardMaterial({
    name:'Hands / epidermis', vertexColors:true,
    map:tile('skin'), normalMap:tile('skin-n'), roughnessMap:tile('hand-relief'), roughness:.54
  })
  // Opt out of flood stains and source surface variation from the three
  // skin samples, avoiding both procedural noise lookups in light.js.
  m.defines.TT_ANIMAL=1
  m.defines.STREET_PACK=1
  m.customProgramCacheKey=()=> 'hands-skin-2'
  const wet=m.userData.wet={value:0}
  const gloves=m.userData.gloves={value:0}
  m.onBeforeCompile=shader=>{
    shader.uniforms.handShell=gloves
    shader.uniforms.handWet=wet
    const shared='uniform float handShell; varying vec3 vZone; varying float foldWeight;\n'
    shader.vertexShader=shared+'attribute vec3 skinZone,tailor;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vZone=skinZone;
      // The relief tile uses a laid-flat thumb and real joint
      // positions, unlike the seamless pore and hair samples.
      vRoughnessMapUv=(tailor.xy+vec2(76.+128.*handShell,60.))/256.;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed+=normal*(tailor.z*.001*handShell);
    `).replace('#include <skinning_vertex>',`
      #include <skinning_vertex>
      // Measure actual flexion in the wrist frame. Palm-side contacts
      // deepen while the skin over the bent knuckle stretches.
      vec3 delta=transformed-position;
      foldWeight=smoothstep(.002,.041,length(delta))*smoothstep(.025,.074,position.y);
    `)
    shader.fragmentShader=shared+'uniform float handWet;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        // Linear pigment variation, capillary blush, fissures, follicle
        // coverage. Alpha here is data. This is an opaque, depth-tested mesh.
        vec4 dermis=texture2D(map,vMapUv);
        vec4 relief=texture2D(roughnessMap,vRoughnessMapUv);
        vec2 handMM=vRoughnessMapUv*256.-vec2(76.+128.*handShell,60.);
        float nail=vZone.x;
        float pad=vZone.y;
        float skin=1.-nail;
        float tissue=skin*(1.-.55*vZone.z)*(1.-handShell);
        float pores=1.-dermis.b;
        float dorsal=(1.-pad)*skin;
        float leather=smoothstep(.37,.62,relief.a);
        float finish=handShell*leather;
        vec2 foldSlope=vec2(0.);
        if(handShell>.5){
          // Oiled saddle panels, charcoal gussets and an ochre welt.
          // Reuse vertex occlusion under the cuff and between fingers.
          vec3 shell=mix(vec3(.026,.033,.033),vec3(.084,.103,.082),smoothstep(.19,.34,relief.a));
          shell=mix(shell,vec3(.252,.136,.073),leather);
          shell=mix(shell,vec3(.71,.325,.041),smoothstep(.79,.91,relief.a));
          float scuffed=clamp(2.1*(relief.b-.76)+.7*(dermis.r-.54),0.,.53);
          shell=mix(shell,vec3(.32,.247,.158),scuffed);
          float ao=clamp(vColor.r*2.0,.26,1.12);
          diffuseColor.rgb=shell*ao*(.68+.64*dermis.r)*pow2(relief.b*1.33)*(1.-.5*pores);
          diffuseColor.rgb*=1.-.25*pad;
          foldSlope=(relief.rg*2.-1.)*.91;
        }else{
          vec3 shift=vec3(.57,.59,.63)*(dermis.r-.5)+vec3(.23,-.35,-.42)*(dermis.g-.5);
          vec3 pigment=1.+shift*(1.-.29*pad);
          pigment*=1.-.32*pores;
          float follicles=mix(.32*(1.-pad),1.17,vZone.z);
          pigment*=1.-follicles*(1.-dermis.a)*vec3(.82,.92,.94);
          pigment*=mix(vec3(1.05,1.046,1.029),vec3(.72,.61,.58),pad)*foldWeight+(1.-foldWeight);
          // Thenar arc and transverse folds measured in the unflexed palm.
          // Several scales of the skin grain interrupt their taper. No extra
          // texture taps or animated UVs as the hand closes around a rung.
          float blood=relief.a-.57;
          pigment*=1.+dorsal*((relief.b-.75)*1.46+vec3(.32,-.18,-.16)*blood);
          foldSlope=(relief.rg*2.-1.)*(.71*dorsal+.24*pad);
          float pixel=fwidth(handMM.y)+.5*fwidth(handMM.x);
          if(pad>.01 && handMM.y>3. && handMM.y<79.){
            float x=handMM.x, y=handMM.y;
            vec2 radial=handMM+vec2(41.,-22.);
            vec3 d=vec3(length(radial)-33., y-52.+x*(.29+.004*x),
                        y-61.+x*(.28-.008*x));
            d+=vec3(1.8,-2.4,2.8)*(dermis.g-.5)+.92*(dermis.r-.5);
            vec3 fade=smoothstep(vec3(4.,-36.,-22.),vec3(21.,-20.,-6.),vec3(y,x,x))*
                  (1.-smoothstep(vec3(43.,12.,28.),vec3(57.,36.,42.),vec3(y,x,x)));
            fade*=pad*(1.-smoothstep(70.,78.,y))*(.94+.55*(dermis.r-.5));
            vec3 groove=exp2(-d*d*vec3(1.9,1.37,1.21)/(1.+pixel*pixel*.34))*fade/(1.+.3*pixel);
            vec3 slope=.31*d*groove;
            foldSlope+=-slope.x*radial/33.-slope.y*vec2(.29+.008*x,1.)-slope.z*vec2(.28-.016*x,1.);
            pigment*=1.-dot(groove,vec3(1.))*vec3(.18,.29,.35);
          }
          diffuseColor.rgb*=mix(pigment,vec3(1.+.12*(dermis.r-.5)),nail);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        // Tangent slopes and roughness share a mip chain. The film from a
        // swim fills skin furrows first. The district still handles rain.
        vec3 skinDetail=texture2D(normalMap,vNormalMapUv).rgb;
        float moisture=handWet*(.78+.22*dermis.b)*(1.-.63*handShell+.34*finish);
        float roughnessFactor=mix(clamp(skinDetail.b,.39,.76)+.053*pad,.327+.047*(dermis.r-.5),nail);
        roughnessFactor+=handShell*.176-finish*.23;
        roughnessFactor=mix(roughnessFactor,.217+.07*pores,moisture);
        diffuseColor.rgb*=1.-.11*moisture;
        vec4 texelRoughness=vec4(1.-.57*pores*skin,roughnessFactor,0.,1.);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec2 skinSlope=(skinDetail.xy*2.-1.)*(.39-.18*moisture);
        // A fine arched ridge field on volar skin. Fade under the actual
        // pixel footprint before the ridge period becomes subpixel.
        vec2 fingerprint=vNormalMapUv*vec2(33.,174.);
        vec2 detail=1.-smoothstep(.19,.48,fwidth(vNormalMapUv*vec2(167.,174.)));
        skinSlope.y+=pad*detail.y*.079*sin(6.2831853*fingerprint.y+1.47*sin(fingerprint.x)+2.7*dermis.g);
        skinSlope*=vec2(1.-.81*nail,1.-.96*nail);
        skinSlope.x+=nail*detail.x*.031*sin(1049.29*vNormalMapUv.x+dermis.g);
        skinSlope+=foldSlope;
        if(handShell>.5){
          vec2 twill=vNormalMapUv*vec2(102.,84.);
          float yarn=sin(6.2831853*(twill.x+twill.y))*.174;
          skinSlope+=vec2(yarn)*detail.x*(1.-leather);
        }
        normal=normalize(tbn*vec3(skinSlope,1.));
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // Lower dry skin F0 than varnish. Curved nail plates retain a
        // more concentrated highlight through the standard GGX lobe.
        material.specularColor=vec3(mix(.026,.041,nail+.72*handShell));
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // First-order diffusion. Suppress a little face-on red, return
        // its energy near the terminator and backlit finger pads. Drive
        // the return from the existing irradiance so it dies in shadow.
        float grazing=pow2(1.-saturate(dot(nonPerturbedNormal,geometryViewDir)));
        float through=0.;
        #if NUM_DIR_LIGHTS > 0
          vec3 L=directionalLights[0].direction;
          through=saturate(-dot(geometryViewDir,L))*saturate(.46-dot(nonPerturbedNormal,L));
        #endif
        // Warm light through finger webs falls off with tissue depth.
        float thin=smoothstep(65.,118.,handMM.y)*(1.-vZone.z);
        reflectedLight.directDiffuse*=1.-tissue*vec3(.081,.041,.032);
        reflectedLight.indirectDiffuse*=1.+tissue*thin*through*vec3(.77,.14,.045);
        reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse*
          (handShell*grazing*(.42-.27*leather));
        reflectedLight.indirectDiffuse*=1.+tissue*vec3(.38,.087,.046)*
          (.084+grazing*(.82+1.68*through+.24*pad));
      `)
  }
  return m
}
