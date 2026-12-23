import {bound,ease,gain,glide} from './acoustics.js'
import {DefaultLoadingManager} from 'three'

function urlOf(bank){return DefaultLoadingManager.resolveURL(bank.url)}

// The longest diffuse field is streamed on the live site. The self-contained
// file and the headless renderer use the same MP3 through decodeAudioData.
export function library(ctx,banks){
  const sounds=new Map(),errors=[]
  let stream=null,disposed=false
  // Fetch in parallel, but bound the overlapping MP3 input, decoder
  // workspace and resampled PCM. Pass each slot directly to the next
  // ready response, including the media element fallback.
  let decoding=0
  const waiting=[]
  async function decode(bank){
    const url=urlOf(bank)
    const response=await fetch(url)
    if(response.ok===false)throw Error('HTTP '+response.status)
    if(disposed)return
    if(decoding<2)decoding++
    else await new Promise(resume=>waiting.push(resume))
    let data
    try{
      if(disposed)return
      const bytes=await response.arrayBuffer()
      if(disposed)return
      data=await ctx.decodeAudioData(bytes)
    }finally{
      if(waiting.length)waiting.shift()()
      else decoding--
    }
    if(disposed)return
    for(const [name,[at,duration]] of Object.entries(bank.clips)){
      const start=Math.round(at*data.sampleRate)
      const n=Math.min(data.length-start,Math.round(duration*data.sampleRate))
      if(sounds.has(name)||start<0||n<=0)throw Error('Bad sound region '+name)
      const loop=bank.loops?.includes(name)
      const region={data,start,n}
      if(loop)prepareLoop(region)
      sounds.set(name,region)
    }
  }
  function failed(bank,error){
    errors.push(bank.url)
    console.warn('Audio layer unavailable',bank.url,error.message)
  }
  const jobs=[]
  for(const bank of banks.flat()){
    if(bank.stream&&window.Audio&&ctx.createMediaElementSource&&!urlOf(bank).startsWith('data:')){
      try{
        const media=new window.Audio(),source=ctx.createMediaElementSource(media)
        media.preload='metadata';media.loop=true;media.src=urlOf(bank)
        stream={media,source,bank}
        continue
      }catch{/* Use the buffer path on devices without media routing. */}
    }
    jobs.push(decode(bank).catch(error=>failed(bank,error)))
  }
  function startStream(to){
    if(!stream)return
    const {media,source,bank}=stream
    source.connect(to)
    const fallback=()=>{
      if(disposed||!stream)return
      stream=null
      source.disconnect();media.pause();media.removeAttribute('src')
      jobs.push(decode(bank).catch(error=>failed(bank,error)))
    }
    media.onerror=fallback
    media.play()?.catch(fallback)
  }
  function dispose(){
    disposed=true
    if(stream){
      stream.media.onerror=null;stream.media.pause();stream.media.removeAttribute('src')
      stream.media.load();stream.source.disconnect();stream=null
    }
    sounds.clear()
  }
  return {sounds,errors,dispose,ready:()=>Promise.all(jobs),startStream,get stream(){return stream}}
}

