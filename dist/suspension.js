import * as T from 'three'

// The suspended load is separate from the heavier bodies riding the surface.
// All three populations share the district clock and changing sky irradiance.
const tau=Math.PI*2
function stream(k,uniforms,name,source,capacity,vertexShader,fragmentShader,options){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(source.index)
  for(const key of ['position','uv','normal'])geometry.setAttribute(key,source.attributes[key])
  const data=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  geometry.setAttribute('packet',data)
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...options})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geometry,mat)
  mesh.frustumCulled=false
  mesh.layers.set(1)
  mesh.visible=false
  mesh.name=name
  k.scene.add(mesh)
  return {mesh,data,geometry}
}

function suspendedLoad(k,uniforms,random){
  // A camera-centred repeating volume, but positions are advected in world
  // coordinates. Fade each side of the volume before wrapping the instance.
  const {mesh,data,geometry}=stream(k,uniforms,'Canal • suspended silt',
    new T.PlaneGeometry(2,2),3600,`
    uniform float elapsed,lightLevel,focal;
    attribute vec4 packet;
    varying vec2 st;
    varying vec4 tint;
    void main(){
      vec3 seed=packet.xyz;
      float id=packet.w,large=step(.927,id);
      float t=elapsed*.174;
      vec3 flow=vec3(sin(t+seed.z*.83+seed.y),.67*cos(t*.71+seed.x),cos(t*.86-seed.x*.94+seed.y));
      flow+=.21*vec3(sin(seed.y*4.+t*2.9),sin(seed.z+t*2.55),cos(seed.z*2.-t*1.73));
      flow+=vec3(.062,-.02,-.2)*t;
      vec3 r=mod(seed+flow-cameraPosition+6.,12.)-6.;
      float h=r.y+cameraPosition.y;
      vec3 p=mat3(viewMatrix)*r;
      float d=length(r);
      float f=smoothstep(.095,.55,d)*(1.-smoothstep(3.2,5.94,d));
      f*=smoothstep(.02,.095,-h)*smoothstep(-5.83,-5.42,h);
      if(f<=0.||p.z>-.06){gl_Position=vec4(2.,2.,2.,1.);return;}
      float turn=seed.x+seed.z+t*(.8+id*2.);
      float radius=.0012+.0041*id*id+.0065*large;
      float pixels=radius*focal/-p.z;
      float w=max(1.31,pixels);
      vec2 q=position.xy;
      q.x*=mix(.89,.49,large);
      p.xy+=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q*(w*-p.z/focal);
      gl_Position=projectionMatrix*vec4(p,1.);
      st=position.xy;
      // Mineral fines flash in moving shafts. Infinitely small grains
      // contribute proportionally to coverage instead of sparkling white.
      float a=f*(.21+.47*id)*min(1.,pixels+.18);
      float glint=pow(.5+.5*sin(2.4*turn+seed.y),4.);
      vec3 color=mix(vec3(.52,.82,.72),vec3(.65,.505,.23),large);
      tint=vec4(color*(.65+glint*2.21)*lightLevel,a);
    }`,`
    varying vec4 tint;
    varying vec2 st;
    void main(){
      float soft=1.-smoothstep(.04,1.,dot(st,st));
      gl_FragColor=vec4(tint.rgb,tint.a*soft);
    }`,{transparent:true,depthWrite:false})
  mesh.renderOrder=5
  for(let i=0;i<data.count;i++)data.setXYZW(i,12*random(),12*random(),12*random(),random())
  return (enabled,q)=>{
    mesh.visible=enabled
    geometry.instanceCount=q===0?1250:q===1?2300:3600
  }
}

