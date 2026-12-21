import * as T from 'three'

// The crate, watch log and marine receiver use the same atlas as the old
// stencilled markings. All of the small printing shares one opaque draw.
export function landingGear(k){
  const {at,box,rod,cyl,mesh}=k
  let seed=94105
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sheet=k.canvas(768,512,c=>{
    function ink(font,color,str,x,y,width){
      c.fillStyle=color;c.font=font;c.fillText(str,x,y,width)
    }
    function mark(x,y,tone){
      c.fillStyle=tone;c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill()
      c.fillStyle='#ede1b4';c.fillRect(x-2,y-2,2,1)
    }
    c.fillStyle='#b59a6f';c.fillRect(0,0,768,512)
    c.fillStyle='#d7b781';c.fillRect(5,5,502,186)
    c.fillStyle='#4f3821';c.fillRect(10,10,492,176)
    c.fillStyle='#d7b781';c.fillRect(14,14,484,168)
    ink('bold 87px sans-serif','#302316','N.Y. PORT',31,96,448)
    ink('bold 31px monospace','#392a19',"40°43'N / 73°59'W",38,136,323)
    c.fillStyle='#633a1a'
    for(let x=31;x<347;x+=2+Math.round(4*r()))c.fillRect(x,149,1+3*r(),21)
    c.fillStyle='#883d29';c.fillRect(369,108,110,63)
    ink('bold 42px monospace','#f4dba9','B-07',374,157,99)
    for(const x of [20,492])for(const y of [21,175])mark(x,y,'#392410')
    // Keep the original seeded stencil passes in the district's stream.
    c.fillStyle='#c4a679'
    for(let i=0;i<6100;i++)c.fillRect(k.rand()*512,k.rand()*196,k.rand()*5,k.rand()*4)
    // VHF face, emergency channel and slotted speaker mesh.
    c.save();c.translate(0,196)
    c.fillStyle='#1d2320';c.fillRect(0,0,512,316)
    c.fillStyle='#343b36';c.fillRect(5,4,502,307)
    c.fillStyle='#191f1e';c.fillRect(118,16,283,113)
    c.fillStyle='#889889';c.fillRect(125,22,268,97)
    c.fillStyle='#122522';c.fillRect(129,26,260,89)
    ink('bold 78px monospace','#6bffdb','16',146,96,111)
    ink('bold 19px monospace','#a0f5de','156.800',257,58,113)
    ink('bold 20px monospace','#8fc6b0','RX  USA',257,88,113)
    for(let i=0;i<6;i++){
      c.fillStyle='#69d3a5';c.fillRect(149+10*i,109-i,7,4+i)
    }
    ink('bold 19px sans-serif','#f9f5cd','VOL',32,120,57)
    ink('bold 19px sans-serif','#f9f5cd','SQL',425,120,56)
    c.fillStyle='#121817';c.fillRect(24,155,238,134)
    for(let i=0;i<11;i++){
      c.fillStyle='#363b38';c.fillRect(29,161+11*i,228,6)
      c.fillStyle='#65655a';c.fillRect(30,161+11*i,227,1.5)
    }
    ink('bold 21px sans-serif','#eee5c9','M A R I N E   /   V H F',284,173,183)
    for(let i=0;i<6;i++){
      const x=292+i%3*64,y=188+Math.floor(i/3)*49
      c.fillStyle='#181e1c';c.fillRect(x-3,y-3,59,45)
      c.fillStyle=i===0?'#af3a19':'#475450';c.fillRect(x,y,53,38)
      c.fillStyle='#acb2a9';c.fillRect(x+2,y,49,2)
      ink('bold 16px sans-serif','#edeed4',['16','UP','DN','CH','WX','SCAN'][i],x+8,y+25,37)
    }
    for(const x of [17,494])for(const y of [16,299])mark(x,y,'#111617')
    c.restore()
    // Hand annotated route card for the pump watch, in a folded sleeve.
    c.save();c.translate(512,0)
    c.fillStyle='#d6c8a3';c.fillRect(1,1,254,332)
    ink('bold 21px sans-serif','#242a2a','ORCHARD ST.',13,32,220)
    ink('bold 10px monospace','#88291c','LOWER EAST SIDE / SOUTH',13,49,208)
    c.save()
    c.beginPath();c.rect(10,62,236,186);c.clip();c.translate(130,150);c.rotate(.32)
    c.fillStyle='#6a7e79';c.fillRect(-33,-184,19,360)
    for(let j=-6;j<6;j++)for(let i=-3;i<3;i++){
      if(j===1||i===-1)continue
      const x=i*52,y=j*26
      c.fillStyle=r()<.3?'#928870':'#afa487';c.fillRect(x,y,47,21)
      c.fillStyle='#756b54';c.fillRect(x+3,y+2,41,2);c.fillRect(x+2,y+13,2,7)
      for(let q=7;q<48;q+=9)c.fillRect(x+q,y+3,1,16)
    }
    c.strokeStyle='#ab3924';c.lineWidth=3;c.beginPath()
    c.moveTo(-20,88);c.lineTo(-24,37);c.lineTo(51,36);c.lineTo(49,-41);c.lineTo(34,-42);c.stroke()
    c.beginPath();c.arc(34,-41,9,0,7);c.stroke();c.restore()
    ink('italic bold 22px serif','#5e251e','A-07    Low tide',15,279,205)
    ink('italic 20px serif','#423629','7 am   Check intake',15,310,215)
    for(const j of [113,225]){
      c.fillStyle='#574c353a';c.fillRect(0,j,256,2)
      c.fillStyle='#f5f0dc89';c.fillRect(0,j+2,256,2)
    }
    c.fillStyle='#095868';c.fillRect(0,336,256,176)
    c.fillStyle='#c4d5c6';c.fillRect(0,336,256,43)
    ink('bold 27px sans-serif','#344346','DISTRICT  03',12,369,232)
    ink('bold 72px sans-serif','#edc374','PIER',15,448,214)
    ink('bold 40px monospace','#fff3dc','ESSEX ST',16,492,222)
    c.restore()
    for(let j=0;j<5500;j++){
      c.fillStyle=j%3?'#e8d6b731':'#240f0a57'
      c.fillRect(r()*768,r()*512,r()*2+.6,r()*3+1)
    }
  },{metalness:.04,roughness:.69})
  function plate(x,y,z,w,h,u,v,s,t,rx=0,ry=0){
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,(u+s*uv.getX(i))/768,1-(v+t*(1-uv.getY(i)))/512)
    mesh(g,x,y,z,0xffffff,sheet,rx,ry)
  }
  function transceiver(){
    const ink=0x262a27,old=0xc38c46
    // The crate lid is at 1.6645 m. Keep the radio on its rubber feet
    // between the strapping. Its cord returns to the hand mic hook.
    at(.064,1.6645,-.062,-.124,()=>{
      for(const sign of [-1,1]){
        for(const end of [-1,1])box(.104*sign,.006,.052*end,.045,.016,.027,ink,'plain')
        box(.139*sign,.095,0,.017,.178,.158,old,'metal')
        box(.149*sign,.094,-.007,.008,.099,.089,ink,'plain')
        for(let j=0;j<4;j++)box(.155*sign,.065+j*.02,-.007,.007,.008,.08,0x5c6964,'metal')
        rod([.12*sign,.18,.004],[.12*sign,.237,.004],.008,ink,'plain')
      }
      box(0,.1,0,.269,.168,.148,0x58605a,'metal')
      box(0,.098,.077,.281,.171,.019,ink,'plain')
      plate(0,.098,.087,.272,.166,3,199,506,310)
      box(0,.19,.061,.284,.013,.077,old,'metal')
      box(0,.184,.009,.209,.004,.061,0x363832,'plain')
      rod([-.12,.236,.004],[.12,.236,.004],.01,ink,'plain')
      box(0,.235,.004,.142,.029,.029,0x393e36,'plain')
      for(const side of [-1,1]){
        const x=side*.105
        cyl(x,.149,.088,.021,.007,0xa49f94,'metal',10,Math.PI/2)
        cyl(x,.149,.1,.017,.022,ink,'plain',10,Math.PI/2)
        box(x+.003*side,.158,.112,.002,.011,.002,0xf8e3b5,'metal',0,0,-side*.35)
      }
      const x=.099
      cyl(x,.199,-.046,.012,.032,0xaaa395,'metal')
      cyl(x,.228,-.046,.01,.034,ink,'plain',7,0,0,0,.006)
      rod([x,.238,-.046],[x,.545,-.046],.0034,ink,'plain',5)
      cyl(x,.544,-.046,.005,.015,0xba5424,'metal',6)
      box(-.183,.105,.017,.052,.097,.043,0x252722,'plain',0,0,-.077)
      box(-.182,.114,.039,.044,.046,.008,0x575248,'metal',0,0,-.077)
      for(let j=0;j<5;j++)box(-.183+.0005*j,.104+j*.006,.044,.035,.003,.003,0x1e211d,'plain',0,0,-.077)
      box(-.156,.124,.012,.029,.015,.032,0x777866,'iron')
      const wire=new T.CatmullRomCurve3([[-.183,.061,.017],[-.184,.017,.072],[-.158,.008,.122],[-.065,.01,.13],[-.037,.033,.088]].map(p=>new T.Vector3(...p)))
      mesh(new T.TubeGeometry(wire,16,.005,5),0,0,0,0x201d18,'plain')
    })
    at(-.126,1.6645,.141,.153,()=>{
      box(0,.0015,0,.157,.003,.193,0x917c59,'plain')
      plate(0,.0035,0,.157,.193,514,2,251,331,-Math.PI/2)
      // Carpenter's pencil laid over the folded street chart.
      rod([-.047,.007,.087],[.065,.007,-.015],.004,0xffae31,'metal')
      rod([.065,.007,-.015],[.076,.007,-.025],.0026,0xcfab7e,'wood',5)
    })
  }
  function cargo(close){
    if(close){
      transceiver()
      plate(0,1.361,.3295,.427,.166,1,1,510,194)
    }else plate(0,1.6655,0,.397,.151,1,1,510,194,-Math.PI/2)
  }

  // Build the tyre bead, recessed sidewall, shoulder and tread from a
  // section. The life floats use the same lathe with a broader foam core.
  const profiles={
    tyre:[[.181,0,.27],[.18,.05,.37],[.193,.076,.8],[.224,.091,.62],[.289,.084,.82],[.331,.073,.43],[.353,.054,.72],[.353,-.054,.67],[.321,-.08,.43],[.19,-.072,.48]],
    float:[[.184,0,.52],[.186,.047,.68],[.212,.067,.87],[.277,.067,1],[.317,.052,.92],[.336,.024,.77],[.336,-.035,.62],[.296,-.062,.7],[.21,-.064,.51],[.185,-.042,.47]]
  }
  function rim(tyre){
    const profile=tyre?profiles.tyre:profiles.float
    const N=tyre?16:36,size=profile.length,positions=[],colors=[],uv=[],indices=[]
    for(let j=0;j<=N;j++){
      // Narrow pairs of edge loops retain the sharp reflectors at each
      // sling point, with no secondary surface to flicker in shallow light.
      const index=tyre?j:Math.floor(j/9)*9+[0,1.2,2.4,3.47,3.58,5.42,5.53,6.6,7.8][j%9]
      const angle=index*Math.PI*2/N,co=Math.cos(angle),si=Math.sin(angle)
      const tint=tyre?new T.Color(0x392f2b):new T.Color((j%9===4||j%9===5)?0xffebcb:0xe95a24)
      for(let a=0;a<size;a++){
        const [radius,depth,shade]=profile[a]
        const val=shade*(.75+.24*r())*(tyre&&a===4?.57:1)
        positions.push(radius*co,radius*si,depth)
        colors.push(tint.r*val,tint.g*val,tint.b*val)
        uv.push(3*j/N,a*.075)
        if(j<N){
          const i=j*size+a,l=j*size+(a+1)%size
          indices.push(i,l,l+size,i,l+size,i+size)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    const n=g.attributes.normal
    for(let i=0;i<size;i++){
      const a=i+N*size
      const v=new T.Vector3().fromBufferAttribute(n,i).add(new T.Vector3().fromBufferAttribute(n,a)).normalize()
      n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(a,v.x,v.y,v.z)
    }
    return g
  }
  const fender=rim(true),ring=rim(false)
  // The narrow raised letters and shoulder grooves on old rubber catch
  // side lighting without tessellating the inside of the tyre.
  const moulding=new T.TorusGeometry(.258,.005,3,16)
  function tyre(x,z,s){
    mesh(fender,x,.501,z,0xffffff,'plain',0,-s*Math.PI/2,0)
    mesh(moulding,x-s*.087,.501,z,0x332b27,'plain',0,-s*Math.PI/2,0)
  }
  function landing(){
    // Faces anyone coming back from the rear passage over the north bridge.
    box(1.97,1.702,7.218,.764,.545,.037,0x967656,'iron')
    plate(1.97,1.702,7.198,.742,.521,514,339,251,169,0,Math.PI)
    for(const x of [1.67,2.27]){
      box(x,1.672,7.259,.054,.66,.077,0xb5956f,'metal')
      for(const y of [1.489,1.915])cyl(x,y,7.194,.018,.02,0x774d3a,'metal',6,Math.PI/2)
    }
  }
  function lifeline(x,z,yaw,hemp){
    at(x,1.628,z,yaw,()=>{
      mesh(ring,0,0,0,0xffffff,'metal')
      const pts=[]
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,d=.326+.05*(1-Math.abs(Math.sin(2*a)))
        pts.push(new T.Vector3(d*Math.cos(a),d*Math.sin(a)-.012,d===.326?.006:.023))
      }
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),32,.009,4,true),0,0,0,0xffeac3,hemp)
      for(let i=0;i<4;i++){
        const a=Math.PI*.25+i*Math.PI*.5
        box(.345*Math.cos(a),.345*Math.sin(a)-.008,.016,.036,.047,.041,0xa24328,'metal',0,0,a)
      }
      for(const side of [-1,1]){
        box(side*.144,.095,-.078,.035,.414,.024,0x674136,'iron')
        box(side*.144,-.281,-.022,.035,.029,.127,0x895943,'iron')
        box(side*.144,-.257,.046,.035,.063,.022,0x937462,'metal')
      }
    })
  }
  return {cargo,tyre,lifeline,landing}
}
