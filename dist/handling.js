// Hardware is assembled in pivot space. One draw per independently
// moving piece, using the same worn enamel and edge relief as its frame.
import * as T from 'three'

const Y=new T.Vector3(0,1,0),H=Math.PI/2
// Turn a millimetre-scale cross section. Enamel bands, copper seams and
// concave edges get vertex pigment, without coplanar sleeves or hidden caps.
export function turned(profile,n){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(.001*r,.001*h)),n)
  const {position,uv}=g.attributes,color=new Float32Array(3*position.count)
  const strip=profile.map(([,,tint])=>new T.Color(tint))
  // LatheGeometry emits a degenerate triangle per sector at each pole.
  // Close each cap as a fan, keeping the same silhouette and normals.
  if(profile[0][0]===0||profile.at(-1)[0]===0){
    const a=g.index.array
    const pole=idx=>profile[idx%profile.length][0]===0?1:0
    let w=0
    for(let i=0;i<a.length;i+=3){
      if(pole(a[i])+pole(a[i+1])+pole(a[i+2])>1)continue
      a[w++]=a[i];a[w++]=a[i+1];a[w++]=a[i+2]
    }
    g.setIndex(new T.BufferAttribute(a.subarray(0,w),1))
  }
  for(let j=0;j<position.count;j++){
    strip[j%strip.length].toArray(color,3*j)
    // Use object-space height. Thin rolled edges shouldn't stretch
    // the scratches in the brushed-metal surface.
    uv.setY(j,position.getY(j)+.32)
  }
  g.setAttribute('color',new T.BufferAttribute(color,3))
  return g
}

function stock(k,name,origin,material,draw){
  const p=[],n=[],c=[],uv=[],rim=[],index=[]
  const colour=new T.Color(),v=new T.Vector3()
  const pitch=material==='haul'?1.2:.69
  function part(g,x,y,z,tint,w,h,d){
    const {position,normal,uv:tex}=g.attributes
    const base=p.length/3,rect=g.type==='BoxGeometry'
    const radius=rect?Math.min(.003,.23*Math.min(w,h,d)):0
    const bevel=span=>radius?Math.min(127,Math.round(8*Math.log2(span/radius))):0
    colour.set(tint)
    for(let i=0;i<position.count;i++){
      if(g.attributes.color)colour.fromBufferAttribute(g.attributes.color,i)
      v.fromBufferAttribute(position,i)
      p.push(v.x+x,v.y+y,v.z+z)
      v.fromBufferAttribute(normal,i)
      n.push(v.x,v.y,v.z)
      // The shader linearizes the square-root encoded pigment.
      const occlusion=1+.065*Math.min(0,v.y)
      c.push(Math.sqrt(colour.r)*occlusion,Math.sqrt(colour.g)*occlusion,Math.sqrt(colour.b)*occlusion)
      const a=rect&&i<8?d:w,b=rect&&i>=8&&i<16?d:h
      uv.push(.437+1.3*x+tex.getX(i)*a/pitch,.276+1.7*y+tex.getY(i)*b/pitch)
      rim.push((i&1?1:-1)*bevel(a),(i&2?-1:1)*bevel(b))
    }
    for(const j of g.index.array)index.push(base+j)
  }
  function box(x,y,z,w,h,d,tint,tilt=0,pressed=false){
    const g=new T.BoxGeometry(w,h,d)
    if(pressed){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++)if(p.getY(i)>0){
        p.setX(i,.78*p.getX(i))
        p.setZ(i,(1-.021/d)*p.getZ(i))
      }
      g.computeVertexNormals()
    }
    if(tilt)g.rotateX(tilt)
    part(g,x,y,z,tint,w,h,d)
  }
  function cyl(x,y,z,r,h,tint,sides=10,az=0,top=r){
    const g=new T.CylinderGeometry(top,r,h,sides)
    if(az)g.rotateZ(az)
    part(g,x,y,z,tint,Math.PI*(r+top),h)
  }
  draw(box,cyl,part)
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('rimSpan',new T.Int8BufferAttribute(rim,2))
  g.setAttribute('color',new T.Uint8BufferAttribute(c.map(t=>Math.round(t*255)),3,true))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,k.mats[material])
  mesh.material.vertexColors=true
  mesh.name=name
  mesh.receiveShadow=true
  mesh.position.copy(origin)
  mesh.rotation.order='YXZ'
  mesh.rotation.y=k.yaw()
  mesh.updateMatrixWorld()
  return mesh
}
function register(k,item){
  const items=k.handItems??=[]
  items.push(item)
  return item
}
function hardware(k,mesh,kind,name,grip,axis,radius,move){
  const pos=new T.Vector3(),normal=new T.Vector3(),direction=new T.Vector3()
  const item=register(k,{
    pos,kind,normal,axis:direction,radius,mesh,reach:1.38,
    label:()=> (open?'Close ':'Open ')+name,
    point:out=>out.copy(pos),
    callback(){open=!open}
  })
  let open=false,u=0
  function pose(){
    move(u*u*(3-2*u))
    mesh.updateMatrixWorld()
    pos.copy(grip).applyQuaternion(mesh.quaternion).add(mesh.position)
    normal.set(0,0,1).applyQuaternion(mesh.quaternion)
    direction.copy(axis).applyQuaternion(mesh.quaternion)
  }
  pose()
  k.tick((t,dt)=>{
    if(u===+open||dt<=0)return
    u=T.MathUtils.clamp(u+(open?1:-1)*dt/.42,0,1)
    pose()
  })
  return item
}

