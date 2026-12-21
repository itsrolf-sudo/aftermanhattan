#!/usr/bin/env node
'use strict';
// ANGLE temporal sky regression. Q=0 N=321 OUT=/tmp/motion.json node tests/sky-motion.cjs
// ADAPT=1 varies the frame rate across both cache scaling thresholds.
// Readback forces synchronization. Use renderer.cjs for performance measurements.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const env=process.env,root=path.resolve(env.DIST||path.join(__dirname,'../dist'));
const width=128,height=72,n=width*height,q=Number(env.Q||0),frames=Number(env.N||321);
assert([0,1,2].includes(q)&&Number.isInteger(frames)&&frames>=240,'Expected Q=0..2 and N>=240');
env.XDG_CACHE_HOME ||= path.join(require('node:os').tmpdir(),'twilight-gles');
env.LP_NUM_THREADS ||= '4';
const gl=require('node-gles-webgl2').createWebGLRenderingContext({width,height,majorVersion:3,minorVersion:0});
const canvas=gl.canvas={width,height,style:{},addEventListener(){},getContext(){return gl}};
global.self=global;
global.document={createElementNS:()=>canvas};
const built=require('esbuild').buildSync({
  define:{WeakMap:'Map'},bundle:true,write:false,platform:'node',
  stdin:{contents:"export * as T from 'three';export {sky,volume,screenPass} from './sky.js';"+
    "export {celestial} from './celestial.js';export {weatherSystem,bindWeather} from './storm.js'",resolveDir:root},
  alias:{three:path.join(root,'three.module.min.js')}
});
const mod={exports:{}};
new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,require);
const {T,sky,volume,screenPass,celestial,weatherSystem,bindWeather}=mod.exports;
const adaptive=env.ADAPT==="1";
const result={q,frames,width,height,adaptive,sizes:[],renderer:gl.getParameter(gl.RENDERER),atlas:[],shadows:[],checks:0,views:{}};
function check(label){
  const code=gl.getError();
  assert.equal(code,gl.NO_ERROR,label+' GL error 0x'+code.toString(16));
  result.checks++;
}

