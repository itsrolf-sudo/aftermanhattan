import * as T from 'three'

// Keep the culling frustum in step with the planar capture at every tier.
export const mirrorInset=[.79,.835,.866]
// Update after 16 cm of translation. Every test below expands the eye by
// this same amount, with extra clearance for small animated displacements.
const travel=.16,turnCos=.999945,turnSin=Math.sin(2*Math.acos(turnCos)),zoom=.46

// Static, already transformed world triangles. Within a spatial group keep
// six axial orientations and eight horizontal wedges in contiguous runs.
// Winding, not interpolated vertex normals, determines side. The complete
// pair of 15-bit masks plus a shadow flag fit in a single integer.
const MASK=0x7fff,SHIFT=15,SHADOW=1<<30
function sideOf(p,a,b,c){
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
  const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
  if(ux===0&&vx===0)return uy*vz-uz*vy>0?1:2
  if(uy===0&&vy===0)return uz*vx-ux*vz>0?3:4
  if(uz===0&&vz===0)return ux*vy-uy*vx>0?5:6
  // Cylinder sides and angled brackets. Ignore strongly sloped faces,
  // as a vertical camera shift can quickly bring them into view.
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  const ax=Math.abs(x),az=Math.abs(z)
  if(Math.abs(y)>.32*Math.max(ax,az))return 0
  return 7+(x<0?4:0)+(z<0?2:0)+(ax<az?1:0)
}
// A single material cell can include both sides of the street corner
// or a full bank of rails. Give dense runs a second, much cheaper test
// without changing the original LOD, caster membership or draw order.
// Store the bounds in one flat table, not per-triangle objects.
// Consecutive face runs share one element array and a compact directory
// [start, mask, start, mask, ..., end]. A cell only keeps its two directory
// offsets. Diagnostics can still request the original individual views,
// without retaining a TypedArray object per run throughout gameplay.
class Cell {
  #directory
  constructor(directory,x0,y0,z0,x1,y1,z1,inside,limitDistance){
    this.#directory=directory
    this.x0=x0;this.y0=y0;this.z0=z0
    this.x1=x1;this.y1=y1;this.z1=z1
    this.inside=inside;this.limitDistance=limitDistance
    this.state=-1
    this.mask=this.first=this.last=this.offset=this.end=0
    this.simple=this.coarse=this.sunFar=this.sunBits=undefined
    // Initialise as double fields. Each selector reads these four
    // values before deciding whether it needs any other cell data.
    this.x=this.y=this.z=this.r=NaN
  }
  get runs(){
    const {starts,elements}=this.#directory,views=[]
    for(let i=this.first;i<this.last;i+=2)
      views.push(starts[i+1],elements.subarray(starts[i],starts[i+2]))
    return views
  }
}
// Sloping, rigid faces such as the curved shoulders of a can used to
// bypass the axial tests. Within the original non-axial run distinguish
// the sign of each coefficient and its dominant axis. The test uses the
// whole run's box and the maximum possible dot product in that sector.
// No per-vertex work while moving, no change to the caster set.
// The high six bits of the flag carry the sector. This stays within
// the 24 exact integer bits of Float32 and preserves the nine-word row.
const stride=9
function sectorOf(p,a,b,c){
  const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
  const r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2]
  const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r
  const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z)
  const axis=ay>=ax&&ay>=az?1:az>ax?2:0
  // Each nondominant coefficient has magnitude in [0,1]. For
  // corner-facing normals both are at least half the dominant one.
  const corner=Math.min(ax,ay,az)*2>=Math.max(ax,ay,az)
  return 1+axis*8+(x<0?1:0)+(y<0?2:0)+(z<0?4:0)+(corner?24:0)
}
function frontSector(c,e,y,code){
  const bits=code-1
  const x=(bits&1?c.x1-e.x:e.x-c.x0)+.31
  const v=(bits&2?c.y1-y:y-c.y0)+.33
  const z=(bits&4?c.z1-e.z:e.z-c.z0)+.31
  const corner=bits>=24,axis=(corner?bits-24:bits)>>3
  const floor=corner?.5:0
  return (axis===0?x:Math.max(floor*x,x))+
         (axis===1?v:Math.max(floor*v,v))+
         (axis===2?z:Math.max(floor*z,z))>=0
}
const sectors=Array.from({length:49},()=>[])
// Build with typed storage. A large facade used to allocate a growing
// array of boxed coordinates, then a second copy for the final table.
class RunTable {
  constructor(){this.words=new Float32Array(0);this.length=0}
  push(a,b,c,d,e,f,mask,start,stop){
    const n=this.length
    let t=this.words
    if(n===t.length){
      const capacity=n?2*n:stride*128
      if(t.buffer.transferToFixedLength)t=new Float32Array(t.buffer.transferToFixedLength(capacity*4))
      else{t=new Float32Array(capacity);t.set(this.words)}
      this.words=t
    }
    t[n]=a;t[n+1]=b;t[n+2]=c;t[n+3]=d;t[n+4]=e;t[n+5]=f
    t[n+6]=mask;t[n+7]=start;t[n+8]=stop
    this.length=n+stride
  }
  finish(){
    const data=this.words
    if(data.buffer.transferToFixedLength)
      return new Float32Array(data.buffer.transferToFixedLength(this.length*4))
    return data.slice(0,this.length)
  }
}
function refine(c,points,table,starts,indices,rigid){
  c.offset=table.length
  for(let j=c.first;j<c.last;j+=2){
    const limit=starts[j+2]
    let first=starts[j]
    // Only split dense non-axial runs. The split is stable within a
    // sector. Never sort flexible material, transparent or two-sided faces.
    const split=rigid&&starts[j+1]===1&&limit-first>=96
    if(split){
      for(let i=first;i<limit;i+=3){
        const a=indices[i],b=indices[i+1],d=indices[i+2]
        sectors[sectorOf(points,3*a,3*b,3*d)].push(a,b,d)
      }
    }
    let code=0,next=split?first:limit
    while(first<limit){
      while(first===next){
        const bin=sectors[++code]
        indices.set(bin,first)
        next+=bin.length;bin.length=0
      }
      const end=Math.min(first+48,next)
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
      for(let t=first;t<end;t++){
        const a=indices[t]*3,x=points[a],y=points[a+1],z=points[a+2]
        x0=Math.min(x,x0);y0=Math.min(y,y0);z0=Math.min(z,z0)
        x1=Math.max(x,x1);y1=Math.max(y,y1);z1=Math.max(z,z1)
      }
      table.push(x0,y0,z0,x1,y1,z1,starts[j+1]|(code<<SHIFT),first,end)
      first=end
    }
  }
  c.end=table.length
}
export function partition(mesh,b){
  if(mesh.geometry.index.count<180||mesh.material.transparent)return null
  const geometry=mesh.geometry,source=geometry.index,points=geometry.attributes.position.array
  const directory={},cells=new Map(),room=mesh.parent.name.startsWith('Inside ')
  // A primitive already has an endpoint in the builder. Link them in
  // original order, temporarily using each cell's directory slots as
  // head and tail. No growable span array per cell or retained scratch.
  const links=new Uint32Array(b.ends.length/2)
  let offset=0
  for(let j=0;j<b.ends.length;j+=2){
    const limit=b.ends[j+1]
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let i=offset;i<limit;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2]
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z)
      x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
    }
    const u=x1-x0,v=y1-y0,w=z1-z0
    const extent=Math.sqrt(u*v+v*w+w*u)+.088*Math.max(u,v,w)
    let limitDistance=extent<.052?6:extent<.103?11:extent<.184?19:extent<.33?35:extent<.58?58:1000
    // Keep entrances and canopies even when fine stock can no longer be seen.
    const inside=room&&roomFitting(x0,x1)
    if(inside&&extent<1.3)limitDistance=Math.min(limitDistance,extent<.42?9:18)
    // At grazing sizes, bolts, cable ends and product caps become subpixel
    // before their supporting structures. Keep thin connected runs intact.
    if(mesh.parent.userData.submerged)limitDistance=Math.min(limitDistance,23)
    if(extent<.032)limitDistance=3.75
    else if(extent<.074)limitDistance=Math.min(limitDistance,7.5)
    else if(extent<.143)limitDistance=Math.min(limitDistance,13)
    else if(extent<.254)limitDistance=Math.min(limitDistance,24)
    // Width bounds for a spoke, tightening strap or short projecting pin.
    // An oblique wire can have a large swept box even at a 2 mm diameter.
    if(mesh.material.defines?.TT_CARTING&&limit-offset<=72){
      const narrow=Math.min(u,v,w)
      if(narrow<.012&&Math.max(u,v,w)<.52)limitDistance=Math.min(limitDistance,13)
    }
    // A bright filament still contributes when a bolt of the same
    // diameter is sub-pixel. Keep the normal portal and face tests.
    if(mesh.material.userData.emitter)limitDistance=1000
    // Smaller bins keep a far shelf from submitting its whole wall of
    // stock when only the nearest few jars or handles can be resolved.
    const item=b.shelf?.get(j)
    const simple=b.simple?.get(j)??item
    // Keep stock bins local to one shelf instead of bundling both sides of
    // a display. Clip whole shelves before testing their individual runs.
    const shelf=mesh.material.defines?.TT_GOODS||mesh.material.defines?.TT_KITCHEN
    const size=shelf?(simple?1.1:1.8):simple?2:inside?3.75:limitDistance<=19?5.2:7
    const key=item?.tray ?? Math.floor((x0+x1)/size)+192*(Math.floor((z0+z1)/size)+256*(Math.floor((y0+y1)/size)+128*(limitDistance+(inside?1024:0)+(item?4096:simple?2048:0))))
    let cell=cells.get(key)
    if(!cell){
      cell=new Cell(directory,x0,y0,z0,x1,y1,z1,inside,limitDistance)
      cell.retail=!!item
      cell.tray=!!item?.tray
      cells.set(key,cell)
    }else{
      if(cell.tray)cell.limitDistance=Math.max(cell.limitDistance,limitDistance)
      cell.x0=Math.min(cell.x0,x0);cell.x1=Math.max(cell.x1,x1)
      cell.y0=Math.min(cell.y0,y0);cell.y1=Math.max(cell.y1,y1)
      cell.z0=Math.min(cell.z0,z0);cell.z1=Math.max(cell.z1,z1)
    }
    const node=1+(j>>1)
    if(cell.last)links[cell.last-1]=node
    else cell.first=node
    cell.last=node
    if(simple){
      const indices=cell.simple??=[]
      for(const t of simple.tri)indices.push(t+simple.base)
    }
    offset=limit
  }
  if(cells.size===1&&source.count<400)return null
  const index=source.array, sorted=new index.constructor(index.length)
  let cursor=0
  const groups=Array.from(cells.values()),table=new RunTable(),starts=[0]
  const bins=Array.from({length:SHIFT},()=>[]),twoSided=mesh.material.side!==T.FrontSide
  // Keep facade and street ranges in their original order, including
  // overlapping weathering and equal-depth detail in distant views.
  const section=mesh.parent.name
  const sortSlopes=!twoSided&&!mesh.material.transparent&&!mesh.material.defines?.TT_POLY&&
    mesh.material.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
    !section.startsWith('Tenements ')&&section!=='Walks'&&section!=='Manhattan'
  for(const c of groups){
    const initial=cursor,head=c.first
    c.first=starts.length-1
    let mask=0
    for(let node=head;node;node=links[node-1]){
      const j=(node-1)*2,a=j?b.ends[j-2]:0,e=b.ends[j]
      for(let i=a;i<e;i+=3){
        const l=index[i],m=index[i+1],n=index[i+2]
        const side=twoSided?0:sideOf(points,l*3,m*3,n*3)
        bins[side].push(l,m,n)
      }
    }
    for(let i=0;i<SHIFT;i++){
      const bin=bins[i]
      if(!bin.length)continue
      sorted.set(bin,cursor)
      starts.push(1<<i,cursor+bin.length)
      mask|=1<<i
      cursor+=bin.length;bin.length=0
    }
    c.last=starts.length-1;c.mask=mask
    if(!c.simple&&mesh.material.isMeshStandardMaterial&&!mesh.material.alphaTest&&
       !mesh.material.userData.flexibleCable&&cursor-initial>=96&&
       (c.x1-c.x0+c.y1-c.y0+c.z1-c.z0>1.05||sortSlopes&&cursor-initial>=360))
      refine(c,points,table,starts,sorted,sortSlopes)
    if(c.simple){
      c.simple=new index.constructor(c.simple)
      c.coarse=false
    }
    // 1000 is the structural bucket key. A roof, tank or wall stays
    // eligible up to the camera's actual far plane, even in a low-tier
    // reflection. Only the fine-detail bins scale with graphics quality.
    if(c.limitDistance===1000)c.limitDistance=Infinity
    c.x=(c.x0+c.x1)*.5;c.y=(c.y0+c.y1)*.5;c.z=(c.z0+c.z1)*.5
    c.r=.5*Math.hypot(c.x1-c.x0,c.y1-c.y0,c.z1-c.z0)+.16
  }
  source.setUsage(T.DynamicDrawUsage)
  const bounds=geometry.boundingBox
  const center=room?(bounds.min.z+bounds.max.z)*.5:0
  const bay=room?center< -40?-56:center< -12?-18:-6:0
  links.buffer.transferToFixedLength?.(0)
  directory.starts=new Uint32Array(starts)
  directory.elements=sorted
  return {mesh,groups,bay,...directory,table:table.finish(),passes:new Uint8Array(table.length/stride)}
}

