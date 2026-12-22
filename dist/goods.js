import * as T from 'three'

// All shops draw from one print run. RGB artwork, two small linear surface
// maps and a mesh cache are shared across every cabinet, gondola and loose item.
// Shelf stocking never consumes the building generator's random sequence.
const TAU=Math.PI*2
const installations=new WeakMap()
function generator(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const rows=[0,384,704,928,1104,1312,1536,1632,1880,1944,2048]
// Ink on folded sides and closures, matched to the offline plates in tools/provisions.cjs.
const edge={
  1:[0x842d20,0xd6972e,0x50271c,0x145e80,0x1c3856,0xb63c1c,0x922023,0x3f5e3c],
  4:[0x872b1c,0x942423,0xe3aa2e,0x365733,0x627991,0x0b666f,0x643452,0xcec7a3],
  5:[0xecdcb3,0xe7decb,0xe09e20,0x508047,0x24503c,0x27638f,0x327266,0x9e5063],
  6:[0x542d21,0x164779,0x982814,0xd49822,0x14634c,0x204573,0x672c20,0x74282a],
  cap:[0xe47618,0x1b5935,0x782427,0xb33222,0x22365d,0x289eb2,0xc47372,0x407373]
}

// Roughness, metalness and micro-normal response follow substrate boundaries
// across the atlas. Small dents in foil, paper grain and ribbed caps have
// different profiles even on adjacent labels.
function makeMaterial(k){
  const map=k.loader.load('assets/goods.webp')
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshStandardMaterial({map,roughness:1,metalness:1})
  const N=512,surface=new Uint8Array(N*N*4),normal=new Uint8Array(surface.length)
  const random=generator(313)
  const roughness=[99,191,79,114,112,160,88,154,202,76,92,87,119,180,92,49,65]
  const metalness=[35,0,65,10,0,0,18,0,0,171,29,147,0,0,139,0,124]
  const ridge=(a,b)=>Math.max(0,1-Math.abs((a-b)*11))
  for(let y=0;y<N;y++){
    const row=rows.findIndex(v=>v>2046-y*4)-1
    for(let x=0;x<N;x++){
      const i=(y*N+x)*4,t=x>>6
      const substrate=row===9?row+t:row
      const grain=random()-.5
      surface[i]=surface[i+3]=255
      surface[i+1]=roughness[substrate]+grain*28;surface[i+2]=metalness[substrate]
      let dx=0,dy=0
      if(row===0||row===6){
        const crease=x*.71+y*.19+2*Math.sin(x*.58+y*.7)
        dx=18*Math.sin(crease);dy=12*Math.cos(crease+.18*y)
        // Heat-sealed ends scatter the foil highlights across the crimp.
        const v=(2046-4*y-rows[row])/(rows[row+1]-rows[row])
        const edge=Math.max(0,1-Math.min(v,1-v)*8)
        dx+=edge*33*Math.sin(2.65*x)
        dy+=edge*21*Math.cos(2.2*y)
        surface[i+1]+=edge*58
        surface[i]=255-edge*54-Math.max(0,-dy)*1.16
        surface[i+2]+=edge*92
      }else if(row===9&&(t===0||t===2)){
        // Stamped lid channels follow the elliptical artwork cell, which
        // expands to a circle at the top of each can.
        const u=(x%64-31.5)/32,v=(y-12.5)/13,r=Math.hypot(u,v)
        const rib=Math.sin((r-.74)*72)*Math.min(1,Math.max(0,(r-.66)*18))
        dx=47*rib*u;dy=47*rib*v
        surface[i+1]+=rib*28
        surface[i]=255-52*Math.max(0,-rib)
        if(t===0&&r<.72){
          // Raised ring pull, finger hole and recessed score, in lid space.
          const a=(v-.14)*.57,b=(v-.306)*.95,c=(v+.294)*1.52
          const tab=ridge(Math.hypot(u,a),.24)
          const hole=ridge(Math.hypot(u,b),.153)
          const slot=ridge(Math.hypot(u,c),.416)*(1-tab)
          dx+=u*(234*tab-310*hole-140*slot)
          dy+=a*146*tab-b*257*hole-c*112*slot
          surface[i]=255-77*Math.max(hole,slot)
        }
      }else if(row===9&&t===3)dx=44*Math.cos(x*2.8)
      else if(row===9&&t===4){
        const a=32-Math.abs(x%64-31.5),b=13-Math.abs(y-12.5)
        const fold=Math.max(0,1-Math.abs(a-b*1.35)*.42)
        dx=fold*(x%64<32?-19:19);dy=fold*(y<13?17:-17)
        surface[i]=255-fold*35
      }
      else if(row===9&&t===6){
        // Blow-mould seam, reinforcing rings and subtle waviness of PET.
        const u=x%64,v=y/26
        dx=11*Math.sin(u*.63)+29*Math.exp(-((u-5)**2)*.54)
        const line=Math.max(0,1-Math.abs(v-.65)*18)
        dy=31*Math.cos(v*23)*Math.max(0,1-v*2.3)+7*Math.sin(v*9+u*.39)-line*42
        surface[i]=255-line*53
        surface[i+1]=62+grain*41
      }
      else if(row===3||row===2){
        // Double seams on food tins and the rolled lip of the drink cans.
        const f=(2046-4*y-rows[row])/(rows[row+1]-rows[row])
        const seam=Math.max(0,1-Math.min(f,1-f)*12)
        dy=seam*33*Math.sin(f*81)+3*Math.sin(f*67)
        surface[i+1]-=seam*29
        surface[i+2]+=seam*63
        // Rolled metal channels collect oxidation at the base. Leave
        // polished strips between the can ribs and paper sleeve.
        const rust=Math.max(0,Math.min(1,(f-.84)*7.8))*(.57+.43*Math.sin(.43*x+t))
        surface[i]=255-45*seam-45*rust
        surface[i+1]+=69*rust
        if(row===3&&f>.14&&f<.87){
          const rib=1-Math.abs((f*9.3)%1-.5)*2
          dy+=9*Math.sin(f*58.4)
          surface[i]-=rib*13
        }
      }else if(row===1||row===5){
        const edge=Math.min(x%64,63-x%64)
        if(edge<4)dx=(x%64<32?-1:1)*(4-edge)*5
        const f=(2046-4*y-rows[row])/(rows[row+1]-rows[row])
        const crushed=Math.max(0,1-edge/14)*Math.max(0,f-.56)*2.27
        const crease=Math.cos((x%64)*.83+1.1*y)
        dx+=crushed*21*crease;dy+=crushed*12*crease
        surface[i]=255-crushed*(38+22*crease)
        surface[i+1]=Math.min(249,surface[i+1]+18*(1-edge/32)+crushed*26)
      }
      normal[i]=128+dx+grain*9
      normal[i+1]=128+dy+(random()-.5)*8
      normal[i+2]=normal[i+3]=255
    }
  }
  // Stipple condensation in the existing linear maps. The glass shoulders,
  // foil and keyline of each upper drink label pick up the same point lights.
  for(const [row,left,right] of [[2,0,512],[9,384,448]]){
    const y0=(2048-rows[row+1])/4,y1=(2048-rows[row])/4
    const count=row===2?470:21
    for(let n=0;n<count;n++){
      const a=left+2+Math.floor(random()*(right-left-4)),b=y0+2+Math.floor(random()*(y1-y0-4))
      for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
        if(x*x+y*y>1)continue
        const i=((b+y)*N+a+x)*4
        normal[i]=128+x*34;normal[i+1]=128+y*41
        surface[i+1]=38
      }
    }
  }
  function texture(data){
    const map=new T.DataTexture(data,N,N)
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter;map.needsUpdate=true
    return map
  }
  mat.roughnessMap=mat.metalnessMap=texture(surface)
  mat.normalMap=texture(normal)
  mat.defines.TT_GOODS=1
  mat.name='Corner store • printed stock'
  return mat
}

