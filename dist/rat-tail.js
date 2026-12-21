// The vertebrae follow a damped chain in world space. A half-step ring
// between each joint smooths the bend without more collision queries.
import * as T from 'three'
const V=T.Vector3,{sin,cos,PI,sqrt}=Math,{smoothstep,clamp}=T.MathUtils
const links=12,sides=10,rows=links*2,stride=sides+1
const radius=t=>.00078+.00441*(1-t*t*.41-t*.59)+.00137*Math.max(0,1-t*8)
const materials=new WeakMap()

// Stagger the edges of individual scales around each annulus. Wrap the
// height differences across both seams before generating the mip chain.
function scales(nav){
  if(materials.has(nav))return materials.get(nav)
  const w=128,h=128,n=w*h
  const map=new Uint8Array(n*4),normal=new Uint8Array(n*4),relief=new Float32Array(n)
  let seed=191274
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=x*2*PI/w,b=y*2*PI/h
    const v=y*14/h+.084*sin(4*a+b)+.035*sin(8*a-2*b)+.037*noise()
    const u=x*18/w+Math.floor(v)*.5+.075*sin(2*a+5*b)+.04*noise()
    const i=y*w+x,s=v-Math.floor(v),t=u-Math.floor(u)
    const ridge=Math.pow(4*s*(1-s),.42)*(.43+.57*Math.pow(4*t*(1-t),.47))
    const spot=.051*sin(a*8+3*b)+.031*cos(a*18-b*6)
    const hue=.69+.36*ridge+.112*s+spot+.14*noise()
    relief[i]=ridge+.095*s+.09*noise()
    map[i*4]=169*hue;map[i*4+1]=127*hue;map[i*4+2]=113*hue;map[i*4+3]=255
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    const dx=relief[y*w+(x+w-1)%w]-relief[y*w+(x+1)%w]
    const dy=relief[(y+h-1)%h*w+x]-relief[(y+1)%h*w+x]
    const inv=127/sqrt(dx*dx+dy*dy+1)
    normal[i*4]=128+inv*dx;normal[i*4+1]=128+inv*dy;normal[i*4+2]=128+inv;normal[i*4+3]=255
  }
  function tile(bytes){
    const t=new T.DataTexture(bytes,w,h)
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
    return t
  }
  const albedo=tile(map);albedo.colorSpace=T.SRGBColorSpace
  const m=new T.MeshStandardMaterial({map:albedo,normalMap:tile(normal),normalScale:new T.Vector2(.54,.66),roughness:.62,vertexColors:true})
  m.name='Caudal scales'
  materials.set(nav,m)
  return m
}

