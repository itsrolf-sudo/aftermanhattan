import * as T from 'three'

// World X, Z, yaw, coachwork, faded factory paint and registration. Local
// +Z is the front bumper. Leave the run under each span clear of wreckage.
const motorPool=[
  [-3.95,-10.90,-.32,'cab',  0xffb719,'6R32'],
  [ 4.55, -5.00,3.06,'saloon',0x9f4937,'LWB 3149'],
  [ 3.60,-20.10,2.75,'truck', 0xe3dbbe,'87426 MG'],
  [-3.60,-26.30, .12,'estate',0x477174,'JAJ 0837'],
  [ 1.00,-41.00,-.97,'cab',   0xf3a41b,'3M72'],
  [-3.85,-47.70, .94,'van',   0x718678,'49183 KF'],
  [ 4.30,-56.70,3.10,'estate',0xbdbca8,'JNB 6520'],
  [-3.00,-61.70,-.32,'saloon',0x4f5863,'HEX 5220'],
  [-4.45,-75.00, .18,'truck', 0xb09977,'36264 KL'],
  [ 3.00,-87.00,2.77,'cab',   0xf7ac26,'2D91']
]
const pi=Math.PI,half=pi*.5,white=0xffffff,trim=0x292825,seal=0x171d1f,steel=0xafa997,oxide=0x917259
const sides=[-1,1]

// One atlas, including the commercial plates, painted lettering and top
// signs. Four-pixel gutters protect text on neighbouring mip levels.
function lettering(k,rand){
  const mat=k.canvas(1024,768,(c,w,h)=>{
    function text(s,x,y,size,color,limit=228,font='sans-serif'){
      c.fillStyle=color;c.font='bold '+size+'px '+font;c.textAlign='center'
      c.fillText(s,x,y,limit)
    }
    const navy='#172726',gold='#f9b026',paper='#f5ebd5'
    for(let id=0;id<24;id++){
      c.save();c.translate(256*(id%4),128*Math.floor(id/4))
      const taxi=motorPool[id]?.[3]==='cab'
      c.fillStyle=taxi?'#ecae33':paper;c.fillRect(0,0,256,128)
      if(id<10){
        c.fillStyle='#1b3644';c.fillRect(3,4,250,27)
        c.strokeStyle='#3b3e35';c.lineWidth=4;c.strokeRect(7,7,242,114)
        text('N E W   Y O R K',128,26,20,paper)
        text(motorPool[id][5],128,88,57,navy,221,'monospace')
        text(taxi?'TAXI':id===2||id===5||id===8?'COMMERCIAL':'THE EMPIRE STATE',128,112,16,navy)
        for(let x of [47,209])for(let y of [21,108]){
          c.beginPath();c.arc(x,y,4,0,pi*2);c.fillStyle='#7c664a';c.fill()
        }
      }else if(id<13){
        c.fillStyle=gold;c.fillRect(0,0,256,128)
        c.fillStyle=navy;c.beginPath();c.arc(179,65,54,0,2*pi);c.fill()
        text('T',179,100,97,gold,77)
        text('NYC',68,76,48,navy,105)
        text(['6R32','3M72','2D91'][id-10],69,104,22,navy,92,'monospace')
      }else if(id<16){
        c.fillStyle=navy;c.fillRect(0,0,256,128)
        text('N E W   Y O R K',128,32,18,paper)
        text('TAXI',128,103,86,gold,204)
      }else if(id<19){
        const brand=id-16
        c.fillStyle=['#146155','#8e3623','#24465c'][brand];c.fillRect(0,0,256,128)
        c.strokeStyle=paper;c.lineWidth=2;c.strokeRect(10,10,236,108)
        text(['MARKET ST.','ROSA’S','EAST RIVER'][brand],128,65,43,paper)
        text(['GROCERY & ICE','FLOWERS','RADIO SERVICE'][brand],128,94,22,paper,190)
      }else if(id<22){
        c.fillStyle=['#a94732','#3e5256','#ad7140'][id-19];c.fillRect(0,0,256,128)
        text(['BARCLAY','EMPIRE','DELANCEY'][id-19],128,63,63,paper,222,'serif')
        c.fillStyle=gold;c.fillRect(16,73,224,3)
        text(['FROZEN FOODS','ELECTRIC CO.','MOVING + STORAGE'][id-19],128,104,27,paper,224)
      }else{
        c.fillStyle=navy;c.fillRect(0,0,256,128)
        if(id===22){
          for(let i=0;i<8;i++)for(let j=0;j<2;j++){
            c.fillStyle=(i+j)%2?'#ddad3f':navy;c.fillRect(i*32,j*64,32,64)
          }
        }else{
          text('KEEP CLEAR',128,56,48,paper,220)
          text('24  HOUR  ACCESS',128,97,24,gold,205)
        }
      }
      for(let i=0;i<420;i++){
        c.fillStyle=i%2?'rgba(50,28,8,.23)':'rgba(230,219,183,.24)'
        c.fillRect(rand()*255,rand()*124,1+rand()*2,rand()*7)
      }
      c.restore()
    }
  },{roughness:.67,metalness:.1})
  return (id,x,y,z,w,h,yaw=0,pitch=0)=>{
    const g=new T.PlaneGeometry(w,h),v=g.attributes.uv
    for(let i=0;i<4;i++)v.setXY(i,(id%4+.012+.976*v.getX(i))*.25,
      1-(Math.floor(id/4)+.022+.956*(1-v.getY(i)))/6)
    k.mesh(g,x,y,z,white,mat,pitch,yaw)
  }
}

