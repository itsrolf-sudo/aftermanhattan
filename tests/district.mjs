// Node 24+. Test the playable layout against the last release and check the
// light-field channels independently of the GPU. See README for dependencies.
import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {createHash} from 'node:crypto'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
async function snapshot(base){
  const {createKit}=await import(new URL('kit.js',base))
  const {district}=await import(new URL('city.js',base))
  const k=createKit(new T.Scene())
  district(k);k.batch()
  // Include the salvaged objects and pole footings in the layout check
  // when the paired release already contains the dock survey.
  const original=b=>process.env.PROPS==='1'||!b.salvage
  const map={walls:k.walls.filter(original),floors:k.floors,ramps:k.ramps,ladders:k.ladders,
    doors:k.doors.map(d=>[d.root.position,d.w,d.h,d.angle,d.t,d.goal,d.glass]),
    pilings:k.pilings.filter(original),lights:k.lights,shelters:k.audioShelters,seed:[k.rand()]}
  const layout={}
  for(const [key,list] of Object.entries(map)){
    assert(list.length>0)
    layout[key]=createHash('sha256').update(JSON.stringify(list)).digest('hex')
  }
  let bytes=0,texels=0,triangles=0
  const geometry=new Set(),textures=new Set()
  k.scene.traverse(o=>{
    const g=o.geometry
    if(g&&!geometry.has(g)){
      geometry.add(g)
      for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
      bytes+=g.index?.array.byteLength||0
      triangles+=(g.index?.count||g.attributes.position.count)/3
    }
    for(const t of Object.values(o.material||{})){
      if(t?.isTexture&&t.image?.width&&!textures.has(t)){
        textures.add(t)
        texels+=t.image.width*t.image.height
      }
    }
  })
  console.log({geometry:geometry.size,triangles,bytes,texels})
  // Count distinct world buffers and in-memory painted maps once. File
  // textures and dynamic systems are outside this static district budget.
  if(base.href===new URL('../dist/',import.meta.url).href){
    // Measure the new local assets separately from the rest of the city.
    // Their shared materials span the dock and dive groups.
    let quay=0,sets=0
    const stock=new Set(['haul','galvanized','pulp','saddle','film','tire','wharf'].map(x=>k.mats[x]))
    k.scene.traverse(o=>{
      if(stock.has(o.material)){
        sets++;quay+=o.geometry.index.count/3
      }
    })
    assert(sets>0&&sets<=14&&quay<115000)
    assert(geometry.size-sets<=540&&triangles-quay<1600000,'City mesh budget exceeded')
    assert(geometry.size<=552&&triangles<1640000,'Combined mesh budget exceeded')
    assert(bytes<73*1024*1024&&texels<53*1024*1024,'Static buffer or atlas budget exceeded')
  }
  return layout
}
if(process.env.PAIR_DIST){
  const old=await snapshot(pathToFileURL(path.resolve(process.env.PAIR_DIST)+path.sep))
  const city=await snapshot(new URL('../dist/',import.meta.url))
  assert.deepEqual(city,old)
  console.log('Identical layout and seed for',Object.keys(city).join(', '))
}

