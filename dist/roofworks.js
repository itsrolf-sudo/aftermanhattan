import * as T from 'three';

const pi=Math.PI, tau=pi*2, zinc=0xb2b0a6, cast=0x5d574f, black=0x211f1d, white=0xffffff;
const paints=[0x9fa7a4,0xb69e81,0xbbc0b3,0x989389,0x818d89];
const accents=[0x697e74,0x895c4b,0x75695b,0x577277,0x5c645f];

// Ventilation coils, baked enamel and warning labels share one sheet. The
// weather is strongest at the seams and below the mild steel fasteners.
function mechanicalSheet(k,r){
  return k.canvas(1024,1024,c=>{
    const fill=(color,...v)=>{c.fillStyle=color;c.fillRect(...v)};
    const text=(x,y,size,color,msg,width)=>{
      c.fillStyle=color;c.font='900 '+size+'px Arial, sans-serif';c.fillText(msg,x,y,width)
    };
    fill('#232322',0,0,1024,512);
    for(let j=0;j<1024;j+=5){
      fill(j%7?'#444440':'#323331',j,0,2,512);
      fill('#6b716d',j+2,0,.95,512)
    }
    for(let j=0;j<512;j+=9){
      fill('#151411a4',0,j,1024,3);fill('#b2b3a46b',0,j+3,1024,.8)
    }
    for(let j=0;j<1024;j+=53){
      fill('#18161366',j-3,0,12,512);
      fill('#918b7b',j,0,4,512);fill('#d6cbbc',j,0,1,512)
    }
    for(let y of [15,155,353,492]){
      fill('#181613bb',0,y,1024,12);fill('#827868',0,y,1024,6);fill('#c1b8ab',0,y,1024,2)
    }
    // Bent fins, localized oxide runoff under seams, and pollen
    // caught by the lower screen of the common coil stock.
    for(let j=0;j<24;j++){
      const x=(j*863)%948+31,y=28+(j*167)%422
      c.save();c.translate(x,y);c.rotate(.3*Math.sin(j))
      for(let i=-4;i<=4;i++){
        const len=13+17*Math.abs(Math.cos(i*2.73+j))
        for(let t=0;t<2;t++){
          c.strokeStyle=t?'#a5a79a66':'#130e04ba';c.lineWidth=1.6
          c.beginPath();c.moveTo(i*4+t,-len)
          c.bezierCurveTo(i*4+t,0,i*4+t+17,-8,i*4+t,len)
          c.stroke()
        }
      }
      c.restore()
    }
    const sill=c.createLinearGradient(0,376,0,512)
    sill.addColorStop(0,'#39220700');sill.addColorStop(.74,'#65441d71');sill.addColorStop(1,'#231b15bb')
    fill(sill,0,376,1024,136)
    fill('#ded9cf',0,513,1024,512);
    // Reuse the unused half of the enamel swatch. The stopped fan's
    // basket, static impeller and deep intake all read from this atlas.
    const shroud=c.createRadialGradient(370,630,12,380,647,118);
    shroud.addColorStop(0,'#282823');shroud.addColorStop(.77,'#191917');shroud.addColorStop(1,'#090806');
    fill(shroud,260,518,246,246);
    c.save();c.translate(383,641);
    for(let j=0;j<5;j++){
      c.rotate(tau/5);
      const blade=c.createLinearGradient(-34,0,19,16);
      blade.addColorStop(0,'#201e1a');blade.addColorStop(.76,'#665f53');blade.addColorStop(1,'#3c3931');
      c.fillStyle=blade;c.beginPath();c.moveTo(-9,9);
      c.quadraticCurveTo(-4,55,-52,89);c.quadraticCurveTo(-26,111,6,105);
      c.quadraticCurveTo(33,71,9,3);c.closePath();c.fill()
    }
    for(let m of [0,1]){
      c.save();c.translate(2*m-2,6-6*m);
      c.lineWidth=m?2:3;c.strokeStyle=m?'#88847b':'#050607af';
      for(let j=0;j<12;j++){
        c.beginPath();c.arc(0,0,17+9*j,0,tau);c.stroke();
      }
      for(let j=0;j<8;j++){
        c.rotate(pi/4);c.beginPath();c.moveTo(0,11);c.lineTo(0,119);c.stroke();
      }
      c.restore()
    }
    c.restore();
    // Water service decals and switchboard circuit labels use the same
    // exposure and corrosion mask as the host equipment.
    fill('#c6c0a0',260,770,246,107);
    fill('#255753',264,775,238,44);
    text(271,811,36,'#f9eecd','CISTERN   /   B',222);
    text(272,846,24,'#423f33','BOIL BEFORE USE',219);
    text(274,867,16,'#5d3b2d','FILTER REPLACED    06.17',218);
    for(let j=0;j<4;j++){
      const x=9+125*j;
      fill(['#405c5d','#904430','#313330','#977240'][j],x,887,121,126);
      text(x+10,914,19,'#efe9cc',['RADIO','PANTRY','PUMPS','SHELTER'][j],100);
      fill('#f3e6ba',x+9,920,100,2);
      text(x+11,999,84,'#e6dbc1',['01','02','03','04'][j],99)
    }
    // Water running down the folded lip mixes oxide with the underlying
    // enamel. Center the ridges away from labels so they stay readable.
    for(let x of [13,245]){
      fill('#746555',x,521,3,351);fill('#fbf6e3',x+3,521,3,350);
      for(let y of [531,734,858]){
        const rust=c.createLinearGradient(0,y,0,y+95);
        rust.addColorStop(0,'#9c4d1dcf');rust.addColorStop(1,'#9f521700');
        fill(rust,x-4,y,8,Math.min(95,878-y));
        fill('#462b1c',x-2,y,5,6)
      }
    }
    for(let [j,s] of ['ROOF EXIT','ELECTRICAL','HIGH VOLTAGE','NO ACCESS'].entries()){
      let x=524+(j%2)*248, y=524+Math.floor(j/2)*124;
      fill('#373733',x,y,242,120);fill('#ece6d6',x+4,y+4,234,112);
      fill(j==2?'#edab49':'#b02e1b',x+8,y+8,226,48);
      text(x+17,y+47,42,j==2?'#111111':'#ffffff',s,204);
      text(x+17,y+81,23,'#161617',['STAIR B','DC DISCONNECT','DANGER','STAFF ONLY'][j],199);
      text(x+17,y+104,16,'#33302e','ESSEX STREET     •     N.Y.C.',206)
    }
    fill('#1f464a',524,780,490,227);
    text(549,896,114,'#fcf3df','Harbor Air',428);
    text(555,948,33,'#d3cebc','COMMERCIAL SYSTEMS',415);
    text(555,986,25,'#d5c089','718   555   0163        •       AC  1800',405);
    for(let j=0;j<2300;j++){
      const x=r()*1024,y=r()*1024,w=.25+r()**4*8;
      fill(j%9?'#30291e14':'#9e542724',x,y,w,4+r()**3*141)
    }
    for(let j=0;j<420;j++){
      let x=r()*1024, y=r()*1024;
      if(j%2)x=r()>.5?502+r()*20:r()*24;
      if(j%3===0)y=1001+r()*23;
      let w=4+r()*19;
      fill('#73301633',x,y,w,.3+r()*62);
      for(let a=0;a<24;a++)fill(['#4c31169c','#924f25b7','#38281994','#bb5d35a5'][a%4],x+r()**2*w,y+(r()-.5)*w,.2+r()*5,1+r()*7)
    }
    for(let j=0;j<58000;j++)fill(j%2?'#dbdacc41':'#201c1836',r()*1024,r()*1024,.5+r()*2,.5+r()*3)
  },{roughness:.77,metalness:.28,normalMap:k.mats.iron.normalMap,roughnessMap:k.mats.iron.roughnessMap})
}

