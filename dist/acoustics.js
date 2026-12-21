// Distances and shell dimensions are those of the walkable district (metres).
export const bound=x=>Math.max(0,Math.min(1,x))
export const ease=(lo,hi,x)=>{const t=bound((x-lo)/(hi-lo));return t*t*(3-2*t)}
export const glide=(p,v,now,tau=.06)=>p.setTargetAtTime(v,now,tau)
export function roomAt(p){
  if(p.z>19.17&&p.z<31.84&&Math.abs(p.x)<8.54&&p.y>1.53){
    if(p.y<17.45)return p.y<9.55?'hall':'quarters'
    if(p.y<20.45&&p.x>5&&p.x<8&&p.z>25.5&&p.z<31.6)return 'headhouse'
  }
  if(p.y<.75||p.y>=4.92||Math.abs(p.x)<10||Math.abs(p.x)>21)return ''
  if(p.x>0&&p.z>=-62&&p.z< -50)return 'cafe'
  if(p.x<0&&p.z<0&&p.z>=-12)return 'bodega'
  if(p.z>=-24&&p.z< -12)return p.x<0?'apartment':'deli'
  return ''
}
// Ray interval against a box. Skip the mounting surface and the listener's
// own floor. A ray never travels farther than the sound's audibility range.
function intersects(a,b,x,y,z,w,h,d){
  let lo=.003,hi=.992
  for(let i=0;i<3;i++){
    const v=i===0?a.x:i===1?a.y:a.z
    const dv=(i===0?b.x:i===1?b.y:b.z)-v
    const c=(i===0?x:i===1?y:z)-v,r=i===0?w:i===1?h:d
    if(Math.abs(dv)<1e-6){if(Math.abs(c)>r)return false;continue}
    const u=(c-r)/dv,t=(c+r)/dv
    lo=Math.max(lo,Math.min(u,t));hi=Math.min(hi,Math.max(u,t))
    if(lo>hi)return false
  }
  return lo<hi
}
// Index room partitions, roof slabs, dock decks, windbreaks and large props.
// Columns and railings occupy too little of an acoustic path to be blockers.
export function architecture(k){
  const boxes=[]
  for(const w of k.walls){
    const wide=Math.max(w.dx,w.dz)*2,thick=Math.min(w.dx,w.dz)*2
    if(wide<.72||w.dy<.29&&wide<2.9)continue
    let loss=.2
    if(wide>5&&w.dy>3)loss=1.7
    else if(wide>4&&thick>1)loss=1.12
    else if(Math.abs(Math.abs(w.x)-10)<.18&&Math.abs(w.y-2.8)<.44)loss=.38
    else if(w.dy>1.1)loss=thick<.16?.63:1.07
    else if(w.y>12&&w.dy>1)loss=.29
    boxes.push({...w,loss})
  }
  for(const f of k.floors){
    if(f.dx*f.dz<.48||f.type==='metal')continue
    const loss=f.type==='roof'||f.type==='tile'?.94:f.type==='wood'?.33:.49
    boxes.push({...f,y:f.y-.066,dy:.059,loss})
  }
  // Interior doors pivot around the hinge. Test the moving leaf in its
  // horizontal local frame, rather than treating the whole shop as sealed.
  function obstruction(a,b){
    const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z)
    const y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y)
    let loss=0
    for(const w of boxes){
      if(x1<w.x-w.dx||x0>w.x+w.dx||z1<w.z-w.dz||z0>w.z+w.dz||y1<w.y-w.dy||y0>w.y+w.dy)continue
      if(Math.abs(b.x-w.x)<w.dx+.036&&Math.abs(b.y-w.y)<w.dy+.036&&Math.abs(b.z-w.z)<w.dz+.036&&w.loss<1.3)continue
      if(intersects(a,b,w.x,w.y,w.z,w.dx,w.dy,w.dz))loss+=w.loss
      if(loss>=2.8)return 2.8
    }
    for(const d of k.doors){
      const p=d.root.position,o=d.root.rotation.y
      if(y0>p.y+d.h||y1<p.y||x0>p.x+d.w||x1<p.x-d.w||z0>p.z+d.w||z1<p.z-d.w)continue
      const s=Math.sin(o),c=Math.cos(o)
      const local=v=>({x:(v.x-p.x)*c-(v.z-p.z)*s,y:v.y-p.y,z:(v.x-p.x)*s+(v.z-p.z)*c})
      if(intersects(local(a),local(b),d.w*.5,d.h*.5,0,d.w*.5,d.h*.5,.039))loss+=d.glass?.89:1.15
    }
    return Math.min(loss,2.8)
  }
  function exposure(eye,altitude,indoor){
    let shelter=1
    for(const s of k.audioShelters||[]){
      const x=Math.abs(eye.x-s.x),z=Math.abs(eye.z-s.z)
      if(eye.y<s.y&&eye.y>s.y-3.9&&x<s.dx+.75&&z<s.dz+.75)
        shelter=Math.min(shelter,.42+.58*ease(-.48,.75,Math.max(x-s.dx,z-s.dz)))
    }
    const loss=obstruction(eye,{x:eye.x+3.6,y:eye.y+.45,z:eye.z-5.2})
    return (.63+.37*altitude)*shelter*(1-.83*indoor)*(.46+.54*Math.exp(-1.55*loss))
  }
  return {obstruction,exposure}
}

