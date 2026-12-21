import * as T from 'three'

// Dimensions in millimetres. The raised glass, protector, rails, buttons,
// countersinks and lens barrel are one opaque indexed casing.
const {sin,cos,PI}=Math
const edge=0x847762, nick=0xc0ad8d, iron=0x555552, black=0x181817,
  rubber=0x31302c, gunmetal=0x363e40, enamel=0xd07c35
function shell(){
  const xyz=[],rgb=[],indices=[],c=new T.Color()
  let seed=842
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

  function pt(x,y,z,col){
    c.set(col)
    const r=.94+.12*noise()
    xyz.push(x*.001,y*.001,z*.001)
    rgb.push(c.r*r,c.g*r,c.b*r)
  }
  // Concentric rounded rectangles share a profile. A negative face sign
  // reverses winding for the battery door and the rear camera.
  function contour(x,y,profile,n,sign=1,cap=true){
    const count=4*(n+1)
    for(let j=0;j<profile.length;j++){
      const [w,h,r,z,col]=profile[j],base=xyz.length/3
      for(let k=0;k<4;k++)for(let t=0;t<=n;t++){
        const a=.5*PI*(k+t/n)
        pt(x+sign*((k===0||k===3?1:-1)*(w*.5-r)+r*cos(a)),y+(k<2?1:-1)*(h*.5-r)+r*sin(a),sign*z,col)
      }
      if(j)for(let i=0;i<count;i++){
        const a=base+i,b=base+(i+1)%count
        indices.push(a-count,b-count,a,a,b-count,b)
      }
      if(cap&&j===profile.length-1)for(let i=1;i<count-1;i++)indices.push(base,base+i,base+i+1)
    }
  }
  function plate(x,y,w,h,r,z,col,sign=1,n=1){
    contour(x,y,[[w,h,r,z,col]],n,sign)
  }
  function hub(x,y,r,z,col,sign=1){
    const base=xyz.length/3
    for(let i=0;i<10;i++)pt(x+sign*r*cos(.2*PI*i),y+r*sin(.2*PI*i),z*sign,col)
    for(let i=1;i<9;i++)indices.push(base,base+i,base+i+1)
  }
  contour(0,0,[
    [69,147,7,-5.2,iron],[72,150,9,-4,black],[74,152,10,-2.7,rubber],
    [74,152,10,-.5,iron],[73.6,151.6,9.8,-.23,black],[74,152,10,0,rubber],
    [74,152,10,2.45,gunmetal],[73.6,151.6,9.8,3,edge],[72,150,9,4.61,gunmetal],
    [71.45,149.45,8.7,5,nick],[70.2,148.2,8,5.45,iron],
    [69,147,7.4,5.5,black],[68.25,146.25,7.2,5.06,black],
    [67.7,145.7,7,5.07,0x515d62],[67.3,145.3,6.8,5.27,0x14191c]
  ],5)
  plate(0,71.6,15,1.5,.74,5.30,0x070704)
  for(let i=-6;i<=6;i++)plate(i,71.55,.33,.82,.14,5.34,iron)
  hub(11,71.42,1.34,5.31,iron)
  hub(11,71.42,1.16,5.34,0x07080b)
  hub(11.2,71.1,.59,5.37,0x27343b)
  hub(10.75,71.65,.22,5.4,0xb5d0d3)
  plate(0,-71.2,16,1,.42,5.31,iron)
  plate(0,-71.33,15,.31,.12,5.34,edge)
  for(const sx of [-1,1]){
    for(const sy of [-1,1]){
      const x=30.35*sx,y=70.7*sy
      hub(x,y,1.48,5.3,black)
      hub(x,y,1.08,5.34,edge)
      hub(x,y,.67,5.37,0x343231)
      plate(x,y,1.15,.31,.04,5.4,black)
      for(let j=0;j<10;j++){
        const a=noise()*PI*.5
        const w=.24+noise()*.6
        plate(sx*(26.9+7.15*cos(a)),sy*(66+7.15*sin(a)),w,.15,.05,5.49,noise()<.5?nick:black)
      }
    }
    // Protected side keys and knurling around the rocker.
    for(const y of sx===1?[23]:[17,32]){
      const h=sx===1?16:12
      contour(sx*36.2,y,[[2.6,h,1,-.4,black],[2.6,h,1,2.2,iron],[1.8,h-.56,.78,2.7,sx===1?enamel:edge]],1)
      for(let i=0;i<5;i++)plate(sx*36.2,y+2*i-4,1.8,.54,.15,2.75,black)
    }
  }
  contour(0,0,[[69,147,7,5.2,gunmetal],[66,144,6,5.44,iron],[65,143,6,5.45,rubber]],3,-1)
  contour(15,56,[[25,24,5,5.46,edge],[24,23,4,5.52,gunmetal]],2,-1)
  for(const m of [9,21]){
    hub(m,56,5.47,5.55,edge,-1)
    hub(m,56,4.85,5.58,black,-1)
    hub(m,56,2.66,5.6,0x223546,-1)
    hub(m+1,57,.51,5.62,0x6f828d,-1)
  }
  plate(0,-49,33,17,.7,5.48,edge,-1)
  for(let i=0;i<23;i++)plate(i*1.25-14,-49,.25+.65*noise(),11,.09,5.5,black,-1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.39}))
  mesh.receiveShadow=true
  return mesh
}