export function roofWorks(k,b,{maps,rod,cyl,line,jumper}){
  let seed=5631161+(b.i*1241+b.side)*53;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  if(!maps.mech)maps.mech=mechanicalSheet(k,r);
  const {at,mesh,plane,box,wall,beam,shadow}=k,near=b.hero,i=b.i,style=(i+2+b.side)%5;
  const patina=maps.patina,paint=paints[style];
  const uvRects=[[3,4,1016,501],[7,521,245,351],[524,524,242,120],[772,524,242,120],
    [524,648,242,120],[772,648,242,120],[524,780,490,227],[265,774,237,99],
    ...[0,1,2,3].map(j=>[12+125*j,890,115,120])];
  function stamp(type,x,y,z,w,h,tint=white,rx=0,ry=0,rz=0){
    const [u,v,U,V]=uvRects[type];
    const g=new T.PlaneGeometry(w,h);
    const uv=g.attributes.uv;
    for(let j=0;j<4;j++)uv.setXY(j,(u+U*uv.getX(j))/1024,1-(v+V*(1-uv.getY(j)))/1024);
    mesh(g,x,y,z,tint,maps.mech,rx,ry,rz)
  }
  function pipe(points,d,color,mat='metal'){
    for(let j=1;j<points.length;j++)rod(points[j-1],points[j],d,color,mat,7)
  }
  function panel(x,z,ang,ground){
    if(!near)return;
    const pt=(u,v,d)=>[x+u,1.15+v*Math.cos(ang)-d*Math.sin(ang),z+v*Math.sin(ang)+d*Math.cos(ang)];
    plane(...pt(0,0,.053),1.914,1.202,white,k.glazing('aged'),ang);
    box(...pt(.32,.27,-.079),.32,.18,.078,cast,'iron',ang);
    for(let s of [-1,1]){
      box(...pt(s*.978,0,.044),.035,1.257,.021,0xd1cbbd,'metal',ang);
      box(...pt(0,s*.62,.044),1.989,.031,.021,0xe3d9c4,'metal',ang);
      for(let j of [-1,1])cyl(...pt(j*.957,s*.615,.062),.017,.015,cast,'iron',6,ang+pi/2);
      line(pt(.349+s*.094,.199,-.1),[x-.86,.35+s*.124,z+.392],.27,.012,'iron',s===1?0x723822:black)
    }
    box(x-.86,.363,z+.431,.243,.352,.131,paint,'metal');
    stamp(3,x-.86,.423,z+.501,.176,.088);
    // Rubber cable glands and isolator under the PV array. A second
    // hanging lead bows in wind while the fuse box stays fixed to the leg.
    for(let s of [-1,1]){
      cyl(x-.86+.069*s,.543,z+.42,.025,.044,cast,'iron',7);
      box(x-.86+.056*s,.315,z+.506,.043,.019,.014,s<0?0xa94b28:0x718672,'metal')
    }
    jumper(pt(.21,.207,-.113),[x-.791,.569,z+.421],.258,0x342e29,.014);
    box(x-.832,.329,z+.365,.219,.249,.064,cast,'iron');
    for(let u of [-1,1])for(let v of [-.43,.39])box(x+.86*u,ground+.04,z+v,.183,.079,.18,0x8b847b,'concrete');
  }
  function condenser(x,z,fan){
    at(x,0,z,0,()=>{
      box(0,.564,0,1.61,.783,1.201,paint,'metal');
      for(let u of [-.69,.69])box(u,.087,0,.174,.17,1.32,cast,'iron');
      box(0,.182,0,1.65,.062,1.24,zinc,patina);
      box(0,.95,0,1.66,.081,1.27,paint,'metal');
      for(let j=0;j<(near?4:2);j++){
        let wide=j%2===0,w=wide?1.61:1.2;
        at(0,0,0,-j*pi/2,()=>{
          const d=wide?.609:.815;
          stamp(0,j===0?-.203:0,.57,d,w-(j===0?.488:.094),.668,0xc4c7bf);
          if(!near)return;
          for(let u of [-w*.5+.021,0,w*.5-.021])box(u,.559,d+.009,.054,.716,.03,paint,'metal');
          for(let y of [.239,.89])box(0,y,d+.003,w,.036,.028,paint,'metal');
        })
      }
      stamp(1,.57,.566,.626,.391,.725,paint);
      stamp(6,.57,.795,.629,.305,.144);
      stamp(4,.57,.497,.629,.23,.113);
      if(fan)cyl(0,.994,0,.486,.035,black,'iron',20);
      else{
        // Retain the raised hub and stand-off ring, bake the wire mesh
        // and stationary impeller into the recess, including wire shadows.
        const screen=new T.CircleGeometry(.495,near?22:16),uv=screen.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(265+236*uv.getX(j))/1024,1-(523+236*(1-uv.getY(j)))/1024);
        mesh(screen,0,1.049,0,white,maps.mech,-pi/2);
      }
      shadow(0,.015,0,2.44,2.33,.83);
      wall(0,.536,0,1.658,1.07,1.277);
      k.floor(0,.99,0,1.66,1.27,'metal');
      if(near){
        // Folded service cover with captive hex screws and drain slots.
        // Run the thermostat loom through a weatherproof gland.
        box(.57,.24,.636,.407,.028,.049,0x7a6e60,patina);
        for(let u=.436;u<.718;u+=.048){
          plane(u,.698,.628,.03,.011,0x332721,'iron')
          plane(u,.705,.629,.031,.004,zinc,'metal')
        }
        box(.867,.534,-.319,.171,.343,.295,0xb4aba0,patina);
        stamp(3,.956,.578,-.319,.212,.103,white,0,pi*.5);
        pipe([[.875,.399,-.326],[.875,.235,-.326],[.917,.148,-.403],[1.016,.126,-.596],[1.016,.017,-.596]],.019,black,'iron');
        shadow(.703,.02,.02,1.109,1.771,.75);
        shadow(-.699,.02,.02,1.103,1.774,.73);
        const ring=new T.CylinderGeometry(.488,.504,fan?.144:.113,22,1,true);
        mesh(ring,0,fan?1.057:1.036,0,0x8e8883,'metal');
        if(!fan)mesh(new T.TorusGeometry(.488,.012,4,22),0,1.089,0,cast,'metal',pi*.5);
        for(let u of [.409,.732])for(let y of [.25,.9])cyl(u,y,.632,.014,.014,cast,'metal',6,pi/2);
        // Removable inspection port, quarter-turn isolator and tethered
        // latch. A corroded paper data strip is still visible below it.
        const red=style%2?0xa36327:0x993a22;
        box(.574,.385,.639,.261,.074,.028,0x474237,'metal');
        for(let j=0;j<5;j++){
          const u=.473+j*.052;
          cyl(u,.385,.665,.018,.029,j===4?red:0x9e9786,'metal',6,pi*.5)
        }
        cyl(.956,.466,-.328,.047,.071,black,'iron',8,0,0,pi*.5);
        box(1,.469,-.334,.033,.077,.13,red,'metal',.39);
        for(let u of [.391,.765])for(let y of [.317,.573,.853])
          cyl(u,y,.637,.012,.017,0x985d39,'metal',6,pi*.5);
        box(.716,.588,.665,.022,.14,.058,zinc,'iron');
        box(.718,.569,.701,.031,.104,.044,0x766c52,'metal',0,0,-.09);
        // A sheltered service loop hangs off the rear panel. The conduit's
        // two swaged fittings terminate at the panel and the disconnect.
        jumper([.891,.394,-.229],[.661,.617,-.601],.238,0x302e2a,.016);
        for(let u of [-.731,-.298,.183,.674]){
          box(u,.173,.641,.063,.115,.047,0x8f7049,patina);
          cyl(u,.188,.681,.017,.036,zinc,'metal',6,pi*.5)
        }
        // Two line sizes identify the copper liquid line and the insulated return.
        for(let j=0;j<2;j++){
          const a=.532+.126*j,y=.315+.043*j,v=.778+.083*j;
          const d=j?.032:.017;
          pipe([[a,y,.619],[a,y,.719],[a,y-.047,v],[a,.183,v],[a-.091,.096,v],[-.541,.096,v],[-.695,.034,v]],d,j?0x252220:0xc68155);
          cyl(a,y,.68,.042,.058,0xae844c,'metal',6,pi/2);
          cyl(-.69,.04,v,.071,.084,cast,patina,8)
        }
        for(let u of [-.402,.252])box(u,.092,.815,.035,.132,.239,zinc,'iron');
        if(i===1||i===2){
          // Pressure dials on a low manifold fastened to both valves.
          for(let j=0;j<2;j++){
            const x=.525+j*.129,z=.786+j*.055;
            rod([x,.316+.04*j,z],[x,.515,z],.011,0xb08a5a,'metal');
            cyl(x,.531,z,.048,.045,j===0?0x8e3625:0x304b63,'metal',10,pi*.5);
            cyl(x,.531,z+.026,.038,.009,0xe2d5b8,'metal',9,pi*.5);
            rod([x,.531,z+.034],[x+(j===0?.021:-.016),.55,z+.034],.003,black,'iron');
          }
        }
      }
      if(!fan){
        if(!near)mesh(new T.CylinderGeometry(.49,.504,.108,16,1,true),0,1.039,0,cast,'metal');
        cyl(0,1.071,0,.079,.044,cast,'metal',10);
        for(let j=0;j<2;j++){
          let a=j*pi*.5;
          rod([-.5*Math.sin(a),1.092,-.5*Math.cos(a)],[.5*Math.sin(a),1.092,.5*Math.cos(a)],.009,black,'iron');
        }
      }
    });
  }

  function border(x,z,w,d,h){
    const horizontal=w>d,n=Math.max(1,Math.round((horizontal?w:d)/1.18));
    // Joints and pitch pockets break the old, continuous strip of coping.
    if(!near){box(x,h+.045,z,w+.035,.09,d+.035,0xb9b5aa,'concrete');return}
    at(x,h,z,horizontal?0:pi*.5,()=>{
      const width=(horizontal?w:d)+.05,depth=(horizontal?d:w)+.059;
      box(0,.009,0,width,.033,depth-.012,0x63594c,'concrete');
      for(let j=0;j<n;j++){
        let u=width*((j+.5)/n-.5),v=width/n;
        const shade=[0xb7ab9d,0xacaaa4,0xd0cbc1,0xa8a598][Math.floor(r()*4)];
        box(u,.056,0,v-.012,.081+r()*.008,depth,shade,'concrete',0,.008-r()*.016);
        if(r()<.25){
          const aa=u+v*.248;
          plane(aa,.102,.049,.009,.22,0x534b42,'plain',-pi*.5,0,.267);
          plane(aa+.041,.102,-.063,.009,.065,0x352d27,'plain',-pi*.5,0,.6)
        }
      }
      // Asphalt flashing runs up inside the parapet, pooled with mastic at its foot.
      const inside=horizontal?(z< -5?1:-1):Math.sign(x);
      box(0,.073-h,inside*(depth*.5-.02),width,.14,.049,0x46423a,'roof');
      box(0,.009-h,inside*(depth*.5+.023),width,.019,.105,0x44423d,'roof');
    })
  }
  function roof(){
    // A staggered three-foot membrane with heat-welded seams. Keep the
    // height below wood platforms, foot colliders and contact shadows.
    {
      // Repaired roll joints continue over the back roofs. The end joint
      // is clipped to the inside of the parapet instead of spilling over.
      const offset=.09+(near?r():(style+.5)*.2)*.64;
      for(let j=0;j<12;j++){
        const x=-5.79+offset+j*.948,w=Math.min(.937,5.764-x);
        const seam=-1-(near?r():((i+j*7)%13)/13)*9;
        plane(x,.009,-5.47,.031,10.51,0x57534a,'roof',-pi/2);
        if(near)plane(x+.022,.009,-5.47,.009,10.47,0x97917c,'roof',-pi/2);
        plane(x+w*.5,.01,seam,w,.024,0x4c4741,'roof',-pi/2)
      }
    }
    if(near){
      for(let j=0;j<6;j++){
        const u=-4.6+r()*9,v=-2-r()*7,w=.54+r()*.91,d=.6+r()*.651;
        plane(u,.012,v,w+.101,d+.1,0x514b44,'roof',-pi/2);
        plane(u,.014,v,w,d,0x877d71,'roof',-pi/2)
      }
    }
    for(let s of [-1,1]){
      const x=4.919*s,z=-9.93;
      const pool=new T.CircleGeometry(1,near?37:15);
      const p=pool.attributes.position;
      // A dark damp band below the reflected surface. Follow
      // the irregular splash outline, including the runoff toward the pipe.
      const mark=new T.CircleGeometry(1,near?37:15),edge=mark.attributes.position;
      const uv=mark.attributes.uv,shade=new Float32Array(edge.count*3);
      shade.set([.17,.145,.105]);uv.setXY(0,.5,.5);
      for(let j=1;j<p.count;j++){
        // The water follows a low channel in the felt. Keep the outline
        // correlated between samples so the edge reads as pooled runoff.
        const a=tau*(j-1)/(p.count-2),f=.80+.14*r()+.104*Math.sin(a*3+i)+.066*Math.cos(a*5+s),
          u=p.getX(j),v=p.getY(j);
        const dx=Math.min(.824,(u*s<0?1.95:1)*f*u*s)*s,dz=.546*v*f;
        p.setXYZ(j,dx,dz,0);
        const w=1.114+.044*Math.sin(j*2.63),ox=Math.min(.825,s*dx*w)*s;
        edge.setXYZ(j,ox,dz*w,0);uv.setXY(j,.5+ox*.5,.5+dz*w*.5);
        const wet=.68+.15*Math.sin(a*6+s);
        shade.set([wet,wet*.92,wet*.72],j*3)
      }
      for(const a of [p,edge,uv])a.copyAt(a.count-1,a,1);
      mark.setAttribute('color',new T.BufferAttribute(shade,3));
      mesh(mark,x,.015,z,white,'roof',-pi*.5);
      mesh(pool,x,.017,z,0x9aaeb0,k.glazing('pond'),-pi*.5);
      cyl(x,.017,z,.22,.027,cast,patina,11);
      cyl(x,.036,z,.145,.014,black,'iron',11);
      if(near){
        for(let j=-3;j<=3;j++)box(x+.04*j,.053,z,.017,.014,Math.sqrt(.092-.0064*j*j),0x73695c,'iron');
        for(let d of [-.177,.177])cyl(x+d,.037,z,.016,.02,0x8f795f,'metal',6)
      }
      // Wind-blown leaves lodge against the downspout. The raised ends
      // use the same gust signal as the garden, the roots stay in the water.
      const fallen=maps.fallen||(maps.fallen=maps.pinned(new T.PlaneGeometry(.068,.124,1,2),1));
      for(let j=0;j<(near?28:4);j++){
        const a=r()*tau,u=.22+r()*.55;
        const w=.028+r()*.053,h=.039+r()*.035,X=x+u*Math.cos(a),Z=z+u*Math.sin(a);
        if(j%3===1){
          mesh(fallen,X,.021,Z,j%2?0xbe6938:0xd1a350,maps.garden,-pi*.5,0,a+.54)
        }else plane(X,.022,Z,w,h,[0x9f8d65,0x695b45,0x554832,0x85805b][j%4],'concrete',-pi*.5,0,a)
      }
    }
    if(!near)condenser(4.417,-8.31,false);
    else if(i===0&&b.side===-1)condenser(-4.635,-6.037,false);
    else if(i===3&&b.side===1)condenser(4.193,-6.417,false);
    // Brick flue with individual terracotta liners, flared concrete crown
    // and a galvanized stack. Locations leave the escape openings clear.
    if(i!==1&&i!==2){
      const u=i>=4?-2.69:4.907;
      at(u,0,-9.972,0,()=>{
        const h=1.25+r()*.94;
        box(0,h*.5,0,.84,h,.586,0x998375,'brick2');
        box(0,.116,0,.89,.228,.631,0x514d4a,'roof');
        box(0,h,0,.961,.123,.696,0xa8a195,'concrete');
        for(let j of [-1,1]){
          if(!near){
            cyl(j*.202,h+.18,0,.16,.28,0xb4714f,'concrete',8);
            cyl(j*.202,h+.325,0,.122,.019,black,'iron',8);
            continue
          }
          // Hollow smoke-blackened clay stack, flared lip and a chipped
          // patch at the weather edge. Darken toward the throat.
          const throat=[[.151,0,.52],[.15,.212,1],[.17,.233,.87],[.167,.27,.73],
            [.126,.27,.51],[.12,.202,.16],[.119,.012,.034],[0,.012,.022]];
          const liner=new T.LatheGeometry(throat.map(([r,y])=>new T.Vector2(r,y)),12);
          const p=liner.attributes.position,shade=new Float32Array(3*p.count);
          for(let n=0;n<p.count;n++){
            const section=n%throat.length,wedge=Math.floor(n/throat.length),f=throat[section][2];
            const chip=section>=3&&section<=4&&wedge===5+style+j;
            if(chip)p.setY(n,p.getY(n)-.031);
            shade.fill(f*(chip?.57:1),n*3,n*3+3)
          }
          liner.setAttribute('color',new T.BufferAttribute(shade,3));
          liner.computeVertexNormals();
          mesh(liner,j*.202,h+.059,0,j>0?0xb07459:0x965437,'concrete')
        }
        wall(0,h*.5,0,.926,h+.253,.637);
        shadow(0,.018,0,1.55,1.47,.83)
      });
    }
  }
  function whirly(x,y,z){
    at(x,y,z,0,()=>{
      box(0,.028,0,.69,.056,.69,zinc,'metal');
      cyl(0,.217,0,.282,.392,0xa5a7a6,'metal',13,0,0,0,.195);
      cyl(0,.429,0,.219,.062,cast,'iron',14);
      cyl(0,.617,0,.226,.343,0x242524,'metal',13);
      const vane=new T.PlaneGeometry(1,1,1,4),p=vane.attributes.position,shade=new Float32Array(3*p.count);
      for(let j=0;j<p.count;j++){
        const u=p.getX(j)+.5,v=p.getY(j)+.5;
        const a=(u+v)*.356;
        const radius=.212+Math.sin(v*pi)*.139+u*.043;
        p.setXYZ(j,radius*Math.sin(a),.444+.402*v,radius*Math.cos(a));
        shade.fill((.39+.64*u)*(.64+.36*Math.sin(v*pi)),j*3,j*3+3)
      }
      vane.setAttribute('color',new T.BufferAttribute(shade,3));
      vane.computeVertexNormals();
      for(let j=0;j<19;j++)mesh(vane,0,0,0,j%4===0?0x867e74:0xbbb8b1,'metal',0,j*tau/19);
      cyl(0,.852,0,.25,.096,0xc2b9a7,'metal',17,0,0,0,.072);
      cyl(0,.918,0,.037,.06,cast,'iron',6)
    })
  }
  function bulkhead(x,z,w,h,d){
    const end=z+d*.5;
    at(x,0,end,0,()=>{
      const face=accents[style];
      if(near){
        // Shoots follow a wet expansion joint up the brick return and
        // drape over the coping. No separate animated vine draw calls.
        for(let j=0;j<3;j++){
          let u=1.26+.11*j;
          let y=h+.179,v=.018;
          for(let l=0;l<(j===0?12:j===1?21:9);l++){
            const a=u+.143*(r()-.5),c=y-.083-.076*r(),d=.091+.041*r();
            rod([u,y,v],[a,c,d],.012,0x65592d,'plain');
            for(let q of [-1,1]){
              let size=.107+.119*r();
              plane(a+.055*q,c,d+.03,size*.705,size,0xb3c392,maps.garden,.15+r()*.84,.83*(r()-.5),q*(1.916+.651*r()))
            }
            u=Math.min(w*.5-.03,Math.max(.99,a));y=c;v=d
          }
        }
      }
      box(-.27,1.15,.058,1.112,2.3,.139,0x252626,'iron');
      box(-.27,1.109,.104,1,2.19,.072,face,'metal');
      stamp(1,-.27,1.11,.141,.983,2.172,face);
      stamp(2,-.27,1.562,.145,.368,.184);
      stamp(8+((2*i+(b.side>0?1:0))%4),.776,1.317,.209,.189,.191,0xede2ca,0,0,.014*b.side);
      box(-.27,.285,.147,.989,.334,.01,zinc,patina);
      box(-.27,.058,.135,1.259,.122,.393,0x9a978b,'concrete');
      box(-.27,2.336,.069,1.544,.147,.221,0xaea18e,'concrete');
      box(-.27,2.409,.116,1.589,.031,.266,cast,'iron');
      for(let u of [-.794,.254])box(u,1.156,.148,.062,2.219,.043,face,'metal');
      cyl(-.662,1.046,.163,.049,.071,0x998e75,'metal',9,pi/2);
      rod([-.677,1.046,.21],[-.509,1.046,.21],.023,zinc,'metal');
      box(.776,1.484,.091,.484,.699,.194,0xa59882,'metal');
      box(.776,1.488,.186,.447,.638,.043,zinc,patina);
      stamp(4,.776,1.579,.209,.243,.122);
      cyl(.758,2.313,.062,.044,.995,cast,'metal',7);
      cyl(.761,.582,.062,.046,1.171,cast,'metal',7);
      if(near){
        // Overhead closer with a two-link arm, push plate and field repair
        // strap across the damaged corner. This is a sealed utility room.
        box(.061,2.099,.167,.281,.105,.054,0x7e7a70,'metal');
        rod([.104,2.138,.183],[.045,2.2,.316],.015,cast,'iron');
        rod([.045,2.2,.316],[-.228,2.256,.156],.013,zinc,'metal');
        cyl(.042,2.198,.318,.023,.035,0x8a7053,'metal',7);
        box(-.657,1.113,.146,.137,.338,.011,zinc,patina);
        box(-.624,1.986,.156,.326,.042,.027,0x6a5640,'iron',0,0,.738);
        for(let y of [.1,.401])for(let u of [-.698,-.243,.178])
          cyl(u,y,.157,.009,.014,cast,'metal',6,pi*.5);
        box(-.27,.694,.153,.517,.382,.032,cast,'metal');
        stamp(0,-.27,.692,.174,.48,.34);
        for(let j=0;j<7;j++)box(-.27,.54+.05*j,.194,.479,.021,.039,face,'metal',.463);
        for(let y of [.414,1.051,1.948])cyl(.254,y,.17,.018,.163,zinc,'metal',7);
        box(-.27,2.539,.113,.548,.133,.232,0x413f39,'metal');
        box(-.27,2.497,.162,.497,.081,.176,white,k.glow(0xffcc75,2.2));
        pipe([[-.01,2.55,.119],[.517,2.55,.092],[.614,2.448,.092],[.614,1.723,.092]],.019,cast);
        for(let u of [.877,.945]){
          cyl(u,.61,.133,.018,1.218,zinc,'metal',7);
          for(let y of [.256,.917])box(.873,y,.151,.213,.044,.057,0x958979,'iron')
        }
        // Offset stiles on the service face, turned over the cap.
        for(let u of [-1.45,-.926]){
          pipe([[u,.14,.132],[u,h+.646,.149],[u,h+.789,.047],[u,h+.789,-.351],[u,h+.108,-.351]],.027,0x896f56,'iron');
          for(let y of [.229,h*.5,h-.141])rod([u,y,0],[u,y,.14],.029,cast,'iron')
        }
        box(-1.188,1.773,.158,.38,.279,.016,cast,patina);
        stamp(5,-1.188,1.773,.169,.361,.18);
        for(let y=.251;y<h+.331;y+=.274)rod([-1.45,y,.141],[-.926,y,.141],.02,0xa39179,'metal');
        line([.746,2.627,.072],[1.522,2.497,.051],.327,.017);
        line([1.522,2.497,.051],[w*.5,2.482,-1.989],.137,.017)
      }
      const top=h+.135;
      at(-.383,top,-d*.61,0,()=>{
        // Glazed smoke hatch with a folded lead curb and interior steel ribs.
        box(0,.098,0,1.411,.187,1.073,0x746b5f,'metal');
        box(0,.2,0,1.383,.084,1.036,0x2e3532,'iron',-.12);
        plane(0,.247,0,1.34,1.02,0xc8cdca,k.glazing('aged'),-pi/2-.12);
        for(let x of [-.667,-.223,.223,.667])box(x,.259,0,.039,.05,1.056,zinc,'metal',-.12);
        for(let j of [-1,1])box(0,.259+j*.062,j*.515,1.388,.062,.045,zinc,'metal',-.12)
      });
      if(near)whirly(.91,top,-d*.69);
      cyl(.896,top+.447,-.601,.146,.917,0xc6bead,'metal',11);
      cyl(.896,top+.926,-.601,.189,.099,cast,'iron',11);
      cyl(.896,top+1.045,-.601,.161,.198,0x39362f,'metal',11);
      cyl(.896,top+1.163,-.601,.247,.103,zinc,'metal',11,0,0,0,.017);
      if(near){
        for(let y of [.08,.235,.797])cyl(.896,top+y,-.601,.164,.057,cast,'iron',11);
        // Aged sheet-metal return duct and cleats on the end wall.
        at(-w*.5,0,-d*.548,-pi/2,()=>{
          box(0,h*.596,.212,.677,h*.815,.39,0x93897b,'metal');
          wall(0,h*.596,.212,.677,h*.815,.406);
          stamp(1,0,h*.596,.412,.672,h*.809,0xa9a69e);
          for(let j=0;j<4;j++)box(0,h*(.22+.249*j),.219,.737,.057,.44,cast,'iron');
          box(0,.759,.414,.581,.385,.054,cast,'iron');
          stamp(0,0,.759,.444,.55,.34)
        })
      }
    });
  }

  function aerial(x,z){
    if((i===1||i===2)&&b.side>0)return;
    at(x,0,z,style*.278-.67,()=>{
      if(near){
        // Front and rear of a pressed aluminum reflector with an offset LNB.
        const g=new T.CircleGeometry(.522,21);
        const p=g.attributes.position;
        p.setZ(0,-.14);g.computeVertexNormals();
        mesh(g,0,2.644,.19,zinc,'metal',-.531);
        const ix=g.index.array;
        for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+2]]=[ix[j+2],ix[j]];
        g.computeVertexNormals();
        mesh(g,0,2.644,.19,0x79756d,'metal',-.531);
        mesh(new T.TorusGeometry(.522,.014,3,21),0,2.644,.19,cast,'metal',-.531);
        pipe([[0,2.36,0],[0,2.144,.424],[0,2.339,.792],[0,2.632,.796]],.029,0x898172);
        cyl(0,2.662,.783,.062,.231,0xafa895,'metal',8,pi*.5+.267);
        line([0,2.623,.785],[0,1.706,0],.622,.012);
        for(let j=0;j<3;j++)box(0,2.154+.533*j,0,.091,.068,.133,0xbca584,'iron')
      }
      box(.079,1.269,0,.254,.417,.198,paint,'metal');
      stamp(3,.079,1.323,.105,.182,.093);
      cyl(.081,.667,.013,.021,1.16,black,'iron',5);
      rod([0,4.417,-.87],[0,4.417,.942],.019,0xbab6aa,'metal');
      for(let j=0;j<7;j++)rod([-.37,4.437,-.781+j*.268],[.37,4.437,-.781+j*.268],.012,zinc,'metal')
    })
  }
  function tank(s,base,H,R){
    if(!near)return;
    for(let u of [-1,1])for(let v of [-1,1]){
      box(1.222*s*u,.256,1.222*s*v,.364,.046,.364,cast,'iron');
      shadow(1.23*s*u,.016,1.23*s*v,.91,.91,.65);
      for(let a of [-1,1])cyl((1.222*s+.13*a)*u,.307,(1.222*s+.124)*v,.033,.071,zinc,'iron',6);
      const top=base-.38;
      box(s*u,top,s*v,.277,.444,.262,cast,patina);
      for(let j=0;j<2;j++)cyl(s*u,top-.126+j*.235,(s+.139)*v,.039,.042,zinc,'iron',6,pi/2)
    }
    for(let j of [-1,1])box(0,base-.176,1.066*s*j,2.941*s,.171,.213,0x998470,'iron');
    for(let angle of [-.383,pi*.67,pi*1.227])at(0,0,0,angle,()=>{
      for(let t of [.015,.101,.22,.36,.52,.71,.89,.987]){
        box(0,base+t*H,R+.066,.208,.113,.074,0x8e7d66,patina);
        rod([-.15,base+t*H,R+.113],[.15,base+t*H,R+.113],.018,0x847566,'metal');
      }
    });
    const re=R*1.093;
    mesh(new T.CylinderGeometry(re,re,.099,32,1,true),0,base+H,0,0x645c54,'iron');
    // Isolator and flanges on the downfeed.
    cyl(.4,.821,.7,.154,.244,0x635443,patina,12);
    for(let y of [.685,.963])cyl(.4,y,.7,.175,.044,cast,'metal',12);
    cyl(.4,.823,.893,.041,.255,zinc,'metal',9,pi/2);
    mesh(new T.TorusGeometry(.144,.023,5,17),.4,.823,1.021,0xb2351f,'iron');
    for(let j=0;j<3;j++)rod([.4,.823,1.022],[.4+.147*Math.cos(j*tau/3),.823+.147*Math.sin(j*tau/3),1.022],.018,0x9d3821,'iron');
    // An emergency overflow feeds the roof drain through a screened
    // elbow. Offset saddle clamps stand clear of every tank hoop.
    at(0,0,0,-.82,()=>{
      const v=R+.195;
      pipe([[0,base+H-.24,R-.05],[0,base+H-.24,v-.058],[0,base+H-.33,v],
        [0,base-.11,v],[0,base-.31,v-.199],[0,base-.31,1.159*s],[0,.19,1.159*s]],.053,0xbcc2b9,patina);
      for(let f of [.15,.58,.833]){
        const h=base+H*f;
        rod([0,h,R],[0,h,v],.025,cast,'iron');
        cyl(0,h,v,.068,.083,0x968474,'metal',8)
      }
      box(0,.073,1.159*s,.33,.132,.271,0x76685c,'concrete');
      cyl(0,.149,1.159*s,.107,.058,0x766b5e,'iron',8);
    });
    // Handwheel, threaded union and patched section of insulated water
    // line running from a second tap to the roof penetration.
    at(0,0,0,pi*.5,()=>{
      const d=1.094*s;
      pipe([[-.7,.649,.4],[-.7,.649,d],[-.7,.649,d+.094],[-.7,.093,d+.094]],.042,0x797d74,patina);
      for(let v of [.472,d-.127,d+.029])cyl(-.7,.649,v,.062,.05,zinc,'metal',7,pi*.5);
      for(let u of [-.026,.028])cyl(-.7,.364+u,d+.094,.053,.035,0x927b54,'metal',9);
      cyl(-.7,.093,d+.094,.112,.171,cast,'iron',9);
      rod([-.7,.649,d+.006],[-.7,.79,d+.006],.019,zinc,'metal');
      box(-.625,.797,d+.006,.208,.036,.048,0x993f21,'iron');
    });
    // Float level indicator on the exposed face with a weighted guide.
    at(0,0,0,.542,()=>{
      for(let u of [-.064,.064])rod([u,base,R+.127],[u,base+H,R+.127],.012,zinc,'metal');
      for(let j=0;j<11;j++)box(0,base+H*(.042+.091*j),R+.128,.146,.033,.051,j%2?0xb88a62:zinc,'iron');
      for(let h of [base,base+H])box(0,h,R+.064,.224,.068,.173,0x61584f,'metal');
      box(0,base+H*(.38+r()*.408),R+.164,.167,.124,.079,0xba4124,'metal')
    })
  }
  function mast(){
    // Strain relief, molded gland nuts and a switched 48 V supply.
    for(let j=0;j<6;j++)cyl(0,1.618+.025*j,0,.082,.021,j%2?0xb68d62:0xd7bb86,'rope',11);
    rod([-.033,1.724,.068],[-.074,1.604,.088],.016,0xa98361,'rope');
    rod([-.074,1.604,.088],[-.07,1.488,.075],.014,0xbe9867,'rope');
    cyl(0,.174,0,.097,.175,0x96897a,patina,9);
    at(-.196,1.208,0,-pi/2,()=>{
      box(.002,0,-.004,.267,.377,.009,0xc6c2b1,'metal');
      stamp(1,0,0,.002,.257,.367,0xc4c7b4);
      plane(0,.056,.005,.195,.077,white,maps.mark);
      for(let u of [-.114,.114]){
        for(let y of [-.164,.162])cyl(u,y,.011,.009,.013,0xc7ad88,'metal',6,pi/2);
        for(let y of [-.093,.112])cyl(u*1.164,y,-.026,.014,.083,0x827a6e,'metal',8)
      }
      for(let u of [-.081,0,.081]){
        cyl(u,-.039,.007,.021,.012,0x8a8876,'metal',9,pi/2);
        cyl(u,-.217,-.084,.032,.049,0xaca593,'metal',6);
        cyl(u,-.247,-.084,.023,.021,black,'iron',6)
      }
      for(let j=0;j<9;j++)box(-.096+j*.0115,-.121,.007,.006,.047,.006,cast,'iron');
      box(.061,-.121,.007,.072,.052,.017,black,'metal');
      box(.061,-.121,.018,.051,.034,.013,0xc55523,'metal',.157);
      for(let u of [-1,1])box(u*.151,0,-.112,.012,.388,.157,0x8f8779,'metal')
    })
  }
  return {border,roof,bulkhead,condenser,tank,panel,aerial,mast,stamp};
}
