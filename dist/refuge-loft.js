// Salvage, sleeping platforms and the cooperative's upstairs rooms.
// All heights are relative to the relevant finished floor.
import * as T from 'three'
import {slip} from './flat-textiles.js'
import {lockerDoor,toolDrawer,turned} from './handling.js'
const {PI,sin,cos}=Math,H=PI/2,white=0xffffff,black=0x2a2620,
  bronze=0xc59254,ivory=0xf2e0bb,mid=0x847764,steel=0x554f49,
  ash=0xccac83,teal=0x396564,red=0xaa402b,gold=0xe6b964

// Shared screen prints, book cloth, repair tags and diagrams. The illustrations
// live on one atlas so books of different heights and covers batch together.
function printworks(k){
  const sheet=k.loader.load('assets/loft-art.webp')
  sheet.colorSpace=T.SRGBColorSpace
  sheet.anisotropy=4
  const map=new T.MeshStandardMaterial({map:sheet,roughness:.78})
  const detail=[[1024,0,512,338],[1024,338,256,166],[1280,338,256,166],
    ...Array.from({length:8},(_,i)=>[1024+i%4*128,504+(i>>2)*62,128,62]),
    [1024,628,512,396]]
  return function print(id,x,y,z,w,h,ry=0,rx=0,rz=0,tint=white,surface){
    const [u,v,a,b]=id>=42?detail[id-42]:id<8?[(id%2)*512,(id>>1)*144,512,144]:id<10?[(id-8)*512,800,512,224]:[(id-10)*32,576,32,224]
    const g=surface||new T.PlaneGeometry(w,h),uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,(u+2+(a-4)*uv.getX(j))/1536,1-(v+2+(b-4)*(1-uv.getY(j)))/1024)
    k.mesh(g,x,y,z,tint,map,rx,ry,rz)
  }
}

