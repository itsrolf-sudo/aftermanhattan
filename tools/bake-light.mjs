// Regenerate after static geometry, canopies, or fixture positions change.
// Node 24+ and @napi-rs/canvas. The player never runs the solver.
import fs from 'node:fs'
import {registerHooks,createRequire} from 'node:module'
import * as T from '../dist/three.module.min.js'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const context=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>context)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
const k=createKit(new T.Scene())
district(k)
k.batch()

// 40 cm cells. Splat real surface area, not bounding-box volume, so
// grilles, awning cloth and the spaces between treads transmit differently.
const X=120,Z=348,H=60,N=X*Z,L=N*H,scale=2.5
// W is reserved for the aperture integral. A raised encoding floor
// preserves RGB precision on decoders that premultiply the WebP.
const windows=fs.readFileSync(process.argv[2]+'/windows.bin')
if(windows.length!==L)throw Error('Run bake-courtyard before baking the window field')
const area=new Float32Array(L)
const a=new T.Vector3(),b=a.clone(),c=a.clone(),cross=a.clone()
let faces=0
k.scene.updateMatrixWorld()
for(const g of k.sections){
  if(g.name==='Manhattan'||!g.visible)continue
  g.traverseVisible(mesh=>{
    const geometry=mesh.geometry,mat=mesh.material
    if(!geometry||!mat?.isMeshStandardMaterial||mat.transparent||mesh.isInstancedMesh)return
    const p=geometry.attributes.position,index=geometry.index
    const transmission=mat===k.mats.leaf?.36:mat===k.mats.cloth?.74:1
    const vertex=(v,i)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld).multiplyScalar(scale)
    for(let i=0;i<(index?.count||p.count);i+=3){
      vertex(a,i);vertex(b,i+1);vertex(c,i+2)
      b.sub(a);c.sub(a)
      const mag=cross.crossVectors(b,c).length()*.5
      if(mag<.001)continue
      faces++
      const steps=Math.ceil(Math.max(b.length(),c.length())*1.7)
      const energy=transmission*mag/(steps*(steps+1)*.5)
      a.x+=60;a.z+=255
      for(let j=0;j<steps;j++)for(let l=0;l<steps-j;l++){
        const u=(j+.34)/steps,v=(l+.34)/steps
        const x=Math.floor(a.x+b.x*u+c.x*v),y=Math.floor(a.y+b.y*u+c.y*v),z=Math.floor(a.z+b.z*u+c.z*v)
        if(x>=0&&x<X&&z>=0&&z<Z&&y>=0&&y<H)area[x+z*X+y*N]+=energy
      }
    }
  })
}
for(let i=0;i<L;i++)area[i]=Math.exp(-area[i]*1.86)
console.log(faces,'static triangles contributing to light transport')

// Sweep cosine-weighted incident directions from above. Interpolation
// between layers models a widening cone. Each cone carries the transmitted
// radiance from the layer above, with open boundaries at the district edge.
const field=()=>new Float32Array(L)
const sky=field(),open=field(),bulb=field()
let high=new Float32Array(N),low=new Float32Array(N)
const samples=32
for(let ray=0;ray<samples;ray++){
  const angle=ray*2.399963,r=Math.sqrt((ray+.5)/samples)
  const slope=r/Math.sqrt(1-r*r)
  const run=Math.cos(angle)*slope,drift=Math.sin(angle)*slope
  const dx=Math.floor(run),dz=Math.floor(drift),s=run-dx,t=drift-dz
  const offset=dx+X*dz
  high.fill(1)
  for(let h=H-1;h>=0;h--){
    for(let z=0;z<Z;z++)for(let x=0;x<X;x++){
      const i=z*X+x,j=i+offset,l=i+h*N
      const lit=x+dx<0||x+dx>=X-1||z+dz<0||z+dz>=Z-1?1:
        (1-t)*((1-s)*high[j]+s*high[j+1])+t*((1-s)*high[j+X]+s*high[j+X+1])
      low[i]=lit*area[l]
      sky[l]+=lit*(.31+.69*area[l])/samples
    }
    const tmp=high;high=low;low=tmp
  }
}