// Air seen through water has a small bright reflection at normal incidence
// and total internal reflection beyond asin(1 / 1.333). Sample a simple
// overcast sky, dark canal and the moving key through that reflected normal.
function trappedAir(k,uniforms,random){
  const capacity=210
  const {mesh,data,geometry}=stream(k,uniforms,'Canal • entrained air',
    new T.PlaneGeometry(2,2),capacity,`
    uniform float elapsed,lightLevel,focal;
    attribute vec4 packet;
    varying vec2 st;
    varying vec3 eyeDir;
    varying float cover;
    void main(){
      vec3 center=packet.xyz;
      vec3 p=(viewMatrix*vec4(center,1.)).xyz;
      eyeDir=normalize(-p);
      float r=packet.w;
      float b=clamp((r-.002)*83.,0.,1.);
      float wave=sin(1203.*r+elapsed*15.+26.*center.y);
      vec2 v=position.xy;
      v*=vec2(1.+b*(.095+.055*wave),1.-b*(.134+.047*wave));
      v.y+=wave*.10*v.x*b;
      float pixels=r*focal/max(.075,-p.z);
      cover=min(1.,pixels)*smoothstep(.075,.173,-p.z)*(1.-smoothstep(6.,11.,-p.z));
      p.xy+=v*max(r,-p.z/focal);
      gl_Position=projectionMatrix*vec4(p,1.);
      st=position.xy;
    }`,`
    uniform float lightLevel;
    uniform vec3 key;
    varying vec2 st;
    varying vec3 eyeDir;
    varying float cover;
    void main(){
      float d=dot(st,st);
      if(d>=1.||cover<.02)discard;
      float a=sqrt(max(.0001,1.-d));
      vec3 n=normalize(vec3(st,a));
      vec3 dir=reflect(-eyeDir,n)*mat3(viewMatrix);
      float sky=smoothstep(.57,.77,dir.y);
      float rim=smoothstep(.47,.59,d);
      vec3 color=mix(vec3(.007,.035,.032),vec3(.51,.93,.98),sky);
      float spec=pow(max(.0,dot(dir,key)),55.);
      color+=vec3(4.9,4.8,3.9)*spec+vec3(.16,.26,.21)*pow(1.-a,2.);
      float opacity=(.15+.77*rim+.3*sky+spec)*cover;
      gl_FragColor=vec4(color*lightLevel,min(.99,opacity)*(1.-smoothstep(.91,1.,d)));
    }`,{transparent:true,depthWrite:false})
  data.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder=6
  const pool=Array.from({length:capacity},()=>({alive:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,phase:0,p:1}))
  const prev=new T.Vector3(Infinity,0,0)
  let slot=0,cooldown=0,burst=0,interval=0,wake=0,plume=0,last=false,crossed=false
  k.depths.releaseAir=emit
  function emit(x,y,z,vx,vy,vz,r){
    const b=pool[slot]
    slot=(slot+1)%capacity
    b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.r=r
    b.p=1-y*.097;b.phase=random()*tau;b.alive=true
  }
  return function update(t,dt,camera,q,enabled){
    if(!enabled){
      if(last&&k.dive)k.dive.breath=0
      mesh.visible=false;last=false;return
    }
    dt=Math.min(.066,Math.max(0,dt))
    const p=camera.position,m=camera.matrixWorld.elements
    const d=k.dive,depth=Math.max(0,-p.y)
    const reset=!last||p.distanceToSquared(prev)>3.25
    last=true
    if(reset){
      for(const b of pool)b.alive=false
      prev.copy(p)
      cooldown=.74;burst=interval=wake=0;crossed=false
      if(d)d.breath=0
      // Populate columns already rising from trapped pockets in wrecks.
      if(k.leaks)for(const a of k.leaks){
        if(a.distanceToSquared(p)>110)continue
        for(let i=0;i<13;i++){
          const h=random()*-a.y
          emit(a.x+.07*Math.sin(h*4.2),a.y+h,a.z+.12*Math.cos(h*2.81),
            0,.23,0,.0015+.0075*random())
        }
      }
    }
    if(depth>.06&&!crossed){
      crossed=true
      const impact=Math.min(4,Math.max(0,-(d?.vertical||0),(prev.y-p.y)/Math.max(.01,dt)))
      const n=(q===0?8:15)*(1+impact*.79)
      for(let i=0;i<n;i++){
        const angle=random()*tau,r=.22+.7*random(),x=Math.cos(angle),z=Math.sin(angle)
        emit(p.x+x*r,-.064-random()*(.4+.085*impact),p.z+z*r,
          x*.16,-.28*impact*random(),z*.16,.001+.011*random()**2)
      }
    }
    if(p.y>.071)crossed=false
    const speed=Math.min(3,d?.speed||0)
    if(depth>.22&&d?.swimming){
      cooldown-=dt
      if(cooldown<=0){
        d.breath=(d.breath||0)+1
        cooldown=3.13+random()*1.38-.32*speed
        plume=(random()>.5?-1:1)*(.051+.035*random())
        burst=.44+.24*random()
      }
      const breathing=burst>0
      burst=Math.max(0,burst-dt)
      wake+=dt*((breathing?35:0)+speed*4)*(q===0?.57:1)
      while(wake>=1){
        wake--
        const side=breathing?plume+.108*(random()-.5):.62*(random()-.5)
        const forward=breathing?.182+random()*.106:-.19
        const x=p.x+m[0]*side-m[8]*forward,z=p.z+m[2]*side-m[10]*forward
        emit(x,p.y-.14-random()*.054,z,-m[8]*.25+side*m[0],.18+.12*random(),-m[10]*.25+side*m[2],.001+.008*random()**2)
      }
    }else{cooldown=.67;burst=wake=0}
    prev.copy(p)
    interval-=dt
    if(interval<=0&&k.leaks){
      interval=.33+random()*.47
      for(const a of k.leaks)if(a.distanceToSquared(p)<139&&random()<.61){
        for(let i=0;i<3;i++){
          emit(a.x+(random()-.5)*.053,a.y+.022,a.z+(random()-.5)*.059,
            0,.094+random()*.16,0,.0017+.009*random()**2)
        }
      }
    }
    let count=0
    const drag=1-Math.exp(-dt*4.6)
    for(let i=0;i<pool.length;i++){
      const b=pool[i]
      if(!b.alive)continue
      const a=b.phase+t*(3.9+b.r*211),x=b.x,y=b.y,z=b.z
      // Expand against the changing hydrostatic pressure. Terminal rise
      // velocity depends on radius and is approached through viscous drag.
      const radius=b.r*Math.cbrt(b.p/(1-.097*y))
      b.vy+=(.105+.234*Math.min(1,98*radius)-b.vy)*drag
      b.vx+=(.058*Math.sin(t*.52+z)+.129*Math.sin(a)-b.vx)*drag
      b.vz+=(.044*Math.cos(x+t*.38)+.109*Math.cos(a*.82)-b.vz)*drag
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
      const top=y>-.078?(k.waterField?.levelAt(x,z,t,k.weather?.wind??.4)??0):0
      const distance=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2
      if(distance>157||b.y>=top-radius){b.alive=false;continue}
      if((x-p.x)*m[8]+(y-p.y)*m[9]+(z-p.z)*m[10]>-.062)continue
      data.setXYZW(count++,b.x,b.y,b.z,radius*Math.min(1,(top-b.y)*20))
    }
    mesh.visible=count>0
    if(count){
      geometry.instanceCount=count
      data.clearUpdateRanges();data.addUpdateRange(0,count*4);data.needsUpdate=true
    }
  }
}


