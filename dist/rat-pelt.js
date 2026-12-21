import * as T from 'three'

// Shared across the colony. The underside is the only UV seam. Clamp
// length at the nose so its first mip never samples the tail colour.
let pelt
export function ratPelt(){
  if(!pelt){
    const loader=new T.TextureLoader()
    function coat(suffix){
      const t=loader.load('assets/rat_agouti'+suffix+'.webp')
      t.wrapT=T.RepeatWrapping
      t.anisotropy=4
      return t
    }
    const map=coat(''),normalMap=coat('_n')
    map.colorSpace=T.SRGBColorSpace
    pelt={map,normalMap}
  }
  return pelt
}
