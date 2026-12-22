// World-space ladder contacts. End points are the standing and swimming
// marks in access.js, facade.js and docks.js, not the plane of the rungs.
import {Vector3, MathUtils} from 'three'

const {clamp,smoothstep,lerp}=MathUtils
const pair=()=>[new Vector3(),new Vector3()]
export function mount(l,down,start,yaw,pitch){
  const swim=l.a.y===0,fire=l.b.y===5.28
  const low=l.a.clone(),top=l.b.clone()
  if(swim)low.y=-1.27
  const front=top.clone().sub(low).setY(0).normalize(),right=new Vector3(-front.z,0,front.x)
  const depth=swim?.324:fire?.45:.39
  const center=low.clone().addScaledVector(front,depth).setY(top.y)
  const height=top.y-low.y
  const spacing=swim?.286:fire?.302:height/Math.round(height/.286)
  const datum=swim?.06:fire?1.287:low.y-.021
  const first=swim?-4:fire?0:1,last=swim?3:fire?13:Math.round(height/spacing)
  const yawError=Math.atan2(-front.x,-front.z)-yaw
  const angle=Math.atan2(Math.sin(yawError),Math.cos(yawError))
  const approach=Math.max(.37+start.distanceTo(down?top:low)*.56,.31+.17*Math.abs(angle))
  const vertical=.13+height/(swim?1.34:fire?1.42:1.18)*(down?1.06:1)
  const distance=Math.hypot(low.x-top.x,low.z-top.z)
  const transfer=.24+distance*.335
  return {front,right,center,hands:pair(),boots:pair(),blend:0,swim,fire,down,depth,
    start:start.clone(),low,top,height,spacing,datum,first,last,approach,vertical,transfer,
    time:0,duration:approach+vertical+transfer,angle,lip:depth/distance,
    tilt:(down?-.67:.10)-pitch,turn:0,step:null,lean:0,duck:0,sway:0}
}

// On each side, a planted grip lasts through the opposite side's swing.
// Using the actual height as the clock keeps contacts locked even through
// the ease into and out of the climb and for reverse traversal.
function level(a,n,hand){
  // The trailing boot pushes off from the boards before it reaches rung one.
  if(!hand&&n<a.first&&!a.swim)return a.low.y
  if(hand&&n>a.last)return Math.min(a.top.y+(a.swim?.602:.932),a.datum+n*a.spacing)
  const sole=hand?0:a.swim?.025:a.fire?.027:.022
  return a.datum+clamp(n,a.first,a.last)*a.spacing+sole
}
function grip(a,i,hand,phase){
  const side=i*2-1,target=(hand?a.hands:a.boots)[i]
  const u=phase+(hand?4.77:0)
  const j=2*Math.floor((u-i)/2)+i
  // A short acceleration, steady reach, and deceleration. Keep one
  // palm fully planted even during the change of supporting shoulders.
  const t=hand?trapezoid(clamp((u-j-.565)/.87,0,1),.213):smoothstep(u-j,.49,1.51)
  const rail=a.swim?.292:a.fire?.345:.365
  const change=hand?lerp(+(j>a.last),+(j+2>a.last),t):0
  const from=level(a,j,hand),to=level(a,j+2,hand)
  const heel=!hand&&!a.swim?.155*lerp(+(j<a.first),+(j+2<a.first),t):0
  if(hand){
    // Unload the thumb first. Withdraw before crossing the rung plane and
    // retain clearance until the pads reach the other side of the next bar.
    // Use the same rise clock for the reverse reach on descent.
    const travel=a.down?2-(u-j):u-j
    const moving=from!==to
    target.free=moving?smoothstep(travel,.50,.659)*(1-smoothstep(travel,1.341,1.5)):0
    target.load=smoothstep(travel,.02,.214)*(1-smoothstep(travel,.246,.431))
    target.release=moving?smoothstep(travel,.544,.829)*(1-smoothstep(travel,1.171,1.456)):0
    target.swing=moving?t:0
  }else target.release=from===to||t===1?0:Math.sin(t*Math.PI)
  target.rail=change
  target.copy(a.center)
    .addScaledVector(a.right,side*(hand?lerp(a.halfSpan??(a.swim?.183:.225),rail,change):.122))
    .addScaledVector(a.front,-heel-target.release*(hand?.092:.132))
  if(hand){
    // Clear the side stile on the last diagonal reach. Keep the palm
    // clear of the front edge before rotating onto the upright.
    const diagonal=change*(1-change)
    target.addScaledVector(a.right,side*(.014+.031*change)*target.release)
    target.addScaledVector(a.front,-.114*diagonal*target.release)
  }
  target.y=lerp(from,to,t)+(hand?0:target.release*.061)
}

function trapezoid(t,ramp){
  // Integrate a linear acceleration, cruise, then reverse the acceleration.
  const d=Math.min(t,1-t)
  const f=(d<ramp?d*d/(2*ramp):d-.5*ramp)/(1-ramp)
  return t<.5?f:1-f
}
export function advance(a,feet,dt,snd,contact){
  a.time=Math.min(a.duration,a.time+dt)
  const {down,approach,transfer,vertical,top,low}=a
  const elapsed=a.time-approach
  // A descent retraces the curve and foot placements of an ascent.
  const clock=down?vertical+transfer-elapsed:elapsed
  const t=trapezoid(clamp(clock/vertical,0,1),.13/vertical)
  const r=smoothstep(clock,vertical,vertical+transfer)
  const align=smoothstep(a.time,0,approach)
  feet.lerpVectors(a.start,down?top:low,align)
  if(elapsed>=0){
    feet.lerpVectors(low,top,r)
    const rise=a.height*t
    // Small impulses at each pull. The envelope preserves exact endpoints.
    feet.y=low.y+rise-.014*Math.sin(2*Math.PI*rise/a.spacing)*smoothstep(rise,0,.25)*smoothstep(a.height-rise,0,.25)
    if(clock>=vertical)feet.y=top.y
  }
  const phase=(feet.y+.12-a.datum)/a.spacing
  // Enter the hold on opposite halves of the same forward/reverse cycle.
  const step=down?Math.ceil(phase-.49):Math.floor(phase+.49)
  if(a.step!==null&&a.step!==step&&step>=a.first&&step<=a.last){
    const details=contact()
    details.feet.copy(a.center).setY(level(a,step,false))
    snd.step('metal',{...details,ladder:true,down,wet:a.swim,rung:step})
  }
  if(elapsed>=0)a.step=step
  a.blend=(down?smoothstep(clock,0,.34):smoothstep(a.time,approach-.32,approach+.055))*
    (1-smoothstep(r,0,a.lip))
  // Weight reaches the upper rails before the leading boot clears the lip.
  const hold=(down?smoothstep(clock,0,.36):align)*(1-r)
  const crest=smoothstep(feet.y,top.y-.88,top.y)
  a.duck=hold*(.145+.31*crest)
  a.sway=hold*.026*Math.sin(Math.PI*phase)
  a.lean=hold*(.023+.013*Math.cos(Math.PI*phase*2))
  for(let i=0;i<2;i++){
    grip(a,i,true,phase)
    grip(a,i,false,phase)
  }
  return a.time>=a.duration
}
