import {MathUtils} from 'three'
const {clamp,smoothstep}=MathUtils
export const SURFACE=-1.27
// The root is always the standing-foot datum, including in prone swimming.
// As the swimmer pitches forward, the legs trail behind instead of hanging
// straight down. Both ends of the hull still move monotonically with depth.
const lower=y=>y+1.23*smoothstep(SURFACE-y,0,2.36)
const HEAD=1.91, BOTTOM=-6.73
function distance2(a,x,z){
  const dx=Math.max(0,Math.abs(x-a.x)-a.dx),dz=Math.max(0,Math.abs(z-a.z)-a.dz)
  return dx*dx+dz*dz
}

export function diver(k,feet,v,spatial,radius){
  const state=k.dive={depth:0,vertical:0,speed:0,swimming:false}
  // The vertical range matters here. A diver can pass underneath a sea
  // ladder, the landing stage and its pontoons, but never through a post.
  const solids=[...(k.diveSolids||[]),...k.walls.filter(a=>a.y-a.dy<.75)]
  for(const [x,z,r] of k.pilings||[])solids.push({x,y:-2.45,z,dx:r,dy:3.5,dz:r})
  for(const {a,b} of k.ladders)if(a.y===0){
    const scale=.324/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z))
    const x=(b.x-a.x)*scale,z=(b.z-a.z)*scale
    solids.push({ladder:true,x:a.x+x,y:.2,z:a.z+z,dx:Math.abs(z)+.032,dy:1.4,dz:Math.abs(x)+.032})
  }
  const ramps=k.ramps.filter(r=>Math.min(r.start.y,r.end.y)<.85)
  for(const r of ramps)if(r.launch){
    for(const sign of [-1,1]){
      solids.push({x:r.end.x,y:-1.588,z:r.end.z+sign*.56,dx:.153,dy:.145,dz:.127})
    }
    // A single moving hull spans the floats, the cross timbers and the
    // straps. The torso can't pass through the slot between the two tanks.
    const f=k.pontoon.platform
    solids.push({x:f.x,get y(){return f.y-.436},z:f.z,dx:.755,dy:.22,dz:1.43})
  }
  const channel=spatial(solids)
  function blocked(x,y,z){
    const head=y+HEAD,base=lower(y),vertical=feet.y!==y
    for(const a of channel(x,z)){
      if(head<=a.y-a.dy||base>=a.y+a.dy)continue
      const d=distance2(a,x,z)
      if(d>=radius*radius)continue
      // A wave can push the pontoon down onto a diver. Keep the retreat
      // direction available, including if the initial splash grazed a post.
      if(vertical){
        if(y>feet.y?feet.y+HEAD<=a.y:lower(feet.y)>=a.y)return true
      }else if(d<distance2(a,feet.x,feet.z))return true
    }
    for(const r of ramps){
      // At the waterline the existing wading controller handles the shoe.
      if(r.launch&&y===SURFACE&&feet.y===SURFACE)continue
      const dx=x-r.start.x,dz=z-r.start.z
      if(Math.abs(dx*r.dir.z-dz*r.dir.x)>r.width*.5+radius)continue
      const s=dx*r.dir.x+dz*r.dir.z
      if(s< -radius||s>r.len+radius)continue
      const slope=(r.end.y-r.start.y)/r.len
      const h=r.start.y+clamp(s,0,r.len)*slope
      const margin=Math.abs(slope)*radius
      if(base>=h+margin||head<=h-.245-margin)continue
      if(vertical){
        if(y>feet.y?feet.y+HEAD<=h:lower(feet.y)>=h)return true
      }else{
        // Sliding parallel to a moving ramp must remain possible when a
        // wave lowers the stringers into the small head-clearance margin.
        const a=feet.x-r.start.x,b=feet.z-r.start.z
        const old=a*r.dir.x+b*r.dir.z
        if(Math.abs(a*r.dir.z-b*r.dir.x)>r.width*.5+radius||old< -radius||old>r.len+radius)return true
        if(head>h+margin||(s-old)*slope<0)return true
      }
    }
    return false
  }
  function propel(dt,time,walk,side,yaw,pitch,sprint,down,up){
    const gap=SURFACE-feet.y,deep=smoothstep(gap,.28,.97)
    const vertical=+!!up-!!down
    const thrust=(1.36+deep*(sprint?.87:.21))*(1-.36*(k.survival?.fatigue||0))
    const norm=thrust/Math.max(1,Math.hypot(walk,side,vertical))
    // Free look while treading. Once immersed, pitch steers forward
    // strokes, unless independent ballast controls are being held.
    const lift=vertical?0:deep*Math.sin(pitch)
    const forward=walk*Math.sqrt(1-lift*lift)
    const sx=Math.sin(yaw),cx=Math.cos(yaw)
    // The recesses beneath the dock ladders are sheltered. Don't let
    // passive drift carry a vertical dive under the bottom rung.
    let flow=deep
    if(deep)for(const a of channel(feet.x,feet.z)){
      if(a.ladder)flow*=smoothstep(distance2(a,feet.x,feet.z),.16,1.32)
    }
    const dx=.053*flow*Math.sin(.44*time+.082*feet.z)
    const dz=.039*flow*Math.cos(.36*time-.16*feet.x)
    const drag=1-Math.exp(-dt*(5.2-deep*1.64))
    v.x+=(norm*(side*cx-forward*sx)+dx-v.x)*drag
    v.z+=(norm*(-side*sx-forward*cx)+dz-v.z)*drag
    // Slight positive buoyancy at depth, stronger near the surface. Ease
    // the last part of an ascent into the wave-following surface pose.
    const buoyancy=.037+.56*(1-smoothstep(gap,.48,1.13))
    const goal=vertical?vertical*norm*(up?1.18:1.05):walk*lift*norm+buoyancy
    const aboveBed=feet.y-BOTTOM
    const rate=(goal>0&&gap<.55)||(goal<0&&aboveBed<.55)?8.6:vertical?4.95:3.15
    const speed=clamp(goal,-4.3*aboveBed-.06,4.3*gap+.06)
    v.y+=(speed-v.y)*(1-Math.exp(-dt*rate))
  }
  function descend(dt){
    const x=feet.x,z=feet.z
    let y=clamp(feet.y+dt*v.y,BOTTOM,SURFACE)
    if(y===feet.y){v.y=0;return}
    if(blocked(x,y,z)){
      v.y=0
      return
    }
    feet.y=y
    if(y===SURFACE||y===BOTTOM)v.y=0
  }
  function sync(swim,immersion){
    state.swimming=swim
    state.depth=Math.max(0,immersion)
    state.vertical=swim?v.y:0
    state.speed=swim?Math.hypot(v.x,v.y,v.z):0
  }
  return {channel,blocked,propel,descend,sync}
}
