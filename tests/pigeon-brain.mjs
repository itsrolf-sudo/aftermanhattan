// Node 24+. Audit the actual batched scenery, including catenaries, fire
// escapes and hanging shop signs, without requiring WebGL or a browser.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const root=process.env.DIST?pathToFileURL(path.resolve(process.env.DIST)+'/'):new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',root).href
registerHooks({resolve(name,ctx,next){return next(name==='three'?three:name,ctx)}})
const T=await import(three)
const {createKit}=await import(new URL('kit.js',root))
const {district}=await import(new URL('city.js',root))
const {roosts}=await import(new URL('roosts.js',root))
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},
 {get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const k=createKit(new T.Scene())
district(k)
k.batch()
const {flightPath}=await import(new URL('pigeon-flight.js',root))
const {pigeonBrain}=await import(new URL('pigeon-brain.js',root))
const spots=roosts(k).concat(k.pigeonWires.perches)

// Mark 10 cm cells intersected by triangles in the flight volume.
// Testing many different paths then costs only a few array lookups.
const {floor,min,max}=Math
const R=10,W=24*R,H=24*R,L=116*R
const data=new Uint8Array(W*H*L)
const p=new T.Vector3(),q=new T.Vector3(),t=new T.Triangle()
for(let group of k.sections)if(group.name==='Walks'||group.name.startsWith('Tenements')||group.name.startsWith('Refuge ')){
 for(let mesh of group.children){
  const g=mesh.geometry
  if(!g||!g.index||mesh.material.transparent)continue
  const vs=g.attributes.position,idx=g.index.array
  for(let i=0;i<idx.length;i+=3){
   let a=t.a.fromBufferAttribute(vs,idx[i]), b=t.b.fromBufferAttribute(vs,idx[i+1]),c=t.c.fromBufferAttribute(vs,idx[i+2])
   let x0=max(0,floor((min(a.x,b.x,c.x)+12)*R)),x1=min(W-1,floor((max(a.x,b.x,c.x)+12)*R))
   let y0=max(0,floor(min(a.y,b.y,c.y)*R)),y1=min(H-1,floor(max(a.y,b.y,c.y)*R))
   let z0=max(0,floor((min(a.z,b.z,c.z)+102)*R)),z1=min(L-1,floor((max(a.z,b.z,c.z)+102)*R))
   if(x1<x0||y1<y0||z1<z0)continue
   for(let iz=z0;iz<=z1;iz++)for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
     const id=ix+W*(iy+H*iz)
     if(data[id])continue
     p.set((ix+.5)/R-12,(iy+.5)/R,(iz+.5)/R-102)
     if(t.closestPointToPoint(p,q).distanceToSquared(p)<=.75/(R*R))data[id]=1
   }
  }
 }
}

// Sweep the wing envelope along different branches for every seat,
// accounting for the smaller span while jumping and flaring to land.
// Geometry directly below the feet is checked in roosts.mjs.
let paths=0,samples=0
function probe(sample,place,s){
  if(s<.57)return
  const reach=min(.42,.104+.52*s)
  const y=sample.y+.113,x=sample.x+12,z=sample.z+102
  for(let j=max(0,floor(R*(y-reach)));j<min(H,R*(y+reach));j++){
    for(let k=max(0,floor(R*(z-reach)));k<min(L,R*(z+reach));k++){
      const rem=reach**2-(y-(j+.5)/R)**2-(z-(k+.5)/R)**2
      if(rem<0)continue
      const d=Math.sqrt(rem)
      for(let i=max(0,floor(R*(x-d)));i<min(W,R*(x+d));i++){
        if(data[i+W*(j+H*k)]&&(x-(i+.5)/R)**2<rem)
          assert.fail(place.group+' at '+[place.x,place.y,place.z]+' via '+[sample.x,sample.y,sample.z]+' obstacle '+[i/R-12,j/R,k/R-102])
      }
    }
  }
}
for(const [i,p] of spots.entries())for(let j=0;j<8;j++){
  const q=spots[(i+j+19)%spots.length]
  const x=(p.walk||0)*(j%2===0?1:-1)
  const start={x:p.x+x*Math.cos(p.yaw),y:p.surface?.(x)??p.y,z:p.z-x*Math.sin(p.yaw)}
  const a=flightPath(start,p,q,(j-3.5)/3.5,j%3?1:-1,9.86+j*.38)
  for(const s of a.samples)probe(s,s.s<a.length*.5?p:q,min(s.s,a.length-s.s))
  samples+=a.samples.length;paths++
}

