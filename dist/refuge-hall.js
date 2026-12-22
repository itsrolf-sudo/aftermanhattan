import * as T from 'three'
import {slip} from './flat-textiles.js'
import {food} from './food.js'
import {soup} from './camp.js'
import {canteen,messKit,turned} from './handling.js'

const {sin,cos,abs,PI}=Math,H=PI/2,white=0xffffff
const brass=0xc99752,cast=0x292421,steel=0xb7b1a8,oak=0xb68963,ivory=0xe4d4b1,ink=0x243633
const both=[-1,1]

// The denser wool and goat hide patterns are baked offline. They share
// the same texture manager as the streets and need no per-room CPU baking.
function textiles(k){
  const loader=k.loader
  function load(name,colour=true){
    const map=loader.load('assets/hall-'+name+'.webp')
    map.anisotropy=4
    if(colour)map.colorSpace=T.SRGBColorSpace
    return map
  }
  const rug=k.mats.pile
  const hide=new T.MeshStandardMaterial({map:load('saddle'),roughness:.51,
    normalMap:load('saddle-n',false),normalScale:new T.Vector2(.45,.45),
    roughnessMap:k.mats.metal.roughnessMap})
  hide.defines.TT_HIDE=1
  return {rug,hide}
}
// Kitchen labels, stores stencil, station bulletins and books share a sheet.
function printing(k){
  const sheet=k.canvas(1024,512,c=>{
    c.fillStyle='#cdba87';c.fillRect(0,0,1024,512)
    // Work in individual lithographic panels. Each can has an illustrated
    // trade mark and its own imprint rather than a tinted copy of one label.
    c.save();c.scale(800/1024,1)
    const swatches=['#9f3725','#405c3e','#214554','#884f2a','#304347','#9b7338','#6f3022','#674636']
    const words=['TOMATOES','GARDEN PEAS','SEA SALT','PINTO BEANS','OLIVE OIL','OATS','SARDINES','DRY CIDER']
    const names=['ESSEX','DEWITT','CAPE MAY','DELANCEY','FILIPPO','HARVEST','HUDSON','CATSKILL']
    const cream='#f1dca8',dark='#352c20'
    for(let i=0;i<8;i++){
      const tint=swatches[i],base=i%3===1?cream:tint,ink=base===tint?cream:tint
      c.save();c.translate(i%4*256,(i>>2)*128)
      const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
      const oval=(x,y,w,h,turn,color)=>{
        c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,turn,0,2*PI);c.fill()
      }
      rect(0,0,256,128,base)
      c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(6,5,244,118)
      c.textAlign='center'
      if(i===2||i===6){
        for(let j=0;j<3;j++)rect(7,94+j*4,242,1,ink)
        oval(128,36,36,17,0,cream)
        oval(127,36,19,7,-.07,'#45727a')
        oval(140,35,2,2,0,dark)
        for(const sign of both)oval(105,36+sign*3,8,3,.52*sign,tint)
      }else{
        oval(128,37,34,19,0,ink)
        oval(128,37,31,17,0,base===tint?'#b79b4f':cream)
        if(i===5){
          for(let j=0;j<4;j++)for(let a of both)oval(113+9*j,39-j*2,4,9,.741*a,'#6d4420')
        }else{
          for(let j=0;j<3;j++){
            const col=['#a72212','#668333','', '#88401d','#44582c','','','#be491d'][i]
            const x=114+j*14,y=39+(j%2)*3
            oval(x,y,8.6,i===1?7:10,j-.77,dark)
            oval(x,y-2,8.2,i===1?7:10,j-.77,col)
            oval(x-2,y-6,3,1.5,-.6,'#ead380')
          }
          oval(119,27,10,3,.32,'#384520')
          oval(136,26,10,3,-.35,'#385931')
        }
      }
      c.font='bold 19px serif';c.fillStyle=ink;c.fillText(names[i],128,21,140)
      c.font=i%2?'bold 34px sans-serif':'bold 39px serif';c.fillText(words[i],128,88,219)
      c.font='bold 12px monospace';c.fillText(i===4||i===7?'PRESSED  •  500 mL':i===6?'NET WT  120 g':'NET WT  14 oz  /  397 g',128,116)
      for(const a of [17,180]){
        c.fillStyle=ink;c.font='bold 10px serif';c.fillText(a<100?'EST. 1938':'N.Y.C.',a+27,43)
        rect(a,30,54,1,ink);rect(a,49,54,1,ink)
      }
      // Edge wear and creases run by the rolled seam of the label.
      for(let j=0;j<59;j++){
        const x=13+232*(.5+.5*sin(j*93.41+i))
        rect(x,j%2?126-j%7:2+j%9,.75+j%6,1+j%3,j%3?'#21120a70':'#faf0bb88')
      }
      c.restore()
    }
    c.save();c.translate(0,256);c.scale(1,.75);c.translate(0,-256)
    c.textAlign='left'
    c.fillStyle='#252822';c.fillRect(0,256,512,256)
    c.fillStyle='#d4c69f';c.font='bold 60px monospace';c.fillText('NYC  •  B-14',31,332)
    c.font='bold 39px monospace';c.fillText('SHELTER    UNIT',32,395,448)
    c.font='24px monospace';c.fillText('EAST RIVER   /   ORCHARD',33,458)
    c.fillStyle='#e7d8ae';c.fillRect(512,256,512,256)
    c.fillStyle='#9a7956'
    for(let j=0;j<4;j++)c.fillRect(530,362+j*40,475,1)
    c.fillStyle='#5e2a1d';c.font='bold 49px serif';c.fillText('Kitchen  rota',536,319)
    c.fillStyle='#334d46';c.font='bold 16px monospace';c.fillText('PIER 36',902,299)
    c.fillText('OCT 14',902,320)
    c.font='italic 27px serif'
    ;['6am    Boil water, start bread','Noon   Roof crew eats first','5pm    Soup for twenty','             Save a bowl for Kit'].forEach((line,i)=>c.fillText(line,536,357+i*40))
    c.restore()
    c.restore()
    // One folded route card on the trunk and two transfers. Repack the
    // old 1024×512 plate rather than requesting another texture or draw.
    c.save();c.scale(1,.75)
    c.textAlign='center'
    c.fillStyle='#e8d9ae';c.fillRect(800,0,224,328)
    c.fillStyle='#224442';c.fillRect(805,5,214,50)
    c.fillStyle=cream;c.font='bold 25px serif';c.fillText('PIER 36',912,31)
    c.font='bold 12px monospace';c.fillText('ORCHARD   /   FOOT ROUTE',912,46)
    c.save();c.beginPath();c.rect(808,62,207,198);c.clip()
    c.translate(911,158);c.rotate(-.44)
    c.fillStyle='#ae936c'
    for(let j=-4;j<5;j++)for(let i=-7;i<8;i++){
      c.fillStyle=(i-j)%4?'#bea780':'#a99674';c.fillRect(j*39,i*21,34,16)
    }
    c.fillStyle='#538283';c.fillRect(-177,81,363,119)
    for(let i=-4;i<=4;i++)c.fillRect(i*37,70,7,28)
    c.fillStyle='#8a2e1b'
    c.fillRect(-44,-89,5,111);c.fillRect(-44,16,84,5);c.fillRect(35,19,5,76)
    for(const [x,y] of [[-42,-86],[-42,19],[37,19],[37,93]]){
      c.beginPath();c.arc(x,y,6,0,PI*2);c.fill()
      c.fillStyle=cream;c.beginPath();c.arc(x,y,3,0,PI*2);c.fill();c.fillStyle='#8a2e1b'
    }
    c.font='bold 12px sans-serif';c.fillText('CANAL',-8,11)
    c.fillText('B-14',-12,-78);c.fillStyle='#2d3734';c.fillText('SOUTH ST',20,60)
    c.restore()
    c.fillStyle='#773926';c.font='italic 19px serif';c.fillText('Meet Luz by the tanks',912,285,194)
    c.font='bold 12px monospace';c.fillText('OCT 14    •    SIX PM',912,312)
    c.fillStyle='#7a3928';c.fillRect(800,328,224,120)
    c.fillStyle=cream;c.fillRect(806,333,212,110)
    c.fillStyle='#263b40';c.font='bold 22px serif';c.fillText('EAST RIVER',912,367)
    c.font='bold 12px monospace';c.fillText('NORTHBOUND   •   01',912,387)
    c.fillStyle='#8f412b';c.fillRect(814,396,194,37)
    c.fillStyle=cream;c.font='bold 17px monospace';c.fillText('FERRY   /   0327',912,421)
    c.restore()
    // Clothbound field guide and a cyanotype of the ferry landing.
    // Repack the lower corner beneath the tickets on this same plate.
    c.fillStyle='#472c1d';c.fillRect(800,336,91,112)
    c.lineWidth=1;c.strokeStyle='#b48b54';c.strokeRect(806,341,80,101)
    c.strokeRect(808,343,76,97)
    c.textAlign='center';c.fillStyle='#f1c888'
    c.font='bold 10px serif';c.fillText('SEED SAVING',846,361,70)
    c.font='7px serif';c.fillText('THE ROOF GARDEN',846,430)
    c.fillRect(845,372,1,43)
    for(let j=0;j<5;j++)for(const s of both){
      c.beginPath();c.ellipse(846+s*(10-j),407-j*8,13-j,2.6,-s*.55,0,2*PI);c.fill()
    }
    c.fillStyle='#ded4b6';c.fillRect(891,336,133,112)
    const sky=c.createLinearGradient(0,341,0,423)
    sky.addColorStop(0,'#335667');sky.addColorStop(.61,'#f8dca6');sky.addColorStop(1,'#628785')
    c.fillStyle=sky;c.fillRect(896,341,123,82)
    for(let j=0;j<21;j++){
      const x=896+j*5.8,h=11+8*sin(37*j)+14*cos(48*j)**4
      c.fillStyle='#324749';c.fillRect(x,392-h,5.8,h)
      c.fillStyle='#50615c72';c.fillRect(x,392,5.5,h*.63)
      for(let n=0;n<4;n++)if(h>6*n+3)c.fillRect(x+2,390-6*n,2,1)
    }
    for(let j=0;j<43;j++){
      c.fillStyle=j%2?'#eed19f94':'#3356567d'
      c.fillRect(899+(j*71)%109,394+(j*47)%28,3+j%7,1)
    }
    c.fillStyle='#213638';c.fillRect(921,401,55,4);c.fillRect(933,392,29,9);c.fillRect(946,385,4,8)
    for(let i=0;i<6;i++) {c.fillStyle='#d6bc85';c.fillRect(935+i*4,394,2,3)}
    c.font='italic 12px serif';c.fillStyle='#393025';c.fillText('First ferry   •   Sept 4',957,439,118)
    const titles=['THE EAST RIVER','THE BOROUGHS','WILD HERBS','SEED SAVING','ORCHARD STREET','FIELD NOTES','THE NIGHT FERRY','TIDE TABLES']
    for(let i=0;i<8;i++){
      const x=256*(i%4),y=448+32*(i>>2)
      c.fillStyle=swatches[(3+i)%8];c.fillRect(x,y,256,32)
      c.fillStyle='#e1c08a';c.font='bold 21px serif';c.fillText(titles[i],x+128,y+23,194)
      for(let p of [11,16,239,244])c.fillRect(x+p,y+2,2,28)
    }
  },{roughness:.75})
  return (i,x,y,z,w,h,rz=0,radius=0)=>{
    const paper=i===18||i===19
    const g=new T.PlaneGeometry(w,h,paper?4:radius&&i>=8?6:radius?4:1,paper?6:1)
    const uv=g.attributes.uv,p=g.attributes.position
    const X=i<8?(i%4)*.25:i<10?(i-8)*.5:(i-10)%4*.25
    const Y=i<8?(i>>2)*.25:i<10?.5:.875+((i-10)>>2)*.0625
    const W=i===8||i===9?.5:.25,D=i<8?.25:i<10?.375:.0625
    for(let j=0;j<uv.count;j++){
      if(radius){
        const a=p.getX(j)/radius
        p.setXYZ(j,sin(a)*radius,p.getY(j),cos(a)*radius)
      }
      const u=uv.getX(j),v=uv.getY(j)
      if(paper){
        const fold=i===18?.004*(1-abs(2*u-1))+.003*sin(PI*3*v)**2:.0005
        p.setZ(j,fold+.007*u**9*v**3)
        uv.setXY(j,(802+220*u)/1024,1-(i===18?244-242*v:334-86*v)/512)
      }else if(i>=20){
        uv.setXY(j,(i===20?802+87*u:893+129*u)/1024,1-(446-108*v)/512)
      }else uv.setXY(j,(X+.003+u*(W-.006))*(i<10?800/1024:1),1-Y-.003-(1-v)*(D-.006))
    }
    if(radius||paper)g.computeVertexNormals()
    k.mesh(g,x,y,z,white,sheet,paper||i===20?-H:0,0,rz)
  }
}

