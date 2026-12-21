import * as T from 'three'

// Deposit refracted rays from a periodic wave surface into a small irradiance
// map. Bilinear splats focus neighbouring rays into smooth folds. Two advected
// projections of this field are shared by the volume and receiver passes.
export function focalMap(){
  const n=256,m=n*4,mask=n-1
  const accum=new Float32Array(n*n),bytes=new Uint8Array(n*n)
  const wave=Float32Array.from({length:m},(_,i)=>Math.sin(i*2*Math.PI/m))
  const edge=m-1
  for(let y=0;y<m;y++)for(let x=0;x<m;x++){
    const a=wave[(5*x+3*y)&edge],b=wave[(2*x-7*y)&edge]
    const c=wave[(11*x-4*y)&edge],d=wave[(6*x+11*y)&edge]
    const e=wave[(14*y+17*x)&edge],f=wave[(13*x-18*y)&edge]
    const u=x*.25+n+4.65*a+1.52*b+2.08*c+.96*d+.55*e+.56*f
    const v=y*.25+n+2.79*a-5.32*b-.76*c+1.76*d+.45*e-.77*f
    const i=u|0,j=v|0,du=u-i,dv=v-j
    const left=i&mask,right=(i+1)&mask,top=(j&mask)*n,bottom=((j+1)&mask)*n
    accum[left+top]+=(1-du)*(1-dv);accum[right+top]+=du*(1-dv)
    accum[left+bottom]+=(1-du)*dv;accum[right+bottom]+=du*dv
  }
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.min(255,accum[i]*2.38)
  const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

// Reuse the opaque colour capture and displaced surface. Within Snell's
// window bend the view of the city. Elsewhere sample a reflected screen
// ray where available, fading to deep water at the edge of the frame.
export function undersideMesh(geometry,uniforms,waves){
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.BackSide,depthWrite:true,
    vertexShader:waves+`
      varying vec3 pos;
      varying vec2 tilt;
      void main(){
        pos=position;
        vec3 swell=field(pos.xz);
        pos.y+=swell.x;
        tilt=swell.yz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
    varying vec3 pos;
    varying vec2 tilt;
    uniform sampler2D ripples,disturbance,submerged;
    uniform vec2 viewport,patchCenter;
    uniform vec3 sunDir,ttFill,ttKey,ttHorizon;
    uniform float sec,wind,ttFlash,ttStorm,refractEnabled;
    uniform mat4 projectionMatrix;
    vec3 screenPoint(vec3 p){
      vec4 h=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
      vec2 q=h.xy/max(.0001,h.w);
      float edge=1.-smoothstep(.80,.995,max(abs(q.x),abs(q.y)));
      return vec3(.5+.5*q,edge*step(.01,h.w));
    }
    void main(){
      vec2 p=pos.xz;
      vec2 q=(p-patchCenter)/19.;
      vec2 wake=texture2D(disturbance,clamp(q+.5,.001,.999)).rg;
      wake*=1.-smoothstep(.38,.49,max(abs(q.x),abs(q.y)));
      vec2 a=texture2D(ripples,p*vec2(.109,.245)+sec*vec2(-.006,.039)).rg-.502;
      vec2 b=texture2D(ripples,mat2(.8,.6,-.6,.8)*p*vec2(.21,.49)+sec*vec2(.012,-.049)+.041*a).rg-.502;
      vec2 s=tilt+(a+.62*b)*(.28+.13*wind)+wake*.21;
      vec3 N=normalize(vec3(-s.x,1.,-s.y)),V=normalize(pos-cameraPosition);
      float cosine=clamp(dot(V,N),0.,1.);
      vec3 light=ttFill+ttFlash*vec3(1.,1.21,1.5);
      vec3 air=ttHorizon*(.45+.55*V.y)+light*.064;
      vec3 deep=vec3(.009,.066,.058)*light*(.61+.6*V.y+.46*a.x);
      vec3 T=refract(V,-N,1.333);
      if(refractEnabled>.5){
        vec2 here=gl_FragCoord.xy/viewport;
        vec3 r=screenPoint((pos-cameraPosition)+3.6*reflect(V,N));
        vec3 under=texture2D(submerged,clamp(r.xy,.001,.999)).rgb;
        deep=mix(deep,min(under,vec3(.26))*vec3(.29,.68,.59),r.z*.67);
        vec3 t=screenPoint(mix(V,T,.54));
        vec2 warped=mix(here,t.xy,t.z);
        vec3 above=texture2D(submerged,clamp(warped,.001,.999)).rgb;
        air=mix(air,above,.94);
      }
      float glint=pow(max(dot(T,sunDir),0.),120.);
      air+=ttKey*(1.-ttStorm)*(.21*glint+3.*glint*glint);
      float blend=smoothstep(.653,.685,cosine)*(1.-pow(1.-cosine,3.))*smoothstep(.33,.49,V.y);
      vec3 result=mix(deep,air,blend);
      gl_FragColor=vec4(result,1.);
    }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Flood level · Snell window'
  mesh.layers.set(1);mesh.visible=false;mesh.renderOrder=-91
  return mesh
}

const projection=`
uniform sampler2D caustic;
uniform float immersion;
vec2 footprintAt(vec3 p){
  vec3 key=refract(-sunRay,vec3(0.,1.,0.),.75);
  return (p.xz+p.y*key.xz/max(.56,-key.y))*.184;
}
`

export const column=projection+`
float waterBeams(vec3 origin,vec3 dir,float dist,float jitter){
  float path=min(min(dist,17.),max(.035,immersion)/max(.001,dir.y));
  int taps=quality==2?16:quality==1?11:6;
  float ds=path/float(taps),sum=0.;
  vec3 p=origin+dir*ds*(.34+.32*jitter);
  vec3 v=(sunMatrix*vec4(p,1.)).xyz,stepV=(sunMatrix*vec4(dir*ds,0.)).xyz;
  vec2 uv=footprintAt(p)+vec2(.013,-.022)*clockTime;
  vec2 delta=footprintAt(dir*ds);
  for(int i=0;i<16;i++){
    if(i>=taps)break;
    float vis=step(v.z-.000085,unpackRGBAToDepth(texture2D(shade,v.xy)));
    float glow=textureLod(caustic,uv,2.37).r;
    float distanceAlong=(float(i)+.5)*ds;
    sum+=vis*(.073+3.2*glow*glow)*exp(.225*min(0.,p.y)-.205*distanceAlong);
    uv+=delta;v+=stepV;p+=dir*ds;
  }
  float phase=pow(max(dot(dir,normalize(vec3(sunRay.x*.74,.9,sunRay.z*.74))),0.),4.);
  return min(1.,sum*ds*(.36+.5*phase))*(1.-.96*ttStorm)*(1.-.68*ttFog);
}`

// The post pass already owns linear radiance, depth and the tracked eye.
// Reconstruct the submerged part of each ray, even for a split lens.
export const liquid=`
uniform float clockTime,wetLens;
uniform vec3 sunRay;
`+projection+`
vec3 waterColour(vec3 c,vec3 ray,float z,vec3 light){
  float split=immersion-.055*ray.y+.0018*sin(vUv.x*35.+clockTime*5.);
  float coverage=smoothstep(-.008,.008,split);
  if(coverage<.001)return c;
  vec3 dir=normalize(ray);
  float hit=z*length(ray);
  float path=min(25.,min(hit,max(.018,immersion)/max(.001,dir.y)));
  float edge=4.*coverage*(1.-coverage);
  vec3 world=eyeMatrix[3].xyz+ray*z;
  float h=clamp(-world.y,0.,6.);
  vec2 uv=footprintAt(world);
  vec2 scroll=clockTime*vec2(.013,-.022);
  float ripple=texture2D(caustic,uv*.64+scroll,2.4).r;
  vec2 bend=vec2(sin(vUv.y*41.+clockTime*1.5+dir.x*9.),cos(dir.x*29.+clockTime*1.31+dir.y*7.));
  vec2 warp=bend*(.00044+.00043*smoothstep(1.,11.,path))+.003*edge;
  vec2 radius=pixel*(.54+smoothstep(.81,11.,path)*1.54+edge*3.);
  vec2 st=vUv+warp;
  vec3 blur=texture2D(radiance,st+radius).rgb+texture2D(radiance,st-radius).rgb;
  if(quality>0){
    radius.x=-radius.x;
    blur+=texture2D(radiance,st+radius).rgb+texture2D(radiance,st-radius).rgb;
    blur*=.5;
  }
  vec3 wet=mix(c,blur*light.x*.5,.16+.52*smoothstep(2.5,13.,path));
  float focus=texture2D(caustic,uv+scroll+.029*ripple+.008*sin(uv.yx*13.+clockTime*.63)).r;
  float crossing=texture2D(caustic,mat2(.6,-.8,.8,.6)*uv*1.19-scroll*.78).r;
  float bands=max(0.,mix(focus,crossing,.38)-.125);
  float sun=ttKey.x*(1.-.94*ttStorm)*(1.-.85*ttFog);
  float caustics=sun*smoothstep(.04,.46,h)*exp(-h*.095)*smoothstep(.003,.07,wet.g);
  wet*=vec3(.91,1.,.95)+caustics*(bands*4.6-.23)*vec3(1.,1.12,.89);
  // Two legs of the optical path. Light falls from the sky onto a
  // receiver, then passes through the intervening column to the lens.
  wet*=exp(-h*vec3(.082,.038,.046));
  float turbidity=1.+.28*ttStorm+.031*max(0.,immersion);
  vec3 pass=exp(-path*turbidity*vec3(.295,.142,.15));
  pass*=1.-smoothstep(12.,21.,path);
  float toward=clamp(dir.y*.5+.5,0.,1.);
  vec3 haze=mix(vec3(.002,.024,.026),vec3(.032,.18,.186),toward*toward);
  haze*=ttFill*(.57+.43*sun)*exp(-max(0.,immersion)*.097);
  haze+=ttFlash*vec3(.04,.21,.26);
  vec3 scattered=mix(haze,wet,pass)+light.z*ttKey*vec3(.044,.112,.128);
  scattered*=1.-edge*.47;
  scattered*=1.+.35*smoothstep(.12,2.,immersion);
  return mix(c,scattered,coverage);
}

// Sliding beads in lens coordinates. Independent fall speed per vertical
// track lets the meniscus drain away without a full-screen overlay.
vec3 drain(vec3 c,float scale,float age){
  vec2 aspect=vec2(pixel.y/pixel.x,1.);
  vec2 p=vUv*aspect*scale;
  float column=fract(sin(floor(p.x)*12.798+scale)*451.39);
  float slide=age*age*(.036+column*.29);
  p.y+=slide;
  vec2 id=floor(p);
  vec3 r=fract(vec3(id.xyx)*vec3(.1421,.3319,.1093)+column);
  r+=dot(r,r.zyx+31.32);
  r=fract((r.xxy+r.yxx)*r.zyx);
  vec2 v=fract(p)-.2-.6*r.xy;
  v.x+=.013*sin(7.*p.y+age*3.);
  v.y/=1.+min(2.9,slide*1.3)*smoothstep(.0,.21,v.y);
  float rad=(.032+.119*r.z*r.z*r.z)*(1.-smoothstep(.34,1.68+1.12*column,age));
  float l=length(v)/max(rad,.0001);
  float a=(1.-smoothstep(.73,1.1,l))*smoothstep(.53,.81,r.z);
  if(a<.001)return c;
  vec2 shift=v*1.4/(aspect*scale);
  vec3 drop=texture2D(radiance,vUv-shift).rgb*(.73+.44*v.y/max(rad,.001));
  float glint=1.-smoothstep(.09,.33,length(v/max(.001,rad)-vec2(-.22,.54)));
  return mix(c,drop+glint*ttFill*.62,.59*a);
}
`
