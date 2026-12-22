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
// Roll each thumb segment about its own axis to settle the broad
// pulp against the glass. The child cancels the parent's roll first,
// preserving both contact centres and the distal bend plane.
const phoneBaseRoll=new Q().setFromAxisAngle(new V(0,-1,0),.31)
const phoneTipRoll=new Q().setFromAxisAngle(new V(0,-1,0),.70)
const phoneUntwist=phoneBaseRoll.clone().invert()
const thumbAxis=new V(-.62,.67,-.41).normalize()
// The index lies along the battery cover. The other three fingers turn
// around the rim. Separate angles keep the tips outside the display.
const phoneFlex=[.151,.083,.108,.14,.281,1.523,.19,.438,1.543,.127,.209,1.045]
// Narrow the grasp over the 56 mm spindle ball, rolling the outer
// pads further around the shoulders than over the equator.
const knobFlex=[.907,1.04,.64,.875,.86,.52,.75,.807,.58,.67,.79,.52]
// The field spoon is flatter than a door lever. The index and thumb
// pinch the narrow end while the remaining pads wrap its flared tail.
const spoonFlex=[.965,1.849,1.06,1.173,1.77,1.043,.966,1.844,1.009,.484,1.787,.558]
// Resting cascade, in radians from the metacarpal out. The ring and
// little fingers naturally sit deeper in the palm than the index.
const repose=[.18,.308,.148,.259,.411,.206,.335,.517,.267,.387,.602,.326]
const lead=[-.32,-.07,.24,.42],effort=[.73,.98,1,.8]
const thumbWidth=new V().crossVectors(thumbAxis,new V(-.7,-.4,.31)).normalize()
const thumbRest=new Q().setFromRotationMatrix(new M().makeBasis(thumbWidth,thumbAxis,new V().crossVectors(thumbWidth,thumbAxis)))
export function anatomy(){
  const pos=[],uv=[],zone=[],pigment=[],indices=[],plates=[],fit=[],weight=[],joint=[]
  const flesh=new T.Color(0xbe8568),arm=new T.Color(0xaf795f),pad=new T.Color(0xd6a186),flush=new T.Color(0xb36750)
  const nail=new T.Color(0xc68d7c),edge=new T.Color(0xf1d8bd),vein=new T.Color(0x857f70),tint=new T.Color()
  const tmp=new V(),off=new V(),origin=new V(),rot=new Q()
  function vertex(x,y,z,u,v,c,ao,plate,palm,hair,a,b=a,f=0,patternX=x,patternY=y,puff=0){
    // The thermal liner thickens the back of the wrist. Avoid moving
    // the contacting pads away from the grip axis.
    fit.push(patternX,Math.max(-56,patternY),puff)
    const i=pos.length/3
    pos.push(.001*x,.001*y,.001*z);uv.push(.001*u,.001*v)
    zone.push(plate,palm,hair)
    pigment.push(c.r*ao,c.g*ao,c.b*ao)
    joint.push(a,b,0,0);weight.push(1-f,f,0,0)
    return i
  }
  function face(a,b,c){
    if(a!==b&&a!==c&&b!==c)(zone[3*a]>.5?plates:indices).push(a,b,c)
  }
  function join(a,b,cut=false,diagonal=-1){
    for(let j=0;j<a.length;j++){
      if(cut&&j>=20&&j<26)continue
      const n=(j+1)%a.length
      if(j===diagonal){
        face(a[j],b[j],b[n]);face(a[j],b[n],a[n])
      }else{
        face(a[j],b[j],a[n]);face(a[n],b[j],b[n])
      }
    }
  }
  // Radius/ulna taper, carpal creases and thenar eminence. Small changes
  // of the dorsal plane continue into four raised extensor tendons.
  const palm=[
    [-118,43,36,-1],[-96,39,33,0],[-72,36,29,0],[-48,32.8,25,0],[-28,30.4,22,0],[-16,29.6,21.3,0],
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
    const rise=smoothstep(y,25,82),web=smoothstep(y,60,85)
    const pull=bell((y-40)/46),span=.55+.45*smoothstep(y,4,85)
    // Twice as many samples across the extensors. Keep the volar side
    // and the thumb opening on the original 15-degree spacing.
    for(let k=0;k<34;k++){
      const j=k<20?k*.5:k-10
      const t=j*PI/12,a=cos(t),b=sin(t),inner=smoothstep(-b,-.26,.76),back=1-inner
      if(y>15&&y<55&&j>10&&j<16){row.push(-1);continue}
      let x=lerp(signed(a,.85),abs(12-j)/6-1,rise*.807)*w+dx
      x+=(39.8-.023*(y-45)-w-dx)*smoothstep(y,36,49)*smoothstep(a,.77,1)
      // Bend the webs into the widening gaps between the four MCPs.
      if(web)x+=web*(3.61*bell((x+22.5)/6)+1.3*bell(x/7)-1.75*bell((x-22.5)/6))
      // The radial and ulnar styloids sit at different heights.
      const styloid=bell((y+(x>0?11:4))/10)*bell((abs(x)-28)/6)
      x+=Math.sign(x)*styloid*(x>0?2.6:1.62)
      const u=x/w,hair=1-smoothstep(y,-78,22)
      // Match the staggered styloids so the two sides of a bending
      // wrist do not fold along one rigid transverse line.
      const wrist=1-smoothstep(y+3.4*u+2.7*b,-33,24)
      let z=d*signed(b,.89-.39*rise)-2*rise*u*u
      const thumb=bell((x+21)/15)*bell((y-34)/24)*inner
      z-=thumb*10.5+inner*bell((x-26)/11)*rise*3.28
      z+=inner*rise*bell(x/15)*3.65
      // A paired flexor ridge and a shallow radial snuffbox carry
      // the tendons across the cuff into the thumb base.
      const trace=bell((y+16)/38)
      z+=back*trace*(1.76*bell((x+16-.17*y)/5)-1.12*bell((x+24-.1*y)/4))
      z-=inner*trace*(1.4*bell((x-3+.06*y)/5)+.95*bell((x+12+.12*y)/4))
      const seam=bell((y+3+2.4*u)/1.9)+.64*bell((y-5+2*u)/2.6)
      z+=inner*.85*seam+styloid*back*1.66
      z-=inner*bell((x+7+.10*y)/4.3)*bell((y+22)/32)*1.96
      z+=back*bell((x-10+.08*y)/7)*bell((y+42)/38)*1.45
      let tendon=0,knot=0,furrow=0,tension=0,extensor=0
      for(let i=0;i<4;i++){
        const f=digits[i],q=x-f[0]*span+.48*sin(.064*y+f[0])
        // Each tendon emerges at a slightly different height. The
        // little finger extensor sits deeper under the ulnar pad.
        tendon+=bell(q/(3.18+.28*i))*pull*(.72+.28*bell((y-56+7*i)/27)-.023*i)
        furrow+=bell((abs(q)-5.2)/2.8)*pull
        knot+=bell(q/7.2)*bell((y-f[1]+7)/11)
        if(y>32&&back>.5){
          const band=bell(q/5.27)*back
          if(band>tension){tension=band;extensor=1+i*3}
        }
      }
      const valley=back*rise*bell((y-65)/23)*(bell((x+20)/5)+bell((x-1)/5)+bell((x-20)/5))
      // Tributaries of the superficial dorsal venous arch. They cross
      // obliquely above the extensors and disappear before the knuckles.
      const v=back*(1-smoothstep(y,53,78))*(
        .68*bell((x-17-5*cos((y+21)*.05))/3.6)+.57*bell((x+16+2*cos(y*.09))/3.3)+
        bell((y-42)/23)*(.49*bell((x-.49*y+19+.9*cos(.2*y))/3.9)+
        .41*bell((x+.35*y-20+1.8*sin(.11*y))/3.5)))
      z+=back*(1.65*tendon+3.26*knot-.57*furrow)+v*1.17-1.23*valley
      const saddle=bell((y-51)/12)*bell((x+37)/8)
      const yy=y+web*(-1.8-2.64*bell((x+20)/8)+3.5*bell((x+9)/20)-11.6*smoothstep(x,9,36)-4.6*smoothstep(-x,12,41))+5.8*saddle
      const fold=inner*bell((y-56+.23*x)/2.4)
      tint.copy(flesh).lerp(arm,hair).lerp(pad,inner*.86).lerp(flush,.26*thumb+.52*knot+.22*seam).lerp(vein,.51*v)
      row.push(vertex(x,yy,z,x+.38*z,yy,tint,(.99+back*(.079*tendon-.061*furrow)-.24*valley-.23*inner*seam-.19*fold)*
        (1-.61*bell((y+84)/17)),0,inner,hair,wrist>.5?17:0,wrist>.5?16:17,wrist>.5?2*wrist-1:2*wrist,x,yy,
        lerp(5.3+1.4*bell((y+21)/11),.24+back*(2.25+1.35*knot),smoothstep(y,-33,15))))
      // Opponens pollicis originates at the wrist and fills out the
      // thenar mound as the thumb rolls against the hand.
      if(y>=4&&x<0&&inner>.5){
        const opposition=.21*bell((x+24)/19)*bell((y-29)/18)*inner
        const base=4*row[row.length-1]
        weight[base]*=1-opposition;weight[base+1]*=1-opposition
        joint[base+2]=13;weight[base+2]=opposition
      }else if(tension>.02){
        // Fractional MCP influence lifts the corresponding extensor
        // and draws its tendon toward the knuckle as that digit curls.
        const base=4*row[row.length-1],lift=.095*tension*smoothstep(y,32,81)
        joint[base+1]=extensor;weight[base]=1-lift;weight[base+1]=lift
      }
    }
    if(rings.length)join(rings.at(-1),row,y>15&&y<=55)
    if([-96,-48,-16,-4,4,62,74].includes(y))collapse(row,rings.at(-1))
    for(let k=1;k<20;k+=2)remap[row[k]]=remap[row[k-1]]??row[k-1]
    rings.push(row)
  }
  for(let i=1;i<33;i++)face(rings[0][0],rings[0][i],rings[0][i+1])
  const hole=[]
  for(let i=20;i<26;i++)hole.push(rings[11][i])
  for(let j=11;j<16;j++)hole.push(rings[j][26])
  for(let i=26;i>20;i--)hole.push(rings[16][i])
  for(let j=16;j>11;j--)hole.push(rings[j][20])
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
      // Follow the longer index-to-middle web around its radial edge.
      if(i===0&&(j===1||j===11)){px-=1.18;py+=1.46}
      const pz=f[2]+(s>0?13.85-1.52*c*c:12.1)*s
      tint.copy(flesh).lerp(pad,max(0,-s)*.72).lerp(flush,max(0,s)*.31)
      const q=vertex(px,py,pz,px+.4*pz,py,tint,.57+.45*abs(s),0,max(0,-s),0,0,a,(s<0?.23:.12)*abs(s),px,py,.22+3.04*max(0,s))
      if(!j)webs.push(q)
      row.push(q)
    }
    ends.push(row)
  }
  // Split each outer quad along its shorter diagonal, doubling the
  // angular resolution as we turn into the side walls of each digit.
  for(let j=0;j<24;j++){
    const i=j<12?3-(j/3|0):(j-12)/3|0
    const k=j<10?2*j:j+10
    const f=ends[i],b=2*(j%3)+(j<12?0:6),p=top[k],q=top[(k+(j<10?2:1))%34]
    face(p,f[b],f[b+1])
    if(j<10){
      face(p,f[b+1],top[k+1]);face(top[k+1],f[b+1],q)
    }else face(p,f[b+1],q)
    face(q,f[b+1],f[(b+2)%12])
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
    function fingerVertex(xx,yy,zz,shade,keratin,inner,shadeColor,nailLength=0){
      const p=at(xx,yy,zz)
      let start=0,end=id,f=smoothstep(yy,-5,thumb?13.5:9)
      if(!thumb&&yy<a*.5&&inner>0)
        f=lerp(f,smoothstep(yy,-11.8,16),smoothstep(inner,.04,.93))
      if(yy>a*.5){
        const distal=yy>a+b*.5,hinge=distal?a+b:a
        start=id+(distal?1:0);end=start+1
        // The inside of a folded knuckle must distribute its travel
        // over a longer arc than the tendon side. A narrow cubic blend
        // here makes the skin turn back through itself in a pinch grip.
        const halfWidth=distal?6:8
        const volar=clamp((yy-hinge)/(distal?19:25)+.5,0,1)
        f=lerp(smoothstep(yy,hinge-halfWidth,hinge+halfWidth),volar,smoothstep(inner,.07,.67))
      }
      // A nail plate is rigid even at its root next to the DIP crease.
      if(keratin){start=end=id+2;f=0}
      const X=thumb?lerp(p.x,-58+xx,smoothstep(yy,0,16)):x+xx
      const dorsal=smoothstep(zz,-4,7)
      const liner=.19+.36*(1-inner)+dorsal*(1.4+1.43*bell(yy/11)+.7*bell((yy-a)/6))
      return vertex(p.x,p.y,p.z,x+xx+zz*.39,y+yy,shadeColor,shade,keratin,inner,nailLength,start,end,f,
        X,thumb?lerp(p.y,y+yy,smoothstep(yy,0,16)):y+yy,liner)
    }
    const section=[
      [thumb?7:1,thumb?1.32:1.01,thumb?1.25:1.04],[thumb?11:6.8,thumb?1.21:.978,thumb?1.15:1.02],
      [thumb?16:12,thumb?1.096:.922,thumb?1.063:.94],[thumb?20:a*.57,thumb?1.01:.877,thumb?.968:.893],
      [a-8,thumb?.965:.87,thumb?.935:.87],[a-4,thumb?.96:.91,thumb?.93:.899],
      [a-1,thumb?.978:.943,.941],[a+1,thumb?.959:.929,.932],[a+4,.885,.881],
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
        // The collateral ligaments flare on either side of the joint.
        // The distal pulp is offset a fraction towards the middle finger.
        const sweep=thumb?0:(.54-.43*i)*smoothstep(s,a,L)
        const xx=signed(u,.89)*wx*w*.5+.33*u*u*u*crest+sweep
        let zz=signed(h,.91)*w*.5*wz
        // A convex pulp pad and flatter dorsal nail bed, with the
        // proximal tendon continuing onto the first phalanx.
        const band=bell(xx/3.56)*bell((s-a*.47)/13)
        const groove=bell((abs(xx)-3.73)/1.94)*crest
        zz+=max(0,h)*(band*.94-.54*groove)
        // The paired condyles push to the sides of the extensor hood.
        // Leave the opposing pads and the nail bed at their fitted depth.
        zz+=max(0,h)*(.74*bell((abs(xx)-4.86)/2.65)-.23*bell(xx/2.2))*bell((s-a)/5.5)
        zz-=inside*bell((s-L+6)/4.5)*.23
        zz+=max(h,0)*crest*1.91-.91*inside*bell((s-L+8)/6)
        zz+=inside*pinch*1.41-bed*.46
        const flank=bed*bell((abs(xx)-w*.287)/1.31)
        zz+=flank*.69
        tint.copy(flesh).lerp(pad,inside*.84).lerp(flush,.58*crest+.38*bell((s-L+5)/9)+.19*flank)
        const point=fingerVertex(xx,s,zz,1-.124*pinch-.19*flank-.054*inside-.12*groove-.25*abs(u)*(1-smoothstep(s,3,23)),0,inside,tint)
        if(thumb&&s<28){
          // Open the upper saddle into a triangular web. Fade from the
          // anchored palm edge to the thumb metacarpal before its head.
          const web=bell((j-13.7)/(j<14?3.6:2.69))*(1-smoothstep(s,6,28))
          tmp.lerp(off.fromArray(pos,hole[j]*3).multiplyScalar(1000),.74*web)
          tmp.x-=(3.12+.17*(s-7))*web;tmp.y+=1.3*web
          tmp.y-=1.34*bell((j-16)/1.38)*bell((s-11)/3.3)
          tmp.multiplyScalar(.001).toArray(pos,3*point)
          const anchor=.68*web
          weight[4*point]*=1-anchor;weight[4*point+1]*=1-anchor
          weight[4*point+2]=anchor
        }else if(s>a-8&&s<a+8&&h>0){
          // Linear blending flattens a right-angle knuckle. Share the
          // dorsal cap with a half-angle helper, leaving the volar
          // crease free to fold and preserving the contact solution.
          const cap=.36*h*bell((s-a)/5.45)
          weight[4*point]*=1-cap;weight[4*point+1]*=1-cap
          joint[4*point+2]=18+i;weight[4*point+2]=cap
        }
        row.push(point)
      }
      if([1,3,5,7,10,13,15,17].includes(sectionID))collapse(row,prev)
      sectionID++
      // Follow the deep saddle into the first web. The opposite
      // diagonal folds under itself in full thumb opposition.
      join(prev,row,false,thumb&&s===16?15:-1);prev=row
    }
    const tip=fingerVertex(0,L,0,1,0,.44,pad)
    for(let j=0;j<n;j++)face(prev[j],tip,prev[(j+1)%n])
    // Cambered nail plates with a rounded lunula, side folds, cuticle
    // shadow and a narrow pale free edge. All follow the distal bone.
    const widths=[.65,.85,.971,1,.972,.894,.81]
    const nailRows=[14.65,14.09,12.6,8,4,2.26,1.51]
    const crown=[-.68,1.08,.80,.12,-.03,-.15,i===3?-1.52:thumb?-1.11:-1.27]
    const sideFold=[.26,1.64,1.86,1.61,1.19,.95,.13]
    let last
    for(let j=0;j<7;j++){
      const row=[]
      for(let kx=-4;kx<=4;kx++){
        // Plates use the two spare zone channels as local coordinates.
        // Length follows actual row spacing through the narrow cuticle.
        const u=kx/4,v=(14.65-nailRows[j])/13.14,dx=u*widths[j]*w*.283
        const arch=(1.82-3.19*v)*u*u
        const yy=L-nailRows[j]*(thumb?1.09:i===3?.86:1)+arch
        const xx=dx+(thumb?0:(.54-.43*i)*smoothstep(yy,a,L))
        const dz=(j<3?.365:j===3?.369:j===4?.339:j===5?.285:.236)*w
        // Sink both lateral folds into the skin. The centre of the
        // plate rises about half a millimetre clear of its nail bed.
        const fold=u*u*u*u
        const zz=dz-.47*dx*dx/(.54*w)+crown[j]-.25*u*u-fold*sideFold[j]+(j?.39:0)*fold*(1-u*u)*4
        tint.copy(nail).lerp(edge,j>=5?(j===5?.31:.81):j<=2?.34*(1-u*u):.028)
        row.push(fingerVertex(xx,yy,zz,(j===0?.75:1)*(1-.14*u*u),1,u,tint,v))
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
  attr('tailor',fit,3);attr('position',pos,3);attr('uv',uv,2);attr('color',pigment,3);attr('skinZone',zone,3)
  // All 23 joints fit in unnormalized bytes. Keep the weights at full precision.
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(joint,4));attr('skinWeight',weight,4)
  // Switching outerwear truncates the index list before the nail
  // plates. It never rebuilds a buffer or changes material programs.
  g.gloveCount=indices.length
  indices.push(...plates)
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  const small=g.compact=new T.BufferGeometry(),short=[]
  for(let j=0;j<indices.length;j+=3){
    if(j===g.gloveCount)small.gloveCount=short.length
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
  // All 23 transforms fit the same 12 × 12 palette as the original 18.
  const bones=Array.from({length:23},()=>new T.Bone())
  const root=bones[0],arm=bones[16]
  root.name='Carpus'
  // A half-angle helper at the radiocarpal joint prevents linear
  // blend volume loss under large wrist rotations. Same palette size.
  const carpal=bones[17]
  carpal.name='Midcarpal'
  root.add(arm,carpal)
  for(let i=0;i<5;i++){
    const f=digits[i],id=1+3*i
    root.add(bones[id]);bones[id].add(bones[id+1]);bones[id+1].add(bones[id+2])
    bones[id].position.set(f[0]*.001,f[1]*.001,f[2]*.001)
    if(i===4)bones[id].quaternion.copy(thumbRest)
    bones[id+1].position.y=f[3]*.001
    bones[id+2].position.y=f[4]*.001
    bones[id].add(bones[18+i])
    bones[18+i].position.copy(bones[id+1].position)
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
  // All sockets run along local X in the wrist frame. The offset for
  // the utensil seats its 6–8 mm thick handle against the pads.
  function gripCenter(out,radius,mode){
    if(mode==='spoon')return out.set(0,.086,-.022)
    return out.set(0,.085,-radius-.014)
  }
  // This detached palette has a fixed identity wrist. Its immediate
  // children already have their final transforms after local composition.
  function palmJoint(bone){
    bone.updateMatrix()
    bone.matrixWorld.copy(bone.matrix)
    bone.matrixWorldNeedsUpdate=false
  }
  // Middle, distal and helper joints of digits 0–3 only flex around
  // local X and advance along local Y. Carry the parent X column and
  // affine row unchanged. Keep the regular matrices for CPU grip tests.
  function hinge(bone){
    const local=bone.matrix.elements,world=bone.matrixWorld.elements,parent=bone.parent.matrixWorld.elements
    const {x,w}=bone.quaternion,c=1-x*(x+x),s=w*(x+x),distance=bone.position.y
    local[5]=local[10]=c
    local[6]=s;local[9]=-s
    for(let i=0;i<3;i++){
      const y=parent[4+i],z=parent[8+i]
      world[i]=parent[i]
      world[4+i]=y*c+z*s
      world[8+i]=z*c-y*s
      world[12+i]=y*distance+parent[12+i]
    }
  }
  // Save only the local joint rotations during a tap-to-cup transfer.
  // One palette propagation, no second set of bones or clip buffers.
  const tap=Array.from({length:15},()=>new Q())
  let lockedRadius=0,lockedMode
  function pose(mode,pressure,radius,breath,elbowDir,load=0,pointMix=0){
    const force=clamp(pressure,0,1)
    arm.quaternion.setFromUnitVectors(axis,elbowDir)
    carpal.quaternion.identity().slerp(arm.quaternion,.5)
    palmJoint(arm);palmJoint(carpal)
    // A planted grip has no finger sway. Only the forearm bone changes
    // as the elbow takes the load. Re-solve on release or a new radius.
    const transfer=mode==='drink'&&pointMix>0
    const planted=!transfer&&force===1&&(mode==='rung'||mode==='grasp'||mode==='knob'||mode==='spoon'||mode==='drink')
    if(planted&&radius===lockedRadius&&mode===lockedMode)return
    lockedMode=planted?mode:null
    lockedRadius=radius
    if(transfer){
      articulate('point',force,radius,breath,elbowDir,load)
      if(pointMix<1){
        for(let i=0;i<15;i++)tap[i].copy(bones[i+1].quaternion)
        articulate(mode,force,radius,breath,elbowDir,load)
        for(let i=0;i<15;i++)bones[i+1].quaternion.slerp(tap[i],pointMix)
      }
    }else articulate(mode,force,radius,breath,elbowDir,load,mode==='swim'?pointMix:0)
    propagate()
  }
  function articulate(mode,force,radius,breath,elbowDir,load,flow=0){
    const press=mode==='point',flat=mode==='brace',swim=mode==='swim',phone=mode==='phone'
    const rest=mode==='rest',rung=mode==='rung',spoon=mode==='spoon',drink=mode==='drink'
    const knob=mode==='knob',bar=rung||mode==='grasp'||knob||drink,hold=bar||spoon
    const gather=force*(1-force)
    // Passive tendon tension: extending the wrist gathers the loose
    // fingers. Contact poses do not inherit the elbow or gait motion.
    const tension=rest?.33*force+.088*load+.092*elbowDir.z+.031*breath:0
    const wide=hold?clamp((radius-.017)/.011,0,1):1
    for(let i=0;i<4;i++){
      const f=digits[i],id=1+i*3
      const open=press&&i===0
      // Ulnar fingers lead a power grip. Catch up before contact,
      // so the same cylinder tangencies hold at full pressure.
      const p=press?(open?0:.43+.089*i+.041*force+.014*breath):flat||swim||rest?0:
        hold?force+lead[i]*gather*(drink?.58:1):force
      // Signed cross-flow loads the leading edge of a sculling hand.
      // The trailing fingers open a little and separate under less load.
      const pressure=swim?flow*(i-1.5):0
      const flex=open?-.012:swim?.063+.040*i+.028*breath+(.139+.011*i)*load+.021*pressure:
        flat?-.055-.019*load:.114+.054*i+.019*breath+.054*load
      const fan=rest?.54-.33*force-.16*tension:swim?1.17-.76*load-.123*pressure:open?.22:flat?.97:hold?.74:.87
      const seat=bar?(knob?-.24:drink?.185:rung?.12:.057)*p:0
      const roll=rest?(.026*i-.039)*(1+tension):open||hold||phone?0:(.032*i-.036)*(swim?.65*load:1)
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
        else if(spoon)turn=spoonFlex[3*i+j]
        else if(knob)turn=knobFlex[3*i+j]
        else if(press)turn=j===0?1.07:j===1?1.52:1.1
        else if(p>0){
          // Seat the proximal pads first. The middle pair carry most
          // of a suspended load; a bottle needs a lighter squeeze.
          const squeeze=effort[i]*p*(drink?.00068:rung?.00116:.001)
          const pad=f[6]*(j===0?.000466:j===1?.00043:.000415)-squeeze
          // The next knuckle can be past the far edge of a thin handle.
          // Keep its tangent on the same turn as the proximal joint.
          const tangent=Math.atan2(z,-y)+(z<0?2*PI:0)-Math.asin(min(1,(radius+pad)/max(.001,Math.hypot(y,z))))
          turn=clamp(tangent-bent,.04,j===0?1.28:j===1?1.74:1.33)
          if(j<2){
            bent+=turn
            y+=cos(bent)*L;z-=sin(bent)*L
          }
        }
        const loose=rest?repose[3*i+j]+tension*(j===0?.62:j===1?.94:.48)*(.83+.091*i):
          flat?(j===0?flex-.012*i:j===1?.064+.018*load:.022):
          swim?flex*(j===0?1.25:j===1?.85:.48):j===1?flex*1.21:j===2?flex*.58:flex
        // Lead with the proximal joint and let the tip close last.
        // All three segments meet their solved tangents at full force.
        const phase=hold?p+p*(1-p)*(j===0?.22:j===1?.06:-.29):p
        bones[id+j].rotation.set(-lerp(loose,turn,phase),j?0:roll,
          j?0:spread[i]*((1-p)*fan+seat),'ZXY')
      }
    }
    // Opposition rotates the saddle first. The thumb then passes around
    // the *near* side, below the bar, independently of the other fingers.
    // On a narrow handle the thumb closes beside the curled index. On a
    // rail the saddle abducts, moving the thumb pad around the larger arc.
    // Fit the sweep to the skinned pad, not just the underlying bone.
    if(hold){
      const extra=max(0,radius-.028)
      const angle=spoon?.523:.21-.10*wide+45*max(0,.017-radius)-extra*(34-416*extra)
      // Abduct into the next rung. Turn the saddle first and bring
      // the thumb across after the index has started its approach.
      const free=1-force,release=free*(rung?load:0)
      const radial=knob?.016:spoon?-.62:-.52+.30*wide
      toward.set(lerp(-.81,radial,force)-.072*release,
        sin(angle)-(.11+.15*wide)*free+.13*release,-cos(angle)+.08*free+.08*release).normalize()
    }else if(rest){
      toward.set(-.59+.31*tension,.714-.21*tension,-.454-.42*tension).normalize()
    }else toward.set(lerp(-.54,-.186,force),lerp(.77,.115,force),lerp(-.35,-.974,force)).normalize()
    // The lined thumb must clear the protector as well as the glass.
    if(phone)toward.set(-.586,.583,material.userData.gloves?.value?-.544:-.539).normalize()
    if(press)toward.set(-.49,.77,-.398).normalize()
    if(swim)toward.set(-.81+.23*load,.56+.13*load,-.16-.18*load).normalize()
    // Flatten the thenar web against a ledge under load. A cupped
    // swimming thumb would bury its distal pad in the plank.
    if(flat)toward.set(-.81+.23*load,.56+.13*load,-.16+.318*load).normalize()
    width.crossVectors(toward,normal.set(-1,-.47+.15*wide,.12)).normalize()
    normal.crossVectors(width,toward)
    thumb.setFromRotationMatrix(basis.makeBasis(width,toward,normal))
    bones[13].quaternion.copy(thumb)
    const oppose=rest?.27+.69*tension:hold?force-.23*gather:force
    bones[14].rotation.set(-.17-(spoon?.42:.30-.03*wide)*oppose,0,-(spoon?.66:.48-.24*wide)*oppose)
    bones[15].rotation.set(-.15-(spoon?.63:.49-.18*wide)*oppose-.16*load*(1-force),0,-(spoon?.74:.53-.18*wide)*oppose)
    if(phone){
      bones[14].quaternion.multiply(phoneBaseRoll)
      bones[15].quaternion.premultiply(phoneUntwist).multiply(phoneTipRoll)
    }
  }
  function propagate(){
    // The joint limits keep the hinge within a half turn of identity.
    // Normalize the midpoint once, including the thumb's compound bend.
    for(let i=0;i<5;i++){
      const q=bones[2+3*i].quaternion,s=1/sqrt(2+2*q.w)
      bones[18+i].quaternion.set(q.x*s,q.y*s,q.z*s,(1+q.w)*s)
    }
    for(let i=0;i<4;i++){
      const id=1+i*3
      palmJoint(bones[id])
      hinge(bones[id+1]);hinge(bones[id+2]);hinge(bones[18+i])
    }
    // The thumb also opposes, so retain the full compound transforms.
    bones[13].updateMatrixWorld(true)
  }
  return {mesh,rig,pose,gripCenter}
}