function state(k){
  if(!installations.has(k))installations.set(k,{
    mat:makeMaterial(k),random:generator(491315),rack:-1,models:new Map()
  })
  return installations.get(k)
}

export function stockMaterial(k){return state(k).mat}

const sizes={
  chips:[.181,.263,.107],bar:[.128,.046,.032],
  cereal:[.163,.253,.068],carton:[.094,.225,.094],box:[.147,.216,.083],
  can:[.067,.131],bottle:[.084,.233],tin:[.087,.117],
  jar:[.096,.139],sauce:[.074,.231],soap:[.086,.222]
}
// The back panels have separate handling copy for dry goods, chilled
// drinks, shelf-stable food, personal care and household products.
function reversePanel(type,i){
  switch(type){
    case 'chips':case 'bar':return 1
    case 'can':case 'bottle':return i===5||i===6?5:2
    case 'tin':case 'jar':return 3
    case 'sauce':case 'carton':return 4
    case 'soap':return i===5?7:6
    case 'box':return i===6?6:7
    default:return 0
  }
}
const white=0xffffff
function packageMesh(type,i,size,damage=false,rear=false){
  const [width,height,depth]=size
  const p=[],uv=[],colors=[],indices=[],rings=[],color=new T.Color()
  function vertex(point,[row,cell],u,v,tint=white){
    const w=row===8?128:256
    uv.push((cell*w+4+u*(w-8))/2048,1-(rows[row]+4+(1-v)*(rows[row+1]-rows[row]-8))/2048)
    color.set(tint)
    const shade=type==='price'?1:(.55+.45*Math.min(1,point[1]/.045))*(rear?.79:1)
    const damp=damage?1-Math.min(1,point[1]/.045):0
    colors.push(color.r*shade*(1-.3*damp),color.g*shade*(1-.5*damp),color.b*shade*(1-.62*damp))
    p.push(...point)
    return p.length/3-1
  }
  function connect(a,b,c,d){indices.push(a,b,c,c,d,a)}
  function quad(A,B,C,D,cell,tint,v0=0,v1=1){
    connect(vertex(A,cell,0,v0,tint),vertex(B,cell,1,v0,tint),vertex(C,cell,1,v1,tint),vertex(D,cell,0,v1,tint))
  }
  // All package origins rest flush on a solid shelf, basket or another
  // package. Skip the hidden base caps but keep the rims on every tin.
  const x=width/2,z=depth/2,h=height
  const back=[7,reversePanel(type,i)],fold=[9,4]
  if(type==='price'){
    quad([-x,-h/2,0],[x,-h/2,0],[x,h/2,0],[-x,h/2,0],[8,i])
  }else if(type==='chips'){
    // Pinched ends and pleated foil around a puffed, asymmetric chamber.
    const rng=generator(3265+i*33)
    for(let side of [1,-1]){
      const levels=[0,.051,.21,.54,.79,.945,1]
      for(let j=0;j<levels.length;j++)for(let l=0;l<=6;l++){
        const u=l/6,v=levels[j],a=Math.sin(Math.PI*u)
        const flex=a*Math.min(1,Math.sin(Math.PI*v)*2.6)
        // Diagonal puckers at the ends taper off over the printed logo.
        const t=(2*u-1)*side,crush=damage?Math.max(0,v-.34):0
        const gather=(v-.5)**2*Math.sin(6.5*t+v+i)*a
        // Seal lines bend as one across both faces. Keep the four long
        // edges welded even where the lower half collapses into a fold.
        const seal=(j===0||j===6)?Math.sin(t*7.4+i):0
        const point=[
          x*t*(1-.127*Math.sin(Math.PI*v))+.007*Math.sin(v*6+i)+crush*.015+.017*gather,
          v*h+flex*(rng()-.5)*.013-crush*(.084+.044*t)+(j===6?.003*seal:0),
          z*side*flex*(.84+.24*rng())+.007*Math.sin(t*4+i)+.009*Math.sin(v*7+i)-.081*crush+.004*seal+.023*gather
        ]
        const n=vertex(point,side===1?[0,i]:back,u,v)
        if(l&&j)connect(n-8,n-7,n,n-1)
      }
    }
  }else if(type==='bar'){
    const b=x-.013,label=[6,i],tint=edge[6][i]
    const A=[-b,0,z],B=[b,0,z],C=[b,0,-z],D=[-b,0,-z]
    const E=[-b,h,z],F=[b,h,z],G=[b,h,-z],H=[-b,h,-z]
    quad(A,B,F,E,label);quad(C,D,H,G,back)
    quad(E,F,G,H,label)
    // Both crimped ends wrap down to a seam thinner than the bar.
    for(const side of [-1,1]){
      const [a,b,c,d]=side===1?[B,C,G,F]:[D,A,E,H]
      const lo=[side*x,.002,0],hi=[side*x,h-.002,0]
      quad(a,lo,hi,d,[9,5],tint);quad(lo,b,c,hi,[9,5],tint)
      for(const [u,v,w] of [[a,b,lo],[c,d,hi]])
        indices.push(vertex(u,[9,5],0,0,tint),vertex(v,[9,5],1,0,tint),vertex(w,[9,5],.5,1,tint))
    }
  }else if(depth){
    const row=type==='cereal'?1:5
    const carton=type==='carton',v=carton?h-.048:h
    const label=[row,i],tint=edge[row][i]
    const A=[-x,0,z],B=[x,0,z],C=[x,0,-z],D=[-x,0,-z]
    const E=damage?[-x+.012,v-(carton?.019:.043),z*(carton?.66:.35)]:[-x,v,z],F=[x,v,z]
    const G=[x,v,-z],H=[-x,v,-z]
    quad(A,B,F,E,label);quad(C,D,H,G,back)
    // Print bleed carries around the spine, leaving the nutrition panel
    // on the broad rear face. Crop the unprinted flap for the glue side.
    if(carton)quad(B,C,G,F,label)
    else quad(C,G,F,B,label,0xeadbc4,.5,.98)
    quad(D,A,E,H,fold,tint,.73,.98)
    if(carton){
      const M=[-x,h-.011,0],N=[x,h-.011,0],O=[-x,h,0],P=[x,h,0]
      quad(E,F,N,M,fold);quad(G,H,M,N,fold,tint,.68,.99)
      quad(M,N,P,O,fold,tint,.86,1);quad(N,M,O,P,fold,tint,.86,1)
      for(let [a,b,c] of [[F,G,N],[H,E,M]])indices.push(vertex(a,fold,0,.72),vertex(b,fold,1,.72),vertex(c,fold,.5,1))
    }else if(damage){
      // Wet glue fails at the folded end. Leave the crushed flap open,
      // with a dark inner liner just below the rip.
      const L=[-x+.008,h-.014,z*.09],R=[x,h+.021,z*.24]
      const l=[-x,h+.016,-z*.26],r=[x,h+.011,-z*.29]
      quad(E,F,R,L,fold,tint)
      quad(G,H,l,r,fold,0xa98054,.73,.99)
      quad([-x,h-.048,z],[x,h-.048,z],[x,h-.048,-z],[-x,h-.048,-z],fold,0x362215)
    }else quad(E,F,G,H,fold,tint)
  }else{
    // Lower tessellation only deep in the second row. Profiles stay full
    // size so missing front stock reveals the right silhouettes.
    const n=rear?6:type==='bottle'?12:8
    function circle(y,r,a){
      const bend=damage?Math.max(0,1-y/h)*Math.max(0,Math.cos(a+i))**4:0
      return [r*Math.sin(a),y,r*Math.cos(a)*(1-.39*bend)*(type==='soap'?.71:1)]
    }
    function band(y,r,y2,r2,cell,tint,reverse=cell,v0=0,v1=1,tint2=tint,smooth=false){
      const a=p.length/3
      rings.push({a,n,smooth})
      for(let half=0;half<2;half++)for(let j=0;j<=n/2;j++){
        const u=j*2/n,a=(half-.5+u)*Math.PI,face=half?reverse:cell
        const b=vertex(circle(y,r,a),face,u,v0,tint)
        vertex(circle(y2,r2,a),face,u,v1,tint2)
        if(j)connect(b-2,b,b+1,b-1)
      }
    }
    function lid(y,r,slot,tint){
      let first
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const b=vertex(circle(y,r,a),[9,slot],.5+.5*Math.sin(a),.5-.5*Math.cos(a),tint)
        if(!j)first=b
        if(j>1)indices.push(first,b-1,b)
      }
    }
    const metal=[9,7],cap=[9,3],glass=[9,6],jar=type==='jar'
    if(type==='can'||type==='tin'){
      const drink=type==='can',r=drink?x*.84:x*.97
      // A straight-sided tin rests flush on its folded seam. Its lower
      // ring is in the label normal map. Reserve geometry for can waists.
      const raised=drink&&!rear
      if(raised)band(0,r,.005,x,metal)
      const t=h-(drink?.011:.005)
      band(raised?.005:0,x,t,x,[drink?2:3,i],white,back)
      band(t,x,h,r,metal)
      lid(h,r,drink?0:2)
    }else{
      const drink=type==='bottle',soap=type==='soap',row=jar?3:drink?2:4
      const fluid=drink?[0xe98a28,0x759247,0x5a2919,0x452215,0x744b28,0xc9e2ea,0x85a9b2,0xd06136][i]
        :jar?[0x6a622e,0x610f0d,0x43542c,0xb17039][i-4]:edge[row][i]
      const top=jar?[0x8d3618,0xc4a95e,0x45472a,0x931916][i-4]:soap?0xf4e2cb:edge.cap[i]
      const ring=x*(jar?.93:soap?.64:drink?[.393,.399,.362,.334,.4,.393,.384,.448][i]:[.35,.64,.58,.43][i])
      const shoulder=h*(jar?.78:drink?[.63,.59,.55,.57,.65,.702,.65,.675][i]:soap?.74:[.54,.66,.6,.63][i])
      const pump=soap&&i===6
      const finish=h-(jar?.014:pump?.049:soap?.03:drink?.018:[.032,.029,.038,.021][i])
      const lower=h*(jar?.15:drink?.225:.094)
      const foot=x*(row===4&&i===2?.77:.89)
      band(0,foot,lower,x,glass,fluid,glass,0,.47)
      band(lower,x,shoulder,x,[row,i],white,back)
      if(jar||rear)band(shoulder,x,finish,ring,glass,fluid)
      else{
        const neck=finish-(soap?.009:drink?[.026,.032,.051,.057,.026,.021,.026,.018][i]:[.045,.012,.011,.029][i])
        const taper=shoulder+(neck-shoulder)*.27
        // A single continuous glass profile with a liquid line below the
        // throat. Lighten the air pocket instead of adding alpha passes.
        const throat=soap?fluid:new T.Color(fluid).lerp(new T.Color(0xdce8d8),drink?.38:.15)
        band(shoulder,x,taper,x*.965,glass,fluid,glass,.29,.49)
        band(taper,x*.965,neck,ring*.89,glass,fluid,glass,.49,.69,fluid,true)
        band(neck,ring*.89,finish,ring,glass,throat,glass,.69,1,throat,true)
      }
      if(pump){
        band(finish,ring,h-.034,ring,cap,top)
        lid(h-.034,ring,1,top)
        band(h-.034,.007,h-.011,.007,metal,top)
        const a=[-.052,h-.016,.008],b=[.014,h-.011,.008],c=[.014,h-.011,-.008],d=[-.052,h-.016,-.008]
        const A=[-.052,h-.006,.008],B=[.014,h,.008],C=[.014,h,-.008],D=[-.052,h-.006,-.008]
        quad(A,B,C,D,glass,top,0,.4);quad(a,b,B,A,glass,top,0,.4);quad(c,d,D,C,glass,top,0,.4)
        quad(d,a,A,D,glass,top,0,.4);quad(b,c,C,B,glass,top,0,.4)
      }else if(type==='sauce'&&i===2){
        band(finish,ring,h-.025,ring,cap,top)
        band(h-.025,ring,h,.006,glass,top,glass,0,.4)
        lid(h,.006,1,top)
      }else{
        band(finish,ring,h,ring,cap,top)
        lid(h,ring,1,top)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  if(type==='bottle'&&!rear){
    // Leave the label seams and every profile station intact. At shelf
    // distance two adjacent sectors share a single span, including the lid.
    const far=[]
    for(const {a,n} of rings){
      for(const start of [a,a+n+2])for(let j=0;j<n;j+=4){
        const b=start+j
        far.push(b,b+4,b+5,b+5,b+1,b)
      }
    }
    const cap=p.length/3-12
    for(let j=4;j<12;j+=2)far.push(cap,cap+j-2,cap+j)
    g.userData.shelfIndex=far
  }
  // Remove diagonal shading seams on low-cost round profiles by welding
  // the split UV edges and balancing each vertical pair. Only the blown
  // shoulder blends between bands. Keep cap and heel edges sharp.
  if(rings.length){
    const normals=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
    function weld(x,y){
      a.fromBufferAttribute(normals,x).add(b.fromBufferAttribute(normals,y)).normalize()
      normals.setXYZ(x,a.x,a.y,a.z);normals.setXYZ(y,a.x,a.y,a.z)
    }
    for(const {a,n,smooth} of rings){
      for(let t=0;t<2;t++){
        weld(a+t,a+2*n+2+t)
        weld(a+n+t,a+n+2+t)
      }
      for(let j=0;j<2*n+4;j+=2){
        weld(a+j,a+j+1)
        if(smooth)weld(a+j,a+j-2*n-3)
      }
    }
  }
  return g
}

// Apply once per cached pose so leaning stock rests on the deepest fold.
function settle(geometry){
  const positions=geometry.attributes.position
  let low=Infinity
  for(let n=0;n<positions.count;n++)low=Math.min(low,positions.getY(n))
  return geometry.translate(0,-low,0)
}
function put(k,key,make,x,y,z,yaw,roll=0,tint=white){
  const {mat,models}=state(k)
  if(!models.has(key))models.set(key,make())
  k.mesh(models.get(key),x,y,z,tint,mat,0,yaw,roll)
}

// Match the facing on the shelf and its held counterpart to the same
// column of the goods plate. Household products have no edible entry.
const drinks=['Mandarin soda','Lemon lime soda','Cherry cola','Root beer','Iced coffee','Mineral water','Seltzer','Grapefruit soda']
const preserves=['Whole tomatoes','Sweet corn','Black beans','Albacore','Dill pickles','Strawberry preserves','Basil pesto','Almond butter']
const products={
  bottle:drinks,can:drinks,tin:preserves,jar:preserves,
  chips:['Sea salt chips','Nacho chips','Barbecue chips','Chile lime chips','Vinegar chips','Sour cream chips','Cheddar chips','Hot chips'],
  bar:['Dark cocoa','Caramel bar','Hazelnut bar','Lemon drops','Peppermints','Almond bar','Cocoa wafer','Energy bar'],
  cereal:['Toasted grains','Oat rings','Cocoa cereal','Berry puffs',null,null,'Maple oats','Rice crisps'],
  carton:['Whole milk','Low fat milk','Orange juice','Apple nectar']
}
function packaged(k,type,i,build){
  const label=products[type]?.[i]
  if(!label||!k.serving){build();return null}
  const kind=type==='carton'?(i<2?'milk':'juice'):
    type==='can'||type==='bottle'?(i===4?'coffee':i===5||i===6?'water':'soda'):
    type==='chips'?'snack':type==='bar'?'candy':type==='cereal'?'cereal':'tin'
  const serving=k.serving(kind,build,label)
  if(serving){serving.stock=type;serving.variant=i}
  return serving
}
export function item(k,type,x,y,z,variant=0,yaw=0,scale=1,damage=false,contact=null){
  return stock(k,type,x,y,z,variant,yaw,scale,damage,false,contact)
}
function stock(k,type,x,y,z,variant,yaw,scale,damage,rear,contact=null){
  if(type==='soda')type='can'
  let i=variant&7
  if(type==='jar'||type==='soap'||type==='box')i|=4
  if(type==='tin'||type==='carton'||type==='sauce')i&=3
  const key=[type,i,scale,damage,rear].join('/')
  return packaged(k,type,i,()=>{
    put(k,key,()=>packageMesh(type,i,sizes[type],damage,rear).scale(scale,scale,scale),
      x,y,z,yaw,0,damage?0xd8c6ac:Math.sin(x*45+z*19+y*9)>.41?0xf4e8d2:white)
    contact?.()
  })
}

export function price(k,x,y,z,i=0,w=.084,h=.038,roll=0){
  const slot=i&15
  put(k,'ticket/'+slot+'/'+w+'/'+h,()=>packageMesh('price',slot,[w,h]),x,y,z,0,roll)
}

// Sequence by door, bottom up. Each letter is a carton, digits are
// different drink labels. Empty slots expose the condenser and price rail.
const coldRows=[
  ['66 64',' 7722','2211 ','0033 ','00555','5  55'],
  ['A  BB','44 66','C CDD','11000','22 33','3 222'],
  ['2  33','77  7','55 55','0   1','C  CD','661 1']
]
export function coolerRow(k,left,y,bay,level,style){
  const r=generator(16953+bay*991+level*781+style*33287)
  const row=coldRows[(bay+style)%3][level]
  let first=true
  for(let n=0;n<5;n++){
    const code=row[n]
    if(code===' ')continue
    const carton=code>='A',i=carton?code.charCodeAt(0)-65:Number(code)
    const can=!carton&&(i===4||i===6)
    const type=carton?'carton':can?'can':'bottle'
    const scale=carton||can?1:[1.01,.96,1.08,1.12,1,1.125,1,.95][i]
    const x=left+.133+n*.118+(r()-.5)*.009
    const z=-.13-.207*r()**3
    const turned=r()<.105?Math.PI:0
    const angle=(r()-.5)*(carton?.18:.82)+turned
    const base=stock(k,type,x,y,z,i,angle,scale,!level&&n===3,z<-.247,
      ()=>k.shadow(x,y+.001,z,.157,.151,.5))
    // A few deep rows left beside the picked-over slots. Nothing crosses
    // the rear bracket, even with the broadest dented PET bottle.
    if(z>-.20&&(bay+level+n*3+style)%5===1){
      stock(k,type,x,y,z-.141,i,-angle*.41,scale,false,true)
    }
    if(can&&r()<.46){
      const upper=stock(k,type,x,y+.131,z,i,r()-.5,1,false,false)
      if(base)base.above=upper
    }
    if(first||row[n-1]!==code&&r()<.61){
      price(k,x,y-.017,-.028,carton?7:can?1:2+i%3,.092,.038,.03*(r()-.5))
      first=false
    }
  }
}
export function chips(k,x,y,z,i){
  const r=state(k).random
  const crushed=(i+Math.round(x*5))%4===1
  const yaw=(r()-.5)*.31
  // Different leans cast uneven shadows across the wire basket.
  const lean=crushed?-.203:-.036-Math.floor(r()*3)*.07
  const key='bag/'+i+'/'+lean
  return packaged(k,'chips',i,()=>{
    put(k,key,()=>settle(packageMesh('chips',i,sizes.chips,crushed)
      .rotateX(lean)),x,y,z,yaw)
    k.shadow(x,y,z,.205,.123,.47)
  })
}
export function impulse(k,x,y,z,i){
  const r=state(k).random
  const type=['bar','can','jar','cereal','tin','bar','can','carton'][i&7]
  const scale={bar:.774,cereal:.60,carton:.69}[type]||1
  const n=type==='bar'?2+Math.floor(r()*3):1
  let below
  for(let j=0;j<n;j++){
    const unit=item(k,type,x,y+j*sizes[type][1]*scale,z,i+j,(r()-.5)*.195,scale,false,
      j?null:()=>k.shadow(x,y,z,.137,.124,.5))
    if(below)below.above=unit
    below=unit
  }
}

// Distinct runs for breakfast, staples, condiments, household and deli.
// A gap runs through consecutive facings as if the last stock was pulled
// forward, while products at the back are left further inside the cabinet.
const aisles=[
  ['carton','cereal','cereal','jar','cereal','box'],
  ['tin','jar','sauce','cereal','carton','tin'],
  ['box','soap','box','soap','box','box'],
  ['carton','can','bottle','carton','cereal','can'],
  ['cereal','tin','jar','sauce','cereal','carton']
]
const tickets={chips:2,cereal:10,box:8,carton:6,tin:0,sauce:3,soap:9,can:0,bottle:1,jar:8}
export function stockShelf(k,w,y,j,back=false){
  const s=state(k)
  if(!j)s.rack++
  // Restocking one shelf must not scramble another shop.
  const r=generator(235199+s.rack*31749+j*301)
  const tall=back&&w>3.7&&k.world(0,0,0).x<0
  const aisle=tall?['carton','cereal','tin','jar','box','tin']:aisles[s.rack%aisles.length]
  const type=aisle[j%aisle.length]
  const [width,height,d]=sizes[type],depth=d||width
  const bound=w*.49-.031,top=y+.0255
  const gap=d?.024:.018
  const count=Math.max(1,Math.floor((bound*2)/(width+gap)))
  const spacing=bound*2/count
  let start=0,i=Math.floor(r()*8)
  const sparse=r()<(tall?.17:back?.36:.18)
  while(start<count){
    const stop=Math.min(count,start+2+Math.floor(r()*(tall?2:4)))
    const scarcity=sparse?.45+r()*.43:tall?.15+r()*.27:back?.23+r()*.36:.08+r()*.25
    const retreat=r()**2*.094
    const tag=tickets[type]+(i&3)
    if(r()<.91)price(k,(start+stop)*.5*spacing-bound,y,.048,tag,.084,.038,(r()-.5)*.066)
    for(let l=start;l<stop;l++){
      if(r()<scarcity){
        // At the tall checkout rack a handful of dry goods survive
        // behind the missing front facings. The last family-size boxes
        // are turned sideways or left facing the wrong way.
        if(back&&w>3.7&&(l+2*j)%3!==0&&(type==='box'||type==='cereal')){
          const turn=l%3===0?Math.PI:Math.sin(l*4)*.17
          stock(k,type,(l+.5)*spacing-bound,top,-.228,i,turn,.97,j===1&&l%4===0,true)
        }
        continue
      }
      const x=(l+.5)*spacing-bound+(r()-.5)*gap*.45
      const z=-.5*depth-retreat-r()**3*.082
      const turn=r()<(sparse?.135:.052)?Math.PI:0
      const yaw=turn+(r()-.5)*(d?.255:1.24)
      const damage=d&&type!=='carton'?r()<(j===0?.36:.097):j===0&&(i+l)%6===1
      const scale=type==='box'?[.86,1.03,.71,.81][i&3]:type==='sauce'?[.84,1.09,.92,.81][i&3]:
        type==='bottle'?[.9,1.05,1.11,.96][i&3]:type==='tin'&&(i&3)===3?.85:1
      const tipped=(type==='tin'||type==='can')&&j<=2&&(l+i+j)%7===1
      const contact=()=>k.shadow(x,top,z,width*1.58,depth*1.57,.5)
      let base
      if(tipped){
        const slot=type==='tin'?i&3:i
        packaged(k,type,slot,()=>{
          put(k,'rolled/'+type+slot,()=>settle(packageMesh(type,slot,sizes[type],true)
            .rotateY(Math.PI).rotateX(Math.PI/2).translate(0,0,-height/2)),
            x,top,Math.max(-.182,z),yaw*.041)
          contact()
        })
      }else base=stock(k,type,x,top,z,i,yaw,scale,damage,z<-.182,contact)
      const rear=z-depth*Math.max(1,scale)-.031
      if(!sparse&&rear-depth*.5>-.281&&r()<(back?.18:.32)){
        const turn=(r()-.5)*.15
        if(!tipped)stock(k,type,x,top,rear,i,turn,scale,false,true)
      }
      if(height<.14&&r()<(sparse?.08:.35)){
        const turn=(r()-.5)*1.62
        if(!tipped){
          const upper=item(k,type,x,top+height*scale,z,i,turn,scale)
          if(base)base.above=upper
        }
      }
    }
    start=stop;i=(i+1+Math.floor(r()*3))%8
  }
}

export function basket(k,x,y,z,filled=true){
  const red=0x98281e,edge=0xb83a28,handle=0x342d26
  k.at(x,y,z,0,()=>{
    k.shadow(0,0,0,.591,.406,.66)
    k.box(0,.007,0,.369,.014,.234,red,'plain')
    for(let s of [-1,1]){
      for(let j=-7;j<=7;j++)k.beam([j*.025,.01,s*.111],[j*.028,.207,s*.134],.011,.011,red,'plain')
      for(let j=-4;j<=4;j++)k.beam([s*.18,.01,j*.025],[s*.203,.207,j*.03],.011,.011,red,'plain')
      for(let [h,w,d,b] of [[.024,.367,.233,.033],[.108,.392,.249,.014],[.204,.423,.279,.033]]){
        k.box(0,h,s*(d-.014)*.5,w,b,.014,h>.2?edge:red,'plain')
        k.box(s*(w-.014)*.5,h,0,.014,b,d,h>.2?edge:red,'plain')
      }
      k.box(0,.227,.126*s,.408,.014,.016,handle,'plain')
      for(let t of [-1,1]){
        k.box(s*.201,.227,t*.07,.017,.014,.121,handle,'plain')
        k.cyl(s*.201,.228,t*.016,.007,.016,0x625b4b,'metal',6)
      }
    }
    if(filled){
      item(k,'cereal',-.078,.014,-.063,2,-.12)
      item(k,'tin',-.111,.014,.045,0,.35)
      item(k,'carton',.109,.014,-.054,3,.14)
      item(k,'sauce',.03,.014,.054,2,.18)
      item(k,'jar',.124,.014,.057,6,-.26)
    }
  })
}
