import * as T from 'three'
import {food,foodMaterial} from './food.js'

// The stair bulkhead and main roof slab belong to the shell. All other
// heights here are measured from the tar surface, including the two spans.
export function refugeRoof(k,r){
  const {box,wall,floor,beam,rod,cyl,ball,mesh,at,plane,shadow}=k
  const pi=Math.PI, sides=[-1,1]
  const iron=0x827c70,zinc=0xb8b6a9,pine=0xe8bb84,lead=0x353738,ochre=0xe8a636,teal=0x477b76,canvas=0xdec69e
  const aqua=k.glow(0x68f7f5,1.7), amber=k.glow(0xffb34f,2.35)
  const structure=()=>k.stage('Refuge roof'), detail=()=>k.stage('Refuge roof detail',38)
  let seed=7816
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Shared low-volume Roma shell with a recessed top, uneven lobes
  // and darker green shoulders. Ripening fruit uses the same skin as the
  // sliced tomatoes in the galley. All rows share one material batch.
  const roma=new T.SphereGeometry(1,7,4),rp=roma.attributes.position
  const skin=new Float32Array(rp.count*3)
  for(let j=0;j<rp.count;j++){
    const u=rp.getX(j),v=rp.getY(j),w=rp.getZ(j)
    const r=.038*(1-.14*v+.048*Math.cos(3*Math.atan2(u,w)))
    rp.setXYZ(j,r*u,.049*v*(v>.96?.84:1),r*w)
    const t=.82+.18*v
    skin.set([v>.96?.36:t,t,t*.84],j*3)
  }
  roma.setAttribute('color',new T.BufferAttribute(skin,3))
  roma.computeVertexNormals()
  let ripe
  const tagNames=['WEST   /   ORCHARD','EAST   /   ESSEX','GROW HOUSE   /   04','RAINWATER    1,500 L','ULTRAFILTER    02','DC   •   48 V','RELAY   14.85','BASIL   /   09','ROMA   /   02','SEED STORE',null]
  const labels=k.canvas(512,tagNames.length*88,(ctx,w)=>{
    tagNames.forEach((name,i)=>{
      ctx.save();ctx.translate(0,i*88)
      ctx.fillStyle=i===5?'#e0aa46':i===2?'#38544b':'#2f3232';ctx.fillRect(0,0,w,88)
      ctx.fillStyle=ctx.strokeStyle=i===5?'#252324':'#eddcb4'
      ctx.strokeRect(7,7,498,74);ctx.fillRect(18,42,6,6);ctx.fillRect(488,42,6,6)
      ctx.font='bold 42px sans-serif';ctx.textAlign='center';if(name)ctx.fillText(name,256,60,435)
      // Chipped rolled edges and a runoff line below each screw.
      for(const x of [21,491]){
        ctx.fillStyle='#613216a0';ctx.fillRect(x-2,44,4,36)
        ctx.fillStyle='#2b1b13';ctx.beginPath();ctx.arc(x,44,7,0,2*pi);ctx.fill()
        ctx.fillStyle='#b0a18b';ctx.beginPath();ctx.arc(x,43,5,0,2*pi);ctx.fill()
        ctx.fillStyle='#49362a';ctx.fillRect(x-4,42,8,2)
      }
      for(let j=0;j<157;j++){
        const x=(j*173+i*97)%512,y=(j*79+i*47)%14
        ctx.fillStyle=j%3?'#a45b2ba6':'#cec4a094'
        ctx.fillRect(x,j%2?y:87-y,1+j%8,1+j%4)
      }
      if(i===10){
        // Field journal, hand-drawn grow schedule and packets share the
        // unused last strip of the same label sheet. All roofs reuse it.
        ctx.fillStyle='#30413c';ctx.fillRect(0,0,128,88)
        ctx.strokeStyle='#b99961';ctx.strokeRect(11,6,111,76)
        ctx.fillStyle='#dfcd91';ctx.font='bold 16px serif';ctx.fillText('ORCHARD',66,26,96)
        ctx.font='bold 10px sans-serif';ctx.fillText('GROWERS   /   VOL. IV',66,72,95)
        ctx.fillRect(65,31,2,29)
        for(let j=-1;j<=1;j+=2)for(let y=0;y<3;y++){
          ctx.beginPath();ctx.ellipse(66+j*6,36+y*9,7,2.1,j*.58,0,2*pi);ctx.fill()
        }
        ctx.fillStyle='#d5c7aa';ctx.fillRect(128,0,128,88)
        ctx.fillStyle='#393532';ctx.font='bold 9px monospace';ctx.fillText('GROW HOUSE 04',192,15)
        for(let j=0;j<6;j++){
          ctx.fillStyle='#645346';ctx.fillRect(135,21+j*10,114,1)
          ctx.fillRect(156+j*14,19,1,63)
          ctx.fillStyle=j%2?'#844b34':'#577365';ctx.fillRect(158+j*7,23+j*10,51-j*4,5)
        }
        for(let j=0;j<4;j++){
          const x=256+j*64
          ctx.fillStyle='#d4ba8c';ctx.fillRect(x,0,64,88)
          ctx.fillStyle=j%2?'#702d1d':'#324935';ctx.fillRect(x+4,6,56,20);ctx.fillRect(x+4,67,56,6)
          ctx.fillStyle='#f7e2ae';ctx.font='bold 13px serif'
          ctx.fillText(['BASIL','ROMA','DILL','CHILI'][j],x+32,21,52)
          ctx.fillStyle='#537140';ctx.fillRect(x+31,29,2,31)
          for(const t of [-1,1]){
            ctx.fillStyle=j%2?'#b82f1e':'#36553b'
            ctx.beginPath();ctx.ellipse(x+32+t*9,45+t*5,13,j%2?10:6,t*.79,0,2*pi);ctx.fill()
          }
        }
      }
      ctx.restore()
    })
  })
  // Keep a single folded net. The static batcher copies the transformed
  // vertices immediately, so no per-leaf meshes or buffers are retained.
  const blade=new T.PlaneGeometry(1,1,2,1)
  const tint=new Float32Array(18)
  for(let j=0;j<6;j++){
    const shade=(j<3?1.12:.58)*(j%3===1?.88:.96)
    tint.set([shade,shade,shade*(j<3?1.07:.81)],3*j)
  }
  blade.setAttribute('color',new T.BufferAttribute(tint,3))
  blade.userData.farIndex=new Uint16Array([0,3,2,3,5,2])
  function tag(i,x,y,z,w,turn=0){
    const g=new T.PlaneGeometry(w,w*.172),u=g.attributes.uv
    for(let j=0;j<4;j++)u.setY(j,1-(i+1-u.getY(j))/tagNames.length)
    mesh(g,x,y,z,0xffffff,labels,0,turn)
  }
  function paper(x,y,z,w,d,angle,u,width){
    const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv
    for(let j=0;j<4;j++)uv.setXY(j,(u+2+(width-4)*uv.getX(j))/512,(2+84*uv.getY(j))/(88*tagNames.length))
    mesh(g,x,y,z,0xffffff,labels,-pi/2,0,angle)
  }
  // One fabric batch handles the tensioned roof sheet and the flexible
  // grow-light supply loops. Leave every bulb and its socket attached.
  const cloth=k.mats.cloth.clone(),gust={value:0},clock={value:0}
  cloth.side=T.DoubleSide
  cloth.customProgramCacheKey=()=> 'refuge-sail-v2'
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.roofClock=clock;shader.uniforms.roofWind=gust
    shader.vertexShader='uniform float roofClock,roofWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float pivot=sin(uv.x*3.14159);
      if(uv.x>1.5){
        float bend=roofWind*pivot*pivot*sin(roofClock+position.z*.68+position.x*.52);
        transformed+=bend*vec3(.45,.08,-.51);
      }else{
        float pressure=sin(uv.y*12.+uv.x*7.+roofClock);
        transformed.y+=roofWind*pivot*(pressure*.68+.27*sin(roofClock*1.91+uv.x*13.));
      }`)
  }
  k.tick((time,dt,wind)=>{clock.value+=dt*(1.73+wind*1.16);gust.value=.018+wind*.062})
  function leadWire(a,b,sag){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().lerp(B,.5)
    mid.y-=2*sag
    const cable=new T.TubeGeometry(new T.QuadraticBezierCurve3(A,mid,B),10,.012,4)
    const uv=cable.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+2)
    mesh(cable,0,0,0,lead,cloth)
  }
  function wire(a,b,sag,bulbs=false){
    let old=a
    for(let j=1;j<=12;j++){
      const u=j/12,p=a.map((v,i)=>v+(b[i]-v)*u)
      p[1]-=4*u*(1-u)*sag
      rod(old,p,.012,lead,'iron',5);old=p
      if(bulbs&&j<12&&j%2){
        const [x,y,z]=p
        cyl(x,y-.046,z,.031,.108,lead,'metal')
        ball(x,y-.135,z,.049,.063,.049,0xffffff,r.bulb,6)
        k.halo(x,y-.135,z,.37,.35)
      }
    }
  }
  function parapets(){
    function run(x,z,w,turn=0){
      at(x,0,z,turn,()=>{
        box(0,.185,0,w,.37,.22,0xb99a83,'brick2')
        box(0,.398,0,w,.061,.26,0xc3bdb0,'concrete')
        wall(0,.532,0,w,1.064,.215)
        const n=Math.ceil(w/1.53)
        for(let i=0;i<=n;i++){
          const u=(w-.105)*(i/n-.5)
          cyl(u,.738,0,.031,.632,iron,'iron')
          cyl(u,.466,0,.055,.095,zinc,'metal')
        }
        for(const y of [.713,1.052])rod([-w/2,y,0],[w/2,y,0],.029,iron,'iron')
      })
    }
    run(0,-12.88,16.96)
    for(const s of sides){
      run(8.58*s,-6.5,12.98,pi/2)
      run(s*5.57,-.12,1.62)
      run(s*8.28,-.12,.4)
    }
    run(0,-.12,7.1)
  }
  // Tensioned diamond netting within load-bearing rail frames. This one
  // alpha-tested textile is repeated in metres on both stair and level runs.
  const net=k.canvas(128,128,c=>{
    c.strokeStyle='#b6a693';c.lineWidth=3
    for(let j=-4;j<=8;j+=2)for(const s of sides){
      c.beginPath();c.moveTo(0,j*32);c.lineTo(128,j*32+s*128);c.stroke()
    }
  },{side:T.DoubleSide,alphaTest:.17,metalness:.34})
  net.map.wrapS=net.map.wrapT=T.RepeatWrapping
  function rail(x,y,z,X,Y,Z){
    const dx=X-x,dy=Y-y,dz=Z-z,L=Math.hypot(dx,dz)
    wall((x+X)/2,(y+Y)/2+.49,(z+Z)/2,Math.abs(dx)+.078,Math.abs(dy)+1.12,Math.abs(dz)+.078)
    for(const h of [.095,.947,1.065])rod([x,y+h,z],[X,Y+h,Z],h===1.065?.039:.019,h===1.065?zinc:iron,'iron')
    let n=Math.ceil(L/1.42)
    for(let j=0;j<=n;j++){
      const a=x+dx*j/n,b=y+dy*j/n,c=z+dz*j/n
      box(a,b+.45,c,.058,1.25,.058,iron,'iron')
      box(a,b+.16,c,.068,.085,.068,ochre,'metal')
      box(a,b-.058,c,.098,.078,.098,zinc,'metal')
    }
    const g=new T.PlaneGeometry(L,.852),v=g.attributes.position,t=g.attributes.uv
    for(let i=0;i<4;i++){
      v.setY(i,v.getY(i)+dy*(t.getX(i)-.5))
      t.setXY(i,t.getX(i)*L*4,t.getY(i)*3.4)
    }
    g.computeVertexNormals()
    mesh(g,(x+X)/2,(y+Y)/2+.52,(z+Z)/2,0xa6988b,net,0,-Math.atan2(dz,dx))
  }
  function bridge(s){
    const east=s<0,x=7.28*s,X=east?-13.25:14.67,y=east?3.3:.15
    const z0=east?-.79:0, len=4.16-z0,step=len/18
    if(east)k.ramp(x,0,z0,x,y,4.16,1.58,'metal')
    else floor(x,y,2.08,1.58,4.16,'wood')
    floor((x+X)/2,y,4.95,Math.abs(X-x)+1.58,1.58,'wood')
    floor(X,y,6.37,1.58,1.26,'wood')
    for(let i=1;i<=18;i++){
      const u=z0+(i-.5)*step,h=east?i*y/18:y
      box(x,h-.037,u,1.58,.074,step-.007,pine,'wood')
      if(east){
        box(x,h-.117,u-step/2+.039,1.53,.126,.052,iron,'iron')
        box(x,h-.014,u-step/2,.065,.031,1.53,ochre,'metal',0,pi/2)
      }
    }
    const w=Math.abs(X-x)+1.58,count=Math.ceil(w/.22)
    for(let i=0;i<count;i++){
      const a=x+s*((i+.5)*w/count-.79)
      box(a,y-.039,4.95,w/count-.007,.078,1.58,i%5?pine:0xb59776,'wood')
    }
    for(let i=0;i<6;i++)box(X,y-.04,5.845+i*.21,1.58,.08,.204,pine,'wood')
    for(const t of sides){
      const a=x+t*.764,b=X+t*.764,h=east?0:y
      rail(a,h,z0,a,y,4.16)
      rail(b,y,5.74,b,y,7)
      beam([a,h-.144,z0],[a,y-.144,4.16],.11,.29,zinc,'iron')
      box(b,y-.164,6.37,.1,.24,1.27,iron,'iron')
      const z=4.95+t*.76
      box((x+X)/2,y-.183,z,w,.287,.132,iron,'iron')
      box((x+X)/2,y-.341,z,w,.044,.209,zinc,'metal')
      // Cantilever braces terminate at the two masonry facades.
      beam([a,-2.33,0],[a,y-.32,4.82],.115,.145,iron,'iron')
      beam([b,y-1.78,7.06],[b,y-.32,4.98],.125,.144,zinc,'iron')
      box(a,-2.33,.029,.245,.39,.08,iron,'metal')
    }
    rail(x-.764*s,y,4.16,x-.764*s,y,5.74)
    rail(X+.764*s,y,4.16,X+.764*s,y,5.74)
    rail(x+.764*s,y,4.16,X+.764*s,y,4.16)
    rail(x-.764*s,y,5.74,X-.764*s,y,5.74)
    for(const a of [x-.764*s,X+.764*s]){
      cyl(a,y+1.18,4.95,.048,.4,iron,'metal')
      cyl(a,y+1.45,4.95,.08,.174,0xffffff,amber)
      cyl(a,y+1.55,4.95,.102,.035,lead,'iron')
      k.halo(a,y+1.45,4.95,.7,.55)
      k.spill(a,y+1.45,4.95,0xffae55,.91,2.64)
    }
    detail()
    for(let j=0;j<7;j++)box(x+s*j*(w-1.58)/6,y-.169,4.95,.118,.147,1.55,zinc,'iron')
    box(x,y+.681,5.68,1.31,.27,.042,iron,'metal')
    tag(east?1:0,x,y+.681,5.657,1.23,pi)
    wire([x-.764*s,y-.33,4.95],[X+.764*s,y-.33,4.95],.88)
    structure()
  }
  at(0,17.45,0,0,()=>{
    structure()
    parapets()
    for(const s of sides)bridge(s)
    plantRoom()
    utilities()
    common()
    structure()
  })
  function salad(x,y,z,scale,n=10){
    for(let i=0;i<n;i++){
      const a=i*2.4,u=(.035+.055*roll())*scale
      const w=(.14+.1*roll())*scale,h=(.19+.12*roll())*scale
      const pitch=.23+roll()*.86,turn=a+.17*roll()
      // Fold each leaf around its midrib. Anchor the stem at its
      // net cup or vine, with larger outside leaves curling down.
      const p=blade.attributes.position
      for(let j=0;j<6;j++){
        const tip=j<3,col=j%3-1
        p.setXYZ(j,.5*w*col*(tip?1:.69),tip?h:0,tip?(col?.044:-.008)*scale:0)
      }
      blade.computeVertexNormals()
      blade.rotateX(pitch);blade.rotateY(turn)
      mesh(blade,x+Math.sin(a)*u*.28,y,z+Math.cos(a)*u*.28,i%3?0xb4c973:0x79985c,'leaf')
    }
  }
  function tomato(x,y,z,h){
    cyl(x,y+h/2,z,.012,h,pine,'wood',5)
    let a=[x,y,z]
    for(let j=1;j<=7;j++){
      const b=[x+.029*Math.cos(j*2),y+h*j/7,z+.034*Math.sin(j)]
      rod(a,b,.009,0x688040,'plain',5)
      if(j>1)salad(...b,.84,6)
      if(j===3||j===5)for(let i=0;i<3;i++){
        const u=b[0]+(j===3?-.071:.044)+roll()*.031,v=b[1]-.037*roll(),w=b[2]+i*.09
        rod(b,[u,v,w],.005,0x738045,'plain',4)
        k.serving('tomato',()=>{
          if(j===3){
            if(!ripe){
              ripe=roma.clone()
              food(k,ripe,'tomato',u,v-.037,w)
            }else mesh(ripe,u,v-.037,w,i?0xffebe2:0xe2b9a8,foodMaterial(k),0,i*2.4)
          }else mesh(roma,u,v-.037,w,i?0xeb9226:0x94a450,'metal',0,i*2.4)
        },'Roma tomato')
      }
      a=b
    }
  }
  function plantRoom(){
    const glass=k.glazing('shop')
    at(-1.1,0,-5.15,0,()=>{
      const pitch=Math.atan(1/3)
      box(0,3.342,0,.137,.096,5.59,zinc,'metal')
      box(0,.022,0,1.54,.043,5.49,0x998875,'timber')
      floor(0,.044,0,1.54,5.49,'wood')
      for(const s of sides){
        const x=2.7*s,z=x
        wall(x,1.21,0,.093,2.42,5.4)
        box(x,.21,0,.12,.42,5.4,teal,'metal')
        plane(x,1.426,0,5.4,2.05,0xffffff,glass,0,pi/2)
        plane(x/2,2.89,0,Math.hypot(2.7,.9),5.4,0xffffff,glass,-pi/2,pitch*s,0)
        for(const h of [.42,1.52,2.44])box(x,h,0,.087,.059,5.56,zinc,'metal')
        for(let j=-3;j<=3;j++){
          const t=j*.9
          box(x,1.22,t,.072,2.44,.063,iron,'iron')
          beam([x,2.44,t],[0,3.34,t],.059,.067,iron,'metal')
        }
        box(x*.54,2.854,0,.062,.06,5.5,zinc,'metal')
        box(0,2.42,z,5.46,.106,.093,iron,'metal')
        box(0,2.226,z,1.44,.317,.083,teal,'metal')
        box(0,2.868,z,.058,.89,.066,iron,'metal')
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute([-2.7,2.44,0,2.7,2.44,0,0,3.34,0],3))
        g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
        mesh(g,0,0,z,0xffffff,glass)
        tag(2,0,2.226,z+s*.045,1.32,s<0?pi:0)
        tag(s===1?8:7,0,2.226,z-s*.045,1.17,s<0?0:pi)
        for(const t of sides){
          const u=1.704*t
          wall(u,1.235,z,2,2.47,.1)
          box(u,.203,z,1.989,.406,.101,teal,'metal')
          plane(u,1.416,z,2,2.03,0xffffff,glass)
          box(u,1.52,z,2,.053,.078,iron,'metal')
          for(const a of [.71,1.71])box(a*t,1.217,z,.068,2.43,.08,iron,'iron')
        }
        // Raised nutrient channels, pump supply below and a return at the far end.
        const m=s*1.765
        wall(m,.753,0,1.36,1.506,4.59)
        shadow(m,0,0,2.57,6.72,.64)
        box(m,.67,0,1.38,.076,4.68,pine,'timber')
        for(const j of [-2.23,0,2.23]){
          for(const t of sides){
            box(m+.61*t,.338,j,.059,.676,.068,zinc,'iron')
            box(m+.61*t,.039,j,.116,.078,.112,lead,'metal')
          }
          box(m,.549,j,1.364,.146,.067,teal,'metal')
        }
        rod([m,.272,-2.23],[m,.272,2.23],.077,teal,'metal',9)
        for(const t of sides){
          const a=m+t*.322
          box(a,.822,0,.462,.221,4.21,0xd6d5b8,'metal')
          box(a,.936,0,.474,.023,4.23,0xe3e4d7,'metal')
          rod([a,.82,2.1],[a,.82,2.23],.054,lead,'metal')
          rod([a,.82,2.23],[a,.272,2.23],.047,lead,'metal')
          box(a,.649,2.23,.124,.078,.124,teal,'metal')
          detail()
          const vine=t===s
          for(let j=0;j<8;j++){
            const v=-1.85+j*.525
            cyl(a,.956,v,.118,.066,lead,'plain',9,0,0,0,.15)
            if(vine)tomato(a,.984,v,1.07+roll()*.39)
            else k.serving('vegetable',()=>salad(a,.981,v,1.72+roll()*.49,19),'Salad greens')
          }
          tag(vine?8:7,a,.786,2.108,.41)
          structure()
        }
        rod([m-.35,.272,2.23],[m+.35,.272,2.23],.054,iron,'metal')
        box(m,2.57,0,.17,.078,4.39,iron,'metal')
        box(m,2.524,0,.122,.028,4.18,0xffffff,r.bulb)
        for(const j of [-1.8,1.8])cyl(m,2.662,j,.012,.175,lead,'iron')
        leadWire([0,3.3,z],[m,2.57,2.18*s],.17)
      }
      k.light(0,2.16,.1,0xffdaa3,3.2,4.9)
      k.lights.at(-1).control='lights'
      for(const x of [-1.04,1.04])for(let j=-2;j<3;j++){
        const z=j*.865
        // Two tension bands bite into each sack of potting mix. Leave the
        // centre flat enough for the seed envelopes and pool dirt below.
        const sack=new T.BoxGeometry(.44,.22,.59,3,2,5),{position:p,uv}=sack.attributes
        const shade=new Float32Array(p.count*3)
        for(let i=0;i<p.count;i++){
          const a=p.getX(i)/.22,b=p.getY(i)/.11,c=p.getZ(i)/.295
          const corner=Math.abs(a*b),hem=Math.abs(c)**6,tie=Math.abs(c)>.5&&Math.abs(c)<.7
          const dye=.88+.19*b-.39*hem-.23*tie+.07*Math.sin(13*a+6*c+j)
          shade.set([dye,dye*.951,dye*.92],3*i)
          p.setXYZ(i,a*(.22-.022*corner-.027*hem-.009*tie),
            b*(.11-.015*corner**4-.052*hem-.008*tie)+.005*hem*Math.sin(j+8*a),c*(.295-.018*a*a))
          uv.setXY(i,uv.getX(i)+x,uv.getY(i)+z)
        }
        sack.setAttribute('color',new T.BufferAttribute(shade,3))
        sack.computeVertexNormals()
        mesh(sack,x,.11,z,j%2?0x896649:0xa59070,'cloth')
        for(const s of sides){
          // Each continuous belt follows the bag's rounded upper corners.
          const cross=[[-.201,.036],[-.215,.11],[-.191,.2],[-.069,.213],[.069,.213],[.191,.2],[.215,.11],[.201,.036]]
          const strap=new T.PlaneGeometry(1,1,1,7),q=strap.attributes.position
          cross.forEach(([u,y],t)=>{
            q.setXYZ(t*2,x+u,y,z+.175*s+.016)
            q.setXYZ(t*2+1,x+u,y,z+.175*s-.016)
          })
          strap.computeVertexNormals()
          mesh(strap,0,0,0,0x503e2c,'cloth')
        }
        paper(x,.221,z,.13,.175,Math.sign(x)*pi/2+.096*Math.sin(x+j),256+64*(j+2)%256,64)
      }
    })
    // Herb boxes tied to the front railing, above the lower roof garden.
    for(const x of [-5.54,-2.61,2.59,5.55]){
      box(x,.30,-.49,1.23,.508,.445,pine,'wood')
      wall(x,.35,-.49,1.23,.7,.46)
      shadow(x,0,-.49,1.99,.9)
      box(x,.558,-.49,1.13,.016,.39,0x49352b,'roof')
      for(const s of sides)box(x+.52*s,.308,-.49,.065,.599,.451,iron,'iron')
      for(let i=0;i<4;i++)k.serving('vegetable',()=>salad(x-.47+i*.311,.58,-.48,1.61),'Garden greens')
      for(let j=0;j<3;j++){
        const a=x-.56+roll()*1.13,l=6+roll()*9
        for(let i=0;i<l;i++){
          const y=.88-.099*i,z=.086-.592*Math.max(0,1-i/4)
          salad(a+.072*Math.cos(i),y,z,1.1,5)
        }
      }
    }
  }
  function turbines(){
    const g=new T.ExtrudeGeometry(new T.Shape([[-.042,.06],[-.113,.33],[-.085,.59],[.033,1.49],[.076,1.495],[.056,.46],[.045,.06]].map(p=>new T.Vector2(...p))),{depth:.036,bevelSize:.008,bevelThickness:.01,bevelSegments:1})
    const blades=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xe4e2d4,roughness:.51,metalness:.22}),6)
    blades.name='Refuge • wind generators'
    blades.castShadow=blades.receiveShadow=true
    const centers=[]
    for(const [x,z] of [[-7.58,-4.4],[5.45,-6.9]]){
      centers.push(k.world(x,5.8,z+.42))
      wall(x,.65,z,.582,1.3,.59)
      box(x,.16,z,.592,.32,.59,zinc,'concrete')
      cyl(x,.365,z,.255,.089,iron,'metal',12)
      cyl(x,3.071,z,.152,5.41,zinc,'metal',10,0,0,0,.078)
      for(const h of [.55,1.1,3.68,5.5])cyl(x,h,z,h>2?.126:.173,.087,iron,'iron')
      box(x,.826,z+.17,.292,.42,.185,teal,'metal')
      box(x,.826,z+.269,.03,.182,.009,0xffffff,aqua)
      rod([x,5.8,z-.53],[x,5.8,z+.31],.155,0xc9c8b6,'metal',12)
      rod([x,5.8,z+.28],[x,5.8,z+.49],.11,lead,'metal',12)
      ball(x,5.8,z+.469,.148,.148,.206,0xe2e2da,'metal',10)
      for(const a of sides)beam([x,.4,z+.225*a],[x,.863,z],.064,.062,iron,'iron')
      shadow(x,0,z,1.08,1.1)
    }
    const m=new T.Matrix4(),yaw=k.yaw(),e=new T.Euler()
    let angle=0
    function spin(t,dt,wind){
      angle+=dt*(.58+wind*2.76)
      for(let j=0;j<6;j++){
        const i=j<3?0:1
        e.set(0,yaw,angle*(i?1.13:1)+i*.775+2*pi*j/3)
        blades.setMatrixAt(j,m.makeRotationFromEuler(e).setPosition(centers[i]))
      }
      blades.instanceMatrix.needsUpdate=true
    }
    spin(0,0,0)
    blades.boundingSphere=new T.Sphere(centers[0].clone().lerp(centers[1],.5),centers[0].distanceTo(centers[1])*.5+1.6)
    k.scene.add(blades);k.tick(spin)
  }
  function utilities(){
    turbines()
    // Gutter and shared header feed a pair of insulated stainless water tanks.
    box(1.72,2.383,-5.15,.192,.127,5.5,zinc,'metal')
    rod([1.72,2.319,-3.12],[1.72,2.098,-3.12],.075,zinc,'metal',10)
    rod([1.72,2.106,-3.12],[7.43,2.019,-3.12],.072,zinc,'metal',10)
    rod([7.43,2.019,-3.12],[7.43,2.019,-5.02],.072,zinc,'metal',10)
    for(const z of [-3.12,-5.02]){
      const x=7.43
      wall(x,1.03,z,1.54,2.06,1.55)
      shadow(x,0,z,2.34,2.35,.66)
      cyl(x,.123,z,.81,.246,iron,'concrete',20)
      cyl(x,.996,z,.733,1.53,0xa4aaa9,'metal',22)
      ball(x,1.732,z,.738,.179,.738,zinc,'metal',18)
      cyl(x,1.948,z,.102,.182,iron,'metal',10)
      for(const h of [.264,.369,1.005,1.628,1.758])
        cyl(x,h,z,.761,.049,h<.45?teal:iron,'metal',22)
      rod([x-.599,.587,z],[6.47,.587,z],.058,teal,'metal',10)
      rod([x-.386,.459,z+.64],[x-.386,1.61,z+.64],.039,lead,'iron')
      rod([x-.386,.459,z+.661],[x-.386,1.362,z+.661],.023,0xffffff,aqua)
      if(z>-4){
        box(x,1.356,z+.736,.76,.156,.04,teal,'metal')
        tag(3,x,1.356,z+.759,.711)
      }
    }
    rod([6.47,.587,-3.12],[6.47,.587,-5.02],.047,zinc,'metal')
    at(6.52,0,-4.05,-pi/2,()=>{
      box(0,.766,0,1.018,1.493,.322,0x828b7b,'metal')
      wall(0,.758,0,1.08,1.516,.66)
      box(0,1.096,.157,.873,.731,.132,lead,'metal')
      tag(4,0,1.334,.228,.787)
      const led=new T.MeshBasicMaterial()
      const update=()=>led.color.set(r.pump?0x46eee8:0xef6222).multiplyScalar(1.7)
      update()
      for(let j=0;j<3;j++){
        const x=(j-1)*.267
        cyl(x,.43,.254,.107,.562,0xced2c5,'metal',10)
        cyl(x,.723,.254,.128,.12,teal,'metal',10)
        box(x,1.158,.224,.141,.064,.012,0xffffff,led)
      }
      box(0,.971,.24,.425,.194,.048,teal,'metal')
      box(0,.964,.272,.282,.076,.047,ochre,'metal')
      r.use(0,1.05,.318,()=>r.pump?'Stop water filter':'Start water filter',()=>{
        r.pump=!r.pump;update()
        return r.pump?'Water filter running':'Water filter paused'
      },1.86,'pump')
    })
    // A clipped wafer under the glass, with twin tinned copper ribbons.
    // Only the upper face is exposed. The galvanized backplate seals it.
    const normal=-pi/2+.412
    const cell=new T.BufferGeometry()
    cell.setAttribute('position',new T.Float32BufferAttribute([
      .073,.075,0, .062,.086,0, -.062,.086,0, -.073,.075,0,
      -.073,-.075,0, -.062,-.086,0, .062,-.086,0, .073,-.075,0
    ],3))
    cell.setIndex([0,1,2,0,2,3,0,3,4,0,4,7,4,5,6,4,6,7])
    cell.computeVertexNormals()
    // Adjustable photovoltaic rack, DC combiner and battery bank.
    for(let j=0;j<3;j++){
      const x=2.82+j*.947
      wall(x,.887,-4.19,.941,1.774,1.76)
      shadow(x,0,-4.16,1.8,2.91,.67)
      for(const s of sides){
        const z=-4.16+s*.698,H=1.44-s*.31
        cyl(x,H/2,z,.051,H,iron,'metal')
        box(x,.074,z,.25,.148,.25,iron,'concrete')
        box(x,H-.164,z,.947,.078,.068,zinc,'metal')
      }
      box(x,1.44,-4.16,.941,.081,1.854,zinc,'metal',.412)
      at(x,1.44,-4.16,0,()=>{
        const sy=Math.cos(.412),sz=Math.sin(.412)
        plane(0,.043*sy,.043*sz,.923,1.827,0xb3c8d5,'glass',normal)
        for(let a=0;a<6;a++){
          const col=(a-2.5)*.15
          for(let b=0;b<10;b++){
            const v=(b-4.5)*.179
            mesh(cell,col,.046*sy-sz*v,.046*sz+sy*v,(a+3*b+j)%5?0x4774b1:0x376497,'glass',normal)
          }
          for(const s of sides)plane(col+s*.029,.049*sy,.049*sz,.0026,1.787,0xbfbdaf,'metal',normal)
        }
      })
      box(x,.451,-3.636,.781,.69,.479,j===1?teal:iron,'metal')
      box(x,.436,-3.39,.676,.561,.046,lead,'metal')
      box(x,.611,-3.36,.411,.036,.012,0xffffff,aqua)
      tag(5,x,.42,-3.365,.451)
      for(let i=0;i<5;i++)plane(x,.198+i*.023,-3.365,.446,.011,0x151719,'metal')
      for(const s of sides){
        const u=x+s*.29
        for(const y of [.197,.664])plane(u,y,-3.365,.021,.021,zinc,'metal',0,0,.78)
        cyl(u,.816,-3.553,.041,.044,s<0?0x8e3522:lead,'metal')
        cyl(u,.848,-3.553,.022,.022,zinc,'metal',6)
      }
      if(j>0)leadWire([x-.657,.851,-3.553],[x-.29,.851,-3.553],.031)
      for(const s of sides)box(x+.29*s,.06,-3.641,.119,.12,.43,lead,'iron')
      wire([x,1.12,-3.58],[x+.21,.783,-3.536],.103)
    }
    rod([2.24,2.081,-3.121],[2.24,.02,-3.121],.039,zinc,'metal')
    wall(2.24,1.05,-3.12,.114,2.1,.122)
    // Three-point VHF truss and removable field transceiver.
    at(6.88,0,-10.42,0,()=>{
      wall(0,.83,0,1.21,1.66,1.18)
      box(0,.159,0,1.23,.318,1.18,zinc,'concrete')
      const corners=[[-.308,-.21],[.308,-.21],[0,.314]]
      for(let j=0;j<3;j++){
        const [x,z]=corners[j],[u,v]=corners[(j+1)%3]
        cyl(x,2.99,z,.035,5.49,zinc,'iron')
        for(let i=0;i<9;i++){
          const h=.391+i*.59
          rod([x,h,z],[u,h,v],.014,iron,'metal')
          rod([x,h,z],[u,h+.59,v],.013,zinc,'metal')
        }
      }
      box(0,5.683,0,.682,.15,.697,zinc,'metal')
      cyl(0,6.22,0,.026,1.17,iron,'metal')
      cyl(0,6.83,0,.049,.11,0xffffff,amber)
      for(let i=0;i<5;i++)box(0,6.042+.13*i,0,1.164-.137*i,.026,.024,zinc,'metal')
      box(0,1.073,.336,.806,1.121,.34,teal,'metal')
      tag(6,0,1.451,.51,.754)
      for(let i=0;i<7;i++)box(0,.723+i*.071,.523,.659,.031,.067,lead,'metal',-.38)
      box(0,1.321,.513,.55,.028,.019,0xffffff,aqua)
      leadWire([0,4.9,.316],[.28,1.569,.445],.123)
    })
  }
  function common(){
    at(-1.275,0,-10.585,0,()=>{
      const a=2.675,b=1.745
      for(const s of sides){
        for(const t of sides){
          const x=s*a,z=t*b
          cyl(x,1.514,z,.054,3.028,iron,'iron')
          cyl(x,.136,z,.118,.272,zinc,'concrete')
          wall(x,1.514,z,.15,3.028,.15)
          for(let j=0;j<4;j++)cyl(x,2.916-j*.034,z,.067,.029,canvas,'rope')
        }
        rod([a*s,2.961,-b],[a*s,2.961,b],.041,zinc,'iron')
        wire([-a,2.912,s*b],[a,2.912,s*b],.375,true)
        wire([a*s,2.914,-b],[a*s,2.914,b],.227,true)
      }
      const sail=new T.PlaneGeometry(a*2,b*2,35,22)
      sail.rotateX(-pi/2)
      const v=sail.attributes.position,dye=new Float32Array(v.count*3)
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),z=v.getZ(i),sag=(1-x*x/(a*a))
        const seam=Math.exp(-190*(Math.abs(x)-.84)**2)
        const fold=Math.sin(x*10+z)+.84*Math.cos(z*14+x*.35)
        const damp=.89-.15*fold-.23*seam-.18*(z/b)**6
        v.setY(i,2.983-sag*(.396-.118*z*z/(b*b)+.051*fold-.047*seam))
        dye.set([damp,damp*(.94-.11*seam),damp*.89],i*3)
      }
      sail.setAttribute('color',new T.BufferAttribute(dye,3))
      sail.computeVertexNormals()
      mesh(sail,0,0,0,0xd4b98e,cloth)
      detail()
      k.light(0,2.03,0,0xffbd79,5.9,5.85)
      k.lights.at(-1).control='lights'
      // Boards with staggered reflecting grain and dark gaps over tar.
      for(let i=0;i<17;i++)
        box((i-8)*.31,.022,0,.307,.043,3.79,[0xb39876,0x977e64,0xb7a489,0x89765e][(i*7)%4],'timber')
      floor(0,.044,0,5.27,3.79,'wood')
      // Sun-faded cushion covers with a compressed edge under the back
      // rail. Keep a common footprint and sitting height for every seat.
      function cover(x,y,z,w,h,d,color,angle=0){
        const back=h>.3
        const g=new T.BoxGeometry(w,h,d,back?8:4,back?4:2,back?2:4),p=g.attributes.position
        const tone=new Float32Array(p.count*3),point=new T.Vector3(),core=new T.Vector3()
        const r=.052,hi=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate()
        const edge=[]
        for(let j=0;j<p.count;j++){
          point.fromBufferAttribute(p,j)
          const welt=!back&&point.y===0&&point.z>d*.49
          core.copy(point).clamp(lo,hi)
          point.sub(core).normalize().multiplyScalar(r).add(core)
          const u=point.x/w,t=point.y/h,k=point.z/d
          const dent=back&&k>0?Math.exp(-188*((Math.abs(u)-.25)**2+t*t)):0
          const wear=Math.max(.13,.74+.23*t+.17*k+.11*Math.sin(u*17+3*x)-.39*dent)
          const pull=.049*Math.cos(u*pi)+.013*Math.sin(28*u+4*k)
          p.setXYZ(j,point.x,point.y+t*pull*Math.cos(k*pi),point.z+k*pull*Math.cos(t*pi)-.024*dent)
          tone.set([wear,wear*(.98+.11*t),wear*(.92+.16*t)],j*3)
          if(welt)edge.push([x+p.getX(j),y,z+p.getZ(j)])
        }
        g.setAttribute('color',new T.BufferAttribute(tone,3))
        g.computeVertexNormals()
        mesh(g,x,y,z,color,'cloth',angle)
        // Sort the front row once. The rod helper skips the coincident
        // vertices shared by the side and front of the upholstery.
        edge.sort((a,b)=>a[0]-b[0])
        for(let j=1;j<edge.length;j++)rod(edge[j-1],edge[j],.005,0x725238,'cloth',4)
      }
      for(const s of sides){
        at(1.989*s,0,0,-s*pi/2,()=>{
          wall(0,.44,0,2.27,.796,.734)
          shadow(0,.044,0,3.68,1.42)
          for(const t of sides){
            for(const q of sides)box(t*.889,.195,q*.196,.119,.308,.112,pine,'wood')
            box(t*.894,.6,-.28,.103,.87,.078,pine,'wood',-.096)
            box(t*1.076,.534,0,.114,.425,.663,pine,'wood')
            box(t*1.076,.775,0,.18,.062,.716,pine,'wood')
            cover(t*.5,.472,.025,.98,.169,.613,t<0?0xa99165:0x9a7d55)
            cover(t*.5,.732,-.231,.98,.393,.188,s>0?0x896345:0x587168,-.12)
            for(const q of sides){
              const x=t*.5+q*.246
              cyl(x,.741,-.141,.012,.019,0x614532,'cloth',8,pi/2)
              cyl(t*1.072,.809,q*.251,.009,.006,iron,'metal',6)
            }
          }
          box(0,.342,0,2.225,.117,.716,pine,'wood')
          for(let i=0;i<3;i++)box(0,.589+i*.172,-.342,2.21,.154,.056,pine,'wood',-.072)
          r.seat(0,.555,.104,0)
        })
      }
      shadow(0,.044,.124,1.9,2.7,.66)
      wall(0,.41,.124,.914,.732,1.596)
      for(let i=-2;i<=2;i++)box(.184*i,.719,.124,.18,.086,1.596,pine,'wood')
      for(const s of sides){
        box(0,.644,.64*s,.832,.104,.104,iron,'iron')
        for(const t of sides)box(.356*t,.36,.64*s,.076,.632,.076,iron,'iron')
        k.serving('coffee',()=>{
          cyl(s*.297,.837,s*.412,.053,.15,s>0?0xa78563:teal,'metal',9)
          cyl(s*.297,.913,s*.412,.044,.004,0x392618,'plain')
          mesh(new T.TorusGeometry(.036,.009,5,9),s*.351,.834,s*.412,zinc,'metal')
        })
      }
      // Seed exchange ledger, next week's planting schedule, and two
      // salvaged packets. Keep the lantern clear of the paper.
      for(let j=0;j<3;j++)at(-.061,.782+j*.04,.56,.126*j,()=>{
        const color=[0x7b4032,0xa18d59,0x384c40][j]
        box(0,0,0,.32,.032,.224,canvas,'cloth')
        for(let s of sides)box(0,.018*s,0,.332,.004,.237,color,'cloth')
        box(-.159,0,0,.014,.035,.234,color,'cloth')
        if(j===2)paper(.005,.021,0,.317,.228,0,0,128)
      })
      paper(.069,.763,-.393,.319,.222,.106,128,128)
      paper(-.249,.764,.168,.107,.146,.309,256,64)
      paper(-.193,.765,.194,.1,.14,-.191,320,64)
      rod([.175,.769,.664],[.214,.769,.504],.006,ochre,'wood',6)
      rod([.214,.769,.504],[.217,.769,.491],.004,lead,'metal',5)
      cyl(0,.936,0,.104,.314,0xffffff,r.bulb,10)
      for(const h of [.813,1.093])cyl(0,h,0,.131,.082,iron,'iron',10)
      for(let i=0;i<6;i++){
        const a=i*pi/3
        cyl(.112*Math.cos(a),.949,.112*Math.sin(a),.005,.318,lead,'metal',5)
      }
      cyl(0,1.157,0,.112,.047,lead,'metal',12,0,0,0,.069)
      cyl(0,1.191,0,.049,.022,iron,'metal',10)
      mesh(new T.TorusGeometry(.128,.005,4,15,pi),0,1.091,0,iron,'metal',-.63)
      shadow(0,.762,0,.54,.52,.66)
      for(const s of sides)shadow(s*.297,.762,s*.412,.211,.213,.66)
      k.halo(0,.973,0,.692,.43)
      structure()
    })
    function crate(x,z,h,c){
      wall(x,h/2,z,1.049,h,.764)
      box(x,h/2,z,1.039,h,.749,c,'wood')
      shadow(x,0,z,1.74,1.37)
      for(const s of sides){
        box(x+.375*s,h/2,z,.091,h+.012,.78,iron,'metal')
        box(x+.375*s,h-.152,z+.397,.064,.11,.019,zinc,'metal')
        box(x+.375*s,h-.14,z+.414,.042,.034,.018,lead,'metal')
        box(x+.375*s,h+.032,z,.082,.017,.775,iron,'metal')
        box(x,h-.081,z+.376*s,1.047,.061,.032,pine,'timber')
        box(x,.057,z+.376*s,1.047,.062,.032,pine,'timber')
      }
      for(let j=-2;j<=2;j++)box(x,h+.012,z+.149*j,1.05,.024,.145,j%2?c:pine,'wood')
      // Nail heads and narrow gaps read as slats when viewed at eye level.
      for(const dy of [.057,h-.081]){
        for(const u of [-.453,.453])plane(x+u,dy,z+.393,.017,.017,lead,'metal',0,0,.57)
      }
      for(const s of sides){
        plane(x+s*.205,h*.5,z+.375,.006,h-.13,lead,'wood')
      }
      tag(9,x,h*.51,z+.377,.642)
    }
    for(let i=0;i<3;i++)crate(2.884+i*1.117,-11.978,i===1?.54:.78,i===0?teal:pine)
    // Repair station under the aerial. Socket tray, adjustable wrench,
    // insulated handles and spares left beside the charge controller.
    at(3.78,0,-9.46,0,()=>{
      wall(0,.468,0,2.21,.936,.752)
      shadow(0,0,0,3.85,1.78)
      box(0,.914,0,2.211,.086,.754,pine,'wood')
      box(0,.199,0,2.15,.077,.682,pine,'timber')
      for(const s of sides)for(const t of sides)box(s*1,.441,t*.302,.085,.882,.083,iron,'iron')
      detail()
      for(let i=0;i<4;i++){
        box(i*.479-.732,.401,0,.439,.325,.571,i===0?ochre:teal,'metal')
        box(i*.479-.732,.501,0,.449,.044,.601,lead,'metal')
      }
      box(.48,.994,0,.56,.074,.47,iron,'metal')
      for(let i=0;i<8;i++){
        const x=.299+.051*i
        cyl(x,1.071,.156,.021,.086,zinc,'metal')
        cyl(x,1.115,.156,.015,.005,lead,'plain')
      }
      for(const s of sides){
        rod([-.656,.977,s*.06],[-.38,.977,s*.149],.029,s<0?ochre:teal,'metal')
        rod([-.38,.977,s*.149],[-.255,.977,s*.163],.016,zinc,'metal')
      }
      rod([-.231,.968,-.219],[.083,.968,.008],.021,zinc,'metal')
      mesh(new T.TorusGeometry(.034,.012,6,9),.104,.971,.023,zinc,'metal',-pi/2)
      structure()
    })
  }
}
