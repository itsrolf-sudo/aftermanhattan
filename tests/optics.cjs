'use strict';
// OPTICS=1 WEATHER=clear W=448 node tests/renderer.cjs
// Use the real moving player, HDR scene and lens shaders. Meter readback
// forces a driver sync, so keep this separate from the performance test.
const assert=require('node:assert/strict');
module.exports=function checkOptics({ren,gl,city,p,checkGL,w,h}){
  const render=ren.render.bind(ren),meter=new Uint8Array(4);
  const dt=1/30,cam=city.camera;
  const base=Math.tan(cam.fov*Math.PI/360);
  let count=0,reads=0,u,stops=0,delta=0,peak=0,dip=0,immersed=0;
  ren.render=(scene,camera)=>{
    const result=render(scene,camera);
    const buffer=ren.getRenderTarget();
    if(buffer?.width===1&&buffer?.height===1){
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,meter);
      const next=Math.log2(.65+(meter[0]+meter[1]/255)/255);
      assert(next>=-.391&&next<=.431,'Iris outside limits');
      delta=Math.abs(next-stops);
      stops=next;reads++;
    }
    const uniforms=scene.children[0]?.material?.uniforms;
    if(uniforms?.shutter&&uniforms.previousClip)u=uniforms;
    return result;
  };
  const shutter=()=>u.shutter.value;
  function frame(blur=1,pause=false){
    const t=++count*dt;
    if(!pause)p.update(t,dt);
    delta=0;
    city.draw(p.eye,p.lens.yaw,p.lens.pitch,p.feet,t,dt,p.indoor,.58,0,pause,p.climbing,
      p.roll,blur*p.lens.blur,p.lens.fov);
    assert(u&&Number.isFinite(shutter()));
    assert(Math.abs(Math.tan(cam.fov*Math.PI/360)/base-1-p.lens.fov)<.000025);
    assert(Math.abs(cam.rotation.y-p.lens.yaw)<1e-8);
    if(!blur||pause)assert.equal(shutter(),0);
    peak=Math.max(peak,cam.fov);
    if(u.immersion.value>0){
      assert(p.swimming);
      assert(Math.abs(u.immersion.value-p.lens.immersion)<.01);
      immersed++;dip=Math.max(dip,u.immersion.value);
    }
    checkGL('optics '+count);
  }
  p.setView(0);p.feet.set(-4.8,1,2.75);p.look(p.yaw,p.pitch+.22);
  frame();assert.equal(shutter(),0);
  const rest=cam.fov;
  p.keys.KeyW=p.keys.ShiftLeft=true;
  for(let i=0;i<17;i++)frame();
  assert(peak>rest+1&&peak<rest+2.3&&shutter()>0);
  p.jump();
  for(let i=0;i<53;i++)frame();
  assert(immersed>=2&&dip>.05&&p.swimming&&p.eye.y>.14);
  p.keys.KeyW=p.keys.ShiftLeft=false;
  p.setView(2);
  p.feet.set(-8.72,1,-4.09);
  p.look(p.yaw+.22,p.pitch-.65);
  frame();assert.equal(shutter(),0);
  const bright=stops;
  const n=reads;
  frame(1,true);assert.equal(reads,n);
  // Cross the real bodega threshold, keeping the room behind its door.
  p.look(p.yaw-1.57,p.pitch+.11);frame();
  assert.equal(shutter(),0,'A rapid turn left a blur streak');
  let biggest=delta,active=0;
  p.keys.KeyW=true;
  for(let i=0;i<110;i++){
    if(p.feet.x< -13.35)p.keys.KeyW=false;
    frame(i>30&&i<52?0:1);
    if(shutter()>0)active++;
    biggest=Math.max(biggest,delta);
  }
  assert(active>15);
  assert(p.indoor>.94&&p.feet.x< -12.8);
  assert(biggest<.098&&stops>bright+.04,'Unstable doorway '+[bright,stops,biggest]);
  const dark=stops;
  city.resize(w,h);
  p.look(.05,.01);frame();assert.equal(shutter(),0);
  assert(reads<count);
  console.log(JSON.stringify({frames:count,reads,rest,peak,immersed,dip,bright,dark,biggest}));
};