// Walk from the dock toward the first group, wait while they land,
// cut to the lookout, then approach the rooftop birds on the railing.
const {birds,update}=pigeonBrain(k,spots)
const eye={x:-4.81,y:2.672,z:4}
const launches=[],landings=[],states=new Set()
let turn=0,speed=0,bank=0,tucked=false,glide=false,beats=0
let awake=0,contact=0,watching=false
const snapshot=b=>({x:b.x,y:b.y,z:b.z,yaw:b.yaw,airborne:b.airborne,beat:b.beat})
for(let i=0;i<60*60;i++){
  const t=i/60
  if(i===2400)Object.assign(eye,{x:-8.395,y:19.34,z:10.64})
  else if(i>=2580&&i<2610)eye.x+=.014
  else if(i<180&&t>.95)eye.z-=.033
  const frame=birds.map(snapshot)
  k.pigeonWires.update(1/60,t,.5)
  update(1/60,eye,2)
  if(i===0)awake=birds.filter(b=>b.active).length
  if(t<1)assert(!birds.some(b=>b.airborne),'spawn panic')
  const occupied=new Set()
  for(const [j,b] of birds.entries()){
    const a=frame[j],seat=b.target||b.perch
    assert.equal(seat.owner,b)
    assert(!occupied.has(seat));occupied.add(seat)
    states.add(b.state)
    if(b.home.group==='landing'&&t<2.35&&b.alert>.7&&Math.abs(b.gaze)>.5)watching=true
    if(!b.airborne){
      assert(seat.load>0)
      if(b.active){
        const y=seat.surface?.(b.offset)??seat.y
        assert(Math.abs(b.y-y)<1e-4,'lost contact')
        if(seat.kind==='wire')contact++
      }
    }
    if(!a.airborne&&b.airborne){
      if(b.perch.group==='landing'&&t<5)launches.push(t)
      assert.equal(b.beat,a.beat+1)
      assert.equal(b.tuck,0)
    }
    if(a.airborne&&!b.airborne&&b.home.group==='landing')landings.push(t)
    if(b.airborne||a.airborne){
      assert.equal(Number.isFinite(b.x+b.y+b.z+b.yaw+b.pitch+b.bank+b.phase),true)
      assert(b.tuck>=0&&b.tuck<=1&&b.flap>=0&&b.flap<=1)
      speed=max(speed,60*Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z))
      bank=max(bank,Math.abs(b.bank))
      turn=max(turn,Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))))
      if(b.tuck>.99&&b.spread>.95)tucked=true
      if(b.tuck>.9&&b.flap<.08)glide=true
      if(b.beat>a.beat){
        assert(b.phase<1.6&&b.flap>.35,'wing cue out of phase')
        beats++
      }
    }
  }
}
assert(awake>14&&awake<birds.length)
assert(watching&&glide&&tucked&&beats>100&&contact>1200)
assert(launches.length>=2)
for(let i=1;i<launches.length;i++)assert(launches[i]-launches[i-1]>.068,'simultaneous launch')
assert(landings.filter(t=>t<16).length>=launches.length)
assert(speed<13&&turn<.16&&bank>.35)
for(const name of ['walk','rest','launch','flight','approach','preen','shake','coo'])assert(states.has(name),name)
for(const key of ['step','ruffle','coo','land'])assert(birds.some(b=>b[key]>0),key)

const paused=birds.map(snapshot)
update(0,eye,2)
assert.deepEqual(birds.map(snapshot),paused)
const far={x:234,y:40,z:-43}
for(let i=0;i<240;i++)update(.1,far,0)
assert(birds.every(b=>!b.airborne&&!b.active))
const ages=birds.map(b=>b.age)
update(.1,far,0)
assert.deepEqual(birds.map(b=>b.age),ages)

// A viewpoint cut at a railing shouldn't flush the birds. A solid
// wall between observer and pigeon also blocks the response.
for(const barrier of [true,false]){
  const walls=barrier?[{x:-7.785,y:19,z:10.55,dx:.04,dy:.87,dz:2.1}]:[]
  const flock=pigeonBrain({walls},roosts(k).filter(p=>p.group!=='lookout'||p.z>10))
  const rail=flock.birds.filter(b=>b.perch.group==='lookout')
  const eye={x:-8.395,y:19.34,z:10.64}
  for(let i=0;i<120;i++)flock.update(1/60,eye,0)
  assert(rail.every(b=>!b.airborne))
  for(let i=0;i<72;i++){
    if(i<30)eye.x+=.012
    flock.update(1/60,eye,0)
  }
  assert.equal(rail.some(b=>b.airborne),!barrier)
}
// Exercise crossing paths for three simulated minutes, including quick
// changes between banks. Measure centre distance once per pair per tick.
// This catches intersecting bodies, not every possible feather contact.
const traffic=pigeonBrain(k,spots)
const visitor={x:-4.81,y:2.672,z:4}
let separation=Infinity,passes=0
for(let i=0;i<60*180;i++){
  const t=i/60
  if(i===2400)Object.assign(visitor,{x:-8.395,y:19.34,z:10.64})
  else if(i>=2580&&i<2610)visitor.x+=.014
  else if(i<180&&t>.95)visitor.z-=.033
  else if(i>=3000){
    visitor.z=-40+52*Math.sin(t*.073)
    visitor.x=visitor.z<0?-8:8
    visitor.y=2.67
  }
  k.pigeonWires.update(1/60,t,.5)
  traffic.update(1/60,visitor,2)
  for(const b of traffic.birds)if(b.airborne)for(const a of traffic.birds){
    if(!a.active||a===b||a.airborne&&a.id>b.id)continue
    const d=(b.x-a.x)**2+(b.y-a.y)**2+(b.z-a.z)**2
    if(d<1)passes++
    separation=min(separation,d)
  }
}
separation=Math.sqrt(separation)
assert.ok(passes>100&&separation>.35,{passes,separation})
console.log({paths,samples,birds:birds.length,launches,beats,speed,turn,bank,separation})
