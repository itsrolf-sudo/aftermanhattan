// The district rack owns propagation, filtering, reverb and voice limits.
// Render the two thermal sources once, without extra audio nodes or downloads.
function thermalBank(ctx,sounds){
  if(sounds.has('rHearth'))return
  const hz=22050
  let seed=0x4473b1
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function clip(name,duration,loop,fill){
    const n=Math.round(hz*duration),data=ctx.createBuffer(1,n,hz),a=data.getChannelData(0)
    fill(a,n)
    const region={data,n,start:0}
    if(loop){
      const overlap=2048
      for(let i=0;i<overlap;i++){
        const angle=i/(overlap-1)*Math.PI*.5,j=n-overlap+i
        a[j]=a[j]*Math.cos(angle)+a[i]*Math.sin(angle)
      }
      region.loopStart=overlap/hz;region.loopEnd=n/hz
    }
    let peak=.001
    for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(a[i]))
    for(let i=0;i<n;i++)a[i]*=.75/peak
    sounds.set(name,region)
  }
  // A resin pocket bursts, then rings in the wood with a rapidly damped
  // high frequency edge. The exposed embers break up at different times.
  function snap(a,start,strength){
    const w=(380+1960*random())*Math.PI*2/hz,decay=.987+.009*random()
    for(let j=0;j<1400&&j+start<a.length;j++,strength*=decay){
      a[start+j]+=strength*(Math.sin(w*j)*.58+random()-.5)*Math.min(1,j/4)
    }
  }
  clip('rHearth',4.87,true,(a,n)=>{
    let rumble=0,low=0,hiss=0,flutter=0
    for(let i=0;i<n;i++){
      const noise=random()-.5
      hiss+=.42*(noise-hiss);low+=.068*(hiss-low);rumble+=.018*(low-rumble)
      flutter+=.001*(random()-.5-flutter)
      a[i]=(1.6*(low-rumble)+.14*(hiss-low))*(1+34*flutter)
    }
    for(let j=0;j<196;j++)snap(a,Math.floor(random()*n),.025+.19*random()**3)
  })
  for(let j=0;j<3;j++)clip('rEmber'+j,.36,false,a=>{
    snap(a,133,.51)
    for(let i=0;i<3+j;i++)snap(a,212+Math.floor(random()**2*6000),random()*.31)
  })
  // Simmer on the induction hob. Tiny steam bubbles chirp upward as they
  // release, against the continuous diffuse hiss of the heated pan.
  clip('rSimmer',2.39,true,(a,n)=>{
    let mid=0,low=0
    for(let i=0;i<n;i++){
      mid+=.47*(random()-.5-mid);low+=.14*(mid-low)
      a[i]=.39*(mid-low)+.017*Math.sin(i*.0342)
    }
    for(let j=0;j<460;j++){
      const start=Math.floor(random()*n),w=.09+random()*.71
      let amount=random()*.122
      for(let i=0;i<540&&start+i<n;i++,amount*=.988)
        a[start+i]+=amount*Math.sin(w*i*(1+.00085*i))*Math.min(1,i/22)
    }
  })
  clip('rChime',.107,false,(a,n)=>{
    for(let i=0;i<n;i++)a[i]=Math.sin(i*.299)*Math.min(1,i/155)*Math.exp(-i/307)
  })
}

const station={x:-4.81,y:1.97,z:29.22},pump={x:-6.52,y:18.5,z:23.05}
const turbines=[{x:7.58,y:23.25,z:23.4},{x:-5.45,y:23.25,z:25.9}]
const landing={x:0,y:.19,z:16.35}
const vents=[{x:4.6,y:5.15,z:30.3},{x:4.6,y:11.94,z:30.3},{x:4.6,y:15.89,z:30.3}]
const panes=[3.56,7.51,11.46,15.41].map((y,floor)=>[-1,1].map(side=>({
  x:4.58*side,y,z:19.43,side,key:floor+'_'+side
})))

