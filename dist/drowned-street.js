import * as T from 'three'

// The streets are measured from the original pavement, in metres. The blocks
// end at the same joints as the brick party walls and the existing boardwalks.
const bed=-5.85,walk=-5.63,half=Math.PI/2,tau=Math.PI*2
const blocks=[[-98,-50],[-36,12]]
function grade(x,z){
  const a=Math.abs(x)
  return ((a>=6.7&&a<=10.01)||(a>=21&&a<=23.1))&&
      ((z>=-98&&z<=-50)||(z>=-36&&z<=12))?walk:bed
}

function asphalt(k,roll){
  // Reuse the aggregate scan with an independent ground scale. The still
  // visible twin wheel paths are lowest in silt, thicker deposits collect in
  // the gutter. A larger bed continues below the distant flooded streets.
  const pavement=k.mats.roof.clone()
  pavement.defines={...k.mats.roof.defines}
  pavement.color.setRGB(2.48,2.61,2.44)
  pavement.normalScale.setScalar(.81)
  const x=[-105,-35,-27,-24,-21,-10,-7.5,-6.77,-6.1,-5.6,-4.7,-3.15,-2.56,-1.67,-.93,0,.93,1.67,2.56,3.15,4.7,5.6,6.1,6.77,7.5,10,21,24,27,35,105]
  const z=[77,42,24,...Array.from({length:87},(_,i)=>18-i*1.5),-124,-155]
  const flat=new T.PlaneGeometry(1,1,x.length-1,z.length-1).rotateX(-half)
  const {position:p,uv}=flat.attributes
  const colour=[]
  for(let j=0;j<z.length;j++)for(let i=0;i<x.length;i++){
    const n=j*x.length+i,a=x[i],b=z[z.length-1-j],w=Math.abs(a)
    p.setXYZ(n,a,0,b)
    uv.setXY(n,(a*.968+b*.25)/2.32,(a*.25-b*.968)/2.32)
    const silt=(.64+.28*roll()+.08*Math.sin(.83*b+1.86*a))*(w===.93||w===2.56?.68:1)
    const scoured=w>6.1&&w<6.9&&Math.abs(b+43)>7
    colour.push(silt*(scoured?.64:1),silt*(scoured?.7:1),silt*(scoured?.51:1))
  }
  flat.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  k.mesh(flat,0,bed,0,0xffffff,pavement)
}

