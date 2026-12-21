// The ulna carries the secondaries. The outer flight feathers attach
// farther forward on the hand and pivot into a narrow stack over the
// tail. Each vertex is authored in both positions in local millimetres.
// This keeps individual flights attached as the wrist extends.
const {sin,cos,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const lerp=(x,y,t)=>x+(y-x)*t
function tint(hex,light){
  const c=x=>Math.min(255,Math.round((x&255)*light))
  return c(hex>>16)<<16|c(hex>>8)<<8|c(hex)
}

// Sections from the roots of the scapulars down to the carpal joint.
// Each section contains the leading edge, camber control, trailing tip.
const folded=[
  [14,160,25, 20,166,-32, 5,99,-103],
  [32,157,42, 46,157,-27, 16,97,-101],
  [39,146,48, 59,143,-23, 27,94,-96],
  [43,130,50, 66,118,-19, 33,85,-92],
  [44,111,46, 67,96,-14, 38,76,-84],
  [42,96,35, 63,76,-12, 40,69,-77],
  [36,87,14, 53,65,-13, 33,65,-61]
]
function mantle(s,r,h){
  const p=clamp(s)*6,i=Math.min(5,Math.floor(p)),t=p-i
  // Fanned greater coverts rotate against the flank as the wrist
  // retracts. Their bars become diagonal in the resting posture.
  const q=r+r*(1-r)*(.65-1.22*s)
  const a=folded[i],b=folded[i+1],m=1-q
  const f=j=>lerp(a[j],b[j],t)
  const at=j=>m*m*f(j)+2*q*m*f(j+3)+q*q*f(j+6)
  const phi=1.94*clamp(s)-1.09
  const x=at(0)+h*cos(phi),y=at(1)-h*sin(phi)
  const xf=28+s*(136+10*r)+8*sin(r*PI)
  const yf=139+12*sin(s*PI*.78)+9*sin(r*PI)-12*r+h
  const zf=lerp(27+20*sin(s*2.07),-82-23*sin(2.5*s),r)
  return [x,y,at(2),xf,yf,zf]
}

// Tips progress from broad inner webs to the narrower slotted outer
// vanes. Both the outside edge and the underside stay visible in a bank.
// Folded tip, spread tip, half-width and folded spacing.
const hand=[
  [24,93,-99,    169,136,-101,17,10],
  [27,90,-109,   190,135,-103,18,10],
  [29,84,-121,   212,134,-98,18,9],
  [30,78,-132,   236,133,-90,18,9],
  [29,73,-143,   259,132,-81,17,9],
  [28,68,-151,   283,132,-69,16,8],
  [27,64,-159,   306,132,-52,15,8],
  [26,60,-166,   324,133,-29,14,7.5],
  [24,57,-169,   331,136,-5,12,7],
  [22,54,-158,   315,139,17,10,6]
]

export function wings(b,level){
  const fine=level===2,mid=level>0
  for(const side of [-1,1]){
    const joint=side<0?5:6
    function vertex(p,hex,part,u,v){
      const [x,y,z,X,Y,Z]=p
      const w=clamp((X-137)/86)
      return b.v(x*side,y,z,hex,part,u,v,joint,0,0,X*side,Y,Z,w*w*(3-2*w))
    }
    function quad(a,c,d,e){
      if(side===1)b.quad(a,c,d,e)
      else b.quad(a,e,d,c)
    }
    // A continuous, slightly domed leading edge supports the vanes
    // and closes the shoulder where the scapulars roll under the wing.
    const n=fine?12:mid?6:3,rows=fine?8:5
    const cover=mid?.888:1
    const far=[0xa6a9b6,0xa6a9b6,0x42414a,0x9b9ca3,0x3b3a41,0x666773]
    const start=mid?-1:0
    for(let j=start;j<=rows;j++){
      let left=0
      const r=cover*Math.max(0,j)/rows
      for(let i=0;i<=n;i++){
        const s=i/n,lip=j===-1
        const pt=mantle(s,r,lip?-8.2:-1.75)
        if(lip){pt[2]+=1;pt[3]-=6;pt[4]-=4;pt[5]-=6}
        const hex=mid?tint(0x838690,1.-.12*s-.21*r):far[j]
        const v=vertex(pt,hex,4,s,r)
        if(j>start&&i)quad(left-n-1,v-n-1,v,left)
        left=v
      }
    }

    // Crown and taper a single web about its shaft. The swept leading
    // lip rides over one neighbour and the trailing lip under the next.
    function vane(map,shade,part,count,cols,seed,primary=false){
      const sweep=sin(seed*91.3)*.11
      const curve=sin(1.121+seed*4.86)*.078
      for(let j=0;j<=count;j++){
        let left=0
        const f=j/count
        const v=primary?f:1-(1-f)**1.57
        const root=.55+.45*Math.min(1,v*3)
        const narrowing=primary?.24+.76*(1-v**5):.13+.87*Math.sqrt(1-v**9)
        for(let i=0;i<=cols;i++){
          const u=i/cols,q=2*u-1
          const t=clamp(v-(primary?.021:.034)*q*q*v**4)
          const width=q*root*narrowing*(1+sweep*q)+curve*sin(PI*v)
          const camber=((1-q*q)*(.58+.56*v)+q*.76)*(.23+.77*narrowing)
          const chipped=fine&&i===cols&&j===count-1&&seed%7===1?.22:0
          const pos=map(width-chipped,t,camber)
          const rim=i===0||i===cols
          const value=vertex(pos,tint(shade,.78+.22*v+(rim?.05:0)+(j===count?.084:0)),part,u,v)
          if(i&&j)quad(left-cols-1,value-cols-1,value,left)
          left=value
        }
      }
    }

    // Fan ten asymmetrical primaries from a shallow palmar arc. The
    // normals and the distal flex mask change together across the wrist.
    for(let i=0;i<hand.length;i++){
      const h=hand[i],s=i/9
      const rx=132+61*s,rz=-8+45*s
      const span=h[3]-rx,sweep=h[5]-rz,inv=1/Math.hypot(span,sweep)
      function primary(width,t,bulge){
        const v=sin(t*PI),w=width*h[6]*(mid?1:1.26)
        const X=rx+span*t-sweep*inv*w,Z=rz+sweep*t+span*inv*w+5*v
        const Y=lerp(151-3*s,h[4],t)+6*v+bulge*.85-1.4*s
        const x=lerp(47-6*s,h[0],t)+v*4+bulge-.21*i
        const y=lerp(109-32*s,h[1],t)-width*h[7]*(mid?1:1.2)+v*1.2
        const z=lerp(-42+8*s,h[2],t)-width*1.5
        return [x,y,z,X,Y,Z]
      }
      vane(primary,tint(0x51515b,1.12-.19*s+.105*cos(i*2.59)),5,
        fine?8:mid?3:1,fine?4:mid?2:1,i+1,true)
    }

    // Outer primary coverts turn around the joint rather than running
    // straight back with the silver feathers of the inner wing.
    function carpal(s,w,t,h){
      const X=153+s*84
      const p=mantle(.59+.385*s+.058*w,.49+.45*t,.78+h)
      p[0]+=1.7*sin(t*PI)-3.5*(1-t)
      p[2]-=11+16*s*t
      p[3]=X+9*w+24*t-5*sin(PI*t)
      p[4]=155-5*t-3*s+h
      p[5]=lerp(43-8*s,-49+55*s,t)+4*w
      return p
    }
    if(!mid){
      // Bridge the wrist with a single plate at small projected sizes.
      vane((w,t,h)=>carpal(.35+.8*w,0,t,h),0x676871,5,1,2,0)
      continue
    }
    for(let i=0;i<8;i++){
      vane((w,t,h)=>carpal(i/7,w,t,h),tint(i===7?0x3c3e47:0x656870,1+.08*sin(i*7)),5,fine?6:2,fine?4:2,30+i)
    }
    // The two dark wing bars belong to separate covert rows. A smaller
    // pale row overlaps the root of each one, leaving contrasting tips.
    const groups=[
      [10,.45,1.01,0,0x8b8b91],
      [10,.41,.858,1,0x3b3b47],
      [10,.29,.715,2,0xaaabaf],
      [10,.24,.572,3,0x42444d],
      [10,.15,.458,4,0xaeb2bc],
      [11,.062,.333,5,0xa2a6b0],
      [12,.012,.216,6,0x9c9fa8]
    ]
    for(let row=0;row<groups.length;row++){
      const [n,lo,hi,rank,color]=groups[row]
      const count=fine?n:row>=5?3:4
      for(let i=0;i<count;i++){
        const seed=43+17*row+i
        const center=(i+.5+(i%count&&i<count-1?.18*cos(1.4*row):0))/count
        const step=(.694+.051*cos(seed*.79))/count
        const end=hi+.011*sin(seed*3.53)-.012*(1-center)**4
        const shade=tint(color,1+.048*sin(seed*1.628)+.063*cos(seed*3.555)-.065*center)
        vane((w,t,h)=>{
          const s=center+step*w+.026*sin(PI*t)
          const r=lerp(lo,end,t)
          return mantle(s,r,.5+rank*.887+h)
        },shade,row?4:5,fine?5:2,fine?4:2,seed)
      }
    }
  }
}
