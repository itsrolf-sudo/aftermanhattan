import * as T from 'three'

// Extend the district's existing enamel page. Spandrels, washed-out ghosts,
// worn canvas, notices and storm repairs use the same material and batches
// as the street numbers. Each print has a gutter through the coarse mips.
export const plateW=2048,plateH=1280
const cuts={
  aid:[1196,8,412,252], boat:[1622,8,412,252],
  water:[1196,272,412,252], store:[1622,272,412,252],
  relief:[1196,536,838,116], vault:[1196,668,838,116],
  paint:[1196,800,838,116], coal:[1196,932,838,116],
  glass:[1196,1064,204,204],food:[1412,1064,164,204],
  jobs:[1588,1064,164,204], flare:[1764,1064,264,204],
  grille:[8,1160,408,112],valve:[429,1160,184,112],
  steam:[625,1160,552,112]
}
const tau=2*Math.PI,white=0xffffff, rust=0x9b7358
function grain(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
export function printTrim(c){
  const r=grain(7319)
  const ink='#302825',oat='#e5cda0',red='#9b3629',sea='#234746'
  const fill=(col,...rect)=>{c.fillStyle=col;c.fillRect(...rect)}
  const ring=(x,y,rad,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,rad,0,tau);c.fill()}
  const word=(line,x,y,sz,col,max,font='sans-serif')=>{
    c.textAlign='center';c.font='bold '+sz+'px '+font
    c.fillStyle=col;c.fillText(line,x,y,max)
  }
  const edge=(x,y,w,h,color,width)=>{
    c.lineWidth=width;c.strokeStyle=color;c.strokeRect(x,y,w,h)
  }
  function scratch(x,y,u,v,t,col){
    c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  for(const [name,[x,y,w,h]] of Object.entries(cuts)){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    const cloth=h===252,ghost=name==='coal'||name==='paint'||name==='steam'
    if(cloth){
      const [a,b,head,body,sub]={
        aid:['#c6aa80','#792619','ORCHARD HOUSE','FIRST AID','14    •    LOWER  EAST  SIDE'],
        water:[sea,oat,'COMMUNITY WELL','WATER','FILTER  /  BOIL  BEFORE  USE'],
        boat:['#b78445',ink,'EVACUATION','BOATS','CANAL ST    •    SOUTH'],
        store:['#652b22',oat,'ORCHARD HOUSE','SUPPLIES','RADIO    /    CH. 16']
      }[name]
      fill(a,0,0,w,h);edge(14,13,w-28,h-26,b,4)
      for(let i=5;i<h;i+=8)fill('#ffdeb142',7,i,w-14,1.1)
      word(head,w/2,58,33,b,337)
      word(body,254,166,84,b,239)
      word(sub,w/2,221,22,b,342)
      ring(79,131,50,b);ring(79,131,46,a)
      if(name==='aid'){
        fill(b,68,98,22,66);fill(b,46,120,66,22)
      }else if(name==='water'){
        c.beginPath();c.moveTo(79,93)
        c.bezierCurveTo(43,152,55,159,79,159)
        c.bezierCurveTo(103,159,115,152,79,93);c.fillStyle=b;c.fill()
      }else{
        fill(b,71,101,16,42)
        for(const d of [-1,1])scratch(79,157,79+27*d,128,15,b)
      }
      for(const u of [24,w-24])for(const v of [24,h-24]){
        ring(u,v,9,ink);ring(u,v,7,'#ba9461');ring(u,v,4,ink)
      }
    }else if(ghost){
      const [line,hue]=name==='paint'?['M. RUBIN   •   PAINTS & OILS','#e4cb99']:
        name==='steam'?['STEAM   LAUNDRY','#ddbf9d']:['H. COHEN   —   COAL   •   ICE','#d5c8a7']
      fill(name==='steam'?'#863129':'#4b3933',0,0,w,h)
      edge(4,4,w-8,h-8,hue,4)
      word(line,w/2,h*.77,94,hue,w-42,name==='coal'?'serif':'sans-serif')
      // Unpainted mortar lines break up the letters of each ghost sign.
      c.save();c.globalCompositeOperation='destination-out'
      for(let row=0;row<12;row++){
        fill('#111a',0,row*12,w,1.5)
        for(let j=0;j<22;j++)fill('#1118',j*41+(row%2)*20,row*12,1.4,12)
      }
      for(let j=0;j<2700;j++)fill('#111d',r()*w,r()*h,r()**2*27,r()**2*6)
      c.restore()
    }else if(name==='glass'){
      // A small stone impact. Main radial fractures end at fine branch
      // intersections. A warm shadow and bright glint mark opposite edges.
      for(let i=0;i<11;i++){
        let a=i*tau/11+r()*.23,u=95,v=101
        for(let j=0,N=2+Math.floor(r()*5);j<N;j++){
          a+=r()*.69-.35
          const q=4+j*4+r()*9,U=u+Math.cos(a)*q,V=v+Math.sin(a)*q
          scratch(u,v,U,V,2.3,'#222521')
          scratch(u-.7,v-.8,U-.7,V-.8,1.76-j*.15,'#b3b5aa')
          if(j===1||j===3)scratch(U,V,U+Math.cos(a+1)*18,V+Math.sin(a+1)*18,.82,'#b6bcad')
          u=U;v=V
        }
      }
      for(let j=0;j<24;j++)ring(91+r()*11,96+r()*9,r()*2,'#dad7bf')
    }else if(name==='relief'||name==='vault'){
      // Pressed tin with two repeating die motifs. Raised edges remain
      // legible in partial shade beneath the parapet.
      fill('#605446',0,0,w,h);edge(5,4,w-10,h-8,'#ad9f7f',6)
      edge(14,13,w-28,h-26,'#312b26',8)
      for(let i=0;i<10;i++){
        const u=59+i*80
        ring(u,57,36,'#877b68');ring(u,61,33,'#37302c')
        const n=name==='relief'?6:4
        for(let j=0;j<n;j++){
          const a=tau*j/n+.19,p=u+Math.cos(a)*25,q=57+Math.sin(a)*25
          scratch(u,58,p,q,12,'#776652')
          scratch(u,54,p,q-3,4,'#b29b77')
        }
        ring(u,57,10,ink);ring(u,55,7,'#ccb494')
      }
    }else if(name==='grille'){
      fill('#242521',0,0,w,h)
      for(let i=0;i<8;i++){
        fill('#635f51',4,1+i*14,w-8,8);fill('#a7a188',4,1+i*14,w-8,2)
      }
      for(let i=0;i<6;i++)fill('#66513d',4+i*79,1,5,h-2)
      edge(3,3,w-6,h-6,'#a49477',6)
    }else if(name==='food'||name==='jobs'){
      const safe=name==='food',col=safe?sea:red
      fill(safe?'#e4d0a6':'#cfb375',0,0,w,h)
      fill(col,5,6,w-10,42)
      word(safe?'DINNER':'MISSING',82,39,31,oat,138)
      word(safe?'6 PM':'LUCKY',82,94,48,col,138)
      word(safe?'BRING A BOWL':'BLACK CAT',82,117,18,ink,133)
      word(safe?'COMMON ROOM':'WHITE PAWS',82,145,18,col,130)
      for(let j=0;j<12;j++)fill(ink,9+12.6*j,163,1.6,40)
    }else{
      const label=name==='flare'?'FIRE':'GAS'
      fill(name==='flare'?red:'#bc842e',0,0,w,h);edge(5,5,w-10,h-10,oat,4)
      word(label,w/2,h*.54,h*.49,oat,w-41)
      word(name==='flare'?'STANDPIPE':'SHUTOFF',w/2,h*.84,h*.22,oat,w-36)
    }
    if(name!=='glass'){
      c.globalCompositeOperation='source-atop'
      for(let i=0;i<w*1.4;i++)fill(i%3?'#21181265':'#ecd2a44b',r()*w,r()*h,1+r()**2*6,.68+r()**8*21)
      if(cloth){
        c.globalCompositeOperation='destination-out'
        for(let i=0;i<220;i++)fill('#111',r()*w,h-r()**3*22,1+r()*5,23)
        for(let i=0;i<6;i++){
          const u=26+r()*(w-52)
          c.beginPath()
          c.moveTo(u,h);c.lineTo(u+r()*11,h-12-r()*37);c.lineTo(u+12,h);c.fill()
        }
      }
    }
    c.restore()
  }
}

// Fold the rescue pennants over an actual rail. The top hem stays tied
// while the corners curl forward. Curved mesh normals pick up sunlight.
export function patch(k,key,x,y,z,w,h,tint=white,roll=0){
  const [s,t,W,H]=cuts[key],flag=H===252
  const g=new T.PlaneGeometry(w,h,flag?18:1,flag?4:1)
  const {uv,position:p}=g.attributes
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    uv.setXY(i,(s+1+u*(W-2))/plateW,1-(t+1+(1-v)*(H-2))/plateH)
    if(flag){
      const sag=4*u*(1-u),crease=.032*Math.sin(u*23+.64*v+x)+.018*Math.sin(41*u+y)
      const f=(1-v)*(.66+.46*sag)
      p.setXYZ(i,p.getX(i)+.043*f,p.getY(i)-.067*sag+f*crease,.027+(.061+crease)*f+.033*sag)
    }
  }
  if(flag){
    // The reverse can be seen from the fire stairs. Give it a dimmer
    // print and its own normals without making the entire page double-sided.
    g.computeVertexNormals()
    const back=g.clone(),index=back.index.array
    for(let i=0;i<index.length;i+=3){
      const j=index[i+1];index[i+1]=index[i+2];index[i+2]=j
    }
    back.computeVertexNormals()
    k.mesh(back,x,y,z,0xa49b84,k.mats.streetType,0,0,roll)
    tint=new T.Color(tint).multiplyScalar(.69)
    for(const a of [-1,1]){
      const X=x+a*w*.441
      k.box(X,y+h/2,z-.011,.026,.074,.128,0xbd9763,'metal')
      k.box(X,y+h*.45,z+.045,.026,h*.12,.018,0xbb9f74,'metal')
    }
  }
  k.mesh(g,x,y,z,tint,k.mats.streetType,0,0,roll)
}

