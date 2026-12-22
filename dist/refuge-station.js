import * as T from 'three'
import {turned} from './handling.js'

// One non-updating texture for route charts, plant readouts and camera legends.
// The indicators and input levels are driven by uniforms on the display glass.
function chart(k){
  const atlas=k.canvas(896,1024,c=>{
    const ink='#081720',ice='#c2edff',blue='#54bed8',gold='#f2bd71'
    function line(x,y,u,v,color,w=1){
      c.strokeStyle=color;c.lineWidth=w
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    function mark(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,6.284);c.fill()
    }
    function text(t,x,y,size,color=ice){
      c.font='bold '+size+'px monospace';c.fillStyle=color;c.fillText(t,x,y)
    }
    c.fillStyle=ink;c.fillRect(0,0,896,1024)
    for(let j=0;j<2;j++){
      const y=j*448
      for(let x=20;x<893;x+=18)for(let h=80;h<407;h+=18)c.fillStyle='#305166',c.fillRect(x,y+h,2,2)
      line(20,y+60,876,y+60,blue,2)
      line(20,y+398,876,y+398,'#48798d',2)
      text(j?'02   HOUSE SYSTEMS':'01   CANAL ROUTES',22,y+42,31)
      text('ORCHARD HOUSE    /    LES',557,y+41,21,blue)
    }
    const X=z=>210-6.39*z,Y=x=>221+6.39*x
    const rect=(a,b,x,z,col)=>{
      c.fillStyle=col;c.fillRect(X(z),Y(x),-6.39*b,6.39*a)
    }
    // Survey grid and successive water-depth contours. No live canvas
    // updates are needed as the weather or the operator feed changes.
    for(let z=-102;z<=29;z+=2){
      const x=X(z),len=z%10===0?10:4
      line(x,61,x,61+len,'#478399')
      line(x,397,x,397-len,'#478399')
    }
    for(const side of [-1,1])for(let i=0;i<4;i++){
      function depth(j){return Y(side*(i+2.3+.28*Math.sin(j*.467+i*.21)+.67*Math.cos(j*.22)+.71*Math.sin(j*.24+i*.35)))}
      for(let j=0;j<132;j++)line(X(28-j),depth(j),X(27-j),depth(j+1),'#236178',.83)
    }
    line(34,Y(0),873,Y(0),'#447c8a',1.3)
    for(let j=0;j<20;j++)mark(X(23-6.4*j),Y(0),1.65,blue)
    // True site coordinates. The long axis of this chart runs downtown.
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        const z=6-i*12-(i>3?14:0)
        rect(11,11.4,side<0?-21:10,z-5.7,'#234455')
        rect(10,10.4,side<0?-20.5:10.5,z-5.2,'#152e3f')
        for(let j=0;j<4;j++)for(let n=0;n<2;n++){
          const x=X(z+4.96-j*2.5),y=Y(side*(10.77+4.83*n))
          c.fillStyle=(j+i+n)%3?'#254354':'#315568'
          c.fillRect(x,y,14,side*27)
          c.fillStyle='#142d39'
          c.fillRect(x+2,y+side*3,8,side*(7+(i+n+j)%5))
          line(x,y,x+14,y,'#448497')
        }
      }
      for(const [a,b] of [[-36,12],[-98,-50]]){
        const u=Y(side*8.8),v=Y(side*22)
        line(X(a-1),u,X(b+1),u,blue,6)
        line(X(a-1),v,X(b+1),v,blue,3)
        for(const z of [a-1,b+1])line(X(z),u,X(z),v,blue,3)
      }
      line(X(-37),Y(22*side),X(-49),Y(22*side),blue,3)
      line(X(13),Y(side*8.6),X(19),Y(side*8.6),gold,6)
      line(X(19),Y(0),X(19),Y(side*8.6),gold,6)
    }
    for(const z of [8,-33,-67]){
      line(X(z),Y(-8.8),X(z),Y(8.8),blue,7)
      for(const x of [-8.8,8.8])mark(X(z),Y(x),5,ice)
    }
    line(X(4),Y(-8),X(4),Y(-3),gold,8)
    rect(17.4,13,-8.7,19,'#735636')
    for(const [a,b,label,x,y] of [[-6,29,'HOUSE',21,113],[-4.8,4,'DOCK',192,250],[-13,-6,'BODEGA',210,110],[-14,-18,'127',308,110],[13,-18,'DELI',281,348],[13,-56,'MERCER',519,348]]){
      line(X(b),Y(a),x+32,y+3,'#e79c61',2)
      mark(X(b),Y(a),8,gold);mark(X(b),Y(a),4,ink)
      text(label,x,y,22,gold)
    }
    text('BRIDGE',442,229,19);text('WATER',710,229,20,blue)
    text('WEST BANK',681,110,20);text('EAST BANK',681,348,20)
    text('YOU ARE HERE',20,431,21,gold)
    text('RLY  19',19,332,15,blue)
    text('146.55',19,352,15,ice)
    text('SIMPLEX',19,370,15,blue)
    text('10 M',818,431,19)
    line(734,424,798,424,blue,3)
    text('GRID    40.72 N   73.99 W',289,431,19,blue)
    const cols=[['LIGHTS','HEARTH','STOVE','PUMP'],['SOLAR','WIND','RAIN','ENTRY']]
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const x=32+441*j,y=563+i*72
      text(cols[j][i],x,y+11,26)
      c.fillStyle='#214454';c.fillRect(x+142,y-12,235,22)
      for(let t=1;t<10;t++)c.fillStyle=ink,c.fillRect(x+142+t*23.5,y-12,2,22)
    }
    text('POWERED  /  OFF',30,878,21,gold)
    text('INPUT AND DOOR POSITION',472,878,21,blue)
    for(let i=0;i<2;i++){
      const y=937+i*64
      text(i?'04   GREENHOUSE':'03   ENTRY DECK',27,y,28)
      mark(735,y-9,9,gold);text('LIVE',760,y,24,gold)
    }
  }).map
  return new T.ShaderMaterial({
    uniforms:{chart:{value:atlas},video:{value:null},mode:{value:0},pulse:{value:0},sweep:{value:0},
      level:{value:new T.Vector4()},supply:{value:new T.Vector4()}},
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
    uniform sampler2D chart,video;
    uniform float pulse,mode,sweep;
    uniform vec4 level,supply;
    void main(){
      // The little receiver at the right of the console shares this draw
      // and the CCTV pass exclusion. It never samples the video target.
      if(st.x>1.5){
        vec2 q=vec2(st.x-2.,st.y);
        float bin=floor(q.x*25.);
        float gain=.14+.08*supply.z+.113*sin(5.*bin+sweep*25.13274)+.056*cos(19.*bin+sweep*37.699);
        gain+=.62/(1.+abs(bin-13.-pulse))+.29/(1.+abs(bin-5.));
        vec3 phosphor=vec3(.012,.035,.041);
        if(fract(q.x*25.)>.19&&q.y<gain&&q.y>.04)phosphor+=q.y>.6?vec3(.82,.315,.023):vec3(.069,.53,.71);
        if(q.y>.87&&abs(q.y-.936-.02*sin(q.x*47.+sweep*25.13274))<.012)phosphor+=vec3(.47,.91,.78);
        gl_FragColor=vec4(phosphor,1.);
        return;
      }
      vec2 p=vec2(st.x,1.-st.y)*vec2(896.,448.);
      vec2 uv=vec2(st.x,1.-(p.y+mode*448.)/1024.);
      if(mode>=2.)uv.y=1.-(896.+64.*(mode-2.)+p.y)/1024.;
      vec3 col=texture2D(chart,uv).rgb;
      if(mode<.5){
        float ring=length(p-vec2(24.69,182.66));
        col+=vec3(1.1,.42,.06)*(1.-smoothstep(3.,6.,abs(ring-15.-4.*pulse)));
        if(p.y>62.&&p.y<396.){
          float sweepEdge=fract(sweep-st.x);
          col+=vec3(.01,.111,.136)*(1.-smoothstep(0.,.13,sweepEdge));
        }
      }else if(mode<1.5){
        float x=p.x<441.?p.x-174.:p.x-615.;
        float y=p.y-115.;
        int i=int(clamp(floor((y+36.)/72.),0.,3.));
        float amount=p.x<441.?level[i]:supply[i];
        if(x>=0.&&x<235.&&abs(y-72.*float(i))<11.&&mod(x,23.5)>2.){
          if(x<amount*235.)col=p.x<441.?vec3(.92,.55,.16):vec3(.139,.88,.96);
          else if(x<23.&&amount==0.)col=vec3(.63,.09,.04);
        }
      }else if(p.y>=62.){
        vec3 feed=texture2D(video,vec2(st.x,st.y*448./386.)).rgb;
        col=feed*vec3(.88,1.04,1.09)+vec3(.008,.021,.032);
      }
      float roll=1.-.045*(1.-smoothstep(.001,.006,fwidth(st.y)))*sin(st.y*1180.);
      gl_FragColor=vec4(col*roll*1.38,1.);
    }`
  })
}

function surveillance(k,r,display,consolePos,lenses){
  const u=display.uniforms
  let next=-1,mode=-1,target=null,water
  const save=new T.PerspectiveCamera()
  const feeds=lenses.map(({pos,aim})=>{
    const c=new T.PerspectiveCamera(64,2.32,.095,63)
    c.position.copy(pos);c.lookAt(aim);c.layers.enable(1)
    return c
  })
  const point=new T.Vector3()
  const door=k.doors.find(d=>Math.abs(d.root.position.z-19)<.38)
  k.stationFeed=(renderer,camera,select,t,q)=>{
    if(camera.position.distanceToSquared(consolePos)>36)return false
    const w=k.weather
    u.mode.value=r.feed
    u.pulse.value=Math.sin(t*4)
    u.sweep.value=(t*.18)%1
    u.level.value.set(+r.lights,+r.fire,+r.cooker,+r.pump)
    u.supply.value.set(w.daylight*(1-.85*w.cloud),w.wind,w.rain,door?.t||0)
    if(mode!==r.feed){mode=r.feed;next=-1}
    if(mode<2||t<next||camera.position.z>=consolePos.z)return false
    point.copy(consolePos).project(camera)
    if(Math.abs(point.x)>1.5||Math.abs(point.y)>1.5||point.z>1||point.z< -1)return false
    next=t+(q===0?.58:q===1?.41:.266)
    if(!target)target=new T.WebGLRenderTarget(352,152)
    water??=k.scene.getObjectByName('Flood level · planar reflection and refraction')
    const surface=water?.visible
    // Use the existing camera identity so the game selects direct (not
    // reflected) element ranges. No shadow, water or postprocess passes.
    const shadows=renderer.shadowMap.needsUpdate,auto=renderer.shadowMap.autoUpdate
    const prior=renderer.getRenderTarget()
    save.copy(camera,false)
    try{
      renderer.shadowMap.needsUpdate=false
      renderer.shadowMap.autoUpdate=false
      display.visible=false
      if(water)water.visible=false
      camera.copy(feeds[mode-2],false);camera.updateMatrixWorld()
      select(false,0,true)
      renderer.setRenderTarget(target)
      renderer.render(k.scene,camera)
      u.video.value=target.texture
    }finally{
      camera.copy(save,false);camera.updateMatrixWorld()
      renderer.setRenderTarget(prior)
      display.visible=true
      if(water)water.visible=surface
      renderer.shadowMap.needsUpdate=shadows
      renderer.shadowMap.autoUpdate=auto
    }
    return true
  }
}


export function refugeStation(k,r){
  const {box,cyl,rod,ball,plane,world,shadow}=k
  const steel='metal',fabric='cloth',ash=0x383733,gun=0x272826,jet=0x171816,tin=0xb3a994,
    ivory=0xded1ab,blue=0x55605e,red=0xa72d21,white=0xffffff,rot=Math.PI/2
  const lamp=k.glow(0xf7a648,2),link=k.glow(0x75f3f7,1.85)
  k.stage('Refuge station',32)
  const display=chart(k)
  const feeds=[]
  function mount(a,b,aim){
    const forward=new T.Vector3(...aim).sub(new T.Vector3(...b)).normalize()
    const pos=d=>forward.clone().multiplyScalar(d).add(new T.Vector3(...b)).toArray()
    rod(a,b,.031,tin,steel)
    ball(...b,.074,.074,.074,gun,steel,10)
    rod(pos(-.07),pos(.17),.087,ivory,steel,10)
    rod(pos(.17),pos(.215),.072,jet,steel,10)
    rod(pos(.215),pos(.222),.041,blue,'glass',10)
    feeds.push({pos:world(...pos(.237)),aim:world(...aim)})
  }
  // Deck beam, then the roof's south parapet mast.
  mount([1.86,4.49,2.58],[1.86,4.24,2.58],[-.24,2.54,.17])
  cyl(.74,19.72,-.16,.043,2.94,ash,steel)
  cyl(.74,21.33,-.16,.012,.38,tin,steel)
  for(const y of [18.6,19,21.11])cyl(.74,y,-.16,.058,.065,tin,steel)
  mount([.74,21.13,-.16],[.74,21.13,-.39],[0,18.45,-4.26])
  surveillance(k,r,display,world(6,2.973,-10.52),feeds)
  r.use(6,2.87,-10.28,()=>['View house systems','View entry deck','View greenhouse','View canal routes'][r.feed],
    ()=>{r.feed=(r.feed+1)%4},2.36,'station',{at:[6.151,2.51,-10.295]})

  // A trestle desk knocked together from floor boards and angle iron.
  k.wall(6,2.41,-10.56,3.62,1.52,.94)
  shadow(6,1.65,-10.56,4.65,1.8)
  for(let i=0;i<5;i++)box(6,2.436,-10.924+i*.182,3.62,.068,.179,i%2?white:0xdbbe99,'wood')
  for(const x of [4.31,7.69]){
    for(const z of [-10.18,-10.94]){
      box(x,2.037,z,.075,.772,.075,blue,steel)
      box(x,1.686,z,.103,.071,.103,gun,steel)
      cyl(x,2.471,z,.015,.003,tin,steel)
    }
    for(const y of [1.83,2.37])box(x,y,-10.56,.071,.069,.75,blue,steel)
    k.beam([x,1.86,-10.91],[x,2.35,-10.21],.04,.025,blue,steel)
  }
  box(6,2.36,-10.19,3.39,.085,.042,ash,steel)
  box(6,1.86,-10.941,3.39,.076,.069,blue,steel)
  const cable=(pts,tint=jet)=>{for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],.009,tint,steel)}
  for(const x of [5.61,6.39])cable([[x,2.78,-10.69],[x,2.51,-10.95],[x,2.37,-11.085],[x,1.77,-11.075],[4.77,1.83,-10.86]])
  // Arm, hood, sealed bezel, cable retainers and the operator controls
  box(6,2.49,-10.69,.44,.04,.331,ash,steel)
  box(6,2.757,-10.726,.135,.555,.099,tin,steel)
  box(6,2.967,-10.609,1.225,.661,.133,blue,steel)
  box(6,2.971,-10.54,1.195,.633,.029,jet,steel)
  plane(6,2.973,-10.523,1.12,.56,white,display)
  box(6,3.303,-10.566,1.245,.014,.24,gun,steel)
  box(6.499,2.67,-10.523,.057,.007,.006,white,link)
  for(const x of [5.411,6.589])for(const y of [2.667,3.27])cyl(x,y,-10.522,.007,.009,tin,steel,6,rot)
  box(5.946,2.483,-10.294,.484,.026,.166,gun,steel)
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
    if(!j&&i>3&&i<11)continue
    // The long cap spans key positions 3–10. Keep it centred between
    // both modifiers. Row profiles tilt toward the watchkeeper.
    const space=!j&&i===3, x=5.731+(space?6.5:i)*.028,z=-10.243-j*.026
    box(x,2.502,z,space?.218:.022,.014,.021,i===15&&j===2?red:j?0xbeb9ab:ash,-.12)
    // The worn glyphs are grouped with the medical and desk markings below.
  }
  ball(6.35,2.491,-10.277,.039,.03,.059,gun,steel)
  cable([[6.35,2.48,-10.325],[6.32,2.48,-10.414],[6.23,2.48,-10.467],[6.215,2.492,-10.61]])
  shadow(6,2.47,-10.73,1.19,.488)
  k.light(6,2.885,-10.27,0x7cd7fb,.41,1.9)

  // Portable radio, 19-inch repeater and backup power supply.
  function rack(x,y,z,w,h,d,n){
    const f=z+d/2
    shadow(x,y,z,w*1.55,d*1.4)
    box(x,y+h/2,z,w,h,d,gun,steel)
    for(const side of [-1,1]){
      const X=x+side*(w/2-.026)
      box(X,y+h/2,f+.013,.03,h,.03,blue,steel)
      rod([X,y+.032,f+.041],[X,y+h-.032,f+.041],.009,tin,steel)
    }
    for(let i=0;i<n;i++){
      const Y=y+(i+.5)*h/n
      box(x,Y,f+.007,w-.09,h/n-.009,.015,i%2?ash:blue,steel)
      for(let j=0;j<7;j++)plane(x-w*.325+j*.013,Y,f+.016,.006,h/n*.62,jet,steel)
      for(let j=-3;j<=3;j++){
        const a=j*.638
        plane(x+w*.126+.045*Math.sin(a),Y+.045*Math.cos(a),f+.016,
          .003,j%2?.007:.014,j===3?red:ivory,steel,0,0,-a)
      }
      for(let j=0;j<3;j++)cyl(x+w*.269,Y+.029-j*.027,f+.017,.005,.01,white,j===i?lamp:link,6,rot)
      cyl(x+w*.126,Y,f+.028,.032,.033,tin,steel,14,rot)
      box(x+w*.126,Y+.011,f+.045,.004,.02,.003,jet)
      box(x-.013,Y,f+.019,.084,.034,.009,jet)
      box(x-.021,Y,f+.025,.058,.007,.005,white,link)
    }
  }
  rack(4.81,1.65,-10.53,.639,.597,.603,3)
  rack(7.417,2.47,-10.57,.562,.276,.441,2)
  rack(7.384,2.746,-10.599,.46,.149,.285,1)
  // A compact spectrum receiver and a canvas-covered feeder beside
  // the handset. The mast cable passes behind the desk crossbeam.
  k.at(6.851,2.47,-10.737,-.229,()=>{
    shadow(0,0,0,.496,.43)
    box(0,.019,0,.326,.038,.207,ash,steel)
    box(0,.167,-.047,.053,.301,.055,blue,steel)
    box(0,.313,0,.371,.263,.102,blue,steel)
    box(0,.331,.053,.337,.196,.016,jet,steel)
    const face=new T.PlaneGeometry(.313,.177),uv=face.attributes.uv
    for(let i=0;i<4;i++)uv.setX(i,2+uv.getX(i))
    k.mesh(face,0,.331,.062,white,display)
    for(let j=0;j<4;j++)cyl(-.139+j*.084,.209,.059,.013,.026,j===3?red:tin,steel,8,rot)
    box(.134,.21,.054,.044,.01,.009,white,lamp)
    cable([[.136,.258,-.051],[.164,.194,-.131],[.112,.064,-.226],[.004,-.173,-.339]])
  })
  cable([[7.641,2.829,-10.681],[7.747,2.867,-10.736],[7.729,2.941,-10.905],
    [7.431,2.812,-11.03],[7.287,2.422,-11.084],[7.283,2.216,-10.969],
    [7.342,2.164,-10.688],[7.342,2.158,-10.532]],0xa7724a)
  k.at(6.615,2.47,-10.298,.21,()=>{
    shadow(0,0,0,.212,.163)
    cyl(0,.054,0,.048,.108,blue,steel,12)
    cyl(0,.108,0,.05,.007,tin,steel,12)
    cyl(0,.112,0,.045,.004,ash,steel,12)
    k.mesh(new T.TorusGeometry(.031,.005,4,9,Math.PI),.044,.056,0,tin,steel,0,0,-rot)
  })
  cyl(7.57,3.2,-10.699,.008,.63,ash,steel,6,0,0,0,.004)
  box(6.938,2.598,-10.444,.103,.256,.083,jet,steel)
  for(let j=0;j<6;j++)box(6.938,2.65+j*.01,-10.401,.07,.004,.007,blue,steel)
  cyl(6.96,2.849,-10.454,.007,.251,jet)
  cable([[6.897,2.55,-10.41],[6.851,2.504,-10.3],[6.991,2.488,-10.157],[7.167,2.51,-10.199],[7.186,2.535,-10.347]])


  // Field medical box and salvage jars, grouped at the end of the desk
  box(4.676,2.791,-10.769,.621,.642,.314,ivory,steel)
  box(4.676,2.791,-10.602,.579,.597,.029,0xece1cd,steel)
  box(4.676,2.825,-10.585,.077,.237,.006,red,fabric)
  for(const s of [1,-1])box(4.676+s*.0785,2.825,-10.585,.08,.077,.006,red,fabric)
  for(const y of [2.58,2.98])box(4.386,y,-10.581,.029,.062,.028,tin,steel)
  box(4.908,2.763,-10.555,.017,.146,.054,ash,steel)
  const info=k.canvas(512,256,c=>{
    c.save();c.scale(.75,1)
    c.fillStyle='#c8bd9b';c.fillRect(0,0,512,256)
    c.font='bold 56px monospace';c.fillStyle='#50352a';c.fillText('FIRST AID',86,58)
    c.fillRect(35,74,442,3)
    c.font='bold 27px monospace';c.fillText('ORCHARD RELAY   •   MED 4',40,116)
    c.fillRect(0,136,512,120);c.fillStyle='#ebc387'
    c.font='bold 43px monospace';c.fillText('WQ 19   /   146.55',31,194)
    c.font='bold 24px monospace';c.fillText('COMMUNITY RADIO    •    FM',42,234)
    c.restore()
    const rows=['↑ZXCVBNM,./1230X',"ASDFGHJKL;'456+↵",'QWERTYUIOP[]789-','1234567890-=/%*+']
    c.font='bold 12px monospace';c.textAlign='center'
    for(let row=0;row<4;row++)for(let i=0;i<16;i++){
      const x=384+(i%8)*16,y=row*32+(i>>3)*16
      c.fillStyle=i===15&&row===1?'#a72d21':'#beb9ab';c.fillRect(x,y,16,16)
      c.fillStyle='#30291c';c.fillText(rows[row][i]||'↑',x+8,y+12)
    }
    // Two entries in the watchkeeper's shift log.
    c.fillStyle='#e7d9b0';c.fillRect(384,128,128,128)
    c.fillStyle='#894636';c.font='bold 13px serif'
    c.fillText('CHANNEL 19',448,147)
    for(let j=0;j<6;j++){
      c.fillStyle='#938476';c.fillRect(392,164+j*16,112,1)
      c.fillStyle='#41352a';c.font='italic 12px serif'
      c.fillText(['06.15   Lost signal','07.20   East span','back on line','09.42   Two seats','on the last boat','Tell Luz'][j],448,162+j*16,110)
    }
  })
  function decal(w,h,x,y,u,v){
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,(x+u*uv.getX(i))/512,1-(y+v*(1-uv.getY(i)))/256)
    return g
  }
  for(let row=0;row<4;row++)for(let i=0;i<16;i++){
    const cap=decal(.016,.016,385+(i%8)*16,1+row*32+(i>>3)*16,14,14)
    k.mesh(cap,5.731+i*.028,2.5101,-10.269-row*.026,white,info,-rot-.12)
  }
  for(const j of [0,1]){
    const g=decal(.316,.079,1,j*128+1,382,126)
    if(j){
      box(7.416,2.535,-10.23,.327,.13,.091,ash,steel)
      k.mesh(g,7.416,2.55,-10.183,white,info)
    }else k.mesh(g,4.663,2.599,-10.584,white,info)
  }
  for(const [x,z,h,t] of [[4.519,-10.486,.198,0x70412a],[4.628,-10.51,.145,0x6f4834],[4.729,-10.514,.205,0xa0783e],[4.586,-10.358,.105,0x644339]]){
    const Y=h*1000
    k.mesh(turned([[41,0,ash],[43,Y*.18,t],[44,Y*.21,ivory],[44,Y*.48,ivory],
      [44,Y*.5,blue],[44,Y*.56,blue],[44,Y*.59,ivory],[43,Y*.68,ivory],
      [43,Y*.7,t],[40,Y*.78,t],[31,Y*.86,ash],[35,Y*.88,ivory],[35,Y*.99,ivory],
      [30,Y,0xb09875],[0,Y,ivory]],10),x,2.47,z,white,steel)
    // Inventory slip cut from the same medical-box print.
    k.mesh(decal(.052,.017,15,2,347,64),x,2.47+h*.354,z+.045,white,info)
    shadow(x,2.47,z,.152,.152)
  }
  for(let i=0;i<3;i++){
    box(4.85,2.489+.038*i,-10.297,.18,.037,.124,i===2?ivory:blue,fabric,0,.062*i)
    box(4.85,2.489+.038*i,-10.297,.091,.038,.125,i===2?red:ivory,fabric,0,.062*i)
  }
  // Scuffed anglepoise and log book
  cyl(5.213,2.491,-10.702,.125,.042,gun,steel,14)
  for(let dx of [-.029,.029]){
    rod([5.213+dx,2.505,-10.702],[5.093+dx,2.935,-10.819],.013,tin,steel)
    rod([5.093+dx,2.935,-10.819],[5.13+dx,3.17,-10.365],.013,ash,steel)
  }
  cyl(5.093,2.935,-10.819,.038,.105,ash,steel,10,0,0,rot)
  cyl(5.13,3.164,-10.365,.041,.116,ash,steel,12)
  cyl(5.13,3.064,-10.365,.129,.092,0x384c44,steel,18,0,0,0,.057)
  cyl(5.13,3.017,-10.365,.117,.005,white,r.bulb,16)
  ball(5.13,3.014,-10.365,.037,.038,.037,white,r.bulb)
  k.light(5.13,2.938,-10.365,0xffba68,.83,2.34)
  k.lights.at(-1).control='lights'
  k.at(5.256,2.47,-10.309,.22,()=>{
    box(0,.006,0,.343,.012,.228,red,fabric)
    for(const s of [-1,1]){
      box(.084*s,.02,0,.166,.017,.216,ivory,fabric,0,0,-.049*s)
      if(s<0)k.mesh(decal(.153,.201,385,129,126,126),-.084,.0296,0,white,info,-rot,-.049)
      else for(let j=0;j<5;j++)plane(.084,.0296,-.084+j*.016,.068+.042*(j%2),.002,ash,steel,-rot,.049)
    }
    rod([.122,.036,-.04],[.049,.036,.078],.005,gun,steel)
  })
  // A recovered marine battery beside the operator's knees still carries
  // its nylon tie-down. The orange feed and black return terminate in
  // separate boots, with enough slack to slide the pack forward.
  k.at(7.206,2.095,-10.535,0,()=>{
    shadow(0,0,0,.573,.344,.69)
    box(0,.019,0,.408,.038,.232,jet,steel)
    box(0,.038,0,.282,.009,.113,blue,steel)
    for(const s of [-1,1]){
      cyl(s*.136,.047,.003,.026,.03,tin,steel)
      cyl(s*.136,.065,.003,.032,.029,s>0?red:ash,steel,8)
      box(s*.136,.082,.003,.026,.003,.006,ivory,steel)
      if(s>0)box(s*.136,.082,.003,.006,.003,.026,ivory,steel)
      box(s*.197,.081,-.105,.013,.143,.025,gun,steel)
    }
    box(0,.151,-.105,.403,.026,.032,blue,steel)
  })
  cable([[7.07,2.154,-10.532],[7.044,2.207,-10.703],[7.064,2.184,-10.917],
    [7.113,2.404,-11.067],[7.218,2.682,-10.972],[7.22,2.7,-10.774]])
  // Extra oxygen, spare masks and locked transit case under the repeater
  box(7.206,1.859,-10.535,.668,.417,.481,0x646246,steel)
  box(7.206,2.044,-10.535,.694,.102,.502,0x757255,steel)
  for(const s of [-1,1]){
    box(7.206+s*.246,1.879,-10.535,.048,.442,.508,ash,steel)
    box(7.206+s*.246,1.979,-10.268,.056,.084,.038,tin,steel)
    const x=6.512+s*.112
    cyl(x,1.921,-10.48,.098,.542,blue,steel,12)
    ball(x,2.192,-10.48,.098,.068,.098,ivory,steel,12)
    cyl(x,2.274,-10.48,.03,.059,tin,steel)
    cyl(x,2.31,-10.48,.045,.019,red,steel)
    for(const h of [1.738,2.01])cyl(x,h,-10.48,.101,.032,gun,fabric,10)
    cyl(x,2.278,-10.44,.011,.059,tin,steel,8,rot)
    cyl(x,2.278,-10.401,.029,.021,ash,steel,10,rot)
    cyl(x,2.278,-10.389,.023,.004,ivory,steel,10,rot)
    plane(x+.005,2.284,-10.386,.003,.021,red,steel,0,0,-.69)
  }
}
