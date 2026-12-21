// Run on Node 24+. Exercise generated planks, the live float transform,
// water displacement and the shared, spatial foley contact map.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {docks}=await import('../dist/docks.js')
const {footing}=await import('../dist/footing.js')
const {surfaceContact}=await import('../dist/foley.js')
const {levelAt}=await import('../dist/water.js')

const k=createKit(new T.Scene())
docks(k)
const sample=footing(k),contact=surfaceContact()
const p=new T.Vector3()
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const record=sample(p,'wood',0,0)
const boards=k.deckProfiles
let count=0
for(const {base,axisX,seams,rise,step} of boards){
  for(let i=0;i<rise.length;i++){
    p.set(base.x,base.y,base.z)
    p[axisX?'x':'z']+=seams[i]-.5*step
    const data=sample(p,base.type,0,0)
    assert.equal(data,record)
    const c=contact(base.type,p)
    close(data.height,rise[i]-(c.loose?.005:0))
    count++
  }
}
console.log('Checked',count,'planks and mixer contact regions.')
// A sole crosses each board edge over a finite area. Neither foot can
// displace the other's lookup, even between perpendicular deck sections.
const back=k.deckProfiles.find(d=>d.base.x===-8.8&&d.base.z===-30)
const join=k.deckProfiles.find(d=>d.base.x===-8.8&&d.base.z===-18)
const mid=(back.rise.at(-1)+join.rise[0])*.5
function timberRise(x,z,side=0){
  p.set(x,1,z)
  const d=sample(p,'wood',.1,0,false,side)
  const c=contact('wood',{x:x+side*.12,y:1.061,z})
  return d.height+(c.loose?.005:0)
}
close(timberRise(-8.8,-24),mid)
assert.ok(Math.abs(record.pitch)>0)
close(timberRise(-8.8,-24.000001),mid)
close(timberRise(-8.8,-23.999999),mid)
const left=timberRise(-7.6,2,-1),right=timberRise(-7.6,2,1)
const center=timberRise(-7.6,2)
for(let i=0;i<24;i++){
  close(timberRise(-7.6,2,i%2?1:-1),i%2?right:left)
  close(timberRise(-7.6,2),center)
}
close(timberRise(-7.600001,2),timberRise(-7.599999,2))
console.log('Continuous board heights and independent left/right boot sampling passed.')

// Compression follows real contact patches, including hidden underlays.
p.set(0,1,0)
assert.equal(sample(p,'concrete',0,0).compliance,0)
assert.equal(sample(p,'metal',0,0).compliance,0)
assert.equal(sample(p,'metal',0,0,false,1,{ladder:true,wet:true}).compliance,0)
const tile=sample(p,'tile',0,0).compliance,wood=sample(p,'wood',0,0).compliance
assert.ok(tile<wood&&wood<sample(p,'membrane',0,0).compliance)
assert.ok(sample(p,'carpet',0,0).compliance>.9)
const rough=sample(p.set(.13,1,.15),'gravel',1,0)
assert.ok(rough.height>0&&rough.pitch!==0&&rough.roll!==0)
const dx=rough.roll,dz=-rough.pitch
close(sample(p,'gravel',2,Math.PI/2).roll,-dz)
close(record.pitch,-dx)
let loose=0,flex=0
for(let j=1;j<64;j++){
  p.set(j*.11,3,.71)
  if(contact('metal',p).flex){
    assert.ok(sample(p,'metal',0,0).compliance>.1)
    flex++
  }
  if(contact('wood',p).loose){
    assert.ok(sample(p,'wood',0,0).compliance>wood)
    loose++
  }
}
assert.ok(flex&&loose)
console.log('Rigid and yielding surfaces, loose planks, debris and flexible iron passed.')
const launch=k.scene.getObjectByName('Service launch')
const ramp=k.ramps.find(r=>r.launch)
const {platform,rotation}=k.pontoon
const gangway=k.ramps.find(r=>r.type==='wood'&&r.start.y===platform.y)
const end=new T.Vector3()
const span=Math.hypot(ramp.len,ramp.start.y-ramp.end.y)
for(let i=0;i<120;i++){
  p.set(platform.x+.64,platform.y,platform.z+.6)
  for(const update of k.dynamic)update(i/60,1/60,.6,p)
  p.y=platform.y
  const data=sample(p,'wet',i/60,0)
  close(data.floating,1)
  close(data.supportY,platform.y+data.height)
  assert.ok(data.compliance>.5&&data.compliance<=1)
  close(data.pitch,rotation.x);close(data.roll,rotation.z)
  close(data.height,.64*rotation.z-.6*rotation.x)
  close(ramp.start.y,platform.y)
  launch.updateMatrixWorld()
  end.set(span,0,0).applyMatrix4(launch.matrixWorld)
  close(end.distanceTo(ramp.start),0)
  close(sample(p,'wet',i/60,Math.PI*.5).roll,rotation.x)
  const l=sample(p,'wet',i/60,0,false,-1).supportY
  const r=sample(p,'wet',i/60,0,false,1).supportY
  close(r-l,.24*rotation.z)
  for(const hinge of [ramp,gangway]){
    p.lerpVectors(hinge.start,hinge.end,.36)
    const f=sample(p,hinge.type,i/60,0)
    close(f.floating,.64)
    close(f.supportY-f.height,p.y)
    assert.ok(Math.abs(f.roll)<.015&&Math.abs(f.roll)>.006)
  }
}
console.log('Launch hinge, float tilt and deck heights agree under load.')
p.set(-10.1,1,-4.4)
assert.equal(sample(p,'tile',0,0).wet,.76)
close(sample(p,'tile',0,0).height,.012)
// Left boot on the shop floor, right boot on the wet stone sill.
p.x=-10.225
close(sample(p,'tile',0,0,false,1).height,.012)
assert.equal(sample(p,'tile',0,0,false,-1).height,0)
close(sample(p,'tile',0,Math.PI,false,-1).height,.012)
assert.ok(sample(p,'carpet',1,0).impact<sample(p,'metal',1,0).impact)
const map=new Float32Array(512*1024)
k.weather={wind:.77,cover:{image:{data:map}},wet:.8,puddles:.6}
p.set(-4,1,2)
assert.ok(sample(p,'wood',0,0).wet>.45)
map[(2+108)*8*512+28*8]=5
assert.equal(sample(p,'wood',0,0).wet,0)
for(let i=0;i<=100;i++){
  const f=i/100,t=i*.125
  p.lerpVectors(ramp.start,ramp.end,f)
  const data=sample(p,'wet',t,.51,f>.9)
  const wave=levelAt(p.x,p.z,t,k.weather.wind)
  close(data.depth,Math.max(0,wave-p.y))
  if(p.y<0)close(data.wave,wave)
  if(f>.9){
    close(data.floating,1)
    close(data.compliance,1)
    close(data.supportY,wave)
  }
  assert.ok(Number.isFinite(data.roll)&&Math.abs(data.roll)<.03)
}
close(sample(p.set(-4,1,2),'wood',2,0).floating,0)
console.log('Rain shelter, threshold, shallow launch and deep water passed.')
