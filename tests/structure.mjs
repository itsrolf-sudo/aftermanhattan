// Compare the actual per-camera index intervals against a reference with
// every opaque architectural surface retained. Only the test draws twice.
// Node 24+ with node-gles-webgl2, same setup as renderer.cjs.
import assert from 'node:assert/strict'
import {registerHooks,createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const root=process.env.DIST?pathToFileURL(path.resolve(process.env.DIST)+'/'):new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',root).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const T=await import(three)
const {createKit}=await import(new URL('kit.js',root))
const {district}=await import(new URL('city.js',root))
const {visibility,selectRooms}=await import(new URL('visibility.js',root))
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},
 {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const k=createKit(new T.Scene())
district(k);k.batch()
// Check the two actual room meshes independently of their visibility
// flags. The rear and party walls, ceiling and foundation must meet the
// same planes when switching from the furnished room to its silhouette.
for(const [name,s,z] of [['BODEGA',-1,-6],['127 ORCHARD',-1,-18],['DELI • GROCERY',1,-18],['MERCER COFFEE',1,-56]]){
  const room=k.sections.find(group=>group.name==='Inside '+name)
  assert(room?.silhouette)
  function probe(x,y,d,nx,ny,nz,expected){
    const ray=new T.Raycaster(new T.Vector3(s*x,y,z+d),new T.Vector3(s*nx,ny,nz))
    for(const group of [room,room.silhouette]){
      const hit=ray.intersectObjects(group.children,false).find(h=>!h.object.material.transparent)
      assert(hit&&Math.abs(hit.distance-expected)<.002,group.name+' slab at '+[x,y,d]+' distance '+hit?.distance)
    }
  }
  for(const d of [-5.45,-2,0,2,5.45]){
    for(const y of [1.21,2.68,4.62])probe(22,y,d,-1,0,0,1.01)
    probe(15.5,5.5,d,0,-1,0,.495)
    probe(15.5,-2,d,0,1,0,.52)
  }
  for(const side of [-1,1])probe(15.5,2.68,6.4*side,0,0,-side,.405)
}
const eye=new T.PerspectiveCamera(67,16/9,.055,650),reflection=new T.PerspectiveCamera()
eye.layers.enable(1);reflection.layers.enable(2)
const select=visibility(k,eye)
const W=Number(process.env.SIZE||160),H=W
process.env.LP_NUM_THREADS||='3'
const gl=createRequire(import.meta.url)('node-gles-webgl2').createWebGLRenderingContext({
  width:W,height:H,majorVersion:3,minorVersion:0
})
const program=gl.createProgram()
function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source)
  gl.compileShader(sh)
  assert(gl.getShaderParameter(sh,gl.COMPILE_STATUS),gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
}
shader(gl.VERTEX_SHADER,`
layout(location=0) in vec3 position;
uniform mat4 vp;
uniform float signY;
out float altitude;
void main(){
  vec3 p=position;
  p.y*=signY;
  gl_Position=vp*vec4(p,1.);
  altitude=position.y;
}`)
// 16-bit logarithmic distance, independent of tone, visibility in fog,
// atmospheric scatter, weather and exposure. Compare nearest surfaces.
shader(gl.FRAGMENT_SHADER,`
in float altitude;
uniform float signY,mesh;
out vec4 result;
void main(){
  if(signY<0.&&altitude<.012)discard;
  float n=floor(4096.*log2(1.+1./gl_FragCoord.w));
  result=vec4(floor(n/256.),mod(n,256.),mod(mesh,256.),floor(mesh/256.))/255.;
}`)
gl.linkProgram(program)
assert(gl.getProgramParameter(program,gl.LINK_STATUS),gl.getProgramInfoLog(program))
gl.useProgram(program)
gl.enable(gl.DEPTH_TEST)
gl.disable(gl.DITHER)
gl.clearColor(1,1,1,1)
gl.viewport(0,0,W,H)
const vp=gl.getUniformLocation(program,'vp'),signY=gl.getUniformLocation(program,'signY')
const id=gl.getUniformLocation(program,'mesh')
const meshes=[],groups=new Map(k.partitions.map(b=>[b.mesh,b.groups]))
// A second run can include the full bounds of the masked ironwork plates.
// Keep the default run separate so a truss cannot hide missing brickwork.
const hardware=process.env.HARDWARE==='1'
let plates=0
const sections=k.sections.concat(k.sections.filter(s=>s.silhouette).map(s=>s.silhouette))
for(const section of sections)for(const mesh of section.children){
  const {geometry:g,material:m}=mesh
  if(!mesh.isMesh||mesh.matrixAutoUpdate||!g.index||m.transparent)continue
  if(m.alphaTest&&!(hardware&&m===k.mats.perimeter))continue
  const array=g.index.array,cells=groups.get(mesh)
  let ref=array
  let tiers
  if(cells){
    // Subpixel fittings can legitimately drop out independently. The
    // structural reference cannot include them (even if nearby).
    ref=new array.constructor(array.length)
    let n=0
    for(const c of cells)if(c.limitDistance>=1000){
      if(c.simple)(tiers??=[]).push(c)
      const {runs}=c
      for(let i=1;i<runs.length;i+=2){
        ref.set(runs[i],n);n+=runs[i].length
      }
    }
    ref=ref.subarray(0,n)
    if(!n)continue
  }
  if(m===k.mats.perimeter)plates+=ref.length/3
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,g.attributes.position.array,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
  const complete=gl.createBuffer(),active=gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,complete)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ref,gl.STATIC_DRAW)
  meshes.push({mesh,vao,complete,active,ref,count:ref.length,tiers,type:array.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT})
}
// Compare culling against the complete district at the same tessellation.
// Otherwise every distant wheel is tested against a different silhouette.
// Include every structural cell irrespective of visibility or facing.
function refreshReference(){
  for(const b of meshes){
    if(!b.tiers)continue
    const key=b.tiers.map(c=>Number(!!c.coarse)).join('')
    if(key===(b.key??'0'.repeat(b.tiers.length)))continue
    b.key=key
    const all=new b.ref.constructor(b.mesh.geometry.index.count)
    let n=0
    for(const c of groups.get(b.mesh))if(c.limitDistance>=1000){
      if(c.simple&&c.coarse){
        all.set(c.simple,n);n+=c.simple.length
      }else{
        const {runs}=c
        for(let i=1;i<runs.length;i+=2){
          all.set(runs[i],n);n+=runs[i].length
        }
      }
    }
    b.ref=all.subarray(0,n);b.count=n
    gl.bindVertexArray(b.vao)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.complete)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.ref,gl.STREAM_DRAW)
  }
}
if(hardware)assert(plates>0,'No structural ironwork in reference')
const matrix=new T.Matrix4(),frustum=new T.Frustum(),reflectionVP=new T.Matrix4()
const ref=new Uint8Array(4*W*H),test=new Uint8Array(ref.length)
function frontOnly(batch,cam){
  const points=batch.mesh.geometry.attributes.position.array,ids=batch.ref
  const result=new ids.constructor(ids.length)
  const e=eye.position.clone(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  if(cam===reflection)e.y=-e.y
  let j=0
  for(let i=0;i<ids.length;i+=3){
    a.fromArray(points,3*ids[i])
    b.fromArray(points,3*ids[i+1]).sub(a)
    c.fromArray(points,3*ids[i+2]).sub(a)
    if(b.cross(c).dot(a.sub(e))<0){
      result[j++]=ids[i];result[j++]=ids[i+1];result[j++]=ids[i+2]
    }
  }
  return result.subarray(0,j)
}
function draw(cam,reference,exact=false){
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  for(let i=0;i<meshes.length;i++){
    const {mesh,vao,complete,active,count,type}=meshes[i]
    if(!mesh.parent.visible)continue
    const g=mesh.geometry
    if(!reference&&(!mesh.visible||!mesh.layers.test(cam.layers)||!frustum.intersectsObject(mesh)))continue
    gl.bindVertexArray(vao)
    if(mesh.material.side===T.DoubleSide)gl.disable(gl.CULL_FACE)
    else {
      gl.enable(gl.CULL_FACE)
      gl.cullFace(mesh.material.side===T.BackSide?gl.FRONT:gl.BACK)
    }
    gl.uniform1f(id,i)
    if(exact&&mesh.material.side===T.FrontSide){
      const tris=frontOnly(meshes[i],cam)
      if(!tris.length)continue
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,active)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tris,gl.STREAM_DRAW)
      gl.drawElements(gl.TRIANGLES,tris.length,type,0)
    }else if(reference||!groups.has(mesh)){
      if(!reference){
        mesh.onBeforeRender(null,null,cam)
        if(!g.drawRange.count)continue
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,complete)
      gl.drawElements(gl.TRIANGLES,count,type,0)
    }else{
      mesh.onBeforeRender(null,null,cam)
      const {start,count:n}=g.drawRange
      assert(start>=0&&n>=0&&(start+n)<=g.index.count)
      if(!n)continue
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,active)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.index.array.subarray(start,start+n),gl.STREAM_DRAW)
      gl.drawElements(gl.TRIANGLES,n,type,0)
    }
  }
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,reference?ref:test)
  assert.equal(gl.getError(),gl.NO_ERROR)
}
let frames=0,lost=0,checked=0,failed=0,passes=0
const feet=new T.Vector3()
function check(label,x,y,z,yaw,pitch,aspect=16/9,both=true,q=frames%3,reuse=false){
  eye.position.set(x,y,z)
  eye.aspect=aspect
  eye.fov=aspect<1?79:Math.min(67,360/Math.PI*Math.atan(1.7/aspect))
  eye.rotation.set(pitch,yaw,reuse?0:.036*Math.sin(frames),'YXZ')
  eye.updateProjectionMatrix();eye.updateMatrixWorld()
  const changed=selectRooms(k.sections,feet.copy(eye.position).setY(y-1.67),q)
  for(const room of k.sections)if(room.silhouette)assert.notEqual(room.visible,room.silhouette.visible)
  select(!reuse&&frames%5===0,q,changed)
  refreshReference()
  for(const cam of both?[eye,reflection]:[eye]){
    passes++
    const mirror=cam===reflection
    matrix.copy(eye.projectionMatrix)
    if(mirror){
      matrix.elements[0]*=[.79,.835,.866][q]
      matrix.elements[5]*=[.79,.835,.866][q]
    }
    matrix.multiply(eye.matrixWorldInverse)
    frustum.setFromProjectionMatrix(mirror?reflectionVP.copy(matrix).scale(new T.Vector3(1,-1,1)):matrix)
    gl.uniformMatrix4fv(vp,false,new Float32Array(matrix.elements))
    gl.uniform1f(signY,mirror?-1:1)
    gl.frontFace(mirror?gl.CW:gl.CCW)
    draw(cam,true);draw(cam,false)
    // A subpixel back face can reverse winding after rasterizer rounding.
    // Recheck any mismatch using the triangle plane in world coordinates.
    for(let i=0;i<ref.length;i+=4)if((test[i]-ref[i])*256+test[i+1]-ref[i+1]>2){
      draw(cam,true,true)
      break
    }
    let misses=0,sky=0,first=-1
    for(let i=0;i<ref.length;i+=4){
      if(ref[i]===255)continue
      checked++
      if((test[i]-ref[i])*256+test[i+1]-ref[i+1]<=2)continue
      if(test[i]===255)sky++
      if(!misses){
        first=ref[i+2]+256*ref[i+3]
        if(process.env.DEBUG){
          const d=2**((ref[i]*256+ref[i+1]+.5)/4096)-1
          const v=new T.Vector3(2*((i/4)%W+.5)/W-1,2*(Math.floor(i/4/W)+.5)/H-1,0).applyMatrix4(eye.projectionMatrixInverse)
          v.x/=mirror?[.79,.835,.866][q]:1;v.y/=mirror?[.79,.835,.866][q]:1
          v.multiplyScalar(-d/v.z).applyMatrix4(eye.matrixWorld)
          if(mirror)v.y=-v.y
          const m=meshes[first].mesh
          console.log('to',v.toArray().map(n=>+n.toFixed(3)),m.material.type,m.visible,cam.layers.test(m.layers))
          for(const c of groups.get(m)||[]){
            if(c.limitDistance<1000||c.x0>v.x+.04||c.x1<v.x-.04||c.y0>v.y+.04||c.y1<v.y-.04||c.z0>v.z+.04||c.z1<v.z-.04)continue
            console.log([c.x0,c.x1,c.y0,c.y1,c.z0,c.z1],c.mask,c.state,c.inside)
          }
        }
      }
      misses++
    }
    if(misses){
      const m=meshes[first].mesh
      if(failed++<400)console.log(label,mirror?'mirror':'eye',q,misses,sky,first,m.parent.name,m.material.name)
      lost+=misses
    }
  }
  frames++
}

