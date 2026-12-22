import {settlement} from './tenement-trim.js'
import * as T from 'three'

const pi=Math.PI,H=pi/2,F=1.65,top=17.45,white=0xffffff
const oxide=0x957665,rail=0x62584c,blue=0x3b6667,brass=0xd9a566,black=0x363333
const sides=[-1,1]
function paint(k,rand){
  // Screen printing on enamel, backed with the same worn metal as the door.
  const signs=k.canvas(1024,512,c=>{
    const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    const word=(text,x,y,font,col,width)=>{
      c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(text,x,y,width)
    }
    const cream='#ffe5aa',teal='#163c3b'
    fill(0,0,1024,512,teal)
    c.strokeStyle=cream;c.lineWidth=3
    c.strokeRect(10,10,1004,172);c.strokeRect(17,17,990,158)
    const dot=(x,y,r,col=cream)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()}
    dot(108,96,70);dot(108,96,66,teal)
    c.lineCap='round'
    function limb(x,y,a,l,n){
      const u=x+l*Math.sin(a),v=y-l*Math.cos(a)
      c.lineWidth=n*1.7+.44
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,(y+v)*.5,u,v);c.stroke()
      if(n>1){
        limb(u,v,a+.25+rand()*.55,l*.68,n-1)
        limb(u,v,a-.32-rand()*.48,l*.79,n-1)
      }else dot(u,v,2.4)
    }
    limb(108,135,.03,32,5);limb(109,110,-.86,23,4);limb(108,110,.95,21,4)
    for(let i=-2;i<=2;i++)limb(108,127,pi+.46*i,11,2)
    word('ORCHARD HOUSE',576,113,'bold 88px serif',cream,748)
    word('L O W E R   E A S T   S I D E     •     W A T E R     &     S H E L T E R',574,153,'bold 21px sans-serif',cream,721)
    fill(0,200,395,312,'#b39b76');fill(10,210,375,292,'#392f27')
    word('NYC   /   HIGH WATER',198,250,'bold 31px sans-serif',cream,343)
    for(let i=0;i<9;i++){
      fill(20,269+i*26,i%2?42:144,4,cream)
      if(i%2===0)word([5,4,3,2,1][i/2]+' FT',258,278+i*26,'bold 30px monospace',cream,130)
    }
    fill(404,200,620,164,'#cb913f');fill(415,210,599,144,'#2b3232')
    word('FIRE ESCAPE',718,278,'bold 74px sans-serif',cream,562)
    word('ROOF   ACCESS       ↑',714,330,'bold 39px monospace',cream,544)
    fill(404,373,620,139,'#ece5c9')
    word('B E R T H   1 4     •     C H  1 6',714,432,'bold 33px sans-serif','#123432',545)
    word('TIE UP BELOW THE STEPS',714,483,'bold 37px sans-serif','#82412f',569)
    for(let i=0;i<14075;i++){
      const x=rand()*1024,y=rand()*512
      fill(x,y,1+rand()*6,1+rand()*3,rand()<.5?'#af734938':'#15120f41')
      if(i%123===0)fill(x,y,rand()*4,8+rand()*46,'#6b3b254b')
    }
  },{roughness:.68,metalness:.21,normalMap:k.mats.metal.normalMap,normalScale:new T.Vector2(.19,.17)})
  const art=[[0,0,1024,192],[0,200,395,312],[404,200,620,164],[404,373,620,139]]
  return function tag(i,x,y,z,w,h){
    const [u,v,a,b]=art[i],g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let j=0;j<4;j++)uv.setXY(j,(u+3+uv.getX(j)*(a-6))/1024,1-(v+3+(1-uv.getY(j))*(b-6))/512)
    k.box(x,y,z-.018,w+.035,h+.033,.031,rail,'iron')
    k.mesh(g,x,y,z,white,signs)
    for(const s of sides)for(const a of sides)k.plane(x+s*(w*.5-.024),y+a*(h*.5-.024),z+.003,.019,.019,0xc3a787,'metal',0,0,.73)
  }
}

