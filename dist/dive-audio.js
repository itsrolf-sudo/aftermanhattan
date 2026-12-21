// All near-head sounds use the voice rack, so the ears, the district and
// the water share a clock, a budget and the same pause/mute controls.
import {bound,ease} from './acoustics.js'
import {takes} from './water-audio.js'

const between=(min,max)=>min+(max-min)*Math.random()

// A small set of short resonant bubble streams and a low pressure bed.
// Bake once into shared mono buffers. No oscillators, timers or individual
// sources for the dozens of bubbles in an exhalation.
function underwaterBank(ctx,sounds){
  if(sounds.has('uPressure'))return
  let seed=31071
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const hz=12000
  function clip(id,length,fill,fade=0){
    const n=Math.floor(length*hz),data=ctx.createBuffer(1,n,hz)
    const a=data.getChannelData(0)
    fill(a)
    let peak=.001
    for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(a[i]))
    for(let i=0;i<n;i++)a[i]*=.75/peak
    sounds.set(id,{data,n,start:0,loopStart:fade/hz,loopEnd:fade?n/hz:0})
  }
  const fade=3600
  clip('uPressure',6.35,a=>{
    let low=0,mid=0,slow=0
    for(let i=0;i<a.length;i++){
      mid+=.093*(sample()-.5-mid)
      low+=.073*(mid-low)
      slow+=.023*(low-slow)
      a[i]=low-slow
    }
    for(let i=0;i<fade;i++){
      const angle=i/(fade-1)*Math.PI*.5,j=a.length-fade+i
      a[j]=Math.cos(angle)*a[j]+Math.sin(angle)*a[i]
    }
  },fade)
  for(let v=1;v<=4;v++)clip('uAir'+v,.62,a=>{
    for(let j=0;j<37;j++){
      // Approximate Minnaert resonance, 1.5–7 mm bubbles at the surface.
      // Larger pockets have a lower fundamental and ring for longer.
      const radius=1.5+sample()**2*5.5
      const w=2*Math.PI*3260/(radius*hz)
      const start=Math.floor(sample()**1.56*.48*hz)
      const decay=(.003+radius*.0019)*hz
      const gain=(.2+sample())*radius
      for(let i=0;i<decay*6;i++){
        const t=i/decay
        a[start+i]+=gain*Math.sin(i*w*(1+.023*t))*Math.exp(-t)*(1-Math.exp(-11*t))
      }
    }
  })
}

