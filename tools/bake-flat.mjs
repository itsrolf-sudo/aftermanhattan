// Generate the exact static meshes before visibility packing starts.
// node tools/bake-flat.mjs /tmp/flat /tmp/flat-trace [orchard-flat]
import {registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {districtSteps}=await import('../dist/city.js')
const {extent}=await import('../dist/flat-light.js')
const [dir,exe,name='orchard-flat']=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const k=createKit(new T.Scene())
let group
const coords=new Uint32Array(extent*extent),receivers=new Float32Array(coords.length*6)
const pos=new T.Vector3(),u=pos.clone(),v=u.clone(),normal=u.clone(),point=u.clone()
let index=0
function toLocal(p){
  const {x,z,side}=group.flat.address
  return p.set(side*(p.z-z),p.y,-side*(p.x-x))
}
function collect({g,i,x,y,w,h,across,vertex}){
  const p=g.attributes.position
  toLocal(pos.fromBufferAttribute(p,i))
  const {side}=group.flat.address
  normal.fromBufferAttribute(g.attributes.normal,i).normalize()
  normal.set(side*normal.z,normal.y,-side*normal.x)
  if(!vertex){
    toLocal(u.fromBufferAttribute(p,i+(across?1:2))).sub(pos)
    toLocal(v.fromBufferAttribute(p,i+(across?2:1))).sub(pos)
  }else{u.setScalar(0);v.setScalar(0)}
  const du=.001/Math.max(.012,u.length()),dv=.001/Math.max(.012,v.length())
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){
    point.copy(pos).addScaledVector(u,du+a*(1-2*du)/Math.max(1,w-1)).addScaledVector(v,dv+b*(1-2*dv)/Math.max(1,h-1))
    point.toArray(receivers,index*6)
    normal.toArray(receivers,index*6+3)
    coords[index++]=x+a+extent*(y+b)
  }
}
for(const job of districtSteps(k)){
  if(!group){
    group=k.scene.children.find(c=>c.flat?.address.bake===name)
    if(group)group.flat.visit=collect
  }
  if(group?.flat.counts)break
}
if(!index||index>extent*extent)throw Error('Missing or oversize bake')
const tri=[]
for(const mesh of group.children){
  const g=mesh.geometry,m=mesh.material
  if(!m.isMeshStandardMaterial||m.transparent||m.alphaTest||mesh.matrixAutoUpdate)continue
  const p=g.attributes.position
  for(let j=0;j<g.index.count;j++){
    const v=toLocal(point.fromBufferAttribute(p,g.index.array[j]))
    tri.push(v.x,v.y,v.z)
  }
}
console.log(group.flat.counts,tri.length/9,'triangles,',index,'receivers')
const header=new Uint32Array([tri.length/9,index])
writeFileSync(dir+'/in.bin',Buffer.concat([Buffer.from(header.buffer),Buffer.from(new Float32Array(tri).buffer),Buffer.from(receivers.buffer,0,index*24)]))
if(!exe)process.exit(0)
if(exe!=='reuse')execFileSync(exe,[dir+'/in.bin',dir+'/out.bin'],{stdio:'inherit'})
const bytes=readFileSync(dir+'/out.bin'),values=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
if(values.length!==3*index||!values.every(Number.isFinite))throw Error('Invalid light transport')
const image=new Uint8Array(coords.length*3),totals=[0,0,0],peaks=[0,0,0]
for(let i=0;i<index;i++){
  // The solver numbers rows from the UV origin. WebP starts at the top.
  const row=Math.floor(coords[i]/extent)
  const j=3*(coords[i]+(extent-1-2*row)*extent)
  for(let c=0;c<3;c++){
    const x=Math.max(0,values[i*3+c])
    totals[c]+=x;peaks[c]=Math.max(peaks[c],x)
    image[j+c]=Math.round(255*Math.min(1,c===2?x:Math.sqrt(x/(1+x))))
  }
}
console.log('Mean',totals.map(t=>t/index),'peaks',peaks)
execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',extent+'x'+extent,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','4','dist/assets/'+name+'.webp'],{input:image})
