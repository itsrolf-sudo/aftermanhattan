// The district bank contains real pigeon calls and three separate flights.
// Retain the recording's timbre but split it at the valleys between strokes.
// Aliasing the existing mono buffer lets every bird play an independent
// phrase or downstroke with no additional download or decode.
const strokes=[
  // recording, first sample offset (seconds), length, relative gain
  ['dWing2',.097,.086,.88],['dWing2',.195,.088,.84],['dWing2',.738,.112,1.11],
  ['dWing3',.488,.088,1.02],['dWing2',.451,.111,1.29],['dWing3',.666,.088,1.04],
  ['dWing1',.224,.099,1.35]
]
const calls=[['dCoo',.117,.958],['dCoo',.461,.615],['dCoo',.117,.302]]
function cuts(sounds){
  if(!sounds.has('dCoo')||!sounds.has('dWing2'))return false
  function region(id,[name,at,duration]){
    const {data,start}=sounds.get(name)
    sounds.set(id,{data,start:start+Math.round(at*data.sampleRate),n:Math.round(duration*data.sampleRate)})
  }
  strokes.forEach((s,i)=>region('pStroke'+i,s))
  calls.forEach((s,i)=>region('pCall'+i,s))
  return true
}

// Small claw taps and loose feather sounds are baked together once on bind.
// Fan the individual feather tips apart in time so one movement uses one voice.
export function pigeonBank(ctx,sounds){
  if(sounds.has('pStep0'))return
  let seed=1301
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const hz=22050
  function clip(id,duration,paint){
    const n=Math.round(hz*duration),data=ctx.createBuffer(1,n,hz)
    const a=data.getChannelData(0)
    paint(a)
    let peak=.0001
    for(let i=0;i<n;i++){
      a[i]*=Math.min(1,i/18,(n-i-1)/180)
      peak=Math.max(peak,Math.abs(a[i]))
    }
    for(let i=0;i<n;i++)a[i]*=.66/peak
    sounds.set(id,{data,start:0,n})
  }
  function tap(a,t0,size,tone){
    let x=0
    const begin=Math.floor(t0*hz),omega=2*Math.PI*tone
    for(let i=begin;i<Math.min(begin+987,a.length);i++){
      const t=(i-begin)/hz,r=rand()-.5
      x+=.51*(r-x)
      const friction=(r-x)*Math.exp(-t*317)
      const click=(.094*Math.sin(omega*t)+.107*Math.sin(omega*t*2.78))*Math.exp(-t*173)
      a[i]+=size*(friction+click)*Math.min(1,t*1330)
    }
  }
  function brush(a,t0,duration,size){
    const start=Math.floor(hz*t0),n=Math.floor(hz*duration)
    let slow=0,fast=0
    const width=.32+rand()*.5
    for(let i=0;i<n&&start+i<a.length;i++){
      const pulse=Math.sin(Math.PI*i/n)
      fast+=(rand()-.5-fast)*width
      slow+=(fast-slow)*.27
      a[start+i]+=size*(fast-slow)*pulse*pulse
    }
  }
  for(let i=0;i<3;i++){
    clip('pStep'+i,.071,a=>{
      const tone=816+rand()*560
      tap(a,.002,.69,tone*.49)
      tap(a,.007+rand()*.004,1,tone)
      tap(a,.014+rand()*.012,.49,tone*1.3)
    })
    clip('pSettle'+i,.144,a=>{
      tap(a,.002,1,482+rand()*112)
      tap(a,.013,.44,1246)
      tap(a,.027+rand()*.016,.64,519)
      brush(a,0,.113,.46)
    })
    clip('pRuffle'+i,.322,a=>{
      for(let j=0;j<17;j++){
        const t=j*.013+rand()*.014
        brush(a,t,.025+.059*rand(),(.5+.5*Math.sin(t*18))*rand())
      }
    })
  }
}