// A station consists of any number of points across a body panel. Build
// continuous normals and physical grain coordinates for every strip.
function skin(k,rows,color,mat,reverse=false,shade=null){
  const p=[],uv=[],idx=[],paint=[],n=rows[0].length
  let a=0
  for(let i=0;i<rows.length;i++){
    let b=0
    const r=rows[i]
    if(i)a+=Math.hypot(...r[0].map((v,l)=>v-rows[i-1][0][l]))
    for(let j=0;j<n;j++){
      const v=r[j],off=i*n+j
      p.push(...v)
      if(j)b+=Math.hypot(...v.map((el,l)=>el-r[j-1][l]))
      uv.push(.68*a,.68*b)
      if(shade)paint.push(...shade(v,i,j))
      if(i&&j)idx.push(off-n-1,off-1,off,off-n-1,off,off-n)
    }
  }
  if(reverse)idx.reverse()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(shade)g.setAttribute('color',new T.Float32BufferAttribute(paint,3))
  g.setIndex(idx);g.computeVertexNormals()
  k.mesh(g,0,0,0,color,mat)
}

function powertrain(k){
  const {cyl,box,mesh,shadow}=k
  const rim=new T.TorusGeometry(.192,.013,4,17)
  const tyre=new T.TorusGeometry(.267,.077,6,20)
  tyre.scale(1,1,1.41)
  // Embossed sidewall extending past the inset hubcap.
  const stud=new T.CircleGeometry(.013,6)
  const sidewall=new T.TorusGeometry(.242,.036,4,18)
  return (s,z,flat,missing)=>{
    const y=flat?.267:.328
    const x=.809*s
    shadow(x,0,z,.64,1.04,.84)
    mesh(tyre,x,y,z,trim,'plain',0,half)
    cyl(s*.813,y,z,.223,.132,0x38322b,'iron',16,0,0,half)
    mesh(sidewall,s*.881,y,z,trim,'plain',0,half)
    mesh(rim,s*.904,y,z,missing?oxide:steel,'metal',0,half)
    if(!missing)for(let i=0;i<7;i++){
      const a=2*pi*i/7
      box(s*.909,y+.119*Math.cos(a),z+.119*Math.sin(a),.025,.141,.041,steel,'metal',a)
    }
    cyl(s*.913,y,z,.076,.022,missing?0xa07359:0x716a5c,missing?'iron':'metal',10,0,0,half)
    for(let i=0;i<5;i++){
      const a=2*pi*i/5
      mesh(stud,s*.925,y+.054*Math.cos(a),z+.054*Math.sin(a),0xd2c4a6,'metal',0,s*half)
    }
  }
}


