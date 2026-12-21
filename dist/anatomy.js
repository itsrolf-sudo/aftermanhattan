// A single bind surface, shared by both hands. Authoring dimensions in mm.
// +Y is distal, +Z dorsal. The four webs split from the last palm ring.
// Fingers meet the wrist in the same indexed surface, including the thumb saddle.
import * as T from 'three'
const V=T.Vector3, Q=T.Quaternion, M=T.Matrix4
const {cos,sin,PI,min,max,exp,abs,sqrt,pow}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const bell=t=>exp(-t*t)
const signed=(x,p)=>Math.sign(x)*pow(abs(x),p)
const digits=[
 // centre, MCP height, depth, three phalange lengths, width
 [-30,91,0,39,23,20,20.8],[-9,95,2.2,43,26,21,21.1],
 [11.5,90,1.2,40,25,20,19.9],[30,81,-2.4,32,18,17,17.4],
 [-32,38,-10,31,29,22,24]
]
const thumbAxis=new V(-.62,.67,-.41).normalize()
// The index lies along the battery cover. The other three fingers turn
// around the rim. Separate angles keep the tips outside the display.
const phoneFlex=[.055,.08,.105,.125,.275,1.5,.125,.35,1.5,.125,.214,1.09]
const thumbWidth=new V().crossVectors(thumbAxis,new V(-.7,-.4,.31)).normalize()
const thumbRest=new Q().setFromRotationMatrix(new M().makeBasis(thumbWidth,thumbAxis,new V().crossVectors(thumbWidth,thumbAxis)))
export function anatomy(){
  const pos=[],uv=[],zone=[],pigment=[],indices=[],weight=[],joint=[]
  const flesh=new T.Color(0xc58c70),arm=new T.Color(0xbf866d),pad=new T.Color(0xd69f87),flush=new T.Color(0xc07762)
  const nail=new T.Color(0xd5a08e),edge=new T.Color(0xf3d9bc),vein=new T.Color(0x907e6a),tint=new T.Color()
  const tmp=new V(),off=new V(),origin=new V(),rot=new Q()
  function vertex(x,y,z,u,v,c,ao,plate,palm,hair,a,b=a,f=0){
    const i=pos.length/3
    pos.push(.001*x,.001*y,.001*z);uv.push(.001*u,.001*v)
    zone.push(plate,palm,hair)
    pigment.push(c.r*ao,c.g*ao,c.b*ao)
    joint.push(a,b,0,0);weight.push(1-f,f,0,0)
    return i
  }
  function face(a,b,c){if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)}
  function join(a,b,cut=false){
    for(let j=0;j<a.length;j++){
      if(cut&&j>=10&&j<16)continue
      const n=(j+1)%a.length
      face(a[j],b[j],a[n]);face(a[n],b[j],b[n])
    }
  }
  // Radius/ulna taper, carpal creases and thenar eminence. Small changes
  // of the dorsal plane continue into four raised extensor tendons.
  const palm=[
    [-118,40,34,-1],[-96,38,31,0],[-72,36,28,0],[-48,33,25,0],[-28,31,22,0],[-16,30,21,0],
    [-7,29.5,20,0],[-4,29.6,20,0],[0,30,19,0],[4,30.4,20,0],[9,31,19.8,0],
    [15,32,20,0],[22,34,20.6,.2],[30,36,21,.5],[39,38,20,1],[47,39,19,1.4],[55,40,18,1.8],
    [62,41,17,2],[68,42,15,2],[74,42,14,1.3],[78,41.5,13.3,.6],[82,41.2,12,0]
  ]
  // A short second index list shares every attribute, including the
  // full-resolution normals. Collapse only intermediate cross sections
  // and the inside of the nails when joints project to a few pixels.
  const remap=[]
  function collapse(row,to){
    for(let j=0;j<row.length;j++)remap[row[j]]=to[j]
  }
  const rings=[]
  for(const [y,w,d,dx] of palm){
    const row=[]
    const rise=smoothstep(y,25,82),web=smoothstep(y,60,85),wrist=1-smoothstep(y,-19,13)
    for(let j=0;j<24;j++){
      const t=j*PI/12,a=cos(t),b=sin(t),inner=smoothstep(-b,-.26,.76),back=1-inner
      if(y>15&&y<55&&j>10&&j<16){row.push(-1);continue}
      let x=lerp(signed(a,.85),abs(12-j)/6-1,rise*.807)*w+dx
      x-=2.48*smoothstep(y,63,82)*smoothstep(x,25,41)
      const u=x/w,hair=1-smoothstep(y,-78,22)
      let z=d*signed(b,.89-.39*rise)-2*rise*u*u
      const thumb=bell((x+21)/15)*bell((y-34)/24)*inner
      z-=thumb*9+inner*bell((x-26)/10)*rise*3
      z+=inner*rise*bell(x/15)*3.5
      const seam=bell((y+3+2.4*u)/1.9)+.64*bell((y-5+2*u)/2.6)
      z+=inner*.85*seam
      let tendon=0,knot=0
      for(let i=0;i<4;i++){
        const f=digits[i],q=x-f[0]*(.54+.46*rise)
        tendon+=bell(q/3.7)*bell((y-39)/49)
        knot+=bell(q/8)*bell((y-f[1]+6)/11)
      }
      const v=back*(.52*bell((x-6-6*sin(y*.049)-.091*y)/2.2)+.47*bell((x+14-.156*y-3*cos(y*.09))/2.7))
      z+=back*(1.52*tendon+2.14*knot)+v*1.35
      const yy=y+web*(-1.8+3.5*bell((x+9)/20)-9*smoothstep(x,9,36)-4.6*smoothstep(-x,12,41))
      const fold=inner*bell((y-56+.23*x)/2.4)
      tint.copy(flesh).lerp(arm,hair).lerp(pad,inner*.86).lerp(flush,.26*thumb+.62*knot+.22*seam).lerp(vein,.62*v)
      row.push(vertex(x,yy,z,x+.38*z,yy,tint,(.99+.04*tendon-.17*inner*seam-.16*fold)*(1-.55*bell((y+106)/25)),0,inner,hair,0,16,wrist))
    }
    if(rings.length)join(rings.at(-1),row,y>15&&y<=55)
    if([-96,-48,-16,-4,4,62,74].includes(y))collapse(row,rings.at(-1))
    rings.push(row)
  }
  for(let i=1;i<23;i++)face(rings[0][0],rings[0][i],rings[0][i+1])
  const hole=[]
  for(let i=10;i<16;i++)hole.push(rings[11][i])
  for(let j=11;j<16;j++)hole.push(rings[j][16])
  for(let i=16;i>10;i--)hole.push(rings[16][i])
  for(let j=16;j>11;j--)hole.push(rings[j][10])
  // Separate each finger from the continuous metacarpal curve. The
  // crotches on opposite sides of a web share a single vertex.
  const ends=[],webs=[],top=rings.at(-1)
  for(let i=0;i<4;i++){
    const row=[],f=digits[i],x=f[0],y=f[1]
    for(let j=0;j<12;j++){
      if(j===6&&i>0){row.push(webs[i-1]);continue}
      const t=j*PI/6,c=cos(t),s=sin(t),a=1+3*i
      let px=x+c*f[6]*.504,py=y-3.4-6*(1-abs(s))
      if(j===0&&i<3){
        px=(x+digits[i+1][0])/2;py=(y+digits[i+1][1])/2-9.3
      }
      const pz=f[2]+12.1*s
      tint.copy(flesh).lerp(pad,max(0,-s)*.72).lerp(flush,max(0,s)*.31)
      const q=vertex(px,py,pz,px+.4*pz,py,tint,.69+.32*abs(s),0,max(0,-s),0,0,a,.12*abs(s))
      if(!j)webs.push(q)
      row.push(q)
    }
    ends.push(row)
  }
  // Split each outer quad along its shorter diagonal, doubling the
  // angular resolution as we turn into the side walls of each digit.
  for(let j=0;j<24;j++){
    const i=j<12?3-(j/3|0):(j-12)/3|0
    const f=ends[i],b=2*(j%3)+(j<12?0:6),p=top[j],q=top[(j+1)%24]
    face(p,f[b],f[b+1]);face(p,f[b+1],q);face(q,f[b+1],f[(b+2)%12])
  }
  for(let i=0;i<5;i++){
    const [x,y,z,a,b,c,w]=digits[i],thumb=i===4,id=1+3*i,L=a+b+c
    rot.identity();if(thumb)rot.copy(thumbRest)
    origin.set(x,y,z)
    function at(xx,yy,zz){return tmp.set(xx,yy,zz).applyQuaternion(rot).add(origin)}
    const n=thumb?hole.length:12
    let prev=ends[i],shift=0
    if(thumb){
      // Match the radial seam to the thenar opening with minimum twist.
      let best=Infinity
      for(let s=0;s<n;s++){
        let cost=0
        for(let j=0;j<n;j++){
          const t=(j+s)*2*PI/n,v=at(cos(t)*16,6,sin(t)*14)
          cost+=v.distanceToSquared(off.fromArray(pos,hole[j]*3).multiplyScalar(1000))
        }
        if(cost<best){shift=s;best=cost}
      }
      prev=hole
    }
    function fingerVertex(xx,yy,zz,shade,keratin,inner,shadeColor){
      const p=at(xx,yy,zz)
      let start=0,end=id,f=smoothstep(yy,-5,thumb?15:9)
      if(yy>a*.5){
        start=id;end=id+1;f=smoothstep(yy,a-8,a+8)
        if(yy>a+b*.5){start++;end++;f=smoothstep(yy,a+b-6,a+b+6)}
      }
      return vertex(p.x,p.y,p.z,x+xx+zz*.39,y+yy,shadeColor,shade,keratin,inner,0,start,end,f)
    }
    const section=[
      [thumb?3:1,thumb?1.25:1.01,1.04],[thumb?8:6.8,thumb?1.047:.978,1.02],[12,.922,.94],
      [a-8,.86,.863],[a-4,.90,.88],[a-1,.923,.932],[a+1,.916,.92],[a+4,.887,.88],
      [a+7,.832,.839],[a+b-6,.764,.759],[a+b-3,.777,.775],[a+b,.802,.805],
      [a+b+3,.769,.789],[L-11,.756,.764],[L-7,.743,.74],[L-4,.694,.673],[L-2,.571,.543],[L-.6,.349,.329]
    ]
    let sectionID=0
    for(const [s,wx,wz] of section){
      const row=[]
      const crest=bell((s-a)/5)+.8*bell((s-a-b)/4)+.63*bell(s/7)
      const pinch=bell((s-a-1)/1.46)+bell((s-a-b)/1.44)
      for(let j=0;j<n;j++){
        const t=(j+shift)*2*PI/n,h=sin(t),u=cos(t),inside=max(0,-h)
        const bed=smoothstep(s,L-16,L-11)*smoothstep(h,.3,.89)
        const xx=signed(u,.89)*wx*w*.5
        let zz=signed(h,.91)*w*.5*wz
        zz+=max(h,0)*crest*1.55-.94*inside*bell((s-L+8)/6)
        zz+=inside*pinch*1.18-bed*.43
        tint.copy(flesh).lerp(pad,inside*.82).lerp(flush,.48*crest+.33*bell((s-L+5)/9))
        row.push(fingerVertex(xx,s,zz,1-.15*pinch-.064*inside-.19*abs(u)*(1-smoothstep(s,3,23)),0,inside,tint))
      }
      if([1,4,6,9,12,14,16].includes(sectionID))collapse(row,prev)
      sectionID++
      join(prev,row);prev=row
    }
    const tip=fingerVertex(0,L,0,1,0,.44,pad)
    for(let j=0;j<n;j++)face(prev[j],tip,prev[(j+1)%n])
    // Cambered nail plates with a rounded lunula, side folds, cuticle
    // shadow and a narrow pale free edge. All follow the distal bone.
    const widths=[.48,.82,.98,1,1,.91,.61]
    let last
    for(let j=0;j<7;j++){
      const row=[]
      for(let kx=-4;kx<=4;kx++){
        const u=kx/4,xx=u*widths[j]*w*.289
        const yy=L-[14.8,14.1,12,8,4,2,1.32][j]*(thumb?1.09:i===3?.86:1)
        const dz=(j<3?.365:j===3?.369:j===4?.339:j===5?.285:.236)*w
        const zz=dz-.39*xx*xx/(.54*w)+.48-(j===0?.57:0)
        tint.copy(nail).lerp(edge,j>=5?.74:j===0?.42:.035)
        row.push(fingerVertex(xx,yy,zz,(j===0?.75:1)*(1-.14*u*u),1,0,tint))
        if(last&&kx> -4){
          const i=kx+4
          face(last[i-1],last[i],row[i]);face(last[i-1],row[i],row[i-1])
        }
      }
      for(let j=1;j<8;j+=2)remap[row[j]]=row[j-1]
      last=row
    }
  }
  const g=new T.BufferGeometry()
  const attr=(key,a,n)=>g.setAttribute(key,new T.Float32BufferAttribute(a,n))
  attr('position',pos,3);attr('uv',uv,2);attr('color',pigment,3);attr('skinZone',zone,3)
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));attr('skinWeight',weight,4)
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  const small=g.compact=new T.BufferGeometry(),short=[]
  for(let j=0;j<indices.length;j+=3){
    const a=remap[indices[j]]??indices[j],b=remap[indices[j+1]]??indices[j+1],c=remap[indices[j+2]]??indices[j+2]
    if(a!==b&&a!==c&&b!==c)short.push(a,b,c)
  }
  for(const key in g.attributes)small.setAttribute(key,g.attributes[key])
  small.setIndex(short)
  small.boundingSphere=g.boundingSphere
  return g
}

