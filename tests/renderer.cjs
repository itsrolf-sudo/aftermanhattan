#!/usr/bin/env node
'use strict';
// Node + ANGLE/GLES benchmark. Fixed 60 Hz simulation, unrestricted wall time.
// DIST=../original/dist OUT=baseline.json node tests/renderer.cjs
// OUT=after.json BASE=baseline.json node tests/renderer.cjs
// GAME_QUEUE=1 uses the live scene loader with simulated local image I/O.
// Leave unset for compatibility with builds that predate surfaceQueue.
// Options: W=512 Q=1 WARM=8 N=24 VIEWS=012 WEATHER=dynamic.
// Set OPTICS=1 for a separate measurement of the moving camera and iris.
// Use WEATHER=storm for a settled downpour. Output includes weather state.
// node --expose-gc enables a retained memory sample after the last readback.
// CPU is process time across all threads, including any software GL driver.
// Submit and finish measure wall time, not isolated GPU execution.
// GPU_TIME=1 records TIME_ELAPSED_EXT separately when supported.
// ROUND_TRIP=1 settles at the starting point before the normal ten-frame
// approach, then walks back halfway through the timed interval.
// No audio, DOM input, compositor, loading, shader warmup or image readback in timed frames.
// CAPTURE_ROUTE writes raw RGBA8 frames for a separate fidelity run. Do
// not use timing results from a capture run to judge performance.
const fs=require('node:fs'), path=require('node:path'), {performance}=require('node:perf_hooks');
const esbuild=require('esbuild');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const env=process.env;
const root=path.resolve(env.DIST||path.join(__dirname,'../dist'));
const queued=env.GAME_QUEUE==='1';
const probe=env.REFLECTION_ATLAS||env.ROOM_ATLAS;
const w=Number(env.W||(probe?768:512)),h=probe?w:Number(env.H||Math.floor(w*9/16)),q=Number(env.Q||1);
const warm=Number(env.WARM||8),n=Number(env.N||24),which=env.VIEWS||'012';
if(![w,h,q,warm,n].every(Number.isInteger)||Math.min(w,h)<36||w<64||q<0||q>2||warm<1||n<1||!/^[012345]+$/.test(which)) throw Error('Invalid benchmark settings');
env.XDG_CACHE_HOME ||= path.join(__dirname,'.cache');
env.LP_NUM_THREADS ||= '4';
const gl=require('node-gles-webgl2').createWebGLRenderingContext({width:w,height:h,majorVersion:3,minorVersion:0});
const cv=gl.canvas={width:w,height:h,style:{},addEventListener(){},getContext(){return gl}};
global.Path2D=Path2D;
global.self=global;
global.document={createElement:()=>createCanvas(1,1),createElementNS:()=>cv};
const built=esbuild.buildSync({
  define:{WeakMap:'Map'},bundle:true,write:false,platform:'node',
  stdin:{contents:(queued?"export {surfaceQueue} from './residency.js';export {worldSteps} from './world.js';":"")+"export {world,views} from './world.js';export {player} from './player.js';export * as T from 'three'",resolveDir:root},
  alias:{three:path.join(root,'three.module.min.js')}
});
const hands=env.HANDS==='1'&&require('./hands.cjs');
const mod={exports:{},measurePose:hands.measurePose};
const source=hands&&env.TIMING==='1'?hands.instrument(built.outputFiles[0].text):built.outputFiles[0].text;
new Function('module','exports','require',source)(mod,mod.exports,require);
const {T,world,views,player}=mod.exports;
// Paired runs point both builds into the occupied spaces using the same
// feet, turn rate and time step. Leave ordinary spawn and route QA intact.
if(env.PROPS==='1'){
  views[0]=[-9.28,1,-28.82,-2.83,-.39]
  views[1]=[-8.99,1,-21.27,-2.73,-.44]
  views[2]=[-9.12,1,-8.69,-2.84,-.51]
  views[3]=[-4.34,1,6.55,1.2,-.54]
}else if(env.APARTMENTS==='1'){
  views[0]=[-10.92,1,-18.9,1.45,-.14]
  views[1]=[-14.05,1,-16.06,.2,-.14]
  views[2]=[-15.45,1,-18.85,2.15,-.19]
  views[3]=[-16.77,1,-20.52,1.18,-.26]
}else if(env.INTERIORS==='1'){
  if(env.DISTRICT_SWEEP==='1'){
    views[0]=env.FOOD_ROUTE==='1'?[-8.9,1,2.77,1.5708,-.24]:[-14.05,1,-16.06,.2,-.14]
    views[5]=[-2.54,9.55,21.89,3.20,-.29]
  }
  views[2]=[-13.21,1,-4.84,1.56,-.18]
  views[4]=[-5.29,1.65,19.97,3.86,-.108]
}
const settings={width:w,height:h,quality:q,warmup:warm,frames:n,hz:60,which,views:views.slice(0,which.includes('5')?6:which.includes('4')?5:which.includes('3')?4:3),renderer:gl.getParameter(gl.RENDERER),lpThreads:env.LP_NUM_THREADS};
if(queued)settings.queue=w<h?2:4;
if(env.ROUND_TRIP==='1')settings.roundTrip=true;
if(env.GPU_TIME==='1')settings.timer='EXT_disjoint_timer_query_webgl2';
const baseline=env.BASE?JSON.parse(fs.readFileSync(env.BASE,'utf8')):null;
// Keep the camera path constant, even if the starting views were reframed.
if(baseline)for(const [i,v] of baseline.settings.views.entries())settings.views[i]=views[i]=v
if(baseline&&JSON.stringify(baseline.settings)!==JSON.stringify(settings)) throw Error('Configuration or test cameras differ from baseline.');
const result={root,settings,rows:[],glChecks:0};
const timer=env.GPU_TIME==='1'&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
if(env.GPU_TIME==='1'&&!timer)throw Error('Driver does not expose EXT_disjoint_timer_query_webgl2.');
// One reusable counter. Each frame already finishes GL work for wall
// timing. Read the result only after that fence, outside measured time.
const query=timer&&gl.createQuery();
function elapsed(){
  if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)||gl.getParameter(timer.GPU_DISJOINT_EXT))return null;
  return gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-6;
}
function checkGL(label){
  const error=gl.getError();
  if(error!==gl.NO_ERROR)throw Error('GL error 0x'+error.toString(16)+' at '+label);
  result.glChecks++;
}
function asRaw(cv){
  const w=cv.width,h=cv.height;
  const a=cv.getContext('2d').getImageData(0,0,w,h).data;
  const raw=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),stride=w*4;
  const row=new Uint8Array(stride);
  for(let i=0,j=raw.length-stride;i<j;i+=stride,j-=stride){
    row.set(raw.subarray(i,i+stride));
    raw.copyWithin(i,j,j+stride);
    raw.set(row,j);
  }
  return {data:raw,width:w,height:h};
}
async function decode(url){
  const image=await loadImage(fs.readFileSync(path.join(root,url)));
  const canvas=createCanvas(image.width,image.height);
  try{
    canvas.getContext('2d').drawImage(image,0,0);
    return asRaw(canvas);
  }finally{canvas.width=canvas.height=1}
}
async function load(){
  const files=fs.readdirSync(path.join(root,'assets')).filter(a=>/\.(webp|jpe?g|png)$/i.test(a));
  const tex=new Map();
  // Support older revisions without starting every native decoder at
  // once. Keep the original CPU texture set for the synchronous loader.
  for(const file of files){
    const url='assets/'+file;
    tex.set(url,await decode(url));
  }
  T.TextureLoader.prototype.load=function(url){
    const raw=tex.get(url);
    if(!raw)throw Error('Missing texture '+url);
    const t=new T.Texture(raw);t.needsUpdate=true;return t;
  };
}
// Feed local files through the same slots, final texture settings, manager
// callbacks and upload path as the title. Native GLES needs a packed,
// bottom-up array for each DOM image. It does not need a permanent atlas
// of the uncompressed source files. All of this is outside timed frames.
async function buildQueued(ren){
  let count=0,uploads=0,fail,done;
  const drained=new Promise((resolve,reject)=>{done=resolve;fail=reject});
  const manager=new T.LoadingManager(done,undefined,url=>fail(Error('Failed to upload '+url)));
  const original=T.ImageLoader.prototype.load,init=ren.initTexture;
  T.ImageLoader.prototype.load=function(url,ok){
    count++;
    decode(url).then(ok).catch(fail);
  }
  ren.initTexture=function(t){
    if(!t.isDataTexture&&t.image?.data){
      pack(t);
      uploads++;
    }
    return init.call(ren,t);
  }
  try{
    const loader=mod.exports.surfaceQueue(ren,settings.queue,manager);
    const stages=mod.exports.worldSteps(ren,w,h,q,undefined,loader);
    let step;
    do{step=stages.next()}while(!step.done);
    const built=performance.now();
    await drained;
    if(!count||count!==uploads)throw Error('Incomplete surface uploads');
    result.queuedUploads=count;
    return {city:step.value,built};
  }finally{
    T.ImageLoader.prototype.load=original;
    ren.initTexture=init;
  }
}
function pack(t){
  // Browsers select the R and G channels on DOM image upload. The
  // native GLES adapter accepts packed byte arrays instead.
  if(t.format===T.RedFormat){
    const {width,height,data}=t.image,r=new Uint8Array(width*height);
    for(let i=0;i<r.length;i++)r[i]=data[i*4]
    t.image={width,height,data:r};
  }
  if(t.format===T.RGFormat){
    const {width,height,data}=t.image,rg=new Uint8Array(width*height*2);
    for(let i=0;i<rg.length;i+=2){rg[i]=data[i*2];rg[i+1]=data[i*2+1]}
    t.image={width,height,data:rg};
  }
  t.isDataTexture=true;t.flipY=false;t.needsUpdate=true;
}
function adapt(scene){
  const seen=new Set();
  function visit(t){
    if(!t||seen.has(t)||!t.isTexture||(!t.image?.getContext&&!t.image?.data))return;
    if(t.isData3DTexture||t.isDataTexture)return;
    seen.add(t);
    if(t.image.getContext)t.image=asRaw(t.image);
    pack(t);
  }
  scene.traverse(a=>{
    if(!a.material)return;
    for(const m of Array.isArray(a.material)?a.material:[a.material]){
      for(const t of Object.values(m))visit(t);
      if(m.uniforms)for(const item of Object.values(m.uniforms))visit(item.value);
    }
  });
}
// Reproduce the fixed viewpoints independently from the timing runs.
// Stable ordering keeps the same weather history for both checkouts.
function captureCity(city,p,ren,folder){
  fs.mkdirSync(folder,{recursive:true})
  const poses=env.ENV_SHOTS?require('./environment.cjs'):env.STRUCTURE_SHOTS?[
    ["west-4-2",-8,2.67,-43,1.571,0.18],
    ["east-3-2",8,2.67,-43,-1.571,0.18],
    ["pier-4-2",-8.72,2.681,-37.35,1.26,0.206],
    ["foot-3-2",8.95,2.68,-48.7,-1.77,0.17],
    ["swim-1-2",0,0.32,-44,1.515,0.13],
    ["across-4-3",8.89,2.68,-37.46,1.33,0.096],
    ["look-2-2",-7.45,0.25,-43,1.63,0.15],
    ["east-7-3",8,2.67,-43,-1.571,0.18],
    ["rear-4-2",22.2,2.67,-49,1.244,0.1],
    ["return-4-2",-22.17,2.68,-25.94,-0.866,0.092],
    ["cafe-4-2",11.974,2.67,-57.483,1.81,0.04],
    ["upper-4-2",-8.34,16.13,-9.08,-0.41,0.01],
    ["roof-4-3",8.36,19.27,-2.8,2.74,0.043],
    ["skyline-3-2",-9,37,-7,-0.2,-0.072]
  ]:[
    ["uptown-4-2", 8.36, 19.27, -2.8, 2.74, 0.043],
    ["dock-4-2", -4.8, 2.68, 4, -0.116, 0.103],
    ["escape-4-2", -8.34, 16.13, -9.08, -0.41, 0.01],
    ["coffee3-4-2", 10.566, 2.65, -57.574, 1.988, 0.08],
    ["cross-4-2", 22, 2.68, -43, -1.68, 0.226],
    ["east-4-2", 17, 22.42, -50.9, -1.75, 0.035],
    ["alley2-4-2", 22, 2.67, 8.19, -0.553, 0.52],
    ["chimney2-4-2", -18.15, 22.406, -25.558, 1.819, 0.152],
    ["waterline-4-2", 0, 2.68, 8, 3.18, 0.22],
    ["south-4-2", 8.58, 2.67, -97, 0.23, 0.183],
    ["shelter-4-2", 15.1, 22.397, 11.335, 3.249, 0.149],
    ["rain-1-2", -8.395, 19.369, 10.64, -0.17, 0.035],
    ["overview-4-2", -9, 37, -7, -0.2, -0.072],
    ["sunset-4-3", -12.3, 22.42, -34.9, 1.21, 0.062],
    ["rainwatch-1-4", 8.39, 19.27, -2.883, 2.831, 0.048],
    ["crane-4-3", -12.6, 35, -66, -0.151, 0.042]
  ]
  const s=city.k.weather,canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  const raw=new Uint8Array(w*h*4),image=ctx.createImageData(w,h)
  p.setView(2)
  let time=1.4
  for(const [name,x,y,z,yaw,pitch,zoom=1] of poses){
    if(env.FOOD_DETAIL==='1'){
      city.camera.zoom=zoom
      city.camera.updateProjectionMatrix()
    }
    const [,mode,hour]=name.split('-')
    const eye=new T.Vector3(x,y,z),feet=eye.clone().setY(y-1.67)
    const room=env.ENV_SHOTS&&Math.abs(x)<8.35&&z>19&&z<31.7&&y<17.4?1:Math.abs(x)>10&&Math.abs(x)<20.8&&y<4.8?1:0
    time+=1.5
    s.mode=+mode;s.timeMode=+hour
    s.advance(eye,time,15,.52);s.shear=0
    if(s.mode>2){s.wet=.18;s.puddles=.08}
    city.k.updateSkyLight();city.k.invalidateSky()
    for(let j=0;j<2;j++){
      ren.info.reset()
      city.draw(eye,yaw,pitch,feet,time+j/60,1/60,room,.6,0,true)
    }
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw)
    checkGL(name)
    for(let i=0;i<h;i++)image.data.set(raw.subarray(i*4*w,(i+1)*4*w),(h-i-1)*4*w)
    ctx.putImageData(image,0,0)
    fs.writeFileSync(path.join(folder,name+'.jpg'),canvas.toBuffer('image/jpeg',97))
    console.log(name,ren.info.render.calls,ren.info.render.triangles)
  }
}
// Four square tiles per bank. At ten metres from the facade this FOV
// spans 27.5 metres. UV orientation is shared with glazing.js.
function captureBanks(city){
  const image=createCanvas(w*4,h*2),ctx=image.getContext('2d')
  const pixels=new Uint8Array(w*h*4),tile=ctx.createImageData(w,h)
  city.camera.fov=360/Math.PI*Math.atan(1.375)
  city.camera.updateProjectionMatrix()
  // Keep the previous probe out of the next bake.
  city.k.scene.traverse(o=>{if(o.material?.userData.glazing)o.material.visible=false})
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const eye=new T.Vector3(0,13.75,-43+s*(i-1.5)*27.5)
    city.draw(eye,-s*Math.PI/2,0,eye,3.75,1/60,0,.5)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    checkGL('reflection tile '+s+'/'+i)
    for(let y=0;y<h;y++)tile.data.set(pixels.subarray(y*4*w,(y+1)*4*w),(h-y-1)*w*4)
    ctx.putImageData(tile,i*w,s<0?h:0)
  }
  fs.writeFileSync(probe,image.toBuffer('image/webp',84))
  console.log('Saved',probe,image.width,image.height)
}
function describe(name,frames){
  const mean=key=>frames.reduce((s,f)=>s+f[key],0)/frames.length;
  const times=frames.map(f=>f.ms).sort((a,b)=>a-b);
  const summary={name,avgMs:mean('ms'),controlsMs:mean('controls'),submitMs:mean('submit'),finishMs:mean('drawWait'),
    processMs:frames.reduce((a,f)=>a+f.cpu.user+f.cpu.system,0)/(1000*frames.length),p95Ms:times[Math.ceil(times.length*.95)-1],maxMs:times.at(-1),
    calls:mean('calls'),triangles:mean('triangles'),passes:mean('passes'),simMeters:frames.reduce((s,f)=>s+f.travel,0)};
  if(timer){
    const valid=frames.filter(f=>Number.isFinite(f.elapsedMs));
    if(!valid.length)throw Error('No valid elapsed-time queries after warmup.');
    summary.elapsedMs=valid.reduce((a,f)=>a+f.elapsedMs,0)/valid.length;
    summary.validQueries=valid.length;
  }
  const display={name};
  for(const key of Object.keys(summary).slice(1))display[key]=+summary[key].toFixed(2);
  if(baseline){
    const base=(name==='all'?baseline.overall:baseline.rows.find(row=>row.name===name));
    for(const key of ['avgMs','p95Ms','calls','triangles'])display[key+'Change%']=+((summary[key]/base[key]-1)*100).toFixed(1);
  }
  console.log(JSON.stringify(display));
  return summary;
}
async function main(){
  console.log('Benchmarking',root,JSON.stringify(settings));
  let state=1709;
  Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const ren=new T.WebGLRenderer({canvas:cv,context:gl,antialias:false});
  ren.debug.onShaderError=(gl,p,vs,fs)=>{throw Error('Shader error '+[gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' '))};
  ren.info.autoReset=false;
  const startLoad=performance.now()
  let city,assetsMs;
  if(queued){
    const loaded=await buildQueued(ren);
    city=loaded.city;
    assetsMs=performance.now()-loaded.built;
  }else{
    await load();
    assetsMs=performance.now()-startLoad;
    city=world(ren,w,h,q);
  }
  const p=player(city.k,{effect(){},step(){}});
  adapt(city.k.scene);
  result.assetsMs=assetsMs;result.buildMs=performance.now()-startLoad-assetsMs
  result.renderer=gl.getParameter(gl.RENDERER)
  console.log('Startup',result.buildMs, result.assetsMs,process.memoryUsage())
  const sky=city.k.weather
  if(sky){
    const modes=['dynamic','rain','storm','clear','scattered','cloudy','overcast','fog']
    const mode=modes.indexOf((env.WEATHER||'dynamic').toLowerCase())
    if(mode<0)throw Error('Unknown weather preset')
    sky.mode=mode
    // Precondition a static location, outside the timed interval. Keep the
    // clear option available for dry-day comparisons and rebaking glazing.
    if(mode>0||probe){
      if(probe||mode===3){
        sky.mode=3;sky.advance(new T.Vector3(-4.8,2.68,4),10,10,.55);sky.storm=sky.rain=sky.wet=sky.puddles=sky.runoff=0
      }else{
        const eye=new T.Vector3(-4.8,2.68,4)
        for(let j=0;j<600;j++)sky.advance(eye,j/60,1/60,.68)
      }
    }
    result.weather={name:modes[sky.mode],rain:sky.rain,storm:sky.storm}
    console.log('Weather',result.weather)
  }
  if(env.ROOM_ATLAS)return require('../tools/bake-rooms.cjs')({gl,city,p,T,checkGL,w,createCanvas,out:probe});
  if(probe)return captureBanks(city);
  const shots=env.ENV_SHOTS||env.STRUCTURE_SHOTS||env.SKYLINE_SHOTS;
  if(shots)return captureCity(city,p,ren,shots);
  if(env.LIGHTING==='1')return require('./lighting.cjs')({ren,gl,city,p,T,checkGL,w,h,createCanvas});
  if(env.STABILITY==='1')return require('./stability.cjs')({ren,gl,city,p,checkGL,w,h});
  if(env.MIRROR_TEST==='1')return require('./mirror-cache.cjs')({ren,gl,city,p,checkGL,T,q,w,h});
  if(env.SUN_TEST==='1')return require('./sun-cache.cjs')({ren,gl,city,p,checkGL,q});
  if(env.IMMERSION==='1')return require('./immersion.cjs')({ren,gl,city,p,checkGL,w,h});
  if(env.OPTICS==='1')return require('./optics.cjs')({ren,gl,city,p,checkGL,w,h});
  if(hands)await hands.run({city,p,ren,T,gl,checkGL,w,h,createCanvas,describe,timer,query,elapsed,result,warm,n});
  else await walk(city,p,ren);
  finish(ren);
}
async function walk(city,p,ren){
  const previous=new T.Vector3();
  const names=env.PROPS==='1'?['essex','bicycle','supply','pallet']:
    env.APARTMENTS==='1'?['window','lounge','kitchen','bedroom']:
    env.INTERIORS==='1'&&env.DISTRICT_SWEEP==='1'?[env.FOOD_ROUTE==='1'?'pizza':'flat','roof','bodega','cafe','shelter','workshop']:['dock','roof','bodega','cafe','shelter','dive'];
  const dt=1/60;
  let t=.4;
  if(env.WARM_LIGHTS==='1'){
    // Match the live title's first view and program/resource warmup.
    p.setView(0)
    if(!city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,dt,p.indoor,.41))throw Error('First draw')
    await city.prepareInteractions()
  }
  gl.finish();checkGL('setup');
  const capture=env.CAPTURE_ROUTE&&new Uint8Array(w*h*4)
  if(capture)fs.writeFileSync(env.CAPTURE_ROUTE,'')
  for(const digit of which){
    const i=+digit, name=names[i], samples=[];
    if(env.PROPS==='1'){
      // Enter via an exterior view. A regular preset 2 would open a glass door.
      const first=views[0]
      views[0]=views[i];p.setView(0);views[0]=first
    }else if(name==='flat'||name==='workshop'){
      // Use an indoor spawn without the dive flag or bodega door change.
      const saved=views[4]
      views[4]=views[i];p.setView(4);views[4]=saved
    }else p.setView(i);
    if(name==='dive'){
      p.keys.KeyW=false;p.keys.KeyC=true;
      for(let j=0;j<128;j++)p.update(t+=dt,dt);
      p.keys.KeyC=false;
      if(p.eye.y> -1.5)throw Error('Did not reach dive depth');
    }
    p.keys.KeyW=true;
    previous.copy(p.feet);
    // Real input at walking speed with a mild turn, through the same update path as main.js.
    for(let j=0;j<warm+n;j++){
      // Optional paired test. The parent serializes two real GL contexts,
      // switching order each frame. All IPC is outside the timed section.
      if(process.send&&env.PAIR_RENDER==='1')await new Promise(resolve=>{
        process.once('message',resolve);
        process.send('ready');
      });
      ren.info.reset();const before=ren.info.render.frame;
      const cpu0=process.cpuUsage(),start=performance.now();
      t+=dt;
      const wind=.51+.213*Math.sin(.43*t)+.14*Math.sin(.181*t)+.057*Math.sin(1.03*t);
      if(settings.roundTrip){
        // The rooftop obstacle limits the forward leg. Release W and
        // retrace the route with normal deceleration and collisions.
        p.keys.KeyS=j>=warm+n/2;
        p.keys.KeyW=j>=warm-10&&!p.keys.KeyS;
      }
      p.look((i===1?1:-1)*.22*dt,.08*Math.sin(t*2)*dt);
      p.update(t,dt);
      const controls=performance.now()-start;
      if(timer)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      city.draw(p.eye,p.lens?.yaw??p.yaw,p.lens?.pitch??p.pitch,p.feet,t,dt,p.indoor,wind,0,false,p.climbing,p.roll,p.lens?.blur,p.lens?.fov);
      if(timer)gl.endQuery(timer.TIME_ELAPSED_EXT);
      p.nearby();
      const submitted=performance.now();gl.finish();
      const ms=performance.now()-start;
      const elapsedMs=timer?elapsed():undefined;
      if(capture){
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,capture)
        fs.appendFileSync(env.CAPTURE_ROUTE,capture)
      }
      checkGL(name+' '+j);
      const {calls,triangles,frame}=ren.info.render;
      if(!calls||!triangles||!Number.isFinite(ms))throw Error('Invalid render statistics');
      if(j>=warm)samples.push({ms,controls,elapsedMs,submit:submitted-start,drawWait:ms-(submitted-start),cpu:process.cpuUsage(cpu0),calls,triangles,passes:frame-before,travel:previous.distanceTo(p.feet)});
      previous.copy(p.feet);
    }
    const summary=describe(name,samples);
    if((env.INTERIORS==='1'||env.APARTMENTS==='1'||env.PROPS==='1')&&summary.simMeters<.01*n)throw Error('Obstructed walking route in '+name);
    if(summary.simMeters<.01*n)console.warn('Check player movement in '+name);
    // Sample outside timing. Detect a blank/invalid framebuffer with GL_NO_ERROR.
    const pixels=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    checkGL(name+' readback');
    // Compare the complete image across paired builds outside timed work.
    if(env.PAIR_RENDER==='1')summary.imageHash=require('node:crypto').createHash('sha256').update(pixels).digest('hex');
    result.rows.push({...summary,samples});
    let lo=255,hi=0;
    for(let j=1;j<pixels.length;j+=4){lo=Math.min(lo,pixels[j]);hi=Math.max(hi,pixels[j]);}
    if(hi-lo<10)throw Error('Blank framebuffer for '+name);
  }
  result.overall=describe('all',result.rows.flatMap(row=>row.samples));
}
function finish(ren){
  console.log('GL checks passed:',result.glChecks,'(including framebuffer samples).');
  if(timer)gl.deleteQuery(query);
  global.gc?.()
  result.resources=ren.info.memory
  result.programs=ren.info.programs.length
  // Inspect linked shaders after timing. If the total fits the minimum
  // WebGL2 fragment sampler budget, each individual stage also fits.
  const samplers=new Set([gl.SAMPLER_2D,gl.SAMPLER_3D,gl.SAMPLER_CUBE,gl.SAMPLER_2D_ARRAY,
    gl.SAMPLER_2D_SHADOW,gl.SAMPLER_2D_ARRAY_SHADOW,gl.SAMPLER_CUBE_SHADOW])
  result.samplerPeak=0
  for(const {program} of ren.info.programs){
    const uniforms=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS)
    let total=0
    for(let i=0;i<uniforms;i++){
      const info=gl.getActiveUniform(program,i)
      if(samplers.has(info.type))total+=info.size
    }
    result.samplerPeak=Math.max(result.samplerPeak,total)
  }
  console.log('Peak active samplers',result.samplerPeak)
  result.memory=process.memoryUsage();result.rssMax=process.resourceUsage().maxRSS
  console.log('GPU objects, programs, peak KiB',result.resources,result.programs,result.rssMax)
  if(env.OUT)fs.writeFileSync(env.OUT,JSON.stringify(result,null,2)+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
