import * as T from 'three'
import {bound,ease} from './acoustics.js'
import {solarClock} from './celestial.js'

// This is also the coordinate frame used by the particle and wet-surface shaders.
// Rasterize once, in metres, rather than drawing extra depth maps every frame.
export function precipitationMap(k){
  const width=512,height=1152,data=new Float32Array(width*height)
  function mark(p,h,extra=0){
    const x0=Math.max(0,Math.round((p.x+32-p.dx-extra)*8))
    const x1=Math.min(width,Math.round((p.x+32+p.dx+extra)*8))
    const z0=Math.max(0,Math.round((p.z+108-p.dz-extra)*8))
    const z1=Math.min(height,Math.round((p.z+108+p.dz+extra)*8))
    for(let z=z0;z<z1;z++){
      for(let x=x0;x<x1;x++){
        const index=z*width+x
        data[index]=Math.max(data[index],h)
      }
    }
  }
  for(const p of k.floors)if(p.type!=='metal')mark(p,p.y)
  for(const p of k.audioShelters)mark(p,p.y,.02)
  for(const p of k.walls){
    // Shed roofs and large solid equipment can receive rain. Exclude thin
    // fences, doorways, furniture inside and the tall facade collision hulls.
    if(p.dy<.24||p.dy>2.5||p.dx<.19||p.dz<.19||p.y<.4)continue
    mark(p,p.y+p.dy)
  }
  const tex=new T.DataTexture(data,width,height,T.RedFormat,T.FloatType)
  tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true
  tex.name='District rain height, metres'
  return tex
}

