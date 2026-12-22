// 127 Orchard. Points are cut in metres before the district transforms them.
// The grain follows the panels and the folds instead of the camera axes.
// All surfaces are static members of the shared, culled room batches.
import * as T from 'three'

const {PI,abs,sin,cos,sqrt,exp,pow,min,max,hypot}=Math
const halfway=PI/2
const warp=.64
const square=t=>t*t
const ridge=t=>exp(-t*t)

// Keep the dye and the compression shadows in linear vertex colour. Even
// threads on the throws use the same material and single room draw.
function cloth(k,x,y,z,rotation){
  const points=[],colors=[],st=[],index=[],pigment=new T.Color(),dyeSplits=[]
  function vert(X,Y,Z,u,v,color,gain){
    points.push(X,Y,Z)
    pigment.setHex(color)
    colors.push(gain*pigment.r,gain*pigment.g,gain*pigment.b)
    st.push(u/warp,v/warp)
    return points.length/3-1
  }
  function join(a,b,flip=false){
    if(flip){const c=a;a=b;b=c}
    const A=a.left||a,B=b.left||b
    for(let i=1;i<a.length;i++){
      index.push(a[i-1],b[i-1],A[i],A[i],b[i-1],B[i])
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(index)
    g.computeVertexNormals()
    // Preserve a continuous normal along a change in yarn colour.
    if(dyeSplits.length){
      const N=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
      for(const [l,r] of dyeSplits){
        a.fromBufferAttribute(N,l).add(b.fromBufferAttribute(N,r)).normalize()
        N.setXYZ(l,a.x,a.y,a.z)
        N.setXYZ(r,a.x,a.y,a.z)
      }
    }
    k.mesh(g,x,y,z,0xffffff,'linen',rotation)
  }
  return {vert,join,finish,index,dyeSplits,points,colors}
}

// Upholster a box spring from a crowned top, rolled edge, inset piping,
// boxing panel and a tucked bottom. At the seam we split the UV chart so
// the warp can turn the corner and continue around the whole circumference.
function padded(k,x,y,z,w,h,d,tint,type,seed,rx=0,ry=0,rz=0){
  const side=type==='arm',back=type==='back',seat=type==='seat'
  const firm=!(back||seat)
  const nx=side?5:firm?9:11,nz=firm&&!side?5:9
  const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'ZXY'))
  const c=cloth(k,x,y,z,q)
  const r=side?.029:firm?.024:.036
  const edge=[],rows=[]
  // The grooves of a sat-in pad gather towards its low point. The back
  // bolsters sag on the worn side and bunch at their bottom corners.
  const notch=.36*sin(seed*6.73)
  function top(u,v){
    const a=1-u*u,b=1-v*v
    const crease=ridge((u+.31*v-notch)*7)*v*v+.73*ridge((v-.44*u+.18)*9)*u*u
    const grain=sin(16*u+3*v+seed)*sin(6*v+seed)+.5*cos(11*v-2*u)
    const hollow=seat?ridge((u-notch)*1.8)*ridge((v+.07)*1.71):0
    const hem=back?ridge((u-notch+.52*v)*6.2)*(.59+.4*v):0
    const height=h*.5-.009+
      (firm?.009:back?.024:.015)*a*b-.021*hollow-.022*hem+
      (firm?.001:.0029)*grain-.009*crease
    const tone=(.98+.048*grain-.19*crease-.11*hollow-.35*hem)*
      (seat?.99-.39*pow(max(0,-v),4):.98-(firm?.26:.38)*pow(max(0,v),5))
    return [height,tone]
  }
  function contour(u,v,inset){
    const corner=pow(abs(u*v),9)
    return [u*(w*.5-inset-.015*corner),v*(d*.5-inset-.016*corner)]
  }
  for(let j=0;j<=nz;j++){
    const v=2*j/nz-1,row=[]
    for(let i=0;i<=nx;i++){
      const u=2*i/nx-1
      const [px,pz]=contour(u,v,r),[py,tone]=top(u,v)
      row.push(c.vert(px,py,pz,px+seed,-pz,tint,tone))
    }
    if(j)c.join(rows[j-1],row)
    rows.push(row)
  }
  // Counterclockwise in x,z. Duplicate the last corner of the side panel
  // at the join so a single triangle never samples the whole perimeter.
  for(let i=0;i<nx;i++)edge.push([i,0])
  for(let j=0;j<nz;j++)edge.push([nx,j])
  for(let i=nx;i>0;i--)edge.push([i,nz])
  for(let j=nz;j>0;j--)edge.push([0,j])
  let prev=edge.map(([i,j])=>rows[j][i])
  prev.push(prev[0])
  const half=.5*h
  const pattern=[
    [.33,half-.019,.97],[.23,half-.026,.49],[.04,half-.030,1.13],
    [.19,half-.036,.61],[.08,0,.84],[.22,-half+.026,.67],[1,-half+.005,.39]
  ]
  for(let row=0;row<pattern.length;row++){
    const [inset,depth,shade]=pattern[row]
    const ring=[]
    let ul=0
    for(let n=0;n<=edge.length;n++){
      const [i,j]=edge[n%edge.length],u=2*i/nx-1,v=2*j/nz-1
      const [px,pz]=contour(u,v,inset*r)
      if(n){
        const [a,b]=edge[n-1]
        ul+=hypot((i-a)*w/nx,(j-b)*d/nz)
      }
      const py=depth+(row<4?.62:row===4?.38:.19)*(top(u,v)[0]-half+.009)
      const creases=.93+.07*sin(seed+19*v+7*u+row*.23)-.13*pow(abs(u*v),4)
      const falloff=seat?1-.38*max(0,-v):1-.24*max(0,v)
      ring.push(c.vert(px,py,pz,ul,py+seed,tint,shade*creases*falloff))
    }
    c.join(prev,ring,true)
    prev=ring
  }
  // The outer boxing is pushed out above the hardwood arm. A shallow
  // hollow marks the resting forearm and the front panel tapers under
  // the welt. Keep the inner side fixed so the seat still meets the arm.
  if(side){
    const sign=Math.sign(seed)
    for(let i=0;i<c.points.length;i+=3){
      const X=c.points[i],Y=c.points[i+1],Z=c.points[i+2]
      const outside=max(0,X*sign*2/w),front=Y/h+.5
      const use=ridge((front-.72)*3.5)*ridge((Z+d*.5)*11)
      const bulge=.025*use+.013*front-.017*ridge((Z-d*.5)*13)
      c.points[i]+=sign*outside*bulge
      c.points[i+2]+=.012*use*(1-outside)+.008*sin(Y*13+seed)*outside
      const fade=.79+.21*front+.13*use
      for(let j=0;j<3;j++)c.colors[i+j]*=fade
    }
  }
  const bottom=c.vert(0,-half,0,0,0,tint,.34)
  for(let n=1;n<prev.length;n++)c.index.push(bottom,prev[n-1],prev[n])
  c.finish()
}