// Short, broken runs of encaustic terra cotta above the original lintels.
// The steel return and stone drip ledge terminate at the edge of each bay.
export function frieze(k,x,y,w,style,stone){
  const z=.083
  k.box(x,y,.03,w,.246,.086,stone,'concrete')
  k.box(x,y+.125,.058,w+.062,.038,.141,stone,'concrete')
  patch(k,style?'vault':'relief',x,y,z,w-.026,.204,style?0xe7e4dd:0xb3c8b6)
}

// Salvaged window troughs stay clear of the slide ladders and AC units.
export function trough(k,x,y,w,n){
  const r=grain(n*497+113),h=.21+.052*r()
  const paint=[0x835843,0x65766e,0xa18367,0x52676e][n%4]
  for(const s of [-1,1]){
    const X=x+w*.31*s
    k.beam([X,y-.434,.008],[X,y-.107,.351],.031,.03,rust,'iron')
    k.box(X,y-.102,.256,.048,.036,.268,rust,'iron')
  }
  k.box(x,y-.09+h/2,.227,w,h,.312,paint,n%3?'metal':'wood')
  k.box(x,y+h-.11,.227,w+.03,.051,.34,0x9b8369,'iron')
  k.box(x,y+h-.078,.227,w-.04,.019,.276,0x392d23,'concrete')
  const herb=n%3
  for(let i=0;i<4;i++){
    const X=x+w*(.2-.4*r()+.142*i-.22)
    const L=(herb===1?.75:.32)+.22*r()
    if(herb===1){
      k.beam([X,y+h-.09,.216],[X+.071,y+h+L-.12,.267],.019,.018,0x8b7547,'wood')
    }
    for(let j=0;j<9;j++){
      const a=j*2.39+i,side=j%2?-1:1,drop=herb!==1&&i%2===1
      const w=.087+.084*r(),Y=drop?y+h-.06-L*j/9:y+h-.074+L*j/10
      const tint=[0x85a542,0xccbc6c,0x899f53,0x608138,0xc0bd5f][(i*9+j+n)%5]
      k.plane(X+.091*Math.sin(a)+.08*j/9,Y,(drop?.422:.262)+.053*Math.cos(a),w,w*1.31,tint,
        'leaf',r()-.72,r()-.47,(drop?0:3.142)+side*(.66+.88*r()))
    }
  }
}

