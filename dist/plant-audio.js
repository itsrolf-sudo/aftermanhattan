// Edited field recordings. See PLANT.txt for sources. Times are [offset, length] in seconds.
export const plantBank={url:'audio/plant.mp3',
  loops:['pChiller','pFridge','pAir','pFan','pBallast','pPump','pEngine'],clips:{
  pChiller:[0.083991, 7.976327],
  pFridge:[8.144308, 6.797211],
  pAir:[15.02551, 8.540907],
  pFan:[23.650408, 7.217778],
  pBallast:[30.952177, 4.150862],
  pStarter:[35.187029, 1.48],
  pClose:[36.75102, 0.63],
  pOpen:[37.465011, 0.685011],
  pPump:[38.234014, 6.24839],
  pEngine:[44.566395, 8.456848]
}}

// The four spinning condensers are live objects. All others in the district
// have stationary blades, including the whole block beyond the crossing.
export function plantAudio({play,bed,k}){
  const machines=[], faults=[], nearby=[]
  const point=(x,y,z)=>({x,y,z})
  const between=(lo,hi)=>lo+(hi-lo)*Math.random()
  const limit=v=>Math.min(1,Math.max(0,v))
  function source(id,pos,gain,rate,range,ref,cutoff){
    const m={id,pos,handle:'p'+machines.length,gain,rate,range,ref,cutoff,
      phase:between(0,Math.PI*2),speed:between(.09,.28),score:0,selected:false}
    machines.push(m)
    return m
  }

  // Compressors on separate thermostats. Relays click at the dry control
  // panel, while the pump case resonates below the planking.
  function cycle(id,pos,gain,rate,range,on,off,control=pos){
    const pump=id==='pPump'
    const motor=source(id,pos,gain,rate,range,pump?2:1.7,pump?2150:4300)
    motor.timer={on,off,control,running:true,remaining:between(.35*on,on),level:1}
    return motor
  }
  function ballast(pos,gain,rate=1,range=5){
    return source('pBallast',pos,gain,rate,range,1.23,2200)
  }
  function starter(pos){
    faults.push({pos,wait:between(6,18)})
  }

  // Grilles and suspended fixtures in interior.js. Keep the two dead
  // fluorescents silent apart from intermittent failed starts.
  const cooler=cycle('pChiller',point(-11.517,1.15,-7.11),.055,1,10,74,23)
  const header=ballast(point(-10.531,3.768,-6.647),.021)
  const shopDoor=k.doors?.find(({glass,root:{position:p}})=>glass&&p.x<0&&p.z<0&&p.z> -12)
  let heat=.5
  ballast(point(-14.153,4.013,-9.574),.025,.996)
  starter(point(-16.283,4.013,-3.167))

  cycle('pFridge',point(11.953,1.15,-13.15),.052,.987,9,59,21)
  cycle('pChiller',point(19.814,1.15,-21.469),.047,.963,8,85,31)
  ballast(point(16.283,4.013,-20.833),.025,1.004)
  ballast(point(11.142,4.013,-17.539),.017,.998)
  starter(point(14.153,4.013,-14.426))

  cycle('pFridge',point(-19.612,1.17,-18.605),.041,1.014,7,55,44)
  ballast(point(-17.359,3.9,-13.324),.012,.993,3.8)

  const landing=point(-7.309,1.897,1.973),east=point(7.623,1.897,-12.15)
  ballast(landing,.018,1.003,4.8)
  ballast(east,.015,.995,4.2)
  ballast(point(-7.62,1.897,-24.99),.019,1.001,4.7)
  cycle('pPump',point(landing.x,.46,landing.z),.039,1,9,28,47,landing)
  cycle('pPump',point(east.x,.46,east.z),.045,.923,8,36,61,east)

  // The five-blade sweep modulates airflow without pitching up the motor
  // as the wind catches the blades. Match rotors to their condenser bases
  // so unrelated instanced props cannot start sounding like machinery.
  const condensers=k.walls.filter(w=>w.y>14&&Math.abs(w.dx-.64)<.001&&Math.abs(w.dz-.82)<.001)
  for(const fan of k.scene.children){
    if(!fan.isInstancedMesh||fan.count!==5||fan.position.y<14)continue
    if(!condensers.some(c=>fan.position.distanceToSquared(c)<.4))continue
    const rattle=fan.position.z< -12
    const m=source(rattle?'pFan':'pAir',fan.position,rattle ? .046 : .052,
      fan.position.x<0 ? .978 : 1.026,11,2.15,rattle?4300:5000)
    m.fan=fan
  }
  // Only three camps have running generators. Two survive on solar alone.
  source('pEngine',point(-11.456,17.95,11.377),.059,.98,13,2.4,3600)
  source('pEngine',point(14.124,17.949,-7.037),.054,1.033,12,2.1,4100)
  source('pEngine',point(-14.126,21.01,-29.93),.063,.951,14,2.4,3600)
  // The solar inverter and 48 V supply for the strings above the bodega.
  ballast(point(-13.276,16.17,-11.427),.022,1.006,5)
  ballast(point(-10.717,15.656,-5.409),.015,.999,3.5)

  cycle('pChiller',point(16.77,1.19,-60.82),.044,.962,8,48,18)
  ballast(point(19.04,4.04,-56),.015,1.006,4)

  function advance(m,dt,distance){
    const c=m.timer
    // Sun on the bodega windows and an open storefront warm the cabinet
    // slowly. Higher loads extend the run and shorten the rest interval.
    const demand=m===cooler?(heat-.5)*.46:0
    c.remaining-=dt*(c.running?1-demand:1+demand)
    if(c.remaining<=0){
      c.running=!c.running
      c.remaining=(c.running?c.on:c.off)*between(.72,1.29)
      if(distance<m.range)play(c.running?'pClose':'pOpen',c.control,{
        gain:between(.069,.098),rate:between(.91,1.07),ref:2,range:m.range})
    }
    c.level=limit(c.level+dt*(c.running?1.22:-.68))
    return c.level
  }

  function update({eye,t,dt,wind}){
    const sun=(k.weather?.daylight??.5)*(1-.82*(k.weather?.cloud??0))
    heat+=(limit(.68*sun+.32*(shopDoor?.t??0))-heat)*(1-Math.exp(-dt/12))
    for(const s of faults){
      if(eye.distanceToSquared(s.pos)>49)continue
      if((s.wait-=dt)>0)continue
      play('pStarter',s.pos,{gain:between(.035,.053),rate:between(.977,1.026),range:7,ref:1.65})
      s.wait=between(21,64)
    }
    nearby.length=0
    for(const m of machines){
      const d=eye.distanceTo(m.pos)
      const drive=m.timer?advance(m,dt,d):1
      if(d>=m.range||drive<=0){m.selected=false;continue}
      const wave=m.phase+t*m.speed
      const load=Math.sin(wave)*.67+Math.sin(wave*1.72)*.33
      const variation=m.id==='pEngine' ? .012 : m.fan ? .006 : .0016
      const air=m.fan?1+.044*Math.sin(5*m.fan.rotation.y)+.095*wind:1
      m.volume=m.gain*drive*air*(1+.095*load)
      m.pitch=m.rate*(1-variation*load-.089*(1-drive))
      m.filter=m.cutoff
      if(m===cooler){
        // The long toe grille faces +Z. The low compressor note travels
        // around the case, but the fan hiss drops off behind the cabinet.
        const front=limit(.5+.72*(eye.z-m.pos.z)/Math.max(d,.25))
        m.filter=(1040+3260*front)*(.54+.46*drive)
        m.volume*=(.73+.27*front)*(.93+.14*heat)
        if(!m.timer.running)m.pitch*=.87+.13*drive
      }else if(m===header&&cooler.timer.running){
        // A brief dip on the shared circuit while the compressor starts.
        m.volume*=.68+.32*cooler.timer.level
      }
      // Favour audible loops over new, similarly quiet ones at range edges.
      m.score=m.volume*Math.min(1,m.ref/d)*(1-d/m.range)*(m.selected?1.27:1)
      nearby.push(m)
    }
    if(nearby.length>4)nearby.sort((a,b)=>b.score-a.score)
    for(let i=0;i<nearby.length;i++){
      const m=nearby[i]
      m.selected=i<4
      if(m.selected)bed(m.handle,m.id,m.pos,{gain:m.volume,rate:m.pitch,range:m.range,ref:m.ref,cutoff:m.filter})
    }
  }
  return {update}
}