export function pigeonAudio({k,play},ctx,sounds){
  const memory=new WeakMap()
  let recorded=false,reset=true,lastCall=-1,lastTime=-1,previousX=0,previousY=0,previousZ=0
  if(k.pigeonSounds?.length)pigeonBank(ctx,sounds)
  const pending=[]
  function nearest(a,b){return a.rank-b.rank}
  // Called at the animation rate. The ambient beds and acoustic ray casts
  // continue on their own slower cadence. Never queue missed wingbeats.
  function update({eye,submerged=0,rain=0,now}){
    const birds=k.pigeonSounds
    if(!birds?.length)return
    if(!recorded)recorded=cuts(sounds)
    const cut=reset||now-lastTime>.5||now<lastTime||
      (eye.x-previousX)**2+(eye.y-previousY)**2+(eye.z-previousZ)**2>9
    previousX=eye.x;previousY=eye.y;previousZ=eye.z;lastTime=now;reset=false
    if(cut)lastCall=-1
    pending.length=0
    for(let i=0;i<birds.length;i++){
      const b=birds[i]
      let s=memory.get(b)
      if(!s){
        pigeonBank(ctx,sounds)
        s={bird:b,variant:i%3,stroke:i%6,voice:.958+.069*((i*.618)%1),
          expired:()=>b.airborne||b.active===false||b.alert>.76}
        memory.set(b,s)
      }
      const beat=b.beat!==s.beat,coo=b.coo!==s.coo,step=b.step!==s.step
      const land=b.land!==s.land,ruffle=b.ruffle!==s.ruffle
      if(b.airborne&&!s.airborne)s.launched=now
      const lift=beat&&(!s.airborne||s.flap<s.launched&&now-s.launched<.26)
      const quiet=cut||!s.initialized
      s.beat=b.beat;s.coo=b.coo;s.step=b.step;s.land=b.land;s.ruffle=b.ruffle;s.airborne=b.airborne
      if(quiet){s.tap=s.call=s.plume=s.flap=-1;s.initialized=true;continue}
      if(b.active===false||submerged>.93||!(beat||coo||step||land||ruffle))continue
      const d2=(eye.x-b.x)**2+(eye.y-b.y)**2+(eye.z-b.z)**2
      if(d2>25*25)continue
      // The loudest departure and the first landing contacts take precedence
      // over little foot movements in a large group.
      const call=coo&&recorded&&!s.expired()&&now-lastCall>.43&&now>=s.call&&d2<22*22
      const kind=beat&&recorded&&now-s.flap>.044&&d2<19*19?'flap':
        land&&d2<10*10?'settle':call?'call':ruffle&&d2<9*9&&now>=s.plume?'ruffle':
        step&&!b.airborne&&d2<5*5&&now>=s.tap?'tap':''
      if(!kind)continue
      s.kind=kind;s.lift=lift;s.distance=Math.sqrt(d2)
      s.rank=s.distance*(lift?.54:kind==='flap'||kind==='call'?1:2.36)
      pending.push(s)
    }
    if(pending.length>1)pending.sort(nearest)
    for(let i=0;i<Math.min(4,pending.length);i++){
      const s=pending[i],b=s.bird
      const scale=b.scale||1,rate=s.voice/Math.sqrt(scale)
      const r=Math.random(),pos={x:b.x,y:b.y+.119*scale,z:b.z}
      s.variant=(s.variant+1+(r>.5?1:0))%3
      if(s.kind==='flap'){
        const dt=now-s.flap
        const radial=dt<.34?Math.min(13,Math.max(-13,(s.distance-s.lastDistance)/dt)):0
        s.flap=now;s.lastDistance=s.distance
        // Brief, sharp primary clap as the wings come together on takeoff.
        const stroke=s.stroke=s.lift?6:(s.stroke+1+Math.floor(4*r))%6
        const effort=Math.max(0,Math.min(1,(b.flap??1)*(b.spread??1)))
        const gain=(s.lift?.194:.022+.085*effort)*strokes[stroke][3]*(1-.13*rain)
        play('pStroke'+stroke,pos,{gain,rate:rate*(.946+Math.random()*.11)/(1+radial/343),
          ref:2.43,range:19,priority:s.lift?1.55:.74,cutoff:14800})
      }else if(s.kind==='call'){
        if(now-lastCall<=.43)continue
        lastCall=now;s.call=now+1.41
        pos.y+=.067*scale
        play('pCall'+(r<.52?0:r<.84?1:2),pos,{gain:.104*(1-.43*rain),rate:rate*(.973+Math.random()*.054),
          ref:3.16,range:22,priority:.91,cutoff:8050,expired:s.expired})
      }else if(s.kind==='ruffle'){
        s.plume=now+.46
        play('pRuffle'+s.variant,pos,{gain:.053,rate:rate*(.91+Math.random()*.19),
          ref:1.44,range:9,priority:.43,cutoff:11800})
      }else{
        const settle=s.kind==='settle',support=b.perch?.kind
        const wire=support==='wire',rail=support==='rail',deck=support==='deck'
        s.tap=now+.087
        pos.y=b.y+.012
        play((settle?'pSettle':'pStep')+s.variant,pos,{
          gain:(settle?.069:.033)*(wire?.53:1),rate:rate*(rail?1.08:deck?.82:.9)+Math.random()*.17,
          ref:1.48,range:settle?10:5,priority:settle?.77:.35,cutoff:wire?5460:deck?7850:12300})
      }
    }
  }
  return {update,reset(){reset=true}}
}