const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
async function texture(name,w,h){
  const image=await loadImage(readFileSync(new URL('../dist/assets/'+name+'.webp',import.meta.url)))
  assert.equal(image.width,w);assert.equal(image.height,h)
  const ctx=createCanvas(w,h).getContext('2d')
  ctx.drawImage(image,0,0)
  return ctx.getImageData(0,0,w,h).data
}
for(const name of ['worn_enamel','cotton_duck']){
  const color=await texture(name,512,512),norm=await texture(name+'_n',512,512),packed=await texture(name+'_r',512,512)
  let low=255,high=0,polish=0,tilted=0,metal=0
  for(let i=0;i<color.length;i+=4){
    low=Math.min(low,color[i]);high=Math.max(high,color[i])
    if(packed[i+2]>137)metal++
    if(packed[i+1]<185)polish++
    if(Math.abs(norm[i]-127)>5||Math.abs(norm[i+1]-127)>5)tilted++
  }
  assert(high-low>35&&tilted>200)
  if(name==='worn_enamel')assert(metal>50&&polish>200)
  else assert(metal<10)
  console.log(name,{low,high,polish,tilted,metal})
}
const field=await texture('irradiance',1200,2088)
const sample=(x,y,z)=>{
  const h=Math.floor(y*2.5)
  const u=Math.floor((x+24)*2.5)+h%10*120
  const v=2087-Math.floor((z+102)*2.5)-Math.floor(h/10)*348
  const i=4*(v*1200+u)
  return [...field.slice(i,i+4)]
}
const above=sample(0,19,-14),dock=sample(-4.8,1.5,4),shop=sample(-14,2,-6)
assert(above[0]>dock[0]&&dock[0]>shop[0]+65)
assert(shop[2]>dock[2])
assert(sample(0,8,4)[1]>205)
// The sun-independent aperture response should survive loading and
// premultiplication. Test the actual decode, including the neutral exterior.
// Each bay has a distinct run from its window into the occupied space.
assert.equal(above[3],207)
for(const [side,z,near,back,delta] of [
  [-1,-6,10.4,19,48],[1,-18,10.4,19,48],[1,-56,10.4,19,48],
  [-1,-18,12.6,19,14],[-1,6,11.4,12.6,19],[1,6,10.4,12.6,45],[1,-30,10.4,12.6,45]
]){
  const front=sample(side*near,2.3,z)[3],rear=sample(side*back,2.3,z)[3]
  assert(front<=254&&rear>=143&&front-rear>delta,'Lost daylight gradient at '+[side,z])
}
for(const y of [2.5,6.6,10.5,14.55]){
  assert(sample(3,y,19.6)[3]-sample(3,y,27)[3]>12,'Lost shelter window response at '+y)
}
console.log('Light volume checks passed',{above,dock,shop})

// Rotated box faces span different pairs of dimensions. On timber the
// long axis follows the grain and swaps its two UV coordinates.
{
  const {createKit}=await import('../dist/kit.js')
  const k=createKit(new T.Scene())
  k.stage('Finishes')
  const radii={wood:.007,timber:.006,metal:.0031,iron:.004,cloth:.018,concrete:.012}
  const tint=new T.Color(0x704231)
  for(const material in radii){
    k.box(1,2,3,.42,.11,1.8,tint,material,.08,.36,.16)
    k.plane(3,4,5,1,2,tint,material)
  }
  k.batch()
  const parts=k.sections[0].children
  assert.equal(parts.length,Object.keys(radii).length)
  for(const mesh of parts){
    const mat=Object.keys(radii).find(name=>k.mats[name]===mesh.material)
    const {position,uv,rimSpan,color,normal}=mesh.geometry.attributes
    assert.equal(color.array.BYTES_PER_ELEMENT+rimSpan.array.BYTES_PER_ELEMENT,2)
    assert.equal(rimSpan.count,position.count)
    assert(Math.abs(color.getX(0)**2-tint.r)<.004)
    for(let i=0;i<24;i+=4){
      for(let j of [i+1,i+2]){
        const p=new T.Vector3().fromBufferAttribute(position,i)
        const d=p.distanceTo(new T.Vector3().fromBufferAttribute(position,j))
        const axis=Math.abs(uv.getX(j)-uv.getX(i))>.0001?'getX':'getY'
        const a=rimSpan[axis](i),b=rimSpan[axis](j)
        assert(a===-b&&Math.sign(b)===Math.sign(uv[axis](j)-uv[axis](i)))
        assert(Math.abs(d/2**(Math.abs(a)/8)/radii[mat]-1)<.046)
      }
      const len=new T.Vector3().fromBufferAttribute(normal,i).length()
      assert(Math.abs(1-len)<.007)
    }
    for(let i=24;i<position.count;i++)assert(!rimSpan.getX(i)&&!rimSpan.getY(i))
  }
}
console.log('Wear radius, grain orientation, packed normals and untiled faces passed.')
