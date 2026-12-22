#!/usr/bin/env node
'use strict';
// Native WebGL 2 integration check, using the optional renderer.cjs dependencies.
// OUT=atmosphere.json SHOTS=/tmp/skies W=512 node tests/atmosphere.cjs
// FULL=1 exercises all 840 combinations in groups sharing a single sky.
// STREETS=1 extends that to 1,680 including the cross street and rear wall.
// DIST selects a build. OUT and SHOTS are optional. Deliberate camera cuts
// and full sky refreshes make this unsuitable for frame rate measurements.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const esbuild=require('esbuild');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const env=process.env, root=path.resolve(env.DIST||path.join(__dirname,'../dist'));
const width=Number(env.W||384),height=Math.floor(width*9/16);
assert(Number.isInteger(width)&&width>=96,'W must be an integer of at least 96');
const weather=['dynamic','rain','storm','clear','scattered','cloudy','overcast','fog'];
const clocks=['cycle','dawn','day','sunset','night'];
const cameras=['dock','roof','bodega','cafe','zenith','horizon','sun'];
// Add both ends of the cross street and the missing interior, service,
// water and fire-escape views to the exhaustive weather matrix.
const streets=env.STREETS==='1'?[
  ['west',-8,2.68,-43,Math.PI/2,.18],
  ['east',8,2.68,-43,-Math.PI/2,.18],
  ['swimmer',0,.32,-44,1.515,.13],
  ['service',22.2,2.67,-49,1.244,.10],
  ['escape',-8.34,16.13,-9.08,-.41,.01],
  ['deli',13.3,2.67,-19.91,1.42,-.1,1],
  ['apartment',-13.01,2.67,-17.32,-1.54,-.06,1]
]:[];
for(const [name] of streets)cameras.push(name);
const dt=1/60;

// Forty cases are necessary to exercise every time at every weather setting.
// This rotation also covers all camera/time, camera/quality, time/quality and
// weather/quality pairs, plus 40 distinct pairs of the 56 camera/weather pairs.
function coverage(){
  const cases=[];
  for(let mode=0;mode<weather.length;mode++){
    for(let time=0;time<clocks.length;time++){
      cases.push({mode,time,view:(mode+3*time)%7,q:(mode+2*time)%3});
    }
  }
  if(env.FULL==='1'||streets.length){
    cases.length=0;
    const views=[0,1,2,3,5,6,...streets.map((_,i)=>7+i),4];
    // Group by sky to exercise fast turns and camera cuts without
    // rebuilding or changing the sky between views.
    for(let q=0;q<3;q++)for(let mode of [0,1,2,3,6,7,4,5])
      for(let time of [0,1,3,4,2])for(let view of views)
        cases.push({q,mode,time,view});
  }
  const size={mode:weather.length,time:clocks.length,view:cameras.length,q:3};
  const pairs={};
  for(const a of Object.keys(size))for(const b of Object.keys(size)){
    if(a>=b)continue;
    const count=new Set(cases.map(row=>row[a]+','+row[b])).size;
    pairs[a+'-'+b]=count;
    assert.equal(count,Math.min(cases.length,size[a]*size[b]),'Coverage gap in '+a+' / '+b);
  }
  // Group by quality to avoid reallocating shadow targets for every shot.
  // End each group pointing upwards in dry weather for a steady-camera test.
  const order=({view,mode})=>view===4?cameras.length+mode:view;
  if(env.FULL!=='1'&&!streets.length)cases.sort((a,b)=>a.q-b.q||order(a)-order(b));
  return {cases,pairs};
}
const {cases,pairs}=coverage();
env.XDG_CACHE_HOME ||= path.join(require('node:os').tmpdir(),'twilight-gles');
env.LP_NUM_THREADS ||= '4';
const gl=require('node-gles-webgl2').createWebGLRenderingContext({
  width,height,majorVersion:3,minorVersion:0
});
const canvas=gl.canvas={width,height,style:{},addEventListener(){},getContext(){return gl}};
global.Path2D=Path2D;
global.self=global;
global.document={createElement:()=>createCanvas(1,1),createElementNS:()=>canvas};
const built=esbuild.buildSync({
  define:{WeakMap:'Map'},bundle:true,write:false,platform:'node',
  stdin:{contents:"export {world} from './world.js';export {player} from './player.js';export * as T from 'three'",resolveDir:root},
  alias:{three:path.join(root,'three.module.min.js')}
});
const mod={exports:{}};
new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,require);
const {world,player,T}=mod.exports;
const result={width,height,renderer:gl.getParameter(gl.RENDERER),pairs,rows:[],stability:[],glChecks:0};
function checkGL(label){
  const code=gl.getError();
  assert.equal(code,gl.NO_ERROR,'GL error 0x'+code.toString(16)+' at '+label);
  result.glChecks++;
}