// The rails on either side turn up around the tyre instead of running
// straight through the wheel. Front impact deforms the last three stations.
function coach(k,tint,cargo,estate,damage,rand){
  const {beam,box,rod}=k
  const rear=estate||cargo?-2.09:-1.69
  const nose=cargo?1.38:1.14
  const zs=[-2.37,-2.29,-2.09,-1.69,-.92,0,.92,nose,2.09,2.29,2.37]
  for(let s of sides)for(let i=0;i<=10;i++){
    zs.push(s*1.43+.407*Math.cos(i*pi/10))
  }
  zs.sort((a,b)=>a-b)
  function shoulders(z){
    const m=Math.abs(z),taper=Math.max(0,m-2.09)
    const rise=Math.abs(m-1.43)
    const cut=rise<=.4070001
    const wing=(z>0&&damage?Math.max(0,z-1.87):0)
    const arch=cut?.319+Math.sqrt(Math.max(0,.407**2-rise**2)):.162
    const w=.928-Math.max(0,m-1.68)*.061-1.36*taper*taper
    const upper=.954-.16*Math.max(0,z-1.14)**2-.08*Math.max(0,-1.69-z)
    return {w,arch,upper,wing,cut}
  }
  const ends=[]
  for(let s of sides){
    const contour=zs.map(z=>{
      const {w,arch,upper,wing,cut}=shoulders(z)
      const a=arch,r=upper-a,j=(wing&&s>0)?wing*.122*(1+Math.sin(z*43)):0
      const onSill=w-(cut?-.016:.024)-j
      return [[s*(onSill-.133),a+.006,z],[s*onSill,a,z],
        [s*(onSill+.016),a+.057*r,z],[s*w,a+.458*r,z],
        [s*(w-.006-j),a+.879*r,z],[s*(w-.058-j),upper,z]]
    })
    ends.push(contour)
    skin(k,contour,tint,'metal',s>0,(v,i,j)=>{
      const d=[.11,.27,.54,.79,.93,.8][j]*(.85+rand()*.15)
      return [d,d*.97+.014,d*.89+.036]
    })
    for(let i=1;i<zs.length;i++)if(shoulders(zs[i]).cut&&shoulders(zs[i-1]).cut&&Math.abs(zs[i]-zs[i-1])<.18)
      rod(contour[i-1][1],contour[i][1],.012,0x62584a,'metal',5)
    for(let end of sides)box(s*.672,.454,end*1.43,.155,.49,.828,0x191d1e,'plain')
    box(s*.937,.228,0,.048,.094,1.977,trim,'iron')
    for(let z of [-.991,-.115,.981]){
      const A=[s*.922,.226,z-.038],B=[s*.932,.621,z],C=[s*.925,.866,z+.027],D=[s*.87,.955,z+.036]
      for(const [p,q] of [[A,B],[B,C],[C,D]])beam(p,q,.012,.012,0x201d16,'plain')
    }
    for(const z of [-.854,.062]){
      box(s*.934,.798,z,.026,.055,.213,trim,'metal')
      box(s*.956,.808,z+.013,.043,.039,.154,steel,'metal')
    }
    box(s*.928,.352,0,.036,.048,2.00,trim,'metal')
    // Ledge profile and short chrome drip channel.
    box(s*.875,.955,(nose+rear)/2,.044,.039,nose-rear,seal,'metal')
    box(s*.901,.956,(nose+rear)/2,.015,.015,nose-rear,steel,'metal')
  }
  // Radiused hood, trunk and the shallow shoulder along both door sills.
  for(let front of sides){
    const hood=zs.filter(z=>front>0?z>=nose:z<=rear)
    const rows=hood.map(z=>{
      const {w,upper,wing}=shoulders(z)
      return [-1,-.862,-.822,-.64,0,.64,.822,.862,1].map(x=>{
        const crease=x>.3&&wing?wing*.072*(1+Math.cos(29*z-x*2)):0
        const crown=(1-x*x)*.051+((Math.abs(x)===.822)?.015:0)
        const d=x>0?wing*.122*(1+Math.sin(z*43)):0
        return [x*(w-.058-d),upper+crown-crease,z]
      })
    })
    skin(k,rows,tint,'metal',false,(v,i,j)=>{
      const r=(j===1||j===7?.55:.88)+.12*rand()
      return [r,.985*r,.92*r]
    })
    const cap=ends.map(s=>s[front>0?s.length-1:0])
    const face=[]
    for(let j=1;j<6;j++)face.push([cap[0][j],cap[1][j]])
    skin(k,face,tint,'metal',front>0)
    const crown=rows[front>0?rows.length-1:0]
    skin(k,[crown.map(([x,y,z],j)=>[x,.83*cap[0][5][1],z-.003*front]),crown],tint,'metal',front>0)
    for(const edge of [1,7])for(let j=1;j<rows.length;j++)
      rod(rows[j-1][edge],rows[j][edge],.005,0x37312a,'plain',4)
  }
  box(0,.255,0,1.248,.221,4.55,0x4a4032,'iron')
  box(0,.455,0,1.61,.153,2.12,0x231e1a,'plain')
  box(0,.778,0,1.525,.064,2.43,0x343632,'plain')
  box(0,.868,.964,1.655,.178,.344,0x25201e,'plain')
  return {rear,nose}
}

