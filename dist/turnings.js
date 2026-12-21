// A second winding through the SAME rings, including both vertices at
// a UV seam. The silhouette and anchors stay fixed across the switch.
// Cylinders are indexed in courses, wheels and sacks in radial slices.
export function turning(g,segments,profile,radial=false){
  const n=radial?g.attributes.position.count/(segments+1):segments+1
  const slot=(i,j)=>radial?i*n+j:j*n+i
  const a=[]
  for(let j=1;j<profile.length;j++)for(let i=0;i<segments;i+=2){
    const l=profile[j-1],r=profile[j],end=Math.min(segments,i+2)
    const x=slot(i,l),y=slot(end,l),z=slot(end,r),w=slot(i,r)
    a.push(x,y,z,x,z,w)
  }
  g.userData.farIndex=new Uint16Array(a)
  return g
}
