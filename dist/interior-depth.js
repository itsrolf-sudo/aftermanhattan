import * as T from 'three'

// Populate depth with large, solid surfaces before shading cloth, worn
// metal and reflected room light. One position-only draw shares the main
// depth attachment. No extra scene pass, colour target or proxy boxes.
// Only include the original triangles from rigid, front-sided materials.
export function interiorDepth(k,camera){
  // One world-space vertex store and a single reusable draw. The three
  // regions are mutually exclusive. Only scan the active region and
  // reserve enough index space for the largest possible submission.
  const regions=[[],[],[]],capacity=[0,0,0]
  // Keep construction off the JS heap. A shared vertex (e.g. two
  // triangles of a wall panel) needs a single transform in the depth
  // pass. Keep the original index order and the exact float positions.
  let positions=new Float32Array(3*32768),references=new Uint16Array(65536)
  let vertices=0,used=0,origin=0
  // Face seams duplicate vertices for UVs, normals and paint. The
  // colourless depth pass needs only bit-identical position triples.
  // The hash table covers one cell. Entries from earlier cells are
  // stale by construction, so no clearing is needed between cells.
  let slots=new Uint32Array(1024)
  function resize(array,count){
    if(array.buffer.transferToFixedLength)
      return new array.constructor(array.buffer.transferToFixedLength(count*array.BYTES_PER_ELEMENT))
    const next=new array.constructor(count)
    next.set(array.subarray(0,count))
    return next
  }
  function add(p,bits,index){
    const i=index*3,mask=slots.length-1
    const hash=Math.imul(bits[i],73856093)^Math.imul(bits[i+1],19349663)^Math.imul(bits[i+2],83492791)
    let at=(hash^(hash>>>16))&mask,id
    while((id=slots[at])>origin){
      const j=(id-1)*3
      if(positions[j]===p[i]&&positions[j+1]===p[i+1]&&positions[j+2]===p[i+2])break
      at=(at+1)&mask
    }
    if(id<=origin){
      if(3*vertices===positions.length)positions=resize(positions,2*positions.length)
      const j=vertices*3
      positions[j]=p[i];positions[j+1]=p[i+1];positions[j+2]=p[i+2]
      slots[at]=id=++vertices
    }
    // References are local to this cell, independently of city size.
    if(id-origin>65536&&references.BYTES_PER_ELEMENT===2)references=new Uint32Array(references)
    if(used===references.length)references=resize(references,2*references.length)
    references[used++]=id-1-origin
  }
  // Each portion or mattress can invalidate the cached depth draw without
  // duplicating its mesh. Fixed and untouched faces still block overdraw.
  let active=null,wasHigh=false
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
    const bits=new Uint32Array(p.buffer,p.byteOffset,p.length)
    const base=used
    for(const c of b.groups){
      if(c.simple||c.limitDistance<(flat?58:shop?9:35))continue
      origin=vertices
      const count=starts[c.last]-starts[c.first]
      if(2*count>slots.length)slots=new Uint32Array(2**Math.ceil(Math.log2(2*count)))
      const ranges=[]
      let mask=0
      for(let j=c.first;j<c.last;j+=2){
        const end=starts[j+2]
        let first=used,owner=0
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
            const stop=used
            if(stop>first)ranges.push(starts[j+1],first,stop,owner)
            first=stop;owner=next
            if(next)owners[next-1].item.invalidateDepth=invalidate
          }
          add(p,bits,source[i]);add(p,bits,source[i+1]);add(p,bits,source[i+2])
        }
        if(used===first)continue
        mask|=starts[j+1]
        ranges.push(starts[j+1],first,used,owner)
      }
      if(mask)regions[region].push({mesh,c,ranges,mask,owners,origin,state:-1})
    }
    capacity[region]+=used-base
  }
  const g=new T.BufferGeometry()
  slots=null
  references=resize(references,used)
  const p=new T.BufferAttribute(resize(positions,3*vertices),3)
  positions=null
  p.onUpload(function(){this.array.buffer.transferToFixedLength?.(0);this.array=null})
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
    const high=eye.y>=14.5&&eye.y<28&&eye.z<18.8
    const street=eye.y>.05&&eye.y<28&&Math.abs(eye.x)<(high?22:10.22)&&eye.z<18.8&&eye.z> -100
    if(!street&&!room&&(eye.y<1.62||eye.y>17.45||Math.abs(eye.x)>8.36||eye.z<19.34||eye.z>31.66))return
    const cells=regions[street?0:room?1:2]
    let dirty=active!==cells||high!==wasHigh
    wasHigh=high
    // A cached selection preserves the rigid geometry and visibility
    // masks. Only optional early depth can be reused, never final colour.
    if(!dirty&&!reselected){depth.visible=g.drawRange.count>0;return}
    active=cells
    for(const job of cells){
      const {mesh,c,mask}=job
      // At roof height only structural surfaces are large enough to
      // justify early Z. Skip any winding that has a partially culled
      // colour run. No missing panel can cover the opposite building.
      const reach=high?c.limitDistance===Infinity&&Math.abs(eye.z-c.z)<21+c.r:
        !street||Math.abs(eye.z-c.z)<32+c.r
      const eligible=high&&c.end?mask&c.coverage:mask
      const bits=reach&&mesh.parent.visible&&mesh.visible&&
        mesh.material.visible&&c.state>0&&
        (!room||mesh.parent.userData.bounds.containsPoint(eye))?c.state&eligible:0
      if(job.state!==bits){dirty=true;job.state=bits}
    }
    if(dirty){
      let n=0
      for(const {state,ranges,owners,origin} of cells)if(state){
        for(let j=0;j<ranges.length;j+=4)if(state&ranges[j]){
          const owner=ranges[j+3]
          if(owner){
            const item=owners[owner-1].item
            if(item.taken||item.load)continue
          }
          for(let i=ranges[j+1];i<ranges[j+2];i++)indices[n++]=origin+references[i]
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
