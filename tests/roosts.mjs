// Run with Node 24+. Probe the rendered district, including the tenement
// trim and the deck meshes which deliberately differ from player colliders.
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
const seats=roosts(k)
assert.ok(seats.length>=48)
const groups=Map.groupBy(seats,p=>p.group)
for(const [name,g] of groups){
  assert.ok(g.length>=2&&g.length<=5,name)
  for(const p of g){
    assert.ok(['rail','ledge','deck'].includes(p.kind))
    if(p.kind==='rail')assert.ok(p.radius>0||p.width>0,name)
    assert.equal(p.load,0)
    for(const q of g)if(q!==p){
      assert.ok(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>p.walk+q.walk+.18,name+' spacing')
    }
  }
}

// Cache the triangles immediately around each seat. A ray test against the
// whole district per toe would repeatedly visit millions of unrelated faces.
const nearby=seats.map(()=>[])
const tri=new T.Triangle(),bounds=new T.Box3()
for(const section of k.sections){
  if(!/^(Walks|Tenements|Inside)/.test(section.name))continue
  for(const mesh of section.children){
    const geometry=mesh.geometry
    if(!geometry?.index||mesh.material.transparent)continue
    const pos=geometry.attributes.position,index=geometry.index.array
    for(let j=0;j<index.length;j+=3){
      tri.a.fromBufferAttribute(pos,index[j])
      tri.b.fromBufferAttribute(pos,index[j+1])
      tri.c.fromBufferAttribute(pos,index[j+2])
      bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
      const {min,max}=bounds
      if(max.x< -11||min.x>11||max.y<.9)continue
      for(let i=0;i<seats.length;i++){
        const {x,y,z}=seats[i]
        if(y<min.y-.85||y>max.y+.06||x<min.x-.98||x>max.x+.98||z<min.z-.98||z>max.z+.98)continue
        nearby[i].push(tri.clone())
      }
    }
  }
}

const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),hit=new T.Vector3()
// Read the same bind vertices and joint transforms used in the GPU
// instance shader to catch a tail or folded primary buried in the awning.
const {pigeonModel}=await import(new URL('pigeon-model.js',root))
const {palette}=await import(new URL('pigeon-rig.js',root))
const {pigeonBrain}=await import(new URL('pigeon-brain.js',root))
const rig=palette(1)
const {position,poseKey}=pigeonModel(2).attributes
let maxError=0,clearance=Infinity
for(const [i,p] of seats.entries()){
  const {x,y,z,yaw,walk}=p
  const name=p.group+' at '+z
  const u=Math.sin(yaw),v=Math.cos(yaw)
  function surface(offset){
    ray.origin.set(x+offset*v,y+.05,z-offset*u)
    let h=-Infinity
    for(const t of nearby[i])if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))h=Math.max(hit.y,h)
    return h
  }
  // Both pads plus the midpoint must be supported at rest. During a
  // walk, allow the toes to bridge the narrow seams between planks.
  for(const d of [-.016,0,.016]){
    const error=Math.abs(y-surface(d))
    assert.ok(error<.004,name+' foot gap '+error)
    maxError=Math.max(error,maxError)
  }
  for(let j=-10;walk&&j<=10;j++){
    const d=j*.1*walk
    assert.ok([-.016,0,.016].some(foot=>Math.abs((p.surface?.(d)??y)-surface(d+foot))<.007),name+' lost tread at '+d)
  }
  if(p.tailLift){
    const b=pigeonBrain(k,[{...p}]).birds[0]
    const point=new T.Vector3()
    bounds.setFromCenterAndSize(new T.Vector3(x,y+.085,z),new T.Vector3(.48,.18,.48))
    const fabric=nearby[i].filter(t=>bounds.intersectsTriangle(t))
    const parts=[3,5,6]
    for(const crouch of [0,1]){
      b.crouch=crouch
      rig.set(0,b,0)
      const data=rig.map.image.data
      const bones=parts.map(j=>new T.Matrix4().set(...data.slice(j*12,j*12+12),0,0,0,1))
      for(let j=0;j<position.count;j++){
        if(position.getZ(j)>-80)continue
        const bone=bones[parts.indexOf(poseKey.getX(j))]
        if(!bone)continue
        point.fromBufferAttribute(position,j).applyMatrix4(bone).multiplyScalar(.001)
        ray.origin.set(x+point.x*v+point.z*u,y+.17,z-point.x*u+point.z*v)
        for(const t of fabric){
          if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))clearance=Math.min(clearance,point.y+y-hit.y)
        }
      }
    }
    assert.ok(clearance>0,name+' feather caught on canopy')
  }
  function clear(forward,lateral,height,radius){
    const center=new T.Vector3(x+forward*u+lateral*v,y+height,z+forward*v-lateral*u)
    assert.ok(!nearby[i].some(t=>t.closestPointToPoint(center,hit).distanceToSquared(center)<radius*radius),name+' obstruction at '+[forward,lateral,height])
  }
  clear(0,0,.10,.061)
  clear(.073,0,.189,.037)
  // The escape lane must have space for the first downstroke.
  for(const f of [.14,.36,.58])for(const w of [-.28,-.12,0,.12,.28])clear(f,w,.17+.4*f,.064)
}
assert.ok(Number.isFinite(clearance))
console.log(seats.length+' static perches, '+groups.size+' groups, maximum foot gap '+(maxError*1000).toFixed(2)+' mm, minimum awning clearance '+(clearance*1000).toFixed(2)+' mm')