function lampAndBumper(k,sign,id,front,tint,damage){
  const {box,cyl}=k
  const h=front?.714:.929
  box(0,(h+.17)*.5,0,1.494,h-.17,.179,tint,'metal')
  box(0,.325,.083,1.634,.176,.124,tint,'metal')
  box(0,.228,.06,1.591,.061,.127,trim,'plain')
  box(0,.419,.093,1.55,.03,.098,0x8f8772,'metal')
  for(let s of sides){
    box(s*.798,.337,-.012,.134,.188,.227,damage&&s>0?oxide:tint,damage&&s>0?'iron':'metal',0,s*.42)
    box(s*.681,.316,.144,.15,.067,.013,front?0xb2ae89:0xb73123,'metal')
  }
  if(front){
    box(0,.571,.092,.863,.279,.033,trim,'metal')
    box(0,.567,.117,.81,.225,.013,0x0e1313,'plain')
    for(let j=0;j<6;j++)
      box(0,.48+.035*j,.134,.802-j*.008,.01,.017,j%2?0x817661:steel,'metal')
    for(const s of sides)box(s*.415,.577,.128,.021,.269,.018,steel,'metal')
    cyl(0,.617,.152,.068,.028,steel,'metal',12,half)
    cyl(0,.617,.168,.049,.019,0x414743,'metal',10,half)
    box(0,.619,.184,.065,.012,.01,0xd3c9b2,'metal')
    for(const s of sides){
      const broken=s===1&&damage
      box(s*.603,.587,.089,.341,.169,.057,broken?oxide:steel,broken?'iron':'metal')
      box(s*.603,.587,.12,.314,.135,.018,seal,'plain')
      for(let m=0;m<2;m++){
        const x=s*(.514+.119*m)
        cyl(x,.589,.135,.059,.019,steel,'metal',10,half)
        cyl(x,.589,.152,.049,.023,broken?0x2a231d:0xc5c6b6,'plain',10,half)
        if(!broken)cyl(x,.589,.166,.029,.012,0xfbf4da,'metal',9,half)
      }
      if(!broken)box(s*.727,.585,.139,.043,.127,.034,0xea8127,'metal')
    }
  }else{
    box(0,.637,.097,1.506,.042,.036,steel,'metal')
    box(0,.722,.105,.144,.046,.043,trim,'metal')
    for(let s of sides){
      box(s*.571,.749,.092,.395,.175,.047,0x471818,'metal')
      box(s*.552,.749,.124,.294,.138,.033,0xb02b21,'metal')
      box(s*.716,.749,.124,.065,.137,.033,0xdc7731,'metal')
      for(let i=0;i<4;i++)box(s*.54,.687+.039*i,.15,.263,.009,.011,0x72241c,'plain')
      box(s*.481,.729,.151,.105,.039,.012,0xd4c8ac,'metal')
      cyl(s*.58,.184,-.067,.044,.292,trim,'iron',9,half)
    }
  }
  const y=front?.35:.544
  box(0,y,.16,.356,.182,.029,trim,'metal')
  sign(id,0,y,.178,.334,.16)
}

