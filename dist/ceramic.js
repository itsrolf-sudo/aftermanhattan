import * as T from 'three'

// Precompute the cracked tile field with tools/bake-tile.cjs. The two
// images have a common grout datum and roughness in the normal alpha.
export function ceramic(){
  const loader=new T.TextureLoader()
  function field(name){
    const t=loader.load('assets/'+name+'.webp')
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
    return t
  }
  const map=field('glaze');map.colorSpace=T.SRGBColorSpace
  const stone=new T.MeshStandardMaterial({map,normalMap:field('glaze-n')})
  stone.defines.TT_TILE=1
  stone.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      'float roughnessFactor=texture2D(normalMap,vNormalMapUv).a;')
  }
  return stone
}

// The same relief runs through all three commercial interiors. Keep the
// physical pitch and grout lines aligned. Select independent two-by-two
// portions at tile boundaries and bake foot traffic and salt into vertices.
export function tiledFloor(k){
  const {x,z}=k.world(0,0,0)
  const coffee=z< -40,deli=x>0&&!coffee
  const tint=coffee?0xe8d9c2:deli?0xcfdad9:0xfadfbd
  const across=19,deep=18,dx=11.70/across,dz=10.98/deep
  const pos=[],col=[],tex=[],ix=[]
  let seed=coffee?8307:deli?7861:427
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<deep;j++)for(let i=0;i<across;i++){
    const first=pos.length/3
    const u=2*Math.floor(rand()*4),v=2*Math.floor(rand()*4)
    const rot=rand()<.5,patch=rand()<.043
    // A contrasting perimeter was laid in two courses under the old
    // storefronts. Keep the overlay on the tile, with no extra face.
    const border=i===1||i===across-2||j===1||j===deep-2
    const inset=border&&!patch&&i&&j&&i<across-1&&j<deep-1
    const glaze=inset?(deli?[.34,.59,.57]:coffee?[.52,.36,.31]:[.33,.46,.52]):patch?[.55,.61,.68]:[1,1,1]
    for(let n=0;n<4;n++){
      const a=n%2,b=n>>1,X=-5.85+dx*(i+a),Z=-.01-dz*(j+b)
      pos.push(X,1,Z)
      tex.push((u+2*(rot?1-a:a))/8,(v+2*(rot?1-b:b))/8)
      const bay=Math.abs(X+1.59+.12*Math.sin(2.16*Z))
      const tread=Math.max(0,1-bay*.72)*Math.max(0,1+Z*.25)
      const tide=Math.max(0,1+Z*.4)*(.61+.24*Math.sin(2.1*X)+.11*Math.sin(X*11.4+Z))
      const edge=Math.min(1,(5.85-Math.abs(X))*1.74,(Z+10.99)*1.66)
      const dark=(.99-.27*tread-.37*tide)*(.59+.41*edge)
      col.push(dark*glaze[0],dark*glaze[1]*(1-.12*tide),dark*glaze[2]*(1-.19*tide-.12*tread))
    }
    ix.push(first,first+1,first+2,first+2,first+1,first+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(ix);g.computeVertexNormals()
  k.mesh(g,0,0,0,tint,k.mats.tile)
}
