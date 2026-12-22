// Shared by both hands. UVs are metres in the bind pose, so a pore or
// birthmark follows the skin as the wrist turns. skinZone holds a plate
// flag and two local coordinates. On skin these are pad and forearm
// coverage, on nails they run across and along the keratin plate.
import * as T from 'three'

export function skinMaterial(k){
  const loader=k.loader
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
  m.customProgramCacheKey=()=> 'hands-skin-5'
  const wet=m.userData.wet={value:0}
  const gloves=m.userData.gloves={value:0}
  // One material even when a wet support hand and a dry reaching
  // hand take different loads. Select one entry in the vertex stage.
  const pressure=m.userData.contact={value:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)]}
  m.onBeforeCompile=shader=>{
    shader.uniforms.handContact=pressure
    shader.uniforms.handShell=gloves
    shader.uniforms.handWet=wet
    const shared='uniform float handShell; varying vec3 vZone; varying vec4 vFlex;\n'
    shader.vertexShader=shared+'attribute vec3 skinZone,tailor; uniform vec4 handContact[2];\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vZone=skinZone;
      // Break the mirror symmetry of fine pigmentation, hairs and rain
      // without changing the placement of either anatomical relief.
      bool leftWrist=determinant(mat3(modelMatrix))<0.;
      vec2 shiftUV=leftWrist?vec2(.391,.624):vec2(0.);
      vMapUv+=shiftUV;
      vNormalMapUv+=shiftUV;
      // The relief tile uses a laid-flat thumb and real joint
      // positions, unlike the seamless pore and hair samples.
      vRoughnessMapUv=(tailor.xy+vec2(76.+128.*handShell,60.))/256.;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed+=normal*(tailor.z*.001*handShell);
    `).replace('#include <skinbase_vertex>',`
      // Detached identity bind. Only the thenar pad and finger roots use
      // a third weight. Reuse the affine blend for position and normal.
      mat4 skinMatrix=getBoneMatrix(skinIndex.x)*skinWeight.x+
                      getBoneMatrix(skinIndex.y)*skinWeight.y;
      if(skinWeight.z>0.)skinMatrix+=getBoneMatrix(skinIndex.z)*skinWeight.z;
    `).replace('#include <skinnormal_vertex>',`
      objectNormal=mat3(skinMatrix)*objectNormal;
    `).replace('#include <skinning_vertex>',`
      transformed=(skinMatrix*vec4(transformed,1.)).xyz;
      // Skinning shortens a blended normal at a flexing joint. Return
      // up to 2 mm of lost volume on the back of a closing knuckle.
      // The pressure pads, nail plates and cuff retain their fitted shape.
      float strain=clamp(1.-dot(objectNormal,objectNormal),0.,.65);
      float cap=(1.-skinZone.x)*(1.-smoothstep(.04,.54,skinZone.y));
      cap*=smoothstep(.36,.86,normal.z)*smoothstep(-.03,.0,position.y);
      transformed+=objectNormal*(.0048*strain*cap);
      // Measure bending relative to the palm. Translation alone would
      // mistake a straight, outstretched finger for a loaded knuckle.
      float arc=1.-skinMatrix[1].y;
      float fold=clamp(.61*arc+1.28*strain,0.,1.)*smoothstep(.024,.079,position.y);
      vec4 state=leftWrist?handContact[0]:handContact[1];
      float pressure=0.;
      if(state.y>0.){
        // Distance to the actual grasp axis in wrist space. A ball has a
        // finite profile across the knuckles, a rail continues past them.
        float radius=abs(state.x);
        vec3 p=transformed-vec3(0.,.085,-.014-radius);
        float gap=length(vec3(p.x*float(state.x<0.),p.yz))-radius;
        pressure=state.y*(1.-smoothstep(.0007,.014,gap));
      }
      // A bent wrist compresses only the inside of the joint. The
      // opposite surface stretches along the radius. Do not move contacts.
      float wrist=state.w*normal.z*(1.-smoothstep(.003,.028,abs(position.y)));
      float belly=(1.-smoothstep(.012,.033,abs(position.y+.022)))*state.z;
      transformed+=objectNormal*(.0015*belly+.00066*max(0.,wrist));
      vFlex=vec4(fold,pressure,state.z,wrist);
    `)
    shader.fragmentShader=shared+'uniform float handWet;\n'+shader.fragmentShader
      // Apply the vertex pigment exactly once, on bare surfaces. Cloth
      // and leather inherit occlusion but none of the skin's red tint.
      .replace('#include <color_fragment>','')
      .replace('#include <map_fragment>',`
        // Linear pigment variation, capillary blush, fissures, follicle
        // coverage. Alpha here is data. This is an opaque, depth-tested mesh.
        vec4 dermis=texture2D(map,vMapUv);
        vec4 relief=texture2D(roughnessMap,vRoughnessMapUv);
        vec2 handMM=vRoughnessMapUv*256.-vec2(76.+128.*handShell,60.);
        float foldWeight=vFlex.x;
        float occlusion=vFlex.y;
        float effort=vFlex.z;
        float compression=vFlex.w;
        float nail=vZone.x;
        float skin=1.-nail;
        float pad=vZone.y*skin;
        float forearm=vZone.z*skin;
        float tissue=skin*(1.-.55*forearm)*(1.-handShell);
        float pores=1.-dermis.b;
        float dorsal=(1.-pad)*skin;
        float leather=smoothstep(.44,.61,relief.a);
        float finish=handShell*leather;
        float nailEdge=0.;
        float pixel=fwidth(handMM.y)+.5*fwidth(handMM.x);
        vec2 foldSlope=vec2(0.);
        if(handShell>.5){
          // Oiled saddle panels, charcoal gussets and an ochre welt.
          // Reuse vertex occlusion under the cuff and between fingers.
          vec3 shell=mix(vec3(.014,.018,.017),vec3(.041,.050,.041),smoothstep(.19,.32,relief.a));
          shell=mix(shell,vec3(.194,.077,.031),leather);
          shell=mix(shell,vec3(.57,.246,.036),smoothstep(.87,.93,relief.a));
          float scuffed=clamp(1.63*(relief.b-.778)+.97*(dermis.r-.56),0.,.58);
          shell=mix(shell,vec3(.32,.184,.091),scuffed*leather);
          float thread=smoothstep(.855,.994,relief.b)*smoothstep(.39,.48,relief.a);
          shell=mix(shell,vec3(.44,.316,.18),.74*thread);
          float ao=clamp(vColor.r*1.89,.31,1.06);
          diffuseColor.rgb=shell*ao*(.55+.89*dermis.r)*pow2(relief.b*1.33)*(1.-.51*pores);
          diffuseColor.rgb*=1.-.25*pad-.16*pad*foldWeight;
          foldSlope=(relief.rg*2.-1.)*(.84+.24*leather);
        }else if(nail>.5){
          // Pink bed under translucent keratin, a pale lunula set back
          // from the cuticle and a thin, uneven ivory edge. The plate's
          // longitudinal grooves and border remain aligned while bending.
          float u=vZone.y,v=vZone.z;
          float blur=clamp(.022+.041*pixel,.026,.15);
          float base=v+.18*u*u;
          float moon=1.-smoothstep(.145-blur,.145+blur,base);
          float lip=smoothstep(.873-blur,.873+blur,v+.021*(dermis.g-.5)+.041*u*u);
          float rim=smoothstep(.61,.89,abs(u));
          float root=1.-smoothstep(.02,.125+blur,v);
          vec3 plate=vColor.rgb*vec3(.99,.928,.951);
          plate+=vec3(.036,.063,.050)*foldWeight*(1.-rim)*v;
          plate=mix(plate,vec3(.773,.596,.494),.36*moon);
          plate=mix(plate,vec3(.816,.703,.572),.66*lip);
          plate*=1.-(.22*rim+.27*root)*vec3(.78,1.,1.05);
          diffuseColor.rgb=plate*(1.+.132*(dermis.r-.5));
          nailEdge=max(max(rim,root),lip*.51);
          foldSlope=vec2(.15*u*rim,-.1*root+.112*lip);
        }else{
          // A warmer capillary bed shows through the less pigmented pads.
          // Keep the palm free of the fine hair visible along the ulna.
          vec3 shift=vec3(.69,.729,.77)*(dermis.r-.5)+vec3(.262,-.358,-.394)*(dermis.g-.5);
          vec3 pigment=1.+shift*(1.-.43*pad);
          pigment*=1.-.42*pores;
          float follicles=mix(.375,1.28,forearm)*(1.-.94*pad);
          pigment*=1.-follicles*(1.-dermis.a)*vec3(.91,.94,.96);
          float blood=relief.a-.57;
          // Tissue on the stretched side of a bending wrist blanches,
          // with more blood visible either side of the pressure patch.
          float veins=max(0.,-blood)*dorsal;
          pigment*=1.+veins*vec3(-.64,.21,.39);
          pigment*=1.+compression*vec3(-.038,-.112,-.116);
          pigment*=1.-.22*occlusion*vec3(.81,.45,.38);
          float arch=smoothstep(.019,.219,blood);
          // Stretched skin blanches above a loaded joint, while tissue
          // either side of the gripping surface warms and falls in shade.
          pigment*=1.+foldWeight*mix(vec3(.071,.157,.165)*arch,vec3(-.19,-.30,-.33),pad);
          pigment*=1.+dorsal*((relief.b-.75)*1.53+vec3(.38,-.133,-.073)*blood);
          pigment*=vec3(.98,1.013,1.052)+pad*vec3(.022,-.038,-.038);
          // Extension smooths the transverse folds on the dorsal side.
          // The facing volar folds compress as the fingertips close.
          foldSlope=(relief.rg*2.-1.)*(.76*dorsal+.19*pad);
          foldSlope.x*=1.+effort*dorsal*.31;
          foldSlope.y*=1.+foldWeight*(.57*pad-.23*arch)+compression*.62;
          float valley=max(0.,.75-relief.b);
          pigment*=1.-dorsal*valley*(.61*effort+.43*max(0.,compression));
          // Thenar arc and transverse folds measured in the unflexed palm.
          // Several scales of the skin grain interrupt their taper. No extra
          // texture taps or animated UVs as the hand closes around a rung.
          if(pad>.01 && handMM.y>3. && handMM.y<79.){
            float x=handMM.x, y=handMM.y;
            vec2 radial=handMM+vec2(41.,-22.);
            vec3 d=vec3(length(radial)-33., y-52.+x*(.29+.004*x),
                        y-61.+x*(.28-.008*x));
            d+=vec3(1.8,-2.4,2.8)*(dermis.g-.5)+.92*(dermis.r-.5);
            vec3 fade=smoothstep(vec3(4.,-36.,-22.),vec3(21.,-20.,-6.),vec3(y,x,x))*
                  (1.-smoothstep(vec3(43.,12.,28.),vec3(57.,36.,42.),vec3(y,x,x)));
            fade*=pad*(1.-smoothstep(70.,78.,y))*(.99+.57*(dermis.r-.5));
            vec3 groove=exp2(-d*d*vec3(1.9,1.37,1.21)/(1.+pixel*pixel*.34))*fade/(1.+.3*pixel);
            vec3 slope=.31*d*groove;
            foldSlope+=-slope.x*radial/33.-slope.y*vec2(.29+.008*x,1.)-slope.z*vec2(.28-.016*x,1.);
            pigment*=1.-dot(groove,vec3(1.))*vec3(.225,.343,.386);
          }
          diffuseColor.rgb=vColor.rgb*max(pigment,vec3(.064));
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        // Tangent slopes and roughness share a mip chain. The film from a
        // swim fills skin furrows first. The district still handles rain.
        vec4 skinDetail=texture2D(normalMap,vNormalMapUv);
        float hold=1.-.66*handShell+.41*finish-.17*pad;
        float moisture=handWet*hold*clamp(1.18-.55*skinDetail.b+.45*(dermis.r-.5),.57,1.);
        float bead=0.;
        if(handWet>.04){
          // Retained water stays on the same patch of skin as it dries.
          // Suppress the separate air/water interfaces below the canal.
          float y=cameraPosition.y-(transpose(mat3(viewMatrix))*vViewPosition).y;
          float height=1.-skinDetail.a-.2*pow2(1.-handWet);
          bead=smoothstep(.029,.24,height)*smoothstep(.04,.57,handWet)*hold*smoothstep(-.006,.023,y);
        }
        float roughnessFactor=clamp(skinDetail.b-.037+.065*pad-
          tissue*foldWeight*.054*dorsal+.04*pores,.334,.72);
        roughnessFactor=mix(roughnessFactor,.276+.109*nailEdge+.064*(dermis.r-.5),nail);
        roughnessFactor+=handShell*.212-finish*.249;
        roughnessFactor=mix(roughnessFactor,.209+.122*pores,moisture);
        roughnessFactor=mix(roughnessFactor,.134,bead);
        diffuseColor.rgb*=1.-(.117+.085*handShell)*moisture-.182*bead;
        // Reduce irradiance inside a closed grip, with a narrower zone
        // of direct occlusion where skin actually meets the hardware.
        diffuseColor.rgb*=1.-.31*occlusion;
        roughnessFactor+=.052*occlusion;
        vec4 texelRoughness=vec4((1.-.57*pores*skin)*(1.-.66*occlusion),
                                 roughnessFactor,0.,1.);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec2 skinSlope=(skinDetail.xy*2.-1.)*(.438-.22*moisture);
        // A fine arched ridge field on volar skin. Fade under the actual
        // pixel footprint before the ridge period becomes subpixel.
        vec2 footprint=fwidth(vNormalMapUv);
        if(handShell>.5){
          vec2 twill=vNormalMapUv*vec2(102.,84.);
          float weave=(1.-smoothstep(.19,.53,dot(footprint,vec2(102.,84.))))*(1.-leather);
          if(weave>0.){
            vec2 yarn=sin(6.2831853*vec2(twill.x+twill.y,twill.x-twill.y))*.143;
            skinSlope+=vec2(yarn.x+yarn.y,yarn.x-yarn.y)*weave;
          }
        }else if(nail>.5){
          float ridge=1.-smoothstep(.18,.49,126.*footprint.x);
          skinSlope*=vec2(.15,.052);
          skinSlope.x+=ridge*.035*sin(791.68*vNormalMapUv.x+dermis.g);
        }else if(pad>.02){
          float ridge=1.-smoothstep(.19,.48,174.*footprint.y);
          if(ridge>0.){
            vec2 fingerprint=vNormalMapUv*vec2(33.,174.);
            skinSlope.y+=pad*ridge*.089*sin(6.2831853*fingerprint.y+1.47*sin(fingerprint.x)+2.7*dermis.g);
          }
        }
        normal=normalize(tbn*vec3(skinSlope+foldSlope,1.));
        if(handWet>.04){
          // The inverse water height is in mm. Reconstruct its slope on
          // the deformed surface using the same filtered texel. This also
          // handles mirroring and grazing angles without adjacent taps.
          vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
          vec3 U=cross(dy,nonPerturbedNormal),V=cross(nonPerturbedNormal,dx);
          vec3 slope=U*dFdx(skinDetail.a)+V*dFdy(skinDetail.a);
          float area=max(1.e-9,dot(dx,U));
          vec3 dome=nonPerturbedNormal+slope*(.001/area);
          normal=normalize(mix(normal,dome,bead));
        }
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // Lower dry skin F0 than varnish. Curved nail plates retain a
        // more concentrated highlight through the standard GGX lobe.
        float reflectance=.025+.014*nail+.006*handShell+.012*finish;
        material.specularColor=vec3(mix(reflectance,.022,bead));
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
        // Warm return at the thinner lateral edges and fingertips,
        // suppressed on knuckle crests and at self-occluding creases.
        float thin=smoothstep(60.,132.,handMM.y)*(1.-forearm)*
          (.73+.48*grazing+.26*pad)*(1.-.45*foldWeight);
        // Broad, low-contrast tissue return. Reduce the chalky cast
        // on sunlit knuckles and preserve blood colour in backlit webs.
        reflectedLight.directDiffuse*=1.-tissue*vec3(.157,.153,.152);
        reflectedLight.indirectDiffuse*=1.+tissue*thin*through*vec3(.82,.205,.074);
        reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse*
          (handShell*grazing*(.59-.41*leather)*(1.-moisture));
        reflectedLight.indirectDiffuse*=1.+tissue*vec3(.34,.107,.057)*
          (.057+grazing*(.86+1.32*through+.24*pad));
        // A broad return from overhead brightens the wet upper edge of
        // a bead or curved nail even outside the narrow solar reflection.
        float polish=.049*nail+.026*finish+.061*moisture+.39*bead;
        float up=(transpose(mat3(viewMatrix))*reflect(-geometryViewDir,normal)).y;
        reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*polish*
          pow2(smoothstep(-.14,.92,up))*(1.+.88*grazing);
      `)
  }
  return m
}
