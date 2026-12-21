// Metres in the hinged leaf's frame. The two sides share one spindle,
// including the direction of the lever throw viewed through the door.
import * as T from 'three'

// Only a few hundred vertices rotate. Keep them at the end of the fittings
// and upload just their two changed attributes when the latch actually moves.
// Rest coordinates stay immutable, so reversing the door never accumulates drift.
class Spindle {
  constructor(kind,x,geometry,start){
    this.kind=kind
    this.pivot=x
    this.x=kind==='lever'?x-.063:x
    this.y=1.11
    this.z=kind==='lever'?.093:kind==='knob'?.094:.101
    this.r=kind==='lever'?.012:kind==='knob'?.028:.015
    this.rotation=0
    this.start=start
    this.rest=geometry.attributes.position.array.slice(start)
    this.normals=geometry.attributes.normal.array.slice(start)
    this.range={start,count:this.rest.length}
    this.bind(geometry,0)
  }
  bind(geometry,offset){
    this.geometry=geometry
    this.range.start=offset+this.start
  }
  point(out,side){
    const dx=this.x-this.pivot
    return out.set(this.pivot+Math.cos(this.rotation)*dx,this.y+Math.sin(this.rotation)*dx,side*this.z)
  }
  turn(value,side=1){
    if(this.kind==='pull')return
    const a=(this.kind==='lever'?.49:.88*side)*T.MathUtils.clamp(value,0,1)
    if(this.rotation===a)return
    this.rotation=a
    const c=Math.cos(a),s=Math.sin(a),p=this.rest,n=this.normals
    const {position,normal}=this.geometry.attributes
    const q=position.array,r=normal.array
    if(!a){
      q.set(p,this.range.start)
      r.set(n,this.range.start)
    }else for(let i=0,j=this.range.start;i<p.length;i+=3,j+=3){
      const x=p[i]-this.pivot,y=p[i+1]-this.y
      q[j]=this.pivot+c*x-s*y
      q[j+1]=this.y+s*x+c*y
      r[j]=c*n[i]-s*n[i+1]
      r[j+1]=s*n[i]+c*n[i+1]
    }
    position.updateRanges[0]=normal.updateRanges[0]=this.range
    position.needsUpdate=normal.needsUpdate=true
  }
}

export function doorHardware(root,w,h,glass,material){
  const kind=glass&&w>1.25?'pull':!glass&&w<1.04?'knob':'lever'
  const p=[],n=[],uv=[],colors=[],indices=[]
  const color=new T.Color(),half=Math.PI/2,x=w-.14
  const steel=0x978671,dull=0x634931,gilt=0xdfb774,bright=glass?0xe6dac5:0xf4c683
  // Restrict the small fittings to a worn patch of the same finish as
  // the frame. Sample different parts for the two faces of the leaf.
  function add(shape,X,Y,Z,tint,rows){
    const a=shape.attributes,base=p.length/3
    color.set(tint)
    for(let i=0;i<a.position.count;i++){
      if(rows)color.set(rows[i%rows.length][2]??tint)
      const dy=a.position.getY(i),dx=a.position.getX(i),dz=a.position.getZ(i)
      const g=.78+.18*a.normal.getY(i)+.065*Math.sin(i*7.65)
      p.push(X+dx,Y+dy,Z+dz)
      n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
      uv.push((Z>0?.33:.61)+a.uv.getX(i)*.21,.21+.53*a.uv.getY(i))
      colors.push(color.r*g,color.g*g,color.b*g)
    }
    for(const i of shape.index.array)indices.push(base+i)
    shape.dispose()
  }
  function part(X,Y,Z,W,H,D,c){
    add(new T.BoxGeometry(W,H,D),X,Y,Z,c)
  }
  function cap(X,Y,Z,r,length,c,sides=8){
    add(new T.CylinderGeometry(r,r,length,sides).rotateX(half),X,Y,Z,c)
  }
  // Profiles in millimetres along Y, signed Z or toward the hinge (-X).
  function cast(X,Y,Z,axis,rows,sides=10){
    const g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r*.001,y*.001)),sides)
    if(axis===2)g.rotateZ(half)
    else if(axis)g.rotateX(axis*half)
    add(g,X,Y,Z,bright,rows)
  }
  for(const y of [.263,h*.54,h-.221]){
    part(.025,y,-.036,.05,.105,.008,0x907558)
    for(const dy of [-.036,.036])cap(.032,y+dy,-.042,.006,.007,gilt,6)
    for(let i=-1;i<=1;i++)add(new T.CylinderGeometry(.012,.012,.035,8),0,y+i*.037,-.037,i?steel:gilt)
  }
  for(const s of [-1,1]){
    const pull=kind==='pull'
    // The backing plate is clamped through the glazing. On timber, the
    // much shorter escutcheon sits against the recessed panel.
    part(x,pull?1.027:1.017,.034*s,.082,pull?.589:.353,.024,dull)
    part(x,pull?1.027:1.017,.047*s,.076,pull?.582:.346,.004,steel)
    const bottom=pull?.762:.862,top=pull?1.298:1.172
    for(const y of [bottom,top])cap(x,y,.049*s,.005,.004,gilt,6)
    const lock=pull?.853:.944
    cap(x,lock,.052*s,.023,.009,gilt,12)
    part(x,lock,.057*s,.004,.019,.003,0x1c1713)
    if(pull){
      for(const y of [.97,1.25]){
        cap(x,y,.052*s,.023,.008,steel,10)
        cap(x,y,.075*s,.012,.049,bright)
      }
      cast(x,1.11,.101*s,0,[[-163,0,dull],[-163,13,gilt],[-160,15],[-132,15,steel],
        [-118,15],[118,15],[132,15,steel],[160,15],[163,13,gilt],[163,0]],12)
    }else{
      cap(x,1.11,.052*s,.032,.009,gilt,14)
      cap(x,1.11,.058*s,.021,.005,dull,12)
    }
  }
  const start=p.length
  if(kind!=='pull')for(const s of [-1,1]){
    if(kind==='knob'){
      cast(x,1.11,0,s,[[58,14,steel],[65,13,dull],[70,14,gilt],[75,21],[83,26],
        [94,28],[103,26],[112,21],[117,15,gilt],[118,11,dull],[120,9],[120,0]],16)
      // The asymmetrical thumb slot makes rotation of the ball legible.
      part(x,1.11,.1205*s,.004,.015,.002,0x392c1a)
    }else{
      cast(x,1.11,0,s,[[59,15,dull],[63,15,gilt],[70,13,steel],[94,13],[102,11],[105,6],[105,0]],12)
      cast(x,1.11,.093*s,2,[[5,10,steel],[19,12],[105,12],[117,13,gilt],[124,13],[129,10],[131,0]],12)
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',p,3],['normal',n,3],['color',colors,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(indices)
  // The shelter entry keeps its own PBR finish. It has linear colours,
  // independent of the square-root encoding on batched room fittings.
  const finish=material.clone()
  finish.defines={...material.defines}
  finish.vertexColors=true
  const mesh=new T.Mesh(g,finish)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return new Spindle(kind,x,g,start)
}
