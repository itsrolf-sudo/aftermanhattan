'use strict'
// MIRROR_TEST=1 W=234 H=416 Q=0 node tests/renderer.cjs
// Verify the real layer routing, attachments, update cadence and GL state.
// Re-render a staged capture in one pass at its actual oblique projection.
const assert=require('node:assert/strict')
module.exports=({ren,city,p,checkGL,T,q,w,h})=>{
  const {scene,weather}=city.k
  const water=scene.getObjectByName('Flood level · planar reflection and refraction')
  const u=water.material.uniforms,render=ren.render.bind(ren)
  const dt=1/60
  let t=0,lead=0,commits=0,immediate=0,steps=0,peak=0,active=null,cam=null
  let cursor=0,full=0
  const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const probe=new T.ShaderMaterial({
    uniforms:{rgb:u.reflection,dist:u.mirrorDepth},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D rgb,dist;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      vec3 c=texelFetch(rgb,p,0).rgb;
      gl_FragColor=vec4(c/(1.+c),texelFetch(dist,p,0).r);
    }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),probe))
  const target=new T.WebGLRenderTarget(1,1)
  function read(){
    target.setSize(active.width,active.height)
    const data=new Uint8Array(active.width*active.scissor.w*4)
    ren.setRenderTarget(target)
    render(screen,lens)
    ren.readRenderTargetPixels(target,0,0,active.width,active.scissor.w,data)
    ren.setRenderTarget(null)
    checkGL('probe')
    return data
  }
  function compare(){
    const staged=read(),calls=ren.info.render.calls
    water.visible=false
    ren.setRenderTarget(active)
    render(scene,cam)
    ren.setRenderTarget(null)
    water.visible=true
    full=ren.info.render.calls-calls
    const single=read()
    let error=0,changed=0
    for(let i=0;i<single.length;i++){
      const d=Math.abs(staged[i]-single[i])
      error+=d
      if(i%4===3&&d>1)changed++
    }
    console.log({stages:lead,peak,full,meanError:error/single.length,depthChanged:changed})
    // Weather advances during staging. Bound radiance error independently
    // of the depth test for missing or overlapping geometry.
    assert(error/single.length<.65)
    assert(changed<single.length*.0001)
    assert(peak<full*.85)
    lead=peak=0
  }
  ren.render=(view,c)=>{
    const dest=ren.getRenderTarget(),calls=ren.info.render.calls
    const result=render(view,c)
    if(view===scene&&dest?.texture.name==='Ludlow St / reflected radiance'){
      if(c.layers.mask===8){
        if(ren.autoClear){lead=0;peak=0}
        assert.notEqual(dest.texture,u.reflection.value)
        assert.notEqual(dest.depthTexture,u.mirrorDepth.value)
        lead++
        steps++
      }else if(!ren.autoClear){
        assert(lead>0)
        commits++
        active=dest;cam=c
      }else{
        immediate++
        lead=peak=0
      }
      if(lead)peak=Math.max(peak,ren.info.render.calls-calls)
    }
    return result
  }
  function frame(yaw=.183){
    const old=commits
    ren.info.reset()
    assert(city.draw(p.eye,yaw,-.04,p.feet,t+=dt,dt,0,.55))
    assert.equal(ren.getRenderTarget(),null)
    assert(ren.autoClear)
    if(old!==commits){
      assert.equal(u.reflection.value,active.texture)
      assert.equal(u.mirrorDepth.value,active.depthTexture)
      compare()
    }
    scene.traverse(o=>assert(!(o.layers.mask&8),'Leaked staging layer on '+o.id))
    checkGL('frame '+(++cursor))
  }
  p.setView(0)
  weather.mode=3;weather.timeMode=2;weather.advance(p.eye,0,16,.57)
  for(let i=0;i<70&&commits<2;i++)frame()
  assert(commits>=2)
  for(let i=0;i<44&&!lead;i++)frame()
  assert(lead>0)
  const before=immediate
  frame(-1.53)
  assert.equal(immediate,before+1)
  assert(!lead)
  frame()
  city.resize(h,w)
  frame()
  for(let i=0;i<24;i++){p.eye.z-=.029;frame()}
  city.quality(q===0?1:0)
  frame()
  p.eye.y=-2;frame()
  assert(!water.visible)
  p.eye.y=.42;frame()
  assert(water.visible)
  console.log({commits,steps,immediate,frames:cursor})
}
