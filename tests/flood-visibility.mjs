import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(name,context,next){return next(name==='three'?three:name,context)}})
const {floodVisibility}=await import('../dist/flood-visibility.js')
const {floodplain}=await import('../dist/water.js')
const g=floodplain(),select=floodVisibility(g)
const base=g.index.array.slice(),p=g.attributes.position,faces=new Uint8Array(p.count)
// Emulate drivers that implement the three-argument bufferSubData
// overload. Verify the submitted stream as well as the CPU geometry.
const uploaded=base.slice()
const c=new T.PerspectiveCamera(79,9/16,.055,650),view=new T.Frustum(),vp=new T.Matrix4()
const box=new T.Box3()
let kept=0,total=0,visible=0
for(const aspect of [.47,.5625,1,1.78,2.39]){
  for(let i=0;i<48;i++){
    c.aspect=aspect
    c.fov=67+12*Math.cos(i/7)
    c.updateProjectionMatrix()
    c.position.set(18*Math.cos(i/4),[1.63,2.74,19.1,-3.44,.06,-.04][i%6],-38+62*Math.sin(i/3))
    c.rotation.set(1.42*Math.sin(i*.41),i*.618,.077*Math.cos(.81*i),'YXZ')
    c.updateMatrixWorld()
    select(c)
    const version=g.index.version
    select(c)
    assert.equal(g.index.version,version)
    for(const {start,count} of g.index.updateRanges){
      // A driver ignoring the source offset copies from index zero.
      uploaded.set(g.index.array.subarray(0,count),start)
    }
    assert.deepEqual(uploaded.subarray(0,g.drawRange.count),g.index.array.subarray(0,g.drawRange.count))
    view.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    faces.fill(0)
    let last=-1
    for(let j=0;j<g.drawRange.count;j+=6){
      const a=g.index.array[j]
      assert(a>last)
      const index=(a-Math.floor(a/93))*6
      for(let k=0;k<6;k++)assert.equal(g.index.array[j+k],base[index+k])
      faces[a]=1;last=a
    }
    kept+=g.drawRange.count
    total+=base.length
    // Independent brute-force test against every cell, including the
    // nonuniform skirt. Use a taller slab than the maximum actual waves.
    for(let j=0;j<base.length;j+=6){
      const a=base[j]
      box.min.set(p.getX(a),-.05,p.getZ(a))
      box.max.set(p.getX(a+1),.05,p.getZ(a+93))
      if(view.intersectsBox(box)){visible++;assert(faces[a],'Missing water at '+[i,aspect,a])}
    }
    g.index.clearUpdateRanges()
  }
}
assert(visible>10000&&kept<total*.65)
console.log('240 camera poses,',visible,'visible water cells retained. Submitted',100*kept/total,'% of the full grid.')