export function gain(ctx,to,value=1){
  const node=ctx.createGain();node.gain.value=value;node.connect(to);return node
}
export function filter(ctx,to,type,hz){
  const f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=hz;f.Q.value=-1;f.connect(to)
  return f
}
// Diffusion IR. The discrete early returns below are separate from this tail.
// Normalize channel energy explicitly to avoid browser-dependent IR gain.
function tail(ctx,seconds,decay,delay,colour){
  const n=Math.ceil(seconds*ctx.sampleRate),b=ctx.createBuffer(2,n,ctx.sampleRate)
  let seed=9701
  for(let ch=0;ch<2;ch++){
    const a=b.getChannelData(ch)
    let e=0,y=0
    for(let i=Math.ceil(delay*ctx.sampleRate);i<n;i++){
      const t=i/ctx.sampleRate-delay
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      y+=(seed/2147483648-1-y)*colour
      a[i]=y*Math.exp(-6.91*t/decay)*bound(t*100)
      e+=a[i]*a[i]
    }
    const scale=1/Math.sqrt(e)
    for(let i=0;i<n;i++)a[i]*=scale
  }
  return b
}
const finishes={
  // width, length of uninterrupted run, height, average absorption, tone
  // Optional sixth field is the world-space left edge of a freestanding room.
  hall:[17.08,12.67,7.62,.37,4790,-8.54],quarters:[17.08,12.67,3.73,.48,3220,-8.54],
  headhouse:[3,6.1,2.81,.19,5620,5],
  bodega:[11.5,8.2,3.8,.36,4200],deli:[11.5,9.2,3.8,.275,5950],
  cafe:[11.46,7.26,3.8,.34,4770],apartment:[5.9,6,3.51,.44,2880]
}
export function reflections(ctx,output){
  const wet=ctx.createGain()
  const outside=gain(ctx,output,.12),inside=gain(ctx,output,0)
  const street=ctx.createConvolver(),room=ctx.createConvolver()
  const ir=new Map()
  street.normalize=room.normalize=false
  street.buffer=tail(ctx,1.48,1.64,.043,.38)
  wet.connect(street);street.connect(outside)
  const roomEQ=filter(ctx,inside,'lowpass',4500)
  wet.connect(room);room.connect(roomEQ)
  let last=''
  function select(name){
    if(!name||last===name)return
    const [w,d,h,abs,hz]=finishes[name]
    const rt=.161*w*d*h/(abs*2*(w*d+w*h+h*d))
    if(!ir.has(name))ir.set(name,tail(ctx,rt+.08,rt,.011,.68))
    room.buffer=ir.get(name);roomEQ.frequency.value=hz;last=name
  }
  select('bodega')
  const taps=[-.72,.69,.06].map(pan=>{
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(output)
    const f=filter(ctx,p,'lowpass',5200),level=gain(ctx,f,0),delay=ctx.createDelay(.175)
    wet.connect(delay);delay.connect(level)
    return {delay,level,f}
  })
  function update(frame){
    const {now,eye,altitude,indoor,room,submerged}=frame
    select(room)
    const width=finishes[last][0],air=1-indoor
    const hard=1-finishes[last][3],street=air*(1-.75*altitude)
    const amount=1-.85*submerged
    glide(outside.gain,.172*street*amount,now,.31)
    glide(inside.gain,.34*hard*indoor*amount,now,.22)
    const edge=finishes[last][5]
    const r=Math.max(.8,Math.min(width-.8,edge==null?Math.abs(eye.x)-10:eye.x-edge))
    for(let i=0;i<3;i++){
      const {delay,level,f}=taps[i]
      const d=i===2?Math.abs(eye.y):Math.abs(eye.x+(i?-10:10))
      const span=i===2?finishes[last][2]:i?r:width-r
      // Metres to a reflector and back at 343 m/s. A longer path loses treble.
      const seconds=Math.min(.167,.005+2*(air*d+indoor*span)/343)
      const gain=i===2?.104*street:.15*street/(1+.04*d)+.123*indoor*hard
      glide(level.gain,gain*amount,now,.165)
      glide(delay.delayTime,seconds,now,.26)
      glide(f.frequency,(i===2?3600:6750)/(1+d*.052),now,.22)
    }
  }
  return {wet,update}
}
