import * as T from 'three'
import {ceramic} from './ceramic.js'
import {glazingBank} from './glazing.js'
import {pantry} from './pantry.js'
import {partition} from './visibility.js'
import {roomSheets} from './flat-light.js'
import {crevices} from './crevices.js'
import {trimInsets} from './insets.js'
import {reliefKey} from './relief.js'
import {doorHardware} from './handle.js'
const Y=new T.Vector3(0,1,0),white=0xffffff
function sheet(w,h,paint,fixed=false) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  // Retire each immutable canvas and its drawing commands before the
  // next plate. Compositing sources stay drawable until their last use.
  const ctx=c.getContext('2d',fixed?{willReadFrequently:true}:undefined)
  paint(ctx,w,h)
  let m
  if(fixed){
    const pixels=ctx.getImageData(0,0,w,h)?.data
    if(pixels?.byteLength===w*h*4){
      const rgba=new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength)
      const stride=4*w,row=new Uint8Array(stride)
      // DataTexture has bottom-up rows. Flip in place with one row of
      // scratch so there is never another full-size flipped copy.
      for(let a=0,b=rgba.length-stride;a<b;a+=stride,b-=stride){
        row.set(rgba.subarray(a,a+stride))
        rgba.copyWithin(a,b,b+stride)
        rgba.set(row,b)
      }
      c.width=c.height=1
      m=new T.DataTexture(rgba,w,h)
      m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
      m.generateMipmaps=true;m.needsUpdate=true
    }
  }
  m??=new T.CanvasTexture(c)
  m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
  return m
}
function canvas(w,h,paint,opts={},fixed=false){
  return new T.MeshStandardMaterial({map:sheet(w,h,paint,fixed),roughness:.8,...opts})
}
function library(loader) {
  const cache={}
  function tex(n,srgb=false){
    if(!cache[n]){
      let t=cache[n]=loader.load('assets/'+n+'.webp')
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6
      if(srgb)t.colorSpace=T.SRGBColorSpace
    }
    return cache[n]
  }
  const standard=opts=>new T.MeshStandardMaterial({roughness:.83,...opts})
  function pbr(n,color,metalness=0,normal=.85,roughness=1){
    const m=standard({map:tex(n,true),normalMap:tex(n+'_n'),color,metalness,roughness,normalScale:new T.Vector2(normal,normal)})
    // The R, G and B channels hold cavity occlusion, roughness and metal.
    // Sample all three together in the lighting pass.
    m.roughnessMap=tex(n+'_r')
    // Only oxide, worn enamel and the carting steel need the metal mask.
    // Store the other cavity/roughness pairs as RG8 at full resolution.
    if(n!=='rusty_metal_04'&&n!=='worn_enamel'&&n!=='carting')m.roughnessMap.format=T.RGFormat
    m.defines={...m.defines,STREET_PACK:1}
    if(n==='rusty_metal_04')m.defines.OXIDE=1
    if(n==='worn_enamel')m.defines.TT_ENAMEL=1
    return m
  }
  let leaf=canvas(256,256,c=>{
    let seed=53
    const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    c.translate(128,235)
    function vein(x,y,w,X,Y,color){
      c.lineWidth=w;c.strokeStyle=color;c.beginPath()
      c.moveTo(x,y);c.quadraticCurveTo((x+X)*.5-2,(y+Y)*.5+3,X,Y);c.stroke()
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.beginPath();c.moveTo(0,-17)
      c.bezierCurveTo(15,-33,58,-4,95,-47)
      c.bezierCurveTo(65,-46,74,-76,120,-135)
      c.bezierCurveTo(52,-99,38,-119,0,-228)
      const shade=c.createLinearGradient(0,-76,94,-122)
      shade.addColorStop(0,side===1?'#769143':'#637933')
      shade.addColorStop(.54,side===1?'#718538':'#859443')
      shade.addColorStop(1,'#aca858')
      c.fillStyle=shade;c.fill();c.clip()
      for(let i=0;i<2800;i++){
        c.fillStyle=i%4?'rgba(44,51,21,.14)':'rgba(239,216,128,.17)'
        c.fillRect(roll()*137,-roll()*225,1+roll()*3,1+roll()*6)
      }
      for(let [x,y] of [[94,-47],[120,-135],[64,-150],[18,-203]]){
        vein(0,-21,2.4,x,y,'#bbbc6b')
        for(let j=0;j<6;j++){
          let t=.26+.122*j
          vein(x*t,y*t-21*(1-t),1.1,x*t+16,y*t-33,'#d0d08d83')
        }
      }
      c.restore()
    }
    vein(0,18,4,0,-203,'#bcbd6c')
  },{alphaTest:.38,side:T.DoubleSide,roughness:.57})
  // Warm neutral reflectance keeps the painted vertex colours at the
  // same exposure across the district. Gloss and wear are in the ORM.
  const metal=pbr('worn_enamel',new T.Color(.96,.97,.93),.34,.9)
  const cloth=pbr('cotton_duck',new T.Color(1.83,1.86,1.96),0,.73)
  cloth.defines.TT_FABRIC=1
  const glass=standard({color:0x3b5261,roughness:.17,metalness:.24})
  glass.defines.TT_SILVER=1
  const walnut=pbr('flatwood',new T.Color(1.2,1.22,1.25),0,.92)
  walnut.defines.TT_GRAIN=1
  const plaster=pbr('flatwalls',white)
  plaster.defines.TT_PLASTER=1
  const brassware=pbr('worn_enamel',new T.Color(1.19,1.18,1.14),.56,.34,.6)
  delete brassware.defines.TT_ENAMEL
  const linen=cloth
  const pile=standard({map:tex('hall-pile',true),roughness:.95,side:T.DoubleSide,
    normalMap:cloth.normalMap,normalScale:new T.Vector2(.63,.63)})
  pile.map.wrapS=pile.map.wrapT=T.ClampToEdgeWrapping
  pile.map.anisotropy=4
  // Tinted sheet steel and zinc share the oxide field, normal and metal
  // mask. The same coil stock is used in the dive layer and on the walks.
  const haul=pbr('carting',white,.24,.89),galvanized=pbr('carting',0xb7b4ae,.59,.61,.83)
  const tire=pbr('retread',white,0,.82),film=pbr('polyfilm',white,0,.81)
  const saddle=pbr('hide',white,0,1.12,.68),pulp=pbr('hide',white,0,.38,1.17)
  for(const m of [haul,galvanized])m.defines.TT_CARTING=1
  film.defines.TT_POLY=1
  const wharf=standard({map:tex('wharf',true),roughness:.73})
  wharf.map.wrapS=wharf.map.wrapT=T.ClampToEdgeWrapping
  for(const m of [haul,galvanized,film,saddle,pulp,tire,wharf])m.defines.TT_WHARF=1
  return {plain:standard({}),metal,glass,leaf,walnut,plaster,brassware,linen,pile,
    haul,galvanized,saddle,tire,pulp,film,wharf,
    brick:pbr('brick_wall_006',0xebb69f),brick2:pbr('red_bricks_04',0xf4dac7),
    timber:pbr('wood_planks_grey',0xffeacf),wood:pbr('rough_wood',0xffede1,0,1.15,.93),
    iron:pbr('rusty_metal_04',0xa3a59c,.35),concrete:pbr('concrete_wall_007',white),roof:pbr('tarred_gravel',white),
    rope:standard({color:0xba9b68}),cloth,
    tile:ceramic(loader)
  }
}
const units={brick:3.25,brick2:3.25,concrete:3.5,wood:2.65,timber:2.8,roof:2,cloth:.47,iron:1.8,metal:.69,tile:2.44,
  walnut:1.85,plaster:3.88,brassware:.89,linen:.64,haul:1.2,galvanized:.7,saddle:.21,pulp:.39}