const cyan='#52eff6', ice='#e0f4f2', gold='#ffbf76', muted='#96bfca', dark='#08181d'
const pages=['Canal map','Station','Field notes']
const skies=['Clear','Scattered','Cloudy','Overcast','Rain','Thunder','Fog']
// All screens, including mutable digits, weather words and switch states,
// are printed once. Changing a page never uploads another texture.
function screens(){
  const canvas=document.createElement('canvas')
  canvas.width=960
  canvas.height=816
  const c=canvas.getContext('2d')
  c.textBaseline='middle'
  function type(text,x,y,px,col=ice,align='left',width=280,font='Sora, sans-serif'){
    c.fillStyle=col
    c.font='500 '+px+'px '+font
    c.textAlign=align
    c.fillText(text,x,y,width)
  }
  function block(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function line(a,b,x,y,col,w=2){
    c.strokeStyle=col;c.lineWidth=w
    c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
  }
  function disc(x,y,r,col){
    c.fillStyle=col
    c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
  }
  function chart(){
    const X=x=>160+3*x,Y=z=>446+3*z
    for(let x=10;x<319;x+=30)line(x,144,x,546,'#163038',1)
    for(let y=146;y<547;y+=30)line(7,y,313,y,'#163038',1)
    block(X(-10),Y(-100),60,384,'#103842')
    for(let j=0;j<4;j++)for(let i=0;i<64;i++){
      function contour(q){return X(-7+4.6*j+.72*sin(.46*q+j)+.39*sin(q*.73+2*j))}
      line(contour(i),Y(-100+2*i),contour(i+1),Y(-98+2*i),'#1b515e',1)
    }
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        const z=6-i*12-(i>3?14:0)
        const x=X(side<0?-21:10),y=Y(z-5.7)
        const opened=side<0?i===1||i===2:i===2||i===4
        block(x,y,33,34,opened?'#b88e5b':'#335763')
        block(x+2,y+2,29,30,opened?'#705236':'#233f49')
        for(let n=0;n<3;n++)block(x+5,y+5+n*9,23,5,opened?'#9f7c50':'#345965')
      }
      for(const [a,b] of [[-36,12],[-98,-50]]){
        for(const x of [8.8,22])line(X(x*side),Y(a-1),X(x*side),Y(b+1),cyan,3)
        for(const z of [a-1,b+1])line(X(side*8.8),Y(z),X(22*side),Y(z),cyan,3)
      }
      line(X(22*side),Y(-37),X(22*side),Y(-49),cyan,3)
      line(X(8.8*side),Y(13),X(8.8*side),Y(19),cyan,3)
    }
    line(X(-8.8),Y(19),X(8.8),Y(19),cyan,3)
    for(const z of [8,-33,-67])line(X(-8.8),Y(z),X(8.8),Y(z),cyan,5)
    block(X(-8.7),Y(19),52,39,'#a5784c')
    line(X(-8),Y(4),X(-3),Y(4),ice,6)
    for(const [name,x,z,offset] of [
      ['Mercer',16,-56,0],['Deli',16,-18,0],['No. 127',-16,-18,-16],
      ['Bodega',-16,-6,-11],['Dock',-5,4,13],['Shelter',5,25,1]
    ]){
      const s=Math.sign(x),y=Y(z)
      const anchor=x<0?84:236
      line(X(x),y,anchor,y+offset,gold,2)
      disc(X(x),y,5,gold)
      type(name,anchor+s*6,y+offset,22,gold,x<0?'right':'left',73)
    }
    type('10 m',20,178,18,muted)
    line(22,196,52,196,muted)
    line(22,190,22,199,muted)
    line(52,190,52,199,muted)
  }
  function station(){
    type('Local time',18,169,24,muted)
    type('Sky',18,225,24,muted)
    line(18,260,301,260,'#30525a')
    type('ORCHARD HOUSE',18,301,22,gold)
    for(let i=0;i<4;i++){
      const y=355+i*53
      type(['Water filter','Lights','Stove fire','Cooker'][i],18,y,24)
      line(18,y+25,301,y+25,'#203c41',1)
    }
  }
  function journal(){
    type('04 SEP    /    ORCHARD',18,173,21,gold)
    const rows=['First ferry at dawn.','Everyone made it.','','For the next crew,','water is on the roof.','Take the stairs by','the kitchen.']
    for(let i=0;i<rows.length;i++)type(rows[i],18,230+38*i,28,ice,'left',281,'Georgia, serif')
    type('— C. Ramos',18,515,25,muted,'left',240,'Georgia, serif')
  }
  for(let j=0;j<3;j++){
    c.save();c.translate(320*j,0)
    const bg=c.createLinearGradient(0,0,0,660)
    bg.addColorStop(0,'#13373e');bg.addColorStop(.25,dark);bg.addColorStop(1,'#081215')
    c.fillStyle=bg;c.fillRect(0,0,320,660)
    for(let i=0;i<3;i++){
      const x=18+10*i
      line(x,45,x+11,28,cyan,5)
      block(240+i*22,34,16,6,i===j?cyan:'#4a7078')
    }
    type('LES   /   RELAY',65,38,19,cyan,'left',155,'"IBM Plex Mono Medium", monospace')
    type(pages[j],17,96,43,ice,'left',285,'Orbitron, sans-serif')
    line(18,135,302,135,'#54818e')
    if(j===0)chart()
    else if(j===1)station()
    else journal()
    block(18,568,284,70,'#15424b')
    block(18,568,5,70,cyan)
    type(pages[(j+1)%3],46,604,29,cyan)
    line(264,593,275,604,cyan,3);line(275,604,264,615,cyan,3)
    c.restore()
  }
  block(0,660,960,156,dark)
  for(let i=0;i<11;i++)type(i===10?':':String(i),12+i*24,688,34,ice,'center',22,'"IBM Plex Mono Medium", monospace')
  for(let i=0;i<7;i++)type(skies[i],i*136+133,741,26,ice,'right',130)
  for(let i=0;i<2;i++){
    const x=i*92,col=i?cyan:gold
    disc(x+12,791,6,col)
    type(i?'ON':'OFF',x+87,791,24,col,'right',63)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  // Filter the small readouts, including independently addressed clock
  // digits, with the panel footprint. No texture rebuild on tap.
  map.minFilter=T.LinearMipmapLinearFilter
  map.name='LES relay display'
  return map
}