// Diffuse local visibility and fixture flux through open neighbours. The
// direct term uses the same sources in the per-surface fixture grid.
let source=field(),target=field()
const fixtures=k.lights.concat(k.accents.filter(l=>l.control!=='cooker'))
for(const l of fixtures){
  const {x,y,z}=l.pos
  const power=Math.min(10,l.intensity)*1.62
  const sx=Math.round((x+24)*scale-.5),sz=Math.round((z+102)*scale-.5),sy=Math.round(y*scale-.5)
  if(sx<1||sx>=X-1||sz<1||sz>=Z-1||sy<1||sy>=H-1)continue
  const center=sx+X*sz+N*sy
  for(const n of [0,-1,1,-X,X,-N,N])source[center+n]+=power*(n?.12:.28)
  // Diffuse the downward lobe of shaded lamps before the 40 cm solve.
  // Small lamps otherwise share a voxel with a solid tabletop, losing
  // the bounce from their surrounds behind the shelf.
  if(l.control==='lights'&&z>19){
    const line=y>11.3&&y<11.6&&z>30&&x< -5
    for(let u=-2;u<=2;u++)for(let v=-1;v<=1;v++){
      const j=center+u+X*v
      const f=power/(1+(line?.12:1.45)*u*u+1.3*v*v)
      source[j]+=f*(line?.65:.18)
      source[j-N]+=f*(line?.74:.07)
    }
  }
}
for(let i=0;i<k.halos.length;i+=6){
  const u=Math.floor((k.halos[i]+24)*scale),h=Math.floor(k.halos[i+1]*scale),v=Math.floor((k.halos[i+2]+102)*scale)
  if(u>=0&&u<X&&h>=0&&h<H&&v>=0&&v<Z)source[u+X*v+N*h]+=.56*k.halos[i+4]
}
let air=area.slice(),next=field()
for(let it=0;it<22;it++){
  for(let h=0;h<H;h++)for(let z=1;z<Z-1;z++)for(let x=1;x<X-1;x++){
    const i=x+z*X+h*N,lo=h?i-N:i,hi=h===H-1?i:i+N
    if(it<9){
      const s=(air[i-1]+air[i+1]+air[i-X]+air[i+X]+air[lo]+air[hi])*.166667
      next[i]=(.37+.63*area[i])*(.25+.75*s)
      open[i]+=next[i]/9
    }
    const w=(source[i-1]+source[i+1]+source[i-X]+source[i+X]+source[lo]+source[hi])*.166667
    target[i]=(.29+.71*area[i])*(.91*w+.035*source[i])
    bulb[i]+=(it<3?.095:.27)*target[i]
  }
  if(it<9){const tmp=air;air=next;next=tmp}
  const tmp=source;source=target;target=tmp
}
const canvas=createCanvas(X*10,Z*6),ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height)
for(let h=0;h<H;h++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++){
  const i=x+X*z+N*h
  const dst=4*((h%10)*X+x+(canvas.height-1-Math.floor(h/10)*Z-z)*canvas.width)
  im.data[dst]=255*Math.sqrt(sky[i])
  im.data[dst+1]=255*open[i]
  // Encode the larger return from the glazed hall in the same RGB field.
  const inHouse=z>=303&&z<335&&x>=39&&x<81&&h>=4&&h<43
  const flux=inHouse?bulb[i]*3.8+.046*(.22+.78*open[i]):bulb[i]
  im.data[dst+2]=255*Math.sqrt(flux/(1+flux))
  let window=windows[i]
  if(window!==255){
    let sum=window*6,weight=6
    for(const offset of [-1,1,-X,X,-N,N]){
      const v=windows[i+offset]
      if(v<255&&Math.abs(v-window)<36){sum+=v;weight++}
    }
    window=Math.round(sum/weight)
  }
  im.data[dst+3]=window===255?207:window
}
ctx.putImageData(im,0,0)
const encoded=canvas.toBuffer('image/webp',95)
fs.writeFileSync(process.argv[3]||new URL('../dist/assets/irradiance.webp',import.meta.url),encoded)
console.log('Baked',fixtures.length,'fixtures into',X,Z,H,'cells in',encoded.length,'bytes')