// Down pushes into the corners of a slip. Pin the two cut panels to
// opposite sides of a narrow flanged seam, then pull the edge into
// welts. Creases taper into the filling from the sides and corners.
export function slip(k,x,y,z,w,h,d,tint,seed,rx,ry,rz,nx=14,nz=10){
  const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'ZXY'))
  const c=cloth(k,x,y,z,q),ruby=z> -8
  const faces=[]
  for(const s of [1,-1]){
    const rows=[]
    for(let j=0;j<=nz;j++){
      const row=[],v=2*j/nz-1
      for(let i=0;i<=nx;i++){
        const u=2*i/nx-1
        const rim=max(abs(u),abs(v)),corner=pow(abs(u*v),4)
        const tuft=pow(max(0,(1-u*u)*(1-v*v)),.39)
        const seam=sin(13*u+4*v+seed)+.59*sin(16*v-3*u)
        const wrinkle=(ridge((u-.47*v+.17)*10)*v*v+ridge((u+.42*v+.56)*11)*u*u)*tuft
        const px=.5*w*u*(.943+.057*corner)+.004*sin(7*v)
        const pz=.5*d*v*(.91+.09*corner)+.005*cos(13*u+seed)
        const py=s*(.003+.5*h*tuft-.026*wrinkle)+.012*seam*rim*rim+
          .009*corner*sin(seed+3*u)-.015*ridge(2*u)*ridge(1.93*v)
        const base=.97+.05*seam*rim-.44*wrinkle
        // Faded embroidered border on the parlour cushion. A pressure
        // tuck crosses the hem of the pillow slips one row in.
        const stitch=min(i,nx-i,j,nz-j)===1
        const shade=base*(rim===1?.67:stitch?.89:1)*(ruby?1-.46*max(0,v):.91+.09*s)
        const thread=ruby&&stitch?((i+j)%2?0xc28b4a:0x853522):tint
        row.push(c.vert(px,py-(stitch?.005*s:0),pz,px+seed,pz,thread,shade))
      }
      if(j)c.join(rows[j-1],row,s<0)
      rows.push(row)
    }
    faces.push(rows)
  }
  for(const end of [0,1]){
    c.join(faces[0][nz*end],faces[1][nz*end],!end)
    c.join(faces[0].map(a=>a[nx*end]),faces[1].map(a=>a[nx*end]),!!end)
  }
  c.finish()
}