function seats(k,cargo,estate){
  const {box,rod,mesh}=k
  for(let s of sides){
    for(let z of (cargo?[.194]:[.12,-.874])){
      box(.409*s,.684,z+.04,.595,.131,.57,0x65503d,'cloth')
      box(.409*s,.92,z-.24,.559,.589,.124,0x574431,'cloth',-.143)
      box(.409*s,1.299,z-.29,.321,.207,.137,0x473f33,'cloth',-.154)
      for(let d of sides)rod([.409*s+d*.074,1.15,z-.275],[.409*s+d*.074,1.248,z-.275],.012,steel,'metal')
    }
  }
  box(0,.605,-.363,1.502,.08,1.977,0x312b28,'plain')
  rod([.418,.778,.827],[.418,.929,.552],.05,seal,'metal')
  mesh(new T.TorusGeometry(.17,.018,5,16),.418,.945,.546,trim,'metal',-.392)
  rod([.26,.939,.543],[.577,.939,.543],.024,trim,'plain')
  box(.418,.939,.543,.144,.092,.05,trim,'metal')
  box(0,1.351,.371,.246,.068,.047,trim,'plain')
  rod([0,1.382,.368],[0,1.472,.346],.014,steel,'metal')
  if(estate)box(0,.691,-1.61,1.41,.251,.891,trim,'cloth')
}