export function refugeLoft(k,r){
  const {at,box,rod,plane,wall,cyl,shadow,light}=k
  let seed=631251799 // Scene layout seed after separating the print atlas.
  const n=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const choose=a=>a[Math.floor(n()*a.length)]
  const print=printworks(k)
  const lit=r.bulb
  const linen=k.mats.cloth.clone()
  linen.defines={...k.mats.cloth.defines}
  linen.side=T.DoubleSide
  linen.customProgramCacheKey=()=> 'loft-curtains-v1'
  linen.onBeforeCompile=shader=>{
    shader.vertexShader='uniform float gust,clockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float drop=1.-uv.y;
      float sway=sin(1.46*clockTime+position.x*.82+position.z*1.27)+.43*sin(clockTime*2.91+uv.x*6.2);
      transformed+=vec3(.014,.002,.029)*sway*drop*drop*(.31+.69*gust);
    `)
  }
  // Dress the sides of each curtain gather with a darker hem. Pleats open
  // towards the ground and the top edge remains pinned to a steel rail.
  function drape(x,z,w,h,y,tint){
    const folds=3+Math.floor(w*4),nx=6*folds
    const g=new T.PlaneGeometry(1,1,nx,6),p=g.attributes.position,uv=g.attributes.uv
    const colors=new Float32Array(3*p.count)
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i),a=u*folds*2*PI
      const t=a+v*(.87*sin(8*u+x)+.38*sin(v*7+u*17))
      const sag=.016*(1-cos(a))*(1-v)+.025*v*sin(10*u)
      p.setXYZ(i,(u-.5)*w*(.8+v*.25)+.028*sin(4*v),-v*h-sag,
        (.047+.012*v)*sin(t)+.015*v*cos(9*v-t))
      const hem=u===0||u===1||v>.995
      const s=(.79+.35*sin(t))*(hem?.56:1)*(.87+.13*sin(v*PI+.22))
      colors.set([s,s*(hem?.75:.92),s*(hem?.48:.89)],i*3)
      uv.setX(i,u*w/.47)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.computeVertexNormals()
    k.mesh(g,x,y,z,tint,linen)
    for(let i=0;i<=folds;i++){
      const q=x+(i/folds-.5)*w*.8
      box(q,y+.029,z,.012,.084,.019,bronze,'metal')
    }
  }
  // A curved open sheet creates the rumpled wool, with a folded return
  // over the front of the mattress. Stripe spacing follows cloth distance.
  function cover(y,tint,phase,throwRug=false){
    const nx=throwRug?7:13
    const g=new T.PlaneGeometry(1,1,nx,10)
    const p=g.attributes.position,uv=g.attributes.uv
    const rgb=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),j=Math.round((1-uv.getY(i))*10)
      const edge=throwRug ? .35+.063*sin(phase+j*.36) : -.569+.028*sin(j*.76+phase)
      const x=edge+((throwRug ? .904 : .995)-edge)*u
      const t=sin(x*9.8+phase)
      const gather=Math.exp(-110*(x+.459-.072*sin(.34*j+phase))**2)
      const fold=.012*t+.011*sin(x*24+j*.48)+.007*sin(j*2.5+x*9)+gather*.033
      const z=j<=7?-.421+j*.118:j===8?.455:.465+fold
      const h=j<=7?.039+fold:j===8?.024:j===9?-.053+fold:-.122-.045*t
      if(throwRug){
        // A second woven layer drapes over the footboard. Keep both
        // layers separated as the hanging edge turns the corner.
        const f=j<8?.034+.009*sin(u*16+j*.3):j===8?.031:j===9?.01:-.076
        p.setXYZ(i,x,h+f,z+(j>7?.038:.006))
        // Run the border across the apron. Measure the return along
        // the sheet rather than projecting it onto the mattress.
        const warp=j<=7?.118*j:j===8?.884:j===9?.965:1.104
        uv.setXY(i,warp/1.104,.05+u*.79)
        const s=(.94+5*fold)*(j===9?.71:1)
        rgb.set([s,s*.98,s*.86],i*3)
        continue
      }
      p.setXYZ(i,x,h,z)
      const warp=j<=7?j*.118:j===8?.884:j===9?.965:1.044
      uv.setXY(i,x/.47,warp/.47+phase)
      const stripe=i%(nx+1)===2
      const s=(j===9?.52:j===10?.69:1)*(.9+3*fold-.26*gather)
      const end=j===0||j===10,warpBand=i%(nx+1)===4
      rgb.set(stripe?[s*.36,s*.39,s*.38]:end?[s*.76,s*.55,s*.46]:
        warpBand?[s*.91,s*.76,s*.64]:[s,s,s],i*3)
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    g.computeVertexNormals()
    if(throwRug)print(53,0,y,0,1,1,0,0,0,tint,g)
    else k.mesh(g,0,y,0,tint,'cloth')
  }
  // A corded edge, recessed seam and bulging side boxing. All bunks share
  // the same cut. Give the open ends their own UVs to keep the weave at
  // real scale instead of stretching one loop of ticking across the bed.
  function tick(w,d,h){
    const points=[],colors=[],uv=[],indices=[],coarse=[]
    const cuts=[[.021,h,.83],[.002,h-.011,.96],[.005,h-.021,.49],[0,.016,.76],[.018,0,.43]]
    const steps=4*3,stride=steps+1
    function add(x,y,z,u,v,tone){
      points.push(x,y,z);uv.push(u/.47,v/.47)
      colors.push(tone,tone*.97,tone*.92)
    }
    function rim(j,inset){
      const q=Math.floor(j%steps/3),angle=(q+(j%3)/2)*H
      const r=.043
      return [(q===0||q===3?1:-1)*(w/2-r)+(r-inset)*cos(angle),
        (q<2?1:-1)*(d/2-r)+(r-inset)*sin(angle)]
    }
    function band(out,j,a,b){
      const t=a*stride+j,n=b*stride+j
      out.push(t,t+1,n,n,t+1,n+1)
    }
    for(let row=0;row<cuts.length;row++){
      const [inset,y,tone]=cuts[row]
      let u=0
      for(let j=0;j<=steps;j++){
        const [x,z]=rim(j,inset)
        if(j)u+=Math.hypot(x-points.at(-3),z-points.at(-1))
        add(x,y,z,u,y,tone)
        if(j<steps&&row)band(indices,j,row-1,row)
      }
    }
    for(let j=0;j<steps;j++){
      band(coarse,j,0,1);band(coarse,j,1,3);band(coarse,j,3,4)
    }
    for(const end of [0,1]){
      const [inset,y,tone]=cuts[end?0:4],base=points.length/3
      add(0,y,0,0,0,tone)
      for(let j=0;j<steps;j++){
        const [x,z]=rim(j,inset)
        add(x,y,z,x,z,tone)
        const a=base+j+1,b=base+1+(j+1)%steps
        for(const dst of [coarse,indices])dst.push(base,end?b:a,end?a:b)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    g.userData.farIndex=new Uint16Array(coarse)
    g.computeVertexNormals()
    return g
  }
  const cot=tick(2.01,.902,.172)
  function cushion(x,y,z,w,h,d,tint){
    const g=new T.SphereGeometry(1,10,h<.35?4:7)
    const p=g.attributes.position,uv=g.attributes.uv
    function soft(q){return Math.sign(q)*Math.abs(q)**.58}
    for(let i=0;i<p.count;i++){
      const u=soft(p.getX(i)),v=soft(p.getY(i)),a=soft(p.getZ(i))
      const creases=(.034*cos(11*a+4*u)+.024*sin(9*u-7*a))*(u*u+a*a)
      p.setXYZ(i,w*u*.5,h*v*(.43+.09*Math.abs(u)+creases),d*a*.5)
      uv.setXY(i,uv.getX(i)*2,uv.getY(i))
    }
    g.computeVertexNormals()
    k.mesh(g,x,y,z,tint,'cloth')
  }
  function trunk(x,z,y,w,d,h,tint=teal,sign=-1){
    box(x,y+h*.5,z,w,h,d,tint,'metal')
    box(x,y+h-.05,z,w+.012,.086,d+.016,tint,'metal')
    for(let s of [-1,1]){
      box(x+s*w*.34,y+h-.111,z+d/2+.007,.042,.107,.024,bronze,'metal')
      box(x+s*w*.46,y+h*.5+.004,z,.035,h+.008,d+.022,steel,'metal')
    }
    // Top lip sits proud of a dark elastomer gasket.
    const face=z+d/2
    plane(x,y+h-.094,face+.001,.987*w,.008,black,'metal')
    // Recessed padlock tongues, folded feet and the pull hanging under
    // the lid. Shallow stamping stays on the same enamel and ink sheets.
    if(h>.24){
      for(const s of [-1,1]){
        const latch=x+s*w*.34
        plane(latch,y+h-.117,face+.02,.022,.04,steel,'metal')
        plane(latch,y+h-.094,face+.021,.04,.011,ivory,'metal')
        plane(x+s*w*.46,y+.029,face+.012,.014,.014,mid,'metal',0,0,.74)
        plane(x+s*w*.46,y+h-.039,face+.012,.014,.014,bronze,'metal',0,0,.74)
      }
      if(sign<0){
        box(x,y+h*.42,face+.008,.255,.085,.019,steel,'metal')
        for(const s of [-1,1])box(x+s*.101,y+h*.42,face+.029,.022,.031,.033,mid,'metal')
        box(x,y+h*.42,face+.049,.212,.023,.022,black,'metal')
        print(45+Math.floor(7.9*Math.abs(sin(x*3+z+h*16))),x-.18*w,y+h-.052,face+.009,.101,.047)
      }
    }
    if(sign>=0)print(sign,x,y+h*.35,face+.002,w*.55,h*.26)
  }
  const packBelt=new T.CylinderGeometry(.077,.077,.023,9,1,true)
  const packEnd=new T.CircleGeometry(.049,9)
  function backpack(x,z,tint,yaw){
    at(x,0,z,yaw,()=>{
      shadow(0,0,0,.56,.44)
      cushion(0,.313,0,.424,.68,.307,tint)
      // Side-release harness and a pleated front pocket. The strap on
      // the flap feeds the small webbing loops stitched below the zip.
      cushion(0,.153,.13,.346,.271,.17,tint)
      box(0,.253,.147,.301,.042,.142,0x60503a,'cloth',-.17)
      box(.036,.241,.224,.106,.028,.006,0xc29f70,'cloth',-.17)
      for(let i=0;i<3;i++)plane(0,.084+i*.048,.218,.188,.026,0x514534,'cloth')
      for(const s of [-1,1]){
        box(.111*s,.139,.204,.024,.205,.021,black,'cloth',.061)
        box(.111*s,.194,.218,.04,.045,.016,steel,'metal')
        plane(.111*s,.194,.229,.028,.019,0x242324,'metal')
      }
      for(let s of [-1,1]){
        box(s*.108,.375,.129,.047,.48,.024,black,'cloth',-.071)
        box(s*.108,.394,.148,.06,.067,.02,steel,'metal')
        plane(s*.108,.405,.161,.04,.019,bronze,'metal')
        rod([0,.69,0],[s*.094,.587,0],.015,black,'cloth')
      }
      cyl(0,.487,.17,.074,.438,0x958367,'cloth',9,0,0,H)
      for(let s of [-1,1]){
        k.mesh(packBelt,s*.13,.487,.17,black,'cloth',0,0,H)
        box(s*.13,.487,.247,.036,.022,.011,bronze,'metal')
        plane(s*.13,.487,.254,.019,.012,black,'cloth')
        k.mesh(packEnd,s*.2198,.487,.17,0x684f39,'cloth',0,H*s)
      }
      wall(0,.33,.04,.43,.66,.42)
    })
  }
  function placard(id,x,y,z,w){
    box(x,y,z,w,w*.281,.027,steel,'metal')
    print(id,x,y,z+.014,w*.986,w*.272)
  }
  function bunk(x,z,yaw,shade,both=true,privacy=true){
    at(x,0,z,yaw,()=>{
      const h=both?2.17:1.03
      wall(0,h/2,0,2.142,h,1.025)
      const bed=r.seat(.12,.526,.239,0,true)
      const upper=both&&r.seat(.12,1.661,.239,0,true)
      if(upper)upper.upper=true
      shadow(0,0,.01,2.65,1.37,.66)
      for(let s of [-1,1])for(let f of [-1,1]){
        cyl(s*1.028,h/2,.456*f,.025,h,steel,'metal',7)
        cyl(s*1.028,.062,.456*f,.035,.118,black,'metal')
      }
      for(const s of [-1,1])for(let y of [.66,.88])rod([s*1.028,y,-.456],[s*1.028,y,.456],.015,steel,'metal')
      for(const y of (both?[.31,1.445]:[.31])){
        box(0,y-.052,0,2.08,.095,.92,0x69736b,'metal')
        let phase
        const makeBed=()=>{
          k.mesh(cot,0,y,0,0xd0c1a1,'cloth')
          // Compressed below the crown, with the loose corners sitting
          // above the ticking. Reuse the sewn pillow cut from 127 Orchard.
          slip(k,-.773,y+.238,-.01,.442,.154,.725,y<1?0xe6d3ad:0xb5c0b6,x+z+y,0,.038*sin(x+z+y),0,6,6)
          shadow(-.761,y+.172,-.01,.55,.879,.66)
          const color=y<1?shade:choose([0xd7b288,0x818e93,0xb48d78])
          phase=n()*9
          cover(y+.172,color,phase)
          if(y<1||x<0)cover(y+.172,y<1?0xffe7cf:0xc7deef,phase,true)
        }
        k.bedding(y<1?bed:upper,makeBed)
        // Folded steel bed channel, inset fasteners and repair tabs.
        box(0,y-.016,.461,2.021,.011,.013,mid,'metal')
        for(const side of [-1,1]){
          box(side*.952,y-.051,.465,.11,.083,.012,0x4a4c48,'metal')
          plane(side*.958,y-.049,.472,.024,.023,bronze,'metal')
        }
        box(.661,y-.053,.462,.209,.058,.009,bronze,'metal')
        print(45+Math.floor(phase*.87),.661,y-.053,.468,.193,.052)
        if(y>1)for(let v of [1.8,2.047]){
          rod([-.342,v,.45],[1.029,v,.45],.016,steel,'metal')
          rod([-1.029,v,-.45],[1.029,v,-.45],.013,steel,'metal')
        }
      }
      if(both){
        for(const i of [-.764,-.342])rod([i,.011,.519],[i,2.046,.45],.019,steel,'metal')
        for(let i=0;i<5;i++)box(-.553,.184+i*.286,.512-.009*i,.433,.025,.058,mid,'metal')
      }
      trunk(.335,0,.003,.935,.645,.2,0x687057)
      if(privacy){
        const h=both?2.495:2.256
        rod([-1.12,h,.581],[1.12,h,.581],.014,steel,'metal')
        for(const a of [-1.08,1.08])rod([a,h,.581],[a,h,-.486],.013,steel,'metal')
        for(const a of [-1.035,1.035])rod([a,h,.452],[a,both?2.14:.97,.452],.015,steel,'metal')
        drape(.881,.581,.485,2.266,h-.067,0xc4b7a1)
        drape(-1.028,.581,.246,2.19,h-.067,0xc4b7a1)
      }
    })
  }

  function powered(x,y,z,power,distance){
    light(x,y,z,0xffb469,power,distance)
    k.lights.at(-1).control='lights'
  }
  function lamp(x,y,z,power=2.7){
    cyl(x,y+.012,z,.107,.024,black,'metal',10)
    cyl(x,y+.188,z,.014,.35,bronze,'metal')
    cyl(x,y+.09,z,.037,.12,steel,'metal')
    cyl(x,y+.239,z,.064,.09,white,lit,9)
    cyl(x,y+.326,z,.144,.132,0x52706a,'metal',12,0,0,0,.069)
    cyl(x,y+.265,z,.147,.013,bronze,'metal',12)
    cyl(x,y+.401,z,.035,.034,black,'metal')
    powered(x,y+.198,z+.066,power,3.55)
  }
  function leafPot(x,y,z,amount=16){
    cyl(x,y+.101,z,.103,.2,0xb06540,'metal',9,0,0,0,.143)
    cyl(x,y+.182,z,.152,.036,0xb06540,'metal',9)
    cyl(x,y+.205,z,.134,.01,0x342418,'wood')
    for(let j=0;j<amount;j++){
      const angle=2.399*j,a=.095*n(),h=.132+.39*n()
      const px=x+cos(angle)*a,pz=z+sin(angle)*a
      rod([px,y+.206,pz],[px+.21*cos(angle),y+.206+h,pz+.21*sin(angle)],.0031,0x59452a,'wood',3)
      for(let i=1;i<=2;i++)plane(px+i*.097*cos(angle),y+.192+i*h*.49,pz+i*.097*sin(angle),
        .119,.177,choose([0xeff3c6,white,0x96af69]),'leaf',n()*.84-.45,angle+.4*sin(i),angle*.56)
    }
  }
  function table(x,z,w,d,h=.87,tint=ash){
    wall(x,h/2,z,w,h,d)
    shadow(x,0,z,w*1.32,d*1.69,.52)
    for(let s of [-1,1])for(let a of [-1,1]){
      box(x+s*(w/2-.098),(h-.071)*.5,z+a*(d/2-.062),.069,h-.071,.071,tint,'wood')
      box(x+s*(w/2-.098),.042,z+a*(d/2-.062),.081,.084,.085,steel,'metal')
    }
    const rows=Math.ceil(d/.196)
    for(let j=0;j<rows;j++)box(x,h-.036,z-d/2+d/rows*(j+.5),w,.072,d/rows-.002,tint,'wood')
    for(let s of [-1,1]){
      box(x,h-.112,z+s*(d/2-.062),w-.245,.085,.052,mid,'wood')
      box(x+s*(w/2-.098),.18,z,.051,.069,d-.12,steel,'metal')
    }
    box(x,.19,z,w-.24,.053,.061,steel,'metal')
  }
  function stool(x,z,facing=0){
    at(x,0,z,facing,()=>{
      for(let i=0;i<3;i++){
        const a=i*PI*2/3
        rod([.186*cos(a),.004,.186*sin(a)],[.125*cos(a),.408,.125*sin(a)],.022,steel,'metal')
      }
      // Bent-steel foot ring welded to the three splayed legs.
      k.mesh(new T.TorusGeometry(.165,.009,3,12),0,.148,0,0x54473a,'metal',H)
      cyl(0,.431,0,.193,.055,0x886f52,'wood',16)
      cyl(0,.466,0,.193,.016,ash,'wood',16,0,0,0,.185)
      shadow(0,0,0,.57,.57)
      wall(0,.227,0,.337,.458,.337)
      r.seat(0,.473,0,0)
    })
  }
  // No caps inside the bedroll or hidden behind its end patches.
  const rollBand=new T.CylinderGeometry(.108,.108,.028,10,1,true)
  const rollEnd=new T.CircleGeometry(.064,10)
  function roll(x,y,z,w,color){
    // Soft folds between webbing bands. Pinch the cloth under each
    // strap, shade the creases and darken the underside at the shelf.
    const g=new T.CylinderGeometry(.11,.11,w,10,4),p=g.attributes.position
    const tone=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const row=Math.floor(i/11),a=2*PI*(i%11)/10
      if(row>4){tone.set([.72,.68,.64],i*3);continue}
      const pleat=sin(a*4+y*16+row*.63+x)
      const r=row%2?.103:row===2?.111+.003*pleat:.11
      p.setXYZ(i,r*sin(a),[.5,.285,0,-.285,-.5][row]*w,r*cos(a))
      const f=.81+.17*sin(a)+.13*pleat-(row%2?.28:0)
      tone.set([f,f*.98,f*.93],3*i)
    }
    g.setAttribute('color',new T.BufferAttribute(tone,3))
    g.computeVertexNormals()
    k.mesh(g,x,y+.109,z,color,'cloth',0,0,H)
    for(const a of [-1,1]){
      const X=x+a*w*.285
      k.mesh(rollBand,X,y+.109,z,0x59462d,'cloth',0,0,H)
      plane(X,y+.112,z+.109,.043,.037,bronze,'metal')
      plane(X,y+.112,z+.11,.022,.023,black,'cloth')
      k.mesh(rollEnd,x+a*(w*.5+.0015),y+.109,z,0x735a42,'cloth',0,H*a)
    }
  }
  function paper(x,y,z,id=8,yaw=0){
    at(x,y,z,yaw,()=>{
      box(0,.007,0,.415,.014,.191,0xdfcfac,'cloth')
      print(id,0,.015,0,.405,.18,0,-H)
    })
  }
  // Shared watchkeepers' objects. Only the rim of the enamel cup is
  // polished. Its handle and the decanted coffee are separate surfaces.
  function watch(x,y,z,yaw,flask=false){
    at(x,y,z,yaw,()=>{
      k.serving('coffee',()=>{
        shadow(0,0,0,.21,.175,.65)
        k.mesh(turned([[43,0,steel],[47,5,ivory],[47,92,ivory],[50,96,teal],[44,99,teal],
          [43,94,ivory],[43,76,0xb99b70],[40,74,0x76462e],[0,74,0x27190f]],12),0,0,0,white,'metal')
        k.mesh(new T.TorusGeometry(.028,.006,4,9,PI),.045,.051,0,ivory,'metal',0,0,-H)
      })
      if(!flask)return
      k.serving('coffee',()=>{
        shadow(-.144,0,-.056,.183,.17)
        k.mesh(turned([[44,0,steel],[50,4,mid],[50,33,ash],[51,35,teal],[51,198,teal],
          [50,200,mid],[49,224,ash],[42,232,steel],[42,249,black],[46,251,mid],
          [45,293,ash],[42,297,ivory],[0,297,mid]],10),-.144,0,-.056,white,'metal')
        print(48,-.144,.121,-.004,.054,.026)
      },'Flask of coffee')
    })
  }
  function log(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      shadow(0,0,0,.384,.317)
      box(0,.014,0,.223,.028,.168,0x643325,'cloth')
      box(.003,.015,0,.219,.022,.171,ivory,'cloth')
      box(-.038,.033,0,.017,.01,.17,black,'cloth')
      print(44,.034,.03,0,.105,.076,0,-H)
      rod([.089,.035,.055],[-.076,.035,.023],.005,gold,'wood',5)
    })
  }
  function notices(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      box(0,0,0,1.426,.807,.03,0x896139,'wood')
      print(42,-.184,0,.017,.986,.668,0,0,.015)
      print(43,.5,.17,.017,.337,.219,0,0,-.062)
      print(44,.474,-.155,.018,.318,.208,0,0,.079)
      for(let dx of [-.636,.226,.5]){
        cyl(dx,dx===.5?.244:.304,.023,.014,.014,red,'metal',6,H)
        cyl(dx,dx===.5?-.072:-.301,.023,.013,.014,bronze,'metal',6,H)
      }
    })
  }
  function mat(x,z,w,d,border){
    box(x,.008,z,w,.016,d,0x736c57,'cloth')
    print(53,x,.018,z,w-.012,d-.012,0,-H,0,border===teal?0xa7d3f8:0xffddb9)
    for(let s of [-1,1]){
      for(let i=0;i<16;i++)plane(x+(i-7.5)*w/16,.006,z+s*(d/2+.029),w*.043,.063+.017*sin(i*7),sediment(i),'cloth',-H)
    }
    function sediment(i){return i%2?0xbaa479:0xae986b}
  }
  // Full-height privacy partitions on free standing posts, with a dark
  // skirting strip where the panels meet the old floorboards.
  function screen(x,z,w,h=2.72,yaw=0,tint=ash){
    at(x,0,z,yaw,()=>{
      const count=Math.ceil(w/.243)
      wall(0,h/2,0,w,h,.133)
      for(let i=0;i<count;i++)box(w*((i+.5)/count-.5),h/2,0,w/count-.001,h,.084,tint,'timber')
      for(let i=0;i<=Math.ceil(w/1.62);i++)box((w-.096)*(i/Math.ceil(w/1.62)-.5),h/2,0,.092,h,.128,steel,'metal')
      for(let y of [.074,h-.061])box(0,y,0,w,.122,.136,0x806442,'wood')
    })
  }
  function cabinet(x,z,yaw,count,tone=teal,access=-1){
    at(x,0,z,yaw,()=>{
      const w=.492*count
      shadow(0,0,0,w*1.54,.86)
      wall(0,.984,0,w,1.968,.541)
      if(access<0)box(0,.992,0,w,1.937,.502,black,'metal')
      else box(0,.992,-.24,w,1.937,.022,black,'metal')
      for(let j=0;j<count;j++){
        const pos=(j+.5-count*.5)*.492
        if(j===access){
          for(const s of [-1,1])box(pos+s*.236,.992,.004,.019,1.937,.485,steel,'metal')
          for(const y of [.049,.784,1.432,1.94])box(pos,y,0,.459,.018,.48,mid,'metal')
          for(let i=0;i<3;i++){
            const u=pos-.13+i*.13
            cyl(u,.911,.114,.048,.236,i===0?red:teal,'metal',11)
            cyl(u,1.043,.114,.031,.028,bronze,'metal',11)
          }
          for(let i=0;i<3;i++)box(pos,1.491+i*.101,.037,.372,.10,.27,i===1?ivory:ash,'cloth',0,.06*i)
          lockerDoor(k,pos,tone)
          for(let y of [.347,1.752])box(pos+.232,y,.286,.021,.095,.025,mid,'metal')
          continue
        }
        if(access>=0)box(pos,.992,0,.492,1.937,.502,black,'metal')
        box(pos,.999,.259,.481,1.883,.032,j%2?tone:0x546863,'metal')
        box(pos,1.464,.277,.188,.093,.012,mid,'metal')
        print(45+(j+count)%8,pos,1.464,.284,.179,.087)
        // Stamped louvres and inset shadow at the bottom of each lip.
        for(let i=0;i<3;i++)for(let t of [.223,1.632]){
          const y=t+.046*i
          plane(pos,y,.277,.235,.027,black,'metal')
          plane(pos,y+.012,.286,.236,.026,j%2?tone:0x546863,'metal',-.8)
        }
        for(let y of [.347,1.752])box(pos+.232,y,.286,.021,.095,.025,mid,'metal')
        box(pos-.172,1.061,.292,.033,.143,.041,steel,'metal')
        box(pos-.176,.948,.297,.051,.062,.045,bronze,'metal')
      }
      box(0,1.973,0,w+.02,.041,.56,tone,'metal')
    })
  }
  function cross(x,y,z,w){
    box(x,y,z,.258*w,w,.008,red,'metal')
    for(let s of [-1,1])box(x+s*.313*w,y,z,.372*w,.259*w,.008,red,'metal')
  }
  function firstAid(x,y,z,w,interactive){
    box(x,y,z,w,w*.91,.222,ivory,'metal')
    box(x,y,z+.117,w*.923,w*.836,.024,0xeee8d8,'metal')
    box(x+w*.342,y,z+.144,.027,w*.18,.026,steel,'metal')
    cross(x,y,z+.132,w*.42)
    if(interactive)r.use(x,y,z+.159,'Check first aid',()=> 'Bandages, iodine and a splint ready',1.67,'medic')
  }
  // A pressurized aid canister with an analog gauge and a hose.
  function cylinder(x,z,tint){
    cyl(x,.45,z,.148,.90,tint,'metal',10)
    cyl(x,.93,z,.148,.064,tint,'metal',10,0,0,0,.049)
    cyl(x,.996,z,.046,.09,bronze,'metal')
    cyl(x,1.04,z,.098,.021,red,'metal')
    cyl(x,.996,z+.072,.057,.056,steel,'metal',9,H)
    cyl(x,.996,z+.104,.05,.009,ivory,'metal',9,H)
    rod([x,.996,z+.111],[x+.022,1.016,z+.111],.004,black,'metal',4)
    for(let y of [.054,.301,.649])cyl(x,y,z,.153,.042,steel,'metal',10)
    let old=[x-.04,.992,z]
    for(let j=1;j<=9;j++){
      const p=[x-.025-.207*sin(j*.33),.991-.077*j,z+.156*sin(j*.22)]
      rod(old,p,.012,black,'metal',4);old=p
    }
    shadow(x,0,z,.59,.55)
    wall(x,.522,z,.32,1.044,.32)
  }
  function medicine(x,z,y){
    at(x,y,z,0,()=>{
      const h=.091+n()*.084
      const band=n()>.5?teal:red,R=32+4*sin(12*x+50*y),Y=h*1000
      // Amber glass, banded paper, a constricted shoulder and a tamper cap.
      k.mesh(turned([[R,0,0x562d19],[R,Y*.22,0x7f4724],[R,Y*.25,ivory],
        [R,Y*.61,ivory],[R,Y*.68,band],[R,Y*.74,0x733b21],
        [25,Y-11,0x643817],[29,Y-9,ash],[29,Y+11,ivory],[0,Y+11,0xccc19e]],7),
        0,0,0,white,'metal')
      print(45+Math.floor(3.99*(1+sin(x*93+y*27))),0,h*.441,.001*R+.001,.043,.021)
    })
  }
  function clinic(){
    screen(2.49,-11.045,3.145,2.625,H,0xbfb8a7)
    screen(5.788,-12.443,4.62,2.612,0,0xcfb887)
    table(5.76,-11.91,4.39,.781,.93)
    for(const x of [4.298,5.274,6.25,7.226]){
      box(x,.516,-11.874,.942,.674,.601,0x527972,'metal')
      for(let c=0;c<3;c++){
        box(x,.29+c*.217,-11.559,.928,.206,.043,0x91a79d,'metal')
        box(x,.29+c*.217,-11.523,.173,.029,.037,steel,'metal')
      }
    }
    for(let j=0;j<2;j++){
      box(4.584,1.34+j*.436,-12.201,1.886,.052,.287,0xd9c790,'wood')
      for(let i=0;i<13;i++)medicine(3.767+.119*i+.012*sin(i*4+j),-12.18+.032*cos(7*i+j),1.367+j*.436)
    }
    box(4.584,1.299,-12.099,1.677,.027,.031,white,lit)
    powered(4.59,1.171,-11.89,2.3,3.04)
    firstAid(6.123,1.627,-12.23,.813,true)
    placard(1,5.726,2.334,-12.34,1.861)
    trunk(7.236,-12,.93,1.063,.531,.387,ivory,7)
    paper(5.758,.93,-11.785,8,.014)
    lamp(3.94,.93,-11.861)
    leafPot(7.672,1.317,-12.07,9)
    cylinder(3.037,-11.686,teal)
    cylinder(3.054,-11.175,0xbfc9ba)
    // Gurney. The intravenous bag hangs on the side away from the
    // circulation aisle. Lines bend over the handle and down to the tap.
    at(6.139,0,-9.163,0,()=>{
      wall(0,.452,0,2.173,.904,.873)
      shadow(0,0,0,2.638,1.254,.66)
      for(let s of [-1,1])for(let t of [-1,1]){
        cyl(s*.852,.075,t*.307,.07,.033,black,'metal',8,H)
        cyl(s*.852,.336,t*.307,.019,.518,mid,'metal',6)
      }
      box(0,.587,0,2.08,.063,.83,0xafd0c7,'metal')
      k.bedding(r.seat(-.21,.781,.081,0,true),()=>{
        k.mesh(tick(2.033,.813,.16),0,.619,0,0xbcc6b9,'cloth')
        slip(k,-.726,.846,-.015,.547,.149,.641,ivory,.28,0,.067,0,6,6)
        shadow(-.728,.779,-.015,.672,.782,.51)
      })
      for(let s of [-1,1]){
        rod([s*1.04,.585,-.382],[s*1.04,.915,-.382],.017,steel,'metal')
        rod([s*1.04,.585,.382],[s*1.04,.915,.382],.017,steel,'metal')
        rod([s*1.04,.915,-.382],[s*1.04,.915,.382],.017,steel,'metal')
      }
      roll(.522,0,.779,.62,0xe7dfc0)
      cyl(-1.041,1.254,-.354,.014,1.384,mid,'metal',6)
      rod([-1.041,1.927,-.354],[-.738,1.927,-.354],.009,mid,'metal')
      rod([-.84,1.925,-.354],[-.84,1.854,-.354],.005,mid,'metal',4)
      box(-.84,1.751,-.354,.13,.239,.06,0xc0d2c6,'metal')
      box(-.84,1.738,-.321,.1,.066,.008,ivory)
      rod([-.84,1.635,-.354],[-.957,1.24,-.344],.005,0xb9ae92,'plain',4)
      rod([-.957,1.24,-.344],[-1.04,.936,-.382],.005,0xb9ae92,'plain',4)
    })
    stool(4.166,-9.951,-H)
    trunk(3.17,-9.901,0,.78,.451,.437,teal,7)
    wall(3.17,.224,-9.901,.819,.45,.485)
  }

  // The watch takes these sets to the quay after dark. A rubber-coated
  // barrel, stepped bezel and recessed reflector share the enamel draw.
  function flashlight(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      shadow(0,0,.019,.129,.361,.47)
      cyl(0,.032,-.027,.032,.184,0x353332,'metal',10,H)
      cyl(0,.032,-.038,.0327,.135,0xc59442,'metal',10,H)
      for(const a of [-.106,-.083,.036,.048])
        cyl(0,.032,a,.034,.009,0x282520,'metal',10,H)
      cyl(0,.036,.081,.032,.054,black,'metal',10,H-.116,0,0,.042)
      cyl(0,.039,.114,.042,.024,steel,'metal',12,H)
      cyl(0,.039,.126,.036,.003,0xd8c9b2,'metal',12,H)
      cyl(0,.039,.129,.013,.004,0x8a7458,'metal',8,H)
      cyl(0,.039,.132,.008,.003,ivory,'metal',8,H)
      box(0,.065,-.007,.023,.012,.034,red,'metal')
      for(let j=0;j<2;j++){
        const q=.07+j*.043
        cyl(q,.018,-.035,.018,.063,j?0x354d49:0x463529,'metal',8,H)
        cyl(q,.018,-.013,.0184,.02,bronze,'metal',8,H)
        cyl(q,.018,-.002,.007,.006,ivory,'metal',7,H)
      }
    })
  }

  // A curtain and warm reading light make each sleeping nook distinct.
  at(0,1.65,0,0,()=>{
    k.stage('Refuge bunks',30)
    screen(.925,-9.519,2.67,2.805)
    bunk(.914,-8.933,0,0x728590)
    notices(.829,.996,-9.442,0)
    print(43,.256,1.987,-9.473,.4,.262,0,0,-.051)
    print(44,.687,2.028,-9.473,.296,.196,0,0,.052)
    placard(0,.982,2.605,-9.432,1.132)
    box(1.529,1.332,-9.281,.501,.031,.037,white,lit)
    powered(1.506,1.286,-9.073,2.561,2.71)
    trunk(2.742,-8.763,0,.813,.581,.54,0x677151,4)
    wall(2.742,.295,-8.763,.851,.589,.618)
    lamp(2.653,.541,-8.727)
    flashlight(2.921,.54,-8.738,.322)
    backpack(2.415,-8.164,0x6b613c,.31)
    backpack(2.989,-8.153,0x4e5741,-.283)
    bunk(-2.885,-11.775,0,0x975441,true,false)
    table(-1.275,-11.726,.845,.752,.675)
    lamp(-1.416,.675,-11.73)
    log(-1.053,.675,-11.741,.22)
    watch(-1.227,.675,-11.529,.122)
    cabinet(1.153,-12.165,0,4)
    trunk(1.154,-12.165,1.993,1.024,.425,.382,0x595b49,5)
    table(-1.083,-8.876,.99,.648,.652)
    leafPot(-1.19,.652,-8.848)
    paper(-.822,.652,-8.835,8,.13)
    backpack(-1.433,-8.218,0x86613d,-.27)
    mat(-2.78,-9.283,1.86,2.63,0x8e4433)
    r.use(2.742,.383,-8.429,'Check spare linen',()=> 'Two blankets and three dry towels',1.64,'switch')
  })
  at(0,5.6,0,0,()=>{
    k.stage('Refuge mezzanine',30)
    bunk(-3.095,-11.747,0,0x8e7358)
    bunk(-.297,-11.715,0,0x69734d,true,false)
    table(-1.678,-11.825,.514,.586,.592)
    lamp(-1.694,.592,-11.83)
    cabinet(1.624,-12.138,0,2)
    mat(-1.863,-9.491,3.906,1.834,teal)
    backpack(-3.68,-10.774,0x6c7059,.37)
    clinic()
    bunk(-7.574,-2.527,H,0xa18468)
    cabinet(-7.905,-4.596,H,2)
    table(-7.535,-.929,.74,.664,.701)
    lamp(-7.62,.701,-.96)
    mat(-5.958,-2.358,1.453,2.399,red)
  })

  function gauge(x,y,z){
    cyl(x,y,z,.084,.052,steel,'metal',12,H)
    cyl(x,y,z+.028,.072,.008,ivory,'plain',12,H)
    for(let t=-1.8;t<2;t+=.45)box(x+.059*sin(t),y+.059*cos(t),z+.033,.004,.012,.003,black,'metal',0,0,-t)
    rod([x,y,z+.036],[x-.034,y+.03,z+.036],.004,red,'metal',4)
  }
  // A dry-dock motor on the block. The shaft passes through a ribbed
  // stator into a circular inspection plate with a ring of hex bolts.
  function pump(x,y,z){
    at(x,y,z,0,()=>{
      box(0,.045,0,.784,.09,.46,steel,'metal')
      cyl(-.102,.286,0,.207,.48,teal,'metal',14,0,0,H)
      for(let i=0;i<14;i++){
        const a=PI*i/7
        box(-.113,.286+.21*cos(a),.21*sin(a),.385,.031,.018,0x42777a,'metal',a)
      }
      cyl(.164,.286,0,.214,.086,bronze,'metal',14,0,0,H)
      cyl(.307,.266,0,.129,.298,steel,'metal',10,0,0,H)
      cyl(.286,.275,.133,.192,.164,0x895231,'metal',14,H)
      cyl(.286,.275,.226,.153,.029,steel,'metal',14,H)
      for(let j=0;j<8;j++)cyl(.286+.129*cos(j*PI/4),.275+.129*sin(j*PI/4),.244,.015,.02,mid,'metal',6,H)
      cyl(.286,.275,.263,.06,.083,bronze,'metal',9,H)
      cyl(.286,.275,.308,.044,.01,black,'metal',9,H)
      cyl(.319,.503,0,.059,.31,bronze,'metal')
      cyl(.319,.652,0,.093,.036,steel,'metal')
      cyl(.319,.672,0,.052,.006,black,'metal')
      box(-.161,.521,0,.223,.09,.136,0x467274,'metal')
      gauge(-.155,.586,.081)
      r.use(.27,.312,.286,'Inspect pump',()=> 'New seal fitted. Waiting on a 24 V battery.',1.68,'pump')
    })
  }
  function tools(x,z){
    at(x,0,z,0,()=>{
      box(0,1.556,.117,2.36,.963,.075,0x54615f,'metal')
      for(let j=0;j<5;j++)box(0,1.168+j*.21,.162,2.296,.031,.022,steel,'metal')
      for(let j=0;j<6;j++){
        const q=-.986+.143*j,len=.492-j*.043,R=.058-.004*j
        k.mesh(new T.TorusGeometry(R*.69,.014,4,9),q,1.843,.194,mid,'metal')
        box(q,1.843-len*.5,.194,.031,len-.024,.015,mid,'metal')
        box(q,1.843-len,.194,R*1.26,.029,.022,mid,'metal')
        for(let t of [-1,1])box(q+R*.57*t,1.826-len,.194,.021,R*.82,.023,mid,'metal')
        cyl(q,1.843+R*.42,.177,.01,.086,bronze,'metal',5,H)
      }
      for(let i=0;i<3;i++){
        const q=.103+i*.391
        rod([q,1.803,.204],[q,1.282,.204],.022,ash,'timber')
        box(q,1.764,.204,.234-.026*i,.086,.072,steel,'metal')
        cyl(q,1.352,.204,.029,.214,i===0?black:red,'metal')
        for(let t of [-1,1])cyl(q+.057*t,1.705,.192,.01,.085,bronze,'metal',5,H)
      }
      box(0,2.124,.234,2.47,.067,.339,ash,'wood')
      box(0,2.071,.309,1.87,.045,.049,white,lit)
      powered(.246,1.898,.573,3.07,3.535)
    })
  }
  function drawers(x,z,h,color,access=false){
    const rows=Math.round(h/.107)
    if(access){
      box(x,h*.5,z-.23,.856,h,.016,black,'metal')
      for(const s of [-1,1])box(x+s*.423,h*.5,z,.01,h,.47,black,'metal')
    }else box(x,h*.5,z,.856,h,.477,black,'metal')
    for(let j=0;j<rows;j++){
      const y=h*(j+.5)/rows
      if(access&&j===rows-1){
        toolDrawer(k,x,y,z,color)
        continue
      }
      box(x,y,z+.034,.841,h/rows-.006,.463,color,'metal')
      box(x,y+.019,z+.283,.61,.019,.043,mid,'metal')
    }
  }
  function benchTools(){
    // The screw and sliding jaw of the small vise project over the
    // front rail of the joiner's bench, clear of the aisle.
    at(5.96,.85,-7.466,0,()=>{
      shadow(0,0,0,.474,.37,.64)
      cyl(0,.023,0,.13,.046,steel,'metal',12)
      cyl(0,.061,0,.114,.036,red,'metal',12,0,0,0,.08)
      box(0,.127,.015,.129,.101,.235,red,'metal')
      box(0,.139,.126,.089,.074,.25,mid,'metal')
      for(let i=0;i<2;i++){
        const z=.017+i*.139
        box(0,.192,z,.186,.123,.071,red,'metal')
        box(0,.239,z+(i?-.037:.037),.196,.049,.014,mid,'metal')
        box(0,.256,z,.184,.009,.06,steel,'metal')
      }
      cyl(0,.132,.239,.037,.085,steel,'metal',8,H)
      const pin=[-.049,.017,.259],cap=[.072,.301,.259]
      rod(pin,cap,.009,ash,'metal')
      for(const p of [pin,cap])cyl(...p,.018,.031,bronze,'metal',6,0,0,-.403)
    })
    // Rewinding line, copper leads, and a few spares beside the winch.
    at(4.401,.85,-8.111,.27,()=>{
      shadow(0,0,0,.36,.31)
      cyl(0,.098,0,.087,.174,0xad562c,'metal',12)
      for(let h of [.008,.187])cyl(0,h,0,.103,.016,mid,'wood',10)
      cyl(0,.196,0,.036,.004,black,'metal',10)
      for(let i=0;i<4;i++)cyl(0,.03+.035*i,0,.089,.006,bronze,'metal',9)
      rod([.081,.075,0],[.139,.005,.076],.004,bronze,'metal')
      rod([.139,.005,.076],[.303,.005,.092],.004,bronze,'metal')
    })
    for(let i=0;i<3;i++){
      const x=4.91+i*.101,z=-8.126+.036*cos(i*8)
      shadow(x,.85,z,.122,.12)
      k.mesh(new T.TorusGeometry(.037,.009,4,10),x,.862,z,i===2?bronze:mid,'metal',H)
    }
    at(6.283,.923,-11.796,0,()=>{
      shadow(0,0,0,.7,.351,.55)
      box(0,.061,0,.418,.122,.14,mid,'wood')
      for(let i=0;i<6;i++){
        const x=.064*(i-2.5),h=.165+.025*cos(i*3)
        cyl(x,h,0,.008,.103,mid,'metal',5)
        cyl(x,h+.098,0,.022,.125,i%3?red:teal,'metal',7)
        cyl(x,h+.046,0,.025,.012,bronze,'metal',7)
      }
    })
    // Spare belts hang on two pegs just left of the pump.
    for(let i=0;i<2;i++){
      const x=4.015+.248*i
      cyl(x,1.904,-12.216,.015,.211,bronze,'metal',6,H)
      const belt=new T.TorusGeometry(.095,.009,4,16)
      belt.scale(1,1.93,1)
      k.mesh(belt,x,1.746,-12.138,i?black:0xad5734,'metal')
    }
    watch(3.962,.85,-7.543,-.179,true)
    log(3.356,.85,-7.511,-.191)
    notices(1.397,1.538,-10.628,H)
    mat(4.33,-6.599,3.196,1.448,teal)
  }
  function bicycle(x,z,yaw){
    at(x,0,z,yaw,()=>{
      shadow(0,0,0,1.95,.55,.51)
      wall(0,.522,0,1.782,1.044,.424)
      for(const t of [-1,1]){
        const q=t*.539
        k.mesh(new T.TorusGeometry(.311,.026,6,22),q,.337,0,black,'metal')
        k.mesh(new T.TorusGeometry(.284,.009,4,22),q,.337,0,mid,'metal')
        cyl(q,.337,0,.028,.126,mid,'metal',7,H)
        for(let j=0;j<14;j++){
          const a=j*PI/7
          rod([q,.337,.034*(j%2?1:-1)],[q+.284*cos(a),.337+.284*sin(a),0],.0028,mid,'metal',3)
        }
        rod([-.539,.337,t*.056],[-.115,.288,t*.054],.01,red,'metal')
        rod([-.539,.337,t*.056],[-.214,.76,0],.009,red,'metal')
        rod([.539,.337,t*.053],[.405,.688,0],.015,steel,'metal')
      }
      rod([-.115,.288,0],[-.248,.851,0],.018,red,'metal')
      rod([-.115,.288,0],[.405,.688,0],.02,red,'metal')
      rod([-.214,.754,0],[.386,.764,0],.017,red,'metal')
      rod([.405,.688,0],[.34,.975,0],.016,mid,'metal')
      rod([.34,.975,-.284],[.34,.975,.284],.014,black,'metal')
      cushion(-.26,.862,0,.236,.077,.154,black)
      cyl(-.115,.288,.069,.092,.019,steel,'metal',12,H)
      for(let t of [-1,1]){
        rod([-.115,.288,.093*t],[-.189,.15,.093*t],.011,mid,'metal')
        box(-.189,.15,.134*t,.069,.026,.094,black,'metal')
      }
      rod([-.127,.288,.026],[-.254,.008,-.192],.012,black,'metal')
    })
  }
  // Pier 36 refill cans. The handle is open so both reinforcing ribs and
  // the irregular gap under the grip survive at standing eye height.
  function waterTote(x,y,z,yaw,tint){
    k.serving('water',()=>at(x,y,z,yaw,()=>{
      shadow(0,0,0,.447,.361,.68)
      box(0,.168,0,.319,.336,.217,tint,'metal')
      box(0,.333,0,.31,.018,.202,tint,'metal')
      for(const a of [.023,.299])box(0,a,0,.326,.017,.229,tint,'metal')
      for(const sign of [-1,1]){
        k.beam([-.132,.163-.111*sign,.109],[.132,.163+.111*sign,.109],.017,.009,tint,'metal')
        box(.146*sign,.171,.109,.009,.263,.008,mid,'metal')
      }
      rod([-.051,.344,0],[-.03,.407,0],.016,tint,'metal')
      rod([-.03,.407,0],[.112,.407,0],.016,tint,'metal')
      rod([.112,.407,0],[.135,.344,0],.016,tint,'metal')
      k.mesh(turned([[40,342,black],[40,362,steel],[45,364,red],
        [45,382,0xb55838],[41,386,0x7c3324],[0,385,0x893a29]],10),-.106,0,0,white,'metal')
      box(0,.162,.119,.174,.067,.008,0x33565f,'metal')
      print(5,0,.162,.124,.167,.056)
      for(const s of [-1,1])plane(s*.095,.236,.11,.045,.009,ivory,'metal',0,0,-s*.61)
    }),'Water reserve')
  }
  function storeRack(x,z,yaw,rows,waterRow=-1){
    at(x,0,z,yaw,()=>{
      const h=.142+(rows-1)*.53
      shadow(0,0,0,2.656,.935,.61)
      wall(0,(h+.44)/2,0,2.274,h+.44,.671)
      for(let s of [-1,1])for(let a of [-1,1])box(s*1.095,h*.5+.093,a*.289,.052,h+.186,.064,steel,'metal')
      for(let j=0;j<rows;j++){
        const y=.142+j*.53
        box(0,y-.026,0,2.17,.052,.601,ash,'wood')
        for(let i of [-1,1]){
          // Preserve the layout seed for the remaining bays.
          const rolls=n()<.27
          const cargo=rolls?null:[.283+n()*.136,choose([teal,0x84603e,0x6c7153,mid]),choose([4,5,6,-1])]
          if(j===waterRow&&i===-1){
            waterTote(-.793,y,.048,.102,0x527b83)
            waterTote(-.396,y,-.016,-.164,0xd5c597)
            box(-.545,y+.073,.284,1.077,.088,.02,0x9f7553,'wood')
            print(5,-.526,y+.074,.296,.286,.087)
          }else if(rolls){
            for(let t=0;t<3;t++)roll(i*.518,y+(t===2?.196:0),t===2?0:t===0?-.119:.119,.81,t===2?ivory:teal)
          }else if(cargo[2]===-1||cargo[2]===4){
            // Folded relief cartons in place of the unmarked metal cases.
            // The original footprint is clear of the shelving uprights.
            const h=cargo[0],x=i*.518
            box(x,y+h/2,0,.89,h,.492,0xc69a67,'cloth')
            box(x,y+h*.23,.247,.888,h*.42,.004,0xab8156,'cloth')
            plane(x,y+h+.001,0,.887,.003,steel,'cloth',-H)
            for(const end of [-1,1]){
              const u=x+end*.293
              plane(u,y+h+.002,0,.067,.492,0x987043,'cloth',-H)
              plane(u,y+h-.038,.248,.067,.077,0x987043,'cloth')
              plane(u,y+h-.071,.249,.066,.003,0x553f2c,'cloth')
            }
            print(cargo[2]===4?4:7,x,y+h*.54,.252,.382,.109)
            print(46+j,x+.357,y+.074,.252,.105,.049,0,0,.067)
          }else trunk(i*.518,0,y,.894,.498,...cargo)
        }
      }
    })
  }

  at(0,9.55,0,0,()=>{
    k.stage('Refuge workshop',26)
    screen(4.722,-12.396,6.94,2.934)
    screen(1.32,-10.293,4.07,2.72,H,teal)
    table(4.322,-11.864,5.212,.81,.923)
    placard(2,4.619,2.51,-12.296,2.63)
    tools(5.61,-12.396)
    box(2.931,1.615,-12.293,1.841,.848,.072,mid,'wood')
    print(9,2.931,1.615,-12.255,1.776,.774)
    paper(2.865,.923,-11.78,9,-.126)
    lamp(1.968,.923,-11.84)
    for(let x of [2.359,3.225,6.282])drawers(x,-11.791,.762,x<3?teal:red,x===6.282)
    pump(5.152,.923,-11.786)
    trunk(4.135,-11.916,.923,.776,.399,.267,0x794438,6)
    for(let j=0;j<3;j++)cylinder(7.27+.368*j,-11.71+.081*j,j===0?red:0x858d88)
    stool(3.375,-10.874,PI)
    mat(5.916,-10.328,2.599,1.307,red)
    // The centre bench lines up with the motor schematic on the wall.
    table(4.533,-7.842,3.916,1.065,.85)
    // A heavily creased chart lies between the bench lamp, spare parts
    // and thermos. Keep folded edges above the plank seams.
    at(3.594,.85,-8.03,.068,()=>{
      shadow(0,.002,0,1.42,.812,.46)
      const sheet=new T.PlaneGeometry(1.122,.56,16,8)
      const p=sheet.attributes.position,ink=new Float32Array(p.count*3)
      for(let i=0;i<p.count;i++){
        const j=i%17,t=Math.floor(i/17)
        const lift=.007*(1+cos(PI*j/2))+.003*(1+cos(PI*t/2))
        p.setZ(i,.001+lift+.019*Math.exp(-.85*(j+8-t)))
        const shade=(j%4===2?.78:1)*(t%4===2?.86:1)
        ink.set([shade,shade,shade],i*3)
      }
      sheet.setAttribute('color',new T.BufferAttribute(ink,3))
      sheet.computeVertexNormals()
      print(42,0,0,0,1,1,0,-H,0,white,sheet)
    })
    paper(3.025,.85,-7.526,8,-.137)
    lamp(2.812,.85,-8.035)
    trunk(5.81,-8.003,.85,.963,.58,.419,0x966433,5)
    roll(4.61,.85,-7.633,.7,0x94836d)
    benchTools()
    trunk(4.572,-7.625,0,1.085,.317,.499,teal,6)
    cabinet(7.92,-8.77,-H,5,mid,1)
    storeRack(-3.591,-12.106,0,4,2)
    cabinet(-1.234,-12.106,0,4)
    storeRack(-4.142,-9.972,H,3)
    cylinder(-3.513,-8.236,red)
    cylinder(-3.028,-8.354,mid)
    table(-1.683,-7.938,1.594,.745,.838)
    lamp(-2.195,.838,-8.053)
    trunk(-1.477,-7.93,.838,.88,.478,.366,teal,6)
    screen(-5.386,-4.806,5.147,1.991)
    bicycle(-6.842,-4.462,.04)
    bicycle(-4.886,-4.333,-.128)
    cabinet(-3.416,-4.422,0,2)
    table(-5.658,-1.235,3.63,.827,.832)
    trunk(-6.67,-1.218,.832,.817,.55,.289,red,6)
    paper(-5.73,.832,-1.295,9,-.176)
    lamp(-4.297,.832,-1.298)
    flashlight(-4.979,.832,-1.264,PI-.32)
    stool(-5.242,-2.204,-.13)
    backpack(-3.322,-1.153,0x616e55,-.526)
    for(let i=0;i<2;i++){
      storeRack(3.186+i*2.482,-4.507,0,3+i,i?-1:1)
      at(3.186+i*2.482,0,-1.294,PI,()=>{
        trunk(0,0,0,1.724,.81,.606,i?teal:mid,5)
        wall(0,.303,0,1.74,.606,.82)
        roll(.354,.61,0,.89,ash)
        if(i)trunk(-.516,0,.61,.652,.556,.389,0x784b3f,6)
      })
    }
    cabinet(7.715,-2.447,-H,5,teal)
  })


  function books(x,y,z,count){
    for(let j=0;j<count;j++){
      const w=.191+n()*.068,h=.025+n()*.029,d=.145+n()*.042
      box(x,y+h/2,z,w,h,d,choose([teal,red,mid,steel]),'cloth')
      box(x,y+h/2,z+.006,w-.006,h*.742,d-.005,ivory,'plain')
      y+=h
    }
  }
  function journal(x,y,z,angle){
    at(x,y,z,angle,()=>{
      box(0,.01,0,.337,.02,.214,teal,'cloth')
      for(let s of [-1,1]){
        box(.081*s,.031,0,.16,.034,.203,ivory,'plain',0,0,-s*.043)
        for(let j=0;j<10;j++){
          const w=.067+n()*.058
          box(.081*s,.049,0.015*j-.078,w,.002,.002,mid,'plain',0,0,-s*.043)
        }
      }
      rod([.195,.006,-.088],[.24,.006,.075],.006,gold,'wood',6)
      r.use(0,.07,0,'Read journal',()=> 'Sept 4 — The first ferry arrived at dawn. Everyone made it.',1.68,'switch')
    })
  }
  function bookcase(x,z,yaw,shelves=4){
    const h=.115+.339*shelves
    at(x,0,z,yaw,()=>{
      shadow(0,0,0,1.911,.661)
      wall(0,h/2,0,1.455,h,.373)
      for(let s of [-1,1])box(s*.701,h*.5,0,.053,h,.347,ash,'wood')
      box(0,h*.5,-.146,1.404,h,.042,mid,'wood')
      box(0,h-.016,0,1.505,.063,.379,ash,'wood')
      for(let i=0;i<shelves;i++){
        const y=.086+.339*i
        box(0,y-.018,0,1.383,.036,.335,ash,'wood')
        let a=-.667
        const limit=n()>.65?.625:.342
        if(i===0&&shelves>=4){
          trunk(0,0,y,1.125,.298,.26,0x684431,5)
          continue
        }
        while(a<limit-.046){
          const w=.021+n()*.035,h=.164+n()*.125,d=.137+.071*n()
          const f=.112+n()*.032
          box(a+w*.5,y+h*.5,f-d*.5,w-.001,h,d,choose([mid,0x63412e,0x847554,teal,0x996743]),'cloth')
          print(10+Math.floor(n()*32),a+w*.5,y+h*.5,f+.001,w-.001,h)
          a+=w
        }
        if(limit<.56)books(.507,y,.046,3+Math.floor(n()*3))
      }
    })
  }
  function checkers(x,y,z){
    at(x,y,z,.083,()=>{
      box(0,.016,0,.588,.032,.588,0x915432,'wood')
      for(let j=0;j<8;j++)for(let i=j%2;i<8;i+=2)plane(.067*(i-3.5),.033,.067*(j-3.5),.067,.067,ivory,'plain',-H)
      for(const [i,j,s] of [[1,0],[2,1],[6,1],[3,2],[4,3],[1,4],[7,2],[0,7,1],[0,5,1],[6,7,1],[4,5,1],[5,6,1],[3,4,1],[1,6,1],[6,3,1]]){
        cyl(.067*(i-3.5),.04,.067*(j-3.5),.028,.016,s?black:red,'metal',9)
      }
      for(let j=0;j<2;j++)for(let i=0;i<4;i++)cyl(.333*(j?1:-1),.008+.016*i,0,.028,.016,j?red:black,'metal',8)
    })
  }
  at(0,13.5,0,0,()=>{
    k.stage('Refuge library',26)
    // Three private nooks. Leave a continuous clear route past the
    // stairwell, through the reading room and between the screens.
    for(let x of [-.952,3.587])screen(x,-10.232,4.53,2.634,H,x>0?ash:0x72928b)
    bunk(-2.953,-11.606,0,0xb96248,false,false)
    table(-1.562,-11.608,.587,.584,.584)
    lamp(-1.544,.584,-11.623)
    cabinet(-4.208,-8.507,H,3)
    mat(-2.536,-9.027,1.899,2.474,teal)
    backpack(-1.377,-8.438,0x62674b,-.633)
    bunk(1.276,-11.753,0,0xd7bd8b,false,false)
    table(-.31,-11.712,.841,.642,.676)
    leafPot(-.371,.676,-11.689)
    cabinet(2.967,-10.477,-H,3)
    table(.116,-8.546,1.696,.705,.765)
    paper(.258,.765,-8.52,8,-.342)
    lamp(-.551,.765,-8.578)
    watch(.691,.765,-8.56,.183,true)
    log(-.204,.765,-8.611,-.19)
    notices(-.875,1.643,-10.292,H)
    mat(1.441,-9.936,2.116,2.106,red)
    stool(.278,-9.259)
    drapePanel()
    function drapePanel(){
      rod([-.938,2.509,-8.007],[3.611,2.509,-8.007],.022,bronze,'metal')
      drape(-.109,-8.007,1.572,2.314,2.447,0x8d725b)
      drape(3.029,-8.007,.867,2.25,2.447,0x977963)
    }
    bunk(7.465,-10.661,-H,0x687c7e)
    cabinet(4.844,-12.16,0,3,0x706d5c)
    trunk(4.823,-12.16,1.993,.93,.409,.419,teal,4)
    mat(5.648,-10.216,1.816,2.641,red)
    table(7.491,-9.038,.749,.816,.673)
    lamp(7.481,.673,-9.152)
    flashlight(7.731,.673,-8.939,-.424)
    books(7.347,.673,-8.816,4)
    backpack(7.561,-8.148,0x957656,-.485)
    // Community library and riverside reading room.
    screen(-5.012,-4.804,5.474,2.819)
    placard(3,-4.993,2.352,-4.707,2.488)
    for(let j=0;j<3;j++)bookcase(-6.599+j*1.606,-4.502,0,5)
    leafPot(-6.622,1.826,-4.479)
    books(-3.299,1.826,-4.463,4)
    table(-4.684,-1.847,3.413,1.019,.782)
    lamp(-5.398,.782,-1.817,3.87)
    lamp(-3.259,.782,-1.86)
    books(-6.074,.782,-1.886,6)
    journal(-4.512,.782,-1.591,-.112)
    paper(-4.087,.782,-2.127,8,PI-.154)
    stool(-4.617,-.918,PI)
    stool(-4.031,-2.839,0)
    cabinet(-7.858,-1.776,H,4,0x697575)
    table(4.621,-2.879,2.247,1.127,.76)
    checkers(4.759,.76,-2.861)
    books(5.494,.76,-2.951,3)
    lamp(3.879,.76,-2.812)
    stool(4.699,-1.931,PI)
    stool(4.992,-3.867,0)
    bookcase(7.93,-3.756,-H,3)
    bookcase(7.93,-2.231,-H,3)
    trunk(2.267,-1.129,0,1.473,.738,.455,mid,5)
    wall(2.267,.2275,-1.129,1.506,.455,.749)
    leafPot(2.626,.455,-1.081)
    roll(1.954,.455,-1.129,.577,ivory)
  })
}
