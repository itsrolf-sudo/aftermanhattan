// CC0 field recordings and Foley. See WATER.txt for sources. Times in seconds.
// Each region includes 27 ms of its trailing guard for decoders that retain encoder delay.
export const waterBank={url:'audio/water.mp3',
  loops:['wInlet','wPier','wStone','wRunoff','wDeep'],clips:{
  wInlet:[0.06, 13.757],  wPier:[13.823991, 12.987],
  wStone:[26.817982, 10.147],  wRunoff:[36.971973, 6.457],
  wDeep:[43.435964, 5.757],  wPlunge1:[49.199955, 1.747],
  wPlunge2:[50.953946, 1.787],  wPlunge3:[52.747937, 1.497],
  wSwim1:[54.251927, 0.617],  wSwim2:[54.875918, 0.665005],
  wSwim3:[55.547914, 0.677],  wSwim4:[56.231905, 0.677],
  wSwim5:[56.915896, 0.647],  wSwim6:[57.569887, 0.587],
  wSwim7:[58.163878, 0.667],  wSwim8:[58.837868, 0.647],
  wBubble1:[59.491859, 0.647],  wBubble2:[60.14585, 0.777],
  wBubble3:[60.929841, 0.897],  wBubble4:[61.833832, 0.577],
  wBubble5:[62.417823, 0.857],  wBubble6:[63.281814, 0.617],
  wSplash1:[63.905805, 0.707],  wSplash2:[64.619796, 0.707],
  wSplash3:[65.333787, 0.747],  wSplash4:[66.087778, 0.737],
  wSplash5:[66.831769, 0.747],  wSplash6:[67.58576, 0.877],
  wSplash7:[68.469751, 0.888995],  wSplash8:[69.365737, 0.807],
  wLap1:[70.179728, 0.767],  wLap2:[70.953719, 0.837],
  wLap3:[71.79771, 0.793009],  wLap4:[72.59771, 0.667],
  wLap5:[73.271701, 0.797],  wLap6:[74.075692, 0.704007],
  wDrip1:[74.786689, 0.290991],  wDrip2:[75.084671, 0.267],
  wDrip3:[75.358662, 0.347998],  wDrip4:[75.713651, 0.355005],
  wDrip5:[76.075646, 0.324007],  wDrip6:[76.406644, 0.367],
  wDrip7:[76.780635, 0.267],  wDrip8:[77.054626, 0.291989],
}}

const clamp=x=>Math.max(0,Math.min(1,x))
const between=(lo,hi)=>lo+(hi-lo)*Math.random()
const material={
  crate:'Wood',pallet:'Wood',plank:'Wood',bottle:'Plastic',can:'Metal',
  cup:'Paper',carton:'Paper',paper:'Paper',bucket:'Plastic',foam:'Plastic',bag:'Plastic'
}

// Cycles through every take in a group, shuffling again without a repeat
// across the seam. This never consumes the scene generator's random stream.
export function takes(prefix,count){
  const bag=Array.from({length:count},(_,i)=>prefix+(i+1))
  let left=0,last
  return ()=>{
    if(!left)left=bag.length
    let i=Math.floor(Math.random()*left)
    if(bag[i]===last)i=(i+1)%left
    last=bag[i]
    bag[i]=bag[--left]
    bag[left]=last
    return last
  }
}

