// Tiny, pre-rendered mono transients. All use the district's existing
// direction, obstruction, propagation, wet send and voice allocation.
const tau=Math.PI*2
const surfaces={
  // lowest resonance, upper partial, decay time, dry grit
  wood:[542,1327,.014,.64],
  tile:[1480,3482,.009,.39],
  concrete:[832,2653,.006,.95],
  metal:[1216,3993,.026,.31]
}
const calls={
  sniff:{range:2.8,gain:.016,cutoff:7800},
  scratch:{range:4.2,gain:.021,cutoff:9600},
  squeak:{range:6.9,gain:.017,cutoff:9300}
}

export function ratBank(ctx,sounds){
  if(sounds.has('rat-wood0'))return
  let seed=0x591b17
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const hz=24000
  function clip(id,seconds,fill){
    const n=Math.ceil(seconds*hz),data=ctx.createBuffer(1,n,hz)
    const pcm=data.getChannelData(0)
    fill(pcm)
    let peak=.001
    for(let i=0;i<n;i++){
      pcm[i]*=Math.min(1,i/14,(n-1-i)/122)
      peak=Math.max(peak,Math.abs(pcm[i]))
    }
    for(let i=0;i<n;i++)pcm[i]*=.73/peak
    sounds.set('rat-'+id,{data,start:0,n})
  }
  // A pad makes a short, dull contact. Stagger individual claw releases
  // and a few loose grains by milliseconds within the same buffer.
  function strike(a,start,amount,[lo,hi,decay,grit]){
    const spin=.92+random()*.16
    const first=Math.round(start*hz)
    const end=Math.min(a.length,first+Math.round(decay*4*hz))
    let lp=0
    for(let i=first;i<end;i++){
      const t=(i-first)/hz,p=t*tau*spin
      const u=random()-.5
      lp+=.34*(u-lp)
      const resonance=.26*Math.sin(p*lo)+.18*Math.sin(p*hi)
      const fibre=(lp+.6*(u-lp))*(grit+.53)
      a[i]+=amount*Math.min(1,t*1800)*Math.exp(-t/decay)*(resonance+fibre)
    }
  }
  for(let v=0;v<3;v++){
    for(const [name,spec] of Object.entries(surfaces)){
      clip(name+v,.072,a=>{
        strike(a,0,.72,spec)
        strike(a,.006+.005*random(),.46,spec)
        strike(a,.016+.012*random(),.28,spec)
      })
    }
    clip('scratch'+v,.23,a=>{
      for(let j=0;j<3;j++){
        const start=j*(.064+.008*random())
        for(let i=0;i<6;i++)strike(a,start+i*.006+.004*random(),(.42+random())*(1-i*.105),surfaces.concrete)
      }
    })
    clip('sniff'+v,.19,a=>{
      let fast=0,slow=0
      const puff=(t,x,w)=>Math.exp(-(((t-x)/w)**2))
      for(let i=0;i<a.length;i++){
        const t=i/hz
        fast+=.71*(random()-.5-fast)
        slow+=.26*(fast-slow)
        a[i]=(fast-slow)*(puff(t,.033,.015)+.67*puff(t,.123+.01*v,.023))
      }
    })
    // A short audible alarm under a breath of air. Sweep through an
    // unstable onset, break slightly in pitch, then let the throat close.
    clip('squeak'+v,.113,a=>{
      let phase=0,breath=0
      for(let i=0;i<a.length;i++){
        const t=i/hz,u=i/a.length
        breath+=.18*(random()-.5-breath)
        const f=2760+v*219+800*Math.sin(3.64*u)-312*u+95*Math.sin(t*273)+153*breath
        phase+=tau*f/hz
        const tone=Math.sin(phase)+.22*Math.sin(phase*2.008)
        a[i]=(tone+.7*breath)*Math.sin(Math.PI*u)**2*(.68+.32*Math.cos(67*t))
      }
    })
  }
}

export function ratAudio({play,k},ctx,sounds){
  const memory=new WeakMap()
  if(k.ratSounds)ratBank(ctx,sounds)
  let reset=true
  function update(frame){
    const rats=k.ratSounds
    if(!rats?.length)return
    const {eye,now}=frame
    for(let i=0;i<rats.length;i++){
      const rat=rats[i]
      let s=memory.get(rat)
      if(!s||reset){
        s={step:rat.step,serial:rat.serial,tap:0,call:0,variation:i%3}
        memory.set(rat,s)
        continue
      }
      const foot=s.step!==rat.step,voice=s.serial!==rat.serial
      if(!foot&&!voice)continue
      // Consume distant contacts too, so teleporting between viewpoints
      // or resuming audio never replays an old burst.
      s.step=rat.step;s.serial=rat.serial
      const dx=rat.x-eye.x,dy=rat.y-eye.y,dz=rat.z-eye.z
      const d2=dx*dx+dy*dy+dz*dz
      if(rat.active===false||d2>49)continue
      const cue=voice&&calls[rat.cue]
      const speak=cue&&now>=s.call&&d2<cue.range*cue.range
      const move=foot&&d2<25&&now>=s.tap&&rat.speed>.02
      if(!speak&&!move)continue
      if(!sounds.has('rat-wood0'))ratBank(ctx,sounds)
      const p={x:rat.x,y:rat.y+.038,z:rat.z}
      const v=s.variation=(s.variation+1+(Math.random()>.5?1:0))%3
      if(speak){
        const soft=rat.cue==='scratch'&&rat.material==='wood'
        play('rat-'+rat.cue+v,p,{...cue,ref:1.15,priority:.54,
          rate:(soft?.83:.93)+Math.random()*.12,cutoff:soft?6250:cue.cutoff})
        s.call=now+.24
      }
      if(move){
        const mat=surfaces[rat.material]?rat.material:'concrete'
        const effort=Math.min(1,rat.speed/1.85)
        play('rat-'+mat+v,p,{gain:(.015+.021*effort)*(.78+.32*Math.random()),ref:1.12,
          priority:.33,range:5,cutoff:mat==='wood'?7200:10500,rate:.89+.15*Math.random()+.075*effort})
        s.tap=now+.074-.021*effort
      }
    }
    reset=false
  }
  return {update,reset(){reset=true}}
}