// The rear wall begins at 20.71 m. Foundations, ceilings and party walls
// extend back to it and can be seen from outside the service entrance.
// Only furniture and interior finishes rely on the storefront portal.
function roomFitting(x0,x1){
  return x0>10.32&&x1<20.67||x1< -10.32&&x0> -20.67
}

// The opaque masonry behind the recessed sashes is continuous between
// neighbouring tenements. Join touching cores at their lowest common roof
// elevation. Retain the original upper storeys as additional occluders.
function masonry(walls){
  const rows=[[],[]]
  // Match only the sealed upper floor volumes in facade.masonry.
  // The service blocks beyond the cross street have different cores.
  const solids=walls.filter(b=>Math.abs(Math.abs(b.x)-15.46)<.001&&Math.abs(b.dx-5.54)<.001&&
    Math.abs(b.dz-6)<.001&&Math.abs(b.y-b.dy-5)<.001&&b.dy>4&&
    Number.isFinite(b.z)&&Number.isFinite(b.y+b.dy))
  solids.sort((a,b)=>a.z-b.z)
  // Collider records carry a centre and half-length, unlike render cells.
  // Derive both sets of intervals from that one representation. Undefined
  // endpoints would make every longitudinal rejection test return false.
  function append(row,b){
    const z0=b.z-b.dz,z1=b.z+b.dz,top=b.y+b.dy-.18
    const prev=row[row.length-1]
    if(prev&&prev.z1>=z0){
      prev.z1=Math.max(z1,prev.z1);prev.top=Math.min(prev.top,top)
    }else row.push({z0,z1,top})
  }
  for(const b of solids)append(rows[b.x>0?1:0],b)
  for(let b of solids){
    const row=rows[b.x>0?1:0],top=b.y+b.dy-.18
    if(!row.some(r=>r.z0<=b.z-b.dz&&r.z1>=b.z+b.dz&&r.top>=top))
      row.push({z0:b.z-b.dz,z1:b.z+b.dz,top})
  }
  // A shuttered shop has a solid core from just behind the display
  // through the upper storeys. A glazed entrance never occludes a view.
  // This second set is only tested for cells behind the first row.
  for(let row of rows)row.shops=[]
  for(const b of solids){
    const closed=walls.some(a=>Math.abs(a.x-Math.sign(b.x)*15.66)<.001&&
       Math.abs(a.z-b.z)<.001&&Math.abs(a.dx-5.34)<.001&&a.dy===3.5)
    if(!closed)continue
    append(rows[b.x>0?1:0].shops,b)
  }
  return rows
}
// A cell is hidden if the entire bundle of rays to its bounds fits inside
// a common cross section of an opaque core. Intersect the intervals of
// valid ray parameters on each axis. Expand the eye by its travel budget
// between selections, so crossing an occluding edge cannot reveal a gap.
function covered(c,e,blocks,ey){
  if(c.x0>10.98&&e.x<10.61)return blocked(c,e,blocks[1],ey,e.x,c.x0,c.x1)
  if(c.x1< -10.98&&e.x> -10.61)return blocked(c,e,blocks[0],ey,-e.x,-c.x1,-c.x0)
  return false
}
function blocked(c,e,row,y,x,x0,x1){
  if(y>20.75&&c.y1>20.75)return false
  // Test the taller closed volumes even when a ray from the street
  // to a rooftop would otherwise pass under the upper-storey blocker.
  if(y<5.04&&x0>21.1&&row.shops.length&&behind(c,e,row.shops,y,x,x0,x1,true))return true
  if(y<5.04&&c.y0<5.04)return false
  return behind(c,e,row,y,x,x0,x1,false)
}
function behind(c,e,row,y,x,x0,x1,low){
  // A mirrored ray can enter a foundation before crossing the flood
  // plane. That part of the wall is clipped from the reflection. Only
  // use an opaque volume when the most grazing ray is already above it
  // by the first possible entry into the facade.
  if(y<0){
    const before=(low?12.46:10.89)-x-travel
    if(before<=0||(c.y0-y+travel)*before<(.03+travel-y)*(x1-x-travel))return false
  }
  const base=low?-1.93:5.04
  const near=((low?12.56:10.98)-x+travel)/(x0-x+travel)
  const far=x1>20.41?(20.41-x-travel)/(x1-x-travel):1
  if(near>far)return false
  for(const b of row){
    const lo=b.z0+.04,hi=b.z1-.04
    // Both the eye and the cell are on the same side of the core.
    if((c.z1<lo&&e.z<lo)||(c.z0>hi&&e.z>hi)||(c.y0>b.top&&y>b.top))continue
    let a=near,t=far
    const y0=y-travel,y1=y+travel
    if(y0<base){if(c.y0<base)continue;a=Math.max(a,(base-y0)/(c.y0-y0))}
    else if(c.y0<base)t=Math.min(t,(y0-base)/(y0-c.y0))
    if(y1>b.top){if(c.y1>b.top)continue;a=Math.max(a,(y1-b.top)/(y1-c.y1))}
    else if(c.y1>b.top)t=Math.min(t,(b.top-y1)/(c.y1-y1))
    if(a>t)continue
    const z0=e.z-travel,z1=e.z+travel
    if(z0<lo){if(c.z0<lo)continue;a=Math.max(a,(lo-z0)/(c.z0-z0))}
    else if(c.z0<lo)t=Math.min(t,(z0-lo)/(z0-c.z0))
    if(z1>hi){if(c.z1>hi)continue;a=Math.max(a,(z1-hi)/(z1-c.z1))}
    else if(c.z1>hi)t=Math.min(t,(hi-z1)/(c.z1-z1))
    if(a<=t)return true
  }
  return false
}
// Only stream the inside of a shop to the camera through its actual
// street opening. Bound all eight corners at the plane of the glazing.
// Keep a margin for lateral travel between visibility selections.
function missesWindow(c,eye,ey,bay){
  const s=c.x0>0?1:-1,a=10-eye.x*s
  // When a mirror looks up from below a shop the concrete foundation
  // masks the goods. Keep the margin at the threshold and the rear wall,
  // and reject only cells whose full footprint lies over the foundation.
  if(ey<.5&&a<-.44&&a> -10.53&&Math.abs(eye.z-bay)<5.54&&
     c.y0>.99&&c.z0>bay-5.87&&c.z1<bay+5.87)return true
  if(a<=.36)return Math.abs(eye.z-bay)>6.45||ey>5.4
  const d0=Math.min(c.x0*s,c.x1*s)-10,d1=Math.max(c.x0*s,c.x1*s)-10
  const t0=a/(a+d1),t1=a/(a+d0)
  const lo=eye.z+(c.z0-eye.z)*(c.z0>eye.z?t0:t1)
  const hi=eye.z+(c.z1-eye.z)*(c.z1<eye.z?t0:t1)
  if(lo>bay+6.18||hi<bay-6.18)return true
  const low=ey+(c.y0-ey)*(c.y0>ey?t0:t1)
  const high=ey+(c.y1-ey)*(c.y1<ey?t0:t1)
  return low>4.25||high<.54
}

