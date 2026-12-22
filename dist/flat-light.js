import * as T from 'three'

// Static receivers share one sheet. Store UVs in signed normalized shorts.
// The negative half addresses single vertices on folded or rounded parts.
// The positive half addresses quad interiors with a bilinear footprint.
// Bounds and ordering depend only on the authored meshes, never the camera.
export const extent=1536
const {abs,round,min,max}=Math

export function roomSheets(address,mats,loader=new T.TextureLoader()){
  const shelves=[],targets=[],origin=new T.Vector3(),u=origin.clone(),v=u.clone()
  const api={add,seal,address,visit:null}
  function add(mesh,quads){
    const m=mesh.material
    if(!address.bake||!m.isMeshStandardMaterial||m.transparent||m.alphaTest||
       m===mats.brick||m===mats.brick2||
       (m!==mats.tile&&m.onBeforeCompile!==T.Material.prototype.onBeforeCompile))return
    const g=mesh.geometry,p=g.attributes.position
    const coord=new Int16Array(p.count*2)
    g.setAttribute('flatCoord',new T.BufferAttribute(coord,2,true))
    // Keep the original material available to the other buildings.
    const local=m.clone()
    local.onBeforeCompile=m.onBeforeCompile
    targets.push({g,coord,local})
    local.defines={...m.defines,TT_FLAT:1}
    mesh.material=local
    if(!quads)return
    for(const i of quads){
      origin.fromBufferAttribute(p,i)
      u.fromBufferAttribute(p,i+1).sub(origin)
      v.fromBufferAttribute(p,i+2).sub(origin)
      const a=round(u.length()*1000),b=round(v.length()*1000)
      if(min(a,b)<22||max(a,b)<99||a*b<7300)continue
      const y=origin.y+.5*(u.y+v.y)
      if(y<.995||y>4.817)continue
      const across=a>=b
      shelves.push({g,i,coord,across,long:max(a,b),short:min(a,b)})
    }
  }
  function seal(){
    if(!targets.length)return
    shelves.sort((a,b)=>b.short-a.short||b.long-a.long)
    const vertices=targets.reduce((s,t)=>s+t.coord.length/2,0)-4*shelves.length
    let rows=0,density=46
    for(;density>4;density-=2){
      let x=0,y=0,h=0
      for(const r of shelves){
        r.w=max(2,round(r.long*density/1000))
        r.h=max(2,round(r.short*density/1000))
        if(x+r.w>extent){x=0;y+=h;h=0}
        r.x=x;r.y=y
        x+=r.w;h=max(h,r.h)
      }
      rows=y+h
      if(rows*extent+vertices<=extent*extent)break
    }
    if(density<=4)throw Error('Apartment light sheet capacity')
    const place=(array,i,x,y,sign)=>{
      array[2*i]=sign*round(32767*(x+.5)/extent)
      array[2*i+1]=round(32767*(y+.5)/extent)
    }
    for(const r of shelves){
      for(let j=0;j<4;j++){
        const sx=r.across?(j&1):(j>>1),sy=r.across?(j>>1):(j&1)
        place(r.coord,r.i+j,r.x+sx*(r.w-1),r.y+sy*(r.h-1),1)
      }
      api.visit?.(r)
    }
    let offset=rows*extent
    for(const {g,coord} of targets){
      for(let i=0;i<coord.length/2;i++)if(!coord[i*2]){
        const x=offset%extent,y=Math.floor(offset/extent)
        place(coord,i,x,y,-1)
        if(api.visit)api.visit({g,i,x,y,w:1,h:1,vertex:true})
        offset++
      }
    }
    api.counts={density,rectangles:shelves.length,vertices,rows}
    const sheet=loader.load('assets/'+address.bake+'.webp')
    sheet.minFilter=sheet.magFilter=T.LinearFilter
    sheet.generateMipmaps=false
    for(const {local} of targets)local.flatSheet=sheet
    shelves.length=targets.length=0
  }
  return api
}