export function refugeFront(k,r){
  let state=370917
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const {box,rod,beam,ball,plane,cyl,wall,floor,mesh,light}=k
  const structure=()=>k.stage('Refuge face'),detail=()=>k.stage('Refuge entry detail',38)
  const tag=paint(k,rand)
  const orange=k.glow(0xffb04e,4.8),cold=k.glow(0x74f2fd,2.84)
  const grate=k.canvas(128,128,c=>{
    for(let i=0;i<4;i++){
      const x=i*32
      c.fillStyle='#322f28';c.fillRect(x,0,9,128);c.fillRect(0,x,128,7)
      c.fillStyle='#8f8271';c.fillRect(x,0,3,128);c.fillRect(0,x,128,2)
      for(let j=0;j<4;j++){c.fillStyle='#644737';c.fillRect(x-1,j*32,10,7)}
    }
  },{alphaTest:.35,side:T.DoubleSide,metalness:.31,roughness:.74})
  grate.map.wrapS=grate.map.wrapT=T.RepeatWrapping
  function grill(x,y,z,w,h,rx=0,ry=0){
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*w*4.9,uv.getY(j)*h*4.9)
    mesh(g,x,y,z,white,grate,rx,ry)
  }
  function rivet(x,y,z,sz=.034){
    plane(x,y,z,sz,sz,0xd4b794,'metal',0,0,.78)
  }
  function vine(x,y,z,length,count=3){
    for(let i=0;i<count;i++){
      let a=[x+(rand()-.5)*.42,y,z],n=Math.ceil(length*(.42+.61*rand())/.132)
      for(let j=0;j<n;j++){
        const t=j/n,next=[a[0]+.113*(rand()-.5),a[1]-.132,a[2]+.06*(rand()-.45)]
        if(!(j%3)){
          const h=Math.min(n-j,3)*.132
          beam(a,[next[0],a[1]-h,next[2]],.012,.009,0x656136,'wood')
        }
        const width=(.115+rand()*.17)*(1-t*.43),s=j%2?1:-1
        plane(a[0]+s*width*.3,a[1],a[2]+.034,width,width*1.17,[0xb0ba52,0x97b65d,0xe3d273,0x7e9f3e][(i+j)%4],'leaf',.23+rand()*.43,rand()-.5,pi+s*(.54+rand()*.9))
        a=next
      }
    }
  }
  function lamp(x,y,z){
    cyl(x,y+.103,z,.045,.137,oxide,'iron',8)
    cyl(x,y+.022,z,.167,.102,0x564333,'metal',12,0,0,0,.065)
    cyl(x,y-.048,z,.063,.113,white,orange,10)
    cyl(x,y-.113,z,.08,.025,rail,'metal',10)
    for(let j=0;j<4;j++)box(x+.07*Math.sin(j*H),y-.066,z+.07*Math.cos(j*H),.009,.125,.009,rail,'iron')
    k.halo(x,y-.05,z,.49,.62)
  }

  structure()
  // Continuous UV datum keeps each successive brick course aligned
  // through the window jambs, the internal face and the exterior piers.
  function courses(a,b,y,Y){
    const w=b-a,h=Y-y,x=(a+b)*.5,m=(y+Y)*.5
    if(w<.001||h<.001)return
    const g=new T.BoxGeometry(w,h,.34),{uv,position:p,normal:n}=g.attributes
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+x,l=p.getY(i)+m
      const face=n.getZ(i)||n.getY(i)
      uv.setXY(i,(face?u*face:p.getZ(i)*-n.getX(i))/3.25,(n.getY(i)?-p.getZ(i):l)/3.25)
    }
    mesh(g,x,m,-.17,0xe6b9a3,'brick2')
  }
  function window(x,w,low,hi,industrial){
    const h=hi-low,y=(low+hi)/2,z=-.146,frame=industrial?0x504b41:0x635343
    plane(x,y,z,w-.072,h-.072,white,k.glazing(industrial?'shop':'sash'))
    for(const s of sides){
      box(x+s*(w*.5-.032),y,z,.064,h,.131,frame,'metal')
      box(x,low+(s+1)*.5*h-s*.032,z,w,.064,.133,frame,'metal')
    }
    box(x,y,z+.004,w,.06,.116,frame,'metal')
    for(let j=1;j<(industrial?3:2);j++){
      box(x-w/2+w*j/(industrial?3:2),y,z,.03,h-.082,.048,frame,'metal')
    }
    if(industrial)for(const s of sides)box(x,y+s*h*.25,z,w-.055,.027,.056,frame,'metal')
    const stone=industrial?0xaa9885:0xc8b6a2
    box(x,low-.071,-.093,w+.263,.142,.528,stone,'concrete')
    box(x,hi+.102,.019,w+.28,.203,.174,stone,'concrete')
    if(!industrial){
      box(x,hi+.222,.051,w+.397,.069,.251,0xa99783,'concrete')
      for(let j=-3;j<=3;j++){
        box(x+j*(w+.22)/7,hi+.134,.097,(w+.19)/7,j?.224:.319,j?.099:.167,j===0?0xdacdb4:stone,'concrete',0,0,-j*.023)
      }
    }
    detail()
    for(const s of sides){
      box(x+s*(w/2-.081),y,-.221,.014,h-.115,.023,oxide,'iron')
      box(x+s*(w/2-.072),y,-.068,.021,h-.115,.037,rail,'iron')
      const len=.079+rand()*.42
      plane(x+s*(w/2-.077),low-.15-len/2,.003,.033,len,0x854f2b,'iron')
    }
    box(x,y+.024,-.229,.084,.047,.032,brass,'metal')
    box(x+.029,y+.066,-.249,.11,.017,.022,0x986947,'metal')
    structure()
  }
  function row(y,Y,low,hi,lower){
    const openings=[]
    for(let j=-3;j<=3;j++){
      const x=j*2.29
      if(!j&&y===F)openings.push([0,1.42,F,F+2.46])
      else openings.push([x,lower?1.87:1.31,low,hi])
    }
    let edge=-8.7
    for(const [x,w,l,t] of openings){
      const a=x-w*.5,b=x+w*.5
      courses(edge,a,y,Y);courses(a,b,y,l);courses(a,b,t,Y)
      if(l>F)window(x,w,l,t,lower)
      edge=b
    }
    courses(edge,8.7,y,Y)
  }
  box(0,-.18,-.177,17.4,3.66,.326,0xa19c8b,'concrete')
  wall(0,-.18,-.17,17.4,3.66,.34)
  for(const s of sides)wall(s*4.705,9.55,-.17,7.99,15.8,.34)
  wall(0,10.78,-.17,1.42,13.34,.34)
  row(F,5.6,2.323,5.06,true)
  row(5.6,9.55,5.96,8.969,true)
  row(9.55,13.5,10.176,12.809,false)
  row(13.5,top,14.126,16.611,false)
  for(const y of [5.45,9.39,13.37,17.13]){
    box(0,y,.022,17.42,.112,.105,0x947c69,'concrete')
    box(0,y+.064,.035,17.438,.037,.169,0xbba890,'concrete')
  }
  for(let i=0;i<=36;i++){
    const x=(i-18)*.47
    box(x,17.209,.119,.112,.302,.224,0x687164,'metal')
    box(x,17.09,.178,.148,.094,.117,0x3b483f,'metal')
  }
  box(0,17.37,.13,17.43,.154,.397,0x596259,'metal')
  // The two climbing slots and the skybridge shoes stay clear of the trim.
  for(const s of sides){
    box(s*8.475,9.52,.029,.42,15.79,.147,0xa77d65,'brick2')
    for(let j=0;j<4;j++){
      box(s*8.475,1.844+j*3.95,.057,.51,.336,.182,0x987960,'concrete')
    }
    for(const x of [1.145,3.435,5.725,8.04]){
      box(s*x,3.471,.095,.177,3.81,.239,rail,'iron')
      box(s*x,3.481,.193,.253,3.81,.087,oxide,'iron')
      for(const y of [1.8,4.987])box(s*x,y,.233,.304,.294,.049,0x816553,'metal')
    }
    for(let i=0;i<5;i++){
      const x=s*(.84+1.735*i)
      box(x,.697,.013,1.69,1.793,.138,0x6b736c,'metal')
      box(x-s*.836,.699,.112,.093,1.824,.173,rail,'iron')
      box(x,.765,.091,1.64,.08,.042,brass,'metal')
      if(i===4)cyl(x,.45,.214,.107,2.285,rail,'iron',10)
    }
    // Folded iron over the old flood shutters, held by triangulated plates.
    for(let j=0;j<12;j++){
      const x=s*(7.97+j*.059)
      box(x,4.073,.131,.061,4.84,.038,j%2?0x9b9180:0x665345,'metal',0,s*(j%2?1:-1)*.397)
    }
    for(const y of [1.75,5.39,6.47])box(s*8.302,y,.208,.748,.128,.116,oxide,'iron')
    beam([s*7.993,1.77,.203],[s*8.572,5.422,.203],.104,.09,rail,'iron')
    cyl(s*8.394,11.843,.23,.069,10.697,oxide,'iron',10)
    for(let j=0;j<7;j++)cyl(s*8.394,6.643+j*1.676,.23,.085,.093,0x9c815d,'iron',8)
    box(s*8.302,3.19,.377,.364,.892,.226,rail,'metal')
    box(s*8.302,3.219,.501,.073,.475,.029,white,cold)
    for(const x of [1.15,3.43,5.73])box(s*x,1.46,.287,.29,.24,.092,oxide,'iron')
    vine(s*8.491,17.37,.358,s===1?4.88:2.73)
    vine(s*5.735,13.452,.147,1.777,2)
  }


  // The steel threshold sits flush with the original shop floor.
  k.door(-.7,F,-.17,1.4,2.46,'store',false)
  box(0,F-.038,-.17,1.42,.076,.34,oxide,'metal')
  floor(0,F,-.17,1.42,.34,'metal')
  for(const s of sides){
    box(.773*s,F+1.27,.023,.126,2.54,.239,0x43605b,'metal')
    box(.737*s,F+1.235,.118,.049,2.47,.099,oxide,'iron')
    box(1.09*s,4.034,.302,.34,.085,.46,rail,'iron')
    lamp(1.09*s,3.851,.418)
    light(1.09*s,3.826,.46,0xffa342,2.17,3.52)
  }
  box(0,4.189,.043,1.883,.156,.243,0x43605b,'metal')
  tag(0,0,4.575,.157,2.24,.421)
  box(.973,3.106,.127,.213,.427,.243,rail,'iron')
  box(.973,3.113,.255,.17,.342,.026,0x23231e,'metal')
  box(.973,3.221,.272,.128,.041,.011,white,cold)
  for(let i=0;i<12;i++)box(.973+(i%3-1)*.047,3.156-Math.floor(i/3)*.049,.277,.033,.029,.014,0xb6b894,'metal')
  rod([.974,3.32,.14],[.974,4.049,.14],.014,rail,'metal')
  // Sailcloth tied to the ledger and two salvaged timber uprights.
  const canvas=k.mats.cloth.clone()
  canvas.side=T.DoubleSide
  canvas.onBeforeCompile=function(shader){
    shader.vertexShader='uniform float gust, clockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float flap = sin(position.x * 3.1 + clockTime * 2.41 + position.z);
      transformed.y += (.01+.052*gust)*flap*sin(3.14159*uv.y)*sin(3.14159*uv.x);
    `)
  }
  const cloth=new T.PlaneGeometry(1,1,58,25)
  const {uv,position:p}=cloth.attributes
  const wear=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),x=5.18*u-2.59
    const pleat=.036*Math.sin(29*x+v)+.013*Math.sin(73*x-2*v)
    const drop=.165*Math.sin(pi*v)+.084*(1-Math.abs(x/2.59))
    // Seams follow the bolt ropes. Darken the downhill edge where
    // standing water saturates the cotton and the heat-sealed patches.
    const hem=Math.max(0,1-Math.min(v,1-v,u,1-u)*25)
    const seam=Math.abs(i%59-29)===10
    const field=i%59>42&&i%59<51&&v>.41&&v<.67
    const dye=.95-.38*hem-.25*seam+pleat*1.62+.12*Math.cos(x*9-6*v)
    wear.set([field?dye*.31:dye,dye*.98,dye*(field?1.29:.92)],i*3)
    p.setXYZ(i,x,5.27-.604*v-drop+pleat+.014*seam,.041+2.678*v+.05*Math.sin(13*x)*v)
  }
  cloth.setAttribute('color',new T.BufferAttribute(wear,3))
  cloth.computeVertexNormals()
  mesh(cloth,0,0,0,0xceae81,canvas)
  box(0,5.209,.103,5.14,.143,.134,oxide,'timber')
  box(0,4.5,2.58,5.08,.12,.135,0xb89572,'timber')
  for(const s of sides){
    const x=s*2.41
    box(x,3.201,2.58,.129,3.102,.129,0xd7c49c,'timber')
    wall(x,3.201,2.58,.129,3.102,.129)
    beam([x,3.858,2.58],[x,4.634,1.882],.088,.076,0xb19a78,'timber')
    beam([x,4.449,2.58],[x,5.098,.042],.087,.094,oxide,'timber')
    for(const y of [1.763,4.336]){
      box(x,y,2.58,.158,.17,.158,oxide,'iron')
      for(const a of sides)rivet(x,y+a*.042,2.663)
    }
    // Bind the post with a continuous six-turn spiral instead of
    // cylinders whose touching caps occupy the same plane.
    const path=[]
    for(let j=0;j<=54;j++){
      const a=j*2*pi/9
      path.push(new T.Vector3(x+.103*Math.sin(a),4.109+j*.0033,2.58+.103*Math.cos(a)))
    }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),54,.014,4),0,0,0,0xc7ab79,'rope')
    vine(x,4.423,2.697,s>0?.72:1.16,2)
  }
  lamp(0,4.296,2.58)
  light(0,4.202,2.58,0xffa543,3.29,4.179)
  let end
  for(let i=0;i<=16;i++){
    const x=(i-8)*.3012,h=4.471-.388*(1-x*x/5.81)
    const p=[x,h,2.672]
    if(end)rod(end,p,.011,black,'iron',5)
    if(i%2&&Math.abs(x)>.58){
      cyl(x,h-.037,2.672,.026,.077,black,'metal')
      ball(x,h-.091,2.672,.034,.051,.034,white,orange)
      k.halo(x,h-.09,2.672,.28,.47)
    }
    end=p
  }

  function pier(x,z,base){
    const anchor=k.world(x,0,z)
    if(k.pilings)k.pilings.push([anchor.x,anchor.z,.136])
    cyl(x,(base-1)*.5,z,.124,base+1,0x81725f,'timber',9)
    cyl(x,.115,z,.13,.35,0x525333,'timber',9)
    for(const y of [.268,base-.268])cyl(x,y,z,.135,.071,rail,'iron',9)
  }
  // Planks follow each sloping connection. The grade and collision endpoints
  // share one datum so feet meet the old quay on both sides without a curb.
  function boards(x,y,z,Y,Z,w,steps=0){
    const angle=steps?0:Math.atan2(y-Y,Z-z),n=steps||Math.round((Z-z)/.206)
    const d=(Z-z)/n
    for(let j=0;j<n;j++){
      const f=(j+.5)/n,h=y+(Y-y)*f,a=z+d*(j+.5)
      const tint=[0xc5bda9,0xbaa18c,0xaea88d,0xd2c7b5,0xccb8a4][Math.floor(rand()*5)]
      box(x,h-.044,a,w,.088,d/Math.cos(angle)-.006,tint,'wood',angle)
      if(w<5)for(const s of sides)plane(x+s*(w*.5-.115),h+.003,a,.028,.028,rail,'metal',-H+angle)
    }
    for(const s of sides)beam([x+s*(w*.5-.119),y-.182,z],[x+s*(w*.5-.119),Y-.182,Z],.14,.193,0x958471,'timber')
  }
  function apron(x,z,Z,w,parts){
    const a=(z+Z)*.5
    wall(x,F-.32,a,w,.64,Z-z)
    floor(x,F,a,w,Z-z,'hardwood')
    box(x,F-.171,a,w,.134,Z-z,0x504336,'wood')
    for(let i=0;i<parts;i++)boards(x-w*.5+w*(i+.5)/parts,F,z,F,Z,w/parts-.005)
    box(x,F-.226,Z-.09,w,.273,.187,0xc2ae91,'timber')
    for(let j=0;j<=parts;j++){
      const px=x+(w-.278)*(j/parts-.5)
      pier(px,Z-.18,F-.097)
      if(j){
        const prev=px-(w-.278)/parts
        beam([prev,.05,Z-.243],[px,1.39,Z-.243],.128,.12,0x75604c,'timber')
      }
      rivet(px,1.407,Z+.007,.061)
    }
  }
  apron(0,0,2.52,18.2,8)
  apron(0,2.52,3.84,10.8,5)
  function post(x,y,z){
    box(x,y+.556,z,.107,1.112,.107,0xccb187,'timber')
    box(x,y+1.1,z,.134,.055,.134,rail,'metal')
    box(x,y+.093,z,.159,.192,.159,oxide,'iron')
    rivet(x,y+.109,z+.082)
  }
  function fence(x,X,z){
    const w=X-x,m=(x+X)*.5,n=Math.ceil(w/1.792)
    wall(m,F+.513,z,w,1.026,.095)
    for(let j=0;j<=n;j++)post(x+w*j/n,F,z)
    grill(m,F+.571,z,w,.847)
    for(const h of [.137,1.01])rod([x,F+h,z],[X,F+h,z],h<.2?.023:.036,0xa18361,'iron',8)
  }
  function rails(x,y,z,Y,Z,posts=2){
    const lower=Math.min(y,Y)
    wall(x,lower+(Math.abs(Y-y)+1.064)*.5,(z+Z)*.5,.076,Math.abs(Y-y)+1.064,Z-z)
    for(let i=0;i<=posts;i++)post(x,y+(Y-y)*i/posts,z+(Z-z)*i/posts)
    for(const h of [.078,.565,1.018])rod([x,y+h,z],[x,Y+h,Z],h===1.018?.037:.021,0x9b8064,'iron',7)
  }
  for(const s of sides){
    k.ramp(s*8.3,1,5,s*8.3,F,2.52,1.6,'wood')
    boards(s*8.3,F,2.52,1,5,1.6)
    for(const a of sides)rails(s*8.3+a*.762,F,2.52,1,5)
    rails(s*9.042,F,.106,F,2.35,1)
    rails(s*5.347,F,2.576,F,3.63,1)
    fence(s<0?-7.494:5.465,s<0?-5.465:7.494,2.453)
    fence(s<0?-5.351:1.214,s<0?-1.214:5.351,3.781)
    rails(s*1.11,F,3.94,.39,6.208)
    pier(s*1.039,6.76,.293)
    // Mooring bollards.
    cyl(s*.903,.419,6.653,.134,.064,oxide,'metal',10)
    cyl(s*.903,.539,6.653,.067,.198,rail,'iron',10)
    cyl(s*.903,.669,6.653,.102,.063,rail,'metal',10)
  }
  k.ramp(0,F,3.84,0,.39,6.21,2.28,'hardwood')
  boards(0,F,3.84,.39,6.21,2.28,8)
  floor(0,.39,6.56,2.28,.7,'wet')
  wall(0,.14,6.56,2.28,.5,.7)
  boards(0,.39,6.21,.39,6.91,2.28)
  tag(3,-1.955,2.281,3.848,1.051,.236)
  for(const s of sides)box(2.32+s*.221,1.252,3.848,.034,.768,.029,rail,'metal')
  tag(1,2.32,1.088,3.885,.58,.464)


  function escape(s){
    // Grating has actual stairwell openings over both flights. Each has a
    // return path along the brick side of the landing, clear of the stringers.
    const rise=3.95,A=1.72,B=2.78,C=5.75,D=6.70,back=1.14,edge=2.17
    function landing(a,b,z,Z,y){
      const x=s*(a+b)*.5,w=b-a,d=Z-z
      floor(x,y,(z+Z)*.5,w,d,'metal')
      grill(x,y,(z+Z)*.5,w,d,-H)
      box(x,y-.077,Z-.037,w,.148,.074,0x514a41,'iron')
      box(x,y-.049,z+.036,w,.096,.073,rail,'metal')
      const n=Math.ceil(w/.414)
      for(let j=0;j<n;j++)box(s*(a+.032+j*(w-.063)/n),y-.08,(z+Z)*.5,.052,.114,d,rail,'iron')
    }
    function bar(x,z,X,Z,y){
      const w=X-x,d=Z-z,n=Math.ceil((w+d)/.178)
      wall(s*(x+X)/2,y+.519,(z+Z)/2,w+.044,1.038,d+.044)
      for(const h of [.161,1.026])rod([s*x,y+h,z],[s*X,y+h,Z],.023,0x917a5d,'iron')
      for(let i=0;i<=n;i++){
        const t=i/n,a=i%6&&i!==n?.017:.042
        box(s*(x+w*t),y+.51,z+d*t,a,1.054,a,0x736254,'iron')
      }
    }
    for(let i=0;i<=2;i++){
      const y=5.60+i*rise
      landing(A,D,0,back,y)
      landing(A,B,back,edge,y)
      landing(C,D,back,edge,y)
      if(!i)landing(B,C,back,edge,y)
      bar(A,.039,A,edge,y)
      bar(D,.039,D,i?edge:back,y)
      bar(A,edge,B,edge,y)
      bar(C,edge,D,edge,y)
      if(!i)bar(B,edge,C,edge,y)
      if(i===2)bar(B,back,C,back,y)
      for(const x of [2.887,4.48,6.399]){
        beam([s*x,y-.107,2.045],[s*x,y-.925,.055],.066,.092,0x726657,'iron')
        box(s*x,y-.921,.04,.168,.249,.114,oxide,'iron')
      }
      if(i===2)break
      k.ramp(s*C,y,(edge+back)/2,s*B,y+rise,(edge+back)/2,edge-back,'metal')
      for(const z of [back,edge]){
        wall(s*(B+C)*.5,y+(rise+1)*.5,z,C-B,rise+1,.043)
        beam([s*C,y-.085,z],[s*B,y+rise-.085,z],.088,.145,rail,'iron')
        rod([s*C,y+1.035,z],[s*B,y+rise+1.035,z],.026,0x9f795a,'iron',7)
        for(let j=0;j<=10;j++)box(s*(C-(C-B)*j/10),y+.497+rise*j/10,z,.029,1.075,.03,oxide,'iron')
      }
      for(let j=0;j<21;j++){
        const t=(j+.5)/21,x=s*(C-(C-B)*t),h=y+t*rise,z=(edge+back)*.5
        box(x,h-.019,z,.169,.038,edge-back,0x8d7d6d,'iron')
        box(x+s*.074,h-.027,z,.028,.054,edge-back+.025,0xb3997d,'metal')
      }
    }
    k.ladder(s*7.09,F,1.57,s*6.16,5.6,1.57)
    k.ladder(s*4.15,13.5,.755,s*4.15,top,-.66)
    for(const a of sides){
      const x=s*4.15+a*.365
      cyl(s*D,4.11,1.57+a*.365,.034,4.92,0x816654,'iron')
      cyl(x,15.96,.365,.034,4.92,0x86684e,'iron')
      rod([x,18.409,.365],[x,18.409,-.166],.031,oxide,'iron')
      cyl(x,17.918,-.166,.031,.992,oxide,'iron')
      for(const h of [13.75,15.63,17.29])box(x,h,.201,.062,.065,.408,rail,'metal')
      for(const h of [2.321,4.959])cyl(s*D,h,1.57+a*.365,.04,.383,0xdeaa4b,'metal')
    }
    wall(s*D,F+rise*.5,1.57,.066,rise,.795)
    wall(s*4.15,13.5+rise*.5,.365,.793,rise,.066)
    for(let j=1;j<=14;j++){
      const y=rise*j/14-.021
      cyl(s*D,F+y,1.57,.022,.789,0xbda384,'iron',7,H)
      cyl(s*4.15,13.5+y,.365,.022,.787,0xbda384,'iron',7,0,0,H)
    }
    box(s*6.87,3.65,-.034,1.866,.051,.05,rail,'metal')
    tag(2,s*6.87,3.65,.025,.982,.259)
    tag(2,s*6.153,6.305,2.214,.912,.241)
    vine(s*2.139,10.529,2.222,1.886,2)
    vine(s*6.49,14.525,2.194,1.637,2)
  }
  for(const s of sides)escape(s)
  settlement(k)
}
