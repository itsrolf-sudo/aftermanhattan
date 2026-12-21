// Guarded mono regions in seconds. See LITTER.txt for the source recordings.
export const litterBank={url:'audio/litter.mp3',clips:{
  lTin1:[0.027891,0.202494],
  lRoll1:[0.280726,0.269478],
  lPET1:[0.600544,0.240499],
  lCup1:[0.891383,0.252494],
  lBox1:[1.194218,0.202494],
  lSkid1:[1.447052,0.284490],
  lNews1:[1.781882,0.352494],
  lFilm1:[2.184717,0.292494],
  lBracket1:[2.527551,0.418481],
  lTin2:[2.996372,0.202494],
  lRoll2:[3.249206,0.269478],
  lPET2:[3.569025,0.240499],
  lCup2:[3.859864,0.252494],
  lBox2:[4.162698,0.202494],
  lSkid2:[4.415533,0.284490],
  lNews2:[4.750363,0.352494],
  lFilm2:[5.153197,0.292494],
  lBracket2:[5.496032,0.418481],
  lTin3:[5.964853,0.202494],
  lRoll3:[6.217687,0.269478],
  lPET3:[6.537506,0.240499],
  lCup3:[6.828345,0.252494],
  lBox3:[7.131179,0.202494],
  lSkid3:[7.384014,0.284490],
  lNews3:[7.718844,0.352494],
  lFilm3:[8.121678,0.292494],
  lBracket3:[8.464512,0.418481],
}}

// Airborne material, rolling or sliding contact, hard landing, source
// amplitude, playback rate, audible radius in metres and minimum interval.
const profiles={
  paper:  ['News','News','News',.044,.95, 8,.27],
  bag:    ['Film','Film','Film',.039,.91, 8,.26],
  wrapper:['Film','Film','Film',.026,1.29,6,.23],
  can:    ['Tin','Roll','Tin',.064,1,12,.137],
  bottle: ['PET','PET','PET',.053,.95,10,.169],
  cup:    ['Cup','Cup','Cup',.041,1,8,.18],
  box:    ['News','Skid','Box',.048,1.08,8,.21],
  carton: ['News','Skid','Box',.056,.88,9,.21]
}
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
const clamp=x=>Math.max(0,Math.min(1,x))