// An opaque slab can hide another storey, but the mezzanine and stairwell
// must keep their real openings. Use only the solid deck rectangles from
// the collision model, inset from the edge. Test the entire bundle from
// the moving eye to the cell at the slab's midpoint. A tilted line enters
// this plane at a fraction between t0 and t1, including mirrored eyes.
function behindDeck(c,e,y,decks){
  const pad=travel+.06
  for(const slab of decks){
    const side=slab.y>y?1:-1
    const a=(slab.y-y)*side
    if(a<=pad)continue
    const near=side===1?c.y0-slab.y:slab.y-c.y1
    if(near<=.06)continue
    const far=side===1?c.y1-slab.y:slab.y-c.y0
    const t0=(a-pad)/(a-pad+far+.06),t1=(a+pad)/(a+pad+near-.06)
    // Padding by the entire travel allowance here would miss most floor
    // props against a wall. Only the eye end needs the travel budget.
    const l=c.x0-.06-e.x+pad,r=c.x1+.06-e.x-pad
    if(e.x-pad+l*(l>0?t0:t1)<slab.x-slab.dx+.02||
       e.x+pad+r*(r>0?t1:t0)>slab.x+slab.dx-.02)continue
    const f=c.z0-.06-e.z+pad,b=c.z1+.06-e.z-pad
    if(e.z-pad+f*(f>0?t0:t1)>=slab.z-slab.dz+.02&&
       e.z+pad+b*(b>0?t1:t0)<=slab.z+slab.dz-.02)return true
  }
  return false
}
// From inside a room, even a wide camera can see outside only through its
// front wall. Clip against the entire opening, with clearance for the
// controller's travel between selections. The mirrored view reverses height.
function outsideOpening(c,e,side,z,mirror){
  const a=side*e.x-10,far=side>0?c.x0:-c.x1,near=side>0?c.x1:-c.x0
  // Objects behind a store's opaque back, side, ceiling or foundation
  // cannot be visible through the glazed front. Do not apply this to the
  // reflected eye, which is below the canal rather than inside the room.
  if(near>9.9)return !mirror&&far>10.12&&(c.y0>5.04||c.y1<.18||c.z0>z+6.15||c.z1<z-6.15||far>21.1)
  const t0=a/(10+a-far),t1=a/(10+a-near)
  const lo=e.z+(c.z0-e.z)*(c.z0>e.z?t0:t1)
  const hi=e.z+(c.z1-e.z)*(c.z1<e.z?t0:t1)
  if(lo>z+6.42||hi<z-6.42)return true
  const y=mirror?-e.y:e.y
  const bottom=y+(c.y0-y)*(c.y0>y?t0:t1)
  const top=y+(c.y1-y)*(c.y1<y?t0:t1)
  return mirror?bottom>-.39||top< -4.41:bottom>4.41||top<.4
}
// Conservative projection through each opaque partition. Expand the
// observer by the maximum travel of a cached visibility list. If the
// bundle could graze an opening, retain the complete cell.
export function behindPartition(c,e,panels){
  for(const panel of panels){
    if(c.y0<panel.y-panel.dy||c.y1>panel.y+panel.dy||
       e.y-travel<panel.y-panel.dy||e.y+travel>panel.y+panel.dy)continue
    const cross=panel.dx<panel.dz
    const wall=cross?panel.x:panel.z
    const eye=cross?e.x:e.z
    const delta=wall-eye,dist=Math.abs(delta)
    if(dist<=travel+.01)continue
    const a=cross?c.x0:c.z0,b=cross?c.x1:c.z1
    const near=delta>0?a-wall:wall-b,far=delta>0?b-wall:wall-a
    if(near<.01)continue
    const t0=(dist-travel)/(dist-travel+far),t1=(dist+travel)/(dist+travel+near)
    const y=cross?e.z:e.x,lo=(cross?c.z0:c.x0)-y+travel,hi=(cross?c.z1:c.x1)-y-travel
    const mid=cross?panel.z:panel.x,width=(cross?panel.dz:panel.dx)-.015
    if(y-travel+lo*(lo>0?t0:t1)>mid-width&&y+travel+hi*(hi>0?t1:t0)<mid+width)return true
  }
  return false
}
// Full aperture sizes plus the motion budget applied by inView. The
// ground-floor window wall and entry door are the only exterior openings.
const orchardOpenings=[[-13.476,.608,.99,3.54],[-16.174,.752,2.,3.865],
  [-19.165,.752,2.,3.865],[-22.156,.752,2.,3.865]]
  .map(([z,r,y0,y1])=>({x0:-10.17,x1:-10.04,z0:z-r,z1:z+r,y0,y1}))
