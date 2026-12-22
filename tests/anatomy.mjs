// Run with node tests/anatomy.mjs. Exercise the production skeleton, not
// a copy of its joint solver. All grip measurements below are in metres.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const {anatomy,bindHand}=await import('../dist/anatomy.js')
const {manipulation}=await import('../dist/manipulation.js')
const V=T.Vector3
const g=anatomy(),material=new T.MeshStandardMaterial()
const right=bindHand(g,material),left=bindHand(g,material)
assert.equal(left.mesh.geometry,right.mesh.geometry)
assert.notEqual(left.rig,right.rig)
const bones=right.rig.bones
const {position,normal,skinIndex,skinWeight,skinZone}=g.attributes
const n=position.count,dominant=[],used=new Set(),nails=new Set(),weighted=new Set()
const p=new V(),q=new V(),s=new V()
for(const attr of Object.values(g.attributes)){
  assert.equal(attr.count,n)
  assert(attr.array.every(Number.isFinite),'Non-finite hand attribute')
}
for(let i=0;i<n;i++){
  assert(Math.abs(p.fromBufferAttribute(normal,i).length()-1)<.001,'Missing surface normal')
  let sum=0,strongest=-1
  for(let j=0;j<4;j++){
    const id=skinIndex.getComponent(i,j),weight=skinWeight.getComponent(i,j)
    assert(bones[id]?.isBone&&weight>=0&&weight<=1,'Bad skin influence')
    if(weight>0)weighted.add(id)
    if(weight>strongest){strongest=weight;dominant[i]=id}
    sum+=weight
  }
  assert(Math.abs(sum-1)<1e-5,'Skin weights do not sum to one')
  if(skinZone.getX(i)>.5)nails.add(dominant[i])
  right.mesh.getVertexPosition(i,p)
  assert(p.distanceTo(q.fromBufferAttribute(position,i))<1e-6,'Hand moves at bind pose')
}
assert.equal(weighted.size,bones.length)
assert.deepEqual(nails,new Set([3,6,9,12,15]),'Each nail follows its distal phalanx')
for(let j=1;j<=13;j+=3){
  assert.equal(bones[j].parent,bones[0])
  assert.equal(bones[j+1].parent,bones[j])
  assert.equal(bones[j+2].parent,bones[j+1])
}
g.computeBoundingBox()
assert(g.boundingBox.max.y>.15&&g.boundingBox.max.y<.23,'Implausible wrist-to-fingertip scale')

// A closed, consistently wound surface from the cuff to the tips, including
// the thumb saddle and finger webs. The separate nail plates have open edges.
const edges=new Map()
for(let i=0;i<g.index.count;i+=3){
  const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
  for(const j of [a,b,c]){assert(j>=0&&j<n);used.add(j)}
  p.fromBufferAttribute(position,a)
  q.fromBufferAttribute(position,b).sub(p)
  s.fromBufferAttribute(position,c).sub(p)
  assert(q.cross(s).length()>1e-12,'Degenerate triangle')
  if(skinZone.getX(a)>.5)continue
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
    const key=u*n+v
    assert(!edges.has(key),'Duplicated or reversed face')
    edges.set(key,[u,v])
  }
}
assert.equal(used.size,n)
for(const [u,v] of edges.values())assert(edges.has(v*n+u),'Open seam at '+u+' / '+v)
assert(g.compact.index.count<g.index.count*.75)
for(const key in g.attributes)assert.equal(g.attributes[key],g.compact.attributes[key])
const compactEdges=new Set()
for(let i=0;i<g.compact.index.count;i+=3){
  const [a,b,c]=g.compact.index.array.subarray(i,i+3)
  assert(a<n&&b<n&&c<n&&a!==b&&b!==c&&a!==c)
  if(skinZone.getX(a)>.5)continue
  for(const [u,v] of [[a,b],[b,c],[c,a]])compactEdges.add(u*n+v)
}
for(const key of compactEdges)assert(compactEdges.has(key%n*n+Math.floor(key/n)),'Open seam on small hand')