// Native GLES accepts raw pixels rather than browser Image and Canvas objects.
function raw(image){
  const {width:w,height:h}=image;
  const pixels=image.getContext('2d').getImageData(0,0,w,h).data;
  const data=new Uint8Array(pixels.length);
  for(let y=0;y<h;y++)data.set(pixels.subarray(4*w*y,4*w*(y+1)),4*w*(h-y-1));
  return {data,width:w,height:h};
}
async function load(){
  const files=fs.readdirSync(path.join(root,'assets')).filter(f=>/\.(jpe?g|png|webp)$/i.test(f));
  const images=new Map();
  await Promise.all(files.map(async file=>{
    const image=await loadImage(fs.readFileSync(path.join(root,'assets',file)));
    const source=createCanvas(image.width,image.height);
    source.getContext('2d').drawImage(image,0,0);
    images.set('assets/'+file,raw(source));
  }));
  T.TextureLoader.prototype.load=function(url){
    assert(images.has(url),'Missing texture '+url);
    const tex=new T.Texture(images.get(url));
    tex.needsUpdate=true;
    return tex;
  };
}
function adapt(scene){
  const seen=new Set();
  function visit(t){
    if(!t?.isTexture||seen.has(t)||t.isDataTexture||t.isData3DTexture)return;
    if(!t.image?.getContext&&!t.image?.data)return;
    seen.add(t);
    if(t.image.getContext)t.image=raw(t.image);
    if(t.format===T.RedFormat){
      const {data,width,height}=t.image,r=new Uint8Array(width*height)
      for(let i=0;i<r.length;i++)r[i]=data[i*4]
      t.image={data:r,width,height}
    }
    if(t.format===T.RGFormat){
      const {data,width,height}=t.image,rg=new Uint8Array(width*height*2);
      for(let i=0;i<rg.length;i+=2){rg[i]=data[i*2];rg[i+1]=data[i*2+1]}
      t.image={data:rg,width,height};
    }
    t.isDataTexture=true;
    t.flipY=false;
    t.needsUpdate=true;
  }
  scene.traverse(o=>{
    if(!o.material)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      for(const t of Object.values(m))visit(t);
      for(const entry of Object.values(m.uniforms||{}))visit(entry.value);
    }
  });
}

const pixels=new Uint8Array(width*height*4),previous=new Uint8Array(pixels.length);
const output=env.SHOTS&&createCanvas(width,height),ctx=output?.getContext('2d');
const tile=ctx?.createImageData(width,height);
function readback(label,save){
  assert.equal(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE,label+' incomplete framebuffer');
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  checkGL(label+' readback');
  if(save&&output){
    for(let y=0;y<height;y++)
      tile.data.set(pixels.subarray(4*width*y,4*width*(y+1)),4*width*(height-1-y));
    ctx.putImageData(tile,0,0);
    fs.writeFileSync(path.join(env.SHOTS,label+'.jpg'),output.toBuffer('image/jpeg',94));
  }
  let sum=0,sumSq=0,min=255,max=0,black=0,white=0,visible=0,change=0;
  const n=width*height;
  for(let j=0;j<pixels.length;j+=4){
    const r=pixels[j],g=pixels[j+1],b=pixels[j+2];
    const y=(54*r+183*g+19*b)/256;
    min=Math.min(min,y);max=Math.max(max,y);
    if(y<1)black++;
    if(y>254)white++;
    if(pixels[j+3])visible++;
    sum+=y;sumSq+=y*y;
    change+=Math.abs(r-previous[j])+Math.abs(g-previous[j+1])+Math.abs(b-previous[j+2]);
  }
  const mean=sum/n,std=Math.sqrt(Math.max(0,sumSq/n-mean*mean));
  const stats={min,max,mean,std,black:black/n,white:white/n};
  // Very dark, uniform zenith views are valid. Film grain alone covers
  // fewer than three code values, so it cannot disguise a flat image.
  assert(visible===n&&max>4&&max-min>=3&&std>.5&&black<.999*n&&white<.999*n,
    label+' blank or invalid '+JSON.stringify(stats));
  if(save&&result.rows.length)assert(change>0,label+' exactly duplicates the previous frame');
  previous.set(pixels);
  return {stats,delta:change/(3*n)};
}