const half=Math.PI/2
for(const s of [-1,1]){
  for(const x of [-8,0,8,10.38,10.83,22]){
    for(const y of [.36,2.68,5.12,19.3]){
      check('intersection/'+[s,x,y],s*x,y,-43,-s*half,.085)
    }
  }
  for(const z of [-96,-85,-69,-55,-49,-37,-28,-13,-2,10]){
    check('alley/'+[s,z],22.21*s,2.64,z,s*half+.68,.19)
    check('storefront/'+[s,z],6.34*s,2.66,z,-s*half-.61,.21)
    check('roof/'+[s,z],8.3*s,24.71,z,-s*half+.37,-.18)
  }
  for(const z of [-98,-44,-11,11]){
    for(const y of [.23,2.68,18.81]){
      check('canal/'+[s,z,y],0,y,z,s*half+half,.097,2.48)
    }
  }
}
for(const [x,z] of [[-13,-6],[-16,-18],[12,-18],[15,-56]]){
  for(let i=0;i<8;i++)check('room/'+[x,z,i],x,2.56,z,i*Math.PI/4,-.02,16/9,false)
}
for(const [x,y,z] of [[0,2.7,6],[-5.79,3.3,20.11],[1,7.2,27.2],[4,11.2,22],[-5,15.2,24],[6,19,22],[-10,20.1,14]]){
  for(let i=0;i<4;i++)check('orchard/'+[x,y,z,i],x,y,z,i*Math.PI/2+.32,.067,16/9,z<20)
}
if(process.env.SWEEP){
  for(let j=0;j<12;j++){
    const z=-96+j*9.55,s=j%2?1:-1
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,y=[.2,2.64,4.95,14.6,20,29][(j+i)%6]
      const aspect=[.49,16/9,3][(i+j*2)%3]
      check('pan/'+[i,j],s*(8.35+.24*Math.sin(j*16)),y,z,a,.35*Math.cos(j*23+i*.74),aspect)
      check('service/'+[i,j],s*22.37,y,z,a+.16,.34*Math.sin(i*2.65),aspect)
    }
  }
  // Cross the retail LOD boundary in both directions and swing past a
  // party wall. Revisit each origin 15.9 cm away before invalidation.
  for(const s of [-1,1])for(const aspect of [.46,2.56]){
    for(let i=0;i<28;i++){
      const z=-46+.32*i,yaw=-s*half+.013*i
      check('pan/'+[s,i],s*8.46,2.65,z,yaw,.15,aspect,true,0,true)
      check('pan/cached/'+[s,i],s*8.46,2.65,z+.159,yaw,.15,aspect,true,0,true)
    }
    for(let j=0;j<27;j++){
      const z=-64.5-.32*j
      check('retreat/'+[s,j],s*9.22,2.6,z,s*3.095,.11,aspect,true,1,true)
      check('retreat/cached/'+[s,j],s*9.22,2.6,z-.159,s*3.095,.11,aspect,true,1,true)
    }
  }
}
console.log({frames,passes,checked,failed,lost,plates})
assert.equal(lost,0,'Structural depth lost to culling')