export function dumpsterLid(k){
  const mesh=stock(k,'Essex hinged cover',k.world(.353,.988,-.374),'haul',(box,cyl)=>{
    box(0,-.004,.381,.68,.032,.766,0x333638)
    for(const s of [-1,1]){
      box(s*.321,.019,.381,.024,.018,.752,0x55564e)
      box(s*.099,.036,.737,.022,.073,.027,0x6f6b5e)
      box(s*.099,.016,.737,.042,.009,.043,0x5e5145)
      cyl(s*.11,.072,.737,.014,.009,0xa17b55,6,H)
    }
    for(let i=-2;i<=2;i++){
      box(i*.12,.0255,.381,.07,.029,.639,0x575951,0,true)
      box(i*.12,.013,.381,.073,.005,.649,0x434743)
    }
    cyl(0,.072,.737,.012,.211,0xbfb6a1,10,H)
  })
  // Walks is the actual waterfront section, including the caster frame.
  mesh.castShadow=true
  k.scene.getObjectByName('Walks').add(mesh)
  return hardware(k,mesh,'lid','dumpster',new T.Vector3(0,.072,.737),new T.Vector3(1,0,0),.012,
    f=>{mesh.rotation.x=-1.014*f})
}

export function toolDrawer(k,x,y,z,tint){
  const origin=k.world(x,y,z),travel=new T.Vector3(0,0,.259).applyAxisAngle(Y,k.yaw())
  const mesh=stock(k,'Tool chest tray',origin,'metal',(box,cyl)=>{
    box(0,0,.26,.841,.101,.021,tint)
    box(0,-.042,.04,.825,.011,.421,0x574c41)
    for(const s of [-1,1]){
      box(.408*s,.001,.04,.012,.087,.418,tint)
      box(.145*s,.009,.299,.019,.023,.062,0x665643)
    }
    box(0,.001,-.163,.814,.087,.012,tint)
    cyl(0,.009,.326,.011,.306,0xb4a18c,10,H)
    // Driver, ratchet extension, socket set and a row of worn bits.
    cyl(-.19,-.018,.134,.018,.105,0xe4a155,9,H)
    cyl(-.058,-.018,.134,.006,.164,0xbcaf9f,7,H)
    cyl(-.111,-.019,.044,.012,.245,0x9e9181,9,H)
    for(let j=0;j<6;j++){
      const p=.069+.05*j
      cyl(p,-.012,.151,.021-.001*j,.047,0xb1a491,7)
      cyl(p,.012,.151,.014-.001*j,.003,0x312e29,6)
      cyl(p,-.028,.059,.008,.068,0x847c68,6)
    }
  })
  k.scene.getObjectByName('Refuge workshop').add(mesh)
  return hardware(k,mesh,'drawer','tool drawer',new T.Vector3(0,.009,.326),new T.Vector3(1,0,0),.011,
    f=>mesh.position.copy(origin).addScaledVector(travel,f))
}

