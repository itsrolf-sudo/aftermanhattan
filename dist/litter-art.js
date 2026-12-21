import * as T from 'three'

// One atlas for both sides of the canal. Each cut has a gutter, including
// the little unprinted square sampled by rolled rims and exposed foil.
const prints={
  news:[0,0,256,372],notice:[256,0,256,372],bag:[512,0,268,372],wrapper:[780,0,244,372],
  tonic:[0,372,512,254],cola:[512,372,512,254],water:[0,626,512,136],soda:[512,626,512,136],
  coffee:[0,762,510,262],box:[510,762,244,192],shipping:[754,762,270,174],plain:[522,955,120,69]
}
const tau=2*Math.PI
function press(c){
  let state=432786
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const ink='#201e19',paper='#e7dcc1',red='#962b22',gold='#e6ad55',blue='#18445c'
  const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
  function type(s,x,y,font,t=ink,w=2048,align='center'){
    c.textAlign=align;c.fillStyle=t;c.font=font;c.fillText(s,x,y,w)
  }
  function rows(x,y,w,n,h=6){
    for(let i=0;i<n;i++){
      for(let a=0;a<w-5;){
        const width=Math.min(w-a,3+14*rnd())
        rect(x+a,y+i*h,width,h*.57,rnd()<.5?'#2e2b25bb':'#302c24db')
        a+=width+1.3
      }
    }
  }
  function barcode(x,y,w,h){
    rect(x,y,w,h,'#efe8d2')
    for(let i=6;i<w-7;i+=3)rect(x+i,y+3,rnd()+1,h-12,ink)
    type('0 4330   769411  8',x+w*.5,y+h-2,'9px monospace',ink,w-6)
  }
  function plate(id,base,draw){
    const [x,y,w,h]=prints[id]
    c.save();c.translate(x,y)
    rect(0,0,w,h,base)
    draw(w,h)
    if(id!=='plain'){
      for(let i=0;i<500;i++)rect(1+rnd()*(w-6),1+rnd()*(h-7),.5+rnd()*2,1+rnd()*3,
        i%3?'rgba(58,33,20,.15)':'rgba(255,240,194,.27)')
      for(let i=0;i<19;i++){
        const a=16+rnd()*(w-32),b=12+rnd()*(h-42)
        c.strokeStyle=i%2?'#25190b32':'#ffedd952'
        c.lineWidth=.4+rnd()*1.2
        c.beginPath();c.moveTo(a,b);c.lineTo(a+7*rnd(),b+19*rnd());c.lineTo(a-3,b+25);c.stroke()
      }
      // Dried, tide-ringed water stains and a damp selvage.
      for(let i=0;i<8;i++){
        const r=17+53*rnd(),a=r+(w-2*r)*rnd(),b=h*(i%2)
        const g=c.createRadialGradient(a,b,0,a,b,r)
        g.addColorStop(0,'#34190532');g.addColorStop(.87,'#431f0b23')
        g.addColorStop(.93,'#39170038');g.addColorStop(1,'#2e160600')
        rect(a-r,b===0?0:b-r,2*r,r,g)
      }
    }
    c.restore()
  }
  plate('plain','#ffffff',()=>{})
  plate('news','#cec5ad',()=>{
    rect(10,13,236,2,ink)
    type('Orchard Gazette',128,48,'bold 33px serif',ink,225)
    rect(12,54,232,1,ink)
    type('LOWER EAST SIDE     •     FINAL EDITION     •     50¢',128,65,'bold 8px sans-serif')
    rect(10,69,236,3,ink)
    type('LAST BOAT OUT',128,107,'bold 41px sans-serif',ink,231)
    type('Delancey families head for the roofs',128,125,'italic bold 15px serif',red,224)
    // A halftone tenement skyline above the water with window reflections.
    rect(13,136,155,106,'#a89f8a')
    for(let i=0;i<18;i++){
      const x=14+8*i,h=18+rnd()*44
      rect(x,214-h,13,h,'#464234')
      rect(x+2,210-h,3,5,ink)
      for(let j=0;j<h-8;j+=6)rect(x+2,217-h+j,4,3,rnd()<.32?'#a3997f':ink)
      for(let j=0;j<5;j++)rect(x,214+rnd()*26,7+rnd()*3,2,'#52493c')
    }
    for(let x=13;x<168;x+=3)rect(x,136,.66,106,'#e5d3ab44')
    rows(174,138,70,18)
    for(let i=0;i<4;i++)rows(13+i*59,249,54,17)
    // Two old folds through the print. The wet ink migrates a little
    // farther on the narrow strips where the fibres have separated.
    for(let i=0;i<236;i++){
      const fold=230+Math.round(Math.sin(.061*i))
      rect(10+i,fold,1,8+rnd()*4,'#63492846')
      rect(10+i,fold+10,1,2+rnd()*1.7,'#fff1d98a')
    }
    rect(124,4,7,366,'#46392225')
    rect(131,4,3,366,'#fff9d748')
    for(let i=0;i<510;i++){
      const x=rnd()*247,y=367-rnd()**2*62
      rect(x,y,1+rnd()*6,1+rnd()*4,'#5d371c36')
    }
  })
  plate('notice','#cdb475',()=>{
    rect(11,12,234,348,ink);rect(16,17,224,338,'#d7c089')
    rect(20,21,216,44,red);type('EVACUATION',128,54,'bold 30px sans-serif',paper)
    type('ZONE 1',128,126,'bold 67px sans-serif',ink,209)
    type('EAST BROADWAY   /   PILOT ROUTE',128,146,'bold 11px sans-serif')
    for(let i=0;i<8;i++)rect(28+i*26,156,18,102,'#69593e88')
    for(let i=0;i<4;i++)rect(27,168+23*i,201,3,'#d7c089')
    rect(29,195,116,7,red);rect(140,158,6,44,red)
    rect(141,158,80,6,red);rect(209,152,13,18,red)
    rows(28,270,200,7)
    type('BRING WATER • NO VEHICLES',128,338,'bold 13px sans-serif',red,203)
  })
  plate('bag','#dbd4b8',()=>{
    for(let i=0;i<100;i++){
      const x=rnd()*245
      c.strokeStyle=i%3?'#745f4c27':'#fcf9ec61';c.lineWidth=1+rnd()*2
      c.beginPath();c.moveTo(x,5);c.lineTo(12+x*.9,rnd()*253);c.lineTo(x+19,360);c.stroke()
    }
    for(let i=0;i<3;i++)type('THANK YOU',133,178+41*i,'bold 35px sans-serif',i===1?red:'#af372890',203)
    type('PLEASE COME AGAIN',133,290,'bold 14px serif',red)
    rect(28,270,207,2,red)
    type('ORCHARD STREET    ·    NEW YORK',133,311,'10px sans-serif',red)
  })
  plate('wrapper','#a74317',()=>{
    for(let i=0;i<240;i+=3)for(const y of [0,343])rect(i,y,1.2,26,i%2?'#54280f':'#d69146')
    rect(8,32,228,3,gold);rect(8,332,228,4,gold)
    type('B O W E R Y',122,69,'bold 19px serif',paper)
    rect(10,81,224,80,ink)
    type('CRISP',122,144,'italic bold 71px serif',paper,214)
    type('SWEET PAPRIKA',122,191,'bold 24px sans-serif',gold)
    for(let i=0;i<8;i++){
      c.save();c.translate(50+rnd()*142,228+rnd()*46);c.rotate(rnd()*3)
      c.scale(1,.62);c.fillStyle=i%2?gold:'#d07823';c.strokeStyle='#efc984';c.lineWidth=3
      c.beginPath();c.arc(0,0,29,0,tau);c.fill();c.stroke();c.restore()
    }
    type('POTATO CHIPS   •   1 OZ',122,318,'bold 12px sans-serif',paper)
  })
  for(const id of ['tonic','cola','water','soda']){
    const clear=id==='water',cola=id==='cola',short=clear||id==='soda'
    plate(id,clear?'#317494':cola?'#9a2118':short?'#783b20':'#146653',(w,h)=>{
      rect(0,8,w,4,paper);rect(0,h-12,w,5,clear?paper:gold)
      rect(316,18,123,h-38,paper)
      type('Nutrition Facts',377,34,'bold 15px sans-serif',ink,110)
      rect(322,39,109,5,ink);rows(323,48,106,short?4:15)
      barcode(322,h-58,110,36)
      type('NEW YORK    •    5¢ DEPOSIT',147,h*.27,'bold 15px sans-serif',paper,230)
      c.save();c.translate(153,h*.633);c.rotate(-.11)
      type(clear?'ALPINE':cola?'Borough':short?'ROOTS':'Pier 16',0,0,
        short?'italic bold 50px sans-serif':'italic bold 76px serif',paper,246)
      c.restore()
      type(clear?'SPRING WATER':cola?'SPICED COLA':short?'GINGER SODA':'CITRUS SELTZER',146,h*.84,
        'bold 19px sans-serif',clear?paper:gold,229)
      for(let i=0;i<18;i++)rect(452+i*2,h*.235,1,h*.48,i%2?paper:gold)
    })
  }
  plate('coffee',paper,(w,h)=>{
    rect(0,41,w,182,blue)
    for(const y of [11,205])for(let x=0;x<w;x+=34){
      rect(x,y,33,4,blue);rect(x,y,4,32,blue);rect(x,y+28,28,4,blue)
      rect(x+24,y+10,4,19,blue);rect(x+11,y+10,14,4,blue);rect(x+11,y+10,4,12,blue)
    }
    for(const x of [128,382]){
      type('MERCER',x,96,'bold 28px serif',gold)
      type('Coffee',x,158,'italic bold 66px serif',paper,210)
      type('OPEN   ALL   NIGHT',x,191,'bold 14px sans-serif',paper)
    }
  })
  plate('box','#e0d8bd',()=>{
    rect(28,24,188,145,red);rect(32,28,180,137,'#e0d8bd')
    type('GOLDEN',122,80,'bold 36px serif',red,169)
    type('W O K',122,123,'bold 42px serif',red,169)
    type('ORCHARD   •   212  555  0186',122,149,'bold 10px sans-serif',ink)
    for(let i=0;i<36;i++){
      c.fillStyle='#9e541827'
      c.beginPath();c.arc(32+rnd()*35,130+41*rnd(),1+rnd()*10,0,tau);c.fill()
    }
  })
  plate('shipping','#ac8452',()=>{
    for(let i=0;i<270;i+=4)rect(i,0,1,174,'#623c212c')
    rect(119,0,32,174,'#b29668');rect(166,32,89,107,paper)
    barcode(169,58,82,59);type('LES – B14',210,49,'bold 12px sans-serif')
    type('KEEP DRY',68,82,'bold 21px sans-serif',ink,89)
    type('RATIONS',68,108,'bold 19px sans-serif',ink)
  })
}


