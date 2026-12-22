// Verify the ranges reused between the eye, canal and light-space draws.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {partition,visibility,mirrorInset}=await import('../dist/visibility.js')
const geometry=new T.BufferGeometry(),data={i:[],ends:[]},pos=[]
for(let i=0;i<24;i++){
  const g=new T.BoxGeometry(.38,.55,.38).translate((i%3-1)*1.37,1+Math.floor(i/3)%2,Math.floor(i/6)*2-3)
  for(const j of g.index.array)data.i.push(pos.length/3+j)
  pos.push(...g.attributes.position.array)
  data.ends.push(data.i.length,pos.length)
}
geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
geometry.setIndex(data.i)
const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial())
mesh.castShadow=true
new T.Group().add(mesh)
const batch=partition(mesh,data)
const camera=new T.PerspectiveCamera(90,2,.075,300),reflected=new T.PerspectiveCamera()
const select=visibility({walls:[],partitions:[batch]},camera)
function active(){
  const {start,count}=geometry.drawRange
  assert.ok(start>=0&&count>=0&&start+count<=data.i.length)
  return new Set(geometry.index.array.subarray(start,start+count))
}
function checkView(eye,cam){
  mesh.onBeforeRender(null,null,cam)
  const included=active()
  assert.ok(included.size>0&&included.size<pos.length/3)
  for(let i=0;i<data.i.length;i+=3){
    const [a,b,c]=data.i.slice(i,i+3).map(n=>new T.Vector3().fromArray(pos,3*n))
    const normal=b.sub(a).cross(c.sub(a))
    if(normal.dot(eye.clone().sub(a))>0)assert.ok(included.has(data.i[i]),'Missing visible triangle '+i/3)
  }
}
for(let i=0;i<30;i++){
  camera.position.set(14*Math.sin(i),4.1,14*Math.cos(i))
  camera.lookAt(0,0,0);camera.updateMatrixWorld()
  const mirror=camera.position.clone();mirror.y*=-1
  for(const shadows of [true,false]){
    select(shadows,i%3)
    if(shadows){mesh.onBeforeShadow();assert.equal(active().size,pos.length/3)}
    checkView(mirror,reflected);checkView(camera.position,camera)
  }
}
console.log('Visible faces retained for all three quality levels, both cameras and shadow refreshes.')

// Sweep a narrow moving view across cell edges. Check front-facing
// triangles in projection space independently of the batch bounds, with
// the same roll and sprint envelope as the body camera.
let edges=0
for(const aspect of [.55,16/9,2.52]){
  camera.aspect=aspect
  for(let i=0;i<=120;i++){
    const t=i/120
    camera.fov=Math.min(aspect<1?79:67,360/Math.PI*Math.atan(1.70/aspect))+2.25*Math.sin(t*Math.PI)
    camera.updateProjectionMatrix()
    camera.position.set(.4*Math.sin(4*t),2.71,7.2-t)
    camera.rotation.set(-.37,(t-.5)*2.73,.052*Math.cos(16*t),'YXZ')
    camera.updateMatrixWorld()
    select(false,1)
    for(const mirror of [false,true]){
      mesh.onBeforeRender(null,null,mirror?reflected:camera)
      const {start,count}=geometry.drawRange
      const included=new Set(geometry.index.array.subarray(start,start+count))
      const eye=camera.position.clone()
      if(mirror)eye.y*=-1
      for(let j=0;j<data.i.length;j+=3){
        const vertices=data.i.slice(j,j+3).map(n=>new T.Vector3().fromArray(pos,3*n))
        const [a,b,c]=vertices
        const normal=b.clone().sub(a).cross(c.clone().sub(a))
        if(normal.dot(eye.clone().sub(a))<=0)continue
        if(vertices.some(v=>{
          if(mirror)v.y*=-1
          v.project(camera)
          return Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1
        })){
          edges++
          assert.ok(included.has(data.i[j]),'Culled an on-screen triangle on pan '+i)
        }
      }
    }
  }
}
assert.ok(edges>10000)
console.log('Direct and reflected views retained visible faces during a rolling sprint pan.')