export function litterAudio({k,play}){
  const slots=[],contacts=Object.create(null),last=Object.create(null)
  for(const kind of Object.keys(profiles)){
    const slot={x:0,y:0,z:0,score:0,next:0,profile:profiles[kind]}
    contacts[kind]=slot
    slots.push(slot)
  }
  const splash={x:0,y:0,z:0,score:0,next:0}
  const fittings=[]
  function mount(p,high){
    fittings.push({p,high,next:0,load:0,phase:2.4*fittings.length})
  }
  for(const p of k.looseHardware||[])mount(p,true)
  for(const [x,y,z] of k.salvageRattle||[])mount({x,y,z},false)
  let ear,now=-1,nextDry=0,sample=0,nextMetal=0,pending=false
  function take(prefix,count=3){
    const prev=last[prefix]||0
    let i=1+Math.floor(Math.random()*(count-(prev?1:0)))
    if(prev&&i>=prev)i++
    last[prefix]=i
    return prefix+i
  }

  // Physics can take several substeps per picture. Keep just the loudest
  // candidate per material until the next listener update. A splash has
  // its own lane so a sheet hitting the canal can immediately go quiet.
  function contact(kind,event,x,y,z,energy){
    const source=contacts[kind]
    if(!source||!(energy>.045)||!Number.isFinite(x+y+z+energy))return
    const water=event==='splash',s=water?splash:source
    if(s.next>now||!water&&nextDry>now)return
    const range=water?12:source.profile[5]
    const d=(x-ear.x)**2+(y-ear.y)**2+(z-ear.z)**2
    if(d>=range*range)return
    const score=energy*source.profile[3]*(event==='impact'?1.4:1)/(1+d*.17)
    if(score<=s.score)return
    s.score=score;s.x=x;s.y=y;s.z=z;s.energy=clamp(energy)
    s.event=event;s.profile=source.profile
    pending=true
  }

  function sound(s,wind,wet){
    const [air,slip,hit,level,pitch,range,gap]=s.profile
    const flying=s.event==='flutter',impact=s.event==='impact'
    const name=flying?air:impact?hit:slip
    const strength=Math.sqrt(s.energy)
    const force=flying?.31+wind*.95:impact?1.1:.66+.32*wind
    const rate=pitch*(.88+.11*Math.random()+(impact?.08:.25)*s.energy)
    // Damp cardboard and wet timber lose the bright edge of a scrape.
    const loss=wet*(name==='News'||name==='Skid'?.47:name==='Film'?.07:.19)
    play(take('l'+name),s,{range,ref:1.64,rate,priority:impact?.61:.31,
      gain:level*strength*force*(1-loss),cutoff:(6100+7900*strength)*(1-loss)})
    s.next=now+gap*(impact?.74:1)/rate
    nextDry=now+.094
  }

  function hardware(frame){
    if(now<sample||now<nextMetal||!fittings.length)return
    sample=now+.116
    let best=0,choice,force=0
    // Use the same travelling gust and street axis as the litter solver.
    // A loose plate catches the wind on its rising edge. Brackets high
    // above the deck see more of the flow than handles in sheltered bays.
    for(const f of fittings){
      const d=d2(f.p,ear)
      if(d>196)continue
      const shift=frame.t*.88+f.p.z*.47-f.p.x*.29
      const wave=.5+.3*Math.sin(shift)+.2*Math.cos(shift*.51+frame.t*1.47+f.phase)
      const pressure=frame.wind*(.54+wave*1.42)*(f.high?1:.79)
      const change=pressure-f.load
      f.load=pressure
      if(change<=0||pressure<.5||now<f.next)continue
      const level=clamp((pressure-.5)*.77+Math.min(.38,change*4))
      const score=level/(1+d*.029)
      if(score>best){best=score;choice=f;force=level}
    }
    if(!choice)return
    play(take('lBracket'),choice.p,{gain:.019+.059*force,ref:2.2,range:14,
      rate:(choice.high?.86:1.08)+.19*Math.random(),cutoff:7600+5000*force,priority:.46})
    nextMetal=now+2.1+(1-force)*4+Math.random()*2.5
    choice.next=nextMetal+4+Math.random()*7
  }

  function reset(){
    if(k.litterSound===contact)k.litterSound=null
    for(const s of slots)s.score=s.next=0
    splash.score=splash.next=nextDry=sample=0
    pending=false
    now=-1
  }
  function update(frame){
    if(frame.waterline>3.4){if(now>=0)reset();return}
    if(now<0||frame.now-now>.5||frame.now<now){
      reset()
      k.litterSound=contact
      nextMetal=frame.now+.88
    }
    ear=frame.eye;now=frame.now
    if(pending)flush(frame)
    if(frame.submerged<.87)hardware(frame)
  }
  function flush(frame){
    pending=false
    if(splash.score){
      if(d2(ear,splash)<144){
        const weight=splash.profile[3]/.064
        const energy=splash.energy
        const small=energy*weight<.35
        // Water entry radiates through the canal too. Send only the
        // submerged bubble to the existing liquid bus below the surface.
        const liquid=frame.submerged>.5
        const id=liquid?take('wBubble',6):small?take('wDrip',8):take('wSplash',8)
        play(id,splash,{
          liquid,ref:1.81,range:liquid?6:12,priority:.91,rate:1.56-.39*weight+.11*Math.random(),
          gain:(.022+.064*energy)*weight*(.92+.17*frame.wind),cutoff:liquid?2100:11700})
        splash.next=now+.103
      }
      splash.score=0
    }
    let chosen
    for(const s of slots){
      if(s.score&&(!chosen||s.score>chosen.score)&&d2(ear,s)<s.profile[5]**2)chosen=s
    }
    if(chosen&&frame.submerged<.87)sound(chosen,frame.wind,k.weather?.wet??0)
    for(const s of slots)s.score=0
  }
  return {update,reset,get pending(){return pending}}
}
