import * as T from 'three'

const pi=Math.PI,white=0xffffff,zinc=0xaca99d,iron=0xae9990
// A single mipmapped sheet for the open steelwork and building services.
// Keep the transparent gaps in the short spans between the structural posts.
function hardware(k){
  return k.canvas(512,512,c=>{
    let state=0x57a94
    const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
    const fill=(color,...p)=>{c.fillStyle=color;c.fillRect(...p)}
    function line(color,w,...p){
      c.strokeStyle=color;c.lineWidth=w;c.beginPath()
      c.moveTo(p[0],p[1])
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
      c.stroke()
    }
    // Coopered cedar, uneven staining around the iron bands and drain.
    fill('#776353',0,0,256,192)
    for(let i=0;i<64;i++){
      const x=i*4
      fill(['#908274','#7d746b','#938779','#a88c6b','#907258'][r()*5|0],x,0,3.7,192)
      fill('#34292199',x,0,.67,192)
      fill('#dda47355',x+.75,0,.64,192)
      for(let j=0;j<13;j++)fill('#251c131e',x+r()*3,132*r(),.45+r(),59*r())
    }
    for(let i=0;i<134;i++)fill('#33262227',r()*253,186,2+r(),-8-r()**3*91)
    for(let y of [7,39,67,93,118,139,157,172,184]){
      fill('#201c18a0',0,y,256,4)
      fill('#372d28',0,y,256,2)
      fill('#d9b78a',0,y,256,.7)
      for(let x=13;x<256;x+=41){
        fill('#2f2724',x,y-1,6,4)
        fill('#967965',x,y,5,1)
        fill('#612f1377',x,y+2,2,4+r()*9)
      }
    }
    // Tank trusses and hoop-iron gallery.
    for(let s of [0,1]){
      let a=261+s*118,b=271+(1-s)*98,d=271+98*s
      line('#352e2a',8,a,127,d,3)
      line('#856952',2,a,127,d,3)
      line('#332d29',4,a,124,b,5)
      line('#786453',1,a,124,b,5)
    }
    fill('#4c4841',264,0,112,8)
    fill('#262525',263,38,114,4)
    fill('#6a4939',314,59,12,10)
    // Balcony rails. The two ends have a denser forged corner post.
    for(let i=0;i<=20;i++){
      const x=386+i*6.17
      fill('#302926',x,4,i%5?1.1:3,56)
      fill('#967760',x,5,.7,54)
      if(i%5===0)fill('#79614c',x,7,3,6)
    }
    for(let y of [2,10,50,60]){
      fill('#28241f',384,y,128,y===2?4:2)
      fill('#80664e',384,y,128,1)
    }
    // Projection of a TV aerial with feed cable.
    for(let y of [69,81,94,110]){
      const s=(y-57)*1.04
      line('#443933',2,447-s,y,445+s,y)
      for(let x of [447-s,445+s])line('#79736a',2,x,y-2,x,y+3)
    }
    line('#3b3837',4,447,66,447,127)
    line('#776046',1.7,434,81,430,97,432,118,444,127)
    // Louver bank and sheet-metal dentils.
    fill('#24211e',256,128,128,64)
    for(let y=131;y<190;y+=5)fill('#68635a',257,y,127,2.6)
    for(let x=261;x<384;x+=36)fill('#99877a',x,128,2,64)
    fill('#71675a',384,128,128,64)
    for(let y of [129,140,148,175,186]){
      fill('#9f9a8c',384,y,128,2)
      fill('#363531',384,y+2,128,4)
    }
    for(let i=0;i<8;i++){
      let x=385+16*i
      fill('#231f1b',x,148,11,27)
      fill('#999688',x+2,148,9,23)
      fill('#665f54',x+3,151,6,18)
    }
    // Ivy canopy. Follow each vine to its tapered tip.
    for(let i=0;i<34;i++){
      const x=8+r()*112,h=9+r()**2*111,w=r()*8
      line('#675230',1,x,194,x+w-4,194+h)
      for(let y=194;y<194+h;y+=2){
        fill(['#586224','#81752e','#5a5722','#41451c','#647338'][r()*5|0],x+(w-4)*(y-194)/h+r()*8-5,y,3+r()*4,2+r()*3)
      }
    }
    // Circular fan guard.
    fill('#777267',128,192,128,128)
    for(let i=0;i<12;i++){
      c.beginPath();c.arc(192,256,59-i*5,0,2*pi)
      c.fillStyle='#252421';c.fill();c.strokeStyle='#696054';c.lineWidth=1.5;c.stroke()
    }
    for(let j=0;j<6;j++)line('#a39a8d',1.7,192,256,192+60*Math.sin(j*pi/3),256+60*Math.cos(j*pi/3))
    for(let j=0;j<2;j++){
      const y=192+64*j
      fill(j?'#b59b6a':'#2b4947',256,y,256,64)
      fill(j?'#573226':'#ded5b9',261,y+4,246,1.5)
      fill(j?'#573226':'#ded5b9',261,y+60,246,1.5)
      c.font='900 31px Arial, sans-serif';c.textAlign='center'
      c.fillText(j?'ATLAS THREAD CO.':'EAST RIVER ICE',384,y+43,237)
      for(let n=0;n<900;n++)fill(n%2?'#bca38644':'#2823183c',258+250*r(),194+64*j+53*r(),1+r(),1+7*r())
    }
    // Galvanized shop shutter with oxide streaks below the track and a
    // discoloured band where the storefront stood in the high water.
    fill('#5b5851',0,320,256,192)
    for(let y=320;y<512;y+=6){
      fill('#241f1d',0,y,256,1.4);fill('#817d71',0,y+2,256,1.2)
    }
    for(let x of [0,245])fill('#332f29',x,320,11,192)
    for(let i=0;i<600;i++)fill(i%2?'#5e35112b':'#1b211c2b',255*r(),321+r()*152,.4+r()*3,6+r()*31)
    for(let i=0;i<200;i++)fill('#211a1454',252*r(),512,5,-33-14*r())
    // Landing door and an iron stair in side elevation.
    fill('#392f29',256,320,96,192);fill('#55716d',261,325,86,185)
    fill('#21221d',267,333,74,48)
    for(let i=0;i<8;i++)fill('#777971',267,333+i*6,74,2.4)
    fill('#26211c',269,415,9,28);fill('#cbac82',270,418,24,5)
    fill('#483e34',266,477,76,24)
    for(let i=0;i<370;i++)fill('#2f190c3a',262+83*r(),388+94*r(),.5+r()*2,3+25*r())
    line('#2a2825',8,356,505,507,368)
    line('#785645',2,355,503,507,366)
    line('#342d27',3,356,463,507,326)
    for(let i=0;i<16;i++){
      let x=355+i*10,y=502-i*9
      line('#453c35',3,x-1,y,x+7,y)
      if(i%3===0)line('#39332d',2,x+1,y,x+1,y-39)
    }
  },{roughness:.74,metalness:.16,alphaTest:.29,side:T.DoubleSide})
}