// A small bank of independently rising plumes, rendered in the stove
// opening. Use one double-sided draw for the grate, flames and flying ash.
function combustion(k,light,lit){
  const g=new T.PlaneGeometry(.573,.495)
  const time={value:0}
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{clock:time},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float clock;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
      float noise(vec2 p){
        vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),
          mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
      }
      void main(){
        vec2 flow=v*vec2(7.,4.)-vec2(0.,clock*3.8);
        // Convective distortion inside the stove opening, without a second
        // scene grab. The charred log silhouettes ripple in the hot air.
        float distortion=noise(flow+noise(flow*2.1)*.91)-.5;
        float x=v.x+distortion*(.07+v.y*.34);
        float density=.0;
        for(int i=0;i<5;i++){
          float j=float(i),t=clock*(3.6+.213*j)+j*2.41;
          float dx=(x-.163-j*.17-.034*sin(2.*t-v.y*11.));
          float reach=.49+.21*sin(t)+.15*cos(1.9*t);
          density=max(density,1.-length(vec2(dx/.156,v.y/reach))+.32*distortion);
        }
        float gas=smoothstep(.01,.23,density);
        float split=abs(v.y-.196+.22*(v.x-.51)+.012*distortion);
        float wood=(1.-smoothstep(.056,.077,split))*smoothstep(.02,.31,v.x)*(1.-smoothstep(.83,.93,v.x));
        float crack=pow(max(0.,sin(79.*v.x+noise(v*vec2(4.,29.))*7.)),7.);
        float coals=(1.-smoothstep(.02,.22,v.y))*(.5+noise(4.*flow));
        float edge=smoothstep(0.,.096,min(v.x,1.-v.x))*smoothstep(0.,.08,1.-v.y);
        vec3 c=vec3(2.7,.295,.035)*gas+vec3(9.,3.4,.175)*max(0.,density-.14)*2.;
        c+=vec3(1.9,.185,.017)*coals;
        vec2 p=vec2(v.x*17.+.4*sin(clock*3.+v.y*6.),v.y*8.-clock*5.);
        p.x+=.32*distortion;
        float spark=step(.917,hash(floor(p)))*(1.-smoothstep(.03,.13,length(fract(p)-.5)));
        float smoke=smoothstep(.31,.8,v.y)*(.45+.55*distortion)*(1.-v.y);
        vec3 ember=vec3(.127,.021,.005)+vec3(2.91,.36,.019)*(crack+.24)*(.52+distortion+.6*gas);
        c=mix(c,ember,wood);
        c+=vec3(5.,1.14,.16)*spark+smoke*vec3(.86,.72,.56);
        gl_FragColor=vec4(c,edge*clamp(gas+smoke+coals+spark+wood,0.,1.));
      }`
  })
  const flame=new T.Mesh(g,m)
  flame.position.copy(k.world(0,.73,.209));flame.rotation.y=k.yaw()
  flame.name='Orchard House flame bed'
  k.scene.add(flame)
  k.tick((t,dt,wind,feet)=>{
    flame.visible=lit()
    time.value=t
    light.intensity=8.7+.83*sin(14.15*t)+.51*cos(19.34*t)+.41*sin(7.4*t)
  })
}


export function refugeHall(k,r){
  const {box,rod,beam,mesh,at,cyl,ball,shadow,plane,wall}=k
  let seed=84175
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {rug,hide}=textiles(k),print=printing(k)
  const time={value:0},heat={value:0}
  let lamp,table
  k.tick(t=>{
    time.value=t;heat.value=Number(r.cooker)
    lamp.intensity=1.17+.036*sin(9.3*t)+.044*cos(17.2*t)
    table.intensity=1.58+.083*sin(11.1*t)+.026*cos(15.9*t)
  })
  // The wick stays planted. The hotter blue base and narrower yellow tip
  // bend by different amounts, with a different phase at each candle.
  const wick=new T.ShaderMaterial({
    uniforms:{clock:time},transparent:true,depthWrite:false,
    vertexShader:`uniform float clock;varying vec2 wax;
      void main(){
        float sway=sin(clock*7.1+position.x*8.)+.36*cos(clock*12.7+position.z*15.);
        wax=vec2(uv.y,sway);
        vec3 p=position;
        p.xy+=vec2(.0051,.0033)*sway*uv.y*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 wax;
      void main(){
        vec3 flame=mix(vec3(.14,.24,.72),vec3(5.8,2.1,.21),smoothstep(.03,.31,wax.x));
        gl_FragColor=vec4(flame*(1.+.128*wax.y),.95);
      }`
  })
  // Steam from soup and coffee shares one camera-facing draw across the
  // tables. The cooker's plumes follow its switch, the mugs are separate.
  const vapour=new T.ShaderMaterial({
    uniforms:{clock:time,heat},transparent:true,depthWrite:false,
    vertexShader:`uniform float clock,heat;varying vec3 q;varying float strength;
      void main(){
        q=vec3(uv,clock*1.41+position.z+2.1*position.x);
        strength=(color.b>.5?heat:1.)*color.g;
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.x+=(uv.x-.5)*color.r;
        p.y+=uv.y*color.g;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 q;varying float strength;
      void main(){
        float a=q.y*9.-q.z;
        float x=q.x-.5+.072*sin(a)+.057*sin(q.y*8.+q.z*.83);
        float y=q.y;
        float w=sin(31.*x+5.*a)*.22+sin(21.*x-1.4*q.z+5.*y)*.22+.56;
        float mist=exp(-x*x*(64.-41.*y))*w*smoothstep(.02,.27,y)*(1.-y);
        gl_FragColor=vec4(1.25,1.07,.91,mist*strength*.79);
      }`
  })
  function steam(x,y,z,w,h,switched=false){
    const g=new T.PlaneGeometry(.01,.01)
    mesh(g,x,y,z,new T.Color(w,h,+switched),vapour)
  }
  // Soft goods are modelled around rounded seams, with creases following
  // the displaced surfaces. The apron of the blanket drops off the seat.
  function cushion(x,y,z,w,h,d,tint,material=hide,rx=0,ry=0,rz=0){
    const tufts=material===hide&&h>.69&&h<.72
    const seat=material===hide&&h<.2
    const g=tufts?new T.BoxGeometry(w,h,d,8,8,4):new T.BoxGeometry(w,h,d,6,4,4)
    const p=g.attributes.position,a=new Float32Array(p.count*3)
    const radius=.34*Math.min(w,h,d)
    const v=new T.Vector3(),core=new T.Vector3(),lim=new T.Vector3(w/2-radius,h/2-radius,d/2-radius),lo=lim.clone().negate()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);core.copy(v).clamp(lo,lim)
      v.sub(core).normalize().multiplyScalar(radius).add(core)
      const u=v.x/w,s=v.y/h,t=v.z/d
      const crease=sin(27*u+4*s-2*t)+.39*sin(34*t-24*s)
      const dent=tufts&&t>0?Math.exp(-178*((abs(u)-.25)**2+s*s)):0
      // Pull the leather toward the brass buttons. The compressed ribs
      // are part of the same upholstered shell as the unworn sides.
      const pull=tufts&&t>0?Math.exp(-24*((abs(u)-.25)**2+s*s))*cos((abs(u)-.25)*22+s*23):0
      const pressed=seat&&s>0?Math.exp(-13*((u-.054*sin(9*x))**2+(t+.087)**2)):0
      const weld=tufts?1-.34*Math.max(0,-s*2)**4:1
      const wear=weld*(.82+.22*s+.058*crease+.15*abs(u*2)**6-.44*dent-.12*pull+.12*pressed)
      a.set([wear,wear*(1+.12*s),wear*(1+.17*s)],3*i)
      v.y+=h*s*((tufts?.06:.145)*cos(u*PI)*cos(t*PI)+(tufts?.028:.042)*crease)-.018*pressed
      v.z+=d*t*(.166*cos(u*PI)*cos(s*PI)+.041*crease)-.032*dent-.011*pull
      p.setXYZ(i,v.x,v.y,v.z)
    }
    g.setAttribute('color',new T.BufferAttribute(a,3));g.computeVertexNormals()
    mesh(g,x,y,z,tint,material,rx,ry,rz)
  }
  function mug(x,y,z,c=ivory,plume=null){
    const liquid=0x3b2718
    k.serving('coffee',()=>{
      mesh(turned([[34,0,ink],[39,3,c],[45,91,c],[46,93,ink],[45,97,ink],[42,98,c],
        [41,94,c],[40,76,0x91724a],[38,73,liquid],[0,73,liquid]],12),
        x,y,z,white,'metal')
      mesh(new T.TorusGeometry(.027,.005,4,8,3.42),x+.041,y+.054,z,c,'metal',0,0,-1.71)
      shadow(x,y,z,.13,.125,.59)
      plume?.()
    })
  }
  function candle(x,y,z,h){
    cyl(x,y+.009,z,.076,.018,brass,'metal',10)
    cyl(x,y+.019+h*.5,z,.041,h,0xffe2ae,'plain',10)
    for(let i=0;i<5;i++){
      const a=i*1.79,l=h*(.19+.5*rand())
      cyl(x+.04*sin(a),y+.017+h-l*.5,z+.04*cos(a),.005,l,ivory,'plain',4)
    }
    cyl(x,y+h+.027,z,.003,.021,cast,'plain',5)
    ball(x,y+h+.053,z,.009,.026,.009,white,wick,7)
    k.halo(x,y+h+.05,z,.17,.26)
    k.spill(x,y+h+.062,z,0xffa342,.217,1.52)
    shadow(x,y,z,.2,.21,.63)
  }
  function sofa(x,z,yaw,pieces){
    at(x,0,z,yaw,()=>{
      const w=.716*pieces+.382
      wall(0,.37,0,w,.74,.96)
      shadow(0,.012,0,w*1.31,1.38,.83)
      for(const side of both){
        for(const end of both)cyl(side*(w/2-.125),.092,.335*end,.038,.161,oak,'wood',7,0,0,0,.052)
        const X=side*(w/2-.099)
        cushion(X,.44,0,.21,.49,.93,0x72422a)
        cyl(X,.674,0,.114,.895,0x79462f,hide,12,H)
        // A filled end cap and rolled hide seam hide the cut edges.
        cyl(X,.674,.454,.096,.018,0x663320,hide,14,H)
        mesh(new T.TorusGeometry(.099,.005,3,14),X,.674,.463,0x432316,'rope')
        for(let i=0;i<5;i++)ball(X,.287+i*.074,.462,.008,.008,.005,brass,'metal',5)
        for(let i=-2;i<=2;i++){
          const a=i*.945
          cyl(X+.077*sin(a),.674+.077*cos(a),.465,.008,.005,brass,'metal',6,H)
        }
      }
      cushion(0,.226,0,w-.21,.207,.895,0x65391e)
      for(let i=0;i<pieces;i++){
        const u=(i-(pieces-1)/2)*.716
        cushion(u,.393,.071,.706,.19,.715,0x75442c,hide,0,.028*sin(i),-.018*cos(i))
        cushion(u,.692,-.316,.746,.71,.253,0x825038,hide,-.152,.023*sin(i),.024*cos(i))
        for(const s of both){
          const seam=new T.CatmullRomCurve3([-.3,-.17,0,.17,.3].map(xx=>new T.Vector3(xx,.393+s*.071,.427+.025*cos(PI*xx/.706))))
          mesh(new T.TubeGeometry(seam,6,.0045,3,false),u,0,0,0x562f1f,'rope')
          ball(u+s*.185,.71,-.196,.017,.017,.012,0x663b25,hide,6)
        }
      }
      if(pieces===3){
        // The hand-me-down couch has two replacement linen slips.
        // Keep the seams and wrinkles of each pillow independent.
        slip(k,-.803,.7,-.038,.447,.205,.45,0xc0a981,3.81,H-.32,.47,.13,8,8)
        slip(k,-.542,.646,.058,.437,.168,.332,0x983c29,4.27,H-.43,.03,-.078,8,8)
        cushion(.023,.711,-.021,.429,.448,.181,0xb49a7b,rug,-.25,-.21,.19)
        const wrap=new T.CatmullRomCurve3([[.823,-.47],[1.04,-.464],[1.085,-.347],[1.065,-.227],[.91,-.157],[.61,-.119],[.525,-.078],[.508,.11],[.5,.31],[.477,.435],[.363,.46],[.175,.472]].map(([y,z])=>new T.Vector3(0,y,z)))
        const blanket=new T.PlaneGeometry(1,1,20,26),b=blanket.attributes.position
        const wool=new Float32Array(b.count*3)
        for(let j=0;j<b.count;j++){
          const u=b.getX(j)+.5,v=.5-b.getY(j)
          const {y,z}=wrap.getPointAt(v)
          const fold=.017*sin(22*u+3*v)+.009*cos(37*u-5*v)
          b.setXYZ(j,.698+.606*(u-.5)+.072*sin(v*5),y+fold+.017*sin(3*u+v),z+fold*(.6+.4*v)+.007)
          // Take a single strip of weave along the warp instead of
          // stretching the whole floor design round the back cushion.
          blanket.attributes.uv.setXY(j,.028+v*.944,.034+u*.405)
          const pile=.87+fold*7-.24*Math.exp(-160*(v-.57)**2)
          wool.set([pile,.92*pile,.85*pile],3*j)
        }
        blanket.setAttribute('color',new T.BufferAttribute(wool,3))
        blanket.computeVertexNormals()
        mesh(blanket,0,0,0,0xffe4c7,rug)
        for(let i=0;i<=20;i++){
          const j=26*21+i,x=b.getX(j),y=b.getY(j),z=b.getZ(j)
          rod([x,y,z],[x+.004,y-.044+rand()*.022,z+.003],.003,ivory,'rope',3)
        }
      }else{
        // The grey striped wool throw follows the reclined back and rolls
        // onto the seat. Its narrowed sides bunch against the cushions.
        const wrap=new T.CatmullRomCurve3([[.217,-.515],[.543,-.474],[.95,-.51],[1.074,-.46],[1.088,-.29],[1.003,-.217],[.72,-.146],[.521,-.073],[.502,.182]].map(([y,z])=>new T.Vector3(0,y,z)))
        const g=new T.PlaneGeometry(1,1,18,18)
        const p=g.attributes.position,uv=g.attributes.uv,a=new Float32Array(p.count*3)
        for(let j=0;j<p.count;j++){
          const u=p.getX(j)+.5,v=.5-p.getY(j),{y,z}=wrap.getPointAt(v)
          const wave=.018*sin(29*u+4*v)+.008*cos(44*u-8*v)
          const shade=(j%19===1||j%19===16||j%19===17?.43:1)*(.81+7*wave)
          a.set([shade,shade,shade],3*j)
          p.setXYZ(j,-.106+.409*(u-.5)+.032*sin(5*v),y+wave,z+wave)
          uv.setXY(j,u,v*3.7)
        }
        g.setAttribute('color',new T.BufferAttribute(a,3));g.computeVertexNormals()
        mesh(g,0,0,0,0xcdbc9e,'cloth')
        for(let j=0;j<=18;j++){
          const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
          rod([x,y,z],[x+.006,y-.073+.016*sin(j),z],.004,0xaf9977,'rope',3)
        }
      }
      r.seat(0,.49,.101)
    })
  }
  function caseTable(){
    at(4.421,0,-3.445,.064,()=>{
      wall(0,.237,0,1.327,.49,.652)
      shadow(0,.012,0,1.75,1.03,.86)
      box(0,.224,0,1.3,.383,.631,0x596043,'metal')
      box(0,.435,0,1.325,.066,.653,0x69694e,'metal')
      for(const s of both){
        box(.473*s,.245,0,.042,.46,.664,0x464029,'iron')
        for(const t of both){
          box(.449*s,.362,.337*t,.116,.125,.024,0x403829,'metal')
          box(.449*s,.36,.355*t,.082,.067,.022,brass,'metal')
          box(.593*s,.228,.323*t,.037,.39,.023,cast,'iron')
        }
        for(let i=-2;i<=2;i++)box(.655*s,.205,i*.098,.025,.225,.041,0x646346,'metal')
      }
      print(8,0,.216,.318,.435,.184)
      box(0,.477,0,1.161,.025,.59,oak,'wood')
      for(let i=0;i<3;i++){
        at(.225,.491+i*.045,-.079,.4-.21*i,()=>{
          for(const s of [0,.04])box(0,.002+s,0,.225,.004,.287,[ink,0x694136,0x503524][i],'cloth')
          box(.004,.021,0,.213,.034,.277,ivory,'plain')
          box(-.11,.022,0,.013,.044,.287,ink,'cloth')
          at(-.117,.021,0,-H,()=>print(11+i,0,0,0,.22,.026))
          if(i===2){
            box(.049,.021,.15,.024,.002,.059,0x964432,'cloth')
            print(20,.004,.045,0,.212,.281)
          }
        })
      }
      print(18,-.041,.491,-.037,.186,.273,-.135)
      shadow(-.041,.49,-.037,.296,.362,.54)
      print(19,.304,.491,.176,.142,.078,.194)
      print(19,.228,.492,.214,.142,.078,-.012)
      rod([.079,.495,-.106],[.038,.495,.112],.005,0xc19037,'wood',6)
      rod([.038,.495,.112],[.035,.493,.124],.002,cast,'metal',5)
      mug(-.228,.49,.139,0x6a816c,()=>steam(-.228,.586,.139,.148,.249))
      // Brass storm-light cage on the recovered footlocker.
      candle(-.414,.49,-.1,.19)
      for(const y of [.524,.784]){
        mesh(new T.TorusGeometry(.076,.005,4,14),-.414,y,-.1,brass,'metal',H)
      }
      for(const side of both){
        rod([-.414+.076*side,.51,-.1],[-.414+.076*side,.796,-.1],.005,cast,'metal')
        cyl(-.414+.077*side,.755,-.1,.012,.022,brass,'metal',6,0,0,H)
      }
      cyl(-.414,.798,-.1,.085,.026,0x664429,'metal',12,0,0,0,.045)
      cyl(-.414,.816,-.1,.038,.019,cast,'metal',10)
      mesh(new T.TorusGeometry(.085,.004,4,14,PI),-.414,.755,-.1,brass,'metal',-.54)
      mesh(new T.TorusGeometry(.043,.0015,3,14),-.247,.491,-.134,0x563523,'wood',-H)
      k.light(-.414,.787,-.1,0xff9839,1.17,2.87);lamp=k.hearthLamp=k.lights.at(-1)
    })
  }
  function stove(){
    at(7.888,0,-4.47,-H,()=>{
      wall(0,.586,0,.986,1.181,.809)
      wall(0,4.42,-.153,.189,6.89,.19)
      box(-.298,.026,.148,2.101,.05,1.07,0x524639,'concrete')
      shadow(0,.051,0,1.37,1.11,.86)
      for(const s of both){
        for(const t of both)box(.312*s,.209,.21*t,.082,.321,.083,cast,'iron',0,0,s*.083)
        box(.375*s,.7,0,.105,.647,.554,0x35322f,'metal')
      }
      for(const y of [.355,1.046])box(0,y,0,.924,.081,.668,0x31302a,'metal')
      box(0,.692,-.244,.689,.617,.064,0x160d0a,'iron')
      for(const s of both){
        box(s*.354,.705,.298,.089,.683,.059,cast,'metal')
        box(s*.303,.701,.312,.021,.511,.026,brass,'iron')
        box(0,.705+.277*s,.297,.657,.061,.063,cast,'metal')
        cyl(-.391,.717+.19*s,.334,.018,.093,brass,'metal',8)
        rod([.357,.71+s*.052,.319],[.357,.71+s*.052,.379],.011,brass,'metal')
      }
      cyl(.357,.71,.378,.021,.147,oak,'wood')
      // Cast door jamb with smoky reveal, grate and adjustable ash drawer.
      for(const s of both){
        box(.31*s,.711,.204,.018,.52,.164,0x171311,'iron')
        box(.358*s,.37,.302,.028,.036,.051,brass,'metal')
        cyl(.305*s,1.046,.345,.014,.021,brass,'metal',8,H)
      }
      box(0,.306,.137,.573,.069,.42,0x282522,'metal')
      box(0,.306,.371,.16,.023,.053,0x584129,'metal')
      for(let j=-5;j<=5;j++)box(j*.039,.428,.324,.021,.021,.009,0x161412,'iron')
      for(let i=-3;i<=3;i++)box(i*.075,.493,.252,.019,.105,.029,cast,'iron')
      box(0,.505,.254,.574,.019,.041,cast,'iron')
      for(let j=0;j<4;j++)cyl(.015,.455+j*.04,.093-j*.049,.062,.518,0x391f13,'wood',8,0,0,H+(j-1)*.126)
      for(const h of [1.084,1.175,1.238])box(0,h,0,.844-(h-1)*1.87,.088,.492,cast,'metal')
      cyl(0,4.552,-.136,.086,6.664,0x423a31,'metal',12)
      for(let h=1.326;h<7.89;h+=1.28)cyl(0,h,-.136,.103,.062,0x685442,'iron',12)
      // Enamel kettle on the edge of the cast-iron warming plate.
      at(.048,1.282,.089,.23,()=>{
        cyl(0,.081,0,.123,.16,0x57534a,'metal',14,0,0,0,.098)
        for(const y of [.012,.155])mesh(new T.TorusGeometry(y<.1?.124:.101,.005,4,14),0,y,0,brass,'metal',H)
        cyl(0,.173,0,.094,.024,steel,'metal',14,0,0,0,.049)
        cyl(0,.198,0,.021,.026,cast,'metal',8)
        rod([-.084,.041,0],[-.145,.106,0],.026,steel,'metal',8)
        rod([-.145,.106,0],[-.192,.158,0],.019,steel,'metal',8)
        cyl(-.193,.16,0,.013,.006,cast,'plain',7,0,0,.72)
        mesh(new T.TorusGeometry(.116,.011,5,16,PI),0,.114,0,cast,'metal')
        for(const side of both)rod([side*.109,.114,0],[side*.092,.103,0],.017,brass,'metal')
      })
      // Dry split firewood stacked in a bent angle-iron carrier.
      for(let s of both){
        rod([-.989+s*.326,.049,.244],[-.989+s*.326,.686,.244],.018,cast,'metal')
        box(-.989,.076,s*.214,.677,.048,.081,cast,'metal')
      }
      // Split salvage with a pale sawn face and an irregular dark rind.
      // A single piece now includes the cut ends and peeled side.
      for(let j=0;j<15;j++){
        const x=-1.229+j%4*.158+.016*(j%2),y=.175+Math.floor(j/4)*.148,z=(rand()-.5)*.105
        const log=new T.CylinderGeometry(.079,.078,.562,8)
        const {position:p,normal,uv}=log.attributes,rgb=new Float32Array(3*p.count)
        for(let i=0;i<p.count;i++){
          const X=p.getX(i),Z=p.getZ(i),end=abs(normal.getY(i))>.9
          const cut=Math.min(.031+.009*sin(j*3),X),bark=.39+.086*sin(53*Z+j*3)
          p.setX(i,cut)
          const l=end?.86+.11*sin(100*X+73*Z+j):X>.028?.72:bark
          rgb.set([l,l*(end?1:.81),l*(end?1:.74)],3*i)
          uv.setXY(i,uv.getX(i)*.19+j*.14,uv.getY(i)*(end?.067:.24)+j*.23)
        }
        log.setAttribute('color',new T.BufferAttribute(rgb,3))
        log.computeVertexNormals()
        // Split along the rack, keeping full bark against the row below.
        mesh(log,x,y,z,0xffd9a5,'wood',H,(j%2?PI:0)+.28*sin(j*3.7))
      }
      wall(-.99,.35,0,.72,.7,.676)
      k.light(.027,.773,.47,0xff8227,9,5.81)
      const light=k.lights.at(-1)
      light.control='fire'
      combustion(k,light,()=>r.fire)
      r.use(0,.766,.324,()=>r.fire?'Bank the fire':'Light the fire',()=>{
        r.fire=!r.fire
        return r.fire?'The chimney is drawing.':'The embers settle.'
      },2.25,'fire',{at:[.357,.71,.378],radius:.021,vertical:true})
    })
  }
  function lounge(){
    box(4.255,.004,-3.358,4.565,.008,3.75,0x472212,'cloth')
    const carpet=new T.PlaneGeometry(4.57,3.76,18,12),p=carpet.attributes.position
    for(let i=0;i<p.count;i++){
      const edge=Math.max(abs(p.getX(i))/2.285,abs(p.getY(i))/1.88)**8
      p.setZ(i,.002*edge*(1+sin(i*1.27)))
    }
    carpet.computeVertexNormals()
    mesh(carpet,4.255,.009,-3.358,white,rug,-H)
    for(const s of both)for(let i=0;i<124;i++){
      const z=-5.217+i*.03
      plane(4.255+s*2.317,.0065+rand()*.001,z,.083+rand()*.041,.016+rand()*.012,i%5?0xbbae8f:0x8a7857,'rope',-H,0,rand()*.24-.12)
    }
    sofa(4.43,-5.089,.03,3)
    sofa(2.584,-2.694,1.942,1)
    caseTable()
    stove()
    // The residents keep a salvaged lending library under the sill.
    at(7.953,0,-2.038,-H,()=>{
      wall(0,.411,0,1.727,.824,.452)
      shadow(0,.004,0,2.241,.94,.84)
      for(const s of both){
        box(.83*s,.412,0,.056,.806,.422,oak,'timber')
        box(.83*s,.48,.211,.061,.631,.023,cast,'iron')
        for(const h of [.188,.729])cyl(.83*s,h,.232,.013,.014,brass,'metal',6,H)
      }
      box(0,.423,-.209,1.618,.721,.033,0x533722,'wood')
      for(const y of [.092,.438,.805])box(0,y,0,1.726,.048,.452,oak,'wood')
      const jackets=[0x7d3520,0x29383a,0x594339,0xa07f4f,0x40522f,0x3d5162,0x634032]
      for(const y of [.117,.463]){
        for(let x=-.795;x<.35;){
          const w=.023+rand()*.046,h=.191+rand()*.099,z=.12+rand()*.063
          const tint=jackets[Math.floor(rand()*jackets.length)]
          box(x+w/2,y+h/2,z-.101,w,h,.207,tint,'cloth')
          print(10+Math.floor((x+1)*97)%8,x+w/2,y+h*.553,z+.0015,h*.739,Math.min(.031,w*.86),H)
          plane(x+w/2,y+.029,z+.0028,w-.002,.005,brass,'metal')
          x+=w+.004
        }
        for(let j=0;j<(y>.3?4:6);j++){
          at(.607,y+j*.042,.026,rand()*.23-.115,()=>{
            for(const side of [0,.038])box(0,.002+side,0,.277,.004,.213,jackets[j],'cloth')
            box(0,.021,0,.269,.034,.209,ivory,'plain')
          })
        }
      }
      plant(-.487,.83,.037,1.092)
      // Tendrils trail out over the edge of the shelf, clear of the spines.
      for(let i=0;i<3;i++){
        let p=[-.487,1.04,.026]
        for(let j=0;j<8-i;j++){
          const q=[-.526-i*.106+.06*sin(i*1.78+j*.71),1.045-j*.081,.259+.033*cos(j*.51)+.023*i]
          rod(p,q,.002,0x455333,'plain',3)
          plane(...q,.10,.127,j%3===1?0x85a960:0xb4bb60,'leaf',.18,i*.74-1,.48*sin(i+j))
          p=q
        }
      }
      shadow(-.487,.83,.037,.522,.408,.61)
      candle(.021,.83,.107,.17)
      candle(.142,.83,.018,.111)
      // A small transistor radio, with cloth grille and brass tuning dial.
      box(.552,.966,0,.37,.27,.126,0x905935,'wood')
      box(.512,.952,.069,.242,.175,.012,0x593f2d,'cloth')
      for(let i=0;i<19;i++)box(.401+.012*i,.95,.077,.004,.166,.006,0x866346,'wood')
      plane(.512,1.066,.064,.244,.036,cast,'metal')
      plane(.512,1.062,.065,.223,.004,0xe49141,r.bulb)
      for(let i=0;i<=20;i++)plane(.407+.0105*i,1.069,.066,.0016,i%4?.006:.013,ivory,'plain')
      plane(.549,1.066,.067,.004,.029,0xdf5d2a,'plain')
      for(const y of [.915,1.014]){
        cyl(.682,y,.083,.031,.045,brass,'metal',10,H)
        plane(.682,y+.016,.106,.003,.019,cast,'metal')
      }
      // The handle is stitched to rotating brass pivots on both cheeks.
      for(const s of both){
        cyl(.552+.189*s,1.049,0,.022,.012,brass,'metal',9,0,0,H)
        beam([.552+.195*s,1.049,0],[.552+.166*s,1.148,-.038],.012,.024,0x513722,'cloth')
        box(.552+.142*s,1.148,-.038,.052,.013,.027,0x513722,'cloth')
      }
      box(.552,1.148,-.038,.246,.015,.03,0x825036,'cloth')
      box(.552,1.156,-.038,.216,.003,.017,0xb89662,'cloth')
      rod([.687,1.079,0],[.548,1.328,.009],.005,steel,'metal')
      rod([.548,1.328,.009],[.434,1.533,.016],.003,steel,'metal')
      ball(.434,1.533,.016,.006,.006,.006,brass,'metal',5)
      shadow(.552,.83,0,.476,.259,.72)
    })
    // Fire irons on a stand by the stove.
    at(7.694,0,-3.288,-H,()=>{
      wall(0,.338,0,.255,.676,.257)
      shadow(0,.003,0,.497,.449,.79)
      cyl(0,.021,0,.141,.042,cast,'iron',12)
      rod([0,0,0],[0,.667,0],.017,cast,'metal')
      rod([-.123,.654,0],[.123,.654,0],.012,brass,'metal')
      for(const s of both){
        mesh(new T.TorusGeometry(.023,.006,4,8),.102*s,.64,0,cast,'metal',0,H)
        rod([.102*s,.109,0],[.102*s,.628,0],.009,cast,'metal')
        cyl(.102*s,.54,0,.017,.131,oak,'wood')
      }
      box(.102,.141,.018,.109,.152,.011,cast,'metal',-.211)
      for(const s of both){
        box(.102+.052*s,.143,.028,.005,.151,.023,cast,'metal',-.211)
        cyl(.102*s,.48,0,.018,.009,brass,'metal',7)
      }
      rod([-.102,.105,0],[-.054,.153,.012],.009,cast,'metal')
    })
  }


  function drinkingTap(x,y,z){
    cyl(x,y+.145,z,.018,.279,brass,'metal')
    cyl(x,y+.025,z,.037,.047,steel,'metal')
    mesh(new T.TorusGeometry(.113,.018,6,16,PI),x+.113,y+.284,z,brass,'metal')
    cyl(x+.226,y+.261,z,.019,.071,brass,'metal')
    cyl(x+.226,y+.234,z,.023,.02,ink,'metal')
    rod([x,y+.094,z],[x+.072,y+.094,z+.019],.012,steel,'metal')
    ball(x+.072,y+.094,z+.021,.016,.017,.016,0xc54b32,'plain')
    const tap=messKit(k,x,y,z)
    const jet=new T.Mesh(new T.CylinderGeometry(.006,.004,.118,6),new T.MeshStandardMaterial({
      color:0x9eced2,roughness:.08,transparent:true,opacity:.76,depthWrite:false
    }))
    tap.jet=jet
    jet.visible=false
    jet.position.copy(k.world(x+.226,y+.166,z))
    k.scene.add(jet)
    const outlet=jet.position.y+.059
    k.tick(t=>{
      const a=k.pov?.reach
      const p=a?.item?.socket?.tap===tap?a.age-a.contact:-1
      tap.liquid(p>=0&&a.filled?p:-1)
      jet.visible=p>=0&&p<.53&&a.filled
      if(!jet.visible)return
      // End the stream at the rising surface, slightly below the meniscus.
      jet.scale.y=Math.min(1,p*13)*(.159-.011*p/.53)/.118
      jet.position.y=outlet-.059*jet.scale.y
      jet.scale.x=jet.scale.z=Math.min(1,(.53-p)*12)*(1+.1*sin(p*53))
    })
    r.use(x+.11,y+.192,z+.028,'Drink filtered water',()=>{
      if(!r.pump)return 'Start the rooftop water filter first.'
      return 'A cool drink from the cistern.'
    },1.94,'water',{at:[x-.072,y+.094,z+.036],tap})
  }
  function hotplate(){
    at(-.925,.927,.427,0,()=>{
      box(0,.056,0,.55,.112,.514,0x5f5d55,'metal')
      box(0,.117,0,.534,.018,.494,0x222324,'metal')
      for(const s of both){
        cyl(s*.19,.057,.275,.046,.042,cast,'metal',12,H)
        plane(s*.19,.083,.297,.004,.025,ivory,'metal')
        for(let j=-3;j<=3;j++){
          const a=.7*j
          plane(s*.19+.052*sin(a),.057+.052*cos(a),.258,.004,.007,j===3?0x892518:ivory,'metal',0,0,-a)
        }
      }
      box(.005,.063,.264,.19,.06,.017,ink,'metal')
      for(let i=0;i<6;i++)plane(.12,.042+i*.006,.258,.038,.002,cast,'metal')
      shadow(0,.002,0,.871,.679,.61)
      const indicator=new T.MeshBasicMaterial({color:0xffffff})
      const face=new T.Mesh(new T.BoxGeometry(.118,.009,.005),indicator)
      face.position.copy(k.world(0,.062,.275));face.rotation.y=k.yaw();k.scene.add(face)
      // Sooted foot, a spun shoulder and the inside edge of the pot.
      mesh(turned([[151,126,cast],[165,131,0x50423a],[168,144,0x77604e],
        [168,161,0x918172],[168,177,steel],[168,348,0xaba69d],
        [176,354,ivory],[176,361,steel],[170,364,0xe8e5d5],[164,363,steel],
        [162,354,0x8c8171],[162,315,0x65482f]],22),0,0,0,white,'metal')
      // Use the original 17 garnish samples, so the rest of the room
      // keeps its placement seed after the change in surface detail.
      let blend=0
      for(let j=0;j<17;j++)blend+=rand()*rand()
      soup(k,0,.344,0,.163,blend,'Lentil stew',()=>steam(0,.373,0,.358,.51,true))
      for(const s of both){
        for(const t of both)rod([s*.159,.294,t*.048],[s*.211,.294,t*.048],.008,brass,'metal')
        rod([s*.211,.294,-.053],[s*.211,.294,.053],.011,cast,'metal')
      }
      rod([.066,.321,-.03],[.17,.601,.001],.011,oak,'wood')
      ball(.071,.332,-.03,.029,.029,.014,0x885228,'wood',7)
      k.spill(0,.109,.341,0xff5624,.073,.58,'cooker')
      k.tick(()=>{
        if(r.cooker)indicator.color.setRGB(4.1,.623,.081)
        else indicator.color.setRGB(.13,.21,.174)
      })
      r.use(0,.19,.202,()=>r.cooker?'Turn off cooker':'Heat the soup',()=>{
        r.cooker=!r.cooker
        return r.cooker?'The soup begins to simmer.':'Cooker switched off.'
      },1.96,'cooker',{at:[.19,.057,.275],radius:.04,dial:true})
    })
  }
  function kitchen(){
    at(-8.349,0,-3.375,H,()=>{
      wall(0,.455,.375,4.643,.91,.755)
      shadow(0,.003,.416,5.34,1.41,.85)
      box(0,.437,.354,4.48,.823,.655,0x654a36,'wood')
      for(const x of [-2.263,2.263])box(x,.446,.382,.081,.883,.718,0x7e5539,'timber')
      for(let i=0;i<9;i++){
        const x=(i-4)*.491
        const shade=[0x708178,0x785439,0x966747,0x3e5250][i%4]
        if(i===4||i===7){
          for(let j=0;j<4;j++){
            const y=.17+j*.192
            box(x,y,.696,.479,.183,.049,shade,'timber')
            box(x,y+.039,.74,.221,.022,.053,0xa09872,'metal')
          }
        }else{
          box(x,.455,.689,.466,.752,.041,shade,'timber')
          for(const s of both){
            box(x+.19*s,.455,.716,.069,.752,.026,shade,'timber')
            box(x,.455+.339*s,.715,.321,.073,.026,shade,'wood')
          }
          cyl(x+.18,.655,.751,.021,.044,brass,'metal',7,H)
        }
      }
      box(0,.887,.381,4.636,.08,.766,0xe2c298,'wood')
      // Inked snapshots tucked behind a brass tack on the dry side of
      // the backsplash. The first ferry also appears in the loft log.
      print(21,-1.458,1.381,.037,.265,.217,.067)
      cyl(-1.471,1.474,.042,.009,.014,brass,'metal',7,H)
      for(let j=0;j<5;j++)for(let i=0;i<18;i++){
        box((i-8.5)*.253+.063*(j%2),.987+j*.119,.016,.248,.115,.028,
          [0xc1b39c,0xd7d8c7,0xafa795,0xcfc0a6][(j*5+i)%4],'metal')
      }
      for(let x of [-2.035,-1.025,0,1.021,2.038]){
        box(x,1.85,.051,.035,1.879,.046,cast,'iron')
        for(let y of [1.613,2.237]){
          beam([x,y-.253,.074],[x,y,.296],.022,.022,0x85684c,'iron')
          box(x,y-.026,.205,.038,.038,.329,cast,'iron')
        }
      }
      const rail=new T.CylinderGeometry(.007,.007,4.55,6,1,true)
      const stock=['Tomatoes','Garden peas',null,'Pinto beans',null,'Rolled oats','Sardines','Dry cider']
      for(let y of [1.626,2.25]){
        mesh(rail,0,y+.084,.372,brass,'metal',0,0,H)
        for(let i=-2;i<=2;i++)box(i*1.131,y+.061,.372,.016,.078,.016,cast,'metal')
        box(0,y,.204,4.59,.059,.358,0xbb8e64,'timber')
        shadow(0,y+.03,.185,4.641,.501,.59)
        for(let j=0;j<23;j++){
          const x=(j-11)*.184+.016*sin(4*j+y),kind=(j+(y>2?4:0))%8
          if(rand()<.08||y>2&&j===22)continue
          const rad=.046+rand()*.021,h=.127+rand()*.135
          const draw=()=>at(x,y+.03,.192+rand()*.061,rand()*.65-.325,()=>{
            if(kind===4||kind===7){
              const color=kind===4?0x5b3422:0x30492e
              mesh(turned([[46,0,cast],[50,6,color],[50,213,color],[46,232,color],
                [21,266,color],[21,342,color],[24,346,cast],[23,372,brass],[0,372,0x725033]],9),
                0,0,0,white,'metal')
              print(kind,0,.127,0,.143,.111,0,.0512)
              shadow(0,.001,0,.158,.158,.51)
            }else{
              const color=[0x8e4823,0x776335,0xada18b,0x8d4439,0x484836,0xb7844b][j%6]
              // Match the face angles of the printed wrap and leave
              // the hidden base open. The lid sits below its rolled seal.
              const R=rad*1000,Y=h*1000
              mesh(turned([[R+2,0,steel],[R,6,color],[R,Y-6,color],
                [R+2,Y,ivory],[R-2,Y-2,0x7c7062],[0,Y-3,steel]],9),
                0,0,0,white,'metal')
              if(y<2){
                plane(0,h-.0015,rad*.41,.015,.023,0x574c3f,'metal',-H,0,-.15)
                plane(0,h-.001,rad*.41,.009,.016,steel,'metal',-H,0,-.15)
              }
              print(kind,0,h*.495,0,(rad+.001)*2.793,h*.716,0,rad+.001)
            }
          })
          if(stock[kind])k.serving(kind===7?'juice':kind===5?'cereal':'tin',draw,stock[kind])
          else draw()
        }
      }
      for(const x of [-1.472,.374]){
        box(x,1.566,.318,1.19,.042,.046,0x544439,'metal')
        box(x,1.542,.33,1.16,.014,.024,white,r.bulb)
      }
      k.light(-.494,1.46,.472,0xffc17d,5.12,4.43);k.lights.at(-1).control='lights'
      rod([-2.28,2.119,.439],[2.283,2.119,.439],.015,brass,'metal')
      for(const s of both)rod([s*2.28,2.119,.034],[s*2.28,2.119,.439],.019,cast,'iron')
      for(const [i,x] of [-2.014,-1.635,-1.147,-.844,-.597,-.303,-.057,.383,.732,1.072].entries()){
        const size=i%3===0?.11:.087
        mesh(new T.TorusGeometry(.036,.006,4,9),x,2.116,.438,brass,'metal',0,H)
        rod([x,2.087,.452],[x,1.845,.473],i>6?.012:.014,oak,'wood')
        if(i>2&&i<=6){
          ball(x,1.799,.473,.044,.061,.012,steel,'metal',7)
        }else{
          cyl(x,1.832,.463,size,.062,i%3?0x6b4227:cast,'metal',12,H)
          cyl(x,1.832,.496,size-.011,.004,i%3?0xb27647:0x4a4744,'metal',12,H)
        }
      }
      // The old rota hid behind the cans. Pin it to a clear bay between
      // filter and range and keep it in the cook's pool of warm light.
      print(9,.432,1.284,.036,.577,.341,-.027)
      box(.432,1.452,.04,.172,.043,.006,0xc8ab73,'cloth',0,0,-.047)
      for(const dx of [-.244,.244])cyl(.432+dx,1.423-.027*dx,.044,.009,.011,brass,'metal',6,H)
      hotplate()
      drinkingTap(.835,.927,.356)
      box(.1,.942,.503,.528,.03,.344,0xd2ae7a,'wood')
      shadow(.1,.928,.507,.776,.524,.64)
      // Darkening by the hob, parallel scoring in the chopping block
      // and onion skin left beside the soup. Work within the old top.
      for(let j=0;j<13;j++){
        const x=.173+.096*sin(j*4.37)
        plane(x,.9577,.479,.0015,.155+.047*cos(j),j%3?0x976939:0xb9885b,'wood',-H,0,.47*cos(j*.42))
      }
      // Half an onion and translucent concentric rings on its cut face.
      k.serving('vegetable',()=>{
        mesh(turned([[18,0,0xb27c3b],[34,9,0xc28847],[43,25,0xd09959],[43,34,0xccac64],
          [40,34,0xffecba],[37,34,0xcfb582],[32,34,0xfef4ce],[30,34,0xcca675],
          [26,34,0xfdf5d5],[23,34,0xba9566],[19,34,0xf7edc0],[12,34,0xb99461],[0,34,ivory]],14),
          .294,.957,.448,white,'metal')
        shadow(.294,.959,.448,.116,.117,.66)
      },'Half an onion')
      for(let j=0;j<6;j++){
        const x=.398+j*.017,z=.4+.047*cos(j*.95)
        plane(x,.928,z,.019,.043,j%2?0x8e461d:0xab6138,'cloth',-H,0,.63*j)
      }
      for(let j=0;j<5;j++){
        const x=j*.059-.061,z=.452+cos(j*2.1)*.033
        k.serving('tomato',()=>{
          shadow(x,.959,z,.087,.097,.65)
          if(j===3){
            const half=new T.SphereGeometry(1,12,4,0,PI*2,H,H).scale(.031,.027,.031)
            food(k,half,'tomato',x,.984,z)
            food(k,new T.CircleGeometry(.031,12),'slice',x,.984,z,white,-H)
          }else{
            const g=new T.SphereGeometry(1,8,5).scale(.029+.003*sin(j),.0284,.031)
            food(k,g,'tomato',x,.985,z,j%2?0xd88c77:white,.14,2.16*j)
            if(j%2===0)ball(x,1.011,z,.009,.004,.008,0x587132,'plain',5)
          }
        },j===3?'Tomato half':'Plum tomato')
      }
      at(.124,.964,.579,.082,()=>{
        const blade=new T.BoxGeometry(.237,.005,.049,3,1,1),p=blade.attributes.position
        for(let j=0;j<p.count;j++){
          const u=p.getX(j),v=p.getZ(j),spine=v<0
          p.setXYZ(j,u,p.getY(j)*(spine?1:.21)-u*.038,
            spine?v:v-.045*Math.max(0,u/.1185)**3)
        }
        blade.computeVertexNormals()
        mesh(blade,0,0,0,0xe9e3d7,'metal')
        box(-.19,.005,0,.156,.024,.037,0x654425,'wood')
        for(const x of [-.24,-.19,-.14])cyl(x,.018,0,.004,.002,brass,'metal',6)
        box(-.114,.004,0,.011,.021,.038,steel,'metal')
      })
      shadow(.03,.959,.592,.58,.087,.67)
      cyl(-1.59,1.031,.305,.094,.208,0x8f5031,'metal',9)
      for(let i=0;i<7;i++){
        const x=-1.59+.145*sin(3.17*i+.5),h=1.238+rand()*.119,z=.305+cos(i*2.41)*.111
        rod([-1.59,1.012,.305],[x,h,z],.008,oak,'wood')
        ball(x,h,z,.022,.042,.014,oak,'wood',6)
      }
      for(let j=0;j<4;j++)mug(1.468+j*.17,.927,.397+rand()*.11,j%2?0x475d56:ivory)
      // The hand pump has a slatted drip tray, two disused filter
      // cartridges and a collector beneath the drinking cup.
      for(const x of [1.452,1.704]){
        cyl(x,1.09,.167,.075,.326,0x72796d,'metal',10)
        for(const h of [.943,1.243])cyl(x,h,.167,.081,.023,steel,'metal',10)
        print(14,x,1.082,.167,.114,.021,0,.079)
      }
      rod([1.452,1.264,.167],[1.704,1.264,.167],.013,steel,'metal')
      rod([1.452,1.264,.167],[1.221,1.264,.167],.012,steel,'metal')
      rod([1.221,1.264,.167],[1.221,.929,.167],.012,steel,'metal')
      box(1.078,.93,.382,.264,.006,.217,0x373b35,'metal')
      for(let j=0;j<11;j++)box(.966+.022*j,.935,.382,.008,.006,.21,steel,'metal')
      for(const s of both)box(1.078+s*.14,.934,.382,.013,.014,.243,steel,'metal')
      for(const s of both)box(1.078,.934,.382+s*.115,.27,.014,.013,steel,'metal')
      shadow(.92,.928,.388,.681,.494,.49)
      for(let j=0;j<4;j++)cyl(-2.08,.939+j*.026,.486,.145,.026,ivory,'metal',12,0,0,0,.159)
      // A trailing potted vine on the end of the pantry shelving.
      plant(2.089,2.279,.246,.81)
      for(const s of both){
        box(s*2.29,1.876,.129,.037,1.885,.216,0x7f684c,'timber')
        for(let i=0;i<9;i++)cyl(s*2.287,1.187+.186*i,.244,.013,.017,brass,'metal',6,H)
      }
      // Two proofing sacks beside the dry plates. A striped towel hangs
      // in uneven pleats on the rail beneath the worn chopping board.
      for(let j=0;j<2;j++){
        cushion(-2.117+j*.253,1.112,.178,.227,.353,.204,0xcdb790,'cloth')
        cyl(-2.117+j*.253,1.292,.178,.058,.068,0xb59d70,'cloth',7,0,0,0,.073)
      }
      rod([-.587,.777,.77],[-.246,.777,.77],.014,brass,'metal')
      for(const x of [-.587,-.246])rod([x,.777,.711],[x,.777,.773],.012,brass,'metal')
      const linen=new T.PlaneGeometry(.292,.362,18,4),p=linen.attributes.position
      const rgb=new Float32Array(p.count*3)
      for(let i=0;i<p.count;i++){
        const j=i%19,u=j/18,v=Math.floor(i/19)/4
        p.setXYZ(i,p.getX(i)+.006*sin(u*6+v*2),-.361*v+v*.013*cos(u*7),.012*cos(u*19+v)+.022*v)
        const border=j===1||j===3||j===15||j===17
        rgb.set(border?[.4,.09,.07]:[1,.95,.84],3*i)
      }
      linen.setAttribute('color',new T.BufferAttribute(rgb,3));linen.computeVertexNormals()
      mesh(linen,-.411,.789,.782,ivory,'cloth')
    })
  }
  function plant(x,y,z,s){
    cyl(x,y+.098*s,z,.091*s,.196*s,0x964423,'concrete',9,0,0,0,.142*s)
    cyl(x,y+.189*s,z,.136*s,.026*s,0x3d2819,'plain',9)
    for(let i=0;i<8;i++){
      let p=[x,y+.19*s,z]
      const a=i*2.41
      for(let j=1;j<6;j++){
        const l=j*.063*s
        const q=[x+sin(a)*l,y+.184*s+l*(2.17-j*.199),z+cos(a)*l]
        rod(p,q,.0035*s,0x436527,'plain',3)
        plane(q[0],q[1],q[2],.114*s,.168*s,0xacc474,'leaf',rand()-.53,a,j*.28)
        p=q
      }
    }
  }


  // Curved, pressed-plywood school chairs. The front of the back slat
  // is scalloped to the stiles. Edge wear follows the bent grain.
  function plywood(back){
    const w=back?.431:.442,h=back?.117:.047,d=back?.044:.436
    const g=new T.BoxGeometry(w,h,d,4,1,back?1:3)
    const {position:p,uv,normal:n}=g.attributes,colors=new Float32Array(3*p.count)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const u=2*x/w,v=back?2*y/h:2*z/d
      const lip=u*u*v*v,sag=(1-u*u)*(1-v*v)
      const grainX=n.getX(i)?z:x,grainY=n.getY(i)?z:y
      uv.setXY(i,.33+grainY/1.68,.51+grainX/1.68)
      const edge=lip*.14+.076*sin(17*u-11*v)
      const gain=.77+edge+.16*u*u-.16*sag
      colors.set([gain,gain+.27*edge,gain+.19*edge],i*3)
      if(back)p.setXYZ(i,x*(1-.035*lip),y,z+.035*u*u)
      else p.setXYZ(i,x*(1-.062*lip),y-.01*sag,z*(1-.051*lip))
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.computeVertexNormals()
    return g
  }
  const slat=plywood(true),chairSeat=plywood(false)
  function seat(x,z,yaw,color,sit){
    at(x,0,z,yaw,()=>{
      shadow(0,.012,0,.79,.79,.73)
      wall(0,.407,0,.457,.81,.488)
      mesh(chairSeat,0,.437,0,color,'wood')
      box(0,.412,.146,.361,.021,.026,cast,'metal')
      for(const s of both){
        for(const t of both){
          rod([s*.203,.002,t*.205],[s*.159,.44,t*.162],.016,0x686257,'metal')
          cyl(s*.202,.016,t*.204,.02,.032,cast)
        }
        rod([s*.16,.42,-.164],[s*.187,.895,-.258],.016,0x686257,'metal')
        rod([s*.183,.182,-.186],[s*.183,.182,.186],.012,cast,'metal')
        for(let j=0;j<2;j++)cyl(s*.167,.68+.158*j,-.261-.029*j,.012,.009,brass,'metal',6,H-.193)
      }
      for(let j=0;j<2;j++)mesh(slat,0,.68+.158*j,-.256-.029*j,color,'wood',-.193)
      if(sit)r.seat(0,.462,.035)
    })
  }
  function dining(){
    at(-4.08,0,-3.33,0,()=>{
      wall(0,.393,0,2.76,.787,1.16)
      shadow(0,.006,0,3.27,1.92,.73)
      for(const s of both){
        for(const t of both){
          box(s*1.118,.362,t*.414,.124,.724,.123,oak,'timber')
          shadow(s*1.118,.006,t*.414,.43,.43,.84)
          cyl(s*1.187,.223,t*.414,.022,.02,brass,'metal',6,0,0,H)
          beam([s*1.118,.257,t*.414],[s*.781,.72,t*.414],.074,.071,oak,'timber')
        }
        box(s*1.118,.216,0,.073,.09,1,oak,'wood')
        box(0,.643,s*.414,2.17,.132,.061,oak,'wood')
      }
      box(0,.219,0,2.29,.113,.09,oak,'timber')
      for(let j=0;j<5;j++){
        const z=.232*(j-2)
        box(0,.754,z,2.76,.076,.23,[oak,0xb48b71,0xac805e,oak,0xc28c59][j],'wood')
        for(const s of both)cyl(1.117*s,.792,z,.009,.003,cast,'iron',6)
      }
      // Brass butterfly stitches bridge a split end of the elm plank.
      for(const end of both){
        box(1.234,.7925,-.108+end*.023,.047,.002,.046,brass,'metal',0,.12)
        plane(1.234,.794,-.108+end*.027,.014,.009,cast,'metal',-H)
      }
      for(let i=0;i<4;i++)plane(1.112+.072*i,.7934,-.108+sin(i)*.005,.083,.005,0x422e20,'wood',-H,0,cos(i)*.058)
      seat(-.92,-.869,.127,0x56716b)
      seat(.024,-.986,.037,oak)
      seat(.95,-1.04,-.115,0x815c42,true)
      seat(-.708,1.04,PI+.171,0x6a4b32)
      seat(.448,.84,PI-.04,0x65684c)
      const places=[[-.93,-.34],[.974,-.314],[-.75,.351]]
      for(let i=0;i<places.length;i++){
        const [x,z]=places[i]
        at(x,.793,z,i===2?PI:rand()*.17,()=>{
          shadow(0,.002,0,.41,.39)
          const band=i===2?0x803c28:ink
          mesh(turned([[91,0,0x807561],[103,4,ivory],[155,22,ivory],[154,26,band],
            [148,25,ivory],[97,9,0xc4b391],[0,9,0x918369]],16),0,0,0,white,'metal')
          mesh(turned([[50,9,band],[54,17,band],[54,21,0x99856c],[84,52,ivory],
            [98,89,ivory],[99,92,band],[100,97,band],[101,102,ivory],[99,106,ivory],
            [94,105,0xf6ebce],[92,99,ivory],[87,79,0x935c38]],18),0,0,0,white,'metal')
          const portion=soup(k,0,.097,0,.092,2.19*i,'Lentil soup',i===2?null:()=>steam(0,.106,0,.191,.226,true))
          box(.22,.006,0,.102,.011,.216,0xae9e81,'cloth',0,.071)
          rod([.204,.016,-.094],[.228,.016,.059],.007,steel,'metal')
          ball(.231,.019,.071,.018,.006,.032,steel,'metal',7)
          mug(-.182,.001,.119,i===2?ink:ivory,i===1?()=>steam(-.182,.1,.119,.131,.196):null)
          if(i===1){
            r.use(0,.121,0,'Taste the soup',()=>r.cooker?'Hot tomato soup with lentils.':'The soup has gone cold.',1.9,'water',
              {at:[0,.103,0],taste:true})
            r.targets.at(-1).serving=portion
          }
        })
      }
      box(.487,.812,.28,.465,.037,.326,0xdfa965,'wood',0,-.13)
      // Scored country loaf flattened against the board, with crispy
      // ears on the slashes and a warmer heel. Crumbs follow the cut.
      k.serving('bread',()=>{
        shadow(.517,.832,.29,.419,.279,.73)
        const loaf=new T.SphereGeometry(1,24,10),lp=loaf.attributes.position
        const crust=new Float32Array(3*lp.count)
        for(let j=0;j<lp.count;j++){
          const u=lp.getX(j),v=lp.getY(j),w=lp.getZ(j)
          const score=Math.max(0,v)*Math.max(0,cos(17*u-4*w))**3
          const t=.82+.124*v+.05*sin(42*w+16*u)
          crust.set([t+.18*score,t+.23*score,t+.25*score],3*j)
          lp.setXYZ(j,.159*u,Math.max(0,.041+.063*v-.009*score+.0025*sin(18*u+4*w)),
            .096*w*(1+.04*sin(13*u)))
        }
        loaf.setAttribute('color',new T.BufferAttribute(crust,3))
        loaf.computeVertexNormals()
        food(k,loaf,'roll',.517,.831,.29,white,0,-.13)
      },'Country loaf')
      for(let j=0;j<12;j++){
        box(.328+.029*sin(8.2*j),.833,.278+.103*cos(4.8*j),.005,.004,.003,
          j%3?0xba793b:0xebca8a,'plain',0,2*j)
      }
      candle(.105,.794,-.037,.159)
      canteen(k,1.24,.792,.06)
      candle(.249,.794,.097,.09)
      k.light(.105,1.096,-.037,0xffa247,1.58,3.2);table=k.tableLamp=k.lights.at(-1)
      cyl(-.258,.905,.083,.061,.221,0x737e62,'metal',10,0,0,0,.046)
      cyl(-.258,1.042,.083,.027,.06,0x67847a,'metal',10)
      for(let j=0;j<12;j++){
        const a=j*2.38,x=-.258+.123*sin(a),z=.083+.105*cos(a),h=1.195+rand()*.174
        rod([-.258,1.059,.083],[x,h,z],.0025,0x898653,'plain',4)
        ball(x,h,z,.02,.024,.022,j%3?0xc58b37:ivory,'plain',5)
        plane(x*.55-.126,h-.092,z,.05,.093,0xb4ae83,'leaf',.06,a,1)
      }
      at(-1.112,0,0,0,()=>{
        cyl(0,3.004,0,.011,1.514,cast,'metal')
        cyl(0,3.738,0,.073,.029,brass,'metal',10)
        cyl(0,2.314,0,.052,.146,brass,'metal',10)
        cyl(0,2.184,0,.247,.154,0x5d5142,'metal',20,0,0,0,.078)
        cyl(0,2.102,0,.253,.018,brass,'metal',20)
        cyl(0,2.091,0,.226,.006,white,r.bulb,16)
        ball(0,2.073,0,.059,.068,.059,white,r.bulb)
        k.light(0,1.95,0,0xffc47a,4.51,5.01)
        k.lights.at(-1).control='lights'
      })
    })
  }
  k.stage('Refuge hearth',34)
  at(0,1.65,0,0,()=>{lounge();kitchen();dining()})
}