export function ratTail(root,nav){
  const joints=Array.from({length:links+1},()=>new V()),old=joints.map(()=>new V())
  const line=Array.from({length:rows+1},()=>new V())
  const start=new V(),target=new V(),tangent=new V(),across=new V(),up=new V()
  let clock=0,previous=0,hand=1
  const g=new T.BufferGeometry(),count=(rows+1)*stride
  const pos=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const norm=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const col=new T.BufferAttribute(new Uint8Array(3*count),3,true)
  const uv=new T.BufferAttribute(new Float32Array(2*count),2)
  const cx=[],cy=[],index=[]
  for(let j=0;j<=sides;j++){
    cx.push(cos(2*PI*j/sides));cy.push(sin(2*PI*j/sides))
  }
  for(let i=0;i<=rows;i++){
    const t=i/rows
    const rootFade=smoothstep(t,0,.21),pink=smoothstep(t,.33,1)
    for(let j=0;j<=sides;j++){
      const a=i*stride+j,ao=.8+.08*sin(i*.91)+.1*cy[j]
      col.setXYZ(a,ao*(.31+.61*rootFade+.08*pink),ao*(.26+.56*rootFade+.16*pink),ao*(.22+.56*rootFade+.19*pink))
      uv.setXY(a,j/sides,t*8.5)
    }
  }
  // Both meshes use the same ring centres so changing quality can't
  // move the tip or change the motion of a dragging tail.
  function faces(step){
    for(let i=0;i<rows;i+=step)for(let j=0;j<sides;j+=step){
      const a=i*stride+j,b=a+step,c=a+step*stride
      index.push(a,b,c,b,c+step,c)
    }
    for(let j=step;j<sides-step;j+=step)index.push(rows*stride,rows*stride+j,rows*stride+j+step)
  }
  faces(1)
  const full=index.length
  faces(2)
  g.setIndex(index)
  g.setAttribute('position',pos);g.setAttribute('normal',norm);g.setAttribute('color',col);g.setAttribute('uv',uv)
  g.boundingSphere=new T.Sphere(new V(0,.05,-.1),.273)
  const mesh=new T.Mesh(g,scales(nav))
  mesh.name='Tail';mesh.receiveShadow=true
  root.add(mesh)

  function skin(r,near,c,s){
    for(let j=0;j<=links;j++){
      const p=joints[j],x=p.x-r.x,z=p.z-r.z
      line[2*j].set(x*c-z*s,p.y-r.y,x*s+z*c).multiplyScalar(1/r.scale)
    }
    if(near)for(let i=1;i<rows;i+=2){
      const a=line[i-1],b=line[i+1],pre=line[Math.max(0,i-3)],next=line[Math.min(rows,i+3)]
      line[i].addVectors(a,b).multiplyScalar(.5625).addScaledVector(pre,-.0625).addScaledVector(next,-.0625)
    }
    const step=near?1:2
    for(let i=0;i<=rows;i+=step){
      tangent.subVectors(line[Math.min(rows,i+step)],line[Math.max(0,i-step)]).normalize()
      if(!tangent.lengthSq())tangent.set(0,0,-1)
      across.set(tangent.z,0,-tangent.x).normalize()
      if(!across.lengthSq())across.set(1,0,0)
      up.crossVectors(tangent,across)
      const p=line[i],size=i===rows?.00037:radius(i/rows)
      for(let j=0;j<=sides;j+=step){
        const x=cx[j]*across.x+cy[j]*up.x,y=cy[j]*up.y,z=cx[j]*across.z+cy[j]*up.z
        const k=i*stride+j
        pos.setXYZ(k,p.x+size*x,p.y+size*y,p.z+size*z)
        norm.setXYZ(k,x,y,z)
      }
    }
    g.setDrawRange(near?0:full,near?full:index.length-full)
    pos.needsUpdate=norm.needsUpdate=true
  }

  // Damped Verlet motion with a bend limit per joint. The tip keeps
  // following the path around corners even after the animal has stopped.
  return function update(r,pose,dt,near,reset){
    const {tail,hip}=pose,scale=r.scale,c=cos(r.yaw),s=sin(r.yaw)
    const length=.205*scale/links
    target.set(r.x+scale*(c*tail.x+s*tail.z),r.y+scale*tail.y,r.z+scale*(c*tail.z-s*tail.x))
    reset=reset||!previous||target.distanceToSquared(joints[0])>.085
    if(!reset&&dt<=0){skin(r,near,c,s);return}
    if(reset){
      clock=(r.seed*23.47)%41
      hand=sin(2.9+clock*2)<0?-1:1
      joints[0].copy(target)
    }
    start.copy(joints[0])
    const elapsed=clamp(dt,0,.083)
    const steps=reset||!dt?1:Math.ceil(elapsed*80)
    const h=reset?1/60:elapsed/steps
    const yaw=r.yaw+clamp((hip.x-tail.x)/.055,-.34,.34)
    const relaxed=1-smoothstep(r.speed,.025,.56)
    for(let k=1;k<=steps;k++){
      clock+=h
      const lag=reset?0:Math.min(1.6,h/previous)*Math.exp(-h*(108+32*relaxed))
      joints[0].lerpVectors(start,target,k/steps)
      let dx=-sin(yaw),dz=-cos(yaw),slope=clamp((tail.y-.004)/.071,.14,.76)
      let floor=r.y
      for(let i=1;i<=links;i++){
        const t=i/links,p=joints[i],a=joints[i-1],b=old[i]
        const x=p.x+(p.x-b.x)*lag-a.x,z=p.z+(p.z-b.z)*lag-a.z
        const y=p.y+(p.y-b.y)*lag-9.81*h*h
        b.copy(p)
        const bend=hand*(.079+.139*t+.016*sin(clock*1.84+t*3.6))*relaxed
        const turn=reset?bend:clamp(Math.atan2(dx*z-dz*x,dx*x+dz*z),-.71,.71)
        const stiffness=i===1?.87:i===2?.56:(1-Math.exp(-h*(9+12*relaxed)))
        const angle=turn+(bend-turn)*stiffness
        const nx=dx*cos(angle)-dz*sin(angle)
        dz=dz*cos(angle)+dx*sin(angle);dx=nx
        const rad=radius(t)*scale
        const lift=i===1?.85:i<4?.54:.06
        const high=a.y-length*slope
        const drop=clamp(Math.max(floor+rad,reset?high:y+(high-y)*lift)-a.y,-.82*length,.82*length)
        const span=sqrt(length*length-drop*drop)
        p.set(a.x+dx*span,a.y+drop,a.z+dz*span)
        // Slide around a corner rather than snapping each vertebra to a
        // coarse cell centre. Continue on the side favoured by inertia.
        const margin=Math.max(.005,rad)
        if(!nav.clear(p.x,p.z,margin)){
          const side=dx*z-dz*x>0?1:-1
          let free=false
          for(let j=1;j<=16;j++){
            const arc=side*(j%2?1:-1)*Math.ceil(j/2)*.39
            const tx=dx*cos(arc)-dz*sin(arc),tz=dx*sin(arc)+dz*cos(arc)
            const ax=a.x+tx*span,az=a.z+tz*span
            if(nav.clear(ax,az,margin)){
              p.x=ax;p.z=az;free=true
              break
            }
          }
          if(!free)nav.project(p,margin)
        }
        floor=nav.height(p.x,p.z)
        p.y=Math.max(p.y,floor+rad)
        slope=clamp((a.y-p.y)/length,0,.83)
        const vx=p.x-a.x,vz=p.z-a.z,n=vx*vx+vz*vz
        if(n>.000004){
          const inv=1/sqrt(n)
          dx=vx*inv;dz=vz*inv
        }
        if(reset)b.copy(p)
      }
      if(h>0)previous=h
    }
    skin(r,near,c,s)
  }
}