function windowsInView(e,volume,panels,open){
  open.length=0
  for(const o of orchardOpenings){
    if(inView(volume,o,false)&&!behindPartition(o,e,panels))open.push(o)
  }
  return !open.length
}
// A side view can show just a sliver of street through a single sash.
// Bound the bundle of rays from the moving eye to the entire cell at
// the plane of the wall. Reflections keep their separate, wider frustum.
export function outsideSashes(c,e,open){
  if(c.x0<=-9.85)return false
  const d=-10.11-e.x
  const t0=(d-travel)/(c.x1-e.x-travel),t1=(d+travel)/(c.x0-e.x+travel)
  const low=c.y0-e.y+travel,high=c.y1-e.y-travel
  const left=c.z0-e.z+travel,right=c.z1-e.z-travel
  const y0=e.y-travel+low*(low>0?t0:t1),y1=e.y+travel+high*(high>0?t1:t0)
  const z0=e.z-travel+left*(left>0?t0:t1),z1=e.z+travel+right*(right>0?t1:t0)
  for(const o of open){
    if(y1>=o.y0-.12&&y0<=o.y1+.12&&z1>=o.z0-.12&&z0<=o.z1+.12)return false
  }
  return true
}
// A refinement row has just one winding. Evaluate that coefficient
// alone, using the same motion tolerance as the full cell mask.
function facingRun(c,e,y){
  const m=c.mask
  if(m===1)return true
  if(m===2)return e.x-c.x0+.31>0
  if(m===4)return c.x1-e.x+.31>0
  if(m===8)return y-c.y0+.33>0
  if(m===16)return c.y1-y+.33>0
  if(m===32)return e.z-c.z0+.31>0
  if(m===64)return c.z1-e.z+.31>0
  const x=m<2048?e.x-c.x0+.31:c.x1-e.x+.31
  const z=m&(128|256|2048|4096)?e.z-c.z0+.31:c.z1-e.z+.31
  const h=.32*Math.max(y-c.y0+.33,c.y1-y+.33)
  return m&(128|512|2048|8192)?x+(Math.max(0,z)+h)>0:z+(Math.max(0,x)+h)>0
}
function faces(c,e,y){
  const xp=e.x-c.x0+.31,xn=c.x1-e.x+.31,zp=e.z-c.z0+.31,zn=c.z1-e.z+.31
  const yp=y-c.y0+.33,yn=c.y1-y+.33
  const mask=1|(xp>0?2:0)|(xn>0?4:0)|(yp>0?8:0)|(yn>0?16:0)|(zp>0?32:0)|(zn>0?64:0)
  if(c.mask<128)return mask&c.mask
  // Each wedge has one dominant axis. The other coefficient can be
  // anywhere from zero to one. Maximize N·V over that interval and the
  // whole cell, including the same travel margin as the axial faces.
  const h=.32*Math.max(yp,yn)
  const A=Math.max(0,xp)+h,B=Math.max(0,xn)+h,C=Math.max(0,zp)+h,D=Math.max(0,zn)+h
  return c.mask&(mask|(xp+C>0?128:0)|(zp+A>0?256:0)|(xp+D>0?512:0)|(zn+A>0?1024:0)|
    (xn+C>0?2048:0)|(zp+B>0?4096:0)|(xn+D>0?8192:0)|(zn+B>0?16384:0))
}