export function diveAudio({k,bed,play},ctx,sounds){
  underwaterBank(ctx,sounds)
  const air=takes('uAir',4),bubble=takes('wBubble',6),pull=takes('wSwim',8)
  const splash=takes('wSplash',8),inhale=takes('fInhale',4),drip=takes('wDrip',8)
  const steel=takes('dSteel',3),timber=takes('dWood',3)
  const current={liquid:true,priority:3,cutoff:250}
  const wash={liquid:true,priority:3}
  const anchor={x:0,y:0,z:0}
  let immersed=false,time=-Infinity,lastPull=-Infinity,side=1,entered=0
  let breath,nextAir,nextCreak,nextLeak,rate=1,effort=0,x=0,y=0,z=0
  function reset(){time=lastPull=-Infinity}
  function release(amount,pan){
    play(bubble(),null,{liquid:true,gain:.138*amount,rate:between(.56,.78)*rate,
      pan:pan*.4,cutoff:1210,priority:3})
    play(air(),null,{liquid:true,gain:.075*amount,rate:between(.76,.98)*rate,
      pan,delay:.044,cutoff:1850,priority:2})
  }
  function step(detail={}){
    if(!immersed||time-lastPull<.29)return
    lastPull=time
    side=detail.side||-side
    play(pull(),null,{liquid:true,pan:side*.39,gain:.096+.116*effort,
      rate:between(.49,.63)+effort*.11,cutoff:475+effort*350,priority:3})
  }
  function enter(t,vertical){
    entered=t
    nextLeak=t+1
    nextCreak=t+between(2.5,5)
    nextAir=t+between(2,3.3)
    const force=bound(-vertical/2.5)
    play(splash(),null,{gain:.09+.09*force,rate:.83,pan:side*.18,priority:3})
    release(.88+force*.54,-side*.38)
  }
  function emerge(t,vertical){
    const force=bound(vertical/2.5)
    play(splash(),null,{gain:.132+.081*force,rate:between(.8,1.05),pan:-side*.24,priority:3})
    if(t-entered>.65)play(inhale(),null,{gain:.044+.052*ease(.65,6,t-entered),
      rate:between(.93,1.13),delay:.144,priority:3})
    play(drip(),null,{gain:.024,pan:side*.59,rate:between(.79,1.04),delay:between(.39,.62)})
  }
  function leak(eye){
    // The wreck renderer registers each broken windshield in world space.
    // Only the closest pocket of escaping air is audible through the wash.
    let best=81,source
    for(const vent of k.leaks){
      const d2=(eye.x-vent.x)**2+(eye.y-vent.y)**2+(eye.z-vent.z)**2
      if(d2<best){source=vent;best=d2}
    }
    if(source)play(air(),source,{liquid:true,gain:.058,ref:1.9,range:9,
      rate:between(.55,.89)*rate,cutoff:1320,priority:1})
  }
  function creak(eye){
    // Locate a submerged support several metres away, then leave the sound
    // in world space as the player turns or swims past it.
    const piles=k.waterField?.pillars
    if(!piles?.length)return
    let target,score=Infinity
    const ring=between(4,12)**2
    for(const p of piles){
      const d2=(p[0]-eye.x)**2+(p[1]-eye.z)**2
      if(d2<9||d2>441||Math.abs(d2-ring)>=score)continue
      target=p;score=Math.abs(d2-ring)
    }
    if(!target)return
    anchor.x=target[0];anchor.y=-.72;anchor.z=target[1]
    play(Math.random()<.6?timber():steel(),anchor,{liquid:true,ref:5,range:24,
      rate:between(.48,.71),gain:.115,cutoff:920,priority:2})
  }
  function update(frame){
    const {eye,waterline,t,dt,submerged,wind=.5}=frame
    const dive=k.dive
    const vertical=dive?.vertical||0
    const deep=ease(0,5,waterline)
    // Use signed camera depth for transitions. A little hysteresis keeps
    // wavelets from triggering a new splash every time they pass the ears.
    const cut=t<time||t-time>.5||(eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2>9
    time=t;x=eye.x;y=eye.y;z=eye.z
    const underwater=waterline>(cut?0:immersed?-.045:.035)
    rate=Math.sqrt(1+.097*Math.min(7,Math.max(0,waterline)))
    const movement=bound((dive?.speed??0)/2.45)
    effort+=(movement-effort)*(cut?1:1-Math.exp(-6*dt))
    if(cut){
      entered=lastPull=t;nextAir=t+2;nextCreak=t+3;nextLeak=t+1
    }else if(immersed!==underwater){
      if(underwater)enter(t,vertical)
      else emerge(t,vertical)
    }
    immersed=underwater
    const exhale=dive?.breath!=null?dive.breath>(breath??0):t>=nextAir
    breath=dive?.breath
    if(immersed){
      if(!cut&&exhale&&t-entered>.24){
        release(.79+.37*effort,between(-.33,.33))
        nextAir=t+between(3.1,4.8)
      }
      if(t>=nextLeak&&k.leaks?.length){leak(eye);nextLeak=t+between(1.46,2.87)}
      if(t>=nextCreak){creak(eye);nextCreak=t+between(5.5,11.4)}
    }
    if(submerged<.007&&!immersed)return
    // A slow pressure surge below the current and a faster, lateral wash
    // past the ears. Pitch and bandwidth follow the swimmer's actual speed.
    current.gain=.101+.061*deep+.053*effort+.012*Math.sin(t*1.27)
    current.rate=.91+.15*effort-.105*deep
    current.pan=.16*Math.sin(.66*t)
    wash.gain=.145+.08*effort+.026*wind
    wash.rate=.74+.056*wind+.18*effort-.09*deep
    wash.pan=-.24*Math.sin(.66*t)+.08*Math.sin(1.07*t)
    wash.cutoff=660+365*effort-193*deep
    bed('uPressure','uPressure',null,current)
    bed('wDeep','wDeep',null,wash)
  }
  return {update,step,reset}
}