function resources(renderer){
  const {textures,geometries}=renderer.info.memory;
  return {textures,geometries,programs:renderer.info.programs.length};
}

// At the east crossing a distant silhouette projects just above the
// tenement at the end of the block. It used to turn dark again in thick
// fog. Compare the same narrow strip on each side of that roofline.
function roofContrast(){
  function strip(top){
    let sum=0,n=0;
    for(let x=Math.floor(width*.506);x<Math.ceil(width*.515);x++)
      for(let y=Math.floor(height*top);y<Math.ceil(height*(top+.019));y++){
        const i=4*(x+(height-1-y)*width);
        sum+=.21*pixels[i]+.72*pixels[i+1]+.07*pixels[i+2];
        n++;
      }
    return sum/n;
  }
  return strip(.521)-strip(.478);
}

async function main(){
  if(env.SHOTS)fs.mkdirSync(env.SHOTS,{recursive:true});
  let seed=1709;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ren=new T.WebGLRenderer({canvas,context:gl,antialias:false});
  ren.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
  };
  ren.info.autoReset=false;
  await load();
  const city=world(ren,width,height,0),k=city.k,w=k.weather;
  const p=player(k,{effect(){},step(){}});
  adapt(k.scene);
  assert.equal(typeof k.invalidateSky,'function','Missing sky invalidation hook');
  assert.equal(typeof k.updateSkyLight,'function','Missing light refresh hook');
  checkGL('construction');
  console.log('Atmosphere',result.renderer,width,height,JSON.stringify(pairs));
  let t=0;
  const wind=.58,eye=new T.Vector3(),feet=new T.Vector3(),ray=new T.Vector3();
  const channels=['cloud','growth','fog','rain','storm','wind','wet','puddles','runoff','daylight'];
  const peakStep=result.peakWeatherStep=Object.fromEntries(channels.map(key=>[key,0]));
  const before={};
  function condition(mode,time){
    const startHour=w.hour;
    w.mode=mode;w.timeMode=time;
    // Exercise real state transitions with short steps, including changing
    // wind, cloud and time of day. Only the settled sky is force-refreshed.
    for(let j=0;j<60*45;j++){
      for(const key of channels)before[key]=w[key];
      w.advance(eye,t+=dt,dt,wind,false);
      for(const key of channels){
        const value=w[key];
        assert(Number.isFinite(value)&&value>=0&&value<=1,'Invalid '+key+' in '+weather[mode]);
        // Ignore runoff initialization. Flash is intentionally discontinuous
        // and is not one of the weather channels being tested here.
        if(t>dt)peakStep[key]=Math.max(peakStep[key],Math.abs(value-before[key]));
      }
    }
    // Check that the simulator actually reached the requested regime,
    // rather than labelling the same sky with different input settings.
    const regimes=[true,w.rain>.24&&w.rain<.8,w.rain>.8&&w.storm>.8,
      w.cloud<.12,w.cloud>.12&&w.cloud<.4,w.cloud>.4&&w.cloud<.7,
      w.cloud>.7&&w.rain<.03,w.fog>.7];
    assert(regimes[mode],weather[mode]+' failed to settle');
    const hours=[w.hour!==startHour,w.hour>4&&w.hour<9,w.hour>9&&w.hour<16,
      w.hour>16&&w.hour<20,w.hour>20||w.hour<4];
    assert(Number.isFinite(w.hour)&&hours[time],clocks[time]+' clock did not settle');
    k.updateSkyLight();
    ray.copy(k.keyRay);
    assert(Math.abs(ray.lengthSq()-1)<.002,'Invalid sun or moon direction');
    k.invalidateSky();
  }

  for(let j=0;j<cases.length;j++){
    const {mode,time,view,q}=cases[j];
    if(j&&q!==cases[j-1].q)city.quality(q);
    let yaw=0,pitch=0,indoor=0;
    if(view<4){
      p.setView(view);
      feet.copy(p.feet);eye.copy(p.eye);
      yaw=p.yaw;pitch=p.pitch;indoor=p.indoor;
    }else if(view>=7){
      const pose=streets[view-7];
      eye.fromArray(pose,1);feet.copy(eye);feet.y-=1.672;
      yaw=pose[4];pitch=pose[5];indoor=pose[6]||0;
    }else{
      // Avoid the tarp immediately above the normal rooftop start.
      eye.set(0,view===5?19:34,view===5?4:-18);
      feet.copy(eye);feet.y-=1.672;
      if(view===4)pitch=Math.PI/2;
      // Look across the opposite quadrant of the octahedral sky as well
      // as down the canal toward the skyline.
      if(view===5&&time%2)yaw=Math.PI;
    }
    if(j===0||mode!==cases[j-1].mode||time!==cases[j-1].time||q!==cases[j-1].q)condition(mode,time);
    else ray.copy(k.keyRay);
    if(view===6){
      yaw=Math.atan2(-ray.x,-ray.z);
      pitch=Math.asin(T.MathUtils.clamp(ray.y,-1,1));
    }
    const label=['q'+q,cameras[view],weather[mode],clocks[time]].join('-');
    function draw(){
      ren.info.reset();
      city.draw(eye,yaw,pitch,feet,t+=dt,dt,indoor,wind);
      assert.equal(ren.getRenderTarget(),null,label+' did not resolve to the screen');
      checkGL(label);
      const {calls,triangles}=ren.info.render;
      assert(calls>0&&triangles>0,label+' no geometry');
      return {calls,triangles};
    }
    const drawStats=draw();
    if(view===6)assert(city.camera.getWorldDirection(ray).dot(k.keyRay)>.999,label+' missed the light');
    const {stats}=readback(label,true);
    if(width>=192&&cameras[view]==='east'&&weather[mode]==='fog'){
      stats.roofContrast=roofContrast();
      assert(stats.roofContrast<12,label+' darker distant skyline in fog '+stats.roofContrast);
    }
    const state=Object.fromEntries(Object.entries(w).filter(([,v])=>typeof v==='number'));
    result.rows.push({label,q,camera:cameras[view],weather:weather[mode],time:clocks[time],t,
      eye:eye.toArray(),yaw,pitch,keyRay:k.keyRay.toArray(),state,...drawStats,stats,resources:resources(ren)});
    console.log(j+1,label,'luma',stats.mean.toFixed(2),'std',stats.std.toFixed(2));

    if(q===cases[j+1]?.q)continue;
    // Additional steady frames use the real temporal updater, not another
    // forced refresh. Prime lazy atlas/readback buffers before comparing
    // counts. A fixed view avoids intentional room streaming between cuts.
    assert.equal(view,4);
    draw();draw();
    const counts=[],deltas=[];
    for(let frame=0;frame<5;frame++){
      draw();
      const {delta}=readback(label+' steady '+frame,false);
      counts.push(resources(ren));
      if(frame)deltas.push(delta);
    }
    result.stability.push({label,counts,deltas});
    for(const row of counts.slice(1))assert.deepEqual(row,counts[0],label+' resource counts changed at rest');
    assert(Math.max(...deltas)<12,label+' abrupt exposure change at rest');
  }
  for(const [key,step] of Object.entries(peakStep))
    assert(step<.05,key+' jumped by '+step+' in one simulation step');
  result.rssMaxKiB=process.resourceUsage().maxRSS;
  result.ok=true;
  console.log('Passed',result.rows.length,'cases,',result.glChecks,'GL checks and',result.stability.length,'steady camera probes');
}
main().catch(error=>{
  result.ok=false;result.error=error.stack;
  console.error(error);
  process.exitCode=1;
}).finally(()=>{
  if(env.OUT)fs.writeFileSync(env.OUT,JSON.stringify(result,null,2)+'\n');
});