// Use an intact ground floor even when the room fittings are out of range.
export function selectRooms(sections,feet,q,eye=feet){
  let changed=false,released=false
  for(const group of sections){
    const {bounds,range}=group.userData
    if(group.userData.submerged){
      const near=eye.y<(group.visible?.7:.57)&&bounds.distanceToPoint(eye)<range+(group.visible?1:0)
      if(near!==group.visible){changed=true;group.visible=near}
      continue
    }
    if(range===Infinity)continue
    const d=bounds.distanceToPoint(feet)
    const near=d<range+(group.visible?1:-1)
    if(near!==group.visible){
      group.visible=near
      if(group.silhouette)group.silhouette.visible=!near
      changed=true
    }
    if(!group.silhouette)continue
    // Keep CPU arrays and all shared materials. On the smallest tier,
    // relinquish at most one distant GPU buffer set per frame. The gap
    // between thresholds prevents churn at the end of the boardwalk.
    if(near)group.releaseIndex=0
    else if(!q&&!released&&d>range+13&&group.releaseIndex<group.children.length){
      group.children[group.releaseIndex++].geometry.dispose()
      released=true
    }
  }
  return changed
}

// A single element buffer supports three draws. Sort runs into main only,
// both, reflection only and off-camera shadow casters. Each camera therefore
// needs one contiguous interval. No copying or updating between render passes.
// Test the farthest corner against each plane. Narrow railings, walls
// and roof beams otherwise keep drawing well outside both camera views.
// Preserve the original allowance for travel and head motion between tests.
function inView(frustum,c,reflected){
  if(reflected&&c.y1<-.04)return false
  // Above the water plane only the refracted sky cone can reach a
  // submerged eye. Test the closest point of the entire cell against
  // a wider cone than the optics use, including travel and ripple bias.
  if(frustum.subsea&&c.y0>.1){
    const e=frustum.subsea
    const dx=Math.max(0,c.x0-e.x,e.x-c.x1)
    const dz=Math.max(0,c.z0-e.z,e.z-c.z1)
    const r=4.65*(c.y1-e.y+.52)
    if(dx*dx+dz*dz>r*r)return false
  }
  return intersects(frustum.planes,c.x0,c.x1,c.y0,c.y1,c.z0,c.z1)&&
         (!frustum.open||!outsideSashes(c,frustum.eye,frustum.open))
}
// Cells, billboard groups and refinement boxes have different layouts.
// Load their bounds once. The inner loop sees only numeric coordinates.
function intersects(planes,x0,x1,y0,y1,z0,z1){
  for(let i=0;i<6;i++){
    const p=planes[i],n=p.normal
    if(n.x*(n.x>0?x1:x0)+n.y*(n.y>0?y1:y0)+n.z*(n.z>0?z1:z0)+p.constant < -(travel+.059))return false
  }
  return true
}

// A fine run inside an accepted cell need only test the planes which
// still cross the cell. In particular a rotation high on a rooftop can
// otherwise repeat six tests for every single fitting on a railing.
function crossingPlanes(volume,c){
  if(volume.open||volume.subsea)return 63
  const planes=volume.planes
  let bits=0
  for(let i=0;i<6;i++){
    const p=planes[i],n=p.normal
    if(n.x*(n.x>0?c.x0:c.x1)+n.y*(n.y>0?c.y0:c.y1)+n.z*(n.z>0?c.z0:c.z1)+p.constant<0)bits|=1<<i
  }
  return bits
}
function inRun(volume,c,mask,reflected){
  if(reflected&&c.y1<-.04)return false
  if(!mask)return true
  if(mask===63)return inView(volume,c,reflected)
  const planes=volume.planes
  while(mask){
    const i=31-Math.clz32(mask)
    const p=planes[i],n=p.normal
    if(n.x*(n.x>0?c.x1:c.x0)+n.y*(n.y>0?c.y1:c.y0)+n.z*(n.z>0?c.z1:c.z0)+p.constant < -(travel+.059))return false
    mask^=1<<i
  }
  return true
}