function prepareLoop(clip){
  // Fold the head into the tail once, before Web Audio acquires the PCM.
  // All instances can then share the bank, including independent playheads.
  const {data,start,n}=clip,rate=data.sampleRate
  const fade=Math.min(Math.round(rate*.46),Math.floor(n*.14))
  for(let c=0;c<data.numberOfChannels;c++){
    const raw=data.getChannelData(c)
    for(let j=0;j<fade;j++){
      const a=j/(fade-1)*Math.PI*.5,i=start+n-fade+j
      raw[i]=raw[i]*Math.cos(a)+raw[start+j]*Math.sin(a)
    }
  }
  clip.loopStart=(start+fade)/rate
  clip.loopEnd=(start+n)/rate
}
function orientation(listener,frame){
  const {eye,forward,up,now}=frame
  if(!listener.positionX){
    listener.setPosition(eye.x,eye.y,eye.z)
    listener.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z)
    return
  }
  for(const [name,v] of [['position',eye],['forward',forward],['up',up]]){
    glide(listener[name+'X'],v.x,now,.012)
    glide(listener[name+'Y'],v.y,now,.012)
    glide(listener[name+'Z'],v.z,now,.012)
  }
}
const distance=(v,p)=>p?Math.hypot(v.x-p.x,v.y-p.y,v.z-p.z):0
function falloff(d,ref,range){
  // The PannerNode handles direction only. A finite-size radiator has no
  // singularity as the listener passes through it.
  return (1-ease(range*.68,range,d))*ref/Math.max(ref,ref+.79*(d-ref))
}
function position(panner,v,now,snap){
  if(!panner.positionX){panner.setPosition(v.x,v.y,v.z);return}
  for(const key of ['x','y','z']){
    const p=panner['position'+key.toUpperCase()]
    if(snap){p.cancelScheduledValues(now);p.setValueAtTime(v[key],now)}
    else glide(p,v[key],now,.032)
  }
}
const set=(param,v,t)=>{param.cancelScheduledValues(t);param.setValueAtTime(v,t)}
// An AudioBufferSource is single-use. Retain its spatial processors, filter,
// wet send and fader in a bounded rack and detach the source on release.
function makeSlot(ctx,output,reflections){
  const pan=ctx.createStereoPanner(),space=ctx.createPanner()
  space.distanceModel='inverse';space.refDistance=1;space.rolloffFactor=0
  const volume=ctx.createGain(),low=ctx.createBiquadFilter()
  low.type='lowpass';low.Q.value=-1
  const send=ctx.createGain()
  pan.connect(volume);space.connect(volume)
  volume.connect(output);volume.connect(send);send.connect(reflections.wet)
  return {pan,space,low,volume,send,node:null,handle:null,score:0,until:0,next:0,loss:0}
}
export function mixer(ctx,assets,output,reflections,frame,compact,liquid=output){
  const maxBeds=compact?8:12,maxShots=compact?13:21,maxHrtf=compact?5:11
  const slots=[],candidates=[],playing=new Map()
  const streamGain=gain(ctx,output,0)
  let enabled=true,audioMap=null,lastTick=-1
  function open(v,source,start,life,loop){
    const edge=ctx.createGain(),g=edge.gain
    g.setValueAtTime(.00001,start)
    g.linearRampToValueAtTime(1,start+(loop?.31:Math.min(.003,life*.08)))
    if(!loop){
      g.setValueAtTime(1,start+life-Math.min(.017,life*.23))
      g.linearRampToValueAtTime(0,start+life)
    }
    source.connect(edge);edge.connect(v.low)
    v.edge=edge;v.node=source;v.begin=start;v.until=start+life
    source.onended=()=>{
      source.disconnect();edge.disconnect()
      if(v.node===source){
        if(v.handle)playing.delete(v.handle)
        v.node=null;v.edge=null;v.handle=null;v.low.disconnect()
      }
    }
  }
  function retire(v,at,duration){
    if(!v.node)return
    if(v.handle)playing.delete(v.handle)
    v.handle=null
    const p=v.edge.gain
    p.cancelScheduledValues(at)
    p.setTargetAtTime(0,at,duration*.17)
    // In-flight sounds have a speed-of-sound delay. Cancel their attack
    // entirely, even on engines which reject stop times before start().
    if(at<v.begin)p.setValueAtTime(0,at)
    if(v.until>at+duration){
      try{v.node.stop(Math.max(at+duration,v.begin+.001))}
      catch(error){
        if(!String(error).includes('InvalidStateError'))throw error
        v.edge.disconnect()
      }
    }
    v.until=at+duration;v.score=-1
  }
  function configure(v,p,options,now,d,initial,loop){
    const {ref=1.7,range=25,gain:amount=.09,cutoff=19000,priority=1,pan=0}=options
    if(initial){
      // Reuse the same voice rack on both sides of the surface. Sound born
      // underwater bypasses the air-water loss and the room reflections.
      if(!!v.liquid!==!!options.liquid){
        v.volume.disconnect()
        v.liquid=!!options.liquid
        v.volume.connect(v.liquid?liquid:output)
        if(!v.liquid)v.volume.connect(v.send)
      }
      v.low.disconnect()
      v.low.connect(p?v.space:v.pan)
      if(p){
        const near=priority>=2||d<9
        const hrtf=near&&slots.reduce((n,q)=>n+(q!==v&&q.node&&q.hrtf?1:0),0)<maxHrtf
        v.hrtf=hrtf;v.space.panningModel=hrtf?'HRTF':'equalpower'
      }else v.hrtf=false
    }
    if(p)position(v.space,p,now,initial)
    else if(initial)set(v.pan.pan,pan,now)
    else glide(v.pan.pan,pan,now,.23)
    if(initial||now>=v.next){
      v.loss=p&&audioMap&&d>.42?audioMap.obstruction(frame.eye,p):0
      // A long thunder channel radiates over the roofline. Nearby cover
      // matters more than distant blocks intersecting the ground-level ray.
      if(options.sky)v.loss=Math.min(.21,v.loss*.115)+frame.indoor*.67
      v.next=now+(d<6?.067:d<17?.139:.264)
    }
    const volume=amount*falloff(d,ref,range)*Math.exp(-v.loss*.91)
    const hz=Math.min(cutoff,ctx.sampleRate*.475,360+18900*Math.exp(-(options.sky?.008:.016)*d-2.52*v.loss))
    const wet=bound((p?.73:.19)+(loop?-.17:.08)+d*.012+v.loss*.11)
    if(initial){
      set(v.volume.gain,volume,now);set(v.low.frequency,hz,now);set(v.send.gain,wet,now)
    }else{
      glide(v.volume.gain,volume,now,loop?.105:.038);glide(v.low.frequency,hz,now,.071)
      glide(v.send.gain,wet,now,.11)
    }
    if(!initial&&loop&&v.node)glide(v.node.playbackRate,options.rate??1,now,.34)
  }
  function reserve(score,loop,now){
    let count=0,available=null,weakest=null
    for(const v of slots){
      if(!v.node||v.until<=now){
        if(!available)available=v
      }else if(!v.handle&&v.score>=0){
        count++
        if(!weakest||v.score<weakest.score)weakest=v
      }
    }
    if(!loop&&count>=maxShots){
      if(!weakest||score<=weakest.score)return null
      retire(weakest,now,.018)
      return weakest
    }
    if(available)return available
    // Two additional faders permit a smooth swap as adjacent loops trade places.
    if(slots.length>=maxShots+maxBeds+2)return null
    const v=makeSlot(ctx,output,reflections)
    slots.push(v)
    return v
  }
  function start(id,p,options,handle,d,score){
    const clip=assets.sounds.get(id)
    if(!clip||handle&&!clip.loopEnd)return false
    const loop=!!handle,now=ctx.currentTime,rate=options.rate??1
    const v=reserve(score,loop,now)
    if(!v)return false
    const at=Math.max(now+.001,v.until>now?v.until:0)
    const source=ctx.createBufferSource()
    source.playbackRate.value=rate
    source.buffer=clip.data
    source.loop=loop
    v.id=id;v.handle=handle;v.options=options;v.score=score
    v.pos=p?{x:p.x,y:p.y,z:p.z}:null
    configure(v,p,options,at,d,true,loop)
    const begin=at+(options.delay||0)+(p&&!loop?Math.max(0,d/(options.liquid?1480:343)-(options.elapsed||0)):0)
    if(loop){
      open(v,source,begin,Infinity,true)
      source.loopStart=clip.loopStart
      source.loopEnd=clip.loopEnd
      source.start(begin,clip.loopStart+Math.random()*(clip.loopEnd-clip.loopStart))
      playing.set(handle,v)
    }else{
      const duration=clip.n/clip.data.sampleRate
      open(v,source,begin,duration/rate,false)
      source.start(begin,clip.start/clip.data.sampleRate,duration)
    }
    return true
  }
  function play(id,p,options={}){
    if(!enabled)return false
    const d=distance(frame.eye,p),level=(options.gain??.09)*falloff(d,options.ref??1.7,options.range??25)
    if(level<.0011)return false
    return start(id,p,options,null,d,(options.priority??1)+Math.min(.94,level*2))
  }
  function bed(handle,id,p,options={}){
    if(!enabled)return
    if(id==='aAir'&&assets.stream){
      glide(streamGain.gain,options.gain,frame.now,.36);return
    }
    if(!assets.sounds.has(id))return
    const d=distance(frame.eye,p),level=(options.gain??.09)*falloff(d,options.ref??1.7,options.range??25)
    if(level<.00115)return
    const score=level*(1+.64*(options.priority??1))*(playing.has(handle)?1.22:1)
    candidates.push({handle,id,p,options,d,score})
  }
  function begin(){
    orientation(ctx.listener,frame)
    candidates.length=0
  }
  function end(){
    const now=frame.now
    candidates.sort((a,b)=>b.score-a.score)
    candidates.length=Math.min(candidates.length,maxBeds)
    for(const [h,v] of playing){
      if(!candidates.some(c=>c.handle===h&&c.id===v.id))retire(v,now,.34)
    }
    for(const c of candidates){
      const {handle,id,p,options,d,score}=c,v=playing.get(handle)
      if(v){
        v.pos=p;v.options=options
        configure(v,p,options,now,d,false,true)
      }else start(id,p,options,handle,d,score)
    }
    for(const v of slots){
      if(!v.node||v.handle||!v.pos||v.score<0)continue
      // A calling bird can be startled partway through the phrase.
      if(v.options.expired?.()){retire(v,now,.024);continue}
      if(now>=v.next&&v.until>now+.05)configure(v,v.pos,v.options,now,distance(frame.eye,v.pos),false,false)
    }
    if(now-lastTick>.072){lastTick=now;reflections.update(frame)}
  }
  function silence(){
    for(const v of slots)if(v.node&&v.score>=0)retire(v,ctx.currentTime,.052)
    playing.clear()
  }
  function startGame(){
    for(const v of slots)if(v.node&&v.id==='sOpening')retire(v,ctx.currentTime,1.32)
    assets.startStream(streamGain)
  }
  function dispose(){
    silence()
    for(const v of slots){
      for(const n of [v.node,v.volume,v.send,v.low,v.space,v.pan])n?.disconnect()
    }
    slots.length=0;enabled=false
  }
  return {play,bed,begin,end,dispose,silence,start:startGame,
    bind:map=>{audioMap=map},enable:value=>{enabled=value},
    stats:()=>({voices:slots.filter(s=>s.node).length,beds:playing.size,limit:maxBeds+maxShots+2,
      clips:assets.sounds.size,errors:assets.errors.length})}
}