// The wrist remains the origin. Detached binding keeps the palette in
// wrist space even though the anatomical frame is mirrored on the left.
export function bindHand(geometry,material){
  const mesh=new T.SkinnedMesh(geometry,material)
  // Bound the full sweep from the cuff to an extended fingertip. A
  // sphere computed on first use alone would only cover the first pose.
  mesh.boundingSphere=new T.Sphere(new V(0,.021,0),.185)
  mesh.receiveShadow=true
  mesh.layers.set(1)
  mesh.name='Carpus and digits'
  const bones=Array.from({length:17},()=>new T.Bone())
  const root=bones[0],arm=bones[16]
  root.name='Carpus'
  root.add(arm)
  for(let i=0;i<5;i++){
    const f=digits[i],id=1+3*i
    root.add(bones[id]);bones[id].add(bones[id+1]);bones[id+1].add(bones[id+2])
    bones[id].position.set(f[0]*.001,f[1]*.001,f[2]*.001)
    if(i===4)bones[id].quaternion.copy(thumbRest)
    bones[id+1].position.y=f[3]*.001
    bones[id+2].position.y=f[4]*.001
  }
  // One compact palette. Only solve an active hand, outside the scene
  // graph so water, depth and shadow passes do not re-evaluate its bones.
  root.updateMatrixWorld(true)
  const rig=new T.Skeleton(bones)
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(rig,new M())
  const spread=[.124,.033,-.049,-.174],axis=new V(0,-1,0)
  const thumb=new Q()
  const toward=new V(),normal=new V(),width=new V(),basis=new M()
  // Contact origin relative to the wrist. t is finger pressure. The grip
  // axis passes through the origin along local X.
  function gripCenter(out,radius){
    return out.set(0,.085,-radius-.014)
  }
  let lockedRadius=0
  function pose(mode,pressure,radius,breath,elbowDir){
    const press=mode==='point',flat=mode==='brace',swim=mode==='swim',phone=mode==='phone'
    const force=pressure
    arm.quaternion.setFromUnitVectors(axis,elbowDir)
    const bar=mode==='rung'||mode==='grasp'
    // A planted grip has no finger sway. Only the forearm bone changes
    // as the elbow takes the load. Re-solve on release or a new radius.
    if(bar&&force===1&&radius===lockedRadius){
      arm.updateMatrixWorld(true)
      return
    }
    lockedRadius=bar&&force===1?radius:0
    for(let i=0;i<4;i++){
      const f=digits[i],id=1+i*3
      const open=press&&i===0
      const p=press?(open?0:.46+.09*i):flat||swim?0:force
      const flex=open?-.012:swim?.095+.06*i+.062*breath:flat?-.07:.135+.036*i+.019*breath
      let y=f[1]*.001-.085,z=f[2]*.001+radius+.014,bent=0
      for(let j=0;j<3;j++){
        const L=f[3+j]*.001
        // In the YZ plane each phalanx is tangent to the bar plus the
        // thickness of its pad. Flexion is limited independently at the
        // MCP, PIP and DIP. Light pressure displaces a mm of soft tissue.
        let turn=0
        // Phone and button poses have authored joint angles. They never
        // consume the cylindrical grip solver or its next knuckle.
        if(phone)turn=phoneFlex[3*i+j]
        else if(press)turn=j===0?1.07:j===1?1.52:1.1
        else if(p>0){
          const pad=f[6]*(j===0?.00047:j===1?.000416:.00039)-.0011*p
          // The next knuckle can be past the far edge of a thin handle.
          // Keep its tangent on the same turn as the proximal joint.
          const tangent=Math.atan2(z,-y)+(z<0?2*PI:0)-Math.asin(min(1,(radius+pad)/max(.001,Math.hypot(y,z))))
          turn=clamp(tangent-bent,.04,j===0?1.28:j===1?1.74:1.33)
          if(j<2){
            bent+=turn
            y+=cos(bent)*L;z-=sin(bent)*L
          }
        }
        const loose=j===1?flex*1.21:j===2?flex*.58:flex
        bones[id+j].rotation.set(-lerp(loose,turn,p),0,j?0:(1-p)*spread[i]*(swim?1.28:open?.22:.87),'ZXY')
      }
    }
    // Opposition rotates the saddle first. The thumb then passes around
    // the *near* side, below the bar, independently of the other fingers.
    // On a narrow handle the thumb closes beside the curled index. On a
    // rail the saddle abducts, moving the thumb pad around the larger arc.
    // Fit the sweep to the skinned pad, not just the underlying bone.
    const wide=bar?clamp((radius-.017)/.011,0,1):1
    if(bar){
      const extra=max(0,radius-.028)
      const angle=.21-.10*wide+45*max(0,.017-radius)-extra*(34-416*extra)-.29*(1-force)
      toward.set(-.76+(.24+.30*wide)*force,sin(angle),-cos(angle)).normalize()
    }else toward.set(lerp(-.54,-.186,force),lerp(.77,.115,force),lerp(-.35,-.974,force)).normalize()
    if(phone)toward.set(-.586,.583,-.527).normalize()
    if(press)toward.set(-.49,.77,-.398).normalize()
    if(swim||flat)toward.set(-.81,.56,-.16).normalize()
    width.crossVectors(toward,normal.set(-1,-.47+.15*wide,.12)).normalize()
    normal.crossVectors(width,toward)
    thumb.setFromRotationMatrix(basis.makeBasis(width,toward,normal))
    bones[13].quaternion.copy(thumb)
    bones[14].rotation.set(-.17-(.30-.03*wide)*force,0,-(.48-.24*wide)*force)
    bones[15].rotation.set(-.15-(.49-.18*wide)*force,0,-(.53-.18*wide)*force)
    root.updateMatrixWorld(true)
  }
  return {mesh,rig,pose,gripCenter}
}
