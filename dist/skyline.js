import * as T from 'three'
import {weather} from './sky.js'

// One programme handles the near elevations and stepped office blocks. The
// horizon variant receives a static, instanced relief card per distant parcel.
const vertex=`
varying vec3 P,N,C;
varying vec2 st;
varying float family;
#ifndef OUTLINE
  flat varying vec2 parcel;
#endif
#ifdef OUTLINE
  attribute vec4 corner;
  attribute vec4 shape;
  attribute vec4 finish;
#endif
void main(){
  #ifdef OUTLINE
    vec2 axis=vec2(corner.z,corner.w);
    mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
    vec2 p=corner.xy+basis*(position.xz*shape.xy);
    P=vec3(p.x,position.y*shape.z-6.,p.y);
    vec2 n=basis*normal.xz;
    N=vec3(n.x,0.,n.y);
    family=finish.w;
    st=uv*vec2(max(2.,round(shape.x*.43)),shape.w);
    C=finish.rgb;
  #else
    P=position; N=normal;
    family=floor((uv.x+.25)/256.);
    st=uv-vec2(256.*family,0.);
    C=color;
    // A stable address per wall plane. Interpolated corner occlusion
    // varies vertically within a single apartment and must never be used
    // to seed a lit room, blind colour or reflection.
    parcel=round(vec2(dot(P,N)*9.,N.x*23.+N.z*17.+family*31.));
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragment=weather+`
varying vec3 P,N,C;
varying vec2 st;
varying float family;
#ifndef OUTLINE
  flat varying vec2 parcel;
#endif
uniform sampler2D fronts,relief,heights,tar;
uniform int quality;
#ifndef OUTLINE
#include <packing>
uniform sampler2D localShade;
uniform mat4 localProjection;
float shadowTap(vec3 q,vec2 shift){
  return step(q.z-.00022,unpackRGBAToDepth(texture2D(localShade,q.xy+shift)));
}
#endif

