import * as T from 'three'

// Intersect the camera with the original displaced water grid. Each
// four-row band has a monotone (but non-uniform) X and Z axis. A plane
// excludes a cell only if its closest corner, including the maximum
// swell in either direction, cannot reach the frustum. Keep the original
// winding and triangle order for both sides of the waterline.
export function floodVisibility(g){
  const {widthSegments:w,heightSegments:h}=g.parameters
  const p=g.attributes.position,original=g.index.array.slice()
  const ranges=new Int32Array(2*Math.ceil(h/4)).fill(-1)
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  const x=new Float32Array(w+1),z=new Float32Array(h+1)
  for(let j=0;j<=w;j++)x[j]=p.getX(j)
  for(let j=0;j<=h;j++)z[j]=p.getZ(j*(w+1))
  g.index.setUsage(T.DynamicDrawUsage)
  // Index of the first grid line not less than a bound.
  function edge(value){
    let i=0,n=w
    while(i<n){
      const m=(i+n)>>1
      if(x[m]<value)i=m+1
      else n=m
    }
    return i
  }
  return camera=>{
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let changed=-1,count=0
    for(let r=0;r<h;r+=4){
      const end=Math.min(h,r+4)
      let lo=x[0],hi=x[w]
      for(let i=0;i<6;i++){
        const plane=frustum.planes[i],n=plane.normal
        const offset=plane.constant+n.z*(n.z>0?z[end]:z[r])+Math.abs(n.y)*.064+.025
        if(n.x>0)lo=Math.max(lo,-offset/n.x)
        else if(n.x<0)hi=Math.min(hi,-offset/n.x)
        else if(offset<0)lo=Infinity
        if(lo>x[w]||hi<x[0])break
      }
      // Snap outwards. The index buffer stays untouched for breathing,
      // small turns, and sub-cell changes in the projected boundaries.
      const first=Math.max(0,(edge(lo)-1)&~3)
      const right=Math.min(w,(edge(hi)+3)&~3)
      const last=first>=right||lo>x[w]||hi<x[0]?0:right
      const index=r>>1
      if(ranges[index]!==first||ranges[index+1]!==last){
        if(changed<0)changed=count
        ranges[index]=first
        ranges[index+1]=last
      }
      if(!last)continue
      const width=(last-first)*6
      if(changed<0){count+=width*(end-r);continue}
      for(let j=r;j<end;j++){
        const start=(j*w+first)*6
        // Avoid allocating one temporary array view for each moving row.
        for(let i=start;i<start+width;i++)g.index.array[count++]=original[i]
      }
    }
    if(changed<0)return
    g.setDrawRange(0,count)
    if(count>changed){
      g.index.clearUpdateRanges()
      // Keep the upload zero-based. Some GLES adapters ignore WebGL2's
      // source offset, so a suffix update can replace nearby triangles
      // with the far end of the canal. Only the packed prefix is live.
      g.index.addUpdateRange(0,count)
      g.index.needsUpdate=true
    }
  }
}