function impressions(k,roll){
  // One cutout texture for all of the worn thermoplastic lines. Cuts run
  // across, pitting follows the wheel direction and UVs vary between stripes.
  const enamel=k.canvas(256,1024,(c,w,h)=>{
    c.fillStyle='#e7dcbb';c.fillRect(0,0,w,h)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<2400;i++){
      const a=i%3?roll()*w:((i%2?w:0)+(roll()-.5)*51)
      const r=roll()**5*17
      c.fillRect(a,roll()*h,1+roll()*7+r,1+roll()*3+r*.46)
    }
    for(let i=0;i<8;i++){
      let a=roll()*h
      for(let j=0;j<50;j++){
        a+=(roll()-.5)*12
        c.fillRect(5*j,a,6,2+roll()*7)
      }
    }
  },{alphaTest:.46,roughness:.93})
  enamel.map.wrapT=T.RepeatWrapping
  function stripe(x,z,w,d,c,across=false){
    const sheet=new T.PlaneGeometry(w,d)
    const uv=sheet.attributes.uv
    const offset=roll(),step=d/(w*5.76+.46)
    for(let i=0;i<4;i++)uv.setY(i,offset+step*uv.getY(i))
    k.mesh(sheet,x,bed+.005,z,c,enamel,-half,0,across?half:0)
  }
  for(const side of [-1,1]){
    for(const [lo,hi] of [[-116,-54.08],[-31.92,17.6]]){
      const n=Math.ceil((hi-lo)/6)
      for(let i=0;i<n;i++){
        const d=(hi-lo)/n,z=lo+(i+.5)*d
        stripe(side*.092,z,.106,d-.006,0xe2a838)
        stripe(side*3.45,z,.115,2.27,0xc2c1b1)
      }
    }
    for(let n=0;n<5;n++)stripe(side*(14.2+n*6.32),-43,.106,6.26,0xd9a44d,true)
    for(let i=0;i<14;i++){
      stripe((i-6.5)*.856,-43+side*8.53,.437,2.52,0xd7dbd4)
      stripe(side*8.67,-43+(i-6.5)*.88,.44,2.49,0xd7dbd4,true)
    }
    stripe(3.25*side,-43+side*10.38,.343,6.18,0xc7c8ae,true)
    stripe(10.51*side,-43-3.37*side,.343,6.29,0xc7c8ae)
  }
  // A few islands of still legible paint on the southbound turn lane.
  for(const [x,z,r] of [[-1.86,-25.7,0],[1.79,-60.7,2*half]]){
    k.at(x,0,z,r,()=>{
      stripe(0,.34,.246,2.27,0xb3b0a3)
      for(let side of [-1,1])k.at(.29*side,0,-.894,.63*side,()=>stripe(0,0,.213,1.029,0xb3b0a3))
    })
  }
  // Broken edges of asphalt patches. Each crack has a branching, narrowing
  // silhouette, with a few channels of pale sediment settled along its lip.
  function split(x,z,a,length,width,branch){
    const y=grade(x,z)+.008,n=Math.ceil(length/.106)
    const p=[],index=[]
    for(let i=0;i<=n;i++){
      const f=i/n
      const w=width*(1-.84*f)*(.61+.74*roll())
      p.push(x-w*Math.sin(a),y,z+w*Math.cos(a),x+w*Math.sin(a),y,z-w*Math.cos(a))
      if(i){
        const j=2*i
        index.push(j-2,j,j-1,j,j+1,j-1)
      }
      if(branch&&i>1&&i<n-2&&roll()<.125)split(x,z,a+(i%2?1:-1),length*(.18+roll()*.29),width*.65,false)
      a+=(roll()-.5)*1.42
      x+=Math.cos(a)*length/n;z+=Math.sin(a)*length/n
      if(grade(x,z)+.008!==y)break
    }
    if(index.length){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(index)
      k.mesh(geo,0,0,0,0x27261e,'plain')
    }
  }
  for(let i=0;i<96;i++)split(roll()*19-9.5,13-112*roll(),roll()*tau,.34+roll()*2.18,.005+.017*roll(),true)
}

function walks(k,roll){
  const {box,cyl}=k
  for(const side of [-1,1])for(const [lo,hi] of blocks){
    for(const rear of [false,true]){
      const curb=rear?23.1:6.7
      const n=rear?22:32,d=(hi-lo)/n
      const dx=rear?-1:1
      // A darker course backs the 7 mm expansion joints in the paving.
      const w=rear?2.1:3.31,x=(curb+dx*w*.5)*side
      box(x,walk-.146,lo+24,w-.067,.236,47.944,0x554b38,'concrete')
      for(let j=0;j<n;j++){
        const z=lo+(j+.5)*d
        const tint=roll()<.33?0xadab93:roll()<.67?0xd2cabc:0xbab498
        const stone=rear?1:2
        for(let i=0;i<stone;i++){
          const width=(w-.207)/stone
          box((curb+dx*(.207+width*(i+.5)))*side,walk-.103,z,width-.006,.206,d-.008,tint,'concrete')
        }
        box((curb+dx*.099)*side,walk-.132,z,.198,.264,d-.012,0xb5b4a3,'concrete')
        if(!rear&&j%5===2){
          // Slots along the cast gutter, with two lifting lugs.
          const X=side*6.346
          box(X,bed+.006,z,.645,.015,.905,0x191913,'plain')
          for(const s of [-1,1]){
            box(X+s*.312,bed+.017,z,.039,.022,.911,0x948776,'iron')
            box(X,bed+.017,z+.441*s,.626,.022,.038,0x988572,'iron')
            box(X+s*.11,bed+.016,z,.024,.021,.883,0x866f54,'metal')
            cyl(X+s*.268,bed+.03,z+.376*s,.025,.016,0x886f56,'metal',6)
          }
          for(let i=0;i<10;i++)box(X,bed+.023,z+(i-4.5)*.084,.6,.036,.03,0xa09b88,'iron')
        }
      }
    }
  }
}

