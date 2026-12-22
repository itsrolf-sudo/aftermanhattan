import * as T from 'three'

// Drop the emptied vessel out of the grip. Four small reusable buffers
// keep labels and crushed profiles independent of the next held object.
// These are local set dressing, never new food or collidable obstacles.
export function empties(k,shell,recipes,recipe){
  const src=shell.geometry,keys=Object.keys(src.attributes)
  let vertices=0,indices=0
  for(const m of Object.values(recipes))if(m.shell){
    vertices=Math.max(vertices,m.shell.end-m.shell.first)
    indices=Math.max(indices,m.shell.count)
  }
  const slots=Array.from({length:4},()=>{
    const g=new T.BufferGeometry()
    for(const key of keys){
      const a=src.attributes[key]
      g.setAttribute(key,new T.BufferAttribute(new a.array.constructor(vertices*a.itemSize),
        a.itemSize,a.normalized).setUsage(T.DynamicDrawUsage))
    }
    g.setIndex(new T.Uint16BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage))
    g.boundingSphere=new T.Sphere(new T.Vector3(),.17)
    const mesh=new T.Mesh(g,shell.material)
    mesh.name='Discarded packaging'
    mesh.visible=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
    k.scene.add(mesh)
    return {mesh,from:new T.Vector3(),to:new T.Vector3(),active:false}
  })
  let next=0,started=false
  k.tick((time,dt,wind,feet)=>{
    if(!started)return
    for(const slot of slots){
      if(!slot.active)continue
      const {mesh,to}=slot
      mesh.visible=to.distanceToSquared(feet)<81
      if(slot.age>=.9)continue
      const t=slot.age=Math.min(.9,slot.age+dt)
      const u=Math.min(1,t/slot.fall),b=Math.min(1,Math.max(0,(t-slot.fall)*6))
      mesh.position.lerpVectors(slot.from,to,u)
      mesh.position.y=slot.from.y+(to.y-slot.from.y)*u*u+slot.rebound*4*b*(1-b)
      mesh.rotation.set(u*Math.PI*.5,slot.angle,0,'YXZ')
      mesh.updateMatrix()
    }
  })
  return function release(a,feet,yaw,floors,walls){
    const m=recipe(a.item)
    if(!a.held||!m.shell||m===recipes.meal)return
    const slot=slots[next],{mesh,from,to}=slot
    // Only use solid, level footing. Keep away from the edge of a dock,
    // steps, walls, other discarded vessels and the player's path.
    let clear=false
    for(let j=0;j<8&&!clear;j++){
      const angle=yaw-1.12-j*2.4
      const x=feet.x-Math.sin(angle)*.31,z=feet.z-Math.cos(angle)*.31
      clear=floors(x,z).some(f=>Math.abs(f.y-feet.y)<.015&&
        Math.abs(x-f.x)+.13<f.dx&&Math.abs(z-f.z)+.13<f.dz)
      if(!clear)continue
      if(walls(x,z).some(w=>w.y+w.dy>feet.y+.018&&w.y-w.dy<feet.y+.3&&
        Math.abs(x-w.x)<w.dx+.12&&Math.abs(z-w.z)<w.dz+.12)||
        slots.some(other=>other!==slot&&other.active&&Math.abs(other.to.y-feet.y)<.16&&
        (other.to.x-x)**2+(other.to.z-z)**2<.064)){clear=false;continue}
      to.set(x,feet.y,z)
      slot.angle=angle+.4
    }
    if(!clear)return
    const g=mesh.geometry,{first,end,start,count}=m.shell
    for(const key of keys){
      const attr=src.attributes[key],out=g.attributes[key],n=attr.itemSize
      out.array.set(attr.array.subarray(first*n,end*n))
      out.needsUpdate=true
    }
    for(let i=0;i<count;i++)g.index.array[i]=src.index.array[start+i]-first
    g.index.needsUpdate=true
    g.setDrawRange(0,count)
    mesh.scale.copy(shell.scale)
    const fold=m.lid==='tear'
    if(fold)mesh.scale.z*=.45
    const pos=g.attributes.position
    let contact=0
    for(let j=0;j<end-first;j++)contact=Math.max(contact,pos.getZ(j))
    to.y+=contact*mesh.scale.z+.001
    from.copy(a.held).sub(feet)
    const factor=Math.min(1,.24/(Math.hypot(from.x,from.z)||1))
    from.x*=factor;from.z*=factor
    from.y=T.MathUtils.clamp(from.y,.23,1.37)
    from.add(feet)
    slot.fall=Math.sqrt(2*(from.y-to.y)/9.81)*(fold?1.15:1)
    slot.rebound=fold?.005:.028
    slot.age=0;slot.active=started=true
    next=(next+1)%slots.length
  }
}