// A reused visibility list must include a turn in any direction, even at
// the furthest corner of an ultrawide or portrait camera. Grow each half
// angle by the 3D rotation budget projected onto that axis. Perspective
// zoom is accounted for before expanding either half angle.
function viewVolume(volume,projection,camera,inset){
  const y=Math.tan((camera.fov+zoom)*Math.PI/360)/inset,x=y*camera.aspect
  const delta=turnSin*Math.sqrt(1+x*x+y*y)
  projection.copy(camera.projectionMatrix)
  projection.elements[0]=1/Math.tan(Math.atan(x)+Math.asin(delta/Math.sqrt(1+x*x)))
  projection.elements[5]=1/Math.tan(Math.atan(y)+Math.asin(delta/Math.sqrt(1+y*y)))
  volume.setFromProjectionMatrix(projection.multiply(camera.matrixWorldInverse))
}

// Small batches, including transparent storefront panes, must keep their
// index order. Bound each unpartitioned static draw once, then select its
// camera layers directly. Animated props and movable doors keep their
// individual transforms and are handled by the renderer.
function fixedBounds(k){
  const managed=new Set(k.partitions.map(b=>b.mesh))
  const staticDraws=[]
  for(const section of k.sections||[]){
    for(const mesh of section.children){
      if(!mesh.isMesh||mesh.matrixAutoUpdate||managed.has(mesh))continue
      const bounds=mesh.geometry.boundingBox
      if(!bounds)continue
      const {min,max}=bounds,z=.5*(min.z+max.z)
      const inside=section.name.startsWith('Inside ')&&roomFitting(min.x,max.x)
      staticDraws.push({mesh,x0:min.x,y0:min.y,z0:min.z,x1:max.x,y1:max.y,z1:max.z,inside,bay:z< -40?-56:z< -12?-18:-6,house:isHouse(section)})
    }
  }
  return staticDraws
}
function isHouse(section){
  return /^(Refuge |Gallery |House masonry)/.test(section.name)
}
export function visibility(k,camera){
  const fixed=fixedBounds(k)
  const open=[]
  const frustum=new T.Frustum(),mirror=new T.Frustum(),projection=new T.Matrix4()
  const blocks=masonry(k.walls)
  const decks=k.walls.filter(b=>b.slab&&b.dx>2&&b.y>.1)
  const prev=new T.Vector3(0,-100,0),rotation=new T.Quaternion()
  // Either camera can trigger the shared light-space refresh. A caster
  // may be offscreen in both. Expose it to both layers only on refresh
  // and keep its colour draw empty where that camera cannot see it.
  for(const c of fixed)if(c.mesh.castShadow){
    const g=c.mesh.geometry
    c.mesh.onBeforeShadow=()=>g.setDrawRange(0,Infinity)
    c.mesh.onBeforeRender=(r,s,cam)=>g.setDrawRange(0,(cam===camera?c.direct:c.reflected)?Infinity:0)
  }
  for(const batch of k.partitions){
    const {mesh}=batch,g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    const {min,max}=g.boundingBox
    batch.box={x0:min.x,y0:min.y,z0:min.z,x1:max.x,y1:max.y,z1:max.z}
    batch.house=isHouse(mesh.parent)
    mesh.onBeforeShadow=()=>g.setDrawRange(0,batch.total)
    mesh.onBeforeRender=(r,s,cam)=>{
      if(cam===camera)g.setDrawRange(0,batch.direct)
      else g.setDrawRange(batch.first,batch.mirror)
    }
  }
  // Keep the actual emitting surfaces with their apertures, independent
  // of the furnishings' streaming radius. Transfer only after building
  // the portal and deck masks against their original section. World-space
  // transforms, draw order and the single shared lamp batch stay intact.
  for(const section of k.sections||[]){
    if(!Number.isFinite(section.userData.range)||section.userData.submerged)continue
    let bank
    for(let i=section.children.length-1;i>=0;i--){
      const m=section.children[i]
      if(!m.material?.userData.emitter||m.matrixAutoUpdate)continue
      if(!bank){
        bank=section.lamps=new T.Group()
        bank.name=section.name+' lamps'
        bank.matrixAutoUpdate=false
        bank.flat=!!section.flat
        k.scene.add(bank)
      }
      bank.add(m)
    }
  }
  let hadShadows=false,aspect=0,angle=0,detail=-1,height=0
  // Reuse peak capacity between material batches. The elements are
  // references to immutable geometry already owned by the district.
  const buckets=[[],[],[],[]],used=new Uint32Array(4)
  function append(pass,source,start,end){
    const list=buckets[pass],n=used[pass]
    // Adjacent accepted slices often belong to one continuous face.
    if(n&&list[n-1]===start&&list[n-3]===source){
      list[n-1]=end
      return
    }
    list[n]=source;list[n+1]=start;list[n+2]=end
    used[pass]=n+3
  }
  const clip={x0:0,y0:0,z0:0,x1:0,y1:0,z1:0,mask:0}
  // A lamp can reach an open window while almost all the lit stock in
  // the same cell is behind a pier. Repeat the solid occlusion tests on
  // 16-triangle runs in both layouts. Preserve the full caster interval.
  function refineView(c,state,batch,eye,room,s,z){
    const {table,passes}=batch
    // A subset of a cell cannot cross either masonry plane unless
    // the outer bounds do. Most nearby fittings are between the banks.
    const core=(c.x1>10.98&&eye.x<10.61)||(c.x0< -10.98&&eye.x> -10.61)
    const long=c.end-c.offset>=stride*5
    const mainPlanes=long&&(state&MASK)?crossingPlanes(frustum,c):63
    const mirrorPlanes=long&&(state&(MASK<<SHIFT))?crossingPlanes(mirror,c):63
    let changed=false,complete=MASK
    for(let i=c.offset;i<c.end;i+=stride){
      const packed=table[i+6],flag=packed&MASK
      const a=state&flag,b=state&(flag<<SHIFT)
      let bits=0
      if(a||b){
        clip.mask=flag
        clip.x0=table[i];clip.y0=table[i+1];clip.z0=table[i+2]
        clip.x1=table[i+3];clip.y1=table[i+4];clip.z1=table[i+5]
        const sector=packed>>SHIFT
        if(a&&(!sector||frontSector(clip,eye,eye.y,sector))&&facingRun(clip,eye,eye.y)&&inRun(frustum,clip,mainPlanes,false)&&
           !(room&&outsideOpening(clip,eye,s,z,false))&&!(core&&covered(clip,eye,blocks,eye.y))&&
           !(batch.house&&behindDeck(clip,eye,eye.y,decks)))bits=1
        if(b&&(!bits||batch.narrow)&&(!sector||frontSector(clip,eye,-eye.y,sector))&&
           facingRun(clip,eye,-eye.y)&&inRun(mirror,clip,mirrorPlanes,true)&&
           !(room&&outsideOpening(clip,eye,s,z,true))&&!(core&&covered(clip,eye,blocks,-eye.y))&&
           !(batch.house&&behindDeck(clip,eye,-eye.y,decks)))bits|=2
        // A shared range in a wide view stays in the same pass list
        // whenever either camera sees it. This keeps tie order intact.
        if(bits&&!batch.narrow)bits=(a?1:0)|(b?2:0)
      }
      if(a&&!(bits&1))complete&=~flag
      const slot=i/stride
      if(passes[slot]!==bits){passes[slot]=bits;changed=true}
    }
    c.coverage=complete
    return changed
  }
  return function select(shadows,q,changedRooms=false){
    const eye=camera.position
    if(!changedRooms&&!shadows&&!hadShadows&&detail===q&&height===k.viewportHeight&&aspect===camera.aspect&&Math.abs(angle-camera.fov)<zoom&&prev.distanceToSquared(eye)<travel*travel&&Math.abs(camera.quaternion.dot(rotation))>turnCos)return false
    height=k.viewportHeight
    const refresh=shadows||hadShadows
    prev.copy(eye);rotation.copy(camera.quaternion);aspect=camera.aspect;angle=camera.fov;detail=q;hadShadows=shadows
    const s=Math.sign(eye.x),z=eye.z< -40?-56:eye.z< -12?-18:-6
    const room=Math.abs(eye.x)>10.54&&Math.abs(eye.x)<20.78&&eye.y>1.35&&eye.y<4.5&&
      Math.abs(eye.z-z)<5.78&&(z===-18||(s<0?z===-6:z===-56))
    viewVolume(frustum,projection,camera,1)
    // Once below the travel margin the upper planar mirror cannot run.
    // Retain shadow casters independently of camera visibility.
    const apartment=room&&s<0&&z===-18&&k.flatWalls
    // An occluded mirror does not mean the eye is below the surface.
    // Reset this before testing openings, including on a cut from a dive.
    frustum.subsea=eye.y<=-.44?eye:null
    frustum.open=null
    const sealed=k.flatSealed=!!(apartment&&windowsInView(eye,frustum,k.flatWalls,open))
    if(apartment){frustum.open=open;frustum.eye=eye}
    // The mirror contributes to the *ordering* of the colour ranges,
    // even in a shop where water is wholly out of view. Keep its mask
    // stable across the door so equal-depth product decals never swap.
    const reflect=eye.y>-.44&&!sealed
    if(reflect){
      viewVolume(mirror,projection,camera,mirrorInset[q])
      // Reflect the six new planes once instead of every object bound.
      for(const plane of mirror.planes)plane.normal.y=-plane.normal.y
    }
    if(k.horizon){
      let dirty=false
      for(const c of k.horizon.groups){
        let mask=0
        if(!sealed&&inView(frustum,c,false)&&!(room&&outsideOpening(c,eye,s,z,false))&&!covered(c,eye,blocks,eye.y))mask=1
        if(reflect&&inView(mirror,c,true)&&!(room&&outsideOpening(c,eye,s,z,true))&&!covered(c,eye,blocks,-eye.y))mask|=2
        if(c.show!==mask){dirty=true;c.show=mask}
      }
      if(dirty)k.horizon.pack()
    }
    for(const c of fixed){
      const m=c.mesh
      if(!m.parent.visible)continue
      const direct=c.direct=inView(frustum,c,false)&&
        !(room&&m.parent.flat&&k.flatWalls&&behindPartition(c,eye,k.flatWalls))&&
        !(c.house&&behindDeck(c,eye,eye.y,decks))&&
        !(c.inside&&missesWindow(c,eye,eye.y,c.bay))&&
        !(room&&outsideOpening(c,eye,s,z,false))&&!covered(c,eye,blocks,eye.y)
      const reflected=c.reflected=reflect&&inView(mirror,c,true)&&
        !(c.house&&behindDeck(c,eye,-eye.y,decks))&&
        !(c.inside&&missesWindow(c,eye,-eye.y,c.bay))&&
        !(room&&outsideOpening(c,eye,s,z,true))&&!covered(c,eye,blocks,-eye.y)
      const cast=shadows&&m.castShadow
      m.visible=cast||direct||reflected
      m.layers.set(cast?0:!reflected?1:direct?0:2)
    }
    const key=k.keyRay
    const incidence=key?key.x/Math.max(.062,key.y):.525
    const west=10.52+3.35*Math.max(0,incidence),east=10.52+3.35*Math.max(0,-incidence)
    const range=q===0?.66:q===1?.93:1.61
    // A 1 cm fastener spans a pixel at 5.4 m with a 540 px focal
    // length. Ease the cutoff with the drawing buffer's angular resolution.
    // Large room fittings, the structural shell and its silhouette keep
    // their existing range, even in portrait or a scaled reflection.
    const focal=height ? .5*height*camera.projectionMatrix.elements[5] : 540
    const fine=range*Math.max(.72,Math.min(1,Math.sqrt(focal/540)))
    // The largest radial inset of a reduced drink profile is 5.7 mm.
    // Limit the deviation to less than one pixel, with a hysteresis band.
    const retailLod=Math.max(1.04,focal*.0075)
    // A tray has one known centre. Measure from it directly, without
    // adding the broad-phase padding used by a shelf of separate bottles.
    const trayLod=Math.max(1.11,focal*.0055)
    for(const batch of k.partitions){
      const {mesh,groups,bay,box,house}=batch
      if(!mesh.parent.visible)continue
      // Reject entire hidden batches before walking their product bins.
      // Still build the independent shadow interval when the sun needs it.
      const direct=inView(frustum,box,false)&&!(room&&outsideOpening(box,eye,s,z,false))&&
        !(house&&behindDeck(box,eye,eye.y,decks))
      const mirrored=reflect&&inView(mirror,box,true)&&!(room&&outsideOpening(box,eye,s,z,true))&&
        !(house&&behindDeck(box,eye,-eye.y,decks))
      if(!direct&&!mirrored&&!(shadows&&mesh.castShadow)&&!batch.direct&&!batch.mirror&&batch.total!==undefined){
        mesh.visible=false
        continue
      }
      // Track orientation per batch so a hidden room also repacks when
      // it next becomes visible after the phone has rotated.
      const narrow=aspect<1&&batch.table?.length>0
      let changed=batch.narrow!==narrow
      batch.narrow=narrow
      const submerged=mesh.parent.userData.submerged
      const mirrorScale=q===2?.82:.67
      for(let cell=0;cell<groups.length;cell++){
        const c=groups[cell]
        const d=(eye.x-c.x)**2+(eye.z-c.z)**2+(eye.y-c.y)**2
        let state=0
        // Hold the fine mesh a little longer on retreat. Breathing or a
        // small step near the cutoff should not toggle the same detail.
        const limit=submerged&&c.limitDistance===23?23:
          c.limitDistance*(c.limitDistance<=35&&c.limitDistance!==18?fine:range)
        const retained=c.state>0&&(c.state&MASK) ? .27 : 0
        if(d<(limit+c.r+retained)**2){
          if(direct&&inView(frustum,c,false)&&!(c.inside&&missesWindow(c,eye,eye.y,bay))&&
             !(room&&mesh.parent.flat&&k.flatWalls&&behindPartition(c,eye,k.flatWalls))&&
             !(house&&behindDeck(c,eye,eye.y,decks))&&
             !(room&&outsideOpening(c,eye,s,z,false))&&!covered(c,eye,blocks,eye.y))state=faces(c,eye,eye.y)
          // Reflection resolution and distortion set a different detail
          // threshold. Evaluate range from the actual mirrored eye.
          const dm=d+4*c.y*eye.y
          const reflected=c.state>0&&((c.state>>SHIFT)&MASK) ? .27 : 0
          if(mirrored&&dm<(limit*mirrorScale+c.r+reflected)**2&&inView(mirror,c,true)&&
             !(house&&behindDeck(c,eye,-eye.y,decks))&&
             !(c.inside&&missesWindow(c,eye,-eye.y,bay))&&
             !(room&&outsideOpening(c,eye,s,z,true))&&!covered(c,eye,blocks,-eye.y))state|=faces(c,eye,-eye.y)<<SHIFT
          // A low sun can reach deeper into the shops. Keep both banks'
          // ceilings and walls, omit only fully shaded interior fittings.
          const shaded=c.inside&&c.y1<4.7&&(c.x0>east||c.x1< -west)
          if(shadows&&!shaded&&mesh.castShadow&&d<(53+c.r)**2)state|=SHADOW
        }
        // Preserve the complete rim in the foreground. The distant
        // rings deviate by up to about 6 mm on a wheel or a large bin.
        if(c.simple&&state){
          const lod=c.tray?trayLod*(c.coarse?.90:1):(c.retail?
            retailLod*(c.coarse?.86:1):(c.coarse?8.1:9.4)*fine)+c.r
          const coarse=d>lod*lod
          if(c.coarse!==coarse){c.coarse=coarse;changed=true}
        }
        if(c.end&&(state&~SHADOW)&&refineView(c,state,batch,eye,room,s,z))changed=true
        // The last, shadow-only interval is never part of a colour draw.
        // Keep it resident after the shadow pass until the visible ranges
        // actually change. Avoid a second full index upload on the next frame.
        if(c.state!==state&&(shadows||(c.state&~SHADOW)!==state)){
          c.state=state;changed=true
        }
      }
      if(!changed){
        if(refresh&&mesh.castShadow)setLayers(batch,shadows)
        continue
      }
      const geo=mesh.geometry,index=geo.index,{starts,elements}=batch
      for(const c of groups)if(c.state){
        if(!shadows)c.state&=~SHADOW
        const a=c.state&MASK,b=(c.state>>SHIFT)&MASK
        if(c.coarse){
          if(a||b||(c.state&SHADOW))append(a?(b?1:0):b?2:3,c.simple,0,c.simple.length)
          continue
        }
        // A shadow-only cell is a single contiguous interval regardless
        // of face orientation. Leave its fine visibility cache untouched.
        if(!a&&!b){
          if(c.state&SHADOW)append(3,elements,starts[c.first],starts[c.last])
          continue
        }
        if(c.end){
          const {table,passes}=batch
          for(let i=c.offset;i<c.end;i+=stride){
            const mask=passes[i/stride]
            if(!mask&&!(c.state&SHADOW))continue
            append(mask===1?0:mask===3?1:mask===2?2:3,elements,table[i+7],table[i+8])
          }
          continue
        }
        for(let j=c.first;j<c.last;j+=2){
          const bit=starts[j+1]
          const pass=(a&bit)?((b&bit)?1:0):((b&bit)?2:3)
          if(pass<3||(c.state&SHADOW))append(pass,elements,starts[j],starts[j+2])
        }
      }
      const output=index.array
      let count=0
      for(let i=0;i<4;i++){
        const list=buckets[i]
        for(let j=0;j<used[i];j+=3){
          const source=list[j],start=list[j+1],end=list[j+2]
          if(start===0&&source.length===end){output.set(source,count);count+=end}
          else{
            // Copy complete triangles without allocating subarray
            // views for the thousands of small runs on a turn.
            for(let t=start;t<end;t+=3){
              output[count]=source[t]
              output[count+1]=source[t+1]
              output[count+2]=source[t+2]
              count+=3
            }
          }
        }
        used[i]=0
        if(i===0)batch.first=count
        if(i===1)batch.direct=count
        if(i===2)batch.mirror=count-batch.first
      }
      batch.total=count
      setLayers(batch,shadows)
      geo.setDrawRange(0,batch.direct)
      if(count){
        index.clearUpdateRanges()
        index.addUpdateRange(0,count);index.needsUpdate=true
      }
    }
    return true
  }
}

function setLayers(batch,shadows){
  const {mesh,direct,mirror,total}=batch
  const cast=shadows&&mesh.castShadow
  mesh.visible=cast?total>0:direct+mirror>0
  mesh.layers.set(cast?0:!mirror?1:direct?0:2)
}
