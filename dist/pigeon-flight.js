// Surveyed departure and approach splines. Each branch starts on the
// actual bearing surface and ends in open air between the two rows of
// facades, above the bulb strings but below the rooftop utility lines.
// Bearings follow the same +Z forward convention as the bird rig.
const {sin,cos,min,max,hypot,abs}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const end=a=>a[a.length-1]
const gap=(a,b)=>hypot(b.x-a.x,b.y-a.y,b.z-a.z)
const point=(x,y,z)=>({x,y,z})

function branch(p){
  const {x,y,z,yaw,group}=p
  const out=[]
  const add=(a,b,c)=>out.push(point(a,b,c))
  const forward=(reach,rise)=>add(x+reach*sin(yaw),y+rise,z+reach*cos(yaw))
  if(p.via){
    for(const v of p.via)add(...v)
  }else if(p.kind==='wire'){
    // Clear the shoulder of the cable with an upward jump before the
    // first full extension. Neighbouring sockets remain below the feet.
    forward(.79,.82)
    forward(2.75,2.04)
  }else if(y>14){
    // Drop out over the cornice and bank below the roof-height leads.
    forward(1.23,.32)
    forward(3.95,-.68)
  }else if(group==='pharmacy sign'){
    // Peel off toward the open side of the lower strand. The bulb
    // cable passes immediately across the ends of both projecting signs.
    add(x+1.01,y+.46,z+.12)
    add(x+3.75,y+1.82,z+1.09)
  }else if(y>=4){
    forward(1.03,group==='market canopy'?.23:.57)
    forward(3.52,1.48)
  }else if(group==='landing'){
    add(x+.26*sin(yaw),y+.94,z-1.26)
    add(1.2*x+1.74,3.84,-3.67)
  }else if(group==='receiver'||group==='cargo'){
    forward(1.42,.95)
    add(.68,4.32,group==='cargo'?3.1:z-.54)
  }else{
    // The boardwalks run under several diagonal wires. Stay low until
    // the opposite side of the catenary, or climb on the near side.
    forward(1.36,.76)
    const upper=group==='west pier'?z> -5.8:group==='west slip'?z> -26.4:false
    const offset=upper?1:-1
    add(x*.61,3.26,z+offset*1.77)
    add(x*.32,5.48,z+offset*4.9)
  }
  const b=end(out),a=out[out.length-2]||p
  const zExit=clamp(b.z+(b.z-a.z)*1.08,-98,10.65)
  if(y>14){
    add(b.x*.49,clamp(b.y-3.1,14,16.84),zExit)
    add(.18*b.x,12.35,zExit+(zExit>7?-2.2:0))
  }else{
    const upper=y>=4&&p.kind!=='wire'
    const rise=clamp(max(b.y+.74,8.38),8.38,13.34)
    add(upper?b.x*.36:clamp(b.x*.68,-3.7,3.7),rise,zExit)
  }
  return out
}

// Limit endpoint tangents to the shorter adjacent run. This keeps tight
// turns at the fire escapes local, without flattening the longer glides.
function knot(a,p,b){
  if(!a)return point(b.x-p.x,b.y-p.y,b.z-p.z)
  if(!b)return point(p.x-a.x,p.y-a.y,p.z-a.z)
  const l=max(.001,gap(a,p)),r=max(.001,gap(p,b))
  const d=min(l,r)*.78
  return point(d*((p.x-a.x)/l+(b.x-p.x)/r),d*((p.y-a.y)/l+(b.y-p.y)/r),d*((p.z-a.z)/l+(b.z-p.z)/r))
}
function spline(points){
  const knots=points.map((p,i)=>knot(points[i-1],p,points[i+1]))
  const samples=[{x:points[0].x,y:points[0].y,z:points[0].z,s:0}]
  let s=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=knots[i-1],r=knots[i]
    const n=max(6,Math.ceil(gap(a,b)*6))
    for(let j=1;j<=n;j++){
      const t=j/n,w=t*t*(3-2*t),u=t*(1-t)*(1-t),v=t*t*(t-1)
      const x=a.x+(b.x-a.x)*w+l.x*u+r.x*v
      const y=a.y+(b.y-a.y)*w+l.y*u+r.y*v
      const z=a.z+(b.z-a.z)*w+l.z*u+r.z*v
      const last=end(samples)
      const ds=hypot(x-last.x,y-last.y,z-last.z)
      if(ds>.00001)samples.push({x,y,z,s:s+=ds})
    }
  }
  return {samples,length:s}
}

export function flightPath(start,from,to,bias,turn,altitude){
  const out=branch(from),arrive=branch(to)
  const a=end(out),b=end(arrive)
  const middle=[]
  const range=abs(b.z-a.z)
  const add=(x,y,z)=>middle.push(point(x,y,z))
  const side=(a.x<0?1:-1)
  // A longer transfer follows the street. Short relocations first bank
  // around a block rather than making a U-turn over the landing spot.
  if(range>15){
    add(side*3.2+bias,altitude,.76*a.z+.24*b.z)
    add(side*.83+bias,altitude+.62,.31*a.z+.69*b.z)
  }else{
    const dir=max(a.z,b.z)>-7?-1:min(a.z,b.z)<-78?1:turn
    const z=(dir>0?max(a.z,b.z):min(a.z,b.z))+dir*(5.3+bias)
    const r=3.6+.48*bias
    add(side*r,altitude-.66,z-dir*2.65)
    add(side*r,altitude+.1,z)
    add(side*r*.65,altitude+.71,z+dir*r*.75)
    add(-side*r*.12,altitude+1.25,z+dir*r)
    add(-side*r*.82,altitude+.81,z+dir*r*.63)
    add(-side*r,altitude+.22,z)
    add(-side*r,altitude-.34,z-dir*2.12)
  }
  const path=spline([start,...out,...middle,...arrive.reverse(),to])
  path.end=point(to.x,to.y,to.z)
  return path
}

// Arc-length table lookup, with the moving wire tracked continuously in
// the last two metres. No allocations or scene queries in a flight tick.
export function samplePath(path,s,target,out){
  const a=path.samples
  let l=0,r=a.length-1
  s=clamp(s,0,path.length)
  while(r-l>1){
    const m=(l+r)>>1
    if(s<a[m].s)r=m
    else l=m
  }
  const u=a[l],v=a[r],t=(s-u.s)/(v.s-u.s)
  const k=clamp(1-(path.length-s)/2,0,1),w=k*k*(3-2*k)
  out.x=u.x+(v.x-u.x)*t+(target.x-path.end.x)*w
  out.y=u.y+(v.y-u.y)*t+(target.y-path.end.y)*w
  out.z=u.z+(v.z-u.z)*t+(target.z-path.end.z)*w
}