function castings(k,roll){
  const cover=k.canvas(512,512,(c,w,h)=>{
    c.translate(256,256)
    function ring(r,width,col){
      c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    c.fillStyle='#504839';c.fillRect(-w/2,-h/2,w,h)
    c.save();c.rotate(half/2)
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      const x=i*31,y=j*31
      c.fillStyle='#302e24';c.fillRect(x-14,y-14,28,28)
      c.fillStyle='#796951';c.fillRect(x-13,y-12,23,23)
      c.fillStyle='#544d39';c.fillRect(x-13,y-12,19,19)
    }
    c.restore();ring(163,88,'#4a4130')
    for(const r of [107,119,205,217,246]){ring(r+3,5,'#272317');ring(r,4,'#988262')}
    function arc(str,a,dir,size){
      for(let i=0;i<str.length;i++){
        c.save();c.rotate(a+(i-(str.length-1)*.5)*dir*.249)
        c.textAlign='center';c.font='bold '+size+'px sans-serif'
        c.fillStyle='#272318';c.fillText(str[i],-2,-156*dir+size*.34-3)
        c.fillStyle='#a4926c';c.fillText(str[i],0,-156*dir+size*.34)
        c.restore()
      }
    }
    arc('N . Y . C',0,1,49);arc('S E W E R',0,-1,49)
    for(let i=0;i<9000;i++){
      const d=roll()**4*8
      c.fillStyle=i%4?'rgba(73,81,32,.43)':'rgba(24,22,18,.61)'
      c.fillRect(roll()*w-256,roll()*h-256,roll()*3+d,roll()*2+d)
    }
  },{metalness:.44,roughness:.84,normalMap:k.mats.iron.normalMap,normalScale:new T.Vector2(.18,.18)})
  for(const [x,z] of [[-1.18,-8.24],[2.7,3.21],[-1,-22.62],[-.62,-32.97],[3.74,-45.32],[13,-44.12],[-19,-41.48],[-3.82,-54.9],[1.46,-69.01],[-1.55,-84.45],[.68,-95.51]]){
    k.at(x,bed,z,roll()*.66-.33,()=>{
      k.cyl(0,.003,0,.459,.021,0x554432,'iron',24)
      k.cyl(0,.017,0,.399,.016,0x1c1a15,'plain',24)
      k.mesh(new T.CircleGeometry(.381,28),0,.026,0,0xffffff,cover,-half)
      for(let s of [-1,1])k.box(s*.306,.026,0,.049,.004,.092,0x181511)
      for(let i=0;i<8;i++){
        const angle=i*tau/8
        k.cyl(.423*Math.cos(angle),.016,.423*Math.sin(angle),.012,.012,0x968976,'metal',6)
      }
    })
  }
}