// Curved laminated glass with worn seals, an intact windscreen or the
// remains of a broken pane, and a closed metal roof with a rolled edge.
function greenhouse(k,tint,deck,estate,cargo,id,glass,rand){
  const {box,rod,beam}=k
  const {rear,nose}=deck
  const y=estate||cargo?1.543:1.447
  const start=estate||cargo?-1.953:-1.041, end=cargo?.778:.291
  const a=cargo?-.241:start
  const rows=[]
  for(const z of [a,a+.119,(a+end)*.5,end-.091,end]){
    rows.push([-1,-.941,-.749,0,.749,.941,1].map(t=>[t*.756,y+.057*(1-t*t)+.021*Math.cos((z-(a+end)/2)*pi/(end-a)),z]))
  }
  skin(k,rows,tint,'metal')
  skin(k,rows,0x3b3834,'plain',true)
  // Crosswind side and pillars.
  for(const s of sides){
    const A=[s*.873,.945,rear],B=[s*.745,y,start],C=[s*.745,y,end],D=[s*.873,.945,nose]
    if(!cargo)beam(A,B,.133,.097,tint,'metal')
    beam(C,D,.082,.067,tint,'metal')
    beam([s*.745,y,a],C,.073,.065,tint,'metal')
    rod([s*.766,y-.033,a],[s*.766,y-.033,end],.016,seal,'plain')
    if(!cargo){
      const E=[s*.865,.945,-.091],F=[s*.748,y,-.104]
      const broken=(id===4&&s<0)||(s>0&&id%4===0)
      if(!broken)skin(k,[[A,B],[E,F]],0x91a5aa,glass,s>0)
      else{
        // Asymmetric shards remain at the seal. The opening exposes the
        // headrest, rear bench and far street through the second pane.
        const pieces=[]
        for(let j=0;j<=15;j++){
          const t=j/15,h=rand()**2*.281+.017
          const p=rear+t*(-.091-rear),q=start+t*(-.104-start)
          pieces.push([[s*.86,.954,p],[s*(.86-h*.112),.954+(y-.954)*h,p+(q-p)*h]])
        }
        skin(k,pieces,0xb2dbde,glass,s>0)
      }
      skin(k,[[E,F],[D,C]],0x8daaba,glass,s>0)
      beam(E,F,.084,.089,trim,'metal')
      rod([s*.894,.962,-.088],[s*.784,y,-.104],.013,steel,'metal')
      // Small quarter light at the rear.
      const q=estate?-.98:-1.176
      beam([s*.867,.952,q],[s*.747,y,estate?-.954:-.704],.033,.043,seal,'metal')
      if(estate)rod([s*.648,y+.106,start+.219],[s*.648,y+.106,end-.183],.027,trim,'metal')
    }else{
      const lo=[s*.87,.953,-.148],hi=[s*.735,y,-.153]
      skin(k,[[lo,hi],[D,C]],0x839da5,glass,s>0)
      beam(lo,hi,.098,.097,trim,'metal')
    }
    const m=cargo?.964:.826
    rod([s*.862,.948,m],[s*.982,1.031,m],.029,seal,'metal')
    box(s*1.01,1.056,m,.227,cargo?.189:.11,.097,trim,'metal',.026,-s*.178,-s*.06)
    box(s*1.022,1.057,m-.055,.167,cargo?.153:.085,.018,0xadc4bc,'metal',.026,-s*.178,-s*.06)
  }
  for(const side of sides){
    if(cargo&&side<0)continue
    const low=side>0?nose:rear,high=side>0?end:start
    const pane=[]
    for(let j=-4;j<=4;j++){
      const t=j/4
      pane.push([[.871*t,.929+.048*(1-t*t),low+.039*(1-t*t)*side],
        [.745*t,y+.054*(1-t*t),high]])
    }
    skin(k,pane,0x95adb0,glass,side<0)
    for(let j=0;j<8;j++){
      rod(pane[j][1],pane[j+1][1],.024,seal,'plain')
      rod(pane[j][0],pane[j+1][0],.021,seal,'plain')
    }
    if(side>0){
      // Synchronised blades came to rest at the base of the windscreen.
      for(let s of sides){
        const x=s*.354
        rod([x-.242,.986,low],[x,.999,low-.023],.014,seal,'metal')
        rod([x-.261,.994,low-.01],[x+.249,1.012,low-.026],.014,trim,'plain')
      }
      if(id===0||id===6){
        // Conchoidal break with tapering radial cracks. Evaluate points
        // on the curved pane to keep the glass and the breaks in register.
        const hit=(t,f)=>[
          t*(.871-.126*f),
          .929+.048*(1-t*t)+f*(y-.929+.006*(1-t*t))+.003,
          (low+.039*(1-t*t))*(1-f)+high*f+.008]
        const hub=hit(-.48,.354)
        let p=null
        for(let i=0;i<=8;i++){
          const theta=i*pi/4,dx=Math.cos(theta),dy=Math.sin(theta)
          const n=hit(-.48+.087*dx,.354+.083*dy)
          rod(n,hub,.004,0xc6d3ce,'plain',4)
          if(p)rod(p,n,.0028,0xabbab5,'plain',4)
          const f=.166+.173*rand()
          rod(n,hit(-.48+f*dx,.354+f*dy),.003,0xc3c9b9,'plain',4)
          p=n
        }
      }
    }
  }
  rod([.208,y+.054,a+.081],[.214,y+.32,a-.15],.009,trim,'metal',5)
  return y
}