// Pack in GPU layout as each instance is transformed. A block may contain
// thousands of fittings. Avoid retaining double-precision copies of every
// attribute until the end of the district pass.
// Scratch arrays belong exclusively to their builder. Transfer on growth
// and trim so large old backing stores expire now, even between collections.
// Use ordinary copying on WebViews without transferable ArrayBuffers.
function sizeArray(Type,old,length){
  if(!old)return new Type(length)
  if(length===old.length)return old
  if(old.buffer.transferToFixedLength)
    return new Type(old.buffer.transferToFixedLength(length*Type.BYTES_PER_ELEMENT))
  if(length<old.length)return old.slice(0,length)
  const result=new Type(length)
  result.set(old)
  return result
}
// All building stages can remain open together. Limit spare capacity on
// big batches and promote only the handful that outgrow 16-bit indices.
function grow(n){return n<4096?2*n:n+Math.ceil(n/3)}
function release(array){array?.buffer.transferToFixedLength?.(0)}
function reserve(b,vertices,elements){
  if(b.capacity<vertices){
    const size=b.capacity=Math.max(vertices,grow(b.capacity),96)
    b.p=sizeArray(Float32Array,b.p,3*size)
    if(b.normalMax)b.n=sizeArray(b.normalMax===127?Int8Array:Int16Array,b.n,3*size)
    if(b.textured)b.u=sizeArray(Float32Array,b.u,2*size)
    b.c=sizeArray(Uint16Array,b.c,3*size)
    if(b.radius)b.rim=sizeArray(Int8Array,b.rim,2*size)
  }
  const count=b.i.length
  if(vertices>=65536&&b.i instanceof Uint16Array){
    const wide=new Uint32Array(elements>count?Math.max(elements,grow(count)):count)
    wide.set(b.i.subarray(0,b.count))
    release(b.i)
    b.i=wide
  }else if(elements>count)b.i=sizeArray(b.i.constructor,b.i,Math.max(elements,grow(count),144))
}
// Index each flat end from its perimeter. This preserves the circular
// silhouette, hard rim and planar UVs with four fewer triangles per tube.
function cylinder(ratio,sides){
  const body=new T.CylinderGeometry(ratio,1,1,sides,1,true)
  const {position,normal,uv}=body.attributes
  const p=Array.from(position.array),n=Array.from(normal.array),st=Array.from(uv.array)
  const index=Array.from(body.index.array)
  for(const sign of [1,-1]){
    if(sign===1&&ratio===0)continue
    const first=p.length/3,start=sign>0?0:sides+1
    for(let i=0;i<sides;i++){
      const t=i*2*Math.PI/sides
      p.push(position.getX(start+i),sign*.5,position.getZ(start+i))
      n.push(0,sign,0)
      st.push(.5+.5*Math.cos(t),.5+.5*sign*Math.sin(t))
      if(i>1)index.push(first,first+i-(sign>0?1:0),first+i-(sign<0?1:0))
    }
  }
  body.clearGroups()
  body.setAttribute('position',new T.Float32BufferAttribute(p,3))
  body.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  body.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  body.setIndex(index)
  return body
}
export function createKit(scene,loader=new T.TextureLoader(),prints,survey){
  function paint(w,h,draw,opts){
    const material=canvas(w,h,draw,opts,!!prints||w*h>=1048576)
    if(prints&&material.map.isDataTexture){
      material.map.userData.printSheet=true
      prints.push(material.map)
    }
    return material
  }
  let seed=154186,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(rand()*a.length)]
  const mats=library(loader),lit=new Map(),cache=new Map()
  // Radius of the exposed arris in metres. Cap it at the thickness of
  // the stock. Cut stone and salvaged timber have softer edges than steel.
  const rounds=new Map([[mats.metal,.0031],[mats.iron,.004],[mats.wood,.007],
    [mats.haul,.003],[mats.galvanized,.002],[mats.saddle,.005],[mats.pulp,.003],
    [mats.timber,.006],[mats.concrete,.012],[mats.cloth,.018],
    [mats.walnut,.0055],[mats.plaster,.009],[mats.brassware,.003]])
  function rimSpan(span,radius){
    return Math.min(127,Math.max(1,Math.round(8*Math.log2(span/radius))))
  }
  const dynamic=[],lights=[],halos=[],doors=[],ladders=[],floors=[],walls=[],ramps=[]
  const tick=fn=>dynamic.push(fn)
  const provisions=pantry()
  let batches=new Map()
  const partitions=[],sections=[],stages=new Map()
  let frame=new T.Matrix4(),angle=0
  function at(x,y,z,yaw,fn){
    const old=frame,oa=angle
    angle+=yaw
    frame=frame.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    fn();frame=old;angle=oa
  }
  function world(x,y,z){return new T.Vector3(x,y,z).applyMatrix4(frame)}
  // Draw steady bulbs in one batch per section. Their different colour
  // temperatures live in the existing 16-bit linear vertex attribute.
  // Leave mains, animated cables and individually keyed flat fittings alone.
  const steady=new T.MeshBasicMaterial({color:new T.Color(5,5,5)})
  steady.userData.emitter=true
  function glow(color,intensity=1){
    let key=color+':'+intensity
    if(!lit.has(key)){
      const m=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)})
      m.userData.emitter=true
      m.userData.steady=intensity<=5
      lit.set(key,m)
    }
    return lit.get(key)
  }
  // Small fittings with no gameplay, audio or probe-bake dependency.
  const accents=[]
  function spill(x,y,z,color,intensity,distance,control){
    accents.push({pos:world(x,y,z),color,intensity,distance,control})
  }
  function light(x,y,z,color,intensity,distance){lights.push({pos:world(x,y,z),color,intensity,distance})}
  function halo(x,y,z,radius=.35,strength=.34,sway=false){
    halos.push(...world(x,y,z).toArray(),radius,strength,sway?1:0)
  }
  const audioShelters=[]
  function shelter(x,y,z,w,d){audioShelters.push(area(x,y,z,w,d))}
  function area(x,y,z,w,d){
    const p=world(x,y,z),a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
    return {x:p.x,y:p.y,z:p.z,dx:(w*a+d*b)/2,dz:(w*b+d*a)/2}
  }
  function wall(x,y,z,w,h,d){
    let obj={...area(x,y,z,w,d),dy:h/2}
    walls.push(obj);return obj
  }
  function floor(x,y,z,w,d,type='wood'){
    const obj={...area(x,y,z,w,d),type}
    floors.push(obj);return obj
  }
  function ladder(x,y,z,a,b,c){ladders.push({a:world(x,y,z),b:world(a,b,c)})}
  function ramp(x,y,z,a,b,c,width,type='metal'){
    const start=world(x,y,z),end=world(a,b,c),dir=end.clone().sub(start);dir.y=0
    const len=dir.length();dir.normalize()
    ramps.push({start,end,dir,len,width,type})
  }
  const unitBox=new T.BoxGeometry(),unitPlane=new T.PlaneGeometry(),v=new T.Vector3(),n=new T.Matrix3(),mt=new T.Matrix4(),col=new T.Color(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3()
  const matFor=m=>typeof m==='string'?mats[m]||mats.plain:m?.isMaterial?m:mats.plain
  function add(g,x,y,z,w,h,d,color,mat,rx,ry,rz,mode){
    const paint=matFor(mat)
    const material=paint.userData.steady&&!section?.flat?steady:paint
    material.vertexColors=true
    if(!batches.has(material))batches.set(material,{
      capacity:0,vertices:0,count:0,i:new Uint16Array(0),ends:[],radius:rounds.get(material),
      textured:material!==mats.plain&&material!==mats.glass&&material!==mats.rope,
      // Keep full normals on skyline glass and custom shaders that
      // use the length or orientation to select an entire elevation.
      normalMax:material.isMeshBasicMaterial?0:material.isMeshStandardMaterial&&section?.name!=='Manhattan'?127:32767
    })
    const b=batches.get(material)
    if(rx?.isQuaternion)q.copy(rx)
    else q.setFromEuler(e.set(rx||0,ry||0,rz||0))
    mt.compose(v.set(x,y,z),q,s.set(w,h,d)).premultiply(frame)
    n.getNormalMatrix(mt);col.set(color??white)
    if(material===steady)col.multiply(paint.color).multiplyScalar(.2)
    const a=g.attributes
    if(!a.normal)g.computeVertexNormals()
    const base=b.vertices,N=a.position.count
    b.vertices+=N
    reserve(b,b.vertices,b.count+(g.index?g.index.count:N))
    const {p:pos,n:normal,c:colorData,u:uv}=b
    let j=3*base,r=2*base
    const R=col.r*65535,G=col.g*65535,B=col.b*65535
    const alongU=mat==='walnut'
    let scale=units[mat],grain=mat==='timber'||mat==='wood'||alongU
    const centre=mt.elements
    let offx=grain?(centre[12]*8.77+centre[13]*4.19+centre[14]*1.35)%1:0
    let offy=grain?(centre[12]+centre[13]*4.3+centre[14]*3.13)%1:0
    if(mat==='concrete'||mat==='iron'||mat==='plaster'){
      offx=(centre[12]*.317+centre[13]*1.29+centre[14]*.56)%1
      offy=(centre[12]*.125+centre[13]*.55+centre[14]*1.07)%1
    }
    // Give each bolt, frame and fabric panel a different part of the
    // finish. Derive phase from the transformed centre, including floors
    // and rotated blocks that share the same local coordinates.
    let spanU=w,spanV=h,top=w
    if(mat==='metal'||mat==='cloth'||mat==='linen'||mat==='brassware'||
       mat==='haul'||mat==='galvanized'||mat==='saddle'||mat==='pulp'){
      const p=mt.elements
      offx=Math.abs((p[12]*1.784+p[13]*2.727+p[14]*.316)%1)
      offy=Math.abs((p[12]*.537-p[13]*1.271+p[14]*2.881)%1)
      // Preserve authored UVs on tailored fabric and extruded panels.
      // Round hardware uses arc length and the actual cap diameters.
      if(mode===3){
        top=w*g.parameters.radiusTop
        spanU=Math.PI*(w+top)
        if(top!==w)spanV=Math.sqrt(h*h+(top-w)*(top-w))
      }else if(g.type==='TorusGeometry'){
        mode=4
        spanU=g.parameters.arc*g.parameters.radius
        spanV=2*Math.PI*g.parameters.tube
      }else if(mode===4){
        spanU=Math.PI*(w+d)
        spanV=Math.PI*(w+2*h+d)*.25
      }
    }else if(mode===3)spanU=w*2*Math.PI
    // Two signed bytes per vertex encode the four edge distances of
    // a rectangular face. Custom UV islands and open planes stay intact.
    if(b.rim&&mode===1&&Math.min(w,h,d)>.004){
      const radius=Math.min(b.radius,.23*Math.min(w,h,d))
      const sw=rimSpan(w,radius),sh=rimSpan(h,radius),sd=rimSpan(d,radius)
      for(let i=0;i<24;i++){
        const a=i<8?sd:sw,bh=i>=8&&i<16?sd:sh
        const u=(i&1)?a:-a,t=(i&2)?-bh:bh
        const swap=grain&&(alongU?(i<8?d:w)<(i>=8&&i<16?d:h):(i<8?d:w)>(i>=8&&i<16?d:h))
        b.rim[r+i*2]=swap?t:u
        b.rim[r+i*2+1]=swap?u:t
      }
    }
    for(let i=0;i<N;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(mt)
      pos[j]=v.x;pos[j+1]=v.y;pos[j+2]=v.z
      if(normal){
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(n)
        // Signed normalized bytes reproduce axial building faces exactly.
        // PBR shaders renormalize interpolated normals before adding relief.
        normal[j]=Math.round(v.x*b.normalMax);normal[j+1]=Math.round(v.y*b.normalMax);normal[j+2]=Math.round(v.z*b.normalMax)
      }
      colorData[j]=Math.round(Math.min(65535,a.color?R*a.color.getX(i):R))
      colorData[j+1]=Math.round(Math.min(65535,a.color?G*a.color.getY(i):G))
      colorData[j+2]=Math.round(Math.min(65535,a.color?B*a.color.getZ(i):B))
      j+=3
      if(!uv)continue
      let u=a.uv?a.uv.getX(i):0,t=a.uv?a.uv.getY(i):0
      if(scale&&mode){
        let su=mode===1&&i<8?d:spanU,sv=mode===1&&i>=8&&i<16?d:spanV
        if(mode===3&&Math.abs(a.normal.getY(i))===1)su=sv=2*(a.normal.getY(i)>0?top:w)
        if(grain&&(alongU?su<sv:su>sv)){let tmp=t;t=u*su/scale;u=tmp*sv/scale}
        else {u*=su/scale;t*=sv/scale}
        u+=offx;t+=offy
      }
      uv[r++]=u;uv[r++]=t
    }
    if(g.index){let a=g.index.array;for(let j=0;j<a.length;j++)b.i[b.count++]=base+a[j]}
    else for(let j=0;j<N;j++)b.i[b.count++]=base+j
    if(g.userData.shelfIndex){
      // Keep shelf LODs separate until the enclosed-face bake has packed
      // the high-detail vertices. Never edit the shared source mesh.
      b.shelf??=new Map()
      // Join each pan's UV islands. Toppings keep a shorter visibility range.
      const tray=g.userData.tray?g.userData.tray+centre[12]+','+centre[13]+','+centre[14]:null
      b.shelf.set(b.ends.length,{base,tri:g.userData.shelfIndex,tray})
    }
    if(g.userData.farIndex){
      b.simple??=new Map()
      b.simple.set(b.ends.length,{base,tri:g.userData.farIndex})
    }
    if(survey)survey.part(b,mode,mt,g)
    b.ends.push(b.count,b.vertices*3)
    provisions.part(b)
    if(section?.flat&&(mode===1||mode===2||N===4)){
      const quads=b.quads??=[]
      for(let i=base;i<base+N;i+=4)quads.push(i)
    }
    if(b.vertices>93333)flush(material)
  }
  function mesh(g,x,y,z,c,m,rx,ry,rz){add(g,x,y,z,1,1,1,c,m,rx,ry,rz,0)}
  function box(x,y,z,w,h,d,c,m,rx,ry,rz){
    add(unitBox,x,y,z,w,h,d,c,m,rx,ry,rz,1)
    // Preserve the actual slabs, off-axis canopy, door jambs and large
    // interior forms beyond the furnishing range. One draw per building.
    if(!section?.silhouette||w*h+w*d+h*d<.21||matFor(m).transparent)return
    const street=Math.abs(mt.elements[12])<10.46
    if(!street&&Math.max(w,h,d)<3.1)return
    const near=batches
    batches=section.silhouette.pending
    const tint=m==='brick'||m==='brick2'?0x884e38:c??white
    add(unitBox,x,y,z,w,h,d,tint,mats.plain,rx,ry,rz,1)
    const b=batches.get(mats.plain)
    const shade=street?(m==='cloth'?.84:.61):.24
    for(let i=(b.vertices-24)*3;i<b.vertices*3;i++)b.c[i]*=shade
    batches=near
  }
  function plane(x,y,z,w,h,c,m,rx,ry,rz){add(unitPlane,x,y,z,w,h,1,c,m,rx,ry,rz,2)}
  function cached(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
  function ball(x,y,z,w,h,d,c,m,segments=8){
    const g=cached('s'+segments,()=>new T.SphereGeometry(1,segments,Math.max(4,Math.round(segments*.6))))
    add(g,x,y,z,w,h,d,c,m,0,0,0,m==='metal'||m==='cloth'?4:0)
  }
  function cyl(x,y,z,r,h,c,m,segments=8,rx,ry,rz,top=r){
    const ratio=+(top/(r||1)).toFixed(4)
    add(cached(segments+'c'+ratio,()=>cylinder(ratio,segments)),x,y,z,r,h,r,c,m,rx,ry,rz,3)
  }
  const line=new T.Vector3(),orient=new T.Quaternion()
  function link(a,b,width,depth,c,m,segments){
    const l=line.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).length()
    if(l<.00001)return
    orient.setFromUnitVectors(Y,line.normalize())
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2
    if(segments)cyl(x,y,z,width,l,c,m,segments,orient)
    else box(x,y,z,width,l,depth,c,m,orient)
  }
  function rod(a,b,r,c,m,seg=6){link(a,b,r,0,c,m,seg)}
  function beam(a,b,w,d,c,m){link(a,b,w,d,c,m,0)}
  const sh=sheet(64,64,c=>{let f=c.createRadialGradient(32,32,1,32,32,32);f.addColorStop(0,'black');f.addColorStop(.55,'#080300aa');f.addColorStop(1,'transparent');c.fillStyle=f;c.fillRect(0,0,64,64)})
  function shadow(x,y,z,w,d,opacity=.5){
    const a=Math.round(opacity*6)/6
    plane(x,y+.002,z,w,d,white,cached('sh'+a,()=>new T.MeshBasicMaterial({map:sh,transparent:true,depthWrite:false,opacity:a})), -Math.PI/2)
  }
  function door(x,y,z,w,h,mat='wood',open=false){
    const root=new T.Group();root.position.copy(world(x,y,z));scene.add(root)
    const glass=mat==='store',border=glass?.074:.094,metal=new T.MeshStandardMaterial({color:glass?0x635848:0x443125,roughness:.56,metalness:.34})
    function part(m,x,y,z,w,h,d){
      const a=new T.Mesh(new T.BoxGeometry(w,h,d),m)
      a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;root.add(a)
    }
    for(let X of [border/2,w-border/2])part(metal,X,h/2,0,border,h,.066)
    for(let Y of [.09,h-.06])part(metal,w/2,Y,0,w,Y<1?.18:.12,.064)
    if(glass){
      part(new T.MeshStandardMaterial({transparent:true,color:0x96aeb1,opacity:.21,depthWrite:false,metalness:.1,roughness:.14}),w/2,h/2,0,w-border*2,h-.15,.018)
      part(metal,w/2,1.1,0,w,.081,.067)
    }else{
      part(matFor(mat).clone(),w/2,h/2,0,w-.1,h-.1,.046)
      for(let y of [.56,h-.67])part(metal,w/2,y,0,w*.7,.7,.058)
    }
    const handle=doorHardware(root,w,h,glass,mats.brassware)
    root.rotation.y=angle+(open?Math.PI/2:0)
    doors.push({root,angle,w,h,t:open?1:0,goal:open?1:0,glass,handle})
  }
  let section=null
  function flush(m){
    const b=batches.get(m);batches.delete(m)
    const g=new T.BufferGeometry()
    if(!section?.flat&&section&&m.isMeshStandardMaterial&&!m.transparent&&!m.alphaTest){
      if(survey)survey.batch(section,b,m)
      else trimInsets(b)
    }
    const len=3*b.vertices
    // Static contact shading follows the mesh, independent of render
    // resolution and view direction. Fold it into the linear pigments
    // before compression, with no extra vertex attributes or GPU reads.
    if(b.vertices>=16&&m.isMeshStandardMaterial&&!m.transparent&&!m.alphaTest){
      const bake=crevices[reliefKey(b.p.subarray(0,len))]
      if(bake?.length===4*Math.ceil(b.vertices/6)){
        const bytes=atob(bake)
        for(let i=0,j=0;i<b.vertices;i++,j+=3){
          const d=((bytes.charCodeAt(i>>1)>>((i&1)*4))&15)/15
          const occlusion=1-.61*d
          b.c[j]*=occlusion
          b.c[j+1]*=occlusion-.033*d
          b.c[j+2]*=occlusion-.06*d
        }
      }
    }
    g.setAttribute('position',new T.BufferAttribute(sizeArray(b.p.constructor,b.p,len),3))
    if(!m.isMeshBasicMaterial)g.setAttribute('normal',new T.BufferAttribute(sizeArray(b.n.constructor,b.n,len),3,true))
    // Store unit-square atlas coordinates losslessly at texel scale. Tiled
    // and encoded deck UVs retain their full floating-point range.
    // Bare stock, simple glass and rope sample no UV channels. Skip
    // those uploads while retaining custom material and lightmap inputs.
    if(b.u&&(!m.isMeshBasicMaterial||m.map||m.alphaMap)){
      const uv=b.u.subarray(0,b.vertices*2)
      let unit=true
      for(let i=0;i<uv.length;i++)if(uv[i]<0||uv[i]>1){unit=false;break}
      if(unit){
        const packed=new Uint16Array(uv.length)
        for(let i=0;i<uv.length;i++)packed[i]=Math.round(65535*uv[i])
        release(b.u)
        g.setAttribute('uv',new T.BufferAttribute(packed,2,true))
      }else g.setAttribute('uv',new T.BufferAttribute(sizeArray(Float32Array,b.u,uv.length),2))
    }else release(b.u)
    if(b.rim){
      // Square-root companding leaves extra precision in the dark
      // pigments. These two attributes together cost less than RGB16.
      const tint=new Uint8Array(len)
      for(let i=0;i<len;i++)tint[i]=Math.round(Math.sqrt(b.c[i]*(255/257)))
      release(b.c)
      g.setAttribute('color',new T.BufferAttribute(tint,3,true))
      g.setAttribute('rimSpan',new T.BufferAttribute(sizeArray(b.rim.constructor,b.rim,b.vertices*2),2))
    }else g.setAttribute('color',new T.BufferAttribute(sizeArray(b.c.constructor,b.c,len),3,true))
    g.setIndex(new T.BufferAttribute(sizeArray(b.i.constructor,b.i,b.count),1))
    // Packed channels have new owners. Discard wider builder inputs.
    b.p=b.n=b.u=b.c=b.i=b.rim=null
    g.computeBoundingBox()
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
    const a=new T.Mesh(g,m)
    a.castShadow=!m.transparent&&!m.isMeshBasicMaterial;a.receiveShadow=!m.isMeshBasicMaterial
    a.matrixAutoUpdate=false
    // Block near pixels before shading the opposite bank and the skyline.
    // Leave transparent glass, spray and the water surface in depth order.
    if(!m.transparent){
      if(section?.name==='Manhattan')a.renderOrder=8
      else if(section?.name==='Shallows')a.renderOrder=5
      // Let wrecks and curb faces fill depth before shading the street
      // bed. Retain all submerged triangles, even across a water entry.
      else if(section?.name==='Submerged pavement')a.renderOrder=4
      else if(section?.name.startsWith('Inside ')){
        // Draw stock and fixtures before the floor and room shell so
        // early depth rejection removes the hidden material work.
        const substrate=m===mats.concrete||m===mats.brick||m===mats.brick2||m===mats.plain
        a.renderOrder=substrate?-1:m===mats.tile?-2:-3
      }else if(section?.name==='Walks'||section?.name==='House masonry'||section?.name==='Refuge face')a.renderOrder=-2
      else if(/^(Gallery |Refuge )/.test(section?.name))a.renderOrder=-3
    }
    ;(section||scene).add(a)
    if(section?.flat)section.flat.add(a,b.quads)
    const bins=section?.name.startsWith('Distant ')?null:partition(a,b)
    provisions.packed(b,a,bins)
    if(bins)partitions.push(bins)
  }
  // Partition static geometry into city blocks. Builders can revisit a block
  // as rooms are populated without splitting every material into another draw.
  function stage(label,distance=Infinity,residence=null){
    if(!stages.has(label)){
      const group=new T.Group()
      group.name=label;group.userData.range=distance
      if(residence)group.flat=roomSheets(residence,mats,loader)
      group.userData.submerged=label.startsWith('Submerged ')
      if(label.startsWith('Inside ')){
        const far=group.silhouette=new T.Group()
        far.name='Distant '+label.slice(7)
        far.visible=false;far.pending=new Map()
        group.releaseIndex=0
        scene.add(far)
      }
      stages.set(label,{group,acc:new Map()});scene.add(group)
    }
    const current=stages.get(label)
    section=current.group;batches=current.acc
  }
  function batch(label='',distance=Infinity){
    if(stages.size){
      for(let {group,acc} of stages.values()){
        batches=acc;section=group
        for(let m of batches.keys())flush(m)
        group.flat?.seal()
        section.userData.bounds=new T.Box3().setFromObject(section)
        sections.push(section)
        if(group.silhouette){
          section=group.silhouette;batches=section.pending
          for(const m of batches.keys())flush(m)
          section.pending=null
        }
      }
      section=null;stages.clear();batches=new Map()
    }
    for(let m of batches.keys())flush(m)
    if(section?.children.length){
      section.userData.bounds=new T.Box3().setFromObject(section)
      sections.push(section)
    }
    section=new T.Group();section.name=label;section.userData.range=distance;scene.add(section)
  }
  return {stock:provisions.stock,serving:provisions.serving,bedding:provisions.bedding,scene,loader,shelter,audioShelters,halos,halo,glazing:glazingBank(loader),rand,pick,at,world,yaw:()=>angle,box,plane,rod,beam,cyl,ball,mesh,shadow,glow,canvas:paint,composite:canvas,light,wall,floor,ladder,ramp,door,tick,doors,ladders,floors,walls,ramps,dynamic,batch,stage,sections,partitions,lights,accents,spill,mats}
}
