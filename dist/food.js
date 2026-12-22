import * as T from 'three'

// A single pair of small, mipmapped plates across the district. Each
// ingredient uses the same tile in both. XY holds the tangent slope,
// B holds roughness. No second sample for wetness or a per-object uniform.
const names=['cheese','crust','pepperoni','sauce','pastry','crumb','roll','cocoa',
  'lettuce','slice','ham','tomato','coffee','orange','rice','herbs']
const stock=new WeakMap()
export function foodMaterial(k){
  let m=stock.get(k)
  if(m)return m
  const map=k.loader.load('assets/kitchen.webp')
  map.colorSpace=T.SRGBColorSpace
  const normalMap=k.loader.load('assets/kitchen-n.webp')
  map.anisotropy=normalMap.anisotropy=4
  m=new T.MeshStandardMaterial({map,normalMap,roughness:.63})
  m.name='Fresh produce and cooked food'
  m.defines.TT_KITCHEN=1
  stock.set(k,m)
  return m
}

// Use the local 0..1 layout of a freshly constructed surface. Inset the
// UVs onto the replicated border before applying the district transform.
export function food(k,geometry,tile,x=0,y=0,z=0,color=0xffffff,rx=0,ry=0,rz=0){
  const t=names.indexOf(tile)
  if(t===-1)throw new Error('Unknown ingredient '+tile)
  if(geometry.userData.ingredient!==tile){
    if(geometry.userData.ingredient)throw new Error('Ingredient has baked UVs')
    geometry.userData.ingredient=tile
    const s=(t%4)*.25+.009765625,b=(3-(t>>2))*.25+.009765625
    const uv=geometry.attributes.uv
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,s+.23046875*T.MathUtils.clamp(uv.getX(j),0,1),
        b+.23046875*T.MathUtils.clamp(uv.getY(j),0,1))
    }
  }
  k.mesh(geometry,x,y,z,color,foodMaterial(k),rx,ry,rz)
}
