import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {insets} from '../dist/inset-mask.js'
import {writeFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const ctx=new Proxy({measureText:()=>({width:67}),getImageData:()=>({data:null})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener:()=>{}})}
const {createKit}=await import('../dist/kit.js')
const {district}=await import('../dist/city.js')
import {insetKey,trimInsets} from '../dist/insets.js'
// The box interior is convex. Checking all three vertices suffices,
// including for oriented boxes. No camera samples or guessed occluders.
const checking=process.argv.includes('--check')
const groups=new Map(),boxes=new WeakMap(),p=new T.Vector3()
const survey={
  part(b,mode,m,g){
    if(mode!==1&&mode!==3)return
    // The kit closes both ends of its cylindrical stock. Use a frustum
    // inscribed in the polygonal sides, including tapered necks and rims.
    const round=mode===3?{top:g.parameters.radiusTop,cos:Math.cos(Math.PI/g.parameters.radialSegments)}:null
    if(!boxes.has(b))boxes.set(b,[])
    boxes.get(b).push({slot:b.ends.length,mt:m.clone(),round})
  },
  batch(section,b,m){
    if(b.vertices<24||b.simple||m.userData.flexibleCable)return
    if(!groups.has(section))groups.set(section,[])
    groups.get(section).push({key:insetKey(b),boxes:boxes.get(b)||[],ends:b.ends,
      positions:b.p.slice(0,b.vertices*3),idx:b.i.slice(0,b.count)})
  }
}
const k=createKit(new T.Scene(),undefined,null,survey)
district(k);k.batch()
const cuts={}
let tris=0
const key=(x,y,z)=>x*1000000+y*1000+z
const unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5))
const lower=new T.Vector3(),higher=new T.Vector3()
const n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
function include(v,{r,round}){
  if(Math.abs(v.y)>r.y)return false
  if(!round)return Math.abs(v.x)<=r.x&&Math.abs(v.z)<=r.z
  const radius=(1+(round.top-1)*(v.y+.5))*round.cos-round.pad
  return radius>0&&v.x*v.x+v.z*v.z<=radius*radius
}
for(const [group,list] of groups){
  const grid=new Map()
  for(const obj of list)for(const box of obj.boxes){
    const bounds=unit.clone()
    if(box.round){
      // Use the actual vertices for the distance tier and mirror clip,
      // never the outer box of a diagonal shaft.
      const start=box.slot?obj.ends[box.slot-1]:0
      bounds.makeEmpty()
      for(let j=start;j<obj.ends[box.slot+1];j+=3)bounds.expandByPoint(p.fromArray(obj.positions,j))
    }else bounds.applyMatrix4(box.mt)
    // The water reflection clips away the underside of foundations.
    // A solid intersecting that plane is open in the mirror, so it
    // cannot prove that a fitting on its other side is invisible.
    if(bounds.min.y<=.025&&bounds.max.y>=-.025)continue
    const span=bounds.getSize(new T.Vector3())
    box.size=span.x*span.y+span.x*span.z+span.y*span.z
    const axes=new T.Vector3().setFromMatrixScale(box.mt)
    if(Math.min(...axes)<.0015)continue
    box.r=new T.Vector3(.5-.00005/axes.x,.5-.00005/axes.y,.5-.00005/axes.z)
    if(box.round){
      box.round.pad=.00005/Math.min(axes.x,axes.z)
      box.extent=Math.sqrt(box.size)+.088*Math.max(span.x,span.y,span.z)
    }
    box.inv=box.mt.clone().invert()
    box.obj=obj
    const lo=bounds.min.floor(),hi=bounds.max.floor()
    for(let x=lo.x;x<=hi.x;x++)for(let z=lo.z;z<=hi.z;z++)for(let y=lo.y;y<=hi.y;y++){
      const cell=key(x,y,z)
      if(!grid.has(cell))grid.set(cell,[])
      grid.get(cell).push(box)
    }
  }
  for(const obj of list){
    const {idx,positions:pos,ends}=obj
    const remove=[]
    let start=0,base=0
    for(let j=0;j<ends.length;j+=2){
      const finish=ends[j],limit=ends[j+1],begin=remove.length
      lower.setScalar(Infinity);higher.setScalar(-Infinity)
      for(let q=base;q<limit;q+=3){p.fromArray(pos,q);lower.min(p);higher.max(p)}
      const h=higher.y-lower.y,w=higher.x-lower.x,d=higher.z-lower.z
      const size=h*w+h*d+w*d,extent=Math.sqrt(size)+.088*Math.max(w,h,d)
      // Only permanent supports or fittings at least as prominent as
      // their attachments may hide them. Never cross a room/section.
      for(let i=start;i<finish;i+=3){
        a.fromArray(pos,idx[i]*3);b.fromArray(pos,idx[i+1]*3);c.fromArray(pos,idx[i+2]*3)
        n.crossVectors(p.subVectors(b,a),n.subVectors(c,a)).normalize().multiplyScalar(.00014)
        a.add(n);b.add(n);c.add(n)
        const cell=grid.get(key(Math.floor(a.x),Math.floor(a.y),Math.floor(a.z)))
        if(!cell)continue
        for(const box of cell){
          if(box.obj===obj&&box.slot===j||box.size<Math.min(1.1,size*.82))continue
          if(box.round&&box.extent<extent)continue
          if(include(p.copy(a).applyMatrix4(box.inv),box)&&include(p.copy(b).applyMatrix4(box.inv),box)
            &&include(p.copy(c).applyMatrix4(box.inv),box)){
            remove.push(i/3)
            break
          }
        }
      }
      if(3*(remove.length-begin)===finish-start)remove.length=begin
      start=finish;base=limit
    }
    if(!remove.length)continue
    const packed=[]
    function put(v){while(v>127){packed.push((v&127)|128);v>>>=7}packed.push(v)}
    let first=0
    for(let i=0;i<remove.length;){
      const x=remove[i++]
      let end=x+1
      while(remove[i]===end){i++;end++}
      put(x-first);put(end-x);first=end
    }
    assert(!cuts[obj.key],'Inset key collision '+obj.key)
    cuts[obj.key]=Buffer.from(packed).toString('base64')
    tris+=remove.length
    if(checking){
      // Prove the retained triangles and primitive boundaries match the
      // unpacked district exactly after the in-place index compaction.
      const oldEnds=ends.slice(),batch={p:pos.slice(),i:idx.slice(),ends,vertices:pos.length/3,count:idx.length}
      assert.equal(insets[obj.key],cuts[obj.key],'Stale inset mask for '+obj.key)
      trimInsets(batch)
      assert.equal(batch.count,idx.length-3*remove.length)
      let cut=0,out=0,part=0
      for(let i=0;i<idx.length;i+=3){
        if(remove[cut]===i/3)cut++
        else for(let t=0;t<3;t++){
          const k=batch.i[out++]*3
          assert(k>=(part?ends[part-1]:0)&&k<ends[part+1])
          for(let j=0;j<3;j++)assert.equal(batch.p[k+j],pos[idx[i+t]*3+j])
        }
        if(i+3===oldEnds[part]){
          assert.equal(ends[part],out)
          part+=2
        }
      }
      assert.equal(part,ends.length)
      assert.equal(ends.at(-1),batch.vertices*3)
    }
  }
}
console.log('Enclosed triangles',tris,'batches',Object.keys(cuts).length)
if(checking)assert.deepEqual(cuts,insets,'Rebuild the enclosed triangle mask')
else writeFileSync(new URL('../dist/inset-mask.js',import.meta.url),'// Generated by tools/bake-insets.mjs\nexport const insets='+JSON.stringify(cuts,null,1)+'\n')