const tile={
  truss:[256,0,128,128],rail:[384,0,128,64],aerial:[384,64,128,64],
  vent:[256,128,128,64],frieze:[384,128,128,64],ivy:[0,192,128,128],
  fan:[128,192,128,128],ice:[256,192,256,64],thread:[256,256,256,64],
  shutter:[0,320,256,192],door:[256,320,96,192],flight:[352,320,160,192]
}
// k.mesh immediately copies the vertices into its spatially indexed batch.
// Reuse the same scratch quad across all the districts.
const panel=new T.PlaneGeometry(1,1)
function stamp(k,slot,x,y,z,w,h,tint=white,rx=0,ry=0,rz=0){
  const [u,v,span,t]=tile[slot]
  const s=slot==='rail'&&w<1.5?span*.25:span
  const {position:p,uv}=panel.attributes
  for(let i=0;i<4;i++){
    p.setXY(i,i%2?w*.5:-w*.5,i<2?h*.5:-h*.5)
    uv.setXY(i,(u+(i%2?s-1:1))/512,1-(v+(i<2?1:t-1))/512)
  }
  k.mesh(panel,x,y,z,tint,k.mats.perimeter,rx,ry,rz)
}

// Open tar roof. One run per roof keeps the coping and the returned back
// face of each wall together in the visibility bins. Omit buried faces.
function parapet(k,w,d,h,color,detail){
  const p=[],uv=[],index=[]
  function face(a,b,c,e,l,t){
    const i=p.length/3
    p.push(...a,...b,...c,...e)
    uv.push(0,0,l/3,0,l/3,t/3,0,t/3)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  const edge=w*.5-.009,F=d*.5,L=w-.018
  const depth=F+.195
  const outer=[[-edge,0,depth],[edge,0,depth],[edge,0,-F],[-edge,0,-F]]
  const inner=[[-edge+.269,0,F-.263],[edge-.269,0,F-.263],[edge-.269,0,-F+.269],[-edge+.269,0,-F+.269]]
  const top=.274
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const a=outer[i],b=outer[j],c=inner[j],e=inner[i]
    const l=i%2?d:L
    face(a,b,[b[0],top,b[2]],[a[0],top,a[2]],l,top)
    face(c,e,[e[0],top,e[2]],[c[0],top,c[2]],l,top)
    face([a[0],top,a[2]],[b[0],top,b[2]],[c[0],top,c[2]],[e[0],top,e[2]],l,.33)
  }
  face([-edge,-.366,depth],[edge,-.366,depth],outer[1],outer[0],L,.366)
  face([-edge,-.366,F],[edge,-.366,F],[edge,-.366,depth],[-edge,-.366,depth],L,.195)
  for(let s of [-1,1]){
    const x=s*edge,a=s===1?depth:F,b=s===1?F:depth
    face([x,-.366,a],[x,-.366,b],[x,0,b],[x,0,a],.195,.366)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  k.mesh(g,0,h,0,color,'concrete')
  if(detail){
    for(let j=-1;j<=1;j++)stamp(k,'frieze',j*L/3,h-.104,F+.214,L/3,.49,color)
    k.box(0,h+.289,F-.021,L,.079,.599,0xb1a697,'concrete')
  }
}
function tower(k,x,z,h,r,tall,near,tint){
  const {at,cyl,box}=k
  const legs=(tall?3.36:2.28)+.31*(r-1.5),height=r*2.18
  const n=near?14:10,screen=r*1.32
  at(x,h,z,0,()=>{
    for(let j=0;j<4;j++)at(0,0,0,j*pi/2,()=>stamp(k,'truss',0,legs*.5,screen*.5,screen,legs))
    // Wrap the banded staves directly around the faceted tank.
    const g=new T.CylinderGeometry(r,r,height,n,1,true)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(2+252*uv.getX(i))/512,1-(2+188*(1-uv.getY(i)))/512)
    k.mesh(g,0,legs+height*.5,0,tint,k.mats.perimeter)
    cyl(0,legs-.039,0,r*1.003,.094,0x675d50,'iron',n)
    cyl(0,legs+height+.202,0,r+.146,.646,0x756655,'metal',n,0,0,0,0)
    box(-r*.26,legs*.5,.19,.152,legs,.152,iron,'iron')
    if(near){
      box(r+.087,legs+height*.45,0,.08,height*.9,.08,iron,'iron')
      for(let y of [.14,.83])box(r+.056,legs+y*height,0,.207,.084,.084,iron,'iron')
      cyl(0,legs+height+.554,0,.108,.194,0x87837a,'metal',6)
    }
  })
}