// A closed fire line, capped emergency water outlets
// and conduit at the old warehouse court. Installation side and reach
// follow the actual shutter opening rather than an arbitrary decal grid.
export function court(k,id,width,dx,base){
  const s=Math.sign(dx),x=dx+s*width*.193
  const show=id===0||id===1||id===8||id===12||id===19||id===27||id===35||id===17
  if(id%3===1||show){
    const x0=-dx-s*1.248
    k.box(x0,2.173,.097,.73,.944,.184,0x5f635c,'metal')
    k.box(x0,2.182,.191,.694,.88,.064,0xa59b87,'metal')
    patch(k,'grille',x0,1.922,.226,.553,.141)
    patch(k,'valve',x0,2.292,.225,.357,.219)
    k.box(x0+.27,2.231,.253,.035,.178,.068,rust,'iron')
    k.box(x0,3.676,.056,.047,2.068,.132,rust,'metal')
    k.plane(x0,1.232,.014,.69,.93,0x6c7645,k.mats.bleed)
    cable(k,[[x0,2.677,.109],[x0,3.931,.109],[x0+s*.28,4.17,.146],[x0+s*1.2,4.06,.125],
      [x0+s*2.3,4.067,.128],[0,4.24,.137],[s*2.04,4.09,.124],[x,4.245,.135]],.037,'metal')
    for(const u of [x,0])k.box(u,4.243,.078,.086,.122,.151,0x94795c,'iron')
  }
  if(!show)return
  const y=base-1.823
  k.box(x,y-.28,.022,.413,1.219,.075,0x54483b,'iron')
  k.cyl(x,1.78,.146,.072,3.238,0xa74f37,'metal',8)
  k.box(x,3.369,.095,.161,.165,.176,0x704233,'iron')
  for(const y of [.896,1.48,2.52,3.27])k.box(x,y,.126,.224,.067,.253,0xa08268,'iron')
  for(const u of [-1,1]){
    const X=x+u*.111
    k.cyl(X,2.08,.217,.078,.214,0xb65837,'metal',8,Math.PI/2)
    k.cyl(X,2.08,.332,.093,.067,0xad9368,'iron',10,Math.PI/2)
    k.box(X,2.08,.377,.06,.065,.051,0x988972,'metal')
  }
  k.box(x,2.08,.148,.269,.128,.117,0x96553a,'metal')
  k.box(x,y,.23,.341,.293,.037,0xad8f70,'metal')
  patch(k,'flare',x,y,.251,.33,.28)
  for(let i=0;i<4;i++)k.plane(x+(i%2?.149:-.149),y+(i>1?.118:-.118),.255,.019,.019,0x564b36,'metal',0,0,.78)
}

