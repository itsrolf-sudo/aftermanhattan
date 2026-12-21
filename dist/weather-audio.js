import {bound,ease} from './acoustics.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function weatherAudio({play,bed,k}){
  const shelters=k.audioShelters||[],fronts=k.doors.filter(d=>d.glass)
  const vents=fronts.map(d=>{
    const p=d.root.position
    // Orchard House faces down the canal at right angles to the shops.
    return p.z>18?{d,x:p.x+Math.cos(d.angle)*d.w*.5,y:p.y+1.49,z:p.z-.16}:
      {d,x:p.x-Math.sign(p.x)*.16,y:p.y+1.49,z:p.z-Math.sin(d.angle)*d.w*.5}
  })
  const leaks={
    bodega:{x:-16.93,y:3.96,z:-4.12},deli:{x:17.12,y:4.06,z:-19.99},
    cafe:{x:18.87,y:4.02,z:-52.82},apartment:{x:-18.61,y:3.92,z:-14.37}
  }
  let leakAt=0
  let drip=0,heard=0
  function update(frame){
    const {eye,t,dt,wind,indoor,altitude,exposure}=frame
    const side=eye.x<0?-1:1,z=clamp(eye.z,-82,10)
    const gust=bound(wind+.067*Math.sin(t*.842+eye.z*.21))
    const force=(.41+.89*gust)*exposure
    const above={x:eye.x+2.84,y:eye.y+1.15,z:eye.z-4.23}
    bed('atmosphere','aAir',null,{gain:.018+.065*force,priority:2,cutoff:14700-12300*indoor})
    bed('upwind','aWind',above,{ref:5.28,range:14,rate:.811+.203*wind+.039*altitude,
      gain:(.061+.05*altitude)*force,cutoff:2190+gust*6230,priority:1})
    if(indoor>.01||(Math.abs(eye.x)>6||eye.z>10)&&eye.y<5){
      for(const v of vents){
        if(Math.abs(eye.z-v.z)>9||Math.abs(eye.x-v.x)>10)continue
        const aperture=.126+.874*v.d.t
        bed('seam'+v.z,'aWind',v,{gain:(.025+.039*wind)*aperture,ref:2.6,range:10,
          rate:1.19+gust*.094,cutoff:1140+6750*aperture})
      }
    }
    let tarp,nearest=14
    for(const s of shelters){
      const d=Math.hypot(s.x-eye.x,s.y-eye.y,s.z-eye.z)
      if(d<nearest){nearest=d;tarp=s}
    }
    const greenhouse=tarp&&tarp.y>19&&tarp.z>21.45&&tarp.z<26.85&&Math.abs(tarp.x-1.1)<1
    const covered=tarp&&eye.y<tarp.y&&Math.abs(tarp.x-eye.x)<tarp.dx&&Math.abs(tarp.z-eye.z)<tarp.dz
    if(tarp){
      const leaf={x:tarp.x-tarp.dx*.86*side,y:tarp.y-.63,z:tarp.z+tarp.dz*.78}
      bed('vines','aLeaves',leaf,{ref:2.1,range:12,gain:(.011+.052*gust*gust)*(.68+altitude),
        rate:.76+.26*gust,cutoff:8700})
    }
    // The renderer drives the pressure front even if the audio context is
    // suspended. Never fire an overdue crack on resuming or changing view.
    const {rain,runoff,age,strike,bolt}=k.weather
    frame.rain=rain
    if(strike!==heard){
      heard=strike
      if(age<.19){
        const point={x:bolt.x,y:54,z:bolt.z}
        const distance=Math.hypot(eye.x-point.x,eye.y-point.y,eye.z-point.z)
        const sharp=distance<280
        play(sharp?'aThunder2':'aThunder',point,{
          sky:true,priority:2,ref:232,range:1080,gain:sharp?.25:.295,
          rate:.88+.132*Math.random(),cutoff:sharp?6800:3400,elapsed:age
        })
      }
    }
    if(rain>.018){
      const level=rain*(.31+.88*exposure)
      bed('rain','aRain',null,{gain:.104*level,rate:.88+.135*rain,cutoff:15100-indoor*12920})
      if(tarp)bed('canopy',greenhouse?'sGlass':'sTarp',tarp,{ref:2.6,range:10,gain:.103*rain,rate:.92+wind*.12})
      // The headhouse and upper rooms are dry. The shelter layer owns the
      // rain on their glazing; don't attach an outdoor puddle to the listener.
      if(eye.y<9){
        const x=clamp(eye.x,-6.1,6.1)
        bed('rainfall','sPond',{x,y:.03,z:z-1.15},{gain:.085*rain,range:15,ref:4.8})
        const dock=Math.abs(eye.x)<6&&z>2.59
        bed('deck','sDeck',{x:dock?eye.x:side*8.41,y:.89,z:dock?4.38:z-.88},
          {ref:2.1,range:11,gain:.091*rain,rate:.876+wind*.11})
        bed('rainPane','sGlass',{x:side*9.968,y:2.64,z:z+1.07},{gain:.072*rain,ref:2.45,range:11})
      }else if(!frame.room&&!covered){
        bed('membrane','sPaving',{x:eye.x-1.36,y:frame.feet.y+.12,z:eye.z+1.23},
          {ref:2.5,range:9,gain:.087*level})
      }
      bed('rail','sMetal',{x:side*9.12,y:Math.max(4.7,frame.feet.y+.87),z:z-1.98},
        {ref:1.88,range:10,gain:.065*rain})
    }
    if(leaks[frame.room]&&t>=leakAt){
      const p=leaks[frame.room]
      const take=()=>1+Math.floor(Math.random()*8)
      play('wDrip'+take(),p,{gain:.057,ref:2.1,range:10,rate:.78+.24*Math.random()})
      if(Math.random()<.36+runoff*.51){
        play('wDrip'+take(),{...p,y:1.09},{gain:.037,ref:2,range:10,delay:.744,rate:.95+Math.random()*.27})
      }
      leakAt=t+(3.42+Math.random()*8.95)/(1+runoff*2.3)
    }
    if(tarp&&runoff>.079&&t>drip){
      const p={x:tarp.x-side*tarp.dx,y:tarp.y-.16,z:tarp.z+.63*tarp.dz}
      play('wDrip'+(1+Math.floor(Math.random()*8)),p,{gain:.052*runoff,range:10,rate:.82+Math.random()*.36})
      drip=t+(.24+Math.random()*1.51)/runoff
    }
  }
  return {update}
}