export function lockerDoor(k,x,tint){
  const yaw=k.yaw()
  const mesh=stock(k,'Workshop locker door',k.world(x+.232,0,.286),'metal',(box,cyl)=>{
    box(-.232,.999,-.027,.481,1.883,.032,tint)
    box(-.232,1.464,-.009,.188,.093,.012,0x847764)
    box(-.232,1.464,-.002,.168,.079,.004,0xaa966e)
    for(let i=0;i<3;i++)for(const t of [.223,1.632]){
      const y=t+.046*i
      box(-.232,y,-.009,.235,.024,.004,0x2a2620)
      box(-.232,y+.012,0,.236,.026,.005,tint,-.8)
    }
    for(let s of [-1,1])box(-.404,1.061+s*.087,.019,.026,.024,.065,0x554f49)
    cyl(-.404,1.061,.048,.012,.186,0xad9479)
    box(-.408,.918,.011,.051,.062,.045,0xc59254)
  })
  k.scene.getObjectByName('Refuge workshop').add(mesh)
  return hardware(k,mesh,'cabinet','locker',new T.Vector3(-.404,1.061,.048),Y,.012,
    f=>{mesh.rotation.y=yaw+1.24*f})
}

// Enamel camp cup and spring-return cold tap. Each part stays the same
// scene mesh in the rest, contact, lifted and interrupted poses.
export function messKit(k,x,y,z){
  const base=k.world(x+.221,y+.061,z+.016),yaw=k.yaw()
  const enamel=0xd9cead,rim=0x244445
  const cup=stock(k,'Filter cup',base,'metal',(_,cyl,part)=>{
    const shell=turned([[0,-50,0x252623],[33,-50,rim],[38,-49,rim],[39,-46,rim],
      [39,-44,enamel],[42,35,enamel],[42.2,36,rim],[42,37,enamel],[42,44,enamel],
      [43,45,rim],[44,48,rim],[42,50,rim],[39,49,rim],[38,46,rim],
      [38,44,enamel],[36,-43,0xa59373],[33,-45,0x94805f],[0,-45,0xd9c494]],32)
    part(shell,0,0,0,enamel,.26,.098)
    const loop=new T.TorusGeometry(.027,.0046,7,20,3.56).rotateZ(Math.PI-1.78)
    part(loop,-.045,.003,0,enamel,.163,.029)
    for(const dy of [-.023,.029])cyl(-.041,dy,0,.006,.006,rim,8,H)
    // The water is the last two rings and centre of the same draw.
    part(turned([[38.6,8,0x596864],[35.5,6,0xacbcb4],[0,6,0x6c8988]],32),
      0,0,0,enamel,.24,.07)
  })
  const {position,normal}=cup.geometry.attributes,first=position.count-99
  const up=Y.clone(),inverse=new T.Quaternion()
  const channels=[position,normal]
  let settled=true
  function liquid(t){
    if(t<0&&settled)return
    settled=t<0
    // Keep the meniscus level in world space. Limit the rise to the rim
    // at steep drinking angles and let the last small wave damp away.
    up.copy(Y)
    if(!settled)up.applyQuaternion(inverse.copy(cup.quaternion).invert())
    const slope=Math.max(up.y,Math.hypot(up.x,up.z)*1.09,.01)
    const fill=t<0?0:Math.min(1,t/.53)*Math.min(1,Math.max(0,(1.68-t)*5))
    const wave=t<0?0:Math.sin(t*23)*.0024*Math.exp(-2.6*Math.abs(t-.54))
    up.set(up.x/slope,1,up.z/slope).normalize()
    for(let j=first;j<position.count;j++){
      const ring=(j-first)%3
      const h=.006+.011*fill+(ring===0?.002:ring===2?wave:0)
      const tilt=(position.getX(j)*up.x+position.getZ(j)*up.z)/up.y
      const y=Math.min(.046,h-tilt)
      position.setY(j,y)
      if(!ring){
        const r=.03725+.023*y,a=(j-first)/3*Math.PI/16
        position.setX(j,r*Math.sin(a));position.setZ(j,r*Math.cos(a))
      }
      normal.setXYZ(j,up.x,up.y,up.z)
    }
    for(const attr of channels){
      attr.needsUpdate=true
      attr.clearUpdateRanges()
      attr.addUpdateRange(first*3,297)
    }
  }
  const lever=stock(k,'Cold tap',k.world(x,y+.094,z),'metal',(_,cyl,part)=>{
    cyl(-.035,0,.011,.009,.073,0x898071,12,Math.PI/2)
    part(new T.SphereGeometry(.016,12,8),-.072,0,.02,0x427895,.08,.05)
  })
  k.scene.add(cup,lever)
  const rotation=cup.quaternion.clone()
  return {cup,lever,base,rotation,liquid,
    press(t,out){
      lever.rotation.y=yaw+.48*t
      out.set(-.072,0,.036).applyQuaternion(lever.quaternion).add(lever.position)
    },
    reset(){
      lever.rotation.y=yaw
      cup.position.copy(base)
      cup.quaternion.copy(rotation)
      liquid(-1)
    }
  }
}

