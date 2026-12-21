// Auto is -1. Fixed presets use the renderer tier directly.
export const defaultGraphics=touch=>touch?-1:1
export const initialTier=(mode,touch,software)=>mode<0?(touch||software?0:1):mode

// A display deadline is not a GPU timestamp. Work with the cadence the
// player actually sees, without polling the driver or waiting on fences.
// All decisions are in seconds. The caller retains control of fixed tiers.
export function frameBudget(){
  const state={scale:1,tier:0,reset,sample}
  let warm,elapsed,peak,count,late,steady,pressure,probe,backoff
  function windowStart(){
    elapsed=peak=count=late=0
  }
  function reset(tier,scale){
    state.tier=tier
    state.scale=scale
    warm=8
    steady=pressure=probe=0
    backoff=7
    windowStart()
  }
  function sample(dt){
    if(!Number.isFinite(dt)||dt<=0)return false
    if(dt>=.75){reset(state.tier,state.scale);return false}
    if(warm){warm--;return false}
    // Do not let one compilation, a tab switch, or a lost vsync
    // force an expensive resize. Repeated misses still count.
    const cost=Math.min(dt,.05)
    elapsed+=cost
    peak=Math.max(cost,peak)
    count++
    if(cost>.018)late++
    if(count<12||elapsed<.6)return false
    const mean=(elapsed-peak)/(count-1)
    const overload=mean>.0181&&late>=3
    const clear=mean<.01705&&late<=2
    probe=Math.max(0,probe-elapsed)
    steady=clear?steady+elapsed:0
    pressure=overload?pressure+elapsed:0
    windowStart()
    if(overload){
      if(probe)backoff=Math.min(56,backoff*2)
      probe=0
      if(state.scale>.68){
        const next=state.scale*Math.max(.81,Math.sqrt(.01665/mean))
        state.scale=Math.max(.68,Math.round(25*next)/25)
        pressure=0
      }else if(state.tier>0&&pressure>=1.7){
        // The lower preset may have the same native pixel budget. Never
        // increase its drawing buffer in response to sustained overload.
        state.tier--
        pressure=0
      }else return false
    }else if(state.scale<1&&steady>=backoff){
      state.scale=Math.min(1,Math.round(state.scale*25+1)/25)
      probe=2
      steady=0
    }else{
      if(steady>3)backoff=Math.max(7,backoff*.84)
      return false
    }
    warm=7
    return true
  }
  reset(0,1)
  return state
}

// Track delivered frame intervals only when the player opens the meter.
// Reuse both buffers. Selection runs at the HUD refresh rate, never in
// the graphics driver, and cannot influence Auto's control loop.
export function frameWindow(){
  const samples=new Float64Array(240),sorted=new Float64Array(samples.length)
  let cursor=0,count=0
  function sample(seconds){
    samples[cursor]=seconds*1000
    cursor=(cursor+1)%samples.length
    if(count<samples.length)count++
  }
  function p95(){
    if(!count)return null
    sorted.set(samples)
    if(count<samples.length)sorted.fill(Infinity,count)
    sorted.sort()
    return sorted[Math.ceil(count*.95)-1]
  }
  function reset(){cursor=count=0}
  return {sample,p95,reset}
}