// A shared pattern was cut into two throws. Stripes stay aligned over
// each fold. Distances below are actual stations on the cushion edge,
// with tighter samples where the material turns towards the floor.
function blanket(k,onBed){
  const c=cloth(k,onBed?4.285:3.391,0,0)
  const path=onBed?[
    [-9.44,1.731],[-9.431,1.757],[-9.399,1.764],[-9.255,1.766],
    [-9.049,1.757],[-8.808,1.758],[-8.626,1.759],[-8.497,1.765],
    [-8.412,1.746],[-8.359,1.702],[-8.347,1.649],[-8.335,1.522],
    [-8.329,1.402],[-8.327,1.389]
  ]:[
    [-4.715,1.558],[-4.676,1.598],[-4.613,1.6],[-4.49,1.592],
    [-4.38,1.601],[-4.311,1.599],[-4.255,1.597],[-4.224,1.589],
    [-4.19,1.564],[-4.18,1.527],[-4.168,1.441],[-4.151,1.289],
    [-4.141,1.194],[-4.14,1.185]
  ]
  const rust=0x9e4832,ink=0x433e35,sage=0x747063,gold=0xc69e64,ivory=0xd1baa1
  const stripes=[rust,rust,ivory,ink,sage,sage,ink,gold,rust,rust,ivory,
    ink,ivory,rust,rust,gold,ink,sage,sage,ink,ivory,rust,rust]
  const width=onBed?.845:.529,n=stripes.length
  const threads=[5,8,2,4,12,12,5,3,11,12,2,7,2,12,11,3,5,12,12,4,2,8,5]
  const total=threads.reduce((s,i)=>s+i)
  const ends=[]
  let prev,v=0,reverse
  for(let j=0;j<path.length;j++){
    const row=[],back=[],[Z,Y]=path[j]
    row.left=[]
    let warpCount=0
    if(j)v+=hypot(Z-path[j-1][0],Y-path[j-1][1])
    const fall=max(0,min(1,(onBed?1.744-Y:1.59-Y)*5))
    for(let i=0;i<=n;i++){
      if(i)warpCount+=threads[i-1]
      const u=warpCount/total,t=u-.5
      const theta=22*u+v*(onBed?1.93:-1.57)+.38*sin(7*u-4*v)
      const fold=sin(theta)+.43*sin(41*u+v)+.24*cos(11*u-7*v)
      const tail=onBed?-.017:.012
      const X=t*width*(1+.033*fall)+tail*fold*fall+.022*cos(v*3)
      const py=Y+(.015*sin(13*u+v)-.016*abs(t))*fall+(.009+.003*sin(u*8))*fold*(1-fall)
      const pz=Z+.015*fold*fall+.014*cos(8*u+.73*v)*(1-fall)
      const shade=(.94-.15*fall+.124*fold)*(i===0||i===n?.72:1)
      const col=j===12?0x955135:j===13?0x783525:stripes[min(i,n-1)]
      row.push(c.vert(X,py,pz,width*u,-v,col,shade))
      if(i>0&&j<12&&stripes[i-1]!==col){
        row.left[i]=c.vert(X,py,pz,width*u,-v,stripes[i-1],shade)
        c.dyeSplits.push([row.left[i],row[i]])
      }else row.left[i]=row[i]
      // The hanging end has an underside visible from the door. The
      // rolled hem and both selvedges close the gap between the skins.
      if(j>=9)back.push(c.vert(X,py,pz-.004,width*u,-v,col,.54*shade))
      if(j===13)ends.push([X,py,pz])
    }
    if(j)c.join(prev,row)
    if(j>9){
      c.join(reverse,back,true)
      c.join([prev[0],row[0]],[reverse[0],back[0]])
      c.join([prev[n],row[n]],[reverse[n],back[n]],true)
    }
    if(j===13)c.join(row,back)
    reverse=back
    prev=row
  }
  // Unravelled pairs of wool tassels, knotted into the last pick.
  for(let i=0;i<n;i++){
    const [x,y,z]=ends[i],[X,Y,Z]=ends[i+1]
    const thread=min(.004,hypot(X-x,Z-z)*.21)
    for(let s of [.28,.76]){
      const a=x+s*(X-x),b=y+s*(Y-y),d=z+s*(Z-z)
      const dx=.008*cos(i*4.57+s),dy=.041+.011*sin(i*9+s)
      const color=i%4===1?gold:rust
      const u=c.vert(a-thread,b,d,0,0,color,.76)
      c.vert(a+thread,b,d,.008,0,color,.76)
      c.vert(a+dx-.002,b-dy,d+.006,0,dy,color,.9)
      c.vert(a+dx+.003,b-dy-.004,d+.005,.008,dy,color,.9)
      c.index.push(u,u+2,u+1,u+1,u+2,u+3)
    }
  }
  c.finish()
}