export function canteen(k,x,y,z){
  const base=k.world(x,y,z),yaw=k.yaw(),pos=base.clone()
  const mesh=stock(k,'Field canteen',base,'metal',(box,cyl,part)=>{
    const teal=0x376762,steel=0xaaa08b,dark=0x383731
    const bottle=turned([[0,-106,dark],[30,-106,steel],[34,-104,steel],
      [35,-99,0x74644e],[35,-96,steel],[34,-94,teal],[34,63,teal],[35,65,steel],
      [35,68,steel],[34,70,teal],[33,80,teal],[29,91,0x42726a],[20,101,teal],
      [19,102,steel],[19,109,steel],[22,110,dark],[22,131,dark],[20,135,0x837460],
      [18,135,dark],[17,134,0x715f49],[0,134,0x514839]],20)
    part(bottle,0,0,0,steel,.21,.24)
    for(let j=0;j<16;j++){
      const a=Math.PI*j/8
      cyl(.021*Math.cos(a),.122,.021*Math.sin(a),.0018,.019,0x585449,4)
    }
    for(const side of [-1,1]){
      box(0,.034,side*.034,.021,.026,.003,0xe1c998)
      box(0,.034,side*.036,.004,.018,.001,0xae492e)
      box(0,.034,side*.036,.014,.005,.0011,0xae492e)
    }
  })
  k.scene.add(mesh)
  const item=register(k,{
    mesh,pos,restYaw:yaw,kind:'carry',reach:1.44,axis:Y.clone(),radius:.034,normal:new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),
    label:()=>k.heldItem===item?'Set down canteen':'Pick up canteen',
    point:out=>out.copy(pos),
    callback(){if(!k.heldItem)k.heldItem=item},
    place(basePoint){
      // A ladder, phone or swimming pose may have stowed the held mesh.
      // Restore visibility here, including resets between render frames.
      mesh.visible=true
      pos.copy(basePoint);pos.y+=.106
      mesh.position.copy(pos)
      mesh.rotation.set(0,yaw,0)
      mesh.updateMatrixWorld()
      if(k.heldItem===item)k.heldItem=null
    },
    reset(){item.place(base)}
  })
  item.reset()
  return item
}