function livery(k,id,y,sign){
  const {box,cyl}=k
  const n=id===0?0:id===4?1:2
  // Hired light and the two tilted advertising faces on its steel frame.
  box(0,y+.113,-.292,.612,.095,.992,trim,'metal')
  box(0,y+.209,.163,.572,.224,.128,0xcdae66,'metal')
  sign(13+n,0,y+.213,.23,.544,.195)
  for(let s of sides){
    for(let z of [.092,-.641])cyl(.252*s,y+.059,z,.047,.075,trim,'plain')
    box(.158*s,y+.322,-.322,.028,.365,.722,0x605748,'metal',0,0,s*.336)
    // A weathered ad angled inwards along the ridge of the lightbox.
    k.at(.173*s,y+.328,-.322,s*half,()=>{
      sign(16+n,0,0,0,.672,.308,0,-.336)
    })
    sign(10+n,s*.94,.596,.42,.738,.289,s*half)
    sign(22,s*.942,.406,.425,.78,.041,s*half)
  }
  box(0,y+.504,-.316,.215,.028,.747,trim,'metal')
}

function commercial(k,u,id,sign,tint,van){
  const {box,rod}=k
  const w=van?.884:.989,h=van?2.055:2.616
  const z=-1.298,len=2.378,back=z-len/2
  box(0,(h+.914)/2,z,w*2,h-.914,len,tint,'metal')
  box(0,1.248,.005,1.404,.598,.259,tint,'metal')
  box(0,h+.063,z,2*w+.023,.133,len+.051,0x908776,'metal')
  box(0,h+.141,z,w*2-.161,.044,len-.141,0x746753,'iron')
  box(0,.886,z,w*2+.064,.102,len+.061,0x827463,'iron')
  for(const s of sides){
    for(const a of [back+.041,-.15]){
      box(s*w,(h+.92)/2,a,.059,h-.884,.081,steel,'metal')
      for(let i=0;i<=5;i++)box(s*(w+.032),.97+(h-.96)*i/5,a,.021,.023,.023,trim,'metal')
    }
    for(let a=.996;a<h-.006;a+=.098)box(s*w,a,z,.014,.031,len-.15,0x887765,'metal')
    const logo=van?20:id===2?19:21
    sign(logo,s*(w+.011),.47+h*.52,z,1.97,van?.805:1.089,s*half)
    box(s*w*.449,.52+h*.5,back, w*.87,h-.97,.061,0x998d73,'metal')
    rod([s*.229,1,back-.06],[s*.229,h-.016,back-.06],.021,trim,'iron')
    for(let a of [1.119,h-.174]){
      box(s*w*.85,a,back-.033,.223,.076,.035,steel,'metal')
      box(s*.229,a,back-.061,.081,.095,.048,trim,'metal')
    }
    box(s*.39,1.226,back-.08,.334,.036,.035,steel,'metal')
    box(s*(w-.144),.862,back-.052,.118,.076,.035,0x9a2a18,'metal')
    if(!van)box(s*.748,h+.132,back-.014,.095,.061,.055,0xd8963c,'plain')
  }
  sign(23,.52,h-.334,back-.046,.375,.212,pi)
  for(let j=0;j<3;j++)u.solid(0,.925+(h-.75)*.5,back+.397+j*.794,2*w,h-.75,.794)
}

// Narrow ribbons of algae snag on the wing mirrors and failed wipers.
// Tapered tips trail up into the current. Fold the ribbons back for the
// reverse faces so near and far views share the same batch.
function fouling(k,x,y,z,rand){
  for(let i=0;i<9;i++){
    const a=x+.084*(rand()-.5),h=.051+.153*rand(),w=.016+rand()*.023
    const r=.124*(rand()-.42),offset=rand()*6
    const strip=[]
    for(let j=0;j<=4;j++){
      const t=j/4,u=a+t*r+.027*t*Math.sin(j*1.74+offset)
      const b=y+t*h,c=z+.068*t+.014*Math.cos(j*1.66+offset)
      strip.push([[u,b,c],[u+w*(1-.94*t),b,c+.009]])
    }
    const color=rand()<.5?0x565e33:0x73804a
    skin(k,strip,color,'plain')
    skin(k,strip,0x424c27,'plain',true)
  }
}