// Hand-drawn 4 by 2 atlas. Each piece keeps one label as it rolls. No
// textures or mesh objects are allocated on a crossing of the waterline.
function salvagePrint(k,random){
  return k.canvas(1024,512,c=>{
    for(let i=0;i<8;i++){
      c.save();c.translate(i%4*256,(i>>2)*256)
      c.beginPath();c.rect(3,3,250,250);c.clip()
      const line=(txt,x,y,size,font='serif',max=226)=>{
        c.font='bold '+size+'px '+font
        c.fillText(txt,x,y,max)
      }
      if(i===0){
        c.fillStyle='#dfd2ad';c.fillRect(0,0,256,256)
        c.fillStyle='#312c29'
        c.textAlign='center'
        line('The Villager',128,38,35)
        c.fillRect(10,42,236,2)
        line('LOWER MANHATTAN     •     FRI, OCT 13     •     75¢',128,54,9,'sans-serif')
        c.fillRect(10,58,236,1)
        line('RISING TIDE',128,91,37,'sans-serif')
        c.fillStyle='#938e78';c.fillRect(11,98,154,84)
        for(let n=0;n<27;n++){
          const x=11+5.26*n,h=12+random()*53
          c.fillStyle=n%2?'#4a473e':'#393932';c.fillRect(x,161-h,10,h)
          for(let j=0;j<h-9;j+=5){
            c.fillStyle='#a69e85';c.fillRect(x+2,158-j,1,1);c.fillRect(x+4,158-j,1,1)
          }
          for(let j=0;j<3;j++){
            c.fillStyle='#5c5546';c.fillRect(x,163+random()*15,random()*14,1)
          }
        }
        c.fillStyle='#403e31'
        for(let n=0;n<3;n++)for(let y=n===2?100:188;y<250;y+=3){
          c.fillRect(10+n*79,y,47+26*random(),1.8)
        }
        c.fillStyle='#433e3633';c.fillRect(124,0,4,256);c.fillRect(0,141,256,4)
      }else if(i===1){
        c.fillStyle='#ece9cd';c.beginPath()
        c.moveTo(7,242);c.lineTo(11,18);c.lineTo(62,15);c.lineTo(74,77)
        c.bezierCurveTo(94,88,159,89,182,77);c.lineTo(186,18);c.lineTo(227,16)
        c.lineTo(249,237);c.quadraticCurveTo(169,253,7,242);c.fill()
        c.save();c.clip()
        for(let j=0;j<36;j++){
          const x=random()*256
          c.fillStyle=j%2?'#756e611a':'#fffede33'
          c.beginPath();c.moveTo(x,249);c.lineTo(x+16,251);c.lineTo(x+random()*55-33,34);c.fill()
        }
        c.restore()
        c.fillStyle='#874e38';c.textAlign='center'
        for(let n=0;n<3;n++)line('THANK YOU',128,133+n*23,24,'sans-serif',151)
        line('HAVE A NICE DAY',128,196,12,'sans-serif')
      }else if(i===2){
        c.fillStyle='#ae8333';c.beginPath();c.moveTo(129,6)
        for(let j=1;j<86;j++){
          const a=j*tau/86
          c.lineTo(128+Math.sin(a)*(88+j%2*8),123-Math.cos(a)*112)
        }
        c.fill();c.fillStyle='#a5954d';c.fillRect(126,25,5,222)
        c.strokeStyle='#746442';c.lineWidth=2
        for(let j=0;j<8;j++)for(const s of [-1,1]){
          const y=92+j*19
          c.beginPath();c.moveTo(128,y);c.quadraticCurveTo(128+s*36,y-8,128+s*58,y-43);c.stroke()
        }
      }else if(i===3){
        c.fillStyle='#baa485';c.fillRect(0,0,256,256)
        c.fillStyle='#55473a';c.textAlign='center';line('EL SOL',128,42,38,'sans-serif')
        line('GROCERY   •   STANTON ST',128,60,15,'sans-serif')
        for(let j=0;j<12;j++){
          c.fillRect(15,72+j*9,72+random()*79,3);c.fillRect(207,72+j*9,32,3)
        }
        for(let j=17;j<233;j+=4)c.fillRect(j,201,random()*4,32)
      }else{
        c.fillStyle=['#922315','#b6781a','#326183','#375e50'][i-4];c.fillRect(0,0,256,256)
        c.fillStyle='#e7deb1'
        c.fillRect(0,12,256,8);c.fillRect(0,219,256,5)
        for(let n=7;n<87;n+=4)c.fillRect(n,68,random()*4,92)
        c.textAlign='center';line(['Essex','Alba','LUDLOW','Pine'][i-4],173,127,56,'serif',126)
        line(['COLA','CITRUS','SELTZER','SPRING'][i-4],173,160,21,'sans-serif',129)
        line('NY  5¢',173,204,18,'sans-serif')
        c.fillRect(256-9,0,6,256)
      }
      // Tide stains, pulped print and a frayed, scalloped paper edge.
      c.globalCompositeOperation='source-atop'
      for(let j=0;j<940;j++){
        c.fillStyle=j%3?'#3a39221b':'#eceaca11'
        c.fillRect(6+random()*245,random()*256,1+random()*4,1+random()*5)
      }
      c.globalCompositeOperation='destination-out'
      if(i===0||i===3)for(let j=0;j<57;j++){
        c.fillRect(j%2?0:247,random()*256,6+random()*10,2+random()*14)
      }
      c.restore()
    }
  }).map
}