// Mechanical profiles are in millimetres. The hard rim of the lid,
// tapered board and folded skins meet at full and reduced detail.
const extents={
  paper:[265,12,365],bag:[260,60,370],wrapper:[123,27,185],
  can:[66,122,66],bottle:[71,222,71],cup:[90,117,90],box:[157,69,129],carton:[168,92,73]
}
const plain=prints.plain
const white=0xffffff
function makeGeometry(items){
  const p=[],st=[],rgb=[],part=[],tri=[],seams=[],tint=new T.Color()
  let row,grade,flex,seed,finish
  const index=()=>p.length/3
  function v(x,y,z,tile=plain,u=.5,v=.5,c=white,shade=1){
    const [a,b,w,h]=tile
    const pad=tile===plain?28:5
    p.push(.001*x,.001*y,.001*z)
    st.push((a+pad+u*(w-2*pad))/1024,1-(b+pad+v*(h-2*pad))/1024)
    tint.setHex(c).multiplyScalar(shade*(.77+.23*seed))
    rgb.push(tint.r,tint.g,tint.b)
    part.push(row,flex,grade,finish)
  }
  function grid(start,n,m,reverse=false){
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){
      const a=start+i*(n+1)+j,b=a+1,c=b+n,d=c+1
      if(reverse)tri.push(a,c,b,b,c,d)
      else tri.push(a,b,c,b,d,c)
    }
  }
  function cylinder(kind,fine){
    const can=kind==='can',cup=kind==='cup'
    const n=fine?(cup?16:14):6
    const cap=seed>.5?0x2f5e78:0x874326
    const aluminum=0xc6c6ba,pet=seed>.5?0x83a4a1:0x776049
    // Separate profile strips at the shoulder of each coating so the
    // printed side never bleeds up onto the exposed edges.
    function bands(profile,c,tile,rough,metal=0){
      grade=rough;finish=metal
      const start=index()
      for(const [y,r,light=1] of profile){
        seams.push(index(),index()+n)
        const vv=(y-profile[0][0])/(profile[profile.length-1][0]-profile[0][0]||1)
        for(let i=0;i<=n;i++){
          const q=tau*i/n
          const dent=can?1-.081*Math.max(0,Math.cos(q*2+seed*12))**5*(1-Math.abs(y)/61):1
          v(Math.sin(q)*r*dent,y,Math.cos(q)*r*dent,tile,i/n,1-vv,c,light)
        }
      }
      grid(start,n,profile.length-1)
    }
    function seal(y,r,c,metal=0,dx=0,dz=0,sx=1){
      grade=metal?.31:.49;finish=metal
      const a=index()
      v(dx,y,dz,plain,.5,.5,c)
      for(let i=0;i<n;i++){
        const q=tau*i/n
        v(dx+sx*Math.sin(q)*r,y,dz+Math.cos(q)*r,plain,.5+.45*Math.sin(q),.5+.45*Math.cos(q),c)
        tri.push(a,a+1+i,a+1+(i+1)%n)
      }
    }
    if(can){
      bands(fine?[[-61,25,.6],[-59,28],[-52,33]]:[[-61,26],[-52,33]],aluminum,plain,.25,.79)
      seal(-61,fine?25:26,0x7b7466,.71)
      bands(fine?[[-52,33],[-17,33],[4,33,.93],[47,33]]:[[-52,33],[47,33]],
        white,seed>.47?prints.tonic:prints.cola,.31,.26)
      bands(fine?[[47,33],[56,27],[58,28.5],[61,28],[61,26],[59,24,.43]]:[[47,33],[59,24]],aluminum,plain,.25,.78)
      seal(59,24,0x988f7d,.82)
      if(fine){
        seal(59.21,9,0x181513,.09,0,-12,.88)
        seal(59.69,10,0xe1dfd3,.75,0,4,.63)
        seal(60.09,4,0x4c473e,.34,0,8,.7)
      }
    }else if(cup){
      bands(fine?[[-58.5,31],[-56,31],[-55,30],[-52,30.7]]:[[-58.5,31],[-52,30.7]],0xb1a383,plain,.82)
      seal(-58.5,31,0x947958)
      bands([[-52,30.7],[45,43]],white,prints.coffee,.68)
      bands(fine?[[45,43],[46,45],[49,45],[50,41],[57,39],[58.5,38],[58.5,34],[53,32,.72]]:
        [[45,43],[50,45],[54,38]],0x292620,plain,.36)
      seal(fine?53:54,fine?32:38,0x282522)
      if(fine)seal(53.4,3.6,0x080602,0,0,-24,2.6)
    }else{
      bands(fine?[[-111,26,.45],[-108,34],[-100,35.5],[-94,34,.81],[-90,35.5],[-80,35.1],[-78,34,.84],
        [-74,35.5],[-64,35.5],[-62,34,.76],[-60,35.5],[-49,35.5]]:[[-111,31,.48],[-99,35.5],[-49,35.5]],
        pet,plain,.16,.18)
      seal(-111,fine?26:31,0x496467)
      bands([[-49,35.5],[22,35.5]],white,seed>.5?prints.water:prints.soda,.35)
      bands(fine?[[22,35.5],[25,34,.68],[27,35.5],[37,35.5],[40,34,.7],[43,35.5],[56,34],[61,32],[70,25],[78,15],[92,14]]:
        [[22,35.5],[54,35.5],[79,14],[92,14]],pet,plain,.17,.18)
      bands(fine?[[92,14],[93,16],[96,16],[97,14,.47],[98,16],[109,16],[111,14]]:[[92,14],[111,14]],cap,plain,.49)
      seal(111,14,cap)
    }
  }
  function carton(kind,fine){
    const box=kind==='box',base=box?0xc9c0a7:0xb48e65
    grade=box?.61:.85;finish=0
    const profile=box?(fine?[[-34.5,65,52,.75],[-32,68,55,.93],[4,77,63,.78],[5,78.5,64.5],[8,78.5,64.5],[8,74,61,.55],[12,75,61],[31,71,58],[34.5,66,54]]:
      [[-34.5,66,53,.77],[6,78.5,64.5],[34.5,66,54]]):
      [[-46,84,36.5,.72],[46,84,36.5]]
    function rim(i,w,h,y){
      const j=i%8
      const a=box?7:3,t=j<4?1:-1
      const x=t*(j%4===0||j%4===3?w-a:w)
      const z=j<2||j>5?h: -h
      return [x,y,z-Math.sign(z)*(j%4===1||j%4===2?a:0)]
    }
    // Each corner is a narrow diagonal seam. Blunt bevels on the
    // clamshell tray catch separate highlights above its folded joint.
    for(let j=0;j<8;j++){
      const start=index()
      for(const [y,w,h,shade=1] of profile)for(let i=j;i<=j+1;i++){
        const label=!box&&j%4===3
        v(...rim(i,w,h,y),label?prints.shipping:plain,i-j,.5-y/92,label?white:base,shade)
      }
      grid(start,1,profile.length-1)
    }
    for(const [y,w,h] of [profile[0],profile.at(-1)]){
      const front=box&&y>0,s=index()
      for(let j=0;j<8;j++){
        const [x,_,z]=rim(j,w,h,y)
        v(x,y,z,front?prints.box:plain,.5+x/(2*w),.5+z/(2*h),front?white:base,y<0?.71:1)
        if(j>=2)tri.push(s,s+j-1,s+j)
      }
    }
    if(!fine)return
    function tab(x0,x1,y0,y1,z0,z1,c){
      const a=index()
      v(x0,y0,z0,plain,0,0,c);v(x1,y0,z0,plain,1,0,c)
      v(x0,y1,z1,plain,0,1,c);v(x1,y1,z1,plain,1,1,c);grid(a,1,1)
    }
    if(box)tab(-13,13,8,1,64.5,72,0xeee3ca)
    else{
      tab(-82,82,46.3,47,-36.5,-1.7,0xcfa372)
      tab(-82,82,46.3,53,36.5,1,0xb79365)
      tab(3,27,53,46,1,-6,0x8f643a)
    }
  }
  function soft(kind,fine){
    const bag=kind==='bag',paper=kind==='paper'
    const [width,height,depth]=extents[kind]
    const n=fine?(paper?7:8):3,m=fine?8:3
    const tile=paper?(seed>.28?prints.news:prints.notice):bag?prints.bag:prints.wrapper
    grade=paper?.84:bag?.37:.27;finish=paper||bag?0:.095;flex=paper?1:bag?2:3
    // Two thin skins join at the heat-sealed borders. Separate cut-out
    // handles span front and back at the top of the grocery sack.
    for(let side=1;side>=(paper?1:-1);side-=2){
      const first=index()
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,a=j/m,vv=bag?.27+.73*a:a,phase=seed*17+7*u+3*vv
        const bulge=Math.sin(Math.PI*u)*Math.sin((bag?.23+.77*a:a)*Math.PI)
        const fold=Math.cos(3*phase)*Math.sin(phase*1.5)
        const bump=paper?Math.max(0,6*(u-vv-.75))*18:0
        const x=(u-.5)*width*(1+(bag?.05:.013)*Math.sin(vv*13+seed*42))-bump*.57
        const z=(vv-.5)*depth+fold*(bag?5:1)+bump*.55
        let y
        if(paper)y=-4.5+2*(1+fold)+4.1*Math.abs(.5-u)+2*Math.sin(a*8+3*u)+bump+
          4*Math.max(0,1-10*Math.abs(a-.625))
        else y=side*height*.46*Math.pow(Math.max(0,bulge),.59)+fold*(bag?6:3)
        const tint=bag&&seed<.33?0x9fa899:paper||bag||seed>.41?white:0xc7b17a
        v(x,y,z,tile,u,vv,tint,1+fold*(paper?.074:.245)-.095*(side<0))
      }
      grid(first,n,m,side>0)
    }
    if(bag)for(const sign of [-1,1]){
      const first=index(),steps=fine?10:4
      for(let i=0;i<=steps;i++)for(let j=0;j<2;j++){
        const a=Math.PI*i/steps,x=sign*(76+(j-.5)*(40-8*Math.sin(a)))
        const y=(13+6*j)*Math.cos(a)+Math.sin(a*4+sign)*7
        const z=-75-107*Math.sin(a)
        v(x,y,z,tile,.5+x/width,.5+z/depth,seed<.33?0x9fa899:white)
      }
      grid(first,1,steps)
    }
  }
  let capacity=0
  const records=items.map(({kind,seed:id},i)=>{
    row=i;seed=id
    function build(fine){
      flex=0
      if(kind==='can'||kind==='cup'||kind==='bottle')cylinder(kind,fine)
      else if(kind==='box'||kind==='carton')carton(kind,fine)
      else soft(kind,fine)
      const a=new Uint32Array(tri)
      tri.length=0
      return a
    }
    const near=build(true),far=build(false)
    capacity+=Math.max(near.length,far.length)
    const [w,h,d]=extents[kind]
    return {near,far,w:w*.001,h:h*.001,d:d*.001,span:.001*Math.max(w,h,d),
      level:-1,next:0,priority:0,last:-1}
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Uint16BufferAttribute(st.map(n=>Math.round(n*65535)),2,true))
  geo.setAttribute('color',new T.Uint8BufferAttribute(rgb.map(n=>Math.min(255,Math.round(n*255))),3,true))
  geo.setAttribute('stock',new T.Float32BufferAttribute(part,4))
  // Compute pose-independent normals once. Only the visible index
  // spans are resubmitted as an object crosses a level of detail.
  const Indices=index()>65535?Uint32Array:Uint16Array
  const joined=new Indices(records.reduce((n,r)=>n+r.near.length+r.far.length,0))
  let j=0
  for(const r of records){
    joined.set(r.near,j);j+=r.near.length
    joined.set(r.far,j);j+=r.far.length
  }
  geo.setIndex(new T.BufferAttribute(joined,1))
  geo.computeVertexNormals()
  // Smooth the UV split where the printed sleeve wraps around. Keep
  // hard creases at every metal bead and folded cardboard corner.
  const normal=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
  for(let i=0;i<seams.length;i+=2){
    const first=seams[i],last=seams[i+1]
    a.fromBufferAttribute(normal,first).add(b.fromBufferAttribute(normal,last)).normalize()
    normal.setXYZ(first,a.x,a.y,a.z);normal.setXYZ(last,a.x,a.y,a.z)
  }
  geo.setIndex(new T.BufferAttribute(new Indices(capacity),1).setUsage(T.DynamicDrawUsage))
  geo.setDrawRange(0,0)
  return {geo,records}
}


