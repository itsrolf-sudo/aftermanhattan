import * as T from 'three'

// Populate depth with large, solid surfaces before shading cloth, worn
// metal and reflected room light. One position-only draw shares the main
// depth attachment. No extra scene pass, colour target or proxy boxes.
// Only include the original triangles from rigid, front-sided materials.
export function interiorDepth(k,camera){
  // One world-space vertex store and a single reusable draw. The three
  // regions are mutually exclusive. Only scan the active region and
  // reserve enough index space for the largest possible submission.
  const positions=[],regions=[[],[],[]],capacity=[0,0,0]
  // Each portion or mattress can invalidate the cached depth draw without
  // duplicating its mesh. Fixed and untouched faces still block overdraw.
  let active=null
  function invalidate(){active=null}
  for(const b of k.partitions){
    const mesh=b.mesh,m=mesh.material
    const flat=!!mesh.parent.flat,shop=!flat&&mesh.parent.name.startsWith('Inside ')
    // The plank shader only changes UVs and relief. Its actual outline,
    // including the gaps between planks, is rigid. Omit the floating
    // walkway, leaf and film animations and any replaceable index sets.
    const street=mesh.parent.name==='Walks'||mesh.parent.name.startsWith('Tenements ')
    if((!b.house&&!flat&&!street&&!shop)||m.side!==T.FrontSide||m.transparent||m.alphaTest||!m.depthWrite||
       !m.isMeshStandardMaterial||m===k.mats.film||
       (m.onBeforeCompile!==T.Material.prototype.onBeforeCompile&&!m.wearMap))continue
    const region=street?0:flat||shop?1:2
    const threshold=shop?.000064:flat?.0016:street?.0036:.00020736
    const p=mesh.geometry.attributes.position.array,{starts,elements:source}=b
    const owners=b.perishable
    const moving=owners&&new Uint32Array(p.length/3)
    if(moving)for(let n=0;n<owners.length;n++){
      const span=owners[n]
      moving.fill(n+1,span.start,span.stop)
    }
    const base=positions.length/3
    for(const c of b.groups){
      if(c.simple||c.limitDistance<(flat?58:shop?9:35))continue
      const ranges=[]
      let mask=0
      for(let j=c.first;j<c.last;j+=2){
        const end=starts[j+2]
        let first=positions.length/3,owner=0
        for(let i=starts[j];i<end;i+=3){
          const a=3*source[i],b=3*source[i+1],d=3*source[i+2]
          const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
          const u=p[d]-p[a],v=p[d+1]-p[a+1],w=p[d+2]-p[a+2]
          // Use the original rigid counter, shelf and package faces as
          // occluders. The small threshold is only for shop furnishings.
          // A 10 × 8 cm panel can cover a large part of a close-up.
          if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<threshold)continue
          const next=moving?moving[source[i]]:0
          if(next!==owner){
            const stop=positions.length/3
            if(stop>first)ranges.push(starts[j+1],first,stop,owner)
            first=stop;owner=next
            if(next)owners[next-1].item.invalidateDepth=invalidate
          }
          positions.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[d],p[d+1],p[d+2])
        }
        if(positions.length/3===first)continue
        mask|=starts[j+1]
        ranges.push(starts[j+1],first,positions.length/3,owner)
      }
      if(mask)regions[region].push({mesh,c,ranges,mask,owners,state:-1})
    }
    capacity[region]+=positions.length/3-base
  }
  const g=new T.BufferGeometry()
  const p=new T.Float32BufferAttribute(positions,3)
  p.onUpload(function(){this.array=null})
  const limit=Math.max(...capacity)
  const indices=p.count<65536?new Uint16Array(limit):new Uint32Array(limit)
  g.setAttribute('position',p)
  g.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage))
  g.computeBoundingSphere()
  const depth=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false,fog:false}))
  depth.name='Opaque coverage'
  depth.layers.set(1)
  depth.renderOrder=-24
  depth.matrixAutoUpdate=false
  depth.visible=false
  k.scene.add(depth)
  function update(reselected=true){
    const eye=camera.position
    const room=eye.y>1.16&&eye.y<4.75&&Math.abs(eye.x)>10.22&&Math.abs(eye.x)<20.72
    const street=eye.y>.05&&eye.y<14.5&&Math.abs(eye.x)<10.22&&eye.z<18.8&&eye.z> -100
    if(!street&&!room&&(eye.y<1.62||eye.y>17.45||Math.abs(eye.x)>8.36||eye.z<19.34||eye.z>31.66))return
    const cells=regions[street?0:room?1:2]
    let dirty=active!==cells
    // A cached selection preserves the rigid geometry and visibility
    // masks. Only optional early depth can be reused, never final colour.
    if(!dirty&&!reselected){depth.visible=g.drawRange.count>0;return}
    active=cells
    for(const job of cells){
      const {mesh,c,mask}=job
      const bits=mesh.parent.visible&&mesh.visible&&
        mesh.material.visible&&c.state>0&&(!street||Math.abs(eye.z-c.z)<32+c.r)&&
        (!room||mesh.parent.userData.bounds.containsPoint(eye))?c.state&mask:0
      if(job.state!==bits){dirty=true;job.state=bits}
    }
    if(dirty){
      let n=0
      for(const {state,ranges,owners} of cells)if(state){
        for(let j=0;j<ranges.length;j+=4)if(state&ranges[j]){
          const owner=ranges[j+3]
          if(owner){
            const item=owners[owner-1].item
            if(item.taken||item.load)continue
          }
          for(let i=ranges[j+1];i<ranges[j+2];i++)indices[n++]=i
        }
      }
      g.setDrawRange(0,n)
      if(n){
        g.index.clearUpdateRanges()
        g.index.addUpdateRange(0,n)
        g.index.needsUpdate=true
      }
    }
    depth.visible=g.drawRange.count>0
  }
  return {depth,update}
}