// CPU equivalent of the moving scud field in sky.js. The same cells steer
// shower intensity, overcast, gust strength and the approach of distant fronts.
function cloud(array,x,y,z){
  const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
  const u=ease(0,1,x-a),v=ease(0,1,y-b),w=ease(0,1,z-c)
  function row(j,k){
    const p=((k&63)<<12)+((j&63)<<6)
    return (1-u)*array[p+(a&63)]+u*array[p+((a+1)&63)]
  }
  const layer=k=>(1-v)*row(b,k)+v*row(b+1,k)
  return ((1-w)*layer(c)+w*layer(c+1))/255
}
export function shower(array,eye,t){
  if(!array)return 0
  const x=eye.x+t*.36,z=eye.z+t*.61,a=(x+.147*z)*.206,b=.53,c=z*.026
  const n=.61*cloud(array,a,b,c)+.255*cloud(array,a*2.16+.9,b*2.16+.9,c*2.16+.9)
    +.135*cloud(array,a*5.1+.4,b*5.1+.4,c*5.1+.4)
  return ease(4,20,Math.hypot(x+.5,z+3))*ease(.62,.803,n)
}
// At the same cloud cover, a tall cumulus field and a flat marine layer
// have different vertical extent and optical depth. Keep those independent.
// Index order matches the player controls in panel.js.
const regimes=[
  null,
  {cloud:.785,growth:.555,dark:.58,fog:.115}, // Rain
  {cloud:.995,growth:.99, dark:1,  fog:.169}, // Storm
  {cloud:.04, growth:.18, dark:0,  fog:0},    // Clear
  {cloud:.24, growth:.64, dark:.08,fog:.01},  // Scattered
  {cloud:.51, growth:.77, dark:.29,fog:.03},  // Cloudy
  {cloud:.805,growth:.205,dark:.69,fog:.085}, // Overcast
  {cloud:.59, growth:.07, dark:.42,fog:.98}   // Fog
]
const approach=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau)
export function weatherSystem(k){
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const w={rain:.39,storm:.46,wind:.53,wet:.64,puddles:.46,runoff:.31,
    cloud:.42,growth:.75,fog:.025,shear:0,
    cover:precipitationMap(k),mode:0,flash:0,bolt:new T.Vector3(3,0,-208),
    age:20,strike:0,reduced:!!motion?.matches,elapsed:0}
  const updateTime=solarClock(w)
  let seed=238789,next=10.8,cell=0,check=0,lastMode=0,previous=-100
  let moisture=w.cloud,lift=w.growth,opacity=w.storm,mist=w.fog,precip=w.rain
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function advance(eye,t,dt,wind,hold=false){
    if(hold||dt<=0)return w.wind
    // Long clock seeks still need to pass through condensation, rainfall
    // and drainage in order. Normal gameplay takes a single integration step.
    const steps=Math.min(4096,Math.ceil(dt*20))
    for(let i=0;i<steps;i++)integrate(eye,dt/steps,wind)
    return w.wind
  }
  function integrate(eye,dt,wind){
    updateTime(dt)
    w.elapsed+=dt
    const time=w.elapsed,mode=w.mode
    if(lastMode!==mode){
      if(mode===2)next=Math.max(time+3.45,previous+7.5)
      else next=Math.max(next,time+1.4)
      lastMode=mode
    }
    const preset=regimes[mode]
    let cover,growth,dark,fog,strength
    if(preset){
      // Even held regimes breathe. The slow lift and erosion cycles are
      // phase shifted so the sky doesn't swell and darken in lockstep.
      const pulse=Math.sin(.107*time+.56*Math.sin(time*.047))
      cover=preset.cloud+Math.min(.016,1-preset.cloud,preset.cloud*.16)*pulse
      growth=bound(preset.growth+.026*Math.sin(time*.074))
      dark=preset.dark
      fog=preset.fog
      strength=mode===1?.49+.09*Math.sin(time*.39):mode===2?.93+.07*wind:0
    }else{
      if(time>=check){
        // Same red-channel volume and integrated displacement as the sky.
        cell=shower(k.cloudField,eye,w.shear)
        check+=.22
        if(check<=time)check=time+.22
      }
      // Keep the opening squall and chapter clock. High cloud arrives
      // before deep convection. The trailing deck outlasts the wet core.
      const front=Math.sin(.036*time+.39+.42*Math.sin(.019*time))+.22*Math.sin(.091*time+.12)
      const veil=ease(-.94,.13,front),shelf=ease(-.24,.85,front),build=ease(.34,1.02,front)
      const deck=.04+.44*veil+.49*shelf
      cover=deck+(1-deck)*cell*.48
      growth=bound(.25+.32*veil+.394*build+.142*cell+.044*Math.sin(.117*time))
      strength=bound(build*.88+cell*(.76-.54*build))
      dark=bound(.076*veil+.886*ease(.05,.985,front)+cell*.31)
      // In the lull the canal and wet roofs supply moisture to cool
      // surface air. Sun, rising wind and the next gust front mix it out.
      const night=1-ease(.08,.83,w.daylight??1)
      const lull=ease(-.96,-.55,front)*(1-ease(-.28,.21,front))
      const maritime=ease(.41,.97,Math.sin(.021*time+1.55))
      const humidity=bound(.48+.43*w.wet+.32*w.runoff)
      fog=bound(.113*build+lull*humidity*(.137+.54*maritime+.87*night)*(1-.61*ease(.52,.98,wind)))
      dark+=fog*(1-dark)*.37
      growth*=1-.68*fog
    }
    // Two serial time constants give the visible quantities a continuous
    // slope even if a player reverses a transition midway. The old front
    // drains naturally, without resetting the time, drift or wetness.
    const forcing=preset ? .54 : 1.13
    moisture=approach(moisture,cover,dt,forcing)
    lift=approach(lift,growth,dt,forcing)
    opacity=approach(opacity,dark,dt,forcing)
    mist=approach(mist,fog,dt,forcing)
    precip=approach(precip,strength,dt,forcing)
    w.cloud=approach(w.cloud,moisture,dt,preset?(moisture>w.cloud?1.38:1.92):2.32)
    w.growth=approach(w.growth,lift,dt,preset?1.7:3.23)
    w.storm=approach(w.storm,opacity,dt,preset?1.23:2.18)
    w.fog=approach(w.fog,mist,dt,preset?1.91:4.6)
    // Condensation must precede a shower. Let drops already in flight
    // finish falling as cloud breaks up, then drain the surfaces much later.
    const falling=precip*ease(.37,.71,w.cloud)
    w.rain=approach(w.rain,falling,dt,preset ? .95 : falling>w.rain?1.97:3.42)
    if(w.rain<.001&&falling<.0001)w.rain=0
    if(w.storm<.001&&opacity<.0001)w.storm=0
    const gust=(1-wind)*w.storm*w.storm*(.72+.21*Math.sin(.87*time))
    const oldWind=w.wind
    w.wind=approach(oldWind,bound((wind+gust)*(1-.71*w.fog)),dt,.48)
    w.shear+=dt*(.44+1.07*(oldWind+w.wind)*.5)
    w.wet=approach(w.wet,bound(w.rain*2.73),dt,w.rain>.16?3.7:49)
    w.puddles=approach(w.puddles,bound(1.16*w.rain),dt,w.rain>.27?8.5:26)
    w.runoff=Math.max(w.rain,w.runoff*Math.exp(-dt/31))
    w.age+=dt
    if(w.storm>.69&&w.rain>.56&&time>=next&&(mode===0||mode===2)){
      w.strike++;w.age=0;previous=time
      if(w.strike>1){
        const side=random()<.5?-1:1,centre=w.strike%3===1
        w.bolt.set(centre?random()*18-9:side*(42+125*random()),0,eye.z-163-random()*197)
      }
      next=time+12.8+14.3*random()
      w.reduced=!!motion?.matches
    }
    // A return stroke, a weaker secondary pulse and a softer cloud afterglow.
    // Reduced motion keeps the thunder and replaces strokes with diffuse light.
    const a=w.age
    w.flash=a>1.25?0:w.reduced?.105*Math.sin(Math.PI*a/1.25)**2:
      bound(Math.exp(-a*8.7)+.43*Math.exp(-Math.abs(a-.178)*24)+.12*Math.exp(-a*3.1))
  }
  w.advance=advance
  return w
}

export const stormUniforms=`
uniform float ttRain,ttStorm,ttWet,ttPuddles,ttFlash;
uniform float ttCloud,ttGrowth,ttFog,ttShear;
uniform vec3 ttBolt;
`
export const coverShader=`
uniform highp sampler2D ttCover;
float rainCover(vec3 p){
  float top=texture2D(ttCover,(p.xz+vec2(32.,108.))/vec2(64.,144.)).r;
  return smoothstep(top-.19,top-.052,p.y);
}
`
export function bindWeather(uniform,w){
  Object.assign(uniform,{ttCover:{value:w.cover},ttBolt:{value:w.bolt}})
  const fields=['rain','storm','wet','puddles','flash','cloud','growth','fog','shear']
  const targets=fields.map(key=>uniform['tt'+key[0].toUpperCase()+key.slice(1)]={value:w[key]})
  return function(){
    for(let i=0;i<fields.length;i++)targets[i].value=w[fields[i]]
  }
}