// A receiver underneath an identical footprint must stay unoccluded when
// a box is moved from the shop to a roof. Sample the footprint edge too.
const {contactField}=await import('../dist/contact.js')
const sample=level=>{
  const tex=contactField([{x:.0625,y:level+.4,z:.0625,dx:.24,dy:.40,dz:.31}])
  const {width,data}=tex.image
  return (lane,x=0)=>data[4*((108*8)*width+32*8+x)+lane]
}
for(const [lane,height] of [1,14.45,17.6,20.75].entries()){
  const value=sample(height)
  assert.ok(value(lane)>value(lane,3)&&value(lane,3)>value(lane,5))
  for(let i=0;i<4;i++)if(i!==lane)assert.equal(value(i),0)
}
console.log('Street and three roof planes retain independent contact and falloff.')

// Canted pipes have oblique sides on either side of the slope cutoff.
// Give each triangle independent vertices, so a surviving neighbouring
// face cannot hide an incorrectly culled triangle in this check.
{
  const points=[],index=[],ends=[]
  for(const angle of [0,.23,.5,1.13]){
    const g=new T.CylinderGeometry(.27,.28,1.5,28).toNonIndexed().rotateX(angle)
    g.translate(.13,1.27,0)
    for(const value of g.attributes.position.array)points.push(value)
    while(index.length<points.length/3)index.push(index.length)
    ends.push(index.length,points.length)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(index)
  const pipe=new T.Mesh(geo,new T.MeshBasicMaterial())
  pipe.castShadow=true
  new T.Group().add(pipe)
  const cam=new T.PerspectiveCamera(70,1.77,.055,400)
  const ranges=partition(pipe,{ends})
  const update=visibility({walls:[],partitions:[ranges]},cam)
  const p=new T.Vector3(),u=p.clone(),v=p.clone(),toward=p.clone()
  let skipped=0
  for(let i=0;i<80;i++){
    cam.position.set(6*Math.sin(i),2.7+2*Math.sin(i*.25),6*Math.cos(i))
    cam.lookAt(0,1.27,0);cam.updateMatrixWorld()
    update(true,1)
    pipe.onBeforeShadow()
    assert.equal(geo.drawRange.count,index.length)
    const version=geo.index.version
    update(false,1)
    assert.equal(geo.index.version,version,'Redundant index upload after a shadow update')
    for(const mirror of [false,true]){
      pipe.onBeforeRender(null,null,mirror?reflected:cam)
      const eye=cam.position.clone()
      if(mirror)eye.y*=-1
      const {start,count}=geo.drawRange
      const ids=new Set(geo.index.array.subarray(start,start+count))
      skipped+=index.length-count
      for(let j=0;j<index.length;j+=3){
        p.fromArray(points,j*3)
        u.fromArray(points,j*3+3).sub(p)
        v.fromArray(points,j*3+6).sub(p)
        if(u.cross(v).dot(toward.subVectors(eye,p))>0)assert(ids.has(j),'Missing oblique triangle')
      }
    }
  }
  assert(skipped>index.length*10)
}
console.log('Oblique pipe faces retained around both eyes without a second shadow upload.')

// The party wall lies on z=0. A pane hidden by two connected buildings
// may be safely skipped, but it must return at an opening or over the roof.
{
  const bank=new T.Group(),glass=new T.MeshBasicMaterial({transparent:true})
  const cam=new T.PerspectiveCamera(65,16/9,.055,300)
  cam.layers.enable(1)
  const targets=[]
  for(const [y,z] of [[9,0],[9,13],[19,0],[3,0]]){
    const g=new T.BoxGeometry(.2,.35,.6).translate(18,y,z)
    g.computeBoundingBox()
    const m=new T.Mesh(g,glass)
    m.matrixAutoUpdate=false
    bank.add(m);targets.push(m)
  }
  const walls=[-6,6].map(z=>({x:15.46,y:10,z,dx:5.54,dy:5,dz:6}))
  const update=visibility({walls,sections:[bank],partitions:[]},cam)
  for(const [i,m] of targets.entries()){
    const p=m.geometry.boundingBox.getCenter(new T.Vector3())
    cam.position.copy(p);cam.position.x=0
    cam.lookAt(p);cam.updateMatrixWorld()
    update(false,1,true)
    assert.equal(m.visible&&m.layers.test(cam.layers),i!==0)
  }
}
console.log('Opaque masonry hides sealed spans and preserves the street, roof and gap.')

// A few centimetres of head motion must not switch a bolt in and out of
// the index buffer each time it crosses its distance threshold.
{
  const g=new T.SphereGeometry(.008,16,10).translate(.2,.2,.2)
  const bolt=new T.Mesh(g,new T.MeshBasicMaterial())
  new T.Group().add(bolt)
  const ranges=partition(bolt,{ends:[g.index.count,g.attributes.position.array.length]})
  const cam=new T.PerspectiveCamera(67,1.77,.055,300)
  const update=visibility({walls:[],partitions:[ranges]},cam)
  const cell=ranges.groups[0]
  const limit=cell.r+.93*cell.limitDistance
  for(const [offset,present] of [[.06,false],[-.04,true],[.05,true],[.25,true],[.34,false],[.01,false],[-.05,true]]){
    cam.position.set(cell.x,cell.y,cell.z+limit+offset)
    cam.updateMatrixWorld()
    update(false,1,true)
    assert.equal(ranges.direct>0,present)
  }
}
console.log('Small fittings hold their distance band under gentle camera movement.')

// A shutter blocks only its own span. An adjacent open street, a glazed
// shop and a structure beyond the last building must remain visible.
// Exercise direct draws and the mirror's oblique waterline clip separately.
for(const sign of [-1,1]){
  const walls=[]
  for(const z of [-56,-30,-18]){
    walls.push({x:sign*15.46,y:12,z,dx:5.54,dy:7,dz:6})
    if(z!==-18)walls.push({x:sign*15.66,y:1.5,z,dx:5.34,dy:3.5,dz:6})
  }
  const group=new T.Group()
  const cam=new T.PerspectiveCamera(67,16/9,.055,650)
  cam.layers.enable(1)
  const mirror=new T.PerspectiveCamera()
  mirror.layers.enable(2)
  const locations=[-56,-49.91,-43,-36.09,-30,-18,14]
  const test=locations.map(z=>{
    const geo=new T.BoxGeometry(.67,3.88,1.8).translate(31*sign,2,z)
    geo.computeBoundingBox()
    const m=new T.Mesh(geo,new T.MeshStandardMaterial())
    m.castShadow=true;m.matrixAutoUpdate=false
    group.add(m)
    return m
  })
  const update=visibility({partitions:[],sections:[group],walls},cam)
  function drawn(m,cam){
    m.onBeforeRender(null,null,cam)
    return m.visible&&m.layers.test(cam.layers)&&m.geometry.drawRange.count!==0
  }
  for(const [i,z] of locations.entries()){
    const m=test[i]
    cam.position.set(sign*8,2.7,z)
    cam.lookAt(sign*31,2,z);cam.updateMatrixWorld()
    for(const q of [0,1,2]){
      for(const shadows of [false,true,false]){
        update(shadows,q)
        if(shadows){
          // The mirror may run first and consume the shared shadow map.
          assert(m.visible&&m.layers.test(cam.layers)&&m.layers.test(mirror.layers))
          m.onBeforeShadow()
          assert(m.geometry.drawRange.count>0)
        }
        assert(drawn(m,mirror),'Occluder masked through the water plane')
        assert.equal(drawn(m,cam),z!==-56&&z!==-30,'Bad shop coverage at '+z)
      }
    }
  }
}
console.log('Shutters stop at the corner, behind glass and at the planar clip.')

// Keep a narrow façade and its supports together past the distance where
// even a 1000 m detail bin scaled to Performance reflections would drop.
{
  const group=new T.Group(),g=new T.BoxGeometry(10,20,10,4,4,4).translate(0,10,-495)
  const facade=new T.Mesh(g,new T.MeshBasicMaterial())
  group.add(facade)
  const b=partition(facade,{ends:[g.index.count,g.attributes.position.array.length]})
  const cam=new T.PerspectiveCamera(65,1,.055,650)
  const choose=visibility({partitions:[b],walls:[]},cam)
  for(const q of [0,1,2]){
    cam.position.set(0,2,0);cam.updateMatrixWorld()
    choose(false,q)
    assert(b.direct>0&&b.mirror>0)
  }
}
console.log('Structural geometry stays eligible to the clipping plane in all tiers.')

// Scale the render buffer at fixed pose and aspect. Verify both the
// invalidation path and a close approach to a miniature fitting.
{
  const group=new T.Group()
  const batches=[.022,2].map(size=>{
    const g=new T.BoxGeometry(size,size,size,4,4,4).translate(0,1,-5)
    const m=new T.Mesh(g,new T.MeshBasicMaterial())
    group.add(m)
    return partition(m,{ends:[g.index.count,g.attributes.position.array.length]})
  })
  const k={partitions:batches,walls:[],viewportHeight:1080}
  const cam=new T.PerspectiveCamera(67,16/9,.055,650)
  cam.position.y=1;cam.updateMatrixWorld()
  const choose=visibility(k,cam)
  for(const h of [1080,324,1080,324]){
    k.viewportHeight=h
    choose(false,1)
    assert.equal(batches[0].direct>0,h===1080)
    assert(batches[1].direct>0&&batches[1].mirror>0)
  }
  cam.position.z=-2;cam.updateMatrixWorld()
  choose(false,1)
  assert(batches[0].direct>0)
}
console.log('Adaptive resolution scales small fittings and retains the full shell.')

// The gallery has an open stairwell next to a continuous deck. A fixture
// stays available to the sun when hidden from both the eye and canal.
{
  const room=new T.Group(),cam=new T.PerspectiveCamera(72,1.7,.055,650)
  room.name='Refuge workshop'
  const fixtures=[]
  for(const x of [0,4.62,6.5]){
    const g=new T.BoxGeometry(.45,.39,.46,4,4,4).translate(x,11,28)
    const lamp=new T.Mesh(g,new T.MeshStandardMaterial())
    room.add(lamp);lamp.castShadow=true
    fixtures.push(partition(lamp,{ends:[g.index.count,g.attributes.position.array.length]}))
  }
  const walls=[{slab:true,x:-1.75,y:9.45,z:25.5,dx:6.6,dy:.1,dz:6.16}]
  const update=visibility({walls,sections:[room],partitions:fixtures},cam)
  for(const q of [0,1,2])for(const [i,b] of fixtures.entries()){
    const x=b.groups[0].x
    for(const y of [3,16,3]){
      cam.position.set(x,y,27.9)
      cam.lookAt(x,11,28);cam.updateMatrixWorld()
      for(const shadow of [true,false,false]){
        update(shadow,q,true)
        if(shadow){
          b.mesh.onBeforeShadow()
          assert.equal(b.mesh.geometry.drawRange.count,b.mesh.geometry.index.count)
        }
        assert.equal(b.direct>0,i!==0||y===16,'Deck occlusion at '+[x,y])
        if(y===16)assert.equal(b.mirror>0,i!==0,'Mirror through stair opening at '+x)
      }
    }
  }
}
console.log('Gallery decks hide fittings while preserving stairs, slab edges and shadow casters.')

// From under the opaque shop foundation no ray can reach the stock.
// From the dock the reflection through a high opening must still work.
{
  const shop=new T.Group(),cam=new T.PerspectiveCamera(72,1.7,.055,650)
  shop.name='Inside BODEGA'
  const g=new T.BoxGeometry(.4,.5,.5,4,4,4).translate(-12,2.7,-6)
  g.computeBoundingBox()
  const item=new T.Mesh(g,new T.MeshStandardMaterial())
  shop.add(item)
  const batch=partition(item,{ends:[g.index.count,g.attributes.position.array.length]})
  const update=visibility({walls:[],sections:[shop],partitions:[batch]},cam)
  for(const x of [-4,-11.6,-4]){
    cam.position.set(x,2.1,-6);cam.lookAt(-12,-2.7,-6);cam.updateMatrixWorld()
    update(false,2,true)
    assert.equal(batch.mirror>0,x===-4)
  }
}
console.log('Stock reflects from the dock and stays behind the foundation under the shop.')

// One dense material run with enough span to leave the edge of a phone.
// A small pan reuses the parent mask. The fine ranges still need to change.
{
  const g=new T.PlaneGeometry(8,2,128,4).toNonIndexed().translate(0,1.3,0)
  const p=g.attributes.position
  g.setIndex(Array.from({length:p.count},(_,i)=>i))
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial())
  mesh.castShadow=true
  new T.Group().add(mesh)
  const b=partition(mesh,{ends:[p.count,3*p.count]})
  assert(b.passes.length>1)
  const cam=new T.PerspectiveCamera(79,.55,.055,650)
  const update=visibility({walls:[],partitions:[b]},cam)
  const v=new T.Vector3()
  let smallest=p.count,changes=0,version=-1
  for(let i=0;i<112;i++){
    cam.position.set(0,1.45,2.2)
    cam.rotation.set(0,.014*(i-56),.04,'YXZ')
    cam.updateMatrixWorld()
    const cast=i%9===0
    update(cast,0)
    if(cast){
      mesh.onBeforeShadow()
      assert.equal(g.drawRange.count,p.count)
    }
    if(g.index.version!==version)changes++
    version=g.index.version
    for(const mirror of [false,true]){
      mesh.onBeforeRender(null,null,mirror?reflected:cam)
      const {start,count}=g.drawRange
      if(!mirror)smallest=Math.min(smallest,count)
      const ids=new Set(g.index.array.subarray(start,start+count))
      for(let n=0;n<p.count;n++){
        v.fromBufferAttribute(p,n)
        if(mirror)v.y=-v.y
        v.project(cam)
        if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1)assert(ids.has(n))
      }
    }
  }
  assert(changes>10&&changes<112)
  assert(smallest<p.count*.6)
  cam.rotation.set(0,0,0)
  cam.updateMatrixWorld()
  for(const aspect of [.55,1.78,.55]){
    cam.aspect=aspect
    cam.updateProjectionMatrix()
    update(false,0)
    mesh.onBeforeRender(null,null,cam)
    assert.equal(g.drawRange.count===p.count,aspect>1)
  }
  console.log('Fine ranges preserve visible vertices and full shadow coverage on a portrait pan.')
}