function plant(k,x,z,h,sign,shade,near){
  // Louvers on the service side, upper exhaust grille and a sealed drop
  // into the roof membrane at the end of the recirculation duct.
  const {at,box}=k
  at(x,h,z,0,()=>{
    box(0,.172,0,1.77,.344,1.12,iron,'iron')
    box(0,.86,0,2.21,1.032,1.37,shade,'metal')
    stamp(k,'vent',0,.86,.696,1.99,.794)
    stamp(k,'vent',0,.86,-.696,2.06,.794,0xc6c1b6,0,pi)
    for(let s of [-1,1])stamp(k,'fan',s*.521,1.389,0,.952,.952,shade,-pi/2)
    box(sign*1.85,.71,0,1.49,.55,.658,zinc,'metal')
    box(sign*2.266,.218,0,.658,.436,.658,zinc,'metal')
    if(near){
      box(0,.368,0,2.25,.056,1.41,0x6e7772,'metal')
      for(let d of [1.21,1.91])box(sign*d,.71,0,.068,.589,.682,0x6e7772,'metal')
    }
  })
}

function gallery(k,x,z,width,base,step,count,stairs,near){
  const {at,box,beam}=k
  at(x,base,z,0,()=>{
    const w=width*.5,d=stairs?1.22:.856
    const run=Math.min(3.08,width-.99),span=run*151/158,opening=span-.02
    for(let i=0;i<count;i++){
      const y=step*i
      if(stairs&&i){
        // Leave the underside of each stair flight open. A strip of
        // decking along the wall connects the left and right landings.
        stamp(k,'vent',0,y-.01,.235,width,.47,0x997d6b,-pi/2)
        stamp(k,'vent',0,y-.01,d-.033,width,.066,0x756355,-pi/2)
        for(let s of [-1,1]){
          const a=(width-opening)*.5
          stamp(k,'vent',s*(w-a*.5),y-.01,.812,a,.684,0x9c8470,-pi/2)
          k.plane(s*w,y-.073,d*.5,d,.137,iron,'iron',0,s*pi/2)
        }
        k.plane(0,y-.073,d,width,.137,iron,'iron')
      }else box(0,y-.068,d*.5,width,.136,d,iron,'iron')
      stamp(k,'rail',0,y+.5,d-.016,width,1.02)
      for(let s of [-1,1]){
        stamp(k,'rail',s*(w-.016),y+.5,d*.5,d,1.02,white,0,s*pi/2)
        if(near)beam([s*(w-.35),y-.748,0],[s*(w-.35),y-.017,d-.031],.069,.081,iron,'iron')
      }
      if(stairs&&i){
        // Inset the staircase within the balcony rails. Both long edges
        // have an angled stringer, with the risers between.
        // Match the projected tread at the two steelwork endpoints on
        // the atlas, (356,505) to (507,368), to the landing heights.
        const rise=step*190/137
        for(let e of [.47,d-.066])stamp(k,'flight',run/316,y-step+rise*89/190,e,run,rise)
        stamp(k,'vent',0,y-step*.5,.812,Math.hypot(span,step),.684,0x887762,-pi/2,-Math.atan2(step,span))
      }
    }
  })
}

