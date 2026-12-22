import * as T from 'three'

const tau=Math.PI*2, step=T.MathUtils.smoothstep
// Local solar time. One real second advances the cycle one game minute.
// A preset changes the orbit along the shortest arc with ease at both ends.
const hours=[0,6.57,12.66,17.53,23.74]
export function solarClock(w){
  w.timeMode=0
  w.hour=12.66
  let mode=0,start=w.hour,delta=0,progress=1,duration=1
  w.dawn=()=>{
    w.hour=hours[1]
    mode=w.timeMode=1
    progress=1
  }
  function advance(dt){
    if(w.timeMode!==mode){
      mode=w.timeMode
      progress=0;start=w.hour
      delta=mode?((hours[mode]-start+36)%24)-12:0
      duration=2.8+Math.abs(delta)*.58
    }
    if(!mode)w.hour=(w.hour+dt/60)%24
    else if(progress<1){
      progress=Math.min(1,progress+dt/duration)
      w.hour=(start+delta*step(progress,0,1)+24)%24
    }
    w.altitude=.651*Math.cos((w.hour-12)*tau/24)
    w.daylight=step(w.altitude,-.162,.245)
    w.dusk=step(w.altitude,-.178,.052)*(1-step(w.altitude,.068,.373))
  }
  // Initialise sky exposure with the saved position of the sun, even
  // when the title screen is holding the weather clock.
  w.restoreHour=hour=>{w.hour=hour;advance(0)}
  advance(0)
  return advance
}

// Use the very same orbit when preparing the next directional map.
export function keyAt(hour,key,solar=key){
  const a=(hour-12)*tau/24,h=.651*Math.cos(a)
  const az=.565-1.46*Math.sin(a)-.465*Math.sin(a)**2
  const plane=Math.sqrt(1-h*h)
  solar.set(Math.sin(az)*plane,h,-Math.cos(az)*plane)
  key.copy(solar).multiplyScalar(h<-.094?-1:1)
  key.y=Math.max(.062,key.y)
  return key.normalize()
}

export const lightUniforms=`
uniform float ttDay,ttDusk,ttLunar;
uniform vec3 ttSolar,ttKey,ttHorizon,ttZenith,ttFill;
`

// One set of linear-light coefficients feeds the sky, buildings, shafts,
// transparent glass, water and the range fog used by both scene cameras.
export function celestial(k,u){
  const w=k.weather
  const key=k.keyRay=u.sunRay.value
  const solar=new T.Vector3(),radiant=new T.Vector3(),horizon=new T.Vector3()
  const zenith=new T.Vector3(),fill=new T.Vector3()
  k.beamColour=radiant;k.skyFill=fill
  Object.assign(u,{ttDay:{value:1},ttDusk:{value:0},ttLunar:{value:0},
    ttSolar:{value:solar},ttKey:{value:radiant},ttHorizon:{value:horizon},
    ttZenith:{value:zenith},ttFill:{value:fill}})
  const scratch=new T.Vector3()
  return function update(){
    const h=w.altitude
    const day=u.ttDay.value=w.daylight,dusk=u.ttDusk.value=w.dusk
    const lunar=u.ttLunar.value=1-step(h,-.272,-.099)
    // The canal points toward the downtown skyline. Map the orbit onto
    // that bearing, retaining the original opening light down the street.
    // An opposed moon rises while the sun sets. The single shadow casting
    // light trades places only in the part of twilight with no direct beam.
    keyAt(w.hour,key,solar)
    const sunlight=step(h,-.009,.118)*(.55+.45*step(h,.075,.55))
    radiant.set(1,.841-.45*dusk,.633-.475*dusk).multiplyScalar(sunlight)
    radiant.addScaledVector(scratch.set(.034,.062,.116),lunar)
    const grey=step(w.storm,0,1)
    const milk=w.fog
    const night=1-day
    zenith.set(.013,.088,.223).multiplyScalar(day).addScaledVector(scratch.set(.0014,.0035,.012),night)
    zenith.lerp(scratch.set(.026,.043,.131),dusk*.76)
    horizon.set(.351,.492,.667).multiplyScalar(day).addScaledVector(scratch.set(.020,.032,.067),night)
    horizon.lerp(scratch.set(.768,.317,.175),dusk*.806)
    horizon.lerp(scratch.set(.126,.173,.238).multiplyScalar(.15+.85*day),grey*.948)
    zenith.lerp(scratch.set(.077,.103,.159).multiplyScalar(.112+.888*day),grey*.86)
    horizon.lerp(scratch.set(.32,.369,.404).multiplyScalar(.11+.89*day),milk*.86)
    fill.set(.081+.919*day,.134+.866*day,.235+.765*day)
    fill.lerp(scratch.set(.793,.464,.421),dusk*.54)
    fill.multiplyScalar(1-.18*grey)
  }
}