// Grip centres are local X axes. Sample the rendered skin including the
// flexing soft tissue between joints. Check edge midpoints as well, since
// two vertices can clear a cylinder while their connecting edge cuts in.
// Follow the vertex shader's bind-space shell offset before skinning.
const shell=new V(),tailor=g.attributes.tailor
for(const geometry of [g,g.compact]){
  assert(geometry.gloveCount>0&&geometry.gloveCount<geometry.index.count)
  for(let i=0;i<geometry.index.count;i++){
    const vertex=geometry.index.getX(i)
    assert.equal(skinZone.getX(vertex)>.5,i>=geometry.gloveCount)
    assert(tailor.getX(vertex)>-76&&tailor.getX(vertex)<52)
    assert(tailor.getY(vertex)>-60&&tailor.getY(vertex)<196)
  }
}
const bar=new V(),elbow=new V(0,-1,0)
const verts=Array.from({length:n},()=>new V())
let peakCompression=0,poses=0
function testGrip(hand,mode,radius,pressure,gloves){
  hand.pose(mode,pressure,radius,.4,elbow)
  hand.gripCenter(bar,radius)
  const tips=[Infinity,Infinity,Infinity,Infinity,Infinity]
  let min=Infinity
  for(let j=0;j<n;j++){
    if(gloves&&skinZone.getX(j)>.5)continue
    const v=verts[j].fromBufferAttribute(position,j)
    if(gloves)v.addScaledVector(shell.fromBufferAttribute(normal,j),tailor.getZ(j)*.001)
    hand.mesh.applyBoneTransform(j,v)
    assert(hand.mesh.boundingSphere.containsPoint(v),'Culling cuts off a finger')
    v.sub(bar)
    const gap=Math.hypot(v.y,v.z)-radius
    min=Math.min(min,gap)
    const id=dominant[j]
    if(id&&id%3===0)tips[id/3-1]=Math.min(tips[id/3-1],gap)
  }
  for(const [u,v] of edges.values()){
    if(u>v)continue
    const a=verts[u],b=verts[v]
    min=Math.min(min,.5*Math.hypot(a.y+b.y,a.z+b.z)-radius)
  }
  const name=mode+(gloves?' gloved':' bare')+' r='+radius+' pressure='+pressure
  assert(min>-.004,name+' penetrates the bar by '+(-min))
  if(pressure===1)assert(tips.every(d=>Math.abs(d)<.005),name+' missed fingertip contact '+tips)
  if(pressure===0)assert(tips.every(d=>d>.002),name+' failed to release '+tips)
  peakCompression=Math.max(peakCompression,-min)
  poses++
}
// Drawer and door fittings, canteen, ladder rungs and the larger side rails.
for(const [mode,sizes] of [['grasp',[11,12,15,17,34]],['rung',[26,27,32,39,46]]]){
  for(const mm of sizes){
    for(const gloves of [true,false]){
      for(const pressure of [0,.2,.5,.8,1,.65,.25,0])testGrip(right,mode,mm*.001,pressure,gloves)
    }
  }
}
for(const mode of ['point','swim','phone','brace']){
  left.pose(mode,.8,.016,-.7,new V(.2,-1,.4).normalize())
  left.rig.update()
  assert(left.rig.boneMatrices.every(Number.isFinite),mode+' palette invalid')
}
for(let i=0;i<n;i++){
  right.mesh.getVertexPosition(i,p)
  assert(p.sub(bar).distanceTo(verts[i])<1e-6,'Left pose changed right hand')
}

// Drive the controller at several update rates. A contact can straddle a
// tick boundary, but may never run twice or advance while paused.
for(const fps of [20,30,60,144]){
  const dt=1/fps,velocity=new V(1,0,0),feet=new V(0,1,0),eye=new V(0,2.61,0)
  const k={refuge:{sound:{serial:0}}}
  const calls=[]
  let time=0
  const a=manipulation(k,feet,eye,()=>[],()=>[],()=>calls.push(time))
  function advance(seconds,swim=false){
    for(let i=0;i<Math.round(seconds*fps);i++){
      time+=dt
      a.tick(dt,0,0,swim,null,null,velocity)
    }
  }
  const item={kind:'switch',pos:new V(0,2,-.5),callback:()=>calls.push(time)}
  const door={goal:0,w:1,root:new T.Group(),handle:{
    kind:'lever',point(out,side){return out.set(.86,1.11,side*.093)},turn(f){this.turnAmount=f}
  }}
  for(const [kind,obj] of [['switch',item],['carry',{...item,kind:'carry',pos:new V(0,1.1,-.5)}],['lever',null]]){
    calls.length=0
    time=0
    a.begin(obj,obj?null:door)
    const {contact}=a.reach
    assert(contact>.1&&contact<.65)
    a.tick(0,0,0,false,null,null,velocity)
    assert.equal(a.reach.age,0)
    advance(.1)
    assert.equal(calls.length,0)
    advance(.25)
    if(!obj)assert(door.handle.turnAmount>.7)
    advance(1)
    assert.equal(calls.length,1,kind+' contact count at '+fps+' Hz')
    assert(calls[0]>=contact-1e-7&&calls[0]<=contact+dt+1e-7)
    assert.equal(a.reach,null)
  }
  assert.equal(door.handle.turnAmount,0)
  assert.equal(k.refuge.sound.serial,2)
  a.begin(item)
  a.reset()
  advance(.55)
  assert.equal(k.refuge.sound.serial,2,'Cancelled contact fired')
  a.phoneToggle()
  advance(.5)
  assert.equal(a.phone,1)
  for(const page of [1,2,0]){
    const old=a.page
    a.gear(a.choose(null))
    advance(.1)
    assert.equal(a.page,old)
    advance(.4)
    assert.equal(a.page,page)
  }
  advance(.6,true)
  assert(!a.open&&a.phone===0&&a.swim===1&&a.wet===1&&a.stroke>0)
  advance(.6)
  assert(a.swim===0&&a.wet>0&&a.wet<1)
}
console.log('Hand surface, skeleton and contact timing passed.',poses,'grip poses, maximum compression',
  (1000*peakCompression).toFixed(2),'mm')
