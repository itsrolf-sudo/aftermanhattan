// node tests/litter-art.mjs – both detail levels, reflection and pose texture.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,next){return next(id==='three'?three:id,c)}})
const T=await import(three)
const {litterArt}=await import('../dist/litter-art.js')
const camera=new T.PerspectiveCamera(65,1.6,.05,200)
const context=new Proxy({},{get:(_,key)=>()=>context})
const k={scene:new T.Scene(),viewportHeight:810,canvas(w,h,draw,props){
  assert.equal(w*h,1024*1024)
  draw(context,w,h)
  return new T.MeshStandardMaterial(props)
}}
const kinds=['paper','bag','wrapper','can','bottle','cup','box','carton']
const items=Array.from({length:80},(_,i)=>({
  kind:kinds[i%8],pos:new T.Vector3(i%8*.09-.31,1.06,0),rot:new T.Quaternion(),
  seed:.017*(i%57),wet:0,air:false,visible:true,floor:1,flutter:.5,water:false
}))
const update=litterArt(k,items,camera)
const [mesh,shade]=k.scene.children
assert(mesh.receiveShadow&&mesh.layers.isEnabled(0))
assert(shade.isInstancedMesh&&shade.layers.isEnabled(1)&&!shade.layers.isEnabled(0))
const g=mesh.geometry
for(const a of Object.values(g.attributes)){
  assert(a.array.every(Number.isFinite))
  assert.equal(a.count,g.attributes.position.count)
}
const shader={uniforms:{},vertexShader:'',fragmentShader:''}
mesh.material.onBeforeCompile(shader)
const pose=shader.uniforms.parcelPose.value.image
const t=new T.Vector3()
const matrix=new T.Matrix4()
const index=g.index.array
function frame(q,z,time,look=1.06){
  camera.position.set(0,1.12,z)
  camera.lookAt(t.set(0,look,0));camera.updateMatrixWorld()
  update(time,.76,camera.position,q)
  assert.equal(g.index.array,index)
  const n=g.drawRange.count
  assert.equal(mesh.visible,n>0)
  for(let i=0;i<n;i++)assert(index[i]<g.attributes.position.count)
  assert(pose.data.every(Number.isFinite))
  for(let i=0;i<shade.count;i++){
    shade.getMatrixAt(i,matrix)
    assert(matrix.elements.every(Number.isFinite))
    assert(matrix.determinant()>0)
  }
  return n/3
}
for(let q=0;q<3;q++){
  const near=frame(q,1,1)
  assert.equal(shade.count,80)
  assert(near<=4500+q*1550)
  const far=frame(q,19,2)
  assert(far>0&&far<near)
  assert.equal(shade.count,0)
  const end=25+7*q
  frame(q,end*.90,3)
  assert(Math.abs(Math.abs(pose.data[11])-.5)<.02)
  assert.equal(frame(q,end+1,4),0)
  console.log('Tier',q,{near,far})
}
for(let i=0;i<items.length;i++){
  const o=items[i]
  if(i<8){
    o.water=i%2===0
    o.air=!o.water
    o.wet=+o.water*.86
    o.pos.y=o.water?.04:1.7
  }else o.visible=false
}
for(let j=0;j<75;j++){
  for(const o of items)o.rot.setFromAxisAngle(t.set(1,0,0),j/13)
  frame(1,2.45,6+j/60,.7)
  assert.equal(shade.count,0)
  assert(pose.data[3]<0&&pose.data[10]>.85)
  assert(pose.data[11]<0&&pose.data[23]>0)
}
for(const o of items){o.pos.y=1.06;o.visible=true}
// Looking at the reflected image only, no deck contact patch.
assert(frame(2,1,8,-1.06)>0)
assert.equal(shade.count,0)
for(const o of items)o.visible=false
assert.equal(frame(2,1,9),0)
console.log('Windblown packages, contact ellipses, coverage and reflected frustum passed.')