export function refugeAudio({play,bed,k},ctx,sounds){
  const r=k.refuge
  if(!r)return {update(){},reset(){}}
  thermalBank(ctx,sounds)
  const firelight=k.lights?.find(l=>l.control==='fire')
  const hearth=r.targets?.find(a=>a.kind==='fire')?.pos??{x:-7.56,y:2.416,z:23.47}
  const hob=r.targets?.find(a=>a.kind==='cooker')?.pos??{x:7.72,y:2.767,z:21.45}
  const entry=k.doors?.find(d=>d.glass&&Math.abs(d.root.position.z-19.17)<.1)
  let heard=r.sound?.serial,emberAt=0
  let boil=+r.cooker,fan=0
  const reset=()=>{heard=r.sound?.serial;emberAt=0}
  function cue(p){
    const hit=(id,gain,rate=1,delay=0)=>play(id,p,{gain,rate,delay,range:8,priority:2})
    switch(p.kind){
      // The interactive sequence follows the hands and bedding instead
      // of the shelter's ordinary switch and chair effects.
      case 'consume':break
      case 'sleep':
        if(k.survival?.sleeping)break
        // fall through
      case 'sit':
        hit('dFabric1',.046,1.12);hit('dWood1',.039,.93,.14);break
      case 'fire':
        hit('dPanel2',.067,.85)
        if(r.fire)hit('rEmber1',.19,.84,.14)
        break
      case 'water':
        if(k.survival&&k.pov?.reach?.kind==='water'){
          if(k.pov.reach.item?.socket?.tap)hit('pClose',.032,1.18)
          break
        }
        hit('dCup2',.09);hit('wDrip3',.079,.86,.29);hit('wDrip6',.069,1.02,.42);break
      case 'medic':
        hit('dCabinet',.076);hit('dPaper1',.036,1.1,.24);break
      case 'pump':
        // The workshop pump awaits a battery. Only the rooftop filter runs.
        if(p.y<17.45){hit('dPanel2',.042,1.07);break}
        hit(r.pump?'pClose':'pOpen',.105)
        if(r.pump)hit('pStarter',.049,1.05,.09)
        break
      case 'station':case 'radio':case 'cooker':
        hit('pClose',.058,1.23);hit('rChime',.044,p.kind==='cooker'&&!r.cooker ? .72 : 1,.09);break
      default:hit(r.lights?'pClose':'pOpen',.101,.96+Math.random()*.09)
    }
  }
  function update({eye,now,t=now,dt,wind,rain,indoor,room,altitude}){
    if(r.sound&&heard!==r.sound.serial){heard=r.sound.serial;cue(r.sound)}
    if(eye.z<6||eye.z>45||Math.abs(eye.x)>21)return
    if(eye.y<13){
      if(r.fire){
        // Use the stove's actual flame envelope, independent of which
        // lights receive a GPU slot. Stronger draft brightens the hiss.
        const draw=Math.max(.72,Math.min(1.28,(firelight?.intensity??8.7)/8.7+.14*(wind-.5)))
        bed('hearth','rHearth',hearth,{gain:.102*draw,ref:2.7,range:14,priority:2,
          rate:.94+.06*draw,cutoff:2300+4600*draw})
        if(now>=emberAt&&(eye.x-hearth.x)**2+(eye.y-hearth.y)**2+(eye.z-hearth.z)**2<196){
          play('rEmber'+Math.floor(Math.random()*3),hearth,
            {gain:(.095+.082*Math.random())*draw,ref:2.7,range:14,rate:.7+.47*Math.random()})
          emberAt=now+.25+Math.random()**2*2.31
        }
      }
      // Heat and fan speed settle over several seconds. The two live
      // camera feeds draw more power than the chart or house readout.
      boil+=(+r.cooker-boil)*(1-Math.exp(-dt*.46))
      if(r.cooker)bed('hob','rSimmer',hob,{gain:.012+.041*boil,ref:1.4,range:7,
        cutoff:2300+4600*boil,rate:.91+.09*boil})
      const video=r.feed===2||r.feed===3
      fan+=((video?1:0)-fan)*(1-Math.exp(-dt*.37))
      bed('terminal','pFan',station,{gain:.03+.009*fan,ref:1.58,range:8,rate:.989+.073*fan,cutoff:3600+900*fan})
      const crest=k.waterField?.levelAt?.(landing.x,landing.z,t,wind)??0
      const aperture=room==='hall'?(entry?.t??0):1
      bed('landing','wPier',landing,{gain:(.044+.035*wind)*Math.max(.7,Math.min(1.3,1+7*crest)),
        ref:4.4,range:19,cutoff:1250+3300*aperture})
    }
    if(eye.y>7){
      if(r.pump)bed('cistern','pPump',pump,{gain:.053,rate:.961,ref:2.06,range:11})
      for(let j=0;j<2;j++)bed('rotor'+j,'pFan',turbines[j],{gain:.061*wind,ref:3.8,range:12,
        rate:.62+wind*.38+.053*j,cutoff:2480})
    }
    if(room!=='hall'&&room!=='quarters'&&room!=='headhouse')return
    const floor=eye.y<5.6?0:eye.y<9.55?1:eye.y<13.5?2:3
    const vent=vents[Math.max(0,floor-1)]
    bed('airway'+floor,'pAir',vent,{gain:.037,ref:3.19,range:14,cutoff:3470})
    if(r.lights)bed('ballast'+floor,'pBallast',vent,{gain:.022,ref:1.78,range:8,cutoff:2180})
    // Two windows radiate into the room. Never drag a source across the
    // player's head when crossing the centre of the hall.
    if(room==='headhouse')return
    for(const pane of panes[floor]){
      const {side,key}=pane
      // A gust sweeps the façade. Draft and rain strike the same pane
      // together, but reach opposite ends of the hall at different times.
      const phase=(k.weather?.shear??t)-pane.x*.16
      const pressure=wind*(1+.14*Math.sin(phase*.87)+.08*Math.sin(phase*1.71))
      bed('draft'+key,'aWind',pane,{gain:(.013+.058*pressure)*indoor*(1+.42*altitude),
        ref:3.2,range:14,rate:1.06+.07*side+.12*pressure,cutoff:1370+1380*pressure})
      if(rain>.018)bed('glass'+key,'sGlass',pane,{gain:(.062+.028*pressure)*rain,rate:.98+.03*side,ref:3.1,range:12,cutoff:6760})
    }
  }
  return {update,reset}
}