// Emissive phosphor and the first-surface reflection are resolved in
// linear light. The game applies exposure, weather, motion and tone mapping.
const vertexShader=`
varying vec2 panel;
varying vec3 viewer;
void main(){
  panel=vec2(uv.x,1.-uv.y)*vec2(320.,660.);
  viewer=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D map;
uniform float page, daylight, sky;
uniform vec4 statusLights, clockFace;
uniform vec2 marker;
varying vec2 panel;
varying vec3 viewer;
void main(){
  vec2 uv=panel;
  vec2 q=abs(uv-vec2(160.,330.))-vec2(138.,308.);
  if(length(max(q,0.))>22.) discard;
  vec2 p=uv+vec2(320.*page,0.);
  if(page==1.){
    if(p.y>147. && p.y<191. && uv.x>182. && uv.x<302.){
      float i=floor((uv.x-182.)/24.);
      float glyph=i==0.?clockFace.x:i==1.?clockFace.y:i==2.?10.:i==3.?clockFace.z:clockFace.w;
      p=vec2(uv.x-182.+24.*(glyph-i),688.+uv.y-169.);
    }else if(p.y>203. && p.y<247. && uv.x>166. && uv.x<302.){
      p=vec2(uv.x-166.+sky*136.,741.+uv.y-225.);
    }else if(p.y>331. && p.y<540. && uv.x>210. && uv.x<302.){
      float i=floor((uv.y-331.)/53.);
      float dy=uv.y-355.-53.*i;
      float bit=i==0.?statusLights.x:i==1.?statusLights.y:i==2.?statusLights.z:statusLights.w;
      if(abs(dy)<19.)p=vec2(uv.x-210.+92.*bit,791.+dy);
    }
  }
  vec2 atlas=vec2(960.,816.);
  vec3 pixel=textureGrad(map,vec2(clamp(p.x,.5,959.5)/960.,1.-p.y/816.),
                         dFdx(uv)/atlas,dFdy(uv)/atlas).rgb;
  if(page==0.){
    float d=distance(marker,uv);
    pixel=mix(pixel,vec3(.036,.85,1.),.48*(1.-smoothstep(12.,25.,d)));
    pixel=mix(pixel,vec3(.003,.021,.028),1.-smoothstep(11.,13.,d));
    pixel=mix(pixel,vec3(1.),1.-smoothstep(8.,10.,d));
    pixel=mix(pixel,vec3(.04,.82,1.),1.-smoothstep(4.,6.,d));
  }
  vec3 v=normalize(viewer);
  float flare=smoothstep(.0,.4,v.y-.33*v.x);
  float edge=pow(1.-abs(v.z),3.);
  pixel*=1.06+.78*daylight;
  pixel+=vec3(.62,.82,1.)*(.019*flare+.07*edge)*daylight;
  gl_FragColor=vec4(pixel,1.);
}`