// Match the outdoor film curve. Lock metering gain at unity and omit grain,
// bloom and lens effects so adaptation cannot hide a changing history.
// Carry the interpolated projected sunlight in the readback target's alpha.
const fragment=`
varying vec2 vUv;
uniform sampler2D hdr,irradianceMap;
uniform float exposure,sunFraction;
void main(){
  vec3 c=texture2D(hdr,vUv).rgb;
  float luma=dot(c,vec3(.23,.68,.09));
  c=mix(c,vec3(luma),.105+.135*smoothstep(.36,2.,luma));
  vec2 v=vUv-.5;
  vec3 x=max(vec3(0.),c*exposure*(1.-.56*dot(v,v))-.0021);
  c=clamp((x*(2.32*x+.097))/(x*(2.19*x+.72)+.192),0.,1.);
  vec2 sky=texture2D(irradianceMap,vUv).rg;
  gl_FragColor=vec4(pow(c,vec3(.455)),mix(sky.g,sky.r,sunFraction));
}`;
function probe(name,shadow=false){
  const stats=result.views[name]={maxStep:0,maxHandoff:0,maxJumpFraction:0,maxDrift:0};
  const prev=new Float32Array(n),first=new Float32Array(n);
  return (rgba,frame,swap)=>{
    let step=0,drift=0,jumps=0,total=0;
    for(let i=0;i<n;i++){
      const j=i*4;
      const y=shadow?rgba[j+3]:.213*rgba[j]+.715*rgba[j+1]+.072*rgba[j+2];
      if(!frame)first[i]=prev[i]=y;
      const d=Math.abs(y-prev[i]);
      step+=d;drift+=Math.abs(y-first[i]);total+=y;
      if(d>48)jumps++;
      prev[i]=y;
    }
    step/=n;
    if(step>stats.maxStep){stats.maxStep=step;stats.peakFrame=frame}
    if(swap)stats.maxHandoff=Math.max(step,stats.maxHandoff);
    stats.maxDrift=Math.max(drift/n,stats.maxDrift);
    stats.maxJumpFraction=Math.max(jumps/n,stats.maxJumpFraction);
    const label=name+' frame '+frame;
    if(!shadow)assert(total/n>8&&total/n<252,label+' blank');
    assert(step<(shadow?16:4),label+' abrupt mean step '+step);
    assert(jumps/n<(shadow?.08:.015),label+' localized jumps '+jumps);
  };
}
function main(){
  const ren=new T.WebGLRenderer({canvas,context:gl,antialias:false});
  ren.debug.onShaderError=(ctx,program,vs,fs)=>{
    throw Error([ctx.getProgramInfoLog(program),ctx.getShaderInfoLog(vs),ctx.getShaderInfoLog(fs)].join('\n'));
  };
  const scene=new T.Scene(),k={scene,walls:[],floors:[],audioShelters:[]};
  const w=k.weather=weatherSystem(k);
  const u={sunRay:{value:new T.Vector3()},clockTime:{value:0},air:{value:volume()},quality:{value:q}};
  k.cloudField=u.air.value.image.data;
  const bind=bindWeather(u,w),light=celestial(k,u),advance=sky(scene,ren,u,k);
  const hdr=new T.WebGLRenderTarget(width,height,{depthBuffer:false,type:T.HalfFloatType});
  const output=new T.WebGLRenderTarget(width,height,{depthBuffer:false});
  const exposure={value:1};
  const resolve=screenPass(fragment,{hdr:{value:hdr.texture},exposure,
    irradianceMap:u.irradianceMap,sunFraction:u.sunFraction});
  const quad=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const eye=new T.Vector3(0,26,-16),pixels=new Uint8Array(4*n),shadow=probe('sunlight',true);
  const cameras=[['horizon',.41,-.28],['zenith',Math.PI/2,Math.PI]].map(([name,pitch,yaw])=>{
    const camera=new T.PerspectiveCamera(69,width/height,.055,650);
    camera.position.copy(eye);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    return {camera,inspect:probe(name)};
  });
  const maps=new Set(),projections=new Set();
  let prior,priorSun,mix=0,dt=1/60,t=0;
  check('setup');
  for(let frame=0;frame<frames;frame++){
    // The cycle is live. Avoid lightning, which intentionally steps luminance.
    w.mode=frame<frames*.22?5:frame<frames*.67?6:4;
    if(adaptive){
      const f=frame/frames;
      dt=f<.22||f>=.72?1/60:f<.48?1/30:1/16;
    }
    t+=dt;
    w.advance(eye,t,dt,.58);
    bind();light();u.clockTime.value=t;
    exposure.value=1.11+.207*(1-w.daylight);
    advance(t,q);
    check('cache '+frame);
    const current=u.cloudNew.value,sun=u.irradianceMap.value;
    const swap=frame>0&&current!==prior,project=frame>0&&sun!==priorSun;
    maps.add(current);projections.add(sun);
    if(!result.sizes.includes(current.image.width))result.sizes.push(current.image.width);
    if(swap){
      result.atlas.push(frame);
      assert.equal(u.cloudOld.value,prior,'Dropped history at '+frame);
      assert.equal(u.cloudMix.value,0);
      assert(mix>(adaptive?.93:.95),'Atlas swapped early at '+frame);
    }else assert(u.cloudMix.value>=mix,'Blend reversed at '+frame);
    if(project){
      result.shadows.push(frame);
      assert.equal(u.sunFraction.value,0);
    }
    prior=current;priorSun=sun;mix=u.cloudMix.value;
    for(const {camera,inspect} of cameras){
      ren.setRenderTarget(hdr);
      assert.equal(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE,'HDR target incomplete');
      ren.render(scene,camera);
      ren.setRenderTarget(output);
      ren.render(resolve,quad);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      check('probe '+frame);
      inspect(pixels,frame,swap);
      if(camera===cameras[0].camera)shadow(pixels,frame,project);
    }
    ren.setRenderTarget(null);
    if(result.atlas.length>=2){
      const counts={...ren.info.memory,programs:ren.info.programs.length};
      result.resources ||= counts;
      assert.deepEqual(counts,result.resources,'Resource drift at '+frame);
    }
  }
  assert.equal(result.sizes.length,adaptive?3:1);
  assert.equal(maps.size,3);
  assert.equal(projections.size,2);
  assert(result.atlas.length>=3&&result.shadows.length>=8,'Insufficient handoffs');
  for(const [name,stats] of Object.entries(result.views))assert(stats.maxDrift>.03,name+' frozen');
  result.ok=true;
  console.log('Sky motion passed',JSON.stringify(result));
}
try{main()}catch(error){
  result.ok=false;result.error=error.stack;console.error(error);process.exitCode=1;
}finally{
  if(env.OUT)fs.writeFileSync(env.OUT,JSON.stringify(result,null,2)+'\n');
}
