// Run node tools/bake-lamps.mjs scratch after compiling lamp-depth.cpp there.
import {createRequire,registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,next){return next(id==='three'?three:id,c)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const k=createKit(new T.Scene())
district(k);k.batch()

// Trace the constructed slabs, window reveals, stairs, furniture and
// walls. Glazing, alpha cards, movable doors and dynamic actors transmit.
const faces=[]
let nt=0
for(const group of k.sections){
  if(group.name==='Manhattan'||group.userData.submerged)continue
  for(const mesh of group.children){
    const {geometry:g,material:m}=mesh
    if(!mesh.isMesh||mesh.matrixAutoUpdate||!m.isMeshStandardMaterial||m.transparent||m.alphaTest||!g.index)continue
    const p=g.attributes.position.array,index=g.index.array
    const tri=new Float32Array(index.length*3)
    for(let i=0;i<index.length;i++){
      const at=index[i]*3
      tri[i*3]=p[at];tri[i*3+1]=p[at+1];tri[i*3+2]=p[at+2]
    }
    faces.push(Buffer.from(tri.buffer));nt+=index.length/3
  }
}
const {tile:size,columns:cols}=await import('../dist/fixtures.js')
const sources=k.lights.concat(k.accents),rows=Math.ceil(sources.length/cols)
const records=new Float32Array(sources.flatMap(l=>[
  ...l.pos.toArray(),l.distance,l.control==='fire'?.38:l.distance<2?.046:l.distance<4?.132:.186
]))
const dir=resolve(process.argv[2]),infile=dir+'/sources.bin',outfile=dir+'/depth.bin'
writeFileSync(infile,Buffer.concat([Buffer.from(new Uint32Array([nt,sources.length,size]).buffer),...faces,Buffer.from(records.buffer)]))
execFileSync(dir+'/lamps',[infile,outfile],{stdio:'inherit'})
const data=readFileSync(outfile)
if(data.length!==sources.length*size*size)throw Error('Incomplete lamp visibility field')
const w=cols*size,h=rows*size,canvas=createCanvas(w,h),out=canvas.getContext('2d'),image=out.createImageData(w,h)
for(let i=0;i<data.length;i++){
  const id=Math.floor(i/(size*size)),x=(id%cols)*size+i%size,y=Math.floor(id/cols)*size+Math.floor(i/size)%size
  const j=4*(x+w*(h-1-y))
  image.data.fill(data[i],j,j+3);image.data[j+3]=255
}
out.putImageData(image,0,0)
writeFileSync(new URL('../dist/assets/lamp-depth.webp',import.meta.url),canvas.toBuffer('image/webp',100))
console.log({nt,lamps:sources.length,w,h})
