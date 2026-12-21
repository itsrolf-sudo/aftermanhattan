// Verify the production scene consumes every packed mesh and all eight
// receivers have baked contact, skylight and powered light where expected.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {crevices} from '../dist/crevices.js'
import {registerHooks,createRequire} from 'node:module'
import * as T from '../dist/three.module.min.js'
import {reliefKey} from '../dist/relief.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')

const k=createKit(new T.Scene())
const used=new Set(),decode=global.atob
global.atob=s=>{used.add(s);return decode(s)}
try{district(k);k.batch()}finally{global.atob=decode}
let vertices=0
const found=new Set()
for(const g of k.sections)for(const o of g.children){
  const p=o.geometry?.attributes?.position
  if(!p)continue
  const key=reliefKey(p.array),bytes=crevices[key]
  if(!bytes||found.has(key))continue
  assert(used.has(bytes),'unconsumed field '+key)
  assert.equal(Buffer.from(bytes,'base64').length,Math.ceil(p.count/2))
  found.add(key)
  vertices+=p.count
}
assert.equal(found.size,Object.keys(crevices).length,'geometry changed, run tools/bake-courtyard.mjs')
assert(vertices>1800000)
console.log(found.size,'batches,',vertices,'vertices matched')
const image=await loadImage(fileURLToPath(new URL('../dist/assets/penumbra.webp',import.meta.url)))
assert.deepEqual([image.width,image.height],[512,1024])
const canvas=createCanvas(512,1024),g=canvas.getContext('2d')
g.drawImage(image,0,0)
for(let i=0;i<8;i++){
  const {data}=g.getImageData(i%2*256,(3-(i>>1))*256,256,256)
  const lit=[0,0,0]
  for(let j=0;j<data.length;j+=4)for(let c=0;c<3;c++)if(data[j+c]>22)lit[c]++
  console.log('Floor',i,lit)
  assert(lit[0]>128 && lit[0]<65000)
  if(i<7)assert(lit[1]>128 && lit[2]>128)
  else {
    // Only red is sampled on the pier. Chroma subsampling at hard
    // edges can leak into the two unused channels in lossy WebP.
    let spill=0
    for(let j=0;j<data.length;j+=4)spill+=data[j+1]+data[j+2]
    assert(spill/(2*256*256)<2.55,'average spill exceeds 1%')
  }
}
