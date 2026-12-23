import * as T from 'three'

// Portions are part of the existing batched meshes. Record primitive
// boundaries before packing, then resolve final vertex spans *after*
// enclosed faces have been removed. No per-product draw or shader flag.
export function pantry(){
  const stock=[]
  let active=null
  function serving(type,draw,name){
    if(active){draw();return active}
    const item=active={kind:'consume',type,name,pos:new T.Vector3(),parts:[],taken:false}
    try{draw()}finally{active=null}
    if(!item.parts.length)return null
    stock.push(item)
    return item
  }
  function bedding(bed,draw){
    bed.parts??=[]
    active=bed
    try{draw()}finally{active=null}
  }
  function part(b){
    if(!active)return
    const list=b.meals??=[]
    const last=list[list.length-1],end=b.ends.length
    if(last?.item===active&&last.stop===end-2){last.stop=end;return}
    const span={item:active,start:end-2,stop:end}
    list.push(span)
    active.parts.push(span)
  }
  function packed(b,mesh,batch){
    if(!b.meals)return
    const attr=mesh.geometry.attributes.position,arr=attr.array
    const section={mesh,batch}
    // Non-partitioned fittings have no visibility pass to refresh indices.
    if(!batch)mesh.geometry.index.setUsage(T.DynamicDrawUsage)
    for(const part of b.meals){
      const {item}=part
      part.section=section
      const a=part.start=part.start?b.ends[part.start-1]/3:0
      const z=part.stop=b.ends[part.stop-1]/3
      if(z<=a)continue
      if(item.kind==='sleep'){
        attr.setUsage(T.DynamicDrawUsage)
        part.relief=new Float32Array((z-a)*2)
        const c=Math.cos(item.yaw),s=Math.sin(item.yaw)
        for(let i=a,j=0;i<z;i++){
          const x=arr[i*3]-item.pos.x,y=arr[i*3+1],d=arr[i*3+2]-item.pos.z
          const u=x*c-d*s,v=x*s+d*c
          part.relief[j++]=y
          part.relief[j++]=(.032*Math.exp(-5*u*u-8*v*v)+.021*Math.exp(-16*(u-.71)**2-12*(v-.19)**2))*
            T.MathUtils.smoothstep(y-item.pos.y,-.21,-.04)
        }
      }else{
        const bounds=item.bounds??=new T.Box3()
        // Ignore the broad transparent steam cards in the picking bounds.
        if(!mesh.material.transparent||bounds.isEmpty()){
          if(!mesh.material.transparent&&!item.solid){bounds.makeEmpty();item.solid=true}
          for(let i=a*3;i<z*3;i+=3){
            const x=arr[i],y=arr[i+1],w=arr[i+2],{min,max}=bounds
            min.x=Math.min(x,min.x);min.y=Math.min(y,min.y);min.z=Math.min(w,min.z)
            max.x=Math.max(x,max.x);max.y=Math.max(y,max.y);max.z=Math.max(w,max.z)
          }
          bounds.getCenter(item.pos)
        }
      }
    }
    if(batch)batch.perishable=b.meals
  }
  return {stock,serving,bedding,part,packed}
}

// Apply once on removal or restore, across the fine, shelf, shadow and
// reflected streams. Collapse complete triangles to a single index.
// A material can occur in many sections. Touch only the affected ones.
export function collect(items){
  const dirty=new Map()
  for(const item of items){
    if(item.taken)continue
    item.taken=true
    item.invalidateDepth?.()
    item.reveal?.()
    for(const p of item.parts){
      if(p.stop===p.start)continue
      const s=p.section
      // A pickup usually spans a few dozen vertices in a large shelf.
      // Store one interval inline. Only bulk restores or disjoint parts
      // need a lookup, bounded by the first and last affected vertices.
      const box=dirty.get(s)
      if(!box)dirty.set(s,{lo:p.start,hi:p.stop,parts:null})
      else{
        if(!box.parts)box.parts=[box.lo,box.hi]
        box.parts.push(p.start,p.stop)
        box.lo=Math.min(box.lo,p.start)
        box.hi=Math.max(box.hi,p.stop)
      }
    }
  }
  function erase(indices,lo,hi,mask,index){
    let end=0
    for(let i=0;i<indices.length;i+=3){
      const v=indices[i]
      if(v<lo||v>=hi||(mask&&!mask[v-lo]))continue
      end=i+3
      indices[i+1]=indices[i+2]=v
    }
    if(!index||!end)return
    // Keep a single zero-based upload. Some GLES adapters ignore the
    // source offset. Never shrink a pending repack or earlier pickup.
    for(const range of index.updateRanges)end=Math.max(end,range.start+range.count)
    index.clearUpdateRanges()
    index.addUpdateRange(0,end)
    index.needsUpdate=true
  }
  for(const [{mesh,batch},{lo,hi,parts}] of dirty){
    let mask=null
    if(parts){
      mask=new Uint8Array(hi-lo)
      for(let i=0;i<parts.length;i+=2)mask.fill(1,parts[i]-lo,parts[i+1]-lo)
    }
    if(batch){
      erase(batch.elements,lo,hi,mask)
      for(const cell of batch.groups)if(cell.simple)erase(cell.simple,lo,hi,mask)
      batch.castersDirty=true
    }
    const index=mesh.geometry.index
    erase(index.array,lo,hi,mask,index)
  }
}

export function pressBed(bed,weight){
  if(!bed?.parts||bed.load===weight)return
  if(!!bed.load!==!!weight)bed.invalidateDepth?.()
  bed.load=weight
  for(const part of bed.parts){
    if(!part.relief)continue
    const p=part.section.mesh.geometry.attributes.position
    for(let i=part.start,j=0;i<part.stop;i++)
      p.array[3*i+1]=part.relief[j++]-part.relief[j++]*weight
    p.addUpdateRange(3*part.start,3*(part.stop-part.start))
    p.needsUpdate=true
  }
}