float heightAt(vec2 q){
  return 128.*texture2D(heights,(q+vec2(384.,426.))/768.).r;
}
// Smoothed solar visibility. Four taps of a low resolution roof survey
// replace a second shadow cascade and follow the sun around the block.
float obstruction(vec3 p,vec3 ray,float d,float width){
  vec3 a=p+ray*d;
  return smoothstep(-width,width,heightAt(a.xz)-a.y);
}
float seed(vec2 cell){
  vec3 a=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
void main(){
  vec3 V=cameraPosition-P;
  float d=max(.01,length(V));
  V/=d;
  vec3 n=normalize(N);
  // Both textures use the same eight-storey tiles. Derivatives are taken
  // before wrapping. Inset the sample by its footprint to keep adjacent
  // styles out of the coarse mips, including in the oblique water camera.
  vec2 scale=vec2(32.,16.);
  vec2 dx=dFdx(st)/scale,dy=dFdy(st)/scale;
  vec2 border=min(vec2(.19),.0015+max(abs(dx),abs(dy))*scale*.085);
  float style=floor(family+.5);
  vec2 tile=vec2(mod(style,4.),1.-floor(style*.25));
  vec2 tc=(tile+clamp(fract(st*.125),border,1.-border))*vec2(.25,.5);
  vec3 base=C,env=ttHorizon;
  float pane=0.,metal=0.;
  float glass=1.-smoothstep(.15,.45,abs(style-5.));
  float detail=1.-smoothstep(76.,183.,d);
  float tint=1.;
  vec2 bay=floor(st);

  float lit=0.;
  if(style<7.5){
    vec3 face=textureGrad(fronts,tc,dx,dy).rgb;
    base*=face;
    #ifdef OUTLINE
      pane=.13+.54*glass;
    #else
      vec3 bump=textureGrad(relief,tc,dx,dy).rgb;
      pane=clamp((bump.z-.043)*1.085,0.,1.);
      // T is horizontal along the outward face, B points to the roof.
      vec3 T=normalize(vec3(N.z,0.,-N.x));
      vec2 offset=(bump.xy-.5)*mix(.46,1.43,detail);
      n=normalize(n+T*offset.x+cross(n,T)*offset.y);
      float far=1.-smoothstep(98.,255.,d);
      vec2 cell=bay+parcel;
      float key=seed(cell+vec2(19.,67.));
      tint+=.34*(seed(cell)-.5)*far;
      // Several adjacent industrial bays share one batch of replacement
      // glazing. Break the eight-bay repeat in the uninterrupted skyline.
      float glasswork=seed(parcel+floor(bay*vec2(.333333,.5)));
      base*=mix(vec3(1.),mix(vec3(.69,.78,.86),vec3(1.19,1.07,.88),glasswork),
        pane*(.46+.54*far));
      metal=(.18*glass+.11*step(5.5,style))*(1.-pane);
      // Clusters of apartments retain power. No clocks or screen-space
      // noise drive the lamps. Fade to a mean before a pane is subpixel.
      float group=seed(floor(cell/vec2(3.,2.)));
      lit=smoothstep(.946,.986,key)*smoothstep(.27,.8,group)*pane;
      lit*=1.-smoothstep(.41,1.22,max(length(dx*scale),length(dy*scale)));
    #endif
  }
  #ifndef OUTLINE
    else if(style>8.5){
      vec2 q=fract(st);
      float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
      float seam=1.-smoothstep(.014,.078,edge);
      float louver=.87+.13*cos(P.y*28.)*(1.-smoothstep(34.,91.,d));
      base*=louver*(.63+.33*seam)*(.72+.51*billow(P*1.3));
      metal=.29;
    }else if(n.y>.8){
      vec2 q=fract(st);
      float border=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
      vec3 roof=texture2D(tar,P.xz*.29).rgb;
      float rim=1.-smoothstep(.007,.029,border);
      float occlusion=.64+.36*smoothstep(.006,.13,border);
      base=mix(base*(.6+roof*3.8)*occlusion,vec3(.121,.111,.098),rim*.62);
      // Rolled roofing lap seams between rectangular patches of pitch.
      vec2 seams=abs(fract(P.xz*vec2(.777,.213))-.5);
      float lap=smoothstep(.456,.498,max(seams.x,seams.y));
      base*=1.-lap*.28*detail;
    }
  #endif
  float exposure=smoothstep(1.,29.,P.y);
  float flood=1.-smoothstep(.35,1.38,P.y);
  float access=.59+.41*exposure;
  float shadow=1.;
  vec3 origin=P+N*1.32;
  #ifndef OUTLINE
    // Near the water, deposits follow the same high-water mark as the
    // tenements. The long variation is locked to the stone, even in rain.
    float stain=billow(P*vec3(.89,.22,.89));
    float fringe=P.y+.27*(stain-.5);
    flood=1.-smoothstep(.22,1.61,fringe);
    float chalk=smoothstep(.54,.79,stain)*detail*(1.-pane);
    base*=.85+.23*stain;
    base=mix(base,vec3(.33,.258,.176),chalk*(.19+.24*flood));
    base=mix(base,vec3(.044,.050,.017),flood*(.31+.53*stain));
    base+=vec3(.055,.047,.032)*(1.-smoothstep(.022,.109,abs(fringe-1.37)))*stain;
    float neighbour=heightAt(origin.xz+N.xz*8.);
    access*=mix(1.,.61,smoothstep(-2.,13.,neighbour-P.y));
    if(dot(N,sunRay)>.0){
      float s0=obstruction(origin,sunRay,7.,1.5);
      float s1=obstruction(origin,sunRay,17.,1.8);
      float s2=obstruction(origin,sunRay,30.,2.7);
      float s3=obstruction(origin,sunRay,48.,4.);
      shadow=1.-.91*max(max(s0,s1),max(s2,.87*s3));
      // Blend the moving street shadow into the lower-frequency roof
      // survey before the edges of the shadow map come into view.
      if(d<64.){
        vec3 q=(localProjection*vec4(P+N*.036,1.)).xyz;
        vec2 edge=abs(q.xy-.5);
        float inside=1.-smoothstep(.39,.48,max(edge.x,edge.y));
        if(inside>.0){
          vec2 t=vec2(.58,.27)/vec2(textureSize(localShade,0));
          vec2 r=vec2(-t.y,t.x);
          float pcf=shadowTap(q,t)+shadowTap(q,-t)+shadowTap(q,r)+shadowTap(q,-r);
          shadow=mix(shadow,pcf*.25,inside*(1.-smoothstep(30.,63.,d)));
        }
      }
    }
    // Water streaks darken masonry more than nonporous panes.
    base*=1.-(.11*ttWet+.17*flood)*(1.-pane);
  #endif
  if(n.y>.9){
    float hood=obstruction(P+.21*N,sunRay,2.45,.74);
    shadow*=1.-.81*hood;
  }
  float direct=max(0.,dot(n,sunRay))*shadow*cloudShadow(P);
  float faceUp=max(.0,n.y);
  float rough=mix(.83-.14*ttWet,.19,pane);
  vec3 skyLight=mix(vec3(.24,.279,.334),vec3(.49,.60,.77),faceUp);
  vec3 fill=skyLight*ttFill*access;
  fill+=vec3(.149,.090,.052)*ttKey*(1.-.83*ttStorm)*(.83-.63*exposure);
  vec3 keyLight=ttKey*vec3(3.,2.94,2.88)*(1.-.975*ttStorm*ttStorm)*(1.-.87*ttFog);
  vec3 result=base*(fill+keyLight*direct*(1.-.82*pane))*(1.-metal);
  // Contemporary glass changes value at every break in the wall plane,
  // even where the whole curved skyline fits inside a few dozen pixels.
  float glazelight=clamp(.61+.74*dot(N,vec3(.79,.25,-.35)),.33,1.18);
  result*=mix(1.,glazelight,glass*.75);
  vec3 R=reflect(-V,n);
  float fresnel=pow(1.-clamp(dot(n,V),0.,1.),5.);
  float spec=pow(max(0.,dot(R,sunRay)),mix(18.,187.,1.-rough));
  result+=keyLight*spec*shadow*(.041+.41*pane)*(.17+.83*direct);
  #ifndef OUTLINE
    // Reuse both live sky buffers when their cloud shapes can be resolved.
    // Below the skyline the reflected light comes from the facing block.
    float altitude=smoothstep(-.19,.39,R.y);
    env=mix(ttHorizon,ttZenith,.76*altitude);
    float resolve=(1.-smoothstep(104.,310.,d))*(.53+.47*float(quality>0));
    float up=smoothstep(.0,.16,R.y);
    if(pane>.01&&up*resolve>.001){
      vec4 sky=reconstruct(R);
      vec3 cloud=sky.y*ttKey*(1.-.91*ttStorm)+sky.z*ttFill*vec3(.33,.406,.55)+.035*sky.x*ttFill;
      env=mix(env,(1.-sky.x)*env+cloud,resolve*up);
    }
    float opposing=obstruction(origin,R,21.,2.9);
    vec3 opposite=vec3(.092,.076,.062)*ttFill*(.67+.28*tint);
    env=mix(env,opposite,opposing*.84);
    env*=.33+.67*smoothstep(-.51,.13,R.y);
    result+=lit*vec3(.74,.39,.134)*(.96-.92*ttDay)*(.68+.32*access);
  #endif
  result+=env*tint*mix(1.,glazelight,glass)*access*(.026*metal+pane*(.122+.55*glass+.50*fresnel));
  result+=ttFlash*vec3(.72,.85,1.)*access*(.28+base+.22*pane);
  gl_FragColor=vec4(cityAir(result,d,P.y,V),1.);
}`

export function skylines(k){
  const loader=new T.TextureLoader()
  const fronts=loader.load('assets/frontages.webp')
  fronts.colorSpace=T.SRGBColorSpace
  const relief=loader.load('assets/frontages_n.webp')
  fronts.anisotropy=relief.anisotropy=4
  // 1.5 m texels, continuous across the intersection and both camera views.
  const data=new Uint8Array(512*512)
  const heights=new T.DataTexture(data,512,512,T.RedFormat)
  heights.minFilter=heights.magFilter=T.LinearFilter
  heights.needsUpdate=true
  function survey(x,z,w,d,top){
    const left=Math.max(0,Math.round((384+x-w*.5)/1.5)),right=Math.min(512,Math.round((384+x+w*.5)/1.5))
    const start=Math.max(0,Math.round((426+z-d*.5)/1.5)),end=Math.min(512,Math.round((426+z+d*.5)/1.5))
    const raw=Math.min(255,Math.round(top*255/128))
    for(let i=start;i<end;i++)for(let j=i*512+left;j<i*512+right;j++)if(data[j]<raw)data[j]=raw
  }
  const uniforms={tar:{value:k.mats.roof.map},fronts:{value:fronts},relief:{value:relief},heights:{value:heights}}
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,vertexColors:true})
  material.name='Manhattan elevations'
  k.skylineLight=(shared,sun)=>{
    Object.assign(uniforms,shared,{localShade:{value:null},localProjection:{value:sun.matrix}})
    material.onBeforeRender=()=>{uniforms.localShade.value=sun.map?.texture||null}
  }
  return {material,survey}
}

// Two staggered arcs form the distant city beyond the modelled street
// grid. A shallow fold gives the lit side and the shaded side different
// normals. The two ranges move with real parallax. No camera-facing turns,
// swaps or repeated 360-degree image. The visible sectors share a single draw.
export function horizon(k,material){
  const surface=new T.ShaderMaterial({uniforms:material.uniforms,vertexShader:vertex,
    fragmentShader:fragment,defines:{OUTLINE:1}})
  surface.name='Beyond Manhattan'
  const make=new T.BufferGeometry()
  const p=[],uv=[],tris=[]
  function strip(a,b,z,z2,bottom,top){
    const i=p.length/3
    p.push(a,bottom,z,b,bottom,z2,b,top,z2,a,top,z)
    uv.push(a+.5,bottom,b+.5,bottom,b+.5,top,a+.5,top)
    tris.push(i,i+1,i+2,i,i+2,i+3)
  }
  strip(-.5,.20,0,.26,0,.87);strip(.20,.5,.26,-.28,0,.87)
  strip(-.36,.14,0,.21,.87,1);strip(.14,.36,.21,-.13,.87,1)
  make.setAttribute('position',new T.Float32BufferAttribute(p,3))
  make.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  make.setIndex(tris);make.computeVertexNormals()
  let seed=18371
  const next=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const bounds=new T.Box3(),point=new T.Vector3()
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=make.index
  for(let attr of ['position','normal','uv'])geometry.setAttribute(attr,make.attributes[attr])
  const groups=[]
  for(let sector=0;sector<8;sector++){
    for(let ring=0;ring<2;ring++){
      const count=ring===0?16:21
      const corners=[],shapes=[],finish=[]
      bounds.makeEmpty()
      for(let j=0;j<count;j++){
        const a=(sector+(j+.15+.64*next())/count)*Math.PI*.25
        const radius=ring===0?352+next()*24:429+next()*31
        const u=Math.cos(a),v=Math.sin(a)
        const w=10+17*next(),depth=7+7*next()
        const gap=.5+.5*Math.cos(a*7.0+1.45)
        const height=28+ring*9+Math.pow(next(),1.43)*(37+gap*32)
        const x=radius*v,z=-42-u*radius
        corners.push(x,z,u,v)
        shapes.push(w,depth,height,Math.round(height/1.42))
        const shade=.51+.49*next()
        finish.push(shade*.91,shade*.94,shade,[1,4,5,6,3][Math.floor(next()*5)])
        bounds.expandByPoint(point.set(x-w,-6,z-w))
        bounds.expandByPoint(point.set(x+w,height,z+w))
        // Separate the depth layers and bound a narrow group of four
        // neighbouring sites. Selection reuses the padded eye and mirror.
        if(j%4===3||j===count-1){
          groups.push({x0:bounds.min.x,x1:bounds.max.x,y0:-6,y1:bounds.max.y,z0:bounds.min.z,z1:bounds.max.z,
            corners:new Float32Array(corners),shapes:new Float32Array(shapes),finish:new Float32Array(finish),show:3})
          bounds.makeEmpty();corners.length=shapes.length=finish.length=0
        }
      }
    }
  }
  const attrs=['corner','shape','finish'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(296*4),4)
    a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a)
    return a
  })
  const m=new T.Mesh(geometry,surface)
  m.renderOrder=12;m.matrixAutoUpdate=false;m.name='Horizon';m.frustumCulled=false
  k.scene.add(m)
  // Repack only on sector changes. Uploading a contiguous subset is
  // cheaper than issuing dozens of little draws on the main and water pass.
  function pack(){
    let cursor=0,passes=0
    for(const c of groups){
      if(!c.show)continue
      passes|=c.show
      attrs[0].array.set(c.corners,cursor)
      attrs[1].array.set(c.shapes,cursor)
      attrs[2].array.set(c.finish,cursor)
      cursor+=c.corners.length
    }
    m.visible=cursor>0
    m.layers.set(passes===3?0:passes===2?2:1)
    geometry.instanceCount=cursor/4
    for(const a of attrs)if(cursor){
      a.clearUpdateRanges();a.addUpdateRange(0,cursor);a.needsUpdate=true
    }
  }
  k.horizon={groups,pack}
  pack()
}