// Exercise the wide-view refinement on a single material cell, with both
// frusta active. A common triangle must retain its original pass even if
// its own small box does not intersect one of the two views. This keeps
// equal-depth decals and the reflection in the same order as the full cell.
{
  const g=new T.PlaneGeometry(32,9,224,8).toNonIndexed().translate(0,4.5,0)
  const positions=g.attributes.position
  g.setIndex(Array.from({length:positions.count},(_,i)=>i))
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial())
  mesh.castShadow=true
  new T.Group().add(mesh)
  const b=partition(mesh,{ends:[positions.count,positions.count*3]})
  const cam=new T.PerspectiveCamera(66,16/9,.055,650)
  const choose=visibility({walls:[],partitions:[b]},cam)
  const point=new T.Vector3()
  let saved=0,checked=0
  for(const aspect of [16/9,2.4,1,1.33]){
    cam.aspect=aspect
    cam.updateProjectionMatrix()
    for(let i=0;i<48;i++){
      const q=i%3,cast=i%7===0
      cam.position.set(.14*i-3,1.32,3)
      cam.rotation.set(.05,.03*i-.72,.04,'YXZ')
      cam.updateMatrixWorld()
      choose(cast,q)
      if(cast){
        mesh.onBeforeShadow()
        assert.equal(g.drawRange.count,positions.count)
        assert.equal(new Set(g.index.array).size,positions.count)
      }
      assert.equal(b.first,0)
      assert.equal(b.direct,b.mirror)
      const visible=g.index.array.subarray(0,b.direct)
      saved+=positions.count-b.direct
      for(let j=1;j<visible.length;j++)assert(visible[j]>visible[j-1])
      const retained=new Set(visible)
      for(let j=0;j<positions.count;j++){
        point.fromBufferAttribute(positions,j).project(cam)
        if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<=1){
          assert(retained.has(j),'Lost a direct-view vertex')
          checked++
        }
        point.fromBufferAttribute(positions,j)
        point.y=-point.y
        point.project(cam)
        if(Math.max(Math.abs(point.x),Math.abs(point.y))<=1/mirrorInset[q]&&Math.abs(point.z)<=1){
          assert(retained.has(j),'Lost a reflected vertex')
          checked++
        }
      }
    }
  }
  assert(checked>50000&&saved>100000)
  console.log('Wide view checked',checked,'projected vertices and skipped',saved,'indices.')
}

