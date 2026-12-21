import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return next(id==='three'?three:id,ctx)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {docks}=await import('../dist/docks.js')
const k=createKit(new T.Scene())
k.batch('Walks')
docks(k)
k.batch()
const {perches,spans,update}=k.pigeonWires
const moving=spans.filter(s=>s.nodes)
assert.equal(moving.length,6)
assert.equal(perches.length,17)
const points=new T.Points(new T.BufferGeometry())
points.name='Lamp scatter'
const halos=new T.InterleavedBuffer(new Float32Array(k.halos),6)
points.geometry.setAttribute('position',new T.InterleavedBufferAttribute(halos,3,0))
k.scene.add(points)
const count=k.scene.children.length
update(0,0,.7)
const close=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
for(const span of moving){
  assert(span.nodes.every(n=>n.bindings.length>=6))
  const [a,b]=[span.a,span.b]
  for(const [i,p] of span.perches.entries()){
    assert(p.y>3&&p.y<8)
    close(Math.sin(p.yaw)*(b[0]-a[0])+Math.cos(p.yaw)*(b[2]-a[2]),0)
    if(i){
      const prev=span.perches[i-1]
      const d=Math.hypot(p.x-prev.x,p.z-prev.z)
      assert(d>.6&&d<1.6)
    }
    p.load=1
  }
}
function checkGrip(t,wind){
  for(const p of perches){
    const n=p.span.nodes[p.index]
    assert(Number.isFinite(p.tilt)&&Math.abs(p.tilt)<.39)
    const v=n.bindings[0],buffer=v.b.position
    const x=buffer.getX(v.i),y=buffer.getY(v.i),z=buffer.getZ(v.i)
    const weight=1-Math.min(1,(x/9.85)**2)
    close(x,p.x)
    close(y+Math.cos(t*1.19+z*.27)*weight*.012,p.y)
    close(z+Math.sin(t*1.26+z*.54+x*.137)*weight*(.025+wind*.08),p.z)
  }
  for(const span of moving){
    close(span.nodes[0].dy,0)
    close(span.nodes.at(-1).dy,0)
    for(const n of span.nodes){
      assert(Math.abs(n.dy)<.16)
      for(const {b,i,y} of n.bindings)close(b.position.getY(i),y+n.dy)
      if(n.halo!=null){
        assert(n.bindings.length>=50)
        close(k.halos[n.halo+1],n.cy+n.dy)
        close(halos.array[n.halo+1],n.cy+n.dy)
        if(n.light)close(n.light.pos.y,n.cy+n.dy+n.wy)
      }
    }
  }
}
const seat=perches[5],ring=seat.span.nodes[seat.index]
for(let i=0;i<240;i++){
  const wind=.55+.45*Math.cos(i/45)
  update(1/60,i/60,wind)
  checkGrip(i/60,wind)
}
assert(ring.dy<-.055&&ring.dy>-.14)
const drop=ring.dy
const buffer=ring.bindings[0].b.position,version=buffer.version
update(.05,5,.4)
assert.equal(buffer.version,version,'A settled cable still uploads geometry')
for(const p of perches)p.load=0
let rebound=0
for(let i=1;i<=180;i++){
  update(1/60,5+i/60,.96)
  checkGrip(5+i/60,.96)
  rebound=Math.max(rebound,ring.dy)
}
assert(rebound>.005)
close(ring.dy,0)
assert.equal(k.scene.children.length,count)
const sag=[]
for(const hz of [20,60,144]){
  seat.load=1
  for(let i=0;i<hz/4;i++)update(1/hz,i/hz,.24)
  sag.push(ring.dy)
  seat.load=0
  for(let i=0;i<3*hz;i++)update(1/hz,i/hz,.24)
}
close(sag[0],sag[1]);close(sag[1],sag[2])
console.log('Tested cable, grip, lamp, recoil and upload bounds.',{seats:perches.length,drop,rebound,sag})