const driftVertex=`
  attribute vec4 packet;
  uniform float elapsed,lightLevel,driftRange;
  uniform vec3 key;
  varying vec3 normalW,viewW;
  varying vec2 st;
  varying float tile,glow,fade;
  mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float id=packet.w;
    tile=floor(id);st=uv;
    float seed=fract(id)*23.;
    vec3 center=packet.xyz;
    float t=elapsed*(.17+.08*cos(seed))+seed;
    // Vertical travel has a longer time constant than pitch and roll.
    float buoyant=tile<2.?1.:.66;
    center+=vec3(.38*sin(t)+.175*cos(t*1.53+seed),.28*sin(t*.626+seed)*buoyant,.52*cos(t*.831+seed));
    float d=distance(cameraPosition,center);
    fade=(1.-smoothstep(.71*driftRange,driftRange,d))*smoothstep(.11,.29,d);
    if(fade<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 p=position;
    vec3 n=normal;
    float roll=t*.38+sin(t*2.);
    float pitch=1.09+.41*sin(t*.923);
    if(tile<4.){
      vec2 span=tile<1.?vec2(.322,.389):tile<2.?vec2(.283,.378):tile<3.?vec2(.071,.13):vec2(.069,.182);
      vec2 v=uv-.5;
      vec2 f=vec2(v.x*8.-t*2.4,v.y*9.+t*2.1);
      vec2 df=.058*cos(f)+.012*cos(f*2.);
      p.xy=v*span;
      p.z=dot(.058*sin(f)+.006*sin(f*2.),span)+.49*span.x*v.x*v.x;
      n=normalize(vec3(-8.*df.x-.98*v.x,-9.*df.y,1.));
      if(tile==1.){
        p.x*=1.+.15*sin(f.y);
        p.z+=.012*sin(uv.x*31.+t);
        pitch=.56*sin(t*.85);
      }
      if(tile==2.)pitch+=sin(seed)*t*.8;
    }else{
      pitch=1.02+.53*sin(t);
      if(tile<6.)pitch+=t*.73;
    }
    mat2 a=rotation(pitch),b=rotation(roll*.66),c=rotation(t*.68);
    p.yz=a*p.yz;n.yz=a*n.yz;
    p.xy=b*p.xy;n.xy=b*n.xy;
    p.xz=c*p.xz;n.xz=c*n.xz;
    p+=center;
    normalW=n;viewW=cameraPosition-p;
    float filament=sin(4.6*p.z+t*3.7)+.48*sin(9.4*p.x+t*3.);
    glow=lightLevel*(.86+.56*smoothstep(.74,1.28,filament));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const driftFragment=`
  uniform sampler2D prints;
  uniform vec3 key;
  varying vec3 normalW,viewW;
  varying vec2 st;
  varying float tile,glow,fade;
  void main(){
    vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
    vec3 view=normalize(viewW);
    float d=dot(n,view);
    float edge=pow(1.-clamp(d,.0,1.),4.);
    bool can=tile>=4.&&tile<6.;
    bool pet=tile>=6.;
    vec2 label=st;
    if(can)label.y=(st.y-.076)/.82;
    if(pet)label.y=(st.y-.301)/.281;
    vec2 corner=vec2(mod(tile,4.),1.-floor(tile*.25));
    vec4 ink=texture2D(prints,(corner+.027+.946*clamp(label,0.,1.))*vec2(.25,.5));
    if(ink.a<.24)discard;
    vec3 color=ink.rgb;
    float shine=.05;
    float alpha=tile==1.?.66+.26*edge:1.;
    if(can){
      if(label.y<0.||label.y>1.)color=vec3(.49,.48,.45);
      shine=.37;
    }
    if(pet){
      if(label.y<0.||label.y>1.){
        color=vec3(.28,.44,.42);
        alpha=.23+.65*edge;
        if(st.y>.91){color=vec3(.09,.24,.46);alpha=1.;}
      }
      shine=.53;
    }
    float spec=pow(max(dot(reflect(-key,n),view),0.),42.);
    vec3 rgb=color*(.42+.63*max(0.,dot(n,key)))+shine*(edge+spec*2.);
    gl_FragColor=vec4(rgb*glow,alpha*fade);
  }`

function vessel(profile,height){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(.001*r,.001*(h-height*.5))),14)
  const uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+p.getY(i)*1000/height)
  return g
}

function flotsam(k,uniforms,random){
  const objects=[]
  const shared={...uniforms,driftRange:{value:12},prints:{value:salvagePrint(k,random)}}
  const sources=[new T.PlaneGeometry(1,1,12,12),
    vessel([[0,5],[19,5],[23,0],[26,0],[30,6],[33,12],[33,106],[29,111],[27,118],[29,119],[29,122],[26,122],[25,119],[0,119]],122),
    vessel([[0,13],[16,6],[23,1],[31,4],[32,12],[30,16],[32,21],[30,25],[32,31],[30,36],[31,41],[31,63],[31,121],[33,127],[30,131],[33,136],[32,149],[28,162],[18,174],[12,181],[12,190],[15,190],[15,206],[0,206]],206)]
  // The neutral buoyancy band keeps these loads clear of vehicle roofs,
  // deck posts and the anchored lines of submerged street furniture.
  function place(kind,x,y,z){objects.push({kind,x,y,z,seed:kind+.07+.85*random()})}
  place(0,-.74,-3.16,-8.85)
  place(1,-4.62,-1.87,-7.98)
  place(4,-.32,-2.42,-6.74)
  place(6,-2.93,-1.04,-8.82)
  for(let i=0;i<87;i++){
    const z=-97+random()*108
    const kind=Math.floor(random()*8)
    place(kind,random()*11-5.5,-.66-2.57*random(),z)
  }
  for(let i=0;i<54;i++)place(2,random()*10.7-5.35,-.72-2.81*random(),random()*108-97)
  for(let i=0;i<14;i++)place(i%8,random()*40-20,-.67-2.59*random(),random()*9-47)
  const streams=sources.map((g,i)=>{
    const s=stream(k,shared,['Wrack • pulp and leaves','Wrack • cans','Wrack • bottles'][i],
      g,objects.length,driftVertex,driftFragment,
      {transparent:true,depthWrite:true,side:i===0?T.DoubleSide:T.FrontSide})
    s.mesh.renderOrder=2
    s.data.setUsage(T.DynamicDrawUsage)
    return s
  })
  return (camera,q,enabled)=>{
    for(let i=0;i<3;i++)streams[i].geometry.instanceCount=0
    if(enabled){
      const p=camera.position,m=camera.matrixWorld.elements
      const range=q===0?8.5:q===1?10:12
      shared.driftRange.value=range
      const cutoff=(range+1.2)**2
      for(let i=0;i<objects.length;i++){
        const o=objects[i],x=p.x-o.x,y=p.y-o.y,z=p.z-o.z
        if(x*x+y*y+z*z>cutoff||m[8]*x+m[9]*y+m[10]*z< -1.33)continue
        const s=streams[o.kind<4?0:o.kind<6?1:2]
        s.data.setXYZW(s.geometry.instanceCount++,o.x,o.y,o.z,o.seed)
      }
    }
    for(let i=0;i<3;i++){
      const s=streams[i],n=s.geometry.instanceCount
      s.mesh.visible=n>0
      if(n>0){
        s.data.clearUpdateRanges();s.data.addUpdateRange(0,n*4)
        s.data.needsUpdate=true
      }
    }
  }
}

export function suspension(k,u){
  let seed=2062741
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const uniforms={elapsed:{value:0},focal:{value:640},lightLevel:{value:1},key:{value:new T.Vector3()}}
  const silt=suspendedLoad(k,uniforms,random)
  const bubbles=trappedAir(k,uniforms,random)
  const refuse=flotsam(k,uniforms,random)
  u.tick((t,dt,camera,q,enabled)=>{
    const w=k.weather
    const active=enabled&&camera.position.y<.068
    if(active){
      uniforms.elapsed.value=t
      uniforms.focal.value=(k.viewportHeight||720)*camera.projectionMatrix.elements[5]*.5
      uniforms.lightLevel.value=.105+(w?.daylight??1)*(.94-.56*(w?.storm||0))+(w?.flash||0)*1.85
      if(k.keyRay)uniforms.key.value.copy(k.keyRay)
      else uniforms.key.value.set(.39,.74,-.84).normalize()
    }
    silt(active,q)
    bubbles(t,dt,camera,q,active)
    refuse(camera,q,active)
  })
}