// Deliberate locations keep water tanks off adjacent roofs, frame the two
// ends of the flooded street and leave room for the downtown silhouette.
const towers=new Set([1,5,7,9,12,17,19,20,21,25,28,31,35,38,39,41,44,48,50,56,59,61,64,66,70,75])
const stairs=new Set([0,3,7,8,10,14,22,24,27,30,34,40,42,45,48,51,60,62,65,67,69,76])
const bays=new Set([1,6,11,13,17,20,23,29,41,43,46,47,49,54,61,66,70,73])
const greens=new Set([0,2,5,6,8,11,21,22,28,31,39,41,43,45,47,50,60,63,66,69])
const trims=[0x87776b,0xc4b49f,0x7c9186,0x837763,0x907f68,0xaf9e86,0x827061,0x786864]
const cisterns=[0xc1aa91,0x9fb4bb,white,0xb3aba0]
const housing=[0xc1b4a3,0x91a29d,0xb39a80,0x887565,0xbfb29c]
export function perimeter(k,{x,z,w,d,h,id,service,style,levels,side,corner}){
  if(!k.mats.perimeter)k.mats.perimeter=hardware(k)
  const cross=Math.abs(x)>39,back=service>=0,near=back||cross&&Math.abs(x)<48||z< -100&&z> -116
  const yaw=cross?(z< -43?0:pi):-side*pi/2
  const width=cross?w:d,depth=cross?d:w,face=depth*.5
  const {at,box}=k
  const sign=id%5<2?1:-1,front=(id%7<4?1:-1)
  const tank=towers.has(id),plantRoom=id%4===3||style===3&&!tank||id===1||id===41
  at(x,0,z,yaw,()=>{
    parapet(k,width,depth,h,trims[style],near||id%4===2)
    // Four independent roof zones around a clear service aisle.
    if(tank)tower(k,sign*(2.41+.12*(id%3)),front*2.33,h,1.52+(id%4)*.146,id%3!==1,near,cisterns[id%4])
    const X=-sign*(2.32+.09*(id%4)),Z=-front*2.57
    if(id%8!==6){
      const height=2.64+(id%3)*.218,D=2.53+(id%6)*.271,W=3.12+.155*(id%5)
      const tint=[0xf0caae,0xc3b19f,white,0xd8ae95][id%4]
      box(X,h+height*.5,Z,W,height,D,tint,id%4===1?'concrete':'brick')
      box(X,h+height+.093,Z,W+.235,.186,D+.218,zinc,'concrete')
      stamp(k,'door',X-.395*sign,h+1.114,Z+D*.5+.019,1.11,2.228)
      stamp(k,'vent',X+sign*(W*.5-.72),h+1.862,Z+D*.5+.022,.776,.447)
      if(near||id%5<2){
        const mastH=2.32+.31*(id%6),Y=h+height+.186
        box(X+.63,Y+mastH*.5,Z-.55,.067,mastH,.067,0x918a7c,'metal')
        stamp(k,'aerial',X+.63,Y+mastH+.453,Z-.55,1.92,1,white,0,(id%7)*.391)
      }
    }
    if(plantRoom)plant(k,-sign*2.47,front*2.78,h,sign,housing[id%5],near)
    // Old paired flues and coping stones along the unused party wall.
    if(id%5!==4||!tank){
      const n=id%4===2?2:1
      for(let j=0;j<n;j++){
        const H=1.36+.46*((id+j)%5),W=.645+.453*(id%3),u=sign*(width*.5-.83),v=-front*(1.79+j*2.34)
        box(u,h+H*.5,v,.674,H,W,0xd0b6a0,'brick')
        box(u,h+H+.077,v,.823,.154,W+.148,0xa99882,'concrete')
        if(near)box(u,h+H+.314,v,.394,.32,.38,0x534d41)
      }
    }
    const stair=stairs.has(id)
    if(stair||bays.has(id)){
      const n=back?Math.min(7,Math.round((h-4.74)/3.15)):levels-1
      const step=back?(h-4.74)/n:h/levels
      const base=(back?4.74:step)+step*.117
      const offset=back?(service%3===2?.144:.157):.10,s=id%2?1:-1
      gallery(k,width*s*offset,face,stair?width*.486:width*.408,base,step,stair?n:Math.min(n,3),stair,near)
    }
    if(!back){
      const story=h/levels,u=width*(id%2?.19:-.193)
      stamp(k,'shutter',u,story*.425,face+.034,width*.391,.849*story,housing[id%5])
      if(id%4===0||id===47||id===27){
        box(u,story*.961,face+.103,width*.413,story*.206,.205,0x564c43,'metal')
        stamp(k,id%8?'thread':'ice',u,story*.96,face+.219,width*.406,story*.186)
      }
      box(sign*(width*.5-.38),h*.49,face+.068,.149,h*.98,.147,iron,'iron')
    }else if(corner){
      // Upper floor setback brackets stay well above the access doors.
      const end=corner*side
      box(end*(width*.5+.063),h-.886,0,.208,.14,depth,iron,'iron')
    }
    if(back&&(service===3||service===12||service===17||service===20)){
      const dx=width*(service%2?.21:-.22)
      stamp(k,service%3?'ice':'thread',dx,4.406,face+.042,width*.281,.601)
    }
    if(greens.has(id)){
      const start=(id%2?-1:1)*width*.334
      stamp(k,'ivy',start,h+.344-.988,face+.338,2.07,1.976)
      stamp(k,'ivy',start+.615,h+.347-1.5395,face+.347,1.31,3.079,0xb6d680,0,pi)
      stamp(k,'ivy',start,h+.344,face+.093,2.05,.559,0x95ae73,-pi/2)
      stamp(k,'ivy',start,h+.373,face-.181,1.83,.462,0xb5c382,.52)
    }
  })
}

