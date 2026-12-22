import {pigeonWires} from './pigeon-wires.js'
import * as T from 'three'
import {landingGear} from './quay.js'
import {levelAt} from './water.js'

// All decking is built in metres. Sections have independent joists, fascia boards
// and braces. The front apron has boards running at right angles to the walks.
export function docks(k) {
  const {box,plane,rod,cyl,beam,ball,wall,floor,ladder,at,shadow,mesh,glow,rand,pick}=k
  const P=Math.PI, H=P/2, TAU=P*2
  const iron=0xb9aca1,black=0x221e1a,oxide=0x986040
  const paint='haul',galv='galvanized'
  const grain=()=>pick([0xc4ae9c,0xfedbb9,0xffead5,0xebd5c1,0xdfccac,0xf8ebdc,0xe0d6cc,0xd0c6be,0xece4df,0xfaf7f2,0xb5b6b8,0x998d7c])
  const pilings=k.pilings=[],decks=k.deckProfiles=[]
  // Tileable three-strand cordage. All strands share one tiny repeated map.
  // The fibres and crevices are sampled in arc length so they follow bends.
  function cordage(){
    const w=256,h=96,rgb=new Uint8Array(w*h*4),bump=new Uint8Array(w*h*4)
    let seed=217185
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      seed=Math.imul(seed,16807)>>>0
      const q=x/w*TAU,p=y/h*TAU,f=3*(p-q)+.023*Math.sin(17*q+4*p)
      const line=Math.sin(f*6+Math.cos(p+q)*.87)
      const fiber=Math.sin(14*f-2.4*Math.sin(q+p))*.4+Math.sin(26*f+7*p)
      const base=Math.pow(.5+.5*Math.cos(f),.37)
      const t=53+166*base+line*12+fiber*11+((seed/4294967295)-.5)*58
      const i=(x+w*y)*4
      rgb[i]=Math.min(255,t);rgb[i+1]=Math.min(255,t*.875);rgb[i+2]=Math.min(255,t*.681);rgb[i+3]=255
      const tilt=Math.sin(f)*.77+Math.sin(f*6+q)*.16+fiber*.12
      bump[i]=128-68*tilt;bump[i+1]=128+75*tilt;bump[i+2]=248-43*tilt*tilt;bump[i+3]=255
    }
    function tex(data,srgb){
      const t=new T.DataTexture(data,w,h)
      if(srgb)t.colorSpace=T.SRGBColorSpace
      t.anisotropy=4;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping
      t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
      return t
    }
    return new T.MeshStandardMaterial({map:tex(rgb,true),normalMap:tex(bump,false),roughness:.91})
  }
  const hemp=cordage()
  function cable(points,r,c,m='plain',n=16,sides=5){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const g=new T.TubeGeometry(curve,n,r,sides)
    if(m==='rope'){
      const {uv,position,normal}=g.attributes,span=curve.getLength()/(r*5.83)
      const colors=new Float32Array(position.count*3)
      for(let i=0;i<uv.count;i++){
        // Wind the three plies around the curve. Keep the final fibres
        // within a millimetre of the nominal rope in the sling seats.
        const u=uv.getX(i)*span,p=position.getY(i),theta=uv.getY(i)*TAU
        const lay=.5+.5*Math.cos(3*(theta-TAU*u))
        const inc=r*(.092*lay-.046+.022*Math.sin(u*9.81+theta))
        position.setXYZ(i,position.getX(i)+normal.getX(i)*inc,p+normal.getY(i)*inc,
          position.getZ(i)+normal.getZ(i)*inc)
        const ao=p<.85?.58:p>1&&p<1.03?.65:.95
        const v=ao*(.89+.085*Math.sin(u*.91))*(.84+.16*lay)
        colors.set([v,v*(p<.85?1.09:.979),v*.948],i*3);uv.setX(i,u)
      }
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      m=hemp
    }else if(m===paint||m===galv){
      const uv=g.attributes.uv,scale=m===paint?1.2:.7
      const length=curve.getLength(),p=points[0]
      for(let i=0;i<uv.count;i++)uv.setXY(i,(p[0]+p[2])%1+uv.getY(i)*TAU*r/scale,p[1]%1+uv.getX(i)*length/scale)
    }
    mesh(g,0,0,0,c,m)
  }
  // Shared socket fastener. Omit the recessed base and hidden back.
  const crown=new T.CylinderGeometry(.82,1,1,6,1,true)
  {
    const indices=Array.from(crown.index.array)
    for(let i=1;i<5;i++)indices.push(0,i,i+1)
    crown.setIndex(indices)
    const {uv,normal}=crown.attributes
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,.38+uv.getX(i)*.062,.63+uv.getY(i)*.012)
      if(i<7)normal.setXYZ(i,0,1,0)
      else normal.setXYZ(i,normal.getX(i),0,normal.getZ(i))
    }
    crown.scale(.011,.008,.011)
  }
  const stud=(x,y,z,rx=0,rz=0)=>mesh(crown,x,y,z,0xc4b8a9,galv,rx,0,rz)
  const bolt=(x,y,z,r=.018)=>cyl(x,y,z,r,.018,0x908373,'metal',6,H)
  // A separate seed keeps the distribution of lights, flotsam and towers
  // independent of the number of scratches or flaking paint chips.
  let patina=0x1a450385
  function wear(){return (patina=Math.imul(patina,1664525)+1013904223>>>0)/4294967296}
  function chip(c,x,y,w,h,col,a=1,n=11) {
    c.globalAlpha=a;c.fillStyle=col
    c.beginPath()
    for(let i=0;i<n;i++){
      const t=TAU*i/n,s=.45+.67*wear()
      c[i?'lineTo':'moveTo'](x+w*s*Math.cos(t),y+h*s*Math.sin(t))
    }
    c.closePath();c.fill();c.globalAlpha=1
  }
  function rivet(c,x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    const color=wear()>.58?'#502514':'#1b1814'
    const rust=c.createRadialGradient(0,0,2,0,0,23)
    rust.addColorStop(0,'#241205f9');rust.addColorStop(.39,'#5722099c');rust.addColorStop(1,'#8e391100')
    c.fillStyle=rust;c.fillRect(-23,-23,46,46)
    if(wear()>.42)chip(c,0,18,4,35,'#422309',.34)
    chip(c,0,1,12,11,color,.96,22)
    if(wear()>.19) {
      c.beginPath();c.arc(0,0,7.5,0,TAU)
      c.fillStyle='#160f0b';c.fill();c.strokeStyle='#eab7768c';c.lineWidth=1;c.stroke()
      c.beginPath();c.arc(0,1.4,5.6,0,TAU)
      c.fillStyle=wear()>.41?'#786855':'#553223';c.fill()
      c.beginPath();c.arc(0,1.4,5.6,-P*.89,-P*.38)
      c.strokeStyle='#dcb783';c.lineWidth=1.4;c.stroke()
      c.rotate(wear()*P)
      c.fillStyle='#29180d';c.fillRect(-3.7,-.77,7.4,1.54)
    }
    c.restore()
  }

  // UV atlas of distinct edge damage, watermarks and rust stains. The
  // transparent parts reveal the native wood normal and roughness maps.
  const strip=160, variants=10
  const scuff=k.canvas(128*variants,1280,c=>{
    const h=1792
    c.scale(128/strip,1280/h)
    const W=strip
    for(let k=0;k<variants;k++){
      c.save()
      c.translate(k*W,0);c.beginPath();c.rect(0,0,W,h);c.clip()
      const v=k===0?rand:wear
      for(let i=0;i<600;i++){
        const x=v()*W,y=v()*h,d=8+v()**4*274
        c.fillStyle=v()<.68?'rgba(31,19,13,'+v()*.53+')':'rgba(250,241,210,'+v()*.35+')'
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+v()*3,y+d*.65); c.lineTo(x+v()*7-4,y+d); c.closePath(); c.fill()
      }
      for(let end of [0,1]){
        c.save()
        if(end){c.translate(W,h); c.rotate(P)}
        const wash=c.createLinearGradient(0,0,0,120+wear()*230)
        wash.addColorStop(0,'#21160992');wash.addColorStop(.23,'#351d1040');wash.addColorStop(1,'#25170600')
        c.fillStyle=wash;c.fillRect(0,0,W,361)
        for(let i=0;i<6;i++){
          const x=v()*W,d=22+v()**2*542
          c.fillStyle='rgba(29,20,13,.94)'
          c.beginPath(); c.moveTo(x,0);c.lineTo(x+4+v()*14,0)
          c.lineTo(x+7,d*.35);c.lineTo(x+7,d*.62);c.lineTo(x,d);c.closePath();c.fill()
        }
        for(let i=0;i<7;i++){
          let x=wear()*W,y=wear()*54
          chip(c,x,y,wear()*11,wear()*28,wear()>.5?'#251006':'#60531e',.18+wear()*.47)
        }
        for(let i=0;i<32;i++)chip(c,2,wear()*h,1+wear()*5,6+wear()*60,'#20170c',.38)
        // Some board ends have rusty holes where a previous fixing pulled out.
        rivet(c,28+wear()*8,44+wear()*10,.95)
        rivet(c,125+wear()*8,47+wear()*10,.92)
        if(wear()<.7)chip(c,71+wear()*36,9+wear()*119,6.45,7.08,'#140f0b',.84)
        c.restore()
      }
      for(let j=0;j<4;j++){
        const xx=wear()*W,yy=wear()*h,span=120+wear()*344
        c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+4,yy+span*.5);c.lineTo(xx-3,yy+span);c.lineTo(xx-2,yy+span*.5)
        c.fillStyle='#25170c9a';c.fill()
      }
      if(k%3!==2){
        const x=wear()*W,y=490+wear()*800
        for(let j=0;j<36;j++) chip(c,x+wear()*88-44,y+wear()*240-120,wear()*11,wear()*45,'#351b0a',.09+wear()*.23)
      }
      for(let i=0;i<460;i++){
        c.fillStyle=wear()>.23?'#130f078a':'#eadbb791'
        c.fillRect(wear()*W,wear()*h,1+wear()*2.5,1+wear()*6)
      }
      // Growth rings part around a knot, with small bark inclusions
      // breaking the light rim. The old wharf boards occasionally carry
      // the worn remains of paint from a dry loading bay or pallet.
      const saved=patina
      if(k===1||k===4||k===7||k===9){
        c.save()
        c.translate(16+wear()*127,240+wear()*1240)
        c.rotate(.145*wear()-.083)
        const w=8+wear()*12,l=w*(1.15+wear()*.94)
        for(let j=14;j>=1;j--){
          const scale=.95+.103*j
          c.beginPath()
          const dr=wear()*.13
          for(let i=0;i<=32;i++){
            const a=i*TAU/32,warp=1+.102*Math.sin(a*3+1.7)+.057*Math.cos(a*6+dr)
            const X=scale*w*warp*Math.sin(a)+j*.45
            const Y=(scale+j*.061)*l*warp*Math.cos(a)
            c[i?'lineTo':'moveTo'](X,Y)
          }
          c.lineWidth=1+1.7*wear()
          c.strokeStyle=j%3?'#3519054c':'#ffe3ae40';c.stroke()
        }
        chip(c,2,0,w,l,'#341907',.69,27)
        chip(c,-1,1,w*.37,l*.94,'#100d09',.8)
        c.restore()
      }
      // Water held in the torn fibres either side of a saw kerf leaves
      // the plank dull and cold until worn through by foot traffic.
      for(let side of [0,1]){
        c.save()
        if(side){c.translate(W,h);c.rotate(P)}
        const rot=c.createLinearGradient(0,0,22,0)
        rot.addColorStop(0,'#191912df');rot.addColorStop(.25,'#34261789');rot.addColorStop(1,'#4d361800')
        c.fillStyle=rot;c.fillRect(0,0,22,h)
        for(let i=0;i<36;i++){
          const x=wear()*18,d=14+wear()*148,y=wear()*h
          c.fillStyle=i%3?'#1f10099a':'#ebca8c5c'
          c.beginPath();c.moveTo(x,y);c.lineTo(x+wear()*3,y+d);c.lineTo(x+wear()*3,y+d*.56);c.closePath();c.fill()
        }
        if(k%3===1||k%3===0){
          const x=wear()>.5?31:127
          const d=142+wear()*370
          for(const shade of [0,1]){
            const X=x+shade*2
            c.beginPath();c.moveTo(X,45);c.lineTo(X+6,d*.35);c.lineTo(X+3,d*.63);c.lineTo(X+8,d)
            c.lineWidth=shade?2:5;c.strokeStyle=shade?'#f4db9952':'#241206cf';c.stroke()
          }
        }
        c.restore()
      }
      if(k===3||k===8){
        c.save()
        c.translate(0,k===3?202:1518);c.rotate(k===3?.053:-.142)
        c.fillStyle=k===3?'#f8c04d8e':'#47808292';c.fillRect(-20,0,220,58)
        c.fillStyle='#ffc77738';c.fillRect(-20,66,220,7)
        c.globalCompositeOperation='destination-out'
        for(let i=0;i<130;i++)chip(c,wear()*W,wear()*78,wear()*8,wear()*42,'#fff',wear()*.96)
        c.restore()
      }
      patina=saved
      c.restore()
    }
  }).map
  // One opaque surface for every tread. Store true dimensions and variant
  // in the integer UV part at the vertices, with the unit-square coordinates
  // inset into each cell. Only the timber UVs and strip UVs interpolate.
  // Side faces carry negative U and retain metric end-grain coordinates.
  const boards=k.mats.wood.clone()
  boards.defines={...k.mats.wood.defines,TT_POOL:1,TT_GRAIN:1,TT_PIER:1,TT_GROUND:1}
  boards.wearMap=scuff
  boards.onBeforeCompile=shader=>{
    shader.uniforms.ttStrip={value:boards.wearMap}
    shader.vertexShader='varying vec2 stripUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      if(uv.x>0.){
        vec2 cell=floor(uv);
        vec2 local=(fract(uv)-.5)*1.25;
        float variant=mod(cell.x,${variants}.);
        stripUv=vec2((variant+.5+local.x*.972)/${variants}.,.5+local.y*.99);
        // Pick a single unbroken timber within the three-board scan. Its
        // photographed longitudinal joins would otherwise bisect a tread.
        float seed=floor(cell.y/512.);
        vec2 span=vec2(floor(cell.x/${variants}.)*.005,mod(cell.y,512.)*.01);
        vec2 base=vec2(.255+.292*mod(seed,3.),fract(.75487*seed));
        base.x+=.07*(fract(.3193*seed)-.5);
        vMapUv=base+local*span/2.65;
        vNormalMapUv=vRoughnessMapUv=vMapUv;
      }else{
        stripUv=vec2(-1.);
      }`)
    shader.fragmentShader='uniform sampler2D ttStrip; varying vec2 stripUv;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 dockCrown=vec2(0.);
      if(stripUv.x>=0. && vViewPosition.z<18.){
        vec4 scar=texture2D(ttStrip,stripUv);
        float mask=scar.a*(1.-smoothstep(9.,18.,vViewPosition.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,scar.rgb,mask);
        roughnessFactor=mix(roughnessFactor,.59+.28*scar.a,mask);
        // Saw-cut timber edges roll off by about 4 mm. The change of
        // normal catches grazing sunlight and the edge of a reflection.
        vec2 band=vec2(fract(stripUv.x*${variants}.),stripUv.y)-.5;
        vec2 rim=smoothstep(vec2(.459,.491),vec2(.486,.495),abs(band));
        float fade=1.-smoothstep(3.,10.,vViewPosition.z);
        // Cross-grain cupping varies with the board, in addition to the
        // worn bevel. Keep the pitch in the tread's local tangent frame.
        float pitch=fract(floor(stripUv.x*${variants}.)*.618)-.5;
        dockCrown=(sign(band)*rim*(.49+.28*scar.a)+vec2(.24*pitch*band.x,0.))*fade;
        float pore=(1.-smoothstep(.002,.04,scar.r))*mask;
        diffuseColor.rgb*=1.-.28*fade*max(rim.x,rim.y);
        roughnessFactor=min(1.,roughnessFactor+.14*pore);
      }`).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(vViewPosition.z<10. && stripUv.x>=0.)
          normal=normalize(normal+tbn[0]*dockCrown.x+tbn[1]*dockCrown.y);
      `)
  }
  function treadUV(uv,i,a,b,w,l,variant,seed){
    uv.setXY(i,Math.round(w*200)*variants+variant+.5+.8*a,Math.round(l*100)+512*seed+.5+.8*b)
  }
  // Keep individual raised nail heads on the landing. On the long wharves
  // small, nearly flush nails come from the weathering layer above.
  function nails(x,y,z,w){
    for(let dx of [-.31,.31]){
      let nx=x+dx*w+(rand()-.5)*.015,nz=z+rand()*.02
      const color=pick([0x7d6652,0x8d5a43,0x5f574d])
      if(z<.243||z>5.18)continue
      cyl(nx,y+.0027,nz,.008,.006,color,'metal',5)
    }
  }
  // Exposed board tips splintered at the edge of the landing.
  const deckTip=new T.BoxGeometry(1,1,1,6,1,1)
  const original=deckTip.attributes.position.clone()
  function tip(x,y,z,w,d,tint){
    const splits=Array.from({length:7},()=>wear()**3*.044),{position:p,uv}=deckTip.attributes
    const t=wear()*.79,u=wear(),variant=Math.floor(wear()*variants)
    for(let i=0;i<p.count;i++){
      const a=original.getX(i),b=original.getY(i),c=original.getZ(i)
      const split=splits[Math.round(6*(a+.5))]
      p.setXYZ(i,a*w-(b>0?a*.006:0),b*.096-(b>0&&c<0?split*.17:0),d*c+(c<0?split:0))
      if(i>=8&&i<22)treadUV(uv,i,a,c,w,d,variant,Math.floor(121*u))
      else uv.setXY(i,t-2+(i<8?b*.096:a*w)/2.65,u+(i>=36?b*.096:c*d)/2.65)
    }
    deckTip.computeVertexNormals()
    mesh(deckTip,x,y-.048,z,tint,boards)
  }
  // The shallow service walks sit on a continuous dark substrate. Build each
  // plank's two exposed ends and top face, sharing one underside per segment.
  const board=new T.BoxGeometry()
  const flat=board.attributes.position.clone()
  const closed=board.index
  const shallow=new T.BufferAttribute(closed.array.slice(0,18),1)
  const shade=new T.BufferAttribute(new Float32Array(72),3)
  board.setAttribute('color',shade)
  function plank(x,y,z,w,d,c,service=false,along=false,pitch=0,flip=false){
    const {position,uv}=board.attributes
    const u=(x*8.77+y*4.19+z*1.35)%1-2,t=(x+y*4.3+z*3.13)%1
    const strip=Math.floor(wear()*variants),seed=Math.floor(121*wear())
    const height=along?.096:.09
    board.setIndex(service?shallow:closed)
    // Unused vertices on the covered sections never enter the static batch.
    for(const a of Object.values(board.attributes))a.count=service?12:24
    for(let i=0;i<position.count;i++){
      const a=flat.getX(i),b=flat.getY(i),e=flat.getZ(i)
      const top=i>=8&&i<12
      const ao=top?1:b<0?.31:.65
      shade.setXYZ(i,ao,ao,ao)
      // Millimetres of end-check and a slightly racked cut edge, shared
      // by all three faces at the corner. Keep the support plane intact.
      const split=((seed*29+(a>0?37:0)+(e>0?63:0))%109)/109
      const trim=split**3*(service?.033:.025)
      position.setXYZ(i,a*(w-(along?0:trim)),b*height,e*(d-(along?trim:0)))
      if(top){
        const s=flip?-1:1
        if(along)treadUV(uv,i,a,e*s,w,d,strip,seed)
        else treadUV(uv,i,e,a*s,d,w,strip,seed)
      }else{
        const side=i<8?e*d:a*w
        if(i>=12&&i<16)uv.setXY(i,u+(along?a*w:e*d)/2.65,t+(along?e*d:a*w)/2.65)
        else uv.setXY(i,u+b*height/2.65,t+side/2.65)
      }
    }
    mesh(board,x,y-height*.5,z,c,boards,pitch)
  }
  function deck(x,z,w,l,detail=1,along=false,y=1){
    const count=along?Math.ceil(w/.22):Math.ceil(l/(detail===0?.293:.221))
    const step=(along?w:l)/count, close=detail>1
    if(detail===0)box(x,y-.086,z,w-.065,.024,l-.02,0x554533,'timber')
    // Retain only the board seams and millimetres of camber for the boots.
    const seams=new Float32Array(count),rise=new Float32Array(count)
    let previous=0
    for(let i=0;i<count;i++){
      const shift=along && i<count-1?(wear()-.5)*.058:0
      const p=(i+.5-count*.5)*step+(shift+previous)*.5,t=y+(rand()-.56)*(close?.018:.009),a=(rand()-.5)*.035
      const b=step-(along?.013:.006)-rand()*.011+shift-previous
      seams[i]=p+b*.5;rise[i]=t-y
      previous=shift
      if(along){
        let end=z-l/2+a*5.13,mid=z+.34+(rand()-.5)*.046
        for(let [s,f] of [[end,mid-.008],[mid+.007,z+l/2]]){
          let xx=x+p,zz=(s+f)/2
          if(s===end) {
            const tone=grain()
            tip(xx,t,zz,b,f-s,i%5===4?0xa4a9ab:i%7===0?0xe2dedc:tone)
          }
          else plank(xx,t,zz,b,f-s,grain(),false,true)
          rand() // preserve the fixed district seed for the remaining blocks
          nails(xx,t,s+.079,b);nails(xx,t,f-.094,b)
          if(s===end) {
            nails(xx,t,1.86,b)
            if(i%3===1||i%7===0){
              // Tiny curled slivers at the cut tips and flakes of bark.
              const nx=xx+(.42-wear()*.84)*b
              beam([nx,t+.006,s+.05],[nx+.007,t+.016,s+.03+.097*wear()],.006,.005,0xf1dab5,'wood')
            }
            if(i%6===3){
              const nx=xx+.026,cz=.367+.487*wear()
              plane(nx,t+.008,cz,.067,.121,0xc68642,'leaf',-H,0,TAU*wear())
            }
          }
        }
      }else{
        const width=w-.014-rand()*.014,tone=grain()
        plank(x+a,t,z+p,width,b,tone,detail===0,false,0,close?rand()<.35:wear()<.5)
      }
    }
    const base=floor(x,y,z,w,l,detail===1?'wet':'wood')
    const axisX=along !== (Math.abs(Math.sin(k.yaw()))>.5)
    decks.push({base,seams,rise,axisX,step})
    wall(x,y-.102,z,w,.199,l)
    for(let s of [-1,1]){
      box(x+s*(w/2-.12),y-.203,z,.146,.234,l,0xc5aa90,'timber')
      if(detail) box(x+s*(w/2-.033),y-.17,z,.048,.145,l,grain(),'wood')
    }
    if(w>1.8) box(x,y-.18,z,.154,.18,l,0x7e6f67,'timber')
  }
  // The bottom rows of the pilings follow the old high-water mark. The wet
  // timber darkens irregularly into algae growth above the tidal zone.
  const postGeo=new T.BoxGeometry(1,1,1,1,3,1)
  const postSource=postGeo.attributes.position.clone()
  // Pilings are driven into the pavement. Their bottom caps are buried.
  postGeo.setIndex(Array.from(postGeo.index.array.filter((_,i)=>i<42||i>=48)))
  const capValue=new T.Color(),postColor=new T.Color()
  postGeo.setAttribute('color',new T.BufferAttribute(new Float32Array(postSource.count*3),3))
  function agedPost(x,z,y,width,tint,damp,detail){
    const {position:p,uv,color}=postGeo.attributes
    const fade=.115+damp*.127,phase=x+z*3,offset=wear()*.8
    capValue.set(tint)
    for(let i=0;i<postSource.count;i++){
      let a=postSource.getX(i),b=postSource.getY(i),c=postSource.getZ(i)
      const noise=Math.cos(a*2.52+c*4.8+phase)*.047
      const deckTop=b>.49
      let height=deckTop?y:b<-.49?-1.81:Math.min(y-(b>0?.031:.058),fade+noise+(b>0?.231:0))
      if(deckTop)height+=noise*.24
      const shrink=deckTop?.977:1
      p.setXYZ(i,width*a*shrink,height,width*c*shrink)
      uv.setXY(i,offset+(i<16?c:a)*width/2.8,(i>=16&&i<24?c*width:height)/2.8)
      if(deckTop)postColor.copy(capValue).multiplyScalar(.95+noise*2)
      else if(b<-.49)postColor.setRGB(.072,.102,.048)
      else if(b<0)postColor.setRGB(.38+noise,.486+noise,.165+noise)
      else postColor.copy(capValue).multiplyScalar(.64+noise*3)
      color.setXYZ(i,postColor.r,postColor.g,postColor.b)
    }
    postGeo.computeVertexNormals()
    mesh(postGeo,x,0,z,0xffffff,'timber')
    // Strings of dead reeds occasionally snag against the wake-facing edges.
    if(detail&&wear()<.43){
      const h=fade+.058
      for(let j=0;j<6;j++){
        const a=(j%4)*H
        const p=width*.522
        const w=.043+wear()*.047
        plane(x+p*Math.sin(a)+(wear()-.5)*.086*Math.cos(a),h*(.42+.26*wear()),z+p*Math.cos(a),w,h*(1+wear()*.8),0xac945b,'leaf',-.13,a,P+wear()*.31)
      }
    }
  }
  function pile(x,z,height=1.08,width=.16,detail=1,ground=1){
    const y=height+1,point=k.world(x,0,z)
    pilings.push([point.x,point.z,width*.66])
    agedPost(x,z,y,width,grain(),rand(),detail)
    if(height>0){
      wall(x,1+height/2,z,width,height,width)
      if(detail>0){
        shadow(x,ground+.011,z,.42,.45,.67)
        if(rand()>.5) {
          box(x,y-.063,z,width+.008,.049,width+.008,iron,'iron')
          bolt(x,y-.063,z+width/2+.005,.014)
        }
      }
    }
    if(detail && rand()<.55 && y>.83) {
      box(x,ground-.229,z,width+.024,.11,width+.024,0xb29b88,'iron')
      bolt(x,ground-.222,z+width/2+.014,.026)
    }
  }
  // Thread a continuous lashing instead of stacking identical rings. The
  // line leaves the hitch under tension at the downstream shoulder.
  function hitch(x,y,z,wide=false){
    const w=wide?.093:.085,pts=[]
    for(let i=0;i<=2;i++){
      const h=y-.037+.032*i
      pts.push([x+w,h,z-w],[x+w,h+.006,z+w],[x-w,h+.014,z+w],[x-w,h+.022,z-w])
    }
    pts.push([x+w,y+.058,z-w],[x+w,y+.061,z+.061],[x+w,y-.043,z+.098],[x+w+.013,y-.128,z+.105])
    cable(pts,.0145,0xf4debc,'rope',31,3)
  }
  function rail(x,z1,z2,y1=1,y2=1,kind=0,detail=true){
    const d=z2-z1,mid=(z2+z1)*.5,top=(y1+y2)/2+1
    const segments=y1===y2?1:4
    for(let j=0;j<segments;j++){
      const u=(j+.5)/segments
      wall(x,y1+(y2-y1)*u+.5,z1+d*u,.091,kind===2?.92:1.035,Math.abs(d)/segments)
    }
    if(!kind){
      const offset=x>0?-.101:.101
      for(let h of [.99,.51]){
        beam([x+offset,y1+h,z1-.047],[x+offset,y2+h,z2+.047],.066,.105,grain(),'wood')
        if(detail)for(const z of [z1,z2]){
          const u=z===z1?.03:-.03,y=(z===z1?y1:y2)+h,side=Math.sign(offset)
          box(x+offset+side*.034,y,z+u,.008,.089,.079,0x796351,paint)
          cyl(x+offset+side*.046,y,z+u,.017,.017,0xbda994,galv,6,0,0,H)
        }
      }
    } else if(kind===1) {
      const stock=z1<-50?0xb39772:z1<-20?0xa85d35:0xcabfb1
      rod([x,y1+.972,z1],[x,y2+.972,z2],.035,stock,paint,7)
      rod([x,y1+.382,z1],[x,y2+.382,z2],.018,0xaba098,galv)
      if(detail) {
        const t=.27+.31*rand()
        const y=y1+(y2-y1)*t+.972,p=z1+d*t
        cyl(x,y,p,.046,.113,0xb58360,paint,8,H)
        for(const s of [-1,1]){
          const q=s<0?z1:z2
          cyl(x,y1+.972,q-s*.096,.049,.058,0xb8a295,'iron',7,H)
          stud(x,y+.046,p+.031*s)
          stud(x,y1+1.021,q-s*.098)
        }
      }
    } else {
      const dip=.135+rand()*.147
      cable([[x,y1+.933,z1],[x,top-dip-.067,mid],[x,y2+.933,z2]],.019,0xf4dfbd,'rope',8,5)
      if(detail){
        hitch(x,y1+.933,z1,x*x<1)
        box(x,y1+.471,z1,.17,.078,.168,0xb79576,'iron')
        cable([[x,y1+.471,z1],[x,top-dip*.64-.529,mid],[x,y2+.471,z2]],.015,0xcbb496,'rope',7,4)
      }
    }
  }
  function braces(x,z0,z1,y0=1,y1=1){
    // Shoulders meet the actual sloping girder in each bay. Stagger the
    // braces to opposite cheeks so the timbers clear one another.
    const Y=.5*(y0+y1)-.23,m=.5*(z0+z1)
    beam([x-.062,.126,z0],[x-.062,Y,m],.092,.104,0xaa9581,'wood')
    beam([x+.062,.126,z1],[x+.062,Y,m],.092,.104,0x9d8670,'wood')
    box(x,Y-.056,m,.239,.104,.233,0x785e4c,'iron')
  }
  // Extruded serrated rungs, welded through the side tubes. Index a
  // single open-ended section with a pair of raised anti-slip shoulders.
  const rung=(()=>{
    const profile=[[-26,-18],[26,-18],[26,17],[22,22],[16,17],[-16,17],[-22,22],[-26,17]]
    const p=[],uv=[],idx=[],colors=[]
    let d=0
    for(let i=0;i<profile.length;i++){
      const [z,y]=profile[i]
      if(i)d+=Math.hypot(z-profile[i-1][0],y-profile[i-1][1])
      for(let j=0;j<2;j++){
        const x=j?.287:-.287
        p.push(x,y*.001,z*.001)
        uv.push(.42+d*.001/.7,.47+x/.7)
        const a=y<0?.39:y<20?.66:1
        colors.push(a,a,a)
      }
      const a=i*2,b=((i+1)%profile.length)*2
      idx.push(a,a+1,b,b,a+1,b+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  })()
  const rungUV=rung.attributes.uv.clone()
  function seaLadder(x,z,yaw){
    at(x,0,z,yaw,()=>{
      for(let s of [-1,1]){
        const u=s*.292,tone=z<-30?0xb9996b:z>0?0xf0ca77:0xcbc5b6
        cyl(u,.24,.156,.032,2.774,tone,paint)
        const hook=[]
        for(let i=0;i<=6;i++)hook.push([u,1.624+.151*Math.sin(i*P/6),.005+.151*Math.cos(i*P/6)])
        cable(hook,.032,tone,paint,6,7)
        cyl(u,1.32,-.146,.032,.614,tone,paint,7)
        cyl(u,1.012,-.146,.076,.031,0x956b50,paint,8,0,0,0,.064)
        shadow(u,1.009,-.146,.243,.227,.5)
        for(let t of [-1,1])stud(u+.045*t,1.031,-.146+.009*t)
        for(let y of [1.453,1.536])cyl(u,y,.156,.034,.059,0xe4a538,paint,8)
        // Stand-off brackets fix the spreaders back to the wharf fascia.
        box(s*.292,.763,.02,.046,.061,.305,0x968777,'iron')
        box(s*.292,.763,-.072,.127,.152,.048,0xb49b7e,'metal')
      }
      for(let i=-4;i<=3;i++){
        const c=i<0?0x938765:i===0?0x758053:i===3?0xf6deaf:0xb5b19f
        const u=(i*.428+z*.195)%1,v=(i*.555+x*.832)%1
        for(let j=0;j<rungUV.count;j++)rung.attributes.uv.setXY(j,u+rungUV.getX(j),v+rungUV.getY(j))
        mesh(rung,0,.06+i*.286,.156,c,i>0?galv:'iron',0,i%2?P:0)
      }
      // A swimmer sees the rescue mark just below the landing.
      box(0,.762,.007,.585,.062,.03,0x766357,'iron')
      box(0,.762,.031,.276,.173,.024,0x573d21,'iron')
      label(0,.762,.044,.265,.166,388,133,120,84)
      ladder(0,0,.48,0,1,-.59)
    })
  }
  function row(x,z0,z1,num,kind,detail=1){
    const step=(z1-z0)/num
    for(let i=0;i<=num;i++){
      let z=z0+i*step
      const height=(kind<0?(i%3?.046:.31):1.07)+rand()*.078
      pile(x,z,height,.148,detail)
      if(i===0&&kind>=0&&(detail===0||Math.abs(z0)>7))
        beacon(x,1+height,z,.148)
      if(i){
        if(kind>=0)rail(x,z-step,z,1,1,kind,detail)
        if(detail && rand()<.58)braces(x,z-step,z)
      }
    }
  }

  // The landing and electrical station
  deck(-5,3.15,5.2,6.3,3,true)
  for(let z of [.093,1.84,3.49,4.68,6.15])box(-5,.808,z,5.2,.194,z===3.49?.264:.161,0xe4c5a2,'timber')
  for(let x of [-7.46,-2.535]){
    const left=x<-5,z0=left?.099:.455,z1=left?1.82:2.59
    pile(x,z0,1.152,.229)
    pile(x,z1,1.235,.273)
    const sx=x+(left?.144:-.144)
    box(x,2.051,z0,.237,.056,.237,0x9f8a74,'iron')
    for(let z of [z0,z1]) {
      const edge=z===z0?.119:.138
      box(x,1.975,z+edge,.137,.161,.018,0xbf9d76,'iron')
      cyl(x,1.975,z+edge+.014,.061,.033,0xb39978,'metal',10,H)
      bolt(x,2.051,z+edge+.014,.017)
    }
    cable([[sx,1.31,z0],[sx,1.242,z0+.487],[sx,1.227,z1-.862],[sx,1.31,z1]],.013,0x24211d,'plain',10)
    for(let y of [1.325,1.684]){
      box(sx,y,(z0+z1)/2,.072,.122,z1-z0+.325,grain(),'wood')
      for(let z of [z0,z1]){
        const end=left?1:-1
        box(sx+end*.037,y,z,.009,.092,.13,0x9a745b,'iron')
        cyl(sx+end*.045,y,z,.027,.009,0xb8a28c,'metal',10,0,0,H)
        cyl(sx+end*.055,y,z,.017,.017,0x6a4a32,'metal',6,0,0,H)
      }
    }
    cyl(x,1.975,(z0+z1)/2,.04,z1-z0+.24,0xc39a70,paint,11,H)
    for(let z of [z0+.155,z1-.179,z0+.651])cyl(x,1.975,z,.053,.068,0xbb9b89,'iron',10,H)
    wall(x,1.53,(z0+z1)/2,.215,1.02,z1-z0)
    if(!left) row(x,4.27,6.155,1,0)
    pile(x,4.68,-.113,.19)
  }
  for(let x of [-6.34,-4.95,-3.44]){
    pile(x,.11,-.103,.186)
    beam([x,.1,.21],[x+.97,.744,.21],.112,.121,0xab9481,'timber')
  }
  // Preserve the seeded distribution of all subsequent details after the
  // three flat water decals were replaced by the wet-surface material.
  for(let i=0;i<3*37;i++)rand()

  // Faded enamel, salt pitting and worn edges, generated only once per rig
  // The last 128 pixels carry labels, reflective ladder markings and
  // the solar cell laminate. All hardware uses the same enamel batch.
  const enamel=k.canvas(512,512,(c,atlasWidth,h)=>{
    const w=384
    c.fillStyle='#a9a694';c.fillRect(0,0,w,h)
    for(let i=0;i<23500;i++) {
      let x=rand()*w,y=rand()*h,e=Math.min(x,w-x,y,h-y)
      c.globalAlpha=rand()*.72
      c.fillStyle=pick(['#554a37','#bab08a','#55554b','#978f7e'])
      c.fillRect(x,y,rand()*4,rand()*8)
      if(e<11 || rand()<.009){
        c.fillStyle=pick(['#713c1f','#35231a','#ab5926'])
        c.fillRect(x,y,rand()*13,rand()*12)
        if(rand()<.3){ c.globalAlpha*=.34; c.fillRect(x,y,rand()*4,15+rand()*109) }
      }
    }
    c.globalAlpha=.83
    c.fillStyle='#302e25';c.fillRect(58,380,258,72)
    c.fillStyle='#dfcdaa';c.font='bold 23px monospace';c.fillText('FLOOD CONTROL',91,410)
    c.font='bold 17px monospace';c.fillText('LES  /  PUMP',101,438)
    for(let i=0;i<9;i++){
      c.fillStyle='#2d251c';c.fillRect(45+i*32,54,17,21)
    }
    // Rust creeps out from screw holes, rolled edges and switch barrels.
    function stain(x,y,r,depth){
      const f=c.createLinearGradient(x,y-r,x,y+depth)
      f.addColorStop(0,'#35190800');f.addColorStop(.19,'#54200baf')
      f.addColorStop(.55,'#9742105d');f.addColorStop(1,'#61260000')
      c.fillStyle=f;c.fillRect(x-r,y-r,r*2,depth+r)
      for(let i=0;i<25;i++){
        const t=x+(wear()-.5)*r*1.6
        c.fillStyle=f;c.fillRect(t,y+3,1+wear()*3,depth*(.6+wear()*.67))
      }
      for(let i=0;i<105;i++){
        const u=wear()*TAU,d=wear()**2*1.7*r
        const xx=x+d*Math.sin(u),yy=y+d*Math.cos(u)*.9
        const col=d>r?'#bb5b22':i%3===0?'#76310e':'#431b09'
        if(i%5===0)chip(c,xx,yy+1.3,2+wear()*2,2+wear()*2,'#d6b588',.68,7)
        chip(c,xx,yy,.82+wear()*3.9,.82+wear()*3.1,col,.25+wear()*.72,7)
      }
    }
    for(let x of [19,361])for(let y of [28,467])stain(x,y,14,86)
    for(let n=0;n<19;n++)stain(4+wear()*w,wear()>.52?8:509,4+wear()*11,21+wear()*94)
    for(let n=0;n<8;n++)stain(4+wear()*12+(n%2?360:0),wear()*h,6+wear()*8,58+wear()*128)
    for(let x of [113,192,271])for(let y of [136,213,287]){
      const v=c.createRadialGradient(x,y+8,14,x,y+8,48)
      v.addColorStop(0,'#291303de');v.addColorStop(.61,'#30201581');v.addColorStop(1,'#47270f00')
      c.fillStyle=v;c.fillRect(x-48,y-42,96,102)
      if(wear()<.5)stain(x-16+wear()*38,y+22,7,90)
    }
    c.save()
    c.translate(30,312);c.rotate(-.095)
    c.fillStyle='#312b22';c.fillRect(-5,-4,56,52)
    c.fillStyle='#d0a642';c.beginPath();c.moveTo(0,43);c.lineTo(23,0);c.lineTo(46,43);c.closePath();c.fill()
    c.fillStyle='#352916';c.beginPath()
    c.moveTo(24,9);c.lineTo(14,29);c.lineTo(23,27);c.lineTo(21,39);c.lineTo(32,20);c.lineTo(22,22);c.closePath();c.fill()
    for(let j=0;j<72;j++){c.fillStyle='#9280699e';c.fillRect(wear()*49,wear()*48,1+wear()*2,1+wear()*2)}
    c.restore()
    for(let i=0;i<190;i++){
      const x=28+wear()*308,y=wear()*h
      c.strokeStyle=i%2?'#d1b78d52':'#4e2b1d4b';c.lineWidth=wear()*1.8
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(wear()-.5)*37,y+wear()*42);c.stroke()
    }
    const saved=patina
    c.save();c.translate(384,0)
    c.fillStyle='#514538';c.fillRect(0,0,128,h)
    c.fillStyle='#a69a7f';c.fillRect(2,2,124,127)
    c.fillStyle='#111c29';c.fillRect(7,7,114,117)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=10+i*28,y=10+j*29
      c.fillStyle=wear()>.43?'#263c57':'#2d4058'
      c.fillRect(x,y,25,26)
      c.fillStyle='#7d90a8'
      for(let r=3;r<26;r+=4)c.fillRect(x,y+r,25,.56)
      c.fillStyle='#9eabb6';c.fillRect(x+11,y,1.4,26)
    }
    c.fillStyle='#e9aec12c';c.beginPath();c.moveTo(7,7);c.lineTo(7,72);c.lineTo(92,7);c.fill()
    c.fillStyle='#e8b951';c.fillRect(2,131,124,88)
    c.fillStyle='#251e13'
    c.font='bold 25px sans-serif';c.textAlign='center'
    c.fillText('RESCUE',64,163,113);c.fillText('LADDER',64,191,113)
    c.fillRect(5,202,118,6)
    for(let j=0;j<3;j++){
      const y=220+j*51
      c.fillStyle='#162421';c.fillRect(2,y,124,51)
      c.fillStyle='#cee6d3';c.font='bold 36px monospace'
      c.fillText(['A-07','B-03','A-21'][j],64,y+38)
      for(let x of [10,118])rivet(c,x,y+26,.33)
    }
    // Inspection slip on the surviving hand-operated flood pump.
    c.fillStyle='#d7c895';c.fillRect(2,380,124,129)
    c.fillStyle='#803222';c.font='bold 21px sans-serif';c.fillText('SHIFT LOG',64,407,112)
    for(let i=0;i<4;i++) {
      const y=418+i*22
      c.fillStyle='#a7896a';c.fillRect(8,y+12,114,1)
      c.fillStyle='#37251b';c.font='italic bold 15px serif'
      c.fillText(['Tue   6am   KL','Wed   7am   TJ','Thu    6am   JR','Fri   MANUAL'][i],64,y+9,109)
    }
    for(let i=0;i<1350;i++){
      c.fillStyle=i%3?'#391b0d59':'#dac6925d';c.fillRect(wear()*127,wear()*h,wear()*2.6,wear()*4.3)
    }
    c.restore();patina=saved
  },{roughness:.69,metalness:.21,normalMap:k.mats.iron.normalMap,normalScale:new T.Vector2(.52,.52)})
  function label(x,y,z,w,h,u,v,s,t,tilt=0,turn=0){
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,(u+s*uv.getX(i))/512,1-(v+t*(1-uv.getY(i)))/512)
    mesh(g,x,y,z,0xffffff,enamel,tilt,0,turn)
  }
  // Reused emergency route lamps. Mounted high on the post and fed by
  // a small trickle charger, with sealed cells under a folded drip cap.
  function beacon(x,y,z,size=.16){
    const half=size*.5
    box(x,y+.009,z,size+.018,.03,size+.018,0x525048,'metal')
    box(x,y+.056,z,.127,.072,.127,0x292c29,'iron')
    box(x,y+.119,z,.118,.066,.118,0xf8a148,glow(0xffffff,3.34))
    for(const sign of [-1,1])box(x+sign*.06,y+.118,z,.014,.087,.023,0x5e5045,'iron')
    box(x,y+.17,z,.184,.028,.184,0x7e7661,'metal')
    label(x,y+.185,z,.17,.17,386,2,122,126,-H)
  }
  function control(x,z,yaw,id){
    at(x,1.897,z,yaw,()=>{
      box(0,0,0,.411,.535,.217,0xefdec0,'iron')
      for(const y of [-.195,.183])box(0,y,-.128,.458,.066,.067,0x9e8e7c,'metal')
      box(0,-.371,-.111,.113,1.218,.144,0x826c57,'iron')
      box(0,-.751,.035,.136,.032,.09,0x997e65,'metal')
      for(let n=0;n<5;n++)box(-.209,.075+n*.025,.006,.013,.012,.137,0xd9b69d,'iron',0,0,.3)
      box(0,0,.116,.411,.533,.023,0x624832,'metal')
      box(0,0,.136,.398,.518,.028,0xaa9b81,'metal')
      label(0,0,.151,.398,.518,1,1,381,510)
      label(.101,-.189,.152,.139,.053,388,221+id*51,120,48)
      if(!id){
        label(-.031,-.112,.154,.137,.133,387,381,121,126,0,-.077)
        box(-.039,-.048,.156,.047,.024,.002,0x998a70,'plain',0,0,.15)
      }
      box(0,.276,0,.436,.019,.321,0xf5cfad,'iron')
      box(0,.26,.158,.436,.032,.012,0xd2b39c,'iron')
      box(0,-.473,.010,.267,.023,.126,0x9d8873,'metal')
      for(let side of [-1,1])bolt(side*.102,-.472,.071,.0084)
      for(let s of [-1,1]) {
        for(let h of [-.184,.184]) {
          cyl(s*.199,h,.129,.022,.076,0x684833,'metal',7)
          bolt(s*.163,h*1.2,.155,.012)
        }
      }
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        const x=-.081+i*.081,y=.121-j*.077
        cyl(x,y,.156,.03,.018,0x35291f,'metal',7,H)
        cyl(x,y,.172,.022,.015,0xa8957a,'metal',7,H)
        const lit=(j?i===0?0xffa321:0xff2210:i===2?0x47ceeb:0x321c10)
        ball(x,y,.184,.016,.016,.013,lit===0x321c10?0x1a0e08:lit,glow(0xffffff,3.34),6)
        if(j>0)ball(x,y+.006,.196,.006,.006,.005,0xffddaf,glow(0xffffff,3.34),4)
      }
      for(let i of [-1,0,1]){
        const x=i*.097
        cyl(x,-.298,0,.034,.063,0x504438,'metal',6)
        cable([[x,-.315,0],[x-.021,-.415,.025],[x*.61,-.614,.039],[x*.49,-1.18,.05]],i===1?.023:.017,i?0x181719:0xa44627,'plain',11)
      }
      box(-.224,-.059,0,.055,.083,.141,0x756949,'metal')
      rod([-.25,-.05,0],[-.303,.08,.022],.015,0x342b22,'metal')
      ball(-.303,.08,.022,.027,.039,.03,0xa5361f,'metal')
      wall(0,0,0,.4,.56,.3)
    })
  }
  beacon(-7.46,2.152,.099,.229)
  beacon(-2.535,2.152,.455,.229)
  seaLadder(-2.403,3.537,H)
  control(-7.309,1.973,1.261,0)
  control(7.623,-12.15,-1.13,1)
  control(-7.62,-24.99,1.37,2)

  // Hemp line coiled on the landing. The return tail goes over the coil.
  function coil(x,z,yaw,heavy=false){
    at(x,0,z,yaw,()=>{
      shadow(0,1.011,0,1.145,.936,.91)
      const pts=[]
      for(let i=0;i<=166;i++){
        const a=i*TAU/20
        const f=(i/20),layer=f>5.3?f-5.3:0
        const r=.093+.035*(f-2*layer)+.009*Math.sin(a*1.17)+.006*Math.cos(3*a)
        const h=1.018+.035*Math.min(1,layer*1.7)+.002*Math.sin(a*1.8)
        pts.push([Math.sin(a)*r*1.28+.019*Math.cos(2*a),h,Math.cos(a)*r+.023*Math.cos(3*a)])
      }
      pts.push([.238,1.084,-.102],[.411,1.027,.087],[.117,1.086,.124],[-.331,1.065,-.057],[-.437,1.025,-.052],[-.467,1.019,.072],[-.55,1.026,.277],[-.518,1.02,.474])
      cable(pts,.0175,0xf3ead7,'rope',heavy?233:119,heavy?5:4)
      if(heavy){
        cable([[0,1.018,.093],[.048,1.101,.017],[-.307,1.102,.078],[-.358,1.055,.114],[-.399,1.03,.332],[-.247,1.074,.256],[-.131,1.118,.076],[-.181,1.095,-.161],[-.318,1.028,-.364],[-.143,1.026,-.339],[.131,1.087,-.159],[.331,1.077,.119],[.477,1.025,.262],[.497,1.027,.109],[.395,1.031,.079]],.016,0xdfd2bc,'rope',67,5)
        for(let i=0;i<22;i++){
          const x=-.518+(rand()-.5)*.036
          rod([x,1.023,.455],[x+.062*(rand()-.5),1.018,.54+rand()*.073],.0025,0xc4b492,hemp,3)
        }
      }
    })
  }
  coil(-6.751,.858,.19,true)
  // Worn two-horn cleats at the tie-up points. Both feet sit on the
  // same backing plate, flush with the high edge of the decking.
  function cleat(x,z){
    box(x,1.006,z,.103,.021,.253,0x907967,'iron')
    for(let s of [-1,1]){
      beam([x,1.011,z+s*.05],[x,1.063,z+s*.066],.034,.032,0xbead9e,'metal')
      cyl(x,1.021,z+s*.103,.011,.012,0xc9bca9,'metal',5)
      beam([x,1.057,z],[x,1.079,z+s*.183],.036,.026,0xbdac98,'iron')
    }
  }
  cleat(-7.19,1.62);cleat(-2.73,.783)
  const gear=landingGear(k)
  gear.lifeline(-7.19,.771,H,hemp)
  gear.landing()
  // The first crate is the marine watch station. Its top stays at
  // 1.6645 m for the VHF and route card. On the open crates, grade the
  // inside faces by depth and the adjacent cheek, leaving the outside
  // dry. All five lids still consume the original sequence of stains.
  const crateStock=new T.BoxGeometry(.15,.622,.025)
  const plankColor=new T.BufferAttribute(new Float32Array(72),3)
  crateStock.setAttribute('color',plankColor)
  function batten(x,y,z,s,side,tint,cut,offset){
    const {position,normal,uv}=crateStock.attributes
    const w=side?.119:.15,h=.622-cut
    for(let i=0;i<24;i++){
      const across=Math.sign(position.getX(i))
      const top=position.getY(i)>0
      const end=top?.5*h+across*(.002+.039*cut):-.5*h
      position.setXY(i,across*w*.5,end)
      const outer=normal.getZ(i)*s
      const edge=Math.abs(offset+.5*across)>2
      const under=top?(edge?.76:.92):(edge?.17:.32)
      const tone=outer<0?under:outer===0?.67:top?.96:.72
      plankColor.setXYZ(i,tone,tone,tone)
      const short=i<8?position.getZ(i):position.getX(i)
      uv.setXY(i,.293+short/2.65+offset*.137,
        .53+(i>=8&&i<12?position.getZ(i):end)/2.65+.18*s)
    }
    mesh(crateStock,x,y-cut*.5,z,tint,'wood',0,side?H:0)
  }
  function crate(x,z,yaw,close=false){
    at(x,0,z,yaw,()=>{
      shadow(0,1.012,0,1.27,1.2,.91)
      wall(0,1.334,0,.811,.666,.706)
      const open=!close&&z>-46
      const trim=z<-46?0x94705f:z<-20?0xd2afa1:z<0?0xd1b284:0xf0cca2
      for(let i=-2;i<=2;i++){
        const lid=grain()
        if(!open)box(i*.154,1.649,0,.149,.031,.646,lid,'wood')
        const base=open?(i%2?0x84705d:0x97836a):0x756251
        box(i*.153,1.022,0,.15,.044,.632,base,'wood')
        for(let s of [-1,1]){
          const tint=grain(),broken=open&&x>0&&s===-1&&i===0
          batten(i*.154,1.338,s*.316,s,false,tint,broken?.149:0,i)
          batten(s*.373,1.338,i*.121,s,true,close?grain():lid,0,i+1)
        }
      }
      for(let s of [-1,1]){
        const height=open?1.668:1.684
        box(s*.354,height,0,.076,.039,.726,trim,'wood')
        box(0,height+.001,s*.313,.631,.041,.093,trim,'wood')
        if(!open)box(s*.25,1.669,0,.034,.009,.609,0x706860,'iron')
        else{
          // Short pieces of incomplete strapping bent back over the rim.
          box(s*.25,1.693,s*.313,.034,.008,.11,0xb29776,paint)
          box(s*.25,1.641,s*.263,.034,.097,.008,0x9a7654,paint)
        }
        // Hand-spliced hemp pull with keeper plates and clevis pins.
        cable([[s*.381,1.52,-.103],[s*.413,1.49,-.077],
          [s*.43,1.465,.009],[s*.408,1.48,.071],[s*.381,1.52,.103]],
          .013,0xcaae81,'rope',8,5)
        for(let u of [-1,1]){
          box(s*.381,1.523,u*.103,.023,.069,.052,0x9f896e,paint)
          stud(s*.396,1.542,u*.103,0,-s*H)
          box(s*.354,(height+.9805)*.5,u*.346,.076,height-1.0195,.04,trim,'wood')
          if(open)box(s*.332,1.347,u*.276,.052,.605,.055,0xa2856c,'wood')
          box(s*.25,1.335,u*.331,.034,.627,.009,0x937862,'iron')
          box(s*.355,1.581,u*.344,.083,.073,.056,0x846953,paint)
          box(0,1.321+u*.264,s*.342,.641,.09,.03,trim,'wood')
          stud(s*.351,1.586,u*.375,u*H)
          stud(s*.351,height+.022,u*.279)
          stud(s*.25,1.321+u*.264,s*.36,s*H)
        }
      }
      if(!open)gear.cargo(close)
      else{
        // Dismantled stringers, dunnage and a salvaged reel of mooring
        // line. The pier-end crate has already been stripped for parts.
        for(let i=0;i<3;i++)box(0,1.053+i*.018,.134,.47-.052*i,.018,.067,i===0?0x917e71:0xb49e82,'wood',0,-.24+i*.19)
        if(z<0){
          at(z<-20?-.138:.107,1.044,-.098,yaw,()=>{
            cyl(0,.133,0,.102,.222,0xad9062,'wood',10)
            for(const y of [.011,.255]){
              cyl(0,y,0,.144,.022,0xab916c,'wood',14)
              cyl(0,y+.009,0,.046,.013,0x736957,galv)
            }
            cyl(0,.268,0,.023,.006,0x34251d,paint)
            const pts=[]
            for(let i=0;i<=70;i++){
              const a=i*TAU/10
              pts.push([.111*Math.sin(a),.038+i*.00272,.111*Math.cos(a)])
            }
            cable(pts,.014,0xdbba81,'rope',82,3)
          })
        }
      }
    })
  }
  crate(-3.178,1.195,-.061,true)
  crate(-2.976,5.278,.087)

  // Canal-edge platforms and the rear service alleys
  for(let s of [-1,1]){
    const X=s*7.724
    for(let [start,end] of [[-36,12],[-98,-50]]){
      let d=start===-36?2:0
      for(let i=0;i<4;i++){
        deck(s*8.8,start+6+12*i,2.4,12,d)
        deck(s*22,start+6+12*i,2,12,0)
        for(let q of [1,5,9]){
          pile(s*22.867,start+q,.273,.14,0)
          if(q===5)beacon(s*22.867,1.273,start+q,.14)
          pile(s*9.816,start+q,-.156,.141,0)
          box(s*8.8,.68,start+q,2.31,.129,.134,0xa9957e,'timber')
        }
      }
      for(let z of [start-1,end+1]){
        at(15.3*s,0,z,H,()=>{
          deck(0,0,2,15.4,0)
          row(Math.sign(start-z)*.889,z===13&&s>0?-5.95:-7.23,z===13&&s<0?5.95:7.23,5,-1,0)
        })
      }
    }
    deck(s*22,-43,1.731,10,0)
    for(let p of [-1,1])row(s*22+p*.785,-47.795,-38.205,4,1,0)
    // Alternate rail heights and leave gaps for maintenance ladders and landings.
    row(X,-35.77,-33.973,1,1)
    row(X,-32.06,-28.89,1,-1)
    row(X,-27.552,-25,1,s===1?-1:1)
    if(s>0)row(X,-23.426,-19.5,2,0)
    else row(X,-19.9,-17.3,1,-1)
    if(s<0) row(X,-15.84,-12.15,2,2)
    else row(X,-12.15,-9.21,1,1)
    row(X,-8.97,-5.06,2,s>0?2:0)
    row(X,-4.92,-3.12,1,-1)
    if(s>0){
      row(X,-1.7,3.11,2,1)
      row(X,3.43,6.99,2,-1)
    }
    row(X,9.05,11.799,1,2)
    row(X,-97.71,-89.73,3,1,0)
    row(X,-88.01,-80,3,-1,0)
    row(X,-78.566,-68.1,4,0,0)
    row(X,-65.86,-62.28,2,-1,0)
    if(s<0)row(X,-61.4,-57.633,2,1,0)
    row(X,-56.56,-53.412,1,0,0)
    row(X,-51.77,-50.16,1,-1,0)
    for(let z of [-88.95,-79.25,-52.6,-28.18,s>0?-18.11:-16.59,s>0?-2.423:6.758]){
      seaLadder(s*7.587,z,-s*H)
    }
    for(let z of [-35.17,-21.98,-12.47,-8.45,4.79]){
      // Tires on rope fenders
      if((s<0 && (z>0 || z===-21.98))||s>0&&z===-12.47) continue
      gear.tyre(s*7.502,z,s)
      // Tie the loose tyre straps into the end grain of the fascia.
      box(s*7.609,.887,z,.042,.093,.31,0x9a8469,'iron')
      for(let off of [-.11,.11]){
        rod([s*7.505,.71,z+off],[s*7.801,.967,z+off],.018,0xdfc7ac,hemp)
      }
    }
    for(let z of [-7.15,-15.2,-29.4]){
      // Keep the power loop clear of the suspended tyres and pass the
      // final metre under a pair of galvanised saddles.
      const end=z===-7.15?-7.956:z-2.24
      cable([[s*7.62,.796,z+1.6],[s*7.45,.428,z+.4],[s*7.47,.601,end+.42],[s*7.626,.743,end]],.026,0x1e1d19,'plain',12)
      for(const [Z,h] of [[z+1.6,.796],[end,.743]]){
        box(s*7.613,h,Z,.054,.087,.151,0xa4886e,'iron')
        box(s*7.588,h+.04,Z,.017,.116,.032,0xbea685,'metal')
      }
    }
  }
  for(let [s,z0,z1] of [[-1,-25,-20],[1,-17,-13],[1,-62,-57]]){
    const z=(z0+z1)*.5
    deck(6.6*s,z,2,z1-z0,1)
    row(5.72*s,z0+.124,z1-.124,2,2)
    for(let z of [z0+.12,z1-.12]) box(s*6.6,.693,z,2,.149,.152,0xaf9d88,'timber')
    crate(6.4*s,z0+.62,rand()*.334)
    if(z>-40)coil(6.452*s,z1-.97,.4)
    seaLadder(s*6.743,z1,0)
  }
  // The old landing snapped at its outer posts. A temporary barrier keeps
  // visitors on the intact walkway while the half-submerged boards decay.
  for(let z of [-31.89,-29.072]){
    box(-7.727,1.481,z,.11,1.13,.102,0xb59a81,'timber')
    pile(-6.148,z,z< -30?-.635:-.865,.174)
    beam([-7.632,.82,z],[-6.066,-.172,z+.06],.119,.119,0x928570,'timber')
  }
  rail(-7.727,-31.89,-29.072,1,1,2)
  for(let i=0;i<13;i++){
    if(i===4||i===5||i===9) continue
    let z=-31.825+.222*i
    const f=i===3?.42:i===6?.65:i===8?.33:1
    beam([-7.598,.868,z],[-7.598+1.587*f,.868-f*1.042,z+Math.sin(i)*.049],.104,.193,0x9f9078,'wood')
  }
  // Remaining planks are still held by a tilted ledger and a broken sill.
  box(-7.526,.764,-30.48,.145,.157,2.897,0x7a6652,'timber',0,0,-.579)
  box(-6.526,.089,-30.48,.147,.172,2.895,0x6a5643,'timber',0,0,-.579)
  for(let i=0;i<=6;i++) pilings.push([-6.411,-31.835+i*.463,.297])
  for(let z of [-31.84,-29.106]){
    rod([-6.178,.21,z],[-6.099,.421,z+.072],.022,0x573c27,'iron')
    cable([[-6.07,.14,z],[-6.082,.45,z+.09],[-5.923,.294,z+.165],[-5.797,.012,z+.165]],.013,0xc8aa87,'rope',8)
  }
  // An arched service bridge, a narrow plank crossing, and a rail-sided footbridge.
  for(let z of [8,-33,-67]){
    at(0,0,z,H,()=>{
      const lift=z===-33?.466:0, style=z===-33?2:z===8?1:0
      const slope=(z)=>lift*Math.min(1,(7.6-Math.abs(z))/3.8)
      for(let i=0;i<4;i++){
        const a=-7.6+i*3.8,b=a+3.8,t=1+slope(a),y=1+slope(b)
        const count=17,m=Math.atan2(y-t,b-a)
        if(t===y){
          floor(0,y,(a+b)*.5,1.6,b-a,'wood')
          wall(0,y-.106,(a+b)*.5,1.6,.204,b-a)
        }else{
          k.ramp(0,t,a,0,y,b,1.6,'wood')
          // Keep swimmers outside the underside of the incline. Each low
          // slab stays below the walking plane across its full span.
          for(let j=0;j<4;j++){
            const u=(j+.5)/4
            wall(0,t+(y-t)*u-.183,a+(b-a)*u,1.6,.232,(b-a)/4)
          }
        }
        const end=i===3?[a,b]:[a]
        for(let z of end)box(0,(z===a?t:y)-.281,z,1.58,.15,.161,0x977963,'timber')
        for(let n=0;n<count;n++){
          let u=(n+.5)/count
          plank(0,t+(y-t)*u,a+(b-a)*u,1.58+rand()*.037,Math.hypot(y-t,b-a)/count-.009,grain(),false,false,-m,n%2===1)
        }
        for(let p of [-.706,.706]){
          beam([p,t-.201,a],[p,y-.201,b],.138,.218,0xcab49f,'timber')
          // Insulated lead clipped into the outer bridge girder with
          // a strain-relief loop at each support.
          if(p<0){
            const c=p-.083
            cable([[c,t-.167,a],[c,t-.22,a+.27],[c,.5*(t+y)-.287,a+1.9],
              [c,y-.199,b-.19],[c,y-.167,b]],.016,0x2d2421,'plain',8,4)
            box(c,t-.169,a,.046,.081,.115,0xb99c6b,'iron')
            box(c,.5*(t+y)-.286,a+1.9,.044,.067,.031,0xbcae92,'metal')
          }
          pile(p,a,t+.083,.164,1,t)
          if(i===3) pile(p,b,1.08,.164,1)
          if(i===0||i===3)beacon(p,i===0?2.083:2.08,i===0?a:b,.164)
          if(z!==-67||p>0) rail(p,a,b,t,y,style,z!==-67)
          if(z!==-67)braces(p,a,b,t,y)
        }
      }
    })
  }

  // A floating service pontoon, light enough to settle as a visitor steps aboard.
  function pontoon(x,z) {
    const group=new T.Group()
    group.position.set(x,.526,z)
    k.scene.add(group)
    const platform=floor(x,.526,z,2,3,'wet')
    const under=wall(x,.362,z,2,.31,3)
    k.pontoon={platform,rotation:group.rotation}
    const geo=new T.BoxGeometry(),wood=k.mats.wood.clone()
    wood.vertexColors=false
    wood.defines={...k.mats.wood.defines,TT_POOL:1,TT_GRAIN:1}
    // Preserve real-world grain scale on both the movable pontoon and its
    // hinged ramp, including differently sized joists in the same draw.
    wood.onBeforeCompile=shader=>{
      // Share the strip atlas and use the same weathered bolt seats
      // as the fixed walks. Only long, upward-facing slats get a strip.
      shader.uniforms.ttStrip={value:scuff}
      shader.vertexShader='varying vec2 slipUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 cm=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        float seed=float(gl_InstanceID);
        vec3 plank=cm*position;
        vec2 grain=abs(normal.y)>.5?plank.zx:abs(normal.z)>.5?plank.yx:plank.yz;
        if(cm.z>cm.x&&abs(normal.y)>.5)grain=grain.yx;
        vMapUv=grain/2.65+vec2(.255+.292*mod(seed,3.),fract(seed*.75487));
        vNormalMapUv=vRoughnessMapUv=vMapUv;
        vec2 tread=cm.x>cm.z?position.zx:position.xz;
        slipUv=normal.y>.5&&max(cm.x,cm.z)>.96&&min(cm.x,cm.z)>.15?
          vec2((.5+mod(seed*7.,${variants}.)+tread.x*.972)/${variants}.,.5+tread.y*.99):vec2(-1.);
      `)
      shader.fragmentShader='uniform sampler2D ttStrip; varying vec2 slipUv;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(slipUv.x>=0.&&vViewPosition.z<12.){
          vec4 scar=texture2D(ttStrip,slipUv);
          float alpha=scar.a*(1.-smoothstep(6.,12.,vViewPosition.z));
          diffuseColor.rgb=mix(diffuseColor.rgb,scar.rgb,alpha);
          roughnessFactor=mix(roughnessFactor,.77,alpha);
        }
      `)
    }
    const parts=new T.InstancedMesh(geo,wood,39)
    parts.receiveShadow=true;parts.castShadow=true;group.add(parts)
    const obj=new T.Object3D()
    let n=0
    function slat(x,y,z,w,h,d,c){
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix()
      parts.setMatrixAt(n,obj.matrix);parts.setColorAt(n++,new T.Color(c))
    }
    for(let i=-7;i<=7;i++)slat(0,-.051,i*.2,1.996,.101,.193,grain())
    for(let s of [-1,1]){
      slat(s*.881,-.23,0,.154,.275,2.97,0xa39372)
      slat(0,-.334,s*1.33,1.976,.188,.203,0x79604e)
      // Sealed salvage floats with dark compression straps. The two
      // painted curb timbers locate the launch when the deck is wet.
      slat(s*.55,-.436,0,.39,.368,2.41,0x4b8582)
      slat(0,.018,s*1.449,1.91,.04,.074,0xe3b459)
      for(const side of [-1,1]){
        slat(s*.55,-.436,side*.869,.41,.39,.063,0x463c33)
        slat(s*.681,-.066,side*.869,.393,.064,.128,0x5b4532)
        slat(s*.832,.023,side*1.27,.128,.059,.234,0x736756)
        slat(s*.832,.061,side*1.27,.074,.027,.326,0x604b39)
      }
      pile(x-.965,z+1.62*s,.233,.17)
      hitch(x-.965,.868,z+1.62*s,true)
      cable([[x-1.008,.867,z+1.542*s],[x-.861,.667,z+1.356*s],[x-.812,.516,z+1.266*s]],.023,0xdec396,'rope',7)
      cable([[x+1.364,.727,z+1.52*s],[x+1.09,.643,z+1.37*s],[x+.813,.518,z+1.266*s]],.023,0xdec396,'rope',7)
    }
    const rampIndex=k.ramps.length
    k.ramp(x+.23,.526,z,x+1.209,1,z,.91,'wood')
    const gangway=new T.InstancedMesh(geo,wood,9)
    gangway.castShadow=gangway.receiveShadow=true
    k.scene.add(gangway)
    for(let i=-2;i<=2;i++){
      obj.position.set(0,-.043,i*.187);obj.scale.set(1.101,.082,.179);obj.updateMatrix()
      gangway.setMatrixAt(i+2,obj.matrix);gangway.setColorAt(i+2,new T.Color(grain()))
    }
    for(let j=0;j<4;j++){
      obj.position.set(-.43+.269*j,.005,0);obj.scale.set(.04,.016,.859);obj.updateMatrix()
      gangway.setMatrixAt(j+5,obj.matrix);gangway.setColorAt(j+5,new T.Color(j===3?0xdba643:0x7b6147))
    }
    gangway.position.set(x+.72,.761,z)
    // Hinged boat launch. A fixed shoe rests on the flooded asphalt, with
    // sliding timber runners carrying the other end as the float settles.
    k.ramp(x-1,platform.y,z,x-4.45,-1.28,z,1.44,'wet')
    const slip=k.ramps[k.ramps.length-1]
    slip.launch=true
    const span=Math.hypot(slip.len,platform.y-slip.end.y)
    const launch=new T.InstancedMesh(geo,wood,32)
    launch.name='Service launch'
    launch.castShadow=launch.receiveShadow=true
    launch.position.copy(slip.end)
    k.scene.add(launch)
    function timber(a,b,c,w,h,d,color){
      obj.position.set(a,b,c);obj.scale.set(w,h,d);obj.updateMatrix()
      launch.setMatrixAt(n,obj.matrix);launch.setColorAt(n++,new T.Color(color))
    }
    n=0
    const tones=[0xbba68d,0x9d907b,0xb19a81,0xc2b59d,0xada596]
    for(let j=0;j<21;j++){
      const submerged=j<14
      timber((j+.5)*span/21,-.042,0,span/21-.009,.084,1.44,
        submerged?(j%2?0x776c50:0x817961):tones[j%tones.length])
      if(j%3===2)timber((j+.5)*span/21,.008,0,.046,.016,1.29,j<14?0x6d6046:0x988364)
    }
    for(const s of [-1,1]){
      timber(span/2,-.152,s*.56,span,.138,.094,0x766248)
      timber(span-.58,.009,s*.677,1.145,.023,.071,0xd9a548)
      box(slip.end.x,-1.588,z+s*.56,.305,.29,.254,0x6a6455,'concrete')
    }
    function tilt(height){
      slip.start.y=height
      launch.rotation.z=Math.atan2(height-slip.end.y,slip.len)
      launch.scale.x=Math.hypot(slip.len,height-slip.end.y)/span
    }
    tilt(platform.y)
    let sink=0,buoyancy=0
    k.tick((t,dt,w,p)=>{
      const loaded=Math.abs(p.x-x)<1.01&&Math.abs(p.z-z)<1.53&&p.y>.1&&p.y<.9
      sink+=((loaded?.043:0)-sink)*(1-Math.exp(-4*dt))
      // The hull rides the average water surface under its four shoulders.
      // Dampen high-frequency chop, then let the loaded side settle.
      const a=levelAt(x-.55,z-.9,t,w),b=levelAt(x+.55,z-.9,t,w)
      const c=levelAt(x-.55,z+.9,t,w),d=levelAt(x+.55,z+.9,t,w)
      const f=1-Math.exp(-5*dt)
      buoyancy+=f*((a+b+c+d)*.25-buoyancy)
      const h=.526+buoyancy-sink
      group.position.y=platform.y=h
      group.rotation.x+=f*((a+b-c-d)*.159+sink*Math.min(1,Math.max(-1,p.z-z))*.22-group.rotation.x)
      group.rotation.z+=f*((b+d-a-c)*.267-sink*Math.min(1,Math.max(-1,p.x-x))*.24-group.rotation.z)
      under.y=h-.164
      tilt(h)
      gangway.position.y=.5+.5*h
      gangway.rotation.z=Math.atan((1-h)/.979)
      gangway.scale.x=Math.hypot(1-h,.979)/1.101
      k.ramps[rampIndex].start.y=h
    })
  }
  pontoon(6.4,-25.5)

  // Incandescent lamps on cloth-insulated copper lines, lit or occasionally broken
  const time={value:0},wind={value:0}
  const flex=m=>{
    m.userData.flexibleCable=true
    m.onBeforeCompile=shader=>{
      shader.uniforms.dockTime=time;shader.uniforms.dockGust=wind
      shader.vertexShader='uniform float dockTime; uniform float dockGust;\n'+shader.vertexShader
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float tension = 1.-pow(clamp(abs(position.x)/9.85,0.,1.),2.);
        float sway = sin(dockTime*1.26+position.z*.54+position.x*.137);
        transformed.z += sway*tension*(.025+dockGust*.08);
        transformed.y += cos(dockTime*1.19+position.z*.27)*tension*.012;`)
    }
    return m
  }
  const wire=flex(new T.MeshStandardMaterial({roughness:.6,metalness:.25}))
  const filament=flex(new T.MeshBasicMaterial({color:new T.Color(7.5,3.47,1.03)}))
  filament.userData.emitter=true
  const shell=flex(new T.MeshBasicMaterial({color:new T.Color(3.8,1.71,.68),transparent:true,depthWrite:false,opacity:.38}))
  k.tick((t,d,w)=>{time.value=t;wind.value=w})
  const wires=k.pigeonWires=pigeonWires(k,wire,filament,shell)
  function strand(a,b,dip,bulbs=0){
    const line=wires.strand(a,b,dip,bulbs)
    const pt=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*dip*t*(1-t),a[2]+(b[2]-a[2])*t]
    const far=a[2]<-36
    if(!line.nodes)cable([pt(0),pt(.25),pt(.5),pt(.75),pt(1)],bulbs?.014:.017,black,wire,bulbs?(far?14:23):11,3)
    for(let p of [a,b]){
      const [x,y,z]=p
      box(x,y,z,.093,.19,.11,0xb19b89,'iron')
      cyl(x,y,z,.06,Math.abs(x)<8?.17:.72,iron,'iron',6,0,0,H)
    }
    for(let i=1;i<=bulbs;i++){
      const [x,y,z]=pt(i/(bulbs+1))
      const h=.044+rand()*.066
      cyl(x,y-h/2,z,.028,h,0x332c21,wire,far?3:4)
      if(rand()<.075) continue
      const c=y-h-.046,r=.042
      k.halo(x,c,z,.45,.47,true)
      const before=k.lights.length
      ball(x,c,z,r,r*1.23,r,0xffffff,filament,far?3:5)
      if(!far){
        ball(x,c,z,r*1.35,r*1.58,r*1.35,0xffffff,shell,3)
        if(i%6===0)k.light(x,c,z,0xffad57,1.2,2.4)
      }
      if(line.nodes)wires.fixture(line,i,k.lights[before])
    }
  }
  for(let [a,b,ha,hb,dip,n] of [[5.66,7.42,5.54,5.37,1.12,18],[-4.8,-13.12,5.352,5.084,1.725,17],[-24.1,-34.28,5.83,8.154,1.792,16],[-34.21,-52.88,6.041,5.41,1.448,15],[-52.1,-51.67,6.54,6.11,1.61,13],[-68.7,-74.6,6.5,7.012,1.72,17],[-93.1,-87.8,6.77,6.6,2.2,14]]) {
    const X=a===-4.8?-7.84:-9.885
    strand([X,ha,a],[9.89,hb,b],dip,n)
    if(a>-20||a<-40) strand([X,ha+.145,a+.037],[9.89,hb+.177,b+.035],dip*.925)
  }
  for(let s of [-1,1]){
    for(let [a,b,dip] of [[11.96,.16,.658],[.16,-11.84,.778],[-11.84,-24,.573],[-24,-35.91,.77],[-50.13,-61.89,.777]]){
      for(let h of [4.43,4.52])strand([s*9.678,h,a],[s*9.678,h,b],dip+rand()*.145)
    }
  }

  // Reclaimed shop lights, fixed to the last eyelet of the bodega canopy
  strand([-9.873,4.548,1.833],[-8.784,4.267,-2.465],.396,5)
  strand([9.778,4.095,-1.586],[8.831,4.295,-6.689],.442,7)
  const green=flex(k.mats.leaf.clone())
  for(let n=0;n<19;n++){
    const xx=-9.676+.51*rand(),zz=.356-2.368*rand(),h=4.11+.671*rand(),sx=.126+.111*rand()
    cable([[xx,5.596,zz],[xx+.151,5.181,zz+.38],[xx+sx,4.871,zz-.21],[xx-.082,h,zz-.42]],.009,0x56532d,wire,10,3)
    for(let j=0;j<19;j++){
      const u=j/19,a=j*1.397+n,sc=.103+.108*rand()
      const x=xx+sx*Math.sin(u*P)+.065*Math.cos(a),z=zz-.42*u+.106*Math.sin(a)
      plane(x,5.589-u*(5.589-h),z,sc*.791,sc,pick([0xffe899,0xfaffcc,0xeff7a1,0xaec67d,0xffffff]),green,1.987+rand()*.775,a,rand()*.6)
    }
  }
  // Broken handcart planters, independent sprigs and ivy on wet timbers
  function plants(x,z,s){
    const y=1.374
    box(x,1.177,z,.453,.348,.944,0x7c5f46,'timber')
    wall(x,1.192,z,.48,.38,.967)
    shadow(x,1.015,z,.836,1.3,.61)
    for(let side of [-1,1]){
      for(let h of [1.093,1.252,1.388]){
        box(x+side*.226,h,z,.038,.116,1,grain(),'wood')
        box(x,h,z+side*.485,.441,.116,.039,grain(),'wood')
      }
      for(let u of [-1,1])box(x+side*.254,1.189,z+u*.412,.037,.432,.076,0x7c5e47,'wood')
    }
    for(let i=0;i<24;i++){
      const x0=x+(rand()-.5)*.315,z0=z+(rand()-.5)*.787,h=.183+rand()*.463
      const dx=(rand()-.5)*.36,dz=(rand()-.5)*.32
      rod([x0,y,z0],[x0+dx,y+h,z0+dz],.004,0x62632c,'plain',3)
      for(let n=0;n<6;n++){
        const t=n/7+.236,angle=n*2.4+i
        plane(x0+t*dx+.046*Math.sin(angle),y+t*h,z0+t*dz+.046*Math.cos(angle),.077+rand()*.069,.094+rand()*.118,pick([0xfff788,0xe0efbc,0xbac584,0xfffdcb,0xffffff]),'leaf',.73+rand()*.49,angle)
      }
    }
    for(let i=0;i<3;i++){
      let X=x-s*.355,Z=z+(rand()-.5)*.688
      cable([[x,y,Z],[X,1.46,Z+.08],[X-.027*s,1.109,Z],[X,.44,Z+.081]],.007,0x5a5431,'plain',9,3)
      for(let n=0;n<13;n++)plane(X+rand()*.063,1.48-n*.076,Z+rand()*.121,.134,.147,0xffffff,'leaf',2.66,rand()*TAU)
    }
  }
  plants(-7.922,-10.819,-1)
  plants(7.926,-8.099,1)
  plants(-7.934,-13.88,-1)
  plants(5.944,-14.723,1)
  plants(-5.96,-22.89,-1)
}