// Cooked food, can shoulders and handles have many different slopes in
// one small cell. Verify actual surviving triangle IDs, including a move
// just short of the cache limit. A double-sided control is never culled
// on winding. Rebuild a complete shadow stream on every turn.
{
  const g=new T.SphereGeometry(.58,48,27).toNonIndexed().translate(0,2.12,0)
  const pos=g.attributes.position
  const count=pos.count
  const m=new T.MeshStandardMaterial()
  const mesh=new T.Mesh(g,m)
  mesh.castShadow=true
  new T.Group().add(mesh)
  const cam=new T.PerspectiveCamera(76,1,.055,650)
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),v=a.clone(),eye=a.clone()
  for(const side of [T.FrontSide,T.DoubleSide]){
    m.side=side
    g.setIndex(Array.from({length:count},(_,i)=>i))
    const batch=partition(mesh,{ends:[count,count*3]})
    const choose=visibility({walls:[],partitions:[batch]},cam)
    let checked=0,omitted=0
    for(let i=0;i<72;i++){
      cam.aspect=i%2?16/9:9/16
      cam.updateProjectionMatrix()
      cam.position.set(Math.sin(i*.38)*6,2.75+2.24*Math.cos(i*.65),Math.cos(i*.38)*6)
      cam.lookAt(0,2.12,0);cam.updateMatrixWorld()
      choose(true,1)
      mesh.onBeforeShadow()
      assert.equal(new Set(g.index.array.subarray(0,g.drawRange.count)).size,count)
      for(const mirror of [false,true]){
        mesh.onBeforeRender(null,null,mirror?reflected:cam)
        const {start,count:n}=g.drawRange
        const ids=new Set(g.index.array.subarray(start,start+n))
        eye.copy(cam.position)
        eye.x+=.144
        if(mirror)eye.y=-eye.y
        for(let j=0;j<count;j+=3){
          a.fromBufferAttribute(pos,j)
          b.fromBufferAttribute(pos,j+1).sub(a)
          c.fromBufferAttribute(pos,j+2).sub(a)
          if(side===T.DoubleSide||b.cross(c).dot(v.subVectors(eye,a))>0){
            assert(ids.has(j),'Missing curved surface '+j+' at pose '+i)
            checked++
          }
        }
        omitted+=count-n
      }
    }
    if(side===T.FrontSide)assert(omitted>count*14)
    else assert.equal(omitted,0)
    console.log('Curved surfaces',side,checked,'checked',omitted/3,'back faces omitted.')
  }
}