export function wrecks(k,u){
  const {at,shadow,box,beam,rod}=k
  let seed=25582
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const sign=lettering(k,rand),wheel=powertrain(k)
  const glass=new T.MeshStandardMaterial({transparent:true,depthWrite:false,
    roughness:.35,metalness:.22,side:T.DoubleSide,opacity:.39})
  glass.forceSinglePass=true
  k.leaks??=[]
  k.stage('Submerged wrecks',27)
  motorPool.forEach(([x,z,yaw,kind,tint],id)=>at(x,-5.85,z,yaw,()=>{
    const cab=kind==='cab',cargo=kind==='van'||kind==='truck',estate=kind==='estate'
    const damage=id===1||id===4||id===5||id===8
    const deck=coach(k,tint,cargo,estate,damage,rand)
    shadow(0,0,0,3.22,6.15,.83)
    for(let s of sides){
      at(0,0,s*2.31,s<0?pi:0,()=>lampAndBumper(k,sign,id,s>0,tint,damage&&s>0))
      for(let t of sides){
        const flat=damage&&t>0&&s>0
        wheel(s,1.43*t,flat,flat||rand()<.25)
      }
    }
    seats(k,cargo,estate)
    const y=greenhouse(k,tint,deck,estate,cargo,id,glass,rand)
    if(cab){
      livery(k,id,y,sign)
      u.solid(0,y+.3,-.269,.616,.47,.964)
    }
    if(cargo)commercial(k,u,id,sign,tint,kind==='van')
    if(estate){
      for(const z of [-1.56,-.184]){
        for(const s of sides)box(.644*s,y+.049,z,.073,.111,.11,trim,'metal')
        rod([-.648,y+.109,z],[.648,y+.109,z],.029,steel,'metal')
      }
      box(0,1.111,-2.104,1.166,.031,.024,trim,'metal')
    }
    // A broken front fender, with seized hinges and a stranded lead.
    if(damage){
      beam([.699,.361,2.38],[1.009,.102,2.155],.073,.093,oxide,'iron')
      rod([.732,.449,2.397],[.851,.306,2.467],.012,trim,'plain')
      rod([.851,.306,2.467],[.853,.264,2.372],.012,trim,'plain')
    }
    let kelpSeed=143*id+13
    const growth=()=>((kelpSeed=Math.imul(1664525,kelpSeed)+1013904223>>>0)/4294967296)
    if(id%3!==1)fouling(k,.454,.993,deck.nose+.004,growth)
    if(id%2===0)fouling(k,1.01,1.09,cargo?.964:.826,growth)
    if(damage)fouling(k,.841,.287,2.428,growth)
    // Different heights along the hood, cabin and trunk keep the collision
    // envelope close to each silhouette even on a diagonal.
    for(let i=0;i<8;i++){
      const z=-2.1+.6*i,h=i===7?.847:.953
      u.solid(0,h/2,z,1.847,h,.601)
    }
    const a=cargo?-.185:deck.rear,b=deck.nose
    for(let i=0;i<6;i++){
      const x=a+(b-a)*(i+.5)/6,step=(b-a)/6
      const correction=Math.max(0,x-(cargo?.778:.291),(estate||cargo?-1.95:-1.041)-x)
      const top=y+.08-.545*correction
      u.solid(0,(top+.934)/2,x,1.71,top-.934,step+.02)
    }
    k.leaks.push(k.world(.44,1.007,deck.nose+.027))
  }))
}