// Secondary roofs share the service atlas. Roof orientation and distance
// determine which faces of the utility core can ever be seen from the LES.
export function plantroom(k,x,z,h,w,d,a,b,rise,core,id,r){
  const u=x-w*.09,v=z+d*.08,t=h+.10
  if(core){
    const tint=cisterns[id%4]
    if(r<144){
      const L=Math.min(a,b)*.46
      stamp(k,'fan',u,h+rise+(r<125&&id%3!==1?.136:.042),v,L,L,tint,-pi/2)
      if(Math.abs(x)>24)stamp(k,'vent',u-Math.sign(x)*(a*.5+.035),h+.5*rise,v,b*.81,rise*.66,tint,0,-Math.sign(x)*pi/2)
      if(z>0||z< -85)stamp(k,'vent',u,h+.5*rise,v-Math.sign(z)*(b*.5+.035),a*.86,rise*.71,tint,0,z<0?0:pi)
      if(id%4===3)stamp(k,'aerial',u+a*.34,h+rise+1.06,v,1.69,2.12,white,0,id*.94)
    }
    if(r<125&&id%3!==1)k.box(u,h+rise+.055,v,a+.169,.11,b+.21,0x57524b)
  }
  // Tangent zones leave clearance for the ventilation block and flues.
  if(!core&&id%4===1&&Math.min(w,d)>9){
    tower(k,x-1,z+1,t,1.492,false,false,cisterns[(id>>1)%4])
  }else if(id%7===0&&w>11&&d>11){
    tower(k,x+w*.275,z+d*.278,t,1.37,true,false,cisterns[(id>>1)%4])
  }else if(id%3===0&&d>8){
    const X=x-w*.26,Z=z-d*.273
    k.box(X,h+.715,Z,2.24,1.43,1.51,0x746c5f)
    stamp(k,'fan',X,h+1.46,Z,1.31,1.31,white,-pi/2)
    if(r<117)k.box(X+1.94,h+.58,Z,1.65,.83,1.04,0x57524b)
  }
}