export function waterAudio({play,bed,k}){
  const swim=takes('wSwim',8),plunge=takes('wPlunge',3),drop=takes('wDrip',8)
  const splash=takes('wSplash',8),lap=takes('wLap',6),bubble=takes('wBubble',6)
  const taps={}
  for(const name of new Set(Object.values(material)))taps[name]=takes('fTap'+name,4)
  let field,side=1,lastSwim=-Infinity,nextCrest=0,nextHull=0,nextProbe=0,nextHit=0
  let time=-1,drops=0,earX=0,earZ=0,lastPier=-1
  const pier={x:0,y:.03,z:0}
  const lastHit=new WeakMap()
  const hit={score:0}
  function step(surface,detail={}){
    if(surface!=='water'||time-lastSwim<.145)return
    lastSwim=time
    const effort=clamp((detail.speed??1.5)/2.3)
    side=detail.side??-side
    if(detail.depth>.04){
      const depth=clamp(detail.depth/1.12)
      play(swim(),null,{pan:side*.28,gain:(.036+depth*.099)*(.73+effort),
        rate:between(1.17,1.37)-depth*.32,cutoff:5000-depth*1960,priority:3})
      return
    }
    play(swim(),null,{pan:side*between(.24,.48),gain:(.125+.087*effort)*between(.92,1.04),
      rate:between(.82,.99)+effort*.07,priority:3})
    play(bubble(),null,{pan:-side*.18,gain:.047+.039*effort,rate:between(.68,.93),
      delay:between(.092,.17),cutoff:3200,priority:2})
  }
  function effect(what,pos,detail={}){
    if(what!=='splash')return
    lastSwim=time
    const speed=detail.impact??6
    const force=clamp(speed/9)
    const point=pos?{x:pos.x,y:.03,z:pos.z}:null
    if(speed<3){
      // Sliding from the final rung displaces far less water than a jump.
      play(splash(),point,{gain:.142+force*.13,rate:between(.82,1),priority:3})
      play(bubble(),null,{gain:.055,delay:.11,rate:between(.77,.94),priority:2})
      return
    }
    // The head may cross the surface after the feet. Keep the close wash
    // on the listener and the delayed backwash at the point of entry.
    play(plunge(),null,{gain:.176+.151*force,rate:between(.91,1.04)-.11*force,priority:3})
    play(splash(),point,{gain:.07+.086*force,
      rate:between(.7,.98),delay:.036,priority:3})
    play(bubble(),null,{gain:.068+.073*force,rate:between(.56,.8),
      delay:between(.14,.26),cutoff:2500,priority:2})
  }

  // The solver can report many contacts per display frame. Retain the
  // strongest audible impulse until the mixer's next tick, without a queue.
  function contact(a,b,x,z,closing,slip,player){
    // A floating bottle can stay pressed against one post for seconds.
    // Require a moment of separation before re-arming that body.
    const until=lastHit.get(a)
    if(until>time){
      lastHit.set(a,Math.max(until,time+.19))
      return
    }
    if(time<nextHit||lastHit.get(b)>time)return
    const mass=b?a.mass*b.mass/(a.mass+b.mass):a.mass
    const power=closing*Math.sqrt(mass)
    const score=power/(1+.042*((earX-x)**2+(earZ-z)**2))
    if(power<=.004||score<=hit.score)return
    hit.score=score
    hit.a=a;hit.b=b;hit.x=x;hit.z=z;hit.speed=closing
    hit.slip=slip;hit.player=player;hit.power=power
  }
  function impact(t){
    const {a,b,x,z,power,speed,slip,player}=hit
    hit.score=0
    lastHit.set(a,t+.44)
    if(b)lastHit.set(b,t+.44)
    nextHit=t+.15
    const pos={x,y:.01,z}
    const strength=clamp(Math.sqrt(power/.24))
    const direct=speed/Math.hypot(speed,slip)
    const wet=clamp(Math.min(902,a.density+t*a.rate)/1000)
    const size=clamp((a.r+(b?b.r:0))/.52)
    const gain=(.02+.078*strength)*(.64+.36*direct)
    function tap(kind,scale,pitch){
      const take=taps[kind]
      if(take)play(take(),pos,{gain:gain*scale,rate:between(.93,1.08)*pitch,
        cutoff:1700+10600*(1-.68*wet)*direct,range:10+8*size})
    }
    tap(material[a.type],1.04-wet*.42,1.06-.34*size)
    if(!player)tap(b?material[b.type]:'Wood',b ? .62 : .39,.87-.21*size)
    play(strength>.58||player?splash():bubble(),pos,{gain:gain*(player?1.2:.76),
      rate:between(.88,1.18)-size*.27,delay:.023,range:14,cutoff:12200-4300*wet})
  }
  function drip(x,z,i){drops|=1<<i}

  // Locate an uprush at real pilings (sampling at ~9 Hz) and a secondary
  // slosh where buoyancy is actually moving a hull. Distant debris is silent.
  function probe({eye,t,wind=.5}){
    nextProbe=t+.11
    if(!field||eye.y>12)return
    if(t>=nextCrest && field.levelAt){
      let best=.009,post
      for(const p of field.pillars){
        const x=p[0],z=p[1],d2=(x-eye.x)**2+(z-eye.z)**2
        if(d2>144)continue
        const height=field.levelAt(x,z,t,wind)
        if(height<.004)continue
        const rise=height-field.levelAt(x,z,t-.16,wind)
        if(rise<=.001)continue
        const score=(rise*2.3+height*.52)/(1+d2*.018)
        if(score>best){post=p;best=score}
      }
      if(post){
        const [x,z]=post
        play(lap(),{x,y:0,z},{gain:Math.min(.104,.039+best*1.7+.018*wind),
          rate:between(.71,1.07),ref:2.4,range:16})
        nextCrest=t+between(1.16,3.85)/(wind+.66)
      }
    }
    if(t>=nextHull){
      let best=.009,hull
      for(const body of field.bodies){
        if(body.type==='leaf'||body.vy<.01)continue
        const d2=(body.x-eye.x)**2+(body.z-eye.z)**2
        if(d2>49)continue
        const score=body.vy*(.61+body.r)/(1+.096*d2)
        if(score>best){hull=body;best=score}
      }
      if(hull){
        play(hull.r>.22?splash():bubble(),{x:hull.x,y:hull.y,z:hull.z},{
          gain:Math.min(.07,.014+best*1.4),rate:between(.96,1.2)-.54*hull.r,
          cutoff:9600,range:10})
        nextHull=t+between(2.21,5.78)
      }
    }
  }

  function update(frame){
    const {t,eye,wind=.5,swimming,altitude=0}=frame
    if(field!==k?.waterField){
      if(field){field.contact=null;field.drop=null}
      field=k?.waterField
      if(field){field.contact=contact;field.drop=drip}
    }
    if(t<time||t-time>.5){
      drops=hit.score=0
      nextHit=nextCrest=nextProbe=nextHull=t
      lastSwim=-Infinity
    }
    time=t
    earX=eye.x;earZ=eye.z
    if(hit.score)impact(t)
    if(t>=nextProbe)probe(frame)
    const z=Math.max(-98,Math.min(10,eye.z))
    const near=Math.max(0,1-altitude*.69)
    const energy=.69+.55*wind
    // The current and two banks are extended sources. Project the ear
    // onto each line, retaining the true lateral and vertical distance.
    bed('wCurrent','wInlet',{x:0,y:0,z},{gain:(swimming?.089:.074)*energy*near,
      rate:.85+wind*.116,ref:6.6,range:37,priority:2})
    for(const bank of [-1,1]){
      const x=bank*9.86
      if(Math.abs(eye.x-x)<14){
        const level=field?.levelAt(x,z,t,wind)||0
        bed('wBank'+bank,'wStone',{x,y:0,z},{gain:.065*energy*near*(1+level*6),
          ref:2.89,rate:.87+.054*bank+.065*wind,range:17,priority:1})
      }
    }
    if(!field)return
    let closest=361,pile
    for(const p of field.pillars){
      const d2=(p[0]-eye.x)**2+(p[1]-z)**2
      if(d2<closest){closest=d2;pile=p}
    }
    if(pile){
      const [x,pz]=pile
      const pressure=field.levelAt(x,pz,t,wind)-field.levelAt(x,pz,t-.48,wind)
      // Avoid jumping the quieter continuous layer between adjacent posts.
      // Individual slaps still originate at the exact wetted piling.
      const shift=(x-pier.x)**2+(pz-pier.z)**2
      const amount=shift>144||t<lastPier?1:1-Math.exp(-7*(t-lastPier))
      lastPier=t
      pier.x+=(x-pier.x)*amount; pier.z+=(pz-pier.z)*amount
      bed('wPier','wPier',pier,{gain:.079*energy*near*(1+pressure*9),
        ref:3.26,range:22,rate:.87+.12*wind,priority:2})
    }
    for(let i=0;i<field.drains.length;i++){
      const [x,pz]=field.drains[i]
      if((eye.x-x)**2+(eye.z-pz)**2+eye.y**2>121)continue
      if(drops&(1<<i))play(drop(),{x,y:0,z:pz},{gain:between(.039,.067),
        rate:between(.78,1.12),range:11,ref:2.15,cutoff:12900})
      bed('wDrain'+i,'wRunoff',{x,y:.5,z:pz},{gain:.029+.009*wind,
        ref:1.46,range:9,rate:.71+i*.052,priority:1,cutoff:5900})
    }
    drops=0
  }
  return {step,effect,update}
}
