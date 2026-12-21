// Sampling positions avoids applying a stale bake to rebuilt or reordered meshes.
// Round to mm to ignore platform differences in trigonometry.
export function reliefKey(p){
  let h=p.length
  for(let i=0;i<32;i++){
    const j=Math.floor((p.length-1)*i/31)
    h=Math.imul(h^Math.round(p[j]*1000),16777619)
  }
  return (h>>>0).toString(36)
}