// Quantise only in the vertex stage, before interpolation. Pixel centres
// prevent leakage between neighbouring charts with no mip tails or gutters.
export function bindFlat(shader,sheet){
  shader.uniforms.ttHome={value:sheet}
  const shared=`uniform highp sampler2D ttHome;
    varying highp vec2 flatUV;
    varying highp vec3 flatCurve;
  `
  shader.vertexShader=shared+'attribute vec2 flatCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 homePixel=floor(abs(flatCoord)*${extent}.);
    flatUV=sign(flatCoord)*(homePixel+.5)/${extent}.;
    flatCurve=vec3(0.);
    if(flatCoord.x<0.)flatCurve=texelFetch(ttHome,ivec2(homePixel),0).rgb;
  `)
  shader.fragmentShader=shared+shader.fragmentShader
}

// Replace the ambient and local fixture lookup on static receivers.
// Keep the directional shadow, live sky, fog, lightning and film response.
export const flatRadiance=`
  vec3 code=flatUV.x<0.?flatCurve:textureLod(ttHome,flatUV,0.).rgb;
  vec2 energy=code.xy*code.xy;
  energy/=max(1.-energy,vec2(.015));
  float access=code.z;
  vec3 viewDirWorld=normalize(cameraPosition-worldPt);
  vec3 reflectedDir=reflect(-viewDirWorld,nWorld);
  float edge=pow(1.-clamp(dot(viewDirWorld,nWorld),0.,1.),4.);
  float mottled=.903+.149*stain+.047*grainNoise;
  vec3 warm=vec3(1.31,.858,.55);
  vec3 outside=ttFill*vec3(1.19,1.49,1.83)*(1.-ttStorm*.26)+vec3(1.2,1.58,2.)*ttFlash;
  vec3 smoothN=transpose(mat3(viewMatrix))*nonPerturbedNormal;
  // Preserve the directionality in the woven, lime and timber normals.
  bool hallSide=worldPt.z> -14.47;
  bool rearRoom=worldPt.x< -16.16&&worldPt.z< -19.5;
  vec3 luminaire=hallSide?vec3(worldPt.x< -15.?-17.35:-12.3,3.9,-13.32):
      rearRoom?vec3(-20.184,2.08,-20.495):worldPt.z< -18.97?
      vec3(-14.683,2.72,-22.538):vec3(-17.683,3.41,-16.652);
  vec3 toLight=luminaire-worldPt;
  float radius2=dot(toLight,toLight);
  toLight*=inversesqrt(.00001+radius2);
  float relief=dot(nWorld-smoothN,toLight);
  float microRelief=clamp(1.+.77*relief,.51,1.48);
  // A satin footpath turns at the dividing wall into the kitchen. The
  // sill patches absorb rain, but not beyond the first few planks.
  float polish=0.;
  #ifdef TT_GRAIN
    if(abs(worldPt.y-1.001)<.002&&smoothN.y>.98){
      float walk=min(abs(worldPt.x+15.17),abs(worldPt.z+16.16)+max(0.,worldPt.x+14.66));
      float damp=smoothstep(-11.85,-10.31,worldPt.x)*(.39+.61*ttFilm);
      polish=(1.-smoothstep(.12,1.28,walk))*(.32+.47*stain)+damp;
      diffuseColor.rgb*=vec3(.91,.875,.85)*(.91+.17*grainNoise-.17*damp);
      roughnessFactor=clamp(roughnessFactor-.16*polish+.13*(stain-.5),.20,.94);
    }
  #endif
  irradiance=(warm*energy.x*microRelief+outside*energy.y+vec3(.018,.013,.012))*cavities;
  irradiance*=mix(.62,1.05,access);
  // Water bounces onto the underside of the window recess. Respect
  // daylight visibility from the room bake, including closed partitions.
  if(worldPt.x> -13.2&&worldPt.y<3.65){
    vec2 waveUV=worldPt.zy*vec2(6.4,9.2);
    float ripple=sin(waveUV.x+clockTime*.91+1.7*sin(waveUV.y*.6-clockTime))+
                 sin(waveUV.y+clockTime*1.09);
    float curl=1.-smoothstep(.04,.48,abs(ripple+.37*stain));
    float focus=smoothstep(-13.2,-10.,worldPt.x)*(1.-smoothstep(1.63,3.65,worldPt.y));
    irradiance+=vec3(.10,.26,.244)*outside*focus*curl*curl*min(1.,energy.y)*access*cavities;
  }
  vec3 sheen=vec3(0.);
  #if !defined(TT_PLASTER) && !defined(TT_FABRIC)
  float gloss=1.-.89*roughnessFactor;
  if(gloss>.195){
    vec3 room=roomReturn(worldPt,reflectedDir,roughnessFactor,1.);
    float highlight=pow(clamp(dot(toLight,reflectedDir),0.,1.),12.+145.*gloss*gloss);
    float strength=min(1.,energy.x*1.6)/(1.+radius2*.21);
    #ifdef TT_GRAIN
      if(abs(worldPt.y-1.001)<.002&&smoothN.y>.98){
        gloss*=.99+.31*stain+.34*polish;
        highlight*=3.25;
      }
    #endif
    sheen=(room*(.16+.91*edge+.82*metalnessFactor)+warm*strength*highlight*(.82+.85*metalnessFactor))*
      (gloss*gloss*cavities*access);
  }
  #elif defined(TT_FABRIC)
    irradiance*=1.20+.15*(grainNoise-.5);
    sheen+=sqrt(diffuseColor.rgb)*(.004+.103*edge)*access*min(1.,energy.x+.65*energy.y);
  #endif
`