export function fieldPhone(k){
  const root=new T.Group()
  root.name='Lower East Side relay'
  const uniforms={map:{value:screens()},page:{value:0},daylight:{value:1},sky:{value:0},
    marker:{value:new T.Vector2(145.6,458)},clockFace:{value:new T.Vector4()},
    statusLights:{value:new T.Vector4()}}
  const lcd=new T.Mesh(new T.PlaneGeometry(.066,.136125),
    new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  lcd.position.z=.00539
  lcd.name='Relay screen'
  root.add(shell(),lcd)
  root.traverse(o=>o.layers.set(1))
  root.visible=false
  function update(t,page,feet){
    const w=k.weather,r=k.refuge
    uniforms.page.value=page
    uniforms.daylight.value=w.daylight
    if(page===0)uniforms.marker.value.set(
      T.MathUtils.clamp(160+3*feet.x,13,307),T.MathUtils.clamp(446+3*feet.z,153,538))
    if(page===1){
      const minutes=Math.floor(w.hour*60+1e-6)%1440
      const h=Math.floor(minutes/60),m=minutes%60
      uniforms.clockFace.value.set(Math.floor(h/10),h%10,Math.floor(m/10),m%10)
      uniforms.sky.value=w.fog>.6?6:w.storm>.73&&w.rain>.4?5:w.rain>.16?4:w.cloud>.72?3:w.cloud>.4?2:w.cloud>.15?1:0
      uniforms.statusLights.value.set(+r.pump,+r.lights,+r.fire,+r.cooker)
    }
  }
  return {root,update}
}