// Only one pose table and one painted mesh. Camera, water reflection and
// glazing see precisely the same folds on the same simulation tick.
const animation=`
  attribute vec4 stock;
  uniform highp sampler2D parcelPose;
  varying vec3 coating;
  vec3 orient(vec4 quat,vec3 p){
    return p+2.*cross(quat.xyz,cross(quat.xyz,p)+quat.w*p);
  }
`
const fold=`
  int row=int(stock.x);
  vec4 centre=texelFetch(parcelPose,ivec2(0,row),0);
  vec4 rotation=texelFetch(parcelPose,ivec2(1,row),0);
  vec4 state=texelFetch(parcelPose,ivec2(2,row),0);
  vec3 rest=position;
  vec3 objectNormal=normal;
  float type=stock.y;
  float dry=1.-state.z;
  if(type>.5){
    bool paper=type<1.5;
    bool sack=!paper&&type<2.5;
    float z=rest.z*(type>2.5?10.81:5.48);
    float phase=state.y+z*2.85+rest.x*11.;
    float response=state.x*dry;
    float edge=z*z;
    // The centre crease is stiff. Moving air pulls one corner before
    // the other and bends the longitudinal axis of a loose sheet.
    float travel=(sack?.021:paper?.038:.013)*response*(state.w>0.?1.:.35);
    float lift=travel*sin(phase);
    if(paper){
      rest.y*=dry;
      objectNormal=mix(vec3(0.,1.,0.),objectNormal,dry);
      // Short waves break over the two unsecured newspaper corners.
      // The fold goes limp as fibres absorb water.
      float tip=smoothstep(.045,.13,abs(rest.x))*edge*response;
      rest.y+=.008*tip*sin(phase*1.7+rest.x*12.);
      objectNormal.x-=.14*tip*cos(phase*1.7+rest.x*12.);
    }
    if(sack){
      // Expand both sides of the film about their sewn perimeter.
      float pressure=(.85+.15*cos(state.y*.67))*response;
      rest.y*=1.+pressure*1.03;
      rest.x*=1.-pressure*.125;
      rest.z*=1.-pressure*.066;
      objectNormal.y/=1.+pressure*1.03;
      // Narrow handles flutter faster than the body, then collapse
      // as soon as the carrier touches the water.
      float pull=smoothstep(.08,.177,-rest.z)*pressure;
      rest.x+=.012*pull*sin(phase*2.26);
      rest.y+=.009*pull*cos(phase*2.26);
    }
    rest.y+=lift*(.1+edge);
    rest.xz*=1.-response*edge*.043;
    float slope=(.1+edge)*travel*cos(phase);
    objectNormal.xz-=objectNormal.y*vec2(11.*slope, (slope*2.85+lift*z*2.)*(type>2.5?10.81:5.48));
  }
  objectNormal=orient(rotation,normalize(objectNormal+vec3(1.e-7)));
  vec3 parcelPosition=orient(rotation,rest)*abs(state.w)+centre.xyz;
  if(type>.5)parcelPosition.y=max(parcelPosition.y,centre.w+.001);
  coating=vec3(stock.zw,state.z);
`
function skins(k,pose){
  const m=k.canvas(1024,1024,press,{side:T.DoubleSide,vertexColors:true,roughness:.45})
  // Do not apply the static masonry's algae line to moving objects.
  // Rain wetness, probe return and dynamic sky lighting remain active.
  m.defines.TT_ANIMAL=1
  m.onBeforeCompile=shader=>{
    shader.uniforms.parcelPose={value:pose}
    shader.vertexShader=animation+shader.vertexShader
      .replace('#include <beginnormal_vertex>',fold)
      .replace('#include <begin_vertex>','vec3 transformed=parcelPosition;')
    shader.fragmentShader='varying vec3 coating;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float absorbed=coating.z;
      roughnessFactor=mix(coating.x,min(.25,coating.x),absorbed);
      metalnessFactor=coating.y;
      diffuseColor.rgb*=1.-absorbed*(.12+.47*coating.x);
    `)
  }
  return m
}

// Project each object's oriented cross section onto the planks. The two
// dimensions and the shear come from its projected ellipsoid, so a rolling
// bottle has a long narrow footprint and a tumbling box follows its corners.
function contacts(count){
  const plate=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const alpha=new T.InstancedBufferAttribute(new Float32Array(count),1)
  plate.setAttribute('weight',alpha.setUsage(T.DynamicDrawUsage))
  const patch=new T.InstancedMesh(plate,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`attribute float weight;
      varying vec3 zone;
      void main(){
        zone=vec3(uv*2.-1.,weight);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 zone;
      void main(){
        float r=dot(zone.xy,zone.xy);
        float a=max(0.,1.-r);
        gl_FragColor=vec4(.008,.005,.002,zone.z*a*a*(.56+.31*a));
      }`
  }),count)
  patch.name='Dock litter · contact'
  patch.layers.set(1)
  patch.frustumCulled=false
  patch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  patch.count=0
  const matrix=new T.Matrix4()
  function place(o,r,distance){
    if(o.water||o.floor<0||distance>13.5)return
    matrix.makeRotationFromQuaternion(o.rot)
    const e=matrix.elements
    const {w,h,d}=r
    const y=.5*(Math.abs(e[1])*w+Math.abs(e[5])*h+Math.abs(e[9])*d)
    const gap=Math.max(0,o.pos.y-o.floor-y)
    if(gap>=.31)return
    const falloff=(1-gap/.31)*Math.min(1,(13.5-distance)*.33)
    const blur=.031+gap*.52
    const a=e[0]*w,b=e[4]*h,c=e[8]*d,f=e[2]*w,g=e[6]*h,l=e[10]*d
    const xx=Math.sqrt(a*a+b*b+c*c+blur*blur)
    const xz=(a*f+b*g+c*l)/xx
    const zz=Math.sqrt(Math.max(0,f*f+g*g+l*l+blur*blur-xz*xz))
    const j=patch.count++
    matrix.set(1.55*xx,0,0,o.pos.x,0,1,0,o.floor+.002,1.55*xz,0,1.55*zz,o.pos.z,0,0,0,1)
    patch.setMatrixAt(j,matrix)
    alpha.setX(j,falloff*falloff*.79)
  }
  return {patch,place,alpha}
}

export function litterArt(k,items,camera){
  if(!items.length)return ()=>{}
  const data=new Float32Array(items.length*12)
  const pose=new T.DataTexture(data,3,items.length,T.RGBAFormat,T.FloatType)
  pose.name='Dock litter · movement and absorption'
  pose.needsUpdate=true
  const {geo,records}=makeGeometry(items)
  const mesh=new T.Mesh(geo,skins(k,pose))
  mesh.name='Dock litter · Orchard Street'
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  const {patch,place,alpha}=contacts(items.length)
  k.scene.add(mesh,patch)
  const detailed=[],smallestFirst=(a,b)=>a.priority-b.priority
  const vp=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere(new T.Vector3(),.32)
  function poseAt(i,o,t,wind,scale){
    const p=i*12
    o.pos.toArray(data,p)
    data[p+3]=o.water?-10:o.floor
    o.rot.toArray(data,p+4)
    data[p+8]=o.flutter
    data[p+9]=o.seed*31.44+t*(6.6+o.seed*5.71)+wind*.81
    data[p+10]=o.wet
    data[p+11]=o.air?scale:-scale
  }
  return function update(t,wind,eye,q){
    if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const reach=25+7*q
    const focus=camera?.projectionMatrix.elements[5]||1
    const focal=.5*(k.viewportHeight||800)*focus
    let rebuild=false,moving=false,count=0
    detailed.length=0
    patch.count=0
    for(let i=0;i<items.length;i++){
      const r=records[i],o=items[i],d2=eye.distanceToSquared(o.pos)
      let level=0
      if(o.visible&&d2<reach*reach){
        bounds.center.copy(o.pos)
        const direct=!camera||frustum.intersectsSphere(bounds)
        bounds.center.y*=-1
        if(direct||eye.y>=0&&d2<625&&frustum.intersectsSphere(bounds)){
          const distance=Math.sqrt(d2)
          const pixels=focal*r.span/Math.max(.02,distance)
          // Hysteresis keeps a sleeping object on one detail level while
          // the player's shoulders move across a threshold.
          const threshold=(q===0?23:17)*(r.level===2?.8:1)
          level=direct&&(pixels>threshold||distance<2.6)&&distance<7+q*2?2:1
          if(level===2){
            r.priority=pixels*(r.level===2?1.15:1)
            detailed.push(r)
          }
          count+=level===2?r.near.length:r.far.length
          if(direct)place(o,r,distance)
          // At the simulation horizon reduce projected coverage continuously
          // without introducing transparent sorting or dither shimmer.
          const scale=1-T.MathUtils.smoothstep(distance,.8*reach,reach)
          if(r.level!==level||o.air||distance<9||scale<1||t-r.last>.076||t<r.last){
            poseAt(i,o,t,wind,scale);r.last=t;moving=true
          }
        }
      }
      r.next=level
    }
    // A gust can pile a large number of packages into a single eddy.
    // Keep every silhouette and spend detail on the closest labels.
    const budget=3*(4500+1550*q)
    if(count>budget){
      detailed.sort(smallestFirst)
      for(let i=0;i<detailed.length&&count>budget;i++){
        const r=detailed[i]
        r.next=1;count-=r.near.length-r.far.length
      }
    }
    for(const r of records)if(r.level!==r.next){r.level=r.next;rebuild=true}
    if(rebuild){
      const index=geo.index
      let n=0
      for(const r of records)if(r.level){
        const src=r.level===2?r.near:r.far
        index.array.set(src,n);n+=src.length
      }
      geo.setDrawRange(0,n)
      if(n){
        index.clearUpdateRanges()
        index.addUpdateRange(0,n)
        index.needsUpdate=true
      }
    }
    mesh.visible=geo.drawRange.count>0
    if(moving)pose.needsUpdate=true
    patch.visible=patch.count>0
    if(patch.visible){patch.instanceMatrix.needsUpdate=true;alpha.needsUpdate=true}
  }
}
