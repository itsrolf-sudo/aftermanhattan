// One clock and one output path for the title, the district and the player.
import {Vector3} from 'three'
import {architecture,bound,ease,filter,gain,glide,reflections,roomAt} from './acoustics.js'
import {library,mixer} from './sound-mixer.js'
import {foley,foleyBank} from './foley.js'
import {diveAudio} from './dive-audio.js'
import {waterAudio,waterBank} from './water-audio.js'
import {districtAudio,districtBank} from './district-audio.js'
import {plantAudio,plantBank} from './plant-audio.js'
import {weatherBank} from './weather-bank.js'
import {passageBank} from './passage-bank.js'
import {weatherAudio} from './weather-audio.js'
import {ratAudio} from './rat-audio.js'
import {pigeonAudio} from './pigeon-audio.js'
import {refugeAudio} from './refuge-audio.js'
import {survivalAudio,survivalBank} from './survival-audio.js'
import {litterAudio,litterBank} from './litter-audio.js'

export function sound(){
  const frame={eye:new Vector3(0,2,4),feet:new Vector3(),forward:new Vector3(0,0,-1),up:new Vector3(0,1,0),
    altitude:0,exposure:.63,indoor:0,submerged:0,sleep:0,room:'',t:0,dt:0,now:0,rain:0}
  let ctx,assets,mix,master,depth,output,liquid,dive,airMap,world,body,water,rats,pigeons,refuge,litter,layers=[]
  let playing=false,paused=false,muted=false,done=false,announced=false,started=false
  let hover=-1,elapsed=1,nextShelter=0,exposure=.63
  function unlock(){
    if(!ctx||done)return
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
    else announce()
  }
  function announce(){
    if(ctx?.state!=='running')litter?.reset()
    if(!ctx||done||muted||announced||ctx.state!=='running')return
    if(!playing&&assets.sounds.has('sOpening')){
      announced=mix.play('sOpening',null,{gain:.123,priority:1})
    }
  }
  function intro(){
    if(ctx||done)return
    const Device=window.AudioContext||window.webkitAudioContext
    if(!Device)return
    try{
      ctx=new Device({latencyHint:'interactive'})
      master=gain(ctx,ctx.destination,muted?0:1)
      const compressor=ctx.createDynamicsCompressor()
      compressor.threshold.value=-10;compressor.knee.value=6;compressor.ratio.value=11
      compressor.attack.value=.003;compressor.release.value=.19
      // A heel and a flexing plank can peak together before the compressor
      // finishes its attack. Leave normal transients untouched and round
      // only the last 3 dB, with headroom for resampling at the device.
      const safety=ctx.createWaveShaper()
      safety.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=(i-2048)/1024,a=Math.abs(x)
        return a<=.70?x:Math.sign(x)*(.70+.215*Math.tanh((a-.70)/.215))
      })
      safety.connect(master)
      compressor.connect(gain(ctx,safety,.5))
      const rumble=filter(ctx,compressor,'highpass',29)
      depth=filter(ctx,rumble,'lowpass',Math.min(19200,ctx.sampleRate*.47))
      output=gain(ctx,depth,1.66)
      liquid=gain(ctx,rumble,0)
      const compact=!!window.matchMedia?.('(pointer:coarse)').matches||globalThis.navigator?.hardwareConcurrency<=4
      assets=library(ctx,[passageBank,foleyBank,waterBank,weatherBank,districtBank,plantBank,litterBank,survivalBank])
      mix=mixer(ctx,assets,output,reflections(ctx,output),frame,compact,liquid)
      assets.ready().then(announce)
      ctx.addEventListener('statechange',announce)
      window.addEventListener('pointerdown',unlock,true)
      window.addEventListener('keydown',unlock,true)
    }catch(err){
      console.warn('Unable to initialise sound device',err)
      dispose()
    }
  }
  function bind(k){
    if(!mix||done||world===k)return
    litter?.reset()
    if(world?.waterField?.paddle===paddle)world.waterField.paddle=null
    world=k
    if(k.waterField?.hand)k.waterField.paddle=paddle
    airMap=architecture(k)
    mix.bind(airMap)
    const api={play:mix.play,bed:mix.bed,k}
    body=foley(api);water=waterAudio(api)
    dive=diveAudio(api,ctx,assets.sounds)
    rats=ratAudio(api,ctx,assets.sounds)
    pigeons=pigeonAudio(api,ctx,assets.sounds)
    refuge=refugeAudio(api,ctx,assets.sounds)
    litter=litterAudio(api)
    layers=[weatherAudio(api),water,dive,plantAudio(api),districtAudio(api),body,rats,refuge,litter,survivalAudio(api)]
  }
  function cue(kind){
    if(!mix||done||muted||ctx.state!=='running')return
    if(kind==='hover'&&ctx.currentTime>hover+.24){
      hover=ctx.currentTime
      mix.play('sHover',null,{gain:.024,rate:.965+Math.random()*.06})
    }else if(kind==='ready')mix.play('sReady',null,{gain:.065})
    else if(kind==='confirm')mix.play('sConfirm',null,{gain:.086,priority:2})
    else if(kind==='cancel')mix.silence()
  }
  function level(){
    if(!master||done)return
    const now=ctx.currentTime,p=master.gain
    p.cancelScheduledValues(now)
    glide(p,muted?0:paused?.24:1,now,muted?.017:.058)
    mix.enable(!muted)
    if(paused||muted){rats?.reset();pigeons?.reset();dive?.reset();litter?.reset()}
    refuge?.reset()
    if(muted)mix.silence()
  }
  function mute(value){if(muted!==value){muted=value;level()}}
  function pause(){paused=true;level()}
  function start(){
    if(done)return
    if(!ctx)intro()
    if(!mix||done)return
    playing=true;paused=false
    unlock();level()
    if(!started){started=true;mix.start()}
    elapsed=1
  }
  // Palm events arrive from the same samples that feed canal wakes and
  // entrained air. Use the existing mixer caps, mute and immersion state.
  const pull={side:0,speed:0,depth:0}
  function paddle(side,speed,depth){
    if(!playing||muted||paused||done)return
    pull.side=side;pull.speed=speed;pull.depth=depth
    if(frame.submerged>.32)dive?.step(pull)
    else water?.step('water',pull)
  }
  function step(surface,detail){
    if(!playing||muted||paused||done)return
    body?.step(surface,detail)
    // Keep wet clothing and effort on the locomotion clock. Only a
    // rig-equipped swimmer replaces the distance-based water sample.
    if(surface==='water'&&world?.waterField?.paddle===paddle&&world.pov?.swimming)return
    if(surface==='water'&&frame.submerged>.32)dive?.step(detail)
    else if(surface==='water'||detail?.depth>.04)water?.step('water',detail)
  }
  function effect(what,pos,detail){
    if(!playing||muted||paused||done)return
    body?.effect(what,pos,detail)
    if(what==='splash')water?.effect(what,pos,detail)
  }
  function update(camera,feet,t,dt,wind=.5,indoor=0,swimming=false){
    if(!playing||paused||!world||done||muted||ctx.state!=='running')return
    elapsed+=dt
    // Wingbeats and litter contacts can arrive between the mixer's
    // slower scene updates. Keep their attacks on the visible frame.
    if(elapsed<.031){
      if(world.pigeonSounds?.length||litter.pending){
        camera.getWorldPosition(frame.eye)
        frame.now=ctx.currentTime
        if(world.pigeonSounds?.length)pigeons.update(frame)
        if(litter.pending)litter.update(frame)
      }
      return
    }
    frame.dt=Math.min(.105,elapsed);elapsed=0
    frame.t=t;frame.now=ctx.currentTime
    const {eye}=frame
    camera.getWorldPosition(eye)
    camera.getWorldDirection(frame.forward)
    frame.up.set(0,1,0).applyQuaternion(camera.quaternion)
    frame.feet.copy(feet)
    frame.wind=wind;frame.swimming=swimming;frame.indoor=bound(indoor)
    frame.room=roomAt(eye)
    frame.altitude=ease(2.4,15,eye.y)
    if(t>=nextShelter){
      exposure=airMap.exposure(eye,frame.altitude,frame.indoor)
      nextShelter=t+.085
    }
    frame.exposure+=(exposure-frame.exposure)*(1-Math.exp(-frame.dt*4.3))
    // A stroke does not necessarily immerse the ears. Compare the real camera
    // with the displaced surface, including crests and the transition ashore.
    const height=world.waterField?.levelAt(eye.x,eye.z,t,wind)??0
    frame.waterline=height-eye.y
    const immersion=ease(-.032,.125,frame.waterline)
    // Close the existing air path gradually as the eyes shut. Leave
    // the same buses and sources alive across the entire night.
    const sleep=bound(world.survival?.sleep??0)
    const changed=immersion>0||frame.submerged>0||frame.sleep!==sleep
    frame.sleep=sleep
    frame.submerged+=(immersion-frame.submerged)*(1-Math.exp(-frame.dt*14))
    if(frame.submerged<.0001)frame.submerged=0
    if(changed){
      const through=ease(0,5,frame.waterline)
      const cutoff=Math.min(19200,ctx.sampleRate*.47)*Math.pow(.037-.022*through,frame.submerged)
      glide(depth.frequency,cutoff*Math.pow(.033,sleep),frame.now,.038)
      glide(output.gain,(1.66-(.98+.30*through)*frame.submerged)*(1-.79*sleep),frame.now,.04)
      glide(liquid.gain,1.66*frame.submerged,frame.now,.029)
    }
    mix.begin()
    for(const layer of layers)layer.update(frame)
    pigeons.update(frame)
    mix.end()
  }
  function dispose(){
    if(done)return
    done=true
    window.removeEventListener('pointerdown',unlock,true)
    window.removeEventListener('keydown',unlock,true)
    ctx?.removeEventListener('statechange',announce)
    if(world?.waterField)world.waterField.contact=world.waterField.drop=world.waterField.paddle=null
    litter?.reset()
    mix?.dispose();assets?.dispose()
    if(ctx?.close&&ctx.state!=='closed')ctx.close().catch(()=>{})
    world=body=water=dive=rats=pigeons=refuge=litter=airMap=null;layers=[]
  }
  function stats(){
    return {...mix?.stats(),room:frame.room,submerged:frame.submerged,exposure:frame.exposure,rain:frame.rain}
  }
  return {intro,bind,ready:()=>assets?.ready()??Promise.resolve(),cue,start,update,step,effect,mute,pause,dispose,stats}
}