// Shallow, asymmetric silt fans gather on the lee side of curbs and piles.
// The perimeter dips below the pavement. Their texture stays in world scale.
function silt(k,x,y,z,w,h,d,tone,roll){
  const vertices=[w*(roll()-.5)*.46,h,-d*.23],index=[],colour=[.9,.91,.87],rings=9
  for(let j=0;j<2;j++)for(let i=0;i<rings;i++){
    const t=-i*tau/rings,r=(j?.94:.57)*(.83+.34*roll())
    vertices.push(w*Math.cos(t)*r,j?-.01:h*(.28+roll()*.43),d*Math.sin(t)*r)
    const v=j?.51:.71+.26*roll()
    colour.push(v,v,v)
    const m=i+1,n=1+(i+1)%rings
    if(!j)index.push(0,m,n)
    else index.push(m,m+rings,n,n,m+rings,n+rings)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  const uv=[]
  for(let i=0;i<vertices.length;i+=3)uv.push(x+vertices[i],z+vertices[i+2])
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  k.mesh(geo,x,y,z,tone,'concrete')
}

// A rosette of curved, folded ribbons with raised midribs. Stem, tips
// and outer edges carry separate pigments and transmit light on both sides.
function rosette(roll){
  const p=[],uv=[],ink=[],tri=[]
  for(let j=0;j<9;j++){
    const f=j/9,angle=j*2.398+roll()*.38
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const length=(.96-.42*f)*(.81+.38*roll())
    const span=.074+.38*f,width=.017+roll()*.027
    const branch=roll()*tau,shade=.67+roll()*.33
    for(let i=0;i<=5;i++){
      const a=i/5,tip=Math.sin(a*3.135+.004)**.4
      const radius=span*(.09+.24*a+.67*a*a)
      const curl=.038*Math.sin(a*6.3+branch)
      const taper=i===5?.002:width*(.24+.76*tip)
      const l=angle+a*1.98+.22*Math.sin(a*9+branch)
      const mid=p.length/3
      for(let edge=-1;edge<=1;edge++){
        const ridge=edge?0:taper*.395
        p.push(dx*(radius+ridge)-dz*curl+edge*taper*Math.sin(l),
          a*length-.181*f*a**3,
          dz*(radius+ridge)+dx*curl-edge*taper*Math.cos(l))
        uv.push(edge*.5+.5,a)
        const tint=(.23+.77*a**.69)*(edge?.81:1.19)*shade
        ink.push(tint*(.66+.34*a),tint,tint*.81)
      }
      if(i>0)for(let s=mid;s<mid+2;s++)tri.push(s-3,s-2,s,s-2,s+1,s)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(tri);geo.computeVertexNormals()
  return geo
}

function meadow(k,u,roll,roots){
  // Sort fixed tufts once by 4 m cell. Movement only repacks the handful
  // of nearby cells and the GPU supplies continuous flow between updates.
  const cluster=new T.Group()
  cluster.name='Submerged eelgrass'
  k.scene.add(cluster)
  const period={value:0},falloff={value:15}
  const grass=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.69,vertexColors:true})
  grass.customProgramCacheKey=()=> 'orchard-eelgrass'
  grass.onBeforeCompile=shader=>{
    shader.uniforms.eelTime=period
    shader.uniforms.eelFar=falloff
    shader.vertexShader='uniform float eelTime,eelFar;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec3 anchor=instanceMatrix[3].xyz;
      vec3 offset=mat3(instanceMatrix)*transformed;
      float sway=uv.y*uv.y;
      float stream=.62*anchor.z-.43*anchor.x;
      float phase=eelTime*.92+stream+offset.y*.91;
      float normLength=length(instanceMatrix[1].xyz);
      offset.x+=sway*normLength*(.072*sin(phase)+.034*sin(2.1*phase+1.7*offset.x));
      offset.z+=sway*normLength*(.19+.12*cos(phase*.819+offset.z));
      vec3 away=anchor+offset-cameraPosition;
      offset.xz+=sway*.42*away.xz*(1.-smoothstep(.01,.87,dot(away,away)));
      offset*=1.-smoothstep(eelFar*.68,eelFar,length(anchor-cameraPosition));
      vec4 mvPosition=modelViewMatrix*vec4(anchor+offset,1.);
      gl_Position=projectionMatrix*mvPosition;`)
  }
  const cap=512,plants=new T.InstancedMesh(rosette(roll),grass,cap)
  plants.name='Ribbon grass and wrack'
  plants.castShadow=false;plants.receiveShadow=true;plants.frustumCulled=false
  plants.layers.set(1)
  plants.instanceMatrix.setUsage(T.DynamicDrawUsage)
  plants.setColorAt(0,new T.Color())
  plants.instanceColor.setUsage(T.DynamicDrawUsage)
  plants.count=0
  cluster.add(plants);cluster.visible=false
  const tileMap=new Map(),obj=new T.Object3D()
  const palette=[0x90ae4b,0x638239,0x97a249,0x577b40,0x749a47,0xab8941,0x6d8435,0x487048]
  for(const [x,y,z,h,w] of roots){
    const X=Math.floor(x*.25),Z=Math.floor(z*.25),id=X+Z*100
    if(!tileMap.has(id))tileMap.set(id,{x:X*4+2,z:Z*4+2,spots:[]})
    obj.position.set(x,y-.024,z);obj.rotation.y=roll()*tau;obj.scale.set(w,h,w);obj.updateMatrix()
    const color=new T.Color(palette[Math.floor(roll()*palette.length)])
    tileMap.get(id).spots.push({m:obj.matrix.clone(),color,x,y,z})
  }
  const tiles=[...tileMap.values()]
  const previous=new T.Vector3(0,300,0)
  const gaze=new T.Vector3(),facing=new T.Vector3()
  let last=-1,aperture=-1
  u.tick((time,dt,camera,q,enabled)=>{
    cluster.visible=enabled&&camera.position.y<.52
    if(!cluster.visible)return
    period.value=time
    const eye=camera.position
    // Keep a guard band for the next 8° of rotation and 65 cm of
    // swimming. This limits each draw to the visible side of the street.
    facing.set(0,0,-1).applyQuaternion(camera.quaternion)
    const cone=Math.tan(camera.fov*Math.PI/360)*Math.sqrt(1+camera.aspect**2)
    if(q===last&&previous.distanceToSquared(eye)<.42&&gaze.dot(facing)>.99&&Math.abs(aperture-cone)<.045)return
    previous.copy(eye);gaze.copy(facing);last=q;aperture=cone
    const limit=Math.cos(Math.atan(cone)+.24)
    const range=q===0?10.4:q===1?14.3:17.6
    falloff.value=range
    const outer=(range+4)**2,inside=(range+.78)**2
    let count=0
    // The near tier always has first claim on the instance buffer.
    for(let pass=0;pass<2;pass++)for(const tile of tiles){
      if((tile.x-eye.x)**2+(tile.z-eye.z)**2>outer)continue
      for(const a of tile.spots){
        const dx=a.x-eye.x,dy=a.y-eye.y,dz=a.z-eye.z,d=dx*dx+dy*dy+dz*dz
        if(d>inside||(d>81?1:0)!==pass||count>=cap)continue
        if(dx*gaze.x+dy*gaze.y+dz*gaze.z+2.6<limit*Math.sqrt(d))continue
        plants.setMatrixAt(count,a.m)
        plants.setColorAt(count++,a.color)
      }
    }
    plants.count=count
    for(const attr of [plants.instanceMatrix,plants.instanceColor]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize)
      attr.needsUpdate=true
    }
  })
}

function deposits(k,u,roll){
  const roots=[]
  const occupied=(x,y,z,pad=0)=>k.diveSolids?.some(a=>a.y-a.dy<y+.4&&Math.abs(x-a.x)<a.dx+pad&&Math.abs(z-a.z)<a.dz+pad)
  const place=(x,z,h,scale=1)=>{
    const y=grade(x,z)
    if(!occupied(x,y,z,.024))roots.push([x,y,z,h,(.21+.51*h)*scale])
  }
  // Accumulated crushed stone, broken local brick and oyster fragments.
  const pebble=new T.DodecahedronGeometry(1)
  const tint=[0x826848,0x7a8064,0x6a614e,0x524b38,0xab9877,0x65604a]
  function wash(x,z,w,d,n){
    for(let i=0;i<n;i++){
      const a=x+(roll()-.5)*w,b=z+(roll()-.5)*d,y=grade(a,b)
      const size=.024+.146*roll()**2
      const c=tint[Math.floor(roll()*tint.length)]
      if(i%5===3){
        k.box(a,y+.03,b,.081+size,.064,.104,0x876247,'brick',roll()*.24,roll()*tau,.35*roll())
      }else{
        const rock=pebble.clone().scale(size,size*(.23+.33*roll()),size*(.31+roll()*.69))
        k.mesh(rock,a,y+.01,b,c,'plain',.2*roll(),roll()*tau,.24*roll())
      }
    }
  }
  for(let s of [-1,1])for(let [lo,hi] of blocks){
    for(let i=0;i<14;i++){
      const z=lo+1.12+i*3.42+roll()*1.14,x=s*(5.7+roll()*.74)
      const w=.41+roll()*.67,d=.69+roll()*1.01
      const color=roll()>.35?0xb4ac77:0x8e996a
      silt(k,x,bed,z,w,.094+roll()*.124,d,color,roll)
      wash(x,z,w*2.77,d*2.12,4+6*roll())
      for(let j=0;j<9;j++)place(x+w*(roll()-.49)*1.65,z+(roll()-.5)*2*d,Math.max(.19,.22+.83*roll()+.32*Math.sin(i)))
      for(let j=0;j<4;j++)place(s*(9.26+.37*roll()),z+d*(roll()-.5),.38+.98*roll())
      for(let j=0;j<4;j++)place(s*(22.78+.52*roll()),z+(roll()-.5)*1.6,.23+roll()*.66)
    }
    // Metal-lined former tree pits serve as raised seed beds. A folding
    // guard and broken pickets remain around two of the plantings.
    for(const offset of [8.4,32.7]){
      const x=8.54*s,z=lo+offset
      if(occupied(x,walk,z,.61))continue
      const {box,rod}=k
      box(x,walk+.037,z,.927,.082,1.363,0x4f4c30,'roof')
      for(let a of [-1,1]){
        box(x+a*.49,walk+.073,z,.061,.149,1.43,0x63705b,'iron')
        box(x,walk+.073,z+a*.686,1.03,.149,.069,0x687261,'iron')
      }
      for(let j=0;j<8;j++)box(x+s*.28,walk+.092,z+(j-3.5)*.156,.39,.052,.066,0x776d56,'iron')
      const guarded=offset>20
      if(guarded){
        for(let a of [-1,1])rod([x+s*.49,walk+.137,z+a*.671],[x+s*.49,walk+.518,z+a*.671],.025,0x4c6059,'metal')
        rod([x+s*.49,walk+.518,z-.671],[x+s*.49,walk+.518,z+.671],.024,0x4c6059,'metal')
        for(let j=0;j<8;j++)if(j!==3)rod([x+s*.49,walk+.13,z+(j-3.5)*.14],[x+s*.49,walk+.508,z+(j-3.5)*.14],.011,0x4c6059,'metal')
        u.solid(x+s*.49,walk+.265,z,.06,.53,1.38)
      }
      for(let j=0;j<11;j++)roots.push([x-s*.14+(roll()-.5)*.49,walk+.079,z+(roll()-.5)*1.14,.41+1.05*roll(),.76])
    }
  }
  for(const [x,z,r] of k.pilings||[]){
    if(roll()<.4)continue
    const y=grade(x,z)
    const m=.17+r
    silt(k,x,y,z,m*1.26,.092,m*1.31,0x919457,roll)
    for(let i=0;i<3;i++){
      const a=i*2.09+roll()
      place(x+m*Math.sin(a),z+m*Math.cos(a),.43+.57*roll())
    }
    // Tufts rooting along timber grain reach into the passing current.
    if(roll()<.42)roots.push([x-Math.sign(x)*r*.72,y+1.15+roll()*2.94,z,.31+.29*roll(),.93])
  }
  for(let i=0;i<51;i++){
    const x=(roll()-.5)*11.38,z=-99+roll()*112
    if(occupied(x,bed,z,.18))continue
    wash(x,z,1.61,2.3,4)
    if(i%2===0)for(let j=0;j<4;j++)place(x+roll()*.38,z+.35*roll(),.22+.28*roll())
  }
  // Grit and storm litter stranded behind the emerging front of a dune.
  for(let i=0;i<24;i++){
    const s=i%2?1:-1,x=(3.7+roll()*2.73)*s,z=11-108*roll()
    if(occupied(x,bed,z,.25))continue
    k.at(x,bed,z,roll()*tau,()=>{
      if(i%3===0){
        k.cyl(0,.045,0,.045,.217,0x587257,'glass',8,half)
        k.cyl(0,.045,.134,.044,.061,0x54806b,'glass',8,half,0,0,.019)
        k.cyl(0,.045,.193,.019,.079,0x798e60,'glass',8,half)
        k.cyl(0,.045,.228,.023,.022,0x917344,'iron',8,half)
        k.cyl(0,.045,-.01,.046,.109,0xb4a276,'cloth',8,half)
      }else{
        k.box(0,.021,0,.097,.044,.71+roll()*.67,0x91744d,'timber')
        k.box(.078,.042,.12,.063,.052,.36+roll()*.44,0x706447,'timber',0,.41,0)
      }
    })
  }
  meadow(k,u,roll,roots)
}

export function drownedStreet(k,u){
  let seed=701912
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  k.stage('Submerged pavement')
  asphalt(k,roll)
  k.stage('Submerged sidewalk',32)
  walks(k,roll)
  k.stage('Submerged foundry',27)
  castings(k,roll)
  impressions(k,roll)
  k.stage('Submerged sediment',24)
  deposits(k,u,roll)
}
