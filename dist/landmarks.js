import * as T from 'three'

// The canal looks downtown along -Z. The opposite sightline is Midtown.
// These are compressed perspectives, with tower widths, crowns and spacing
// tuned to read above the service roofs at street level. Window rows are
// independent of the physical scale used for nearby apartment floors.
export function landmarks(k,slab,panel){
  const glass=5,stone=4,bronze=6
  const nickel=0xb8c5ca, gunmetal=0x536271, zinc=0x7d8c90, slate=0x414952
  const limestone=0xc2b295, verde=0x49847e
  const signs=[-1,1],sides=[0,1,2,3]
  // Pack small opaque trim together per tower. A spire's top sections
  // must survive the same cull as its foot, even at a grazing angle.
  const p=[],c=[],color=new T.Color()
  function face(t,a,b,d,e){
    color.setHex(t)
    p.push(...a,...b,...d)
    for(let i=0;i<3;i++)c.push(color.r,color.g,color.b)
    if(e)face(t,a,d,e)
  }
  function site(x,z,yaw,build){
    k.at(x,0,z,yaw,()=>{
      build()
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      k.mesh(g,0,0,0,0xffffff,'plain')
      p.length=0;c.length=0
    })
  }
  function rect(y,w,d=w,x=0,z=0){
    return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]]
  }
  function lid(t,a){
    for(let i=2;i<a.length;i++)face(t,a[0],a[i-1],a[i])
  }
  function join(t,a,b,cap=true){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      face(t,a[i],a[j],b[j],b[i])
    }
    if(cap)lid(t,b)
  }
  function step(t,y,h,w,d=w,top=w,depth=d,x=0,z=0){
    join(t,rect(y,w,d,x,z),rect(y+h,top,depth,x,z))
  }
  function spindle(t,y,h,r,top=r,x=0,z=0,n=6){
    const loop=(v,r)=>Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n
      return [x+Math.cos(a)*r,v,z-Math.sin(a)*r]
    })
    join(t,loop(y,r),loop(y+h,top))
  }
  function mullion(x,y,z,w,h,d,t){
    join(t,rect(y,w,d,x,z),rect(y+h,w,d,x,z),false)
  }

  // One World Trade Center. The square plinth changes to a rotated square
  // at the parapet, with four vertical and four inclined planes of glass.
  site(11.7,-265,.193,()=>{
    const r=6.61,base=10.52,height=76
    const lo=rect(base,2*r)
    const hi=[[0,height,r],[r,height,0],[0,height,-r],[-r,height,0]]
    slab(0,-2,0,2*r,2*r,base+2,bronze,0xc3dae6,16,32,32)
    const rising=[[0,0],[36,0],[18,84]],falling=[[0,84],[13,0],[26,84]]
    for(let i of sides){
      const j=(i+1)%4
      panel([lo[i],lo[j],hi[i]],rising,glass,0xe8f6ff)
      panel([hi[i],lo[j],hi[j]],falling,glass,[0x9fbdcb,0xb1c6d5,0xd8e9f1,0xb8d0e4][i])
      for(const m of [i,j])k.beam(lo[m],hi[i],.14,.14,nickel)
      k.beam(hi[i],hi[j],.24,.24,nickel)
    }
    lid(gunmetal,hi)
    // Mechanical bands track each triangular face at its actual slope.
    function perimeter(y){
      const t=(y-base)/(height-base)
      const a=(1-t)*r+.106,b=r+.106
      return [[-a,y,b],[a,y,b],[b,y,a],[b,y,-a],[a,y,-b],[-a,y,-b],[-b,y,-a],[-b,y,a]]
    }
    for(const [y,h] of [[31.57,1.13],[65.1,1.85],[71.78,3.99]]){
      join(gunmetal,perimeter(y),perimeter(y+h),false)
      join(zinc,perimeter(y+h),perimeter(y+h+.17),false)
    }
    for(let j=0;j<4;j++){
      const a=(j+.5)*Math.PI/2,x=3.2*Math.cos(a),z=3.2*Math.sin(a)
      mullion(x,76,z,.32,1.84,.32,gunmetal)
      k.beam([x,77,z],[0,86,0],.092,.092,slate)
    }
    spindle(slate,76,2.37,2.6,2.08,0,0,10)
    spindle(nickel,76.58,.29,4,4,0,0,12)
    spindle(zinc,77.62,.24,3.69,3.69,0,0,12)
    spindle(gunmetal,78.34,6.96,.64,.33)
    spindle(slate,85.3,5.1,.34,.222)
    spindle(zinc,90.4,3.6,.21,.117)
    for(const [y,r] of [[79.56,.81],[82.67,.69],[85.27,.56],[90.26,.38]])
      spindle(slate,y,.33,r,r,0,0,4)
  })

  // 3 WTC. The perimeter trusses sit outside the core at the two ends.
  site(-8,-274,-.22,()=>{
    slab(0,-2,0,16.1,14.5,21,bronze,0xd1e1ef,22,34,30)
    slab(0,19,0,14.8,11.92,23,glass,0xb6cedf,28,32,26)
    slab(0,42,0,11.34,11.92,18.8,glass,0xd9f0fc,22,24,26)
    for(let s of signs){
      for(let x of signs)mullion(x*5.61,19,s*6,.32,41.8,.32,nickel)
      for(let x of signs)for(let j=0;j<4;j++){
        const y=19+j*10.45
        const z=s*(6.124+x*.077)
        k.beam([x*5.6,y,z],[-x*5.6,y+10.45,z],.155,.152,nickel)
      }
    }
    step(gunmetal,60.8,.39,11.54,12.32)
  })

  // Woolworth's terra cotta corner turrets and copper-clad Gothic cap.
  site(-31,-235,-.124,()=>{
    slab(0,-2,0,17.2,13.6,29,1,0xf9e2c5,25,21,17)
    slab(0,27,0,9.9,8.8,6,stone,0xf0e7d6,5,13,11)
    slab(0,33,0,7.62,7.62,17,stone,0xfff3dc,16,9,9)
    slab(0,50,0,6.88,6.88,3,2,0xf3e3cb,2,7,7)
    step(verde,53,6.68,6.88,6.88,.84,.84)
    spindle(0x988c65,59.68,2.32,.47,.09)
    for(let x of signs)for(let z of signs){
      step(limestone,33,20.2,.96,.96,.78,.78,x*3.48,z*3.48)
      step(verde,53.2,3.3,.96,.96,.09,.09,x*3.48,z*3.48)
    }
    for(let i of sides){
      const a=rect(52.82,7.04),b=rect(56.56,4.02),j=(i+1)%4
      face(0xdfd1b4,a[i],a[j],[(b[i][0]+b[j][0])*.5,56.56,(b[i][2]+b[j][2])*.5])
    }
  })

  // 56 Leonard's individually offset stacks and cantilevered penthouses.
  site(66,-259,.084,()=>{
    slab(0,-2,0,11.28,10.5,12,bronze,0xe1e1df,11,21,18)
    let y=10
    for(const [n,w,x] of [[5,9.6,-.24],[6,10.4,.52],[4,9.28,-.61],[6,8.73,.28],
      [3,10.42,-1.06],[3,8.43,.14],[3,10.13,.25],[3,9.7,-.48],[2,9.61,1.11]]){
      slab(x,y,0,w,8.58,n-.25,glass,0xa6bbc2,n,Math.round(w*2),17)
      y+=n
      step(0xb4b3ac,y-.25,.25,w+.43,9.54,w+.43,9.54,x)
    }
    for(const [n,w,d,x,z] of [[4,9.7,9.2,-.9,0],[1,11.94,8.4,.17,.15],[3,8.44,8.09,.64,.79],
      [1,10.7,10.31,-1.01,.4],[2,8.14,9.63,-.1,.41],[2,10.43,8.24,.9,-.11],
      [2,8.6,7.1,-.68,.32],[2,7.15,6.96,.85,-.06],[1,5.6,5.54,.45,-.19]]){
      slab(x,y,z,w,d,n-.19,glass,0xc8d0ca,n,Math.round(w*2),Math.round(d*2))
      y+=n
      step(nickel,y-.19,.19,w+.23,d+.23,w+.23,d+.23,x,z)
    }
  })

  // 40 Wall. Three uneven setbacks and a tall oxidised copper pyramid.
  site(-74,-247,.236,()=>{
    slab(0,-2,0,16,14,25,1,0xd9bea0,23,21,18)
    slab(-.57,23,0,12.78,11.6,9,stone,0xead6c8,9,18,16)
    slab(0,32,0,10.21,9.58,14,stone,0xe5ceb4,15,15,13)
    slab(0,46,0,7.77,7.93,9,stone,0xf3e6d1,10,11,11)
    slab(0,55,0,6.74,6.74,2.8,2,0xd1c3ac,2,7,7)
    step(verde,57.8,6.35,7.08,7.08,1.35,1.35)
    step(slate,64.15,1.12,1.32)
    spindle(verde,65.27,1.31,.89,.19)
    spindle(gunmetal,66.58,1.42,.13,.09)
  })

  // Midtown. The Empire State's central shaft is flanked by recessed
  // vertical bays below the observation deck and mooring mast.
  site(-29,258,.152,()=>{
    slab(0,-2,0,18.4,15.1,17,1,0xe2ceb9,18,26,22)
    slab(0,15,0,16.6,12.44,12,stone,0xd9c7b2,14,24,19)
    slab(0,27,0,13.48,10.9,17.46,stone,0xded6c4,20,20,16)
    slab(0,44.46,0,10.84,9.35,17.54,stone,0xf4e9d7,21,15,13)
    slab(0,62,0,9.13,8.31,5.42,stone,0xfff2dd,6,13,11)
    slab(0,67.42,0,7.63,7.24,3.58,stone,0xffefd4,4,11,10)
    for(let s of signs){
      for(let x of signs){
        mullion(x*2.54,27,s*5.45,.56,17.46,.56,limestone)
        mullion(x*2.54,44.46,s*4.74,.47,17.54,.43,limestone)
      }
    }
    step(gunmetal,71,.64,7.9,7.5)
    step(0xdfccb2,71.64,2.32,5.8,5.4,3.03,3.03)
    spindle(zinc,73.96,6.13,1.56,.86,0,0,8)
    spindle(gunmetal,80.09,1.19,1.42,1.14,0,0,8)
    spindle(zinc,81.28,1.37,.93,.65)
    spindle(slate,82.65,7.86,.45,.29)
    spindle(nickel,90.51,4.49,.27,.123)
    for(let s of signs)spindle(gunmetal,71.46,3.21,.195,.09,s*3.48,0,4)
  })

  // Chrysler. Seven overlapping scalloped stainless-steel crowns. Every
  // arch has a pitched back returning to the central lightning rod.
  site(37,250,-.113,()=>{
    slab(0,-2,0,16.47,14.12,22,1,0xd7c4ad,21,21,19)
    slab(0,20,0,13.83,11.97,8,stone,0xebe4d8,8,17,15)
    slab(0,28,0,10.19,10.19,22.43,stone,0xeee5d7,23,13,13)
    slab(0,50.43,0,8.82,8.82,3.97,bronze,0xd8d0c4,4,12,12)
    for(let i=0;i<7;i++){
      const y=54.4+2.055*i,r=4.41-i*.58
      const base=[],roof=[]
      const crown=i%2?0x9faeb5:0xc1cdd4
      for(let j of sides){
        // Rotate a quarter turn for each face. Side edges meet exactly.
        const point=(x,Y,z)=>j===0?[x,Y,z]:j===1?[z,Y,-x]:j===2?[-x,Y,-z]:[-z,Y,x]
        for(let [u,h] of [[-1,.46],[-.6,.83],[0,1],[.6,.83]]){
          base.push(point(r*u,y,r))
          roof.push(point(r*u,y+h*4.35,r))
        }
        // Tapered dark dormers alternate with the catches of nickel.
        for(let u of [-.54,0,.54]){
          const Y=y+(u===0?2.58:2.06)
          face(slate,point((u-.21)*r,Y,r+.132),point((u+.21)*r,Y,r+.132),point(u*r,Y+1.11,r+.132))
        }
      }
      join(crown,base,roof,false)
      for(let j=0;j<16;j++)face(zinc,roof[j],roof[(j+1)%16],[0,y+4.45,0])
    }
    spindle(nickel,70.7,8.3,.45,.106)
  })

  // One Vanderbilt. Three interlocking, tapering glass volumes and a
  // fourth rising through the inclined observation roof to the spire.
  site(5,295,.127,()=>{
    slab(0,-2,0,17.85,15.28,20,bronze,0xacc2c8,18,42,34)
    function shard(x,z,w,d,y,top,tilt,drift,tint){
      const a=rect(y,w,d,x,z)
      const b=rect(top,w*.84,d*.88,x+drift,z)
      // Intersect the sloped top with the same taper at both corners.
      for(let j of [1,2]){
        b[j][1]+=tilt
        b[j][2]+=(j===1?-1:1)*.06*d*tilt/(top-y)
      }
      for(let i of sides){
        const j=(i+1)%4,n=Math.round((i%2?d:w)*2.4)
        const u=(n-(i%2?.88:.84)*n)*.5
        panel([a[i],a[j],b[j],b[i]],[[0,0],[n,0],[n-u,(b[j][1]-y)*.93],[u,(b[i][1]-y)*.93]],glass,tint)
        k.beam(b[i],b[j],.24,.24,nickel)
      }
      lid(zinc,b)
    }
    shard(-4.5,0,6.87,11.12,18,67.21,3.87,.87,0xadbec1)
    shard(4.35,-.28,6.48,13.75,18,79,3.94,-.44,0xe2edf0)
    shard(-.38,3.39,7.13,6.05,18,74.8,3.33,0,0x97afba)
    shard(-.39,-2.98,6.73,7.01,18,88.09,2.51,.18,0xd6e8f2)
    spindle(zinc,89.52,8.48,.37,.14,1.76,-2.83)
  })
}
