'use strict'
// Capture the same light receivers from the real world, including oblique glass.
// Compare the two floors separately, and replay on both sides of a camera cut.
const assert=require('node:assert/strict')
const fs=require('node:fs')
module.exports=async function({ren,gl,city,p,T,checkGL,w,h,createCanvas}){
 const {k}=city,sky=k.weather,env=process.env
 const eye=new T.Vector3(),feet=new T.Vector3(),pixels=new Uint8Array(w*h*4)
 const image=createCanvas(w,h),ctx=image.getContext('2d'),im=ctx.createImageData(w,h)
 const path=env.DEST
 if(path)fs.mkdirSync(path,{recursive:true})
 let t=20
 sky.timeMode=Number(env.HOUR||4)
 sky.advance(eye,t,20,.41)
 k.updateSkyLight();k.invalidateSky()
 const means={}
 let checked=0
 function capture(name,quality=97){
   if(!path)return
   for(let y=0;y<h;y++)im.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
   ctx.putImageData(im,0,0)
   fs.writeFileSync(path+'/'+name+'.jpg',image.toBuffer('image/jpeg',quality))
 }
 function draw(name,at,save=true){
   const [x,y,z,yaw,pitch=-.08,inside=0]=at
   eye.set(x,y,z);feet.set(x,y-1.68,z)
   const ok=city.draw(eye,yaw,pitch,feet,t,1/60,inside,.41,0,false,null,0,0)
   t+=1/60
   assert(ok,'Presentation failed '+name)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   checkGL(name)
   let total=0,hi=0
   for(let i=0;i<pixels.length;i+=4){
     const lum=(pixels[i]*.25+pixels[i+1]*.625+pixels[i+2]*.125)
     total+=lum;hi=Math.max(hi,lum)
   }
   assert(hi>12&&total>0,'Black image '+name)
   checked++
   if(!save)return
   means[name]=+(total/w/h).toFixed(3)
   capture(name)
 }
 const scenes={
   pizza:[-8.65,2.67,2.55,1.571,-.13],vintage:[8.2,2.67,8.2,-1.571,-.13],
   laundry:[8.5,2.67,-30,-1.571,-.23],
   dock:[-4.8,2.68,4,.183,-.016],cross:[6.2,2.6,-5,1.566,.007],
   pane:[-6.78,2.57,-5.29,1.58,-.071],threshold:[-9.25,2.61,-4.392,1.48,-.094],
   bodega:[-13.21,2.68,-4.84,1.56,-.18,1],deli:[11.92,2.66,-17.18,-1.51,-.16,1],
   apartment:[-14.05,2.68,-16.06,.2,-.14,1],mercer:[12.09,2.66,-57.48,-1.858,-.148,1],
   street:[-4.47,2.62,-24,.48,.08],roof:[-11.1,16.11,-4.1,2.435,-.21],water:[.17,.39,-22.9,.081,.045],
   house:[-.26,2.56,5.09,-3.125,.17],entry:[.07,3.3,16.12,3.12,-.09],
   glass:[-4.68,3.52,18.25,3.43,-.14],hall:[-5.29,3.33,19.97,3.86,-.108,1],
   stove:[-4.37,3.04,21.11,2.243,-.21,1],kitchen:[2.11,3.24,23.5,-1.33,-.136,1],
   stairs:[7.45,3.58,26.96,3.14,.28,1],mezzanine:[.9,7.24,27.21,.104,-.1,1],
   workshop:[.15,11.2,26.18,2.07,-.101,1],library:[1.83,15.17,20.28,-1.956,-.241,1],
   greenhouse:[-.8,19.04,25.5,3.62,-.11]
 }
 draw('initial',scenes.dock,false)
 await city.prepareInteractions()
 const ready=new Set(ren.info.programs),cold=new Set()
 const render=ren.renderBufferDirect
 ren.renderBufferDirect=function(camera,scene,g,m,...args){
   const v=render.call(this,camera,scene,g,m,...args)
   if(m.isMeshStandardMaterial&&!ready.has(this.properties.get(m).currentProgram))cold.add(m.id)
   return v
 }
 function approach(){
   // Track across both thresholds at walking speed, one rendered sample
   // per 10 cm. Include the real glazed door and the mill door swing.
   p.setView(2)
   const entrance=k.doors.find(d=>Math.abs(d.root.position.x)<1&&d.root.position.z>19&&d.root.position.z<19.5)
   assert(entrance)
   const rates={}
   for(const name of ['market','mill']){
     const mill=name==='mill'
     let prior,worst=0,lo=255,hi=0
     for(let i=0;i<=80;i++){
       const progress=i*.1
       if(mill&&i>=18){
         entrance.t=entrance.goal=Math.min(1,(i-18)/18)
         entrance.root.rotation.y=entrance.angle+Math.PI*.5*entrance.t
       }
       const inside=T.MathUtils.smoothstep(progress,4.1,5.6)
       const view=mill?[0,3.32,15.17+progress,Math.PI,-.085,inside]:
          [-6-progress,2.67,-4.41,Math.PI*.5,-.094,inside]
       t+=1/30
       draw(name,view,false)
       let sum=0
       for(let j=0;j<pixels.length;j+=4)sum+=pixels[j]+2*pixels[j+1]+pixels[j+2]
       const mean=sum/pixels.length
       if(prior!=null)worst=Math.max(worst,Math.abs(prior-mean))
       lo=Math.min(lo,mean);hi=Math.max(hi,mean)
       prior=mean
     }
     rates[name]={lo,hi,worst}
     if(env.WEATHER==='clear')assert(worst<10,'Screen-wide exposure jump '+name)
   }
   console.log({rates,checked,cold:[...cold]})
   assert.equal(cold.size,0)
 }
 function sweep(){
   // Move the ranker's input independently of the eye. Hold the clock,
   // lens, weather, projection and exposure. Previously the room would
   // relight even though every receiver was at the same screen position.
   const report={}
   for(const name of ['pane','bodega','mercer','hall','workshop','roof','pizza','vintage','laundry','deli','apartment']){
     const at=scenes[name], [x,y,z,yaw,pitch,inside=0]=at
     draw(name,at,false)
     function sample(dx,dz,turn=0){
       feet.set(x+dx,y-1.68,z+dz)
       assert(city.draw(eye,yaw+turn,pitch,feet,t,0,inside,.41,0,true,null,0,0))
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       checkGL(name)
       let bright=0
       for(let i=0;i<pixels.length;i+=4)bright+=pixels[i+1]
       assert(bright>w*h)
       checked++
     }
     sample(0,0);sample(0,0)
     const ref=pixels.slice()
     capture(name+'-0',90)
     let mean=0,area=0
     for(const [dx,dz] of [[0,0],[2,0],[5,0],[-2,0],[-5,0],[0,-5],[0,5],[0,0]]){
       sample(dx,dz)
       if(dx)capture(name+'-'+dx,90)
       let sum=0,changed=0
       for(let i=0;i<pixels.length;i+=4){
         const v=Math.abs(pixels[i]-ref[i])+Math.abs(pixels[i+1]-ref[i+1])+Math.abs(pixels[i+2]-ref[i+2])
         sum+=v
         if(v>30)changed++
       }
       mean=Math.max(mean,sum/(w*h*3))
       area=Math.max(area,100*changed/(w*h))
     }
     sample(0,0,Math.PI);sample(0,0)
     let delta=0
     for(let i=0;i<pixels.length;i+=4)delta+=Math.abs(pixels[i+1]-ref[i+1])
     report[name]={mean:+mean.toFixed(4),area:+area.toFixed(3),returnGreen:+(delta/(w*h)).toFixed(3)}
   }
   console.log({checked,report,cold:[...cold]})
   if(!env.BASELINE){
     assert.equal(cold.size,0,'Standard lighting shader linked during traversal')
     for(const [name,r] of Object.entries(report)){
       assert(r.mean<.25&&r.area<.5,'Relit '+name)
       assert(r.returnGreen<1,'Turn '+name)
     }
   }
 }
 // Reuse the original warm set for all checks. Walk through the doors
 // last because this path opens the glass and warehouse entrances.
 if(env.APPROACH)return approach()
 if(env.SWEEP)return sweep()
 for(const [name,at] of Object.entries(scenes)){
   if(env.ONLY&&!env.ONLY.split(',').includes(name))continue
   draw(name,at)
 }
 if(!env.ONLY){
   k.refuge.lights=false
   draw('emergency',scenes.hall)
   k.refuge.fire=false
   draw('unlit',scenes.stove)
   k.refuge.lights=true;k.refuge.fire=true
   draw('return',scenes.hall)
   assert(means.hall>means.emergency,'Power control')
   assert(means.stove>means.unlit,'Fire control')
 }
 if(!env.BASELINE)assert.equal(cold.size,0,'Standard lighting shader linked after warmup')
 console.log({means,checked,cold:[...cold],programs:ren.info.programs.length,memory:ren.info.memory})
 if(env.DISTRICT_SWEEP==='1'&&!env.ONLY){
   sweep()
   approach()
 }
}