export function settlement(k){
  // A neighbourhood medical post signals approaching boats in daylight.
  patch(k,'aid',3.839,6.089,2.205,1.672,1.044)
  patch(k,'store',-3.903,6.092,2.205,1.618,1.038)
  for(const a of [-1,1]){
    for(let j=0;j<3;j++){
      const X=a*(3.02+j*1.15)
      k.box(X,5.53,2.17,.228,.165,.036,0x896c52,'iron')
      for(let t of [-1,1])k.plane(X+t*.075,5.53,2.192,.032,.032,0xc69c70,'metal',0,0,.76)
    }
    // The visible feeder is anchored into existing iron columns.
    cable(k,[[a*8.314,3.57,.401],[a*8.192,4.478,.334],[a*8.04,4.987,.285],
      [a*6.79,4.663,.284],[a*5.725,4.991,.283],[a*4.58,4.819,.292],
      [a*3.435,4.982,.285],[a*2.22,4.819,.308],[a*1.145,4.987,.285],[a*1.093,4.075,.35]],.038,'metal')
    for(const x of [1.145,3.435,5.725,8.04]){
      k.box(a*x,4.98,.272,.067,.172,.078,0x685b4d,'iron')
      k.plane(a*x,5.009,.315,.035,.035,0xccad7e,'metal',0,0,.69)
    }
  }
  // Overlapping notices held by one salvaged cork board on the left pier.
  k.box(-1.169,3.04,.276,.47,.643,.072,0xd3a874,'timber')
  k.box(-1.169,3.04,.313,.416,.589,.017,0x967b55,'metal')
  patch(k,'jobs',-1.205,3.127,.328,.276,.341,0xdbc6b3,-.058)
  patch(k,'food',-1.121,2.965,.331,.266,.331,white,.093)
  for(const [x,y] of [[-1.215,3.27],[-1.137,3.09]])k.plane(x,y,.336,.022,.022,rust,'metal',0,0,.62)
  for(const a of [-1,1]){
    const x=a*2.291
    k.box(x,2.013,.024,1.832,.037,.093,0x856e4d,'iron')
    for(let i=0;i<3;i++){
      const u=x+(i-1)*.611
      k.box(u,1.879,.059,.555,.205,.131,0x473b35,'iron')
      patch(k,'grille',u,1.879,.128,.532,.18)
    }
  }
}

// A run of drop wire is drawn as one continuous triangular extrusion.
// Share vertices across bends so the joins stay closed in grazing light.
export function cable(k,points,width,material='plain'){
 const pos=[],uv=[],idx=[],r=width*.63;
 // Follow the local tangent on service loops, including the vertical
 // sections. The previous fixed cross-section collapsed on risers.
 for(let j=0;j<points.length;j++){
  const [x,y,z]=points[j],a=points[Math.max(j-1,0)],b=points[Math.min(points.length-1,j+1)];
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
  const u=-dy*r/length,v=dx*r/length;
  pos.push(x+u,y+v,z,x-u*.5,y-v*.5,z+r,x-u*.5,y-v*.5,z-r);
  for(let i=0;i<3;i++){
   uv.push(j,i*.33);
   const a=j*3+i,b=j*3+(i+1)%3;
   if(j)idx.push(a-3,b-3,b,a-3,b,a);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 k.mesh(g,0,0,0,0x211d19,material);
}
