import * as T from 'three'
import {pressBed} from './pantry.js'

const {smoothstep,lerp}=T.MathUtils
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Keep the feet on the original supported surface. The moving eye is
// relative to the near edge of the lower bunk. Duck before crossing
// under the upper frame and only stand after clearing it on the way out.
export function sleepSequence(k,item,eye,lens){
  const s=k.survival,room=k.refuge
  const start=eye.clone(),p=item.pos,angle=item.yaw
  const out=new T.Vector3(-Math.sin(angle),0,-Math.cos(angle))
  const head=new T.Vector3(Math.cos(angle),0,-Math.sin(angle))
  const side=p.clone().addScaledVector(out,.57)
  side.y+=item.upper?.65:.78
  const sit=p.clone().addScaledVector(out,.184)
  sit.y+=.603
  if(item.upper){
    // Board the upper mattress through the gap beside the safety rail.
    side.addScaledVector(head,.67)
    sit.addScaledVector(head,.655)
  }
  const pillow=p.clone().addScaledVector(head,.72).addScaledVector(out,-.166)
  pillow.y+=.224
  const yaw=lens.yaw,pitch=lens.pitch,turn=wrap(angle+Math.PI/2-yaw)
  const hours=Math.min(8,Math.max(2,Math.ceil((100-s.energy)/12.5)))
  let elapsed=0
  s.sleeping=true

  function step(t){
    const approach=smoothstep(t,0,.82)*(1-smoothstep(t,6.91,7.7))
    const seated=smoothstep(t,.63,1.27)*(1-smoothstep(t,6.46,7.08))
    const rest=smoothstep(t,1.22,2.09)*(1-smoothstep(t,5.68,6.57))
    const orient=smoothstep(t,.2,1.32)*(1-smoothstep(t,6.38,7.58))
    s.bedWeight=.75*smoothstep(t,.45,1.18)*(1-smoothstep(t,6.58,7.62))+.25*rest
    pressBed(item,s.bedWeight)
    eye.lerpVectors(start,side,approach).lerp(sit,seated).lerp(pillow,rest)
    eye.y+=.052*Math.sin(rest*Math.PI)-s.bedWeight*.023
    if(item.upper&&approach<1){
      const pull=Math.sin(approach*Math.PI)
      eye.y-=pull*(.106+.021*Math.sin(approach*6*Math.PI))
      eye.addScaledVector(head,pull*.032*Math.sin(approach*3*Math.PI))
    }
    lens.yaw=yaw+turn*orient
    lens.pitch=lerp(lerp(pitch,-.75,orient),.46,rest)
    lens.roll=rest*.45*Math.min(1,lens.strength)
    lens.blur=lens.fov=0
    room.fade=s.sleep=smoothstep(t,1.87,2.77)*(1-smoothstep(t,4.85,5.92))
    // Advance the existing sky, rainfall, drainage and lighting clock
    // during closed eyes only. Never feed a multi-hour dt to physics.
    const next=hours*smoothstep(t,2.8,4.72)
    if(next>elapsed){
      if(!elapsed){
        if(k.weather)k.weather.timeMode=0
        room.wake?.()
      }
      const jump=next-elapsed
      k.weather?.advance?.(eye,t,jump*60,k.weather.wind)
      s.rest(jump)
      elapsed=next
    }
    if(t<7.7)return false
    s.finishRest()
    room.report?.('Rested '+hours+' hours · '+Math.round(s.energy)+'% energy')
    return true
  }
  function cancel(){
    pressBed(item,0)
    room.fade=s.bedWeight=s.sleep=0
    s.sleeping=false
    if(elapsed)s.save()
  }
  return {step,cancel}
}