// A folded sheet on top of the batting. Droop the outer edges to
// meet the foot and side rails. Suppress wrinkles beneath the throw.
function duvet(k){
  const c=cloth(k,4.013,0,0)
  const rows=[
    [-9.804,1.65],[-9.793,1.711],[-9.768,1.759],[-9.707,1.778],[-9.597,1.77],
    [-9.576,1.751],[-9.588,1.736],[-9.478,1.728],[-9.29,1.721],[-9.08,1.72],
    [-8.918,1.729],[-8.746,1.715],[-8.599,1.721],[-8.49,1.719],[-8.437,1.696],
    [-8.404,1.638],[-8.4,1.526],[-8.396,1.427],[-8.394,1.408]
  ]
  const coords=[-.946,-.943,-.936,-.915,-.879,-.792,-.671,-.569,-.435,-.316,
    -.185,-.076,.051,.184,.275,.416,.513,.651,.78,.879,.915,.936,.943,.946]
  let prev,v=0
  for(let j=0;j<rows.length;j++){
    const row=[],[z,y]=rows[j]
    if(j)v+=hypot(z-rows[j-1][0],y-rows[j-1][1])
    for(let i=0;i<coords.length;i++){
      const x=coords[i]
      const drop=[.327,.309,.183,.079,.02][min(i,coords.length-1-i)]||0
      const side=min(1,drop*4),foot=min(1,max(0,1.74-y)*4)
      const phase=4*z+11*x
      const tuck=sin(phase)*.013+.009*cos(z*16-x*4)+.007*sin(25*x-4*z)
      const wrinkle=tuck*(.5+.5*min(1,abs(x-.26)*2))
      const X=x+side*(.014*sin(z*14)+.008*cos(19*z))
      // Sewn-through diamonds lift between tacks. The left side is
      // exposed, while the weight of the striped throw flattens the right.
      const tack=j>6&&j<16&&i>4&&i<19&&(i+j)%2===0
      const tuft=tack?min(1,abs(x-.26)*2):0
      const Y=y-drop*(1-foot*.86)+wrinkle+.011*side-.016*tuft
      const Z=z+.013*foot*sin(27*x)+.028*sin(7*x)*max(0,1-v*1.3)
      const tone=(.93-.21*side-.19*foot+5*wrinkle-.26*tuft)*(j===5||j===18?.65:1)
      const col=j<6?(j===4?0xa58251:0xd0bb95):j===17||i===1||i===22?0xbf884b:0x944638
      const U=(x+Math.sign(x)*drop)
      row.push(c.vert(X,Y,Z,U,-v,col,tone))
    }
    if(j)c.join(prev,row)
    prev=row
  }
  c.finish()
}

