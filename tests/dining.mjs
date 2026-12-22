// Exercise actual wrist transforms and indexed serving ranges with skipped
// frames, steep pitches and both aspect ratios. No renderer required.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
const three=new URL('../dist/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,c,next){return next(id==='three'?three:id,c)}})
const ctx=new Proxy({measureText:()=>({width:67})},{get:(o,k)=>o[k]||(()=>ctx)})
global.Path2D=class {}
global.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){}})}
const {createKit}=await import('../dist/kit.js')
const {climbingBody}=await import('../dist/climb-body.js')
const {portions}=await import('../dist/survival.js')

const radii={water:39,soda:33,tin:41,coffee:38,milk:41,juice:41,meal:42,pizza:21,sandwich:32,
  apple:39,tomato:36,orange:39,vegetable:29,banana:22,cake:28,pastry:30,bread:29,candy:19,snack:42,cereal:42}
let frames=0,contacts=0
for(const aspect of [16/9,9/16]){
  const k=createKit(new T.Scene()),portrait=aspect<1
  k.viewportHeight=portrait?910:720
  const p=k.pov={yaw:1.89,blocked:()=>portrait?.22:2}
  const camera=new T.PerspectiveCamera(portrait?79:67,aspect,.055,650)
  camera.position.set(-2.47,1.69,9.11)
  camera.rotation.set(portrait?-1.29:-.31,p.yaw,.068,'YXZ')
  const pose=climbingBody(k,camera),rig=k.scene.getObjectByName('Ladder grip')
  const held=rig.getObjectByName('Held provision'),[vessel,food,lid]=held.children
  const [left,right]=rig.children[0].children.slice(1)
  const wrist=right.getObjectByName('Carpus and digits').parent
  const spoon=left.getObjectByName('Carpus and digits').parent.children[1]
  const target=new T.Vector3(.01,-.03,-.69).applyQuaternion(camera.quaternion).add(camera.position)
  function frame(a){
    p.reach=a
    pose(null,++frames/60,1/60)
    rig.updateMatrixWorld(true)
    rig.traverseVisible(m=>{
      assert(m.matrixWorld.elements.every(Number.isFinite),m.name)
      if(m.parent===held){
        assert(m.geometry.drawRange.count>0)
        assert(m.geometry.drawRange.start+m.geometry.drawRange.count<=m.geometry.index.count)
      }
    })
  }
  for(const [type,[,,,duration]] of Object.entries(portions)){
    const item={type,duration,pos:target}
    const a={item,age:0,contact:.42,kind:'consume',target}
    let start
    for(const u of [.07,.18,.24,.29,.33,.38,.421,.47,.498,.59,.665,.732,.8,.91,.95,.999]){
      a.age=u*duration
      a.engaged=a.age>=a.contact
      frame(a)
      const dry=!['water','juice','milk','soda','tin','candy','snack','cereal','meal','coffee'].includes(type)
      assert.equal(held.visible,a.engaged&&u<(dry?.73:.937),type)
      if(!held.visible)continue
      contacts++
      const socket=new T.Vector3(0,.085,-.014-radii[type]*.001).applyMatrix4(wrist.matrixWorld)
      assert(socket.distanceTo(a.held)<1e-6,'wrist contact '+type)
      assert(held.getWorldPosition(new T.Vector3()).distanceTo(a.held)<1e-6)
      if(u===.29){
        assert.equal(lid.visible,['water','juice','milk','soda','tin','candy','snack','cereal'].includes(type))
        if(food.visible)start=food.geometry.drawRange.start
      }
      if(start!==undefined){
        assert.equal(food.visible,u<.73)
        if(u>.49&&u<.73)assert.notEqual(start,food.geometry.drawRange.start)
      }
      if(u===.47)assert.equal(spoon.visible,type==='meal'||type==='tin')
    }
    frame(null)
    assert(!rig.visible&&!held.visible&&!spoon.visible)
  }
  // Preserve the particular vessel on the shelf even when nutrition
  // categories overlap, e.g. coffee served in a can or a PET bottle.
  for(const [stock,type,radius] of [['jar','tin',.043],['can','coffee',.033],['bottle','coffee',.039]]){
    const item={stock,type,variant:4,duration:portions[type][3]}
    const a={item,kind:'consume',engaged:true,contact:.42,target}
    for(const u of [.282,.334,.42,.49,.66,.79]){
      a.age=u*item.duration
      frame(a)
      const socket=new T.Vector3(0,.085,-.014-radius).applyMatrix4(wrist.matrixWorld)
      assert(socket.distanceTo(a.held)<1e-6,'variant '+stock)
      assert.equal(lid.visible,u<.39||stock==='can')
      assert.equal(spoon.visible,stock==='jar'&&u>.39)
      contacts++
    }
  }
  for(const variant of [5,0,2,6,1]){
    frame({item:{type:'water',stock:'bottle',variant,duration:3.17},age:1.1,kind:'consume',engaged:true,contact:.42,target})
    const {attributes,index,drawRange}=vessel.geometry
    const j=index.getX(drawRange.start+11*24*6)
    assert.equal(Math.floor(attributes.uv.getX(j)*8),variant)
  }
  const {color}=vessel.geometry.attributes
  const water={type:'water',duration:3.18,variant:5}
  frame({item:water,age:.84,kind:'consume',engaged:true,contact:.42,target})
  const full=color.array.slice()
  frame({item:water,age:2.65,kind:'consume',engaged:true,contact:.42,target})
  assert.notDeepEqual(color.array,full)
  const floor=()=>[{x:0,z:0,y:1,dx:2,dz:2}]
  const feet=new T.Vector3(0,1,0)
  const empty=k.scene.children.filter(o=>o.name==='Discarded packaging')
  assert.equal(empty.length,4)
  for(let n=0;n<11;n++){
    k.discard({item:water,held:new T.Vector3(.21,2,0)},feet,1.24+n*.5,floor,()=>[])
    for(let f=0;f<60;f++)for(const fn of k.dynamic)fn(f/60,1/60,0,feet)
  }
  for(const obj of empty){
    assert(obj.visible)
    const g=obj.geometry,pos=g.attributes.position
    let low=Infinity
    for(let i=0;i<g.drawRange.count;i++){
      const v=new T.Vector3().fromBufferAttribute(pos,g.index.array[i]).applyMatrix4(obj.matrix)
      low=Math.min(low,v.y)
      assert(Number.isFinite(v.x+v.y+v.z))
    }
    assert(Math.abs(low-1.001)<1e-5)
  }
  for(const fn of k.dynamic)fn(12,1/60,0,new T.Vector3(0,1,12))
  assert(empty.every(e=>!e.visible))
  const version=color.version
  frame(null)
  assert.equal(color.version,version)
  for(const age of [.11,.79,1.25,1.49,4.89,6.15,6.82,7.21,7.33]){
    frame({item:{yaw:1.7},kind:'sleep',age,target})
    assert.equal(rig.visible,(age>.43&&age<1.32)||(age>6.36&&age<7.25))
    assert(!held.visible&&!right.visible)
  }
}
console.log(frames,'poses,',contacts,'continuous wrist contacts across',Object.keys(portions).length,'portion types')