export function bed(k){
  const {box,wall,cyl}=k
  wall(4.013,1.215,-9.53,1.823,.396,2.189)
  // Split headboard on maple rails. A low dark plinth tucks behind
  // the face boards and keeps the bed legible in distant silhouettes.
  box(4.013,1.202,-9.53,1.755,.404,2.125,0x745039,'walnut')
  box(4.013,1.242,-8.46,1.825,.316,.069,0xb28155,'walnut')
  box(4.013,1.386,-8.458,1.829,.034,.076,0x764829,'walnut')
  for(const s of [-1,1]){
    const x=4.013+s*.879
    box(x,1.211,-9.54,.066,.363,2.098,0x92603e,'walnut')
    box(x,1.575,-10.601,.081,1.14,.093,0x905e3d,'walnut')
    box(4.013+s*.432,1.826,-10.599,.876,.536,.044,0xae784c,'walnut')
    for(const y of [1.186,1.292])
      cyl(x-s*.044,y,-8.425,.011,.007,0x8d7041,'metal',6,halfway)
  }
  box(4.013,2.117,-10.601,1.835,.064,.098,0xb78456,'walnut')
  box(4.013,1.563,-10.603,1.785,.058,.078,0x784c34,'walnut')
  box(4.013,1.839,-10.586,.039,.531,.048,0x875432,'walnut')
  padded(k,4.013,1.534,-9.485,1.778,.273,2.103,0xd7c8ac,'mattress',1)
  for(const s of [-1,1])
    slip(k,4.013+s*.431,1.751,-10.153+.024*s,.798,.215,.49,
      s===1?0xddc29a:0xe1ceb0,s*3.64,.085,s*.126,0)
  duvet(k)
  blanket(k,true)
}

export function sofa(k){
  const {box,wall}=k
  wall(2.693,1.231,-4.661,2.395,.386,.947)
  // The slipcover wraps the frame. Feet are recessed far enough to
  // clear the rug binding at the front and the wall at the back.
  for(const x of [1.564,3.818])for(const z of [-4.29,-5.013])
    box(x,1.058,z,.108,.112,.102,0x553827,'walnut')
  box(2.693,1.243,-4.733,2.168,.334,.787,0x544838,'linen')
  box(2.693,1.154,-4.672,2.349,.113,.838,0x413528,'walnut')
  padded(k,2.693,1.676,-5.032,2.352,.788,.179,0x81745e,'frame',8.26,-.081)
  padded(k,2.693,1.248,-4.263,2.146,.163,.314,0x81735a,'frame',4.19,halfway)
  for(const s of [-1,1])
    padded(k,2.693+s*1.17,1.451,-4.596,.218,.838,.727,0x8a8066,'arm',s*4,halfway)
  for(let i=0;i<3;i++){
    const x=1.987+i*.713,turn=(k.rand()-.5)*.062
    padded(k,x,1.502,-4.565,.705,.198,.704,0x948468,'seat',4.87*i+.12,0,turn*.42)
    padded(k,x,1.848,-4.834,.704,.236,.546,i===1?0x908065:0x897d60,
      'back',3.12*i-.7,halfway-.18+.017*sin(i*14),-.51*turn,.008*cos(i*8))
  }
  slip(k,1.971,1.834,-4.596,.456,.19,.46,0x9e3e2c,3.06,halfway-.29,.048,.232)
  blanket(k,false)
}
