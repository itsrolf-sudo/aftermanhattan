import {roofWorks} from './roofworks.js'
import {camp} from './camp.js'
import {turned} from './handling.js'
import {food as produce,foodMaterial} from './food.js'
import {service} from './access.js'
import * as T from 'three';

const pi=Math.PI, tau=2*pi, white=0xffffff, iron=0x675950, black=0x282623, zinc=0xb6b3a2;
const roofMaterials=new WeakMap();
function localRandom(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// Bands and thin stems meet other surfaces at each end. Only emit their
// visible sides. kit.mesh copies these scratch attributes into static batches.
const tubes=new Map(),axis=new T.Vector3(0,1,0),delta=new T.Vector3(),rotation=new T.Quaternion();
function sleeve(radius,length,n) {
  if(!tubes.has(n)){
    const g=new T.CylinderGeometry(1,1,1,n,1,true);
    tubes.set(n,{g,origin:g.attributes.position.array.slice()});
  }
  const {g,origin}=tubes.get(n),a=g.attributes.position.array;
  for(let j=0;j<a.length;j+=3){
    a[j]=origin[j]*radius;a[j+1]=origin[j+1]*length;a[j+2]=origin[j+2]*radius;
  }
  return g;
}
function materials(k) {
  const r=k.rand;
  function weather(c,w,h,n=48000) {
    for(let j=0;j<n;j++) {
      c.fillStyle=r()>.4?'rgba(28,23,20,.11)':'rgba(228,223,203,.15)';
      c.fillRect(r()*w,r()*h,1+r()*2,1+r()*3);
    }
  }
  const weave=k.composite(512,512,(c,w,h)=>{
    c.fillStyle='#eeeadd'; c.fillRect(0,0,w,h);
    for(let j=0;j<6;j++) {
      let y=30+r()*390,x=r()*375;
      c.fillStyle=['#e5dcca','#b7af98','#d5cbba'][j%3]; c.fillRect(x,y,88,54);
      c.strokeStyle='#84745f';c.setLineDash([3,2]);c.strokeRect(x+2,y+2,84,50);
    }
    for(let p=0;p<2;p++){
      c.strokeStyle='#887c6a';c.setLineDash([]);c.lineWidth=4;
      for(let x of [5,170,341,507]) {
        c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();
        c.fillStyle='#eee6d9';for(let j=0;j<h;j+=5)c.fillRect(x,j,1,3);
      }
      c.strokeStyle='#4e453a55'; c.lineWidth=1;
      for(let x=0;x<w;x+=3) {c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
      c.translate(512,0); c.rotate(pi*.5);
    }
    weather(c,w,h,65000);
  },{roughness:.91,side:T.DoubleSide});
  const solar=k.canvas(512,320,(c,w,h)=>{
    c.fillStyle='#c4c3c2'; c.fillRect(0,0,w,h);
    for(let i=0;i<10;i++)for(let j=0;j<6;j++){
      const a=i*w/10,b=j*h/6;
      c.fillStyle=['#133452','#203857','#141e34','#1b2c41','#2d3f5d'][Math.floor(r()*5)];
      c.beginPath();c.roundRect(a+.73,b+.76,w/10-1.46,h/6-1.52,6.8);c.fill();
      c.fillStyle='#b3bbd224';for(let s=2;s<52;s+=2) c.fillRect(a+2,b+s,47,.7);
      c.fillStyle='#ccd2ceb2'; for(let s=9;s<51;s+=17)c.fillRect(a+s,b+1,.84,52);
    }
    weather(c,w,h,16500);
    const f=localRandom(9168);
    for(let j=0;j<410;j++){
      const u=w*f(),v=h*f(),radius=1+45*f()**3;
      const bloom=c.createRadialGradient(u,v,.1,u,v,radius);
      bloom.addColorStop(0,j%2?'#f3f5f813':'#04081125');bloom.addColorStop(1,'#17244100');
      c.fillStyle=bloom;c.fillRect(u-radius,v-radius,2*radius,2*radius)
    }
    // The encapsulant splits inside a damaged cell. Short secondary cracks
    // branch from the same impact and stop at the row of busbars.
    for(let j=0;j<7;j++){
      c.save();c.translate(434,236);c.rotate(j*.872+.11);
      c.beginPath();c.moveTo(0,0);
      let x=0,y=0;
      for(let n=0;n<7+j%3;n++){
        x+=2+f()*3.4;y+=(f()-.5)*4.8;c.lineTo(x,y);
        if(n===2||n===5){
          c.lineTo(x+7,y+9*f());c.moveTo(x,y)
        }
      }
      c.lineWidth=1.5;c.strokeStyle='#080e197e';c.stroke();
      c.translate(0,.7);c.lineWidth=.74;c.strokeStyle='#dae7f1b8';c.stroke();c.restore()
    }
    // Bleached strips seal the cracked corner. Grit collects only along
    // the bottom rail and the adhesive edge.
    c.fillStyle='#bac1bb88';c.fillRect(468,212,11,106);
    for(let j=0;j<560;j++){
      c.fillStyle=j%2?'#7d644737':'#dccfb535';
      c.fillRect(w*f(),h-h*f()**3,.4+f()*.6,3+f()**4*90)
    }
    for(let j=0;j<4;j++){
      const wide=j%2?h:w;
      c.save();c.translate(j===1||j===2?w:0,j>1?h:0);c.rotate(j*pi/2);
      const grime=c.createLinearGradient(0,0,0,j===2?38:16);
      grime.addColorStop(0,'#19140bfe');grime.addColorStop(.32,'#5133166e');grime.addColorStop(1,'#33211100');
      c.fillStyle=grime;c.fillRect(0,0,wide,41);
      c.fillStyle='#d2cfc6';c.fillRect(0,0,wide,3.5);
      c.fillStyle='#fffbe6';c.fillRect(0,2.8,wide,.8);
      c.restore()
    }
  },{roughness:.31,metalness:.24});
  const rug=k.canvas(512,768,(c,w,h)=>{
    c.fillStyle='#7f3624'; c.fillRect(0,0,w,h);
    const palette=['#b18a53','#402c29','#5a6466','#a6654a','#1e3948','#dec197'];
    function motif(x,y,m,index){
      c.save();c.translate(x,y);
      for(let n=0;n<6;n++) {
        c.fillStyle=palette[(index+n)%6]; c.beginPath();
        for(let j=0;j<16;j++){
          let a=j*pi/8, t=m*(j%2?.67:1);
          c.lineTo(Math.cos(a)*t,Math.sin(a)*t)
        }
        c.closePath();c.fill();m*=.76;
      }
      c.restore();
    }
    for(let n=0;n<6;n++){
      let m=5+n*4;
      c.lineWidth=4;c.strokeStyle=palette[n];c.strokeRect(m,m,w-2*m,h-2*m);
    }
    c.fillStyle='#23303a';c.fillRect(28,28,w-56,h-56);
    c.fillStyle='#87342d';c.fillRect(72,72,w-144,h-144);
    c.lineWidth=7;c.strokeStyle='#d8a163';c.strokeRect(73,73,w-146,h-146);
    for(let i=48;i<490;i+=32)for(let j=48;j<745;j+=32){
      let edge=i===48||j===48||i===464||j===720;
      motif(i,j,edge?19:10,edge?0:(i+j)%4);
    }
    for(let i=0;i<3;i++) motif(w/2,192+i*192,118,i%2?0:4);
    for(let i=0;i<6;i++)for(let x of [123,389])motif(x,145+i*96,44,i%3);
    // Small bud borders and a denser pile between the three medallions.
    c.lineWidth=2;c.strokeStyle='#c79a52bd';
    for(let j=0;j<8;j++)for(let n=0;n<5;n++){
      const x=192+32*n,y=140+64*j,side=j%2?-1:1;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+8*side,y+17);
      c.lineTo(x,y+32);c.lineTo(x-8*side,y+17);c.closePath();c.stroke();
    }
    for(let j=0;j<4;j++)for(let x of [34,477])for(let y=41;y<718;y+=32){
      c.fillStyle=['#cb9552','#bb7443','#ddc99c','#a74532'][j];
      c.fillRect(x,y+6*j,6,3)
    }
    // Bleach the rug's walking line and wear the pattern off the bindings.
    for(let [x,y,r] of [[208,425,172],[316,482,137],[70,351,98],[384,233,81]]){
      const worn=c.createRadialGradient(x,y,0,x,y,r);
      worn.addColorStop(0,'#c59f7369');worn.addColorStop(1,'#bb936800');
      c.fillStyle=worn;c.fillRect(x-r,y-r,2*r,2*r)
    }
    weather(c,w,h,165000);
    c.fillStyle='#19131030';for(let j=0;j<h;j+=3)c.fillRect(0,j,w,1);
  });
  const grill=k.canvas(256,256,(c,w,h)=>{
    c.fillStyle='#191b1a';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=5){c.fillStyle='#7f786e';c.fillRect(x,0,1,h)}
    for(let y=0;y<h;y+=11){c.fillStyle='#90867b';c.fillRect(0,y,w,3);c.fillStyle='#53483c';c.fillRect(0,y+3,w,3)}
    weather(c,w,h,8000);
  });
  const mark=k.canvas(256,100,(c,w,h)=>{
    c.fillStyle='#e4c283';c.fillRect(0,0,w,h);
    c.fillStyle='#292620';c.fillRect(4,4,w-8,47);
    c.fillStyle='#e4c283';c.beginPath();c.moveTo(17,44);c.lineTo(38,9);c.lineTo(59,44);c.closePath();c.fill();
    c.fillStyle='#292620';c.beginPath();c.moveTo(37,20);c.lineTo(31,32);c.lineTo(38,32);
    c.lineTo(35,41);c.lineTo(46,28);c.lineTo(39,28);c.lineTo(44,20);c.fill();
    c.font='bold 36px sans-serif';c.fillStyle='#e5d9b2';c.fillText('DC   48 V',77,40,159);
    c.font='bold 22px monospace';c.fillStyle='#353129';c.fillText('SOLAR  /  LES-04',11,76,233);
    for(let j=0;j<71;j++)c.fillRect(12+3.28*j,82,j%7===2?3:j%3===0?2:1,11);
    weather(c,w,h,2500);
  });
  // A semi-translucent serrated compound leaflet with pale midrib, branching
  // veins and weathering. The image is folded across a bent blade below.
  const garden=k.canvas(256,384,(c,w,h)=>{
    const f=localRandom(87113);
    c.save();c.beginPath();c.moveTo(124,337);
    const edge=(side,i)=>{
      const u=i/93,dy=332*u;
      const span=Math.pow(Math.sin(Math.PI*u),.82)*(101+16*Math.sin(8*u)+6*Math.sin(44*u))*(.88+f()*.19);
      c.lineTo(128+side*span+7*Math.sin(5*u),337-dy);
    };
    for(let j=0;j<=93;j++)edge(-1,j);
    for(let j=93;j>=0;j--)edge(1,j);
    c.closePath();c.clip();
    let g=c.createLinearGradient(0,337,85,15);
    g.addColorStop(0,'#475825');g.addColorStop(.39,'#91a637');g.addColorStop(1,'#ccd96c');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let j=0;j<1800;j++) {
      c.fillStyle=f()>.5?'#ffdf7723':'#1d25151b';
      c.beginPath();c.ellipse(f()*w,f()*h,f()*13,f()*19,f()*3,0,tau);c.fill();
    }
    for(let s of [-1,1])for(let i=0;i<9;i++){
      let v=322-31*i,x=128+9*Math.sin((337-v)/66);
      let a=x+s*(103-i*3), y=v-88-7*f();
      c.lineWidth=2.4-i*.18;c.strokeStyle='#e4e49c91';
      c.beginPath();c.moveTo(x,v);c.bezierCurveTo(x+s*21,v-36,a-s*23,y+48,a,y);c.stroke();
      c.lineWidth=1;c.strokeStyle='#3e4e2966';
      for(let k=1;k<6;k++){
        const t=k/6,u=x+(a-x)*t,h=v+(y-v)*t;
        c.beginPath();c.moveTo(u,h);c.lineTo(u+s*9,h-27);c.stroke();
      }
    }
    for(let j=0;j<5800;j++){
      c.fillStyle=f()>.8?'#ffdb8f88':'#24301f52';
      c.fillRect(f()*w,f()*h,f()*2.4,f()*2.6);
    }
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<18;i++){c.beginPath();c.arc(f()*w,f()*h,1+f()*4.7,0,tau);c.fill()}
    c.restore();
    c.strokeStyle='#7c872f';c.lineWidth=6;
    c.beginPath();c.moveTo(128,384);c.quadraticCurveTo(125,320,135,243);c.stroke();
    c.strokeStyle='#e7d681';c.lineWidth=2.9;
    c.beginPath();c.moveTo(128,379);c.bezierCurveTo(128,270,153,160,121,9);c.stroke();
  },{roughness:.69,side:T.DoubleSide,alphaTest:.51});
  // Taper the silhouette from a single petiole to a pointed tip. The
  // missing corners are transparent texels on every plant in the garden.
  const leafBlade=new T.BufferGeometry(),lp=new T.BufferAttribute(new Float32Array(8*3),3);
  const leafUV=new T.Float32BufferAttribute([.5,1,0,.72,.5,.72,1,.72,0,.36,.5,.36,1,.36,.5,0],2);
  leafBlade.setAttribute('position',lp);
  leafBlade.setAttribute('uv',leafUV);
  leafBlade.setIndex([0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6]);
  for(let j=0;j<lp.count;j++){
    let v=leafUV.getY(j),s=leafUV.getX(j)-.5;
    lp.setXYZ(j,s*.51+.096*v*v,v*.86,.244*Math.sin(pi*v)+Math.abs(s)*.13+s*(v-.52)*.31);
  }
  leafBlade.computeVertexNormals();
  // The cupped leaf shades itself along its stalk. Vertex tint also
  // keeps the crown in sunlight and the soil side a cooler green.
  const vein=new Float32Array(lp.count*3);
  for(let j=0;j<lp.count;j++){
    const edge=Math.abs(lp.getX(j)),light=.43+.58*lp.getY(j)+.41*edge;
    vein.set([light*.94,light,.7*light+.23],j*3)
  }
  leafBlade.setAttribute('color',new T.BufferAttribute(vein,3));
  const tomato=new T.SphereGeometry(1,10,6), tp=tomato.attributes.position;
  const blush=new Float32Array(tp.count*3);
  for(let j=0;j<tp.count;j++){
    const x=tp.getX(j),y=tp.getY(j),z=tp.getZ(j);
    const lobe=Math.sin(5*Math.atan2(x,z)),r=1+.045*lobe*(.52+y*y);
    const d=.76+.23*y+.06*lobe*(1-y*y);
    tp.setXYZ(j,.058*r*x,.057*y*(1-.16*Math.pow(y,8)),.055*r*z);
    // Colour breaks from green-gold at the stem to deep red at the base.
    blush.set([d*(y>.98?.38:1),d*d*(y>.78?1.82:1),d*.82],j*3);
  }
  tomato.setAttribute('color',new T.BufferAttribute(blush,3));tomato.computeVertexNormals();
  const calyx=new T.CircleGeometry(.032,10);
  calyx.rotateX(-pi*.5);
  const sep=calyx.attributes.position;
  sep.setY(0,.057);
  for(let j=1;j<sep.count;j++){
    const t=j%2?1:.34;
    sep.setXYZ(j,sep.getX(j)*t,.056-.007*t,sep.getZ(j)*t);
  }
  calyx.computeVertexNormals();
  // Whole repeats of U encode the attachment (loose hem, four corners,
  // ridge tent or tied curtain). This keeps the different cuts in one draw
  // and leaves the normal and diffuse UVs registered to each other.
  weave.map.wrapS=garden.map.wrapS=T.RepeatWrapping;
  function pinned(g,mode) {
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+mode*2);
    return g;
  }
  const breeze={value:new T.Vector2()};
  // Integrate distance rather than multiplying elapsed time by a changing
  // speed, which otherwise makes fabric jump when a late gust arrives.
  k.tick((time,dt,strength)=>{
    breeze.value.x+=dt*(1.36+1.48*strength);
    breeze.value.y=strength;
  });
  for(const [mat,cloth] of [[weave,true],[garden,false]]){
    mat.customProgramCacheKey=()=>cloth?'roof-fabric-v4':'roof-leaf-v2';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.breeze=breeze;
      shader.vertexShader='uniform vec2 breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Advect the pressure wave downwind with the rain, then add local
        // flutter. Pin stems, pegs, rope ties and tent seams geometrically.
        float kind=floor(uv.x*.5);
        float u=uv.x-2.*kind;
        vec2 flow=vec2(-.57,.82);
        float phase=dot(position.xz,flow)-breeze.x;
        float gustWave=.48+.39*sin(phase*1.42+position.y*.69)+.16*sin(phase*3.02);
        float flap=sin(phase*5.06+position.y*3.37+u*1.35);
        float force=.23+.77*breeze.y;
        ${cloth?`
          float drop=1.-uv.y;
          float sail=sin(3.141593*u)*sin(3.141593*drop);
          float pull=drop;
          if(kind==1.) pull=sail; // canopy
          if(kind==2.){
            // The sewn ridge and centre tape are stiff, with a second pair
            // of reinforcement tabs where the guylines meet the side panel.
            float tie=length(vec2(abs(u-.5)-.37,drop-.63));
            pull=sail*abs(sin(6.283185*u))*.58*smoothstep(.01,.17,tie);
          }
          if(kind==3.) pull=drop*smoothstep(.01,.27,abs(drop-.55))*.58; // drawstring
          vec3 shift=vec3(flow.x,.22,flow.y)*(.143*gustWave+.037*flap);
          shift+=normal*(.089*gustWave+.031*flap);
          if(kind==4.){
            // A tensioned service loop has little freedom lengthwise.
            // The ring of vertices at each end is bolted to a mast.
            float tether=sin(3.141593*u);
            shift=vec3(flow.x,.26,flow.y)*(.097*gustWave+.022*sin(phase*3.4));
            pull=tether*tether;
          }
          if(kind==5.){
            // One selvage is sewn to a halyard. The fly end snaps first.
            pull=u*u;
            shift=vec3(flow.x*.54,.13,flow.y)*(.23*gustWave+.082*flap);
          }
          if(kind==6.)pull=drop*abs(sin(3.141593*u))*.54;
          transformed+=pull*force*shift;
        `:`
          if(kind==0.) {
            transformed+=uv.y*uv.y*force*(vec3(flow.x,.31,flow.y)*.054*gustWave+normal*.023*flap);
          } else {
            // One wet end of a dead leaf sticks to the roof membrane.
            transformed.y+=uv.y*uv.y*force*(.027*gustWave+.009*flap+.012);
            transformed.xz+=uv.y*flow*force*.011*flap;
          }
        `}
      `);
    };
  }
  // Patched oilcloth, panel seams, diagonal stress creases and rusty grommets.
  {
    const f=localRandom(18029),c=weave.map.image.getContext('2d');
    c.save();c.setTransform(1,0,0,1,0,0);
    for(let j=0;j<210;j++){
      c.save();c.translate(f()*512,f()*512);
      c.rotate((f()-.5)*1.5);c.scale(1,.07+f()*.45);
      const r=8+f()*132,g=c.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,j%3?'#3726172d':'#f5eacc7a');g.addColorStop(1,'#60432500');
      c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
    }
    for(let j=0;j<4;j++){
      c.save();
      let stain=c.createLinearGradient(0,0,0,57);
      stain.addColorStop(0,'#483222bf');stain.addColorStop(1,'#68402300');
      c.fillStyle=stain;c.fillRect(0,0,512,57);
      c.setLineDash([2,3]);c.lineWidth=1.5;c.strokeStyle='#b3986b';
      c.beginPath();c.moveTo(0,12);c.lineTo(512,12);c.stroke();
      c.setLineDash([]);c.lineWidth=2;c.strokeStyle='#806347';
      for(let x=13;x<513;x+=69) {
        c.fillStyle='#1f1d18';c.beginPath();c.arc(x,6,3.75,0,tau);c.fill();c.stroke();
      }
      c.restore();c.translate(512,0);c.rotate(.5*pi);
    }
    c.restore();
    // Folded repairs under tension. Tighter radial creases pull in from
    // each corner. Darken their valleys without introducing a shader pass.
    c.save();c.setTransform(1,0,0,1,0,0);c.setLineDash([]);
    for(let j=0;j<4;j++){
      for(let n=0;n<17;n++){
        c.save();c.rotate(.13+1.34*f());
        const len=74+f()*230,w=2+f()*16;
        const fold=c.createLinearGradient(0,-w,0,w);
        fold.addColorStop(0,'#714d2c00');fold.addColorStop(.42,'#4025114e');
        fold.addColorStop(.54,'#fff7bb56');fold.addColorStop(1,'#fff1bc00');
        c.fillStyle=fold;c.beginPath();c.moveTo(3,0);
        c.quadraticCurveTo(len*.43,w,len,0);c.quadraticCurveTo(len*.53,-w,3,0);
        c.fill();c.restore();
      }
      c.translate(512,0);c.rotate(pi/2);
    }
    c.restore();
    // Cut panels are sewn with two parallel needle runs. Water gathers
    // on the downhill side of the folded seam. Avoid a clean square grid.
    c.save();c.setTransform(1,0,0,1,0,0);c.setLineDash([]);
    for(const x of [168,342]){
      const ridge=c.createLinearGradient(x-15,0,x+12,0);
      ridge.addColorStop(0,'#41211200');ridge.addColorStop(.33,'#422e1a9c');
      ridge.addColorStop(.38,'#fff9ca88');ridge.addColorStop(.62,'#be976059');
      ridge.addColorStop(.68,'#50351cad');ridge.addColorStop(1,'#5a401d00');
      c.fillStyle=ridge;c.fillRect(x-15,0,27,512);
      for(let y=0;y<512;y+=3){
        c.fillStyle=y%7?'#422c1bb6':'#fff3ba';
        c.fillRect(x-3,y,1.1,1.8);c.fillRect(x+1,y+1,1,1.6);
      }
    }
    // Eroded rings from old pools, with the heavy deposit on the rim.
    for(let j=0;j<20;j++){
      c.save();c.translate(50+420*f(),40+430*f());c.rotate(f());
      c.scale(.7+f(),.25+f()*.43);
      const r=15+f()*74,pool=c.createRadialGradient(0,0,0,0,0,r);
      pool.addColorStop(0,'#60340b16');pool.addColorStop(.8,'#60340b1b');
      pool.addColorStop(.93,'#3925125e');pool.addColorStop(1,'#4e301800');
      c.fillStyle=pool;c.beginPath();
      for(let n=0;n<43;n++){
        const a=tau*n/43,d=r*(.91+.065*Math.sin(a*7)+.062*f());
        c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
      }
      c.closePath();c.fill();c.restore()
    }
    c.restore();
    weave.normalMap=k.mats.cloth.normalMap;
    weave.normalScale.set(.8,.8);
  }
  // A pitted galvanized finish, worn to oxidized iron where the paint has failed.
  const patina=k.canvas(768,128,(c,w,h)=>{
    const f=localRandom(92418);
    c.fillStyle='#948673';c.fillRect(0,0,w,h);
    for(let i=0;i<410;i++){
      const r=7+f()*44,u=f()*w,v=f()*h;
      let g=c.createRadialGradient(u,v,0,u,v,r);
      g.addColorStop(0,i%7?'#64331a77':'#223739c2');g.addColorStop(1,'#66493400');
      c.fillStyle=g;c.fillRect(u-r,v-r,r*2,r*2);
    }
    for(let i=0;i<619;i++){
      const u=f()*w,v=f()*h,r=1+f()**4*15;
      for(let n=0;n<19;n++) {
        c.fillStyle=['#371e10bb','#613623ad','#d8cbbb72','#af651b8c','#32393096'][Math.floor(f()*5)];
        c.fillRect(u+(f()-.5)*r*2,v+(f()-.5)*r,.4+f()*r*.7,.5+f()*r*.33);
      }
    }
    for(let j=0;j<19400;j++){
      c.fillStyle=j%4?'#fbfffd40':'#2218118c';
      c.fillRect(f()*w,f()*h,.6+f()*1.7,1);
    }
    for(let j=0;j<180;j++){
      c.fillStyle=j%3?'#36201370':'#d0d6c990';
      c.fillRect(f()*w,f()*h,f()*35,.3+f()*.55);
    }
  },{metalness:.36,roughness:.81,roughnessMap:k.mats.iron.roughnessMap,normalMap:k.mats.iron.normalMap});
  patina.normalScale.set(.52,.52);
  patina.map.wrapS=patina.map.wrapT=T.RepeatWrapping;
  const litGlass=new T.MeshStandardMaterial({
    color:0xffc887,roughness:.19,metalness:.68,transparent:true,
    opacity:.44,depthWrite:false,emissive:0xff7824,emissiveIntensity:.95
  });
  return {weave,pinned,solar,rug,grill,mark,leafBlade,garden,tomato,calyx,patina,litGlass}

}

export function rooftop(k,b) {
  if(!roofMaterials.has(k))roofMaterials.set(k,materials(k));
  const maps=roofMaterials.get(k);
  const {box,wall,beam,ball,plane,shadow,at}=k;
  let {rand:r,pick}=k;
  const left=b.side===-1,i=b.i, detailed=i===1||i===2, near=b.hero;
  const fine=localRandom((i+12)*8135+363*b.side);
  const foreground=left&&i===1;
  function rod(a,b,radius,color,material,count=6){
    if(foreground&&radius>.02)return k.rod(a,b,radius,color,material,count);
    delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len=delta.length();
    if(len<.00001)return;
    const geo=sleeve(radius,len,radius<.013?3:Math.min(count,5));
    rotation.setFromUnitVectors(axis,delta.normalize());
    k.mesh(geo,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,color,material,rotation);
  }
  function cyl(x,y,z,r,h,color,mat,n=8,rx=0,ry=0,rz=0,top=r) {
    if((foreground&&r>.053)||r>.109||top!==r)return k.cyl(x,y,z,r,h,color,mat,n,rx,ry,rz,top);
    if(h>r*4)return k.cyl(x,y,z,r,h,color,mat,Math.min(n,6),rx,ry,rz,top);
    k.mesh(sleeve(r,h,Math.max(4,Math.min(n,6))),x,y,z,color,mat,rx,ry,rz);
  }
  const timber=()=>pick([0xe3d5bc,0xa7957f,0xc4bcac,white,0xb7b3ab]);
  // Warm filament in a real glass envelope, suspended from a ceramic fitting.
  function bulb(x,y,z){
    cyl(x,y-.038,z,.023,.074,0x4d3930,'iron',10);
    for(let j=0;j<3;j++)cyl(x,y-.063+j*.011,z,.028,.007,0x9a7749,'metal',9);
    // Turned glass envelope, narrows at the socket. Use one smooth
    // reusable profile instead of two overlapping spherical bulbs.
    if(!maps.envelope)maps.envelope=new T.LatheGeometry(
      [[0,-.172],[.029,-.162],[.042,-.143],[.044,-.119],[.036,-.096],[.022,-.073]]
        .map(v=>new T.Vector2(...v)),8);
    k.mesh(maps.envelope,x,y,z,white,maps.litGlass);
    k.halo(x,y-.117,z,.396,.39)
    const wick=k.glow(0xffac53,4.1);
    rod([x-.009,y-.075,z],[x-.006,y-.14,z],.0037,white,wick,4);
    rod([x+.009,y-.075,z],[x+.006,y-.14,z],.0037,white,wick,4);
    rod([x-.006,y-.14,z],[x+.006,y-.14,z],.004,white,k.glow(0xffba54,3.2),4);
  }
  function line(a,b,sag,rad=.012,mat='iron',shade=black,bulbs=false) {
    let span=Math.hypot(a[0]-b[0],a[2]-b[2]);
    let n=Math.max(5,Math.floor(span*(bulbs?2.1:1.55)));
    let last=a;
    for(let j=1;j<=n;j++) {
      let t=j/n, p=a.map((v,u)=>v+(b[u]-v)*t);p[1]-=4*t*(1-t)*sag;
      rod(last,p,rad,shade,mat,5);
      if(bulbs&&j<n&&r()>.085){
        let [x,y,z]=p;
        if(foreground&&x<3){bulb(x,y,z);last=p;continue}
        cyl(x,y-.045,z,.027,.112,black,'iron',5);
        k.halo(x,y-.128,z,.396,.35)
        ball(x,y-.128,z,.043,.058,.043,white,k.glow(0xffc77d,2.5),5);
      }
      last=p;
    }
  }
  // Bend a whole length of cable rather than displacing its segments,
  // which would open cracks. Share the canopy wave and the cloth batch.
  function jumper(a,b,sag,color,radius=.011){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),length=A.distanceTo(B);
    const middle=A.clone().lerp(B,.5);
    middle.y-=sag*2;
    const curve=new T.QuadraticBezierCurve3(A,middle,B);
    const cable=new T.TubeGeometry(curve,Math.max(7,Math.ceil(length*3)),radius,4,false);
    k.mesh(maps.pinned(cable,4),0,0,0,color,maps.weave)
  }
  const works=roofWorks(k,b,{maps,rod,cyl,line,jumper});
  function parapets(){
    function border(x,z,w,d,h=.41) {
      box(x,h/2,z,w,h,d,0xb99880,'brick2');
      works.border(x,z,w,d,h);
      wall(x,h*.5,z,w,h+.1,d);
    }
    if(detailed)border(0,-10.84,11.77,.23,.66);
    else {
      const x=[1.19,0,0,2.19,-4.61,2.46,1.56,-4.95][i]+.14*b.side
      const l=x-.58,r=x+.58
      border((l-5.885)*.5,-10.84,5.885+l,.23,.66)
      border((r+5.885)*.5,-10.84,5.885-r,.23,.66)
      at(0,-b.roof,0,0,()=>service(k,b,x))
    }
    for(let s of [-1,1]) {
      let x=5.89*s;
      if((i===1&&s===-b.side)||(i===2&&s===b.side)){
        border(x,-8.85,.19,3.63,.52);
        border(x,-2.55,.19,4.86,.52);
      } else if(i===0&&s===b.side){
        // Refuge bridge thresholds between the existing rooftop equipment.
        const center=left?-4.67:-3.25
        for(const [a,b] of [[-10.68,center-.85],[center+.85,-.16]])
          border(x,(b+a)/2,.19,b-a,.52)
      } else {
        border(x,-5.42,.19,10.52,.52);
      }
    }
    for(let [from,to] of (b.escape?[[-5.91,2.15],[3.8,5.91]]:left&&i===0?[[.56,5.91]]:[[-5.91,5.91]])) {
      const len=to-from;
      border((to+from)/2,-.115,len,.216,.31);
      if(near) {
        let count=Math.ceil(len/1.8);
        for(let j=0;j<=count;j++){
          let x=from+len*j/count;
          cyl(x,.71,-.12,.034,.765,0x9b8670,'iron',7);
          cyl(x,.435,-.12,.067,.094,0x89806c,'metal',7);
          cyl(x,1.042,-.12,.046,.092,0x706358,'metal',7);
        }
        if(!foreground||from>0)for(let y of [.705,1.046]) rod([from,y,-.12],[to,y,-.12],.034,0x9a8468,'metal',7);
        wall((to+from)/2,.74,-.12,len,.72,.09);
      }
    }
  }
  function crossing(){
    // Two tenements share a party wall. Stairs clear the higher of their roofs.
    if(left){
      for(let j=0;j<18;j++) {
        let x=.79+j*.29, h=(j+1)*.175;
        box(x,h-.035,-6,.296,.071,1.68,timber(),'wood');
        box(x-.12,h-.108,-6,.05,.154,1.66,timber(),'wood');
      }
      // Galvanized nosings protect the leading edges from boot traffic.
      for(let j=0;j<18;j++){
        const x=.671+j*.29,y=(j+1)*.175;
        box(x,y+.002,-6,.044,.004,1.65,0xb8b1a5,maps.patina);
        for(let z of [-6.637,-5.363])box(x,y+.005,z,.019,.003,.019,0x575244,'iron');
      }
      k.ramp(.645,0,-6,5.865,3.15,-6,1.62,'wood');
      k.floor(5.985,3.15,-6,.31,1.68,'wood');
      box(5.991,3.112,-6,.28,.076,1.68,white,'wood');
      for(let z of [-6.79,-5.21]) {
        beam([.85,0,z],[5.97,3.05,z],.15,.16,white,'timber');
        for(let j=0;j<=4;j++){
          let x=.65+j*1.305,y=j*.7875;
          box(x,(y+1)/2,z,.10,y+1,.10,0xcbbb9f,'timber');
          box(x,y+.89,z,.126,.07,.126,0xa38d71,'metal');
        }
        rod([.65,1,z],[5.961,4.2,z],.044,0xac9982,'metal');
        rod([.65,.53,z],[5.961,3.73,z],.029,0xac9982,'metal');
        wall(3.26,2.04,z,5.32,4.2,.115);
      }
      wall(5.98,1.53,-6,.07,3.08,1.67);
    } else {
      for(let j=0;j<16;j++)box(-4.51-j*.2,.042,-6,.193,.084,1.66,timber(),'wood');
      k.floor(-6,.084,-6,3.2,1.66,'wood');
      for(let z of [-6.8,-5.2]) {
        for(let x of [-7.56,-6,-4.44])box(x,.55,z,.11,1.1,.11,0xdbc39e,'timber');
        for(let x of [-7.56,-6])line([x,.98,z],[x+1.56,.98,z],.16,.027,'rope',white);
        wall(-6,.55,z,3.2,1,.12);
      }
    }
  }
  function tower(x,z,s=1,featured=false){
    const n=near?32:14;
    at(x,0,z,0,()=>{
      const base=3.03*s,R=1.74*s,H=3.58*s;
      works.tank(s,base,H,R);
      shadow(0,.018,0,5.1*s,5.12*s,.67);
      for(let j=0;j<4;j++){
        let u=j%2?1:-1,v=j<2?1:-1;
        let a=s*u,b=s*v;
        beam([a*1.23,.11,b*1.23],[a,base,b],.177,.164,iron,'iron');
        box(a*1.23,.12,b*1.23,.44,.24,.44,0xa7a19c,'concrete');
        wall(a*1.13,base/2,b*1.13,.34,base,.34);
        beam([a*1.204,.41,b*1.204],[-a,base-.18,b],.076,.072,0x98816e,'iron');
        beam([a*1.204,.41,b*1.204],[a,base-.18,-b],.076,.072,0x98816e,'iron');
        if(v>0)box(a,base-.215,0,.115,.32,2.87*s,0x988c79,'iron');
      }
      // Each pair of opposing diagonals closes an entire side of the
      // support cage. Keep the open space beneath the projecting tank clear.
      for(const sign of [-1,1]){
        wall(1.13*s*sign,base*.5,0,.17,base,2.31*s);
        wall(0,base*.5,1.13*s*sign,2.31*s,base,.17);
      }
      cyl(0,base-.075,0,R*1.06,.15,0xa9a496,'timber',n);
      cyl(0,base+H*.5,0,R*.994,H,0x847f75,'timber',n);
      // Tongue-and-groove staves are embedded in the core.
      const plankWidth=2*Math.tan(pi/(2*n))*R-.008;
      // Expose only the two returns and the front. The inset edge
      // conceals the back and the drip caps hide the end grain.
      const stave=new T.PlaneGeometry(plankWidth,H,3,2);
      // A color break across the face models a damp lower edge. The
      // narrow returns don't need a separate row of triangles.
      stave.setIndex([0,8,1,8,9,1,1,5,2,5,6,2,5,9,6,9,10,6,2,10,3,10,11,3]);
      const board=stave.attributes.position,woodUV=stave.attributes.uv;
      const warp=new Float32Array(board.count*3);
      stave.setAttribute('color',new T.BufferAttribute(warp,3));
      if(near)for(let j=0;j<n;j++){
        const damage=.027*(featured?fine():r());
        const shade=featured?[0xb59574,0xe5cbac,0xe0d2bf,0x806359][Math.floor(fine()*4)]:timber();
        for(let q=0;q<2;q++){
          const a=(j+q*.5)*tau/n;
          const runoff=.5+.5*Math.sin(23*a+.32*i);
          for(let t=0;t<board.count;t++){
            const row=t>>2,side=t%4;
            const bevel=side===0||side===3;
            const y=row===1?-H*(.17+runoff*.19):(1-row)*(H+damage)*.5;
            const x=(side<2?-1:1)*(plankWidth*.5-(bevel?0:.008));
            board.setXYZ(t,x,y,bevel?-.023:.022+damage*.26);
            // Adjacent staves dry at different rates. The upper sapwood
            // bleaches silver, while the persistently wet feet turn olive.
            const salt=.5+.5*Math.cos(41*a-1.3*i);
            const seal=(row===2?.24+runoff*.23:row===0?.82+.16*runoff:1.09)*(bevel?.41:1);
            warp.set([seal*(row===2?.64+salt*.19:1),seal,
              seal*(row===2?.68:row===0?1.17:.92+salt*.19)],3*t);
            woodUV.setXY(t,(j+q*.5)*plankWidth/1.4+x/2.8,
              y/2.8+Math.sin(15*a)*.27);
          }
          stave.computeVertexNormals();
          k.mesh(stave,Math.sin(a)*R,base+H*.5,Math.cos(a)*R,shade,'timber',0,a);
        }
      }
      for(let t of [.015,.101,.22,.36,.52,.71,.89,.987]){
        const ring=new T.CylinderGeometry(R+.056,R+.056,featured?.079:.058,n,1,true);
        const uv=ring.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*tau*(R+.056)/1.1,t+.061*uv.getY(j));
        k.mesh(ring,0,base+t*H,0,0x72675d,'metal');
      }
      cyl(0,base+H+.336*s,0,R*1.09,.665*s,0x958f83,'metal',n,0,0,0,.077);
      cyl(0,base+H+.68*s,0,.147,.12,0x827966,'metal');
      if(near){
        for(let j=0;j<12;j++){
          let a=j*pi/6;
          rod([0,base+H+.687*s,0],[R*1.09*Math.sin(a),base+H+.016,R*1.09*Math.cos(a)],.017,black,'iron');
        }
        let top=base+H+.37;
        for(let x of [-.27,.27]) {
          rod([x,.12,R+.23],[x,top,R+.23],.034,0x988779,'iron');
          rod([x,base,R],[x,base,R+.23],.044,0x988779,'iron');
          wall(x,1.6,R+.23,.10,3.2,.10);
        }
        for(let y=.26;y<top;y+=.32)rod([-.28,y,R+.23],[.28,y,R+.23],.021,0x988779,'iron');
        cyl(.4,base*.5,.7,.105,base,0x888167,'metal',9);
        for(let y of [.25,.35,base-.34])cyl(.4,y,.7,.14,.07,iron,'iron');
        wall(.4,1.5,.7,.21,3,.21);
      }
    })
  }
  function panel(x,z,group=1){
    for(let j=0;j<group;j++){
      let u=x+2.02*j;
      const tilt=foreground?.775:.55,ang=-pi/2+tilt;
      const ground=foreground?-.2:left&&i===0&&group===1?-.017:0;
      works.panel(u,z,ang,ground);
      box(u,1.15,z,1.996,1.275,.082,0xc6bcab,'metal',ang);
      plane(u,1.15-.046*Math.sin(ang),z+.046*Math.cos(ang),1.926,1.203,
        foreground?white:0xaaaeba,maps.solar,ang,0,(i+j+(left?1:0))%2*pi);
      {

        const front=1.15-.39*Math.tan(tilt)-.028;
        const back=1.15+.43*Math.tan(tilt)-.028;
        shadow(u,ground+.01,z,2.36,1.73,.62);
        for(let a of [u-.86,u+.86]){
          beam([a,ground,z+.39],[a,front,z+.39],.062,.063,zinc,'metal');
          beam([a,ground,z-.43],[a,back,z-.43],.062,.063,zinc,'metal');
          rod([a,ground+.13,z+.4],[a,back-.05,z-.43],.026,zinc,'metal');
        }
        line([u,1.097,z],[u-.55,ground+.024,z+.23],.134,.017);
        wall(u,(ground+1.62)*.5,z,1.98,1.62-ground,1.16);
      }
    }
  }
  function pergola(x,z,w,d,tint,rise){
    k.shelter(x,2.8,z,w,d);
    at(x,0,z,0,()=>{
      const nx=near?24:6,ny=near?17:8;
      // Keep the district sequence aligned with the former 16 × 17 net.
      const dye=localRandom(94289+i*5973+33*b.side);
      const g=new T.PlaneGeometry(w,d,nx,ny);
      const pos=g.attributes.position, colors=new Float32Array(pos.count*3), tone=new T.Color(tint);
      // The warp terminates on the two boltrope seams. Gather extra
      // fabric towards each tied corner, keeping all perimeter ties fixed.
      const h=(u,v)=>{
        const edge=Math.sin(pi*u)*Math.sin(pi*v);
        const x=Math.min(u,1-u),z=Math.min(v,1-v);
        const gather=.118*Math.sin(41*(x-z)+i)*Math.exp(-5*(x*x+z*z));
        return 2.96+rise*(v-.5)-.29*Math.sin(u*pi)-.25*Math.sin(v*pi)
          +(.055*Math.sin(u*pi*8+v*.72)+.023*Math.sin(u*pi*19))*Math.sin(v*pi)
          +(.027*Math.sin(43*v+u*4)+.062*Math.sin(24*(v-u)+i)*Math.cos(3*v)
            -.072*Math.cos((u-.35)*10+v*3)+gather)*edge
      };
      for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
        let u=x/nx,v=y/ny,id=y*(nx+1)+x;
        pos.setXYZ(id,w*(u-.5),h(u,v),d*(v-.5));
        let a=.85-.131*Math.sin(u*pi*19)+(id<272?r():dye())*.07;
        a*=.72+.24*Math.sin(pi*u)*Math.sin(pi*v)+.14*Math.cos(23*(v-u)+i)*Math.cos(10*u);
        const pocket=Math.sin(pi*u)*Math.sin(pi*v);
        const runoff=Math.max(0,.64-Math.abs(v-.48)*3)*pocket;
        // Rain collects below each lap. Bleaching and dirt build up on
        // opposite sides of the sewn reinforcement strip.
        const panel=Math.abs(Math.sin(3*pi*u));
        const overlap=.64+.36*Math.min(1,panel*3.2);
        const fade=(.91+.126*Math.sin(15*v-17*u+.3*i)-.35*runoff)*overlap;
        colors.set([tone.r*a*fade,tone.g*a*fade*(1-.077*runoff),
          tone.b*a*fade*(1-.18*runoff)],id*3);
      }
      g.computeVertexNormals();
      g.setAttribute('color',new T.BufferAttribute(colors,3));
      k.mesh(maps.pinned(g,1),0,0,0,white,maps.weave);
      const frontH=h(1,1);
      // A second overlapping strip of flycloth takes abrasion off the
      // leading edge. The water runs away from the posts to the low point.
      if(near){
        const skirt=new T.PlaneGeometry(1,1,24,4),{uv,position}=skirt.attributes;
        const edge=new Float32Array(3*position.count);
        for(let j=0;j<position.count;j++){
          const u=uv.getX(j),t=1-uv.getY(j);
          const cut=.102+.079*Math.sin(u*pi)+.017*Math.cos(17*pi*u);
          const runout=(.24+.16*Math.cos(41*u+i))*t**3;
          const faded=1-runout-.24*(1-t)**4;
          edge.set([faded,faded*(1-.19*runout),faded*(1-.41*runout)],j*3);
          position.setXYZ(j,(u-.5)*w,frontH-.29*Math.sin(pi*u)+.014-t*cut,
            d*.5+.014+t*(.032+.026*Math.sin(71*u+t)));
        }
        skirt.setAttribute('color',new T.BufferAttribute(edge,3));
        skirt.computeVertexNormals();
        k.mesh(maps.pinned(skirt,6),0,0,0,foreground?0xcda676:tint,maps.weave);
        for(let s of [-1,1]){
          // Rope edge, eyelets, turnbacks and corner stays under tension.
          let a=[s*w/2,h((1+s)/2,0)-.012,-d/2];
          for(let j=1;j<=12;j++){
            const v=j/12,X=(1+s)*.5;
            const q=[a[0],h(X,v)-.013,d*(v-.5)];
            rod(a,q,.017,0x897358,'rope');
            if(j%2===1){
              const p=[q[0]-s*.055,q[1]-.009,q[2]];
              rod([q[0]+s*.019,q[1],q[2]],p,.01,0xc6aa77,'rope');
              cyl(...p,.022,.017,0xb89052,'metal',7);
            }
            a=q
          }
        }
        jumper([-w/2,frontH-.137,d/2-.04],[w/2,frontH-.137,d/2-.04],.417,0x514538);
      }
      for(let a of [-1,1]) for(let b of [-1,1]){
        let x=w*.5*a,z=d*.5*b,y=h((a+1)/2,(b+1)/2);
        if(left&&i===0&&a===1&&b===1)continue;
        cyl(x,(y+.19)/2,z,.068,y+.19,0xc7b69b,'timber');
        {
          wall(x,y/2,z,.142,y,.142);
          if(detailed)for(let j=0;j<4;j++)cyl(x,y-.064+j*.031,z,.087,.029,0xcbb597,'rope');
          else cyl(x,y-.022,z,.087,.093,0xcbb597,'rope');
          cyl(x,.18,z,.088,.34,0x847761,'metal');
          if(near){
            box(x,.093,z,.201,.177,.201,0x847761,maps.patina);
            const peg=[x-a*.26,y-.074,z-b*.26];
            rod([x,y+.085,z],peg,.015,0xbeb291,'rope');
            rod(peg,[x,y-.239,z],.013,0x998368,'rope');
            beam([x,y-.426,z],[x-a*.311,y-.109,z],.048,.057,0xa38560,'wood');
          }
          rod([x,.15,z],[x-a*.44,.725,z],.029,0x908064,'metal');
        }
      }
      if(!(left&&i===0))line([-w/2,frontH-.08,d/2],[w/2,frontH-.08,d/2],.41,.014,'iron',black,near);
      line([w/2,frontH-.08,d/2],[w/2,h(1,0)-.08,-d/2],.34,.014,'iron',black,detailed);
      if(detailed)k.light(0,frontH-.45,d/2,0xffbc71,3.7,3.1);
    });
  }
  // A leaf is pivoted at its stem. Position the plane using its rotated
  // half-height, so roots stay seated even on angled hanging vines.
  const tip=new T.Vector3(),leafTurn=new T.Quaternion(),leafEuler=new T.Euler();
  function bladeAt(x,y,z,size,tint,pitch,yaw,roll){
    leafTurn.setFromEuler(leafEuler.set(pitch,yaw,roll,'YXZ'));
    tip.set(0,size*.5,0).applyQuaternion(leafTurn);
    plane(x+tip.x,y+tip.y,z+tip.z,size*.64,size,tint,maps.garden,leafTurn);
  }
  function plant(x,z,num=4,food=false,trail=false) {
    let w=.384*num+.14;
    box(x,.114,z,w,.112,.67,white,'timber');
    box(x,.478,z,w-.07,.14,.594,0x453424,'roof');
    for(let j=0;j<3;j++){
      for(let s of [-1,1]){
        box(x,.189+j*.151,z+s*.32,w,.144,.043,timber(),'wood');
        box(x+s*(w*.5-.023),.189+j*.151,z,.044,.144,.604,timber(),'wood');
      }
    }
    for(let u of [x-w*.5+.1,x+w*.5-.1]){
      for(let v of [z-.32,z+.32])box(u,.29,v,.087,.58,.095,timber(),'timber');
      if(food) rod([u,.46,z-.15],[x+(u-x)*.86,1.92,z-.097],.024,0xd0ba84,'timber');
    }
    if(food){
      for(const dir of [-1,1]){
        box(x,.54,z+dir*.331,w,.037,.064,dir>0?0xa58d6a:0x978164,'timber');
        for(const leg of [-1,1]){
          const u=x+leg*(w*.5-.1);
          box(u,.509,z+dir*.372,.091,.101,.009,0xa29780,'iron');
          for(const y of [.212,.369,.518])
            cyl(u,y,z+dir*.38,.011,.015,0xb3a18b,'metal',5,pi*.5);
        }
      }
      rod([x-w*.52,1.88,z-.097],[x+w*.52,1.88,z-.097],.019,0xd0ba84,'timber');
      for(let j=0;j<num;j++)rod([x+.38*(j-(num-1)*.5),.58,z],[x+.38*(j-(num-1)*.5),1.88,z-.097],.007,white,'rope',4);
    }
    {wall(x,.332,z,w,.65,.705);shadow(x,.103,z,w*1.55,1.26,.6)}
    // Dispatch each bent blade through a reusable scratch buffer. kit.mesh
    // copies it into the material batch immediately, including bent normals.
    const bent=maps.leafBlade.clone(),points=bent.attributes.position,original=maps.leafBlade.attributes.position;
    function leaves(u,y,v,size,n) {
      for(let j=0;j<n;j++){
        let a=tau*j/n+r()*.7,s=size*(.62+r()*.59);
        let c=pick([0xa2bd7a,0xc4ce7f,0xe2c490,0x779566,0x9ebc7c,0xb9d8a3]);
        let bend=r(),twist=r();
        if(near&&food){
          const length=s*(i===0?1.34:1.03),angle=pi*.34+bend*1.02;
          leafTurn.setFromEuler(leafEuler.set(angle,a,(twist-.5)*.92,'YXZ'));
          for(let v=0;v<points.array.length;v++)points.array[v]=original.array[v]*length;
          k.mesh(bent,u,y,v,c,maps.garden,leafTurn);
          if(i===0&&size>.11){
            bladeAt(u,y,v,s*.91,0xadc377,.71+bend,a+.37,.462-twist*.93);
            bladeAt(u,y,v,s*.75,0xe0cb78,1.25+bend,a-.33,.46-twist*.83);
          }
        }else bladeAt(u,y,v,s,c,.73+bend*1.51,a,.38-twist*.76);
      }
    }
    for(let j=0;j<num;j++){
      let u=x+(j-(num-1)*.5)*.38, v=z+r()*.32-.16, y=.56;
      let steps=food?8:4;
      for(let t=0;t<steps;t++){
        let a=[u,y,v];u+=r()*.19-.095;v+=r()*.14-.07;y+=.05+r()*.16;
        rod(a,[u,y,v],.008,0x657e31,'plain',4);
        if(near&&food&&(t===2||t===6)){
          const stake=x+.38*(j-(num-1)*.5),back=z-.097*(y-.58)/1.3;
          rod([stake,y,back],[u,y,v],.005,t===2?0xad7346:0xb79f76,'cloth',4);
          cyl(u,y,v,.014,.018,0xcc9c68,'cloth',6);
        }
        leaves(u,y,v,.33-(t/steps)*.13,detailed?5:3);
        if(food&&t>2&&r()>.55){
          const color=pick([0xdc3510,0xfb521e,0xc7b341]);
          k.serving('tomato',()=>{
            if(foreground||left&&i===0){
              const turn=fine()*.31,spin=fine()*tau;
              // Riper fruit shares the kitchen's dew-beaded surface. The
              // same UV shell is copied into every truss in this batch.
              if(color===0xc7b341)k.mesh(maps.tomato,u-.04,y-.052,v+.092,color,'plain',turn,spin);
              else{
                const tint=color===0xdc3510?0xe9c9a8:white;
                if(!maps.ripe){
                  maps.ripe=maps.tomato.clone();
                  produce(k,maps.ripe,'tomato',u-.04,y-.052,v+.092,tint,turn,spin);
                }else k.mesh(maps.ripe,u-.04,y-.052,v+.092,tint,foodMaterial(k),turn,spin);
              }
              k.mesh(maps.calyx,u-.04,y-.052,v+.092,0x60731f,'plain',turn,spin);
              rod([u-.04,y+.004,v+.092+.055*Math.sin(turn)],[u,y,v],.005,0x67751c,'plain',4);
            }else ball(u-.04,y-.052,v+.092,.052,.047,.051,color,'plain',5);
            leaves(u-.04,y+.002,v+.092,.068,4);
          },'Vine tomato');
        }
      }
    }
    if(trail)for(let j=0;j<num;j++) {
      let u=x+(j-num/2)*.32,y=.69,len=7+Math.floor(r()*11);
      for(let t=0;t<len;t++){
        let v=Math.min(.24,z+t*.205), nu=u+r()*.16-.08;
        let newY=v>.09?y-.135:Math.max(.485,y-.04);
        rod([u,y,v],[nu,newY,Math.min(.24,v+.202)],.009,0x76894d,'plain',4);
        leaves(nu,newY,Math.min(.24,v+.202),.259-t*.003,4);u=nu;y=newY;
      }
    }
  }
  function battery(x,z,h=.09,paint=0x766e4e){
    at(x,h,z,0,()=>{
      box(0,.234,0,.744,.468,.468,paint,'metal');
      box(0,.455,0,.765,.08,.48,paint,'metal');
      for(let x of [-.24,.24]){
        box(x,.244,0,.043,.504,.498,0x584a33,'iron');
        box(x,.38,.254,.071,.112,.028,zinc,'metal');
      }
      plane(0,.277,.239,.24,.094,white,maps.mark);
      for(const sign of [-1,1]){
        const paint=sign<0?0x97381d:black;
        const x=sign*.315;
        cyl(x,.51,-.119,.037,.032,paint,'metal',8);
        cyl(x,.535,-.119,.022,.024,zinc,'metal',6);
        rod([x,.528,-.119],[x,.547,-.21],.015,paint,'iron');
        rod([x,.547,-.21],[x,.476,-.281],.015,paint,'iron');
        line([x,.476,-.281],[x*.41,.132,-.277],.119,.015,'iron',paint);
        rod([x*.41,.132,-.277],[x*.41,.132,-.207],.022,zinc,'metal');
        box(x*.76,.391,.272,.049,.061,.013,0x71634f,'metal');
      }
      // Stamped carrier ribs and polarity marks scratched through
      // the lid enamel. Keep the centre clear of the warning plate.
      for(const s of [-1,1]){
        plane(s*.315,.497,-.052,.032,.006,0xe7dabe,'metal',-pi/2)
        if(s<0)plane(s*.315,.497,-.052,.006,.032,0xe7dabe,'metal',-pi/2)
        for(let j=0;j<3;j++)plane(s*(.141+j*.026),.204,.236,.011,.219,0x514a3e,'metal')
      }
      box(.014,.112,.247,.167,.052,.021,black,'iron');
      for(let j=0;j<4;j++)box(-.039+j*.035,.113,.259,.024,.027,.006,
        j<=i%3?white:0x514e47,j<=i%3?k.glow(0x90e7ea,1.8):'metal');
      box(0,.27,-.251,.205,.034,.03,black,'metal');
      wall(0,.244,0,.758,.5,.494);
      shadow(0,.009,0,1.12,.84,.63);
    })
  }
  function barrel(x,z,tint=0x8b9d97){
    cyl(x,.471,z,.344,.934,tint,'metal',14);
    // Roll the barrel hoops around the shell, emboss the lid and
    // seat a sealed fill port inside a galvanized collar.
    for(let j of [.043,.331,.642,.905])k.mesh(sleeve(.352,.035,14),x,j,z,0x796a53,'iron')
    k.mesh(sleeve(.343,.033,14),x,.928,z,0x676054,'metal')
    k.cyl(x+.175,.945,z,.054,.023,0x997b57,'iron',12)
    k.cyl(x+.175,.963,z,.043,.016,black,'metal',8)
    plane(x+.175,.972,z,.054,.012,zinc,'metal',-pi/2,0,.46)
    if(near)works.stamp(7,x,.478,z+.35,.144,.064)
    wall(x,.471,z,.62,.93,.62);
    shadow(x,.015,z,1.14,1.14,.58);
  }
  function equipment(x,z){
    works.condenser(x,z,detailed);
    if(detailed)at(x,0,z,0,()=>{
        const mat=new T.MeshStandardMaterial({color:0x968f7f,metalness:.35,roughness:.67,side:T.DoubleSide});
        const paddle=new T.PlaneGeometry(1,1,2,5),vertices=paddle.attributes.position;
        for(let j=0;j<vertices.count;j++){
          const s=vertices.getX(j),t=vertices.getY(j)+.5;
          vertices.setXYZ(j,(.105+t*.09)*s-.112*t*t,.044*s-.009*t,.347*(t-.5)-.021*s*s)
        }
        paddle.computeVertexNormals();
        const fan=new T.InstancedMesh(paddle,mat,5);
        fan.position.copy(k.world(0,1.075,0));
        const blade=new T.Object3D();
        for(let j=0;j<5;j++){
          const a=j*tau/5;
          blade.rotation.set(0,a,.03,'YXZ');blade.position.set(.263*Math.sin(a),0,.263*Math.cos(a));
          blade.updateMatrix();
          fan.setMatrixAt(j,blade.matrix);
        }
        cyl(0,1.084,0,.095,.068,0x857969,'metal',10);
        for(let j=0;j<3;j++){
          let hoop=new T.TorusGeometry(.19+j*.157,.014,4,19);
          k.mesh(hoop,0,1.126,0,0x49443b,'metal',pi*.5);
          rod([-.505*Math.sin(j*1.047),1.128,-.505*Math.cos(j*1.047)],[.505*Math.sin(j*1.047),1.128,.505*Math.cos(j*1.047)],.012,0x464338,'metal');
        }
        k.scene.add(fan);let speed=r()*2;
        k.tick((t,dt,wind,feet)=>{fan.visible=feet.distanceToSquared(fan.position)<400;fan.rotation.y+=dt*(2.15+speed+wind)});
    })
  }
  function aerial(x,z) {
    works.aerial(x,z);
    cyl(x,2.23,z,.04,4.46,iron,'metal');
    box(x,.166,z,.32,.33,.32,0xb5ac9b,'concrete');
    for(let j=0;j<3;j++){
      let y=4.42-j*.32;
      box(x,y,z,2.06-j*.47,.029,.045,0xc7bdaf,'metal');
    }
    for(let u of [-1,1])rod([x,2.14,z],[x+u*.93,.08,z],.012,0x83796b,'metal');
    wall(x,1,z,.17,2,.17);
  }
  function living(x,z){
    at(x,.089,z,0,()=>{
      // Three boards on angle stock. The narrower reclaimed planks keep
      // their old screw holes. The finished working surface is 85 cm high.
      const trim=foreground?0x647761:i===1?0x417578:0x96452b;
      for(let j=0;j<3;j++){
        const v=(j-1)*.248;
        box(0,.821,v,1.527+.011*r(),.058,.245,[0xb29572,0xcbac89,0xbfa07a][j],'wood');
        for(const s of [-1,1])plane(s*.663,.851,v,.014,.014,0x594438,'iron',-pi/2);
      }
      for(const s of [-1,1]){
        const u=.661*s;
        for(const v of [-.287,.287]){
          box(u,.402,v,.068,.791,.068,0xd1b992,'timber');
          box(u,.047,v,.081,.094,.081,0x64574b,'iron');
          if(v>0)cyl(u,.732,.341,.015,.021,0xa8a092,'metal',6,pi*.5);
        }
        box(u,.743,0,.076,.101,.667,0x998565,'wood');
        box(u,.204,0,.077,.052,.643,0x846446,'wood');
        beam([u,.286,-.289],[u,.693,.279],.042,.041,0x84776a,'iron');
        box(0,.74,.31*s,1.397,.105,.047,trim,maps.patina);
        box(s*.716,.816,0,.044,.067,.748,0x978673,'iron');
      }
      wall(0,.425,0,1.52,.85,.73);
      shadow(0,.006,0,2.12,1.25,.54);
      // Bunk with a folded quilt
      box(-1.94,.219,0,1.012,.136,2.012,white,'wood');
      for(let x of [-2.35,-1.55])for(let z of [-.84,.84])box(x,.104,z,.082,.2,.082,white,'timber');
      box(-1.94,.36,0,.975,.145,1.947,0xb6ab97,'cloth');
      ball(-1.929,.453,-.618,.425,.105,.273,0xc6b798,'cloth');
      for(let j=0;j<3;j++)box(-1.96+j*.01,.466+j*.058,.489,.893,.067,.784,j===1?0x8c7f66:0x5e6856,'cloth',0,-.044);
      wall(-1.94,.225,0,1.013,.461,2.012);
      shadow(-1.94,.008,0,1.56,2.57,.61);
    })
  }
  function tank(x,z){
    // Blow-moulded pallet tank. The ribs carry the lid load to the cage.
    // The high-water stain is below the rated fill line. A stamped
    // metal plate fixed across two verticals carries the filter record.
    const tote=new T.BoxGeometry(1.31,1.024,1.16,1,3,1);
    const pos=tote.attributes.position,shade=new Float32Array(pos.count*3);
    const fill=.08+.22*Math.sin(4*x+z);
    for(let j=0;j<pos.count;j++){
      const h=pos.getY(j),bottom=h<-.5;
      if(Math.abs(h)<.5)pos.setY(j,fill+(h<0?-.018:.018));
      shade.set(h>0?[.99,.94,.84]:bottom?[.27,.31,.25]:[.51,.62,.53],3*j)
    }
    tote.setAttribute('color',new T.BufferAttribute(shade,3));
    k.mesh(tote,x,.702,z,0xe3dbc1,'cloth');
    box(x,.95,z+.598,.375,.173,.018,0x655e51,'metal');
    works.stamp(7,x,.95,z+.61,.322,.141);
    for(let s of [-1,1]){
      for(let j=0;j<5;j++)box(x+.662*s,.7,z-.477+j*.237,.029,1.045,.024,0x948275,'metal');
      box(x+s*.589,1.217,z,.095,.032,1.114,0x948375,'iron');
      rod([x+s*.579,1.228,z-.476],[x+s*.579,1.228,z+.476],.016,iron,'iron');
      box(x+s*.512,.18,z,.149,.075,1.35,0x785b46,'timber');
    }
    cyl(x,1.281,z,.133,.04,0x9a4021,maps.patina,12);
    for(let j=0;j<9;j++)box(x-.393,.359+j*.092,z+.584,j%2?.052:.1,.011,.011,0x584f42,'metal');
    cyl(x,.325,z+.615,.071,.115,0x847461,'metal',9,pi/2);
    cyl(x,.314,z+.664,.047,.142,black,'iron',8);
    box(x+.064,.399,z+.662,.176,.028,.042,0xaf4425,'metal');
    cyl(x,1.247,z,.156,.088,black,'metal');
    box(x,.113,z,1.45,.225,1.259,white,'timber');
    for(let s of [-1,1]) {
      for(let u=-.6;u<=.61;u+=.24)box(x+u,.7,z+s*.58,.024,1.06,.026,0x928778,'metal');
      for(let y of [.39,.78,1.126]){
        box(x,y,z+s*.59,1.364,.031,.035,0x857b6d,'metal');
        box(x+s*.677,y,z,.032,.032,1.21,0x857b6d,'metal');
      }
    }
    wall(x,.637,z,1.397,1.29,1.21);
    shadow(x,.024,z,2.23,1.86,.55);
  }
  function deck(x,z,w,d) {
    const districtSeed=2*i+(left?0:1);
    let m=Math.round(d/.211);
    for(let j=0;j<m;j++){
      const v=z+((j+.5)/m-.5)*d;
      const cut=foreground&&v-d/(2*m)<-5.105?Math.max(0,x+w/2-.586):0;
      // Split the long spans at a staggered butt joint. UVs follow the
      // actual length of both offcuts and each piece has a distinct end.
      const length=w-cut,split=length*(.29+.4*((j*7+districtSeed)%11)/10);
      const tint=timber();
      let start=x-w*.5;
      for(const span of [split,length-split]){
        plank(start+span*.5,v,span-.006,d/m-.006,tint,j);
        start+=span;
      }
      for(const sign of [-1,1])plane(x-w*.5+split+sign*.045,.09,v+sign*.026,.014,.014,0x544e44,'iron',-pi*.5,0,.17*j);
      for(let sign of [-1,1]){
        const u=x-cut*.5+sign*((w-cut)*.5-.075);
        plane(u,.089,v,.017,.017,0x4e4740,'iron',-pi*.5,0,.3*j);
      }
    }
    if(foreground){
      const back=z-d*.5,cut=Math.ceil((-5.105-back)*m/d)*d/m;
      const width=.586-x+w*.5;
      k.floor(.586-width*.5,.089,back+cut*.5,width,cut,'wood');
      k.floor(x,.089,z+cut*.5,w,d-cut,'wood');
    }else k.floor(x,.089,z,w,d,'wood');
  }
  // Salvaged dock boards. Two bevels cast a narrow moving highlight onto
  // the weathered crown, with end darkening where water enters the grain.
  // The walkable surface remains level across the split.
  function plank(x,z,w,d,tint,id){
    const points=[],uv=[],shade=[],index=[];
    const bevel=Math.min(.009,d*.13),bottom=.003;
    const cross=[[-d*.5,bottom,.22],[-d*.5,.079,.44],[-d*.5+bevel,.088,.78],
      [d*.5-bevel,.088,1],[d*.5,.078,.46],[d*.5,bottom,.22]];
    // Each strip has independent normals. Share both vertices on its
    // diagonal, and share each set of six corners on the sawn ends.
    function corner(s,j,end){
      const [v,h,a]=cross[j];
      const variation=.875+.124*Math.sin(id*7.32+z*13+x+s*.51);
      const damp=.5+.5*Math.cos(1.7*id+2.3*z+x+s*1.68);
      const c=a*variation*(end?.52+.19*damp:1-.17*damp);
      points.push(s*w*.5,h,v);
      if(end)uv.push(h+id*.11,v+x*.37);
      else uv.push((v+.26*id+z*.62)/2.65,(s*w*.5+id*.13+x*.78)/2.65);
      shade.push(c,c*(.977+.023*a),c*(.96+.11*a-.19*damp));
    }
    for(let j=0;j<6;j++){
      const l=(j+1)%6,b=4*j;
      corner(-1,j,false);corner(-1,l,false);corner(1,l,false);corner(1,j,false);
      index.push(b,b+1,b+2,b,b+2,b+3);
    }
    for(const s of [-1,1])for(let j=0;j<6;j++)corner(s,j,true);
    index.push(24,26,25,24,27,26,24,28,27,24,29,28,
      30,31,32,30,32,33,30,33,34,30,34,35);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    k.mesh(g,x,0,z,tint,'wood');
  }
  function clothes(x,z,w){
    for(let a of [x,x+w]){
      cyl(a,1.267,z,.042,2.535,iron,'metal');
      wall(a,1.26,z,.104,2.52,.104);
      box(a,.175,z,.256,.35,.25,0xc2b9ab,'concrete');
    }
    line([x,2.426,z],[x+w,2.426,z],.164,.011,'rope',white);
    let count=Math.floor(w/1.02);
    for(let j=0;j<count;j++) {
      let pos=(j+.5)/count, width=.52+r()*.384,h=.64+r()*.58;
      const sag=t=>2.426-.656*t*(1-t);
      let y=sag(pos),u=x+w*pos;
      for(let a of [-.37,.37]){
        const px=u+a*width,py=sag(pos+a*width/w)+.004
        box(px,py,z,.027,.086,.024,0xd6b787,'timber')
        plane(px,py+.006,z+.013,.028,.011,0x514334,'metal')
      }
      const g=new T.PlaneGeometry(width,h,8,8),p=g.attributes.position;
      const wear=new Float32Array(3*p.count);
      const tint=pick([0x7e7471,0xf5eccc,0xa56642,0x88a0ad,0x4e5157]);
      for(let n=0;n<p.count;n++){
        const v=1-g.attributes.uv.getY(n),a=p.getX(n);
        const sleeve=(j+i)%2===0;
        // A laundered tee hangs by both shoulders beside the towels.
        const span=sleeve?(v===0?.74:v<.37?1:v<.5?.71:.67):1;
        const neck=sleeve&&v===0?.062*Math.max(0,1-Math.abs(a/width)*5):0;
        const s=a*span,fold=Math.sin(a*31+j+.41*v);
        const edge=Math.abs(a/width),band=sleeve?(edge>.37&&v<.37)||neck>0:v===.125||v===.875;
        const dye=(.86+.18*fold)*(1-.24*v**8);
        const rib=band?.39:1;
        wear.set([rib*dye,rib*dye*(band?1.29:1),rib*dye*(band?1.48:.95)],3*n);
        // The pegs are separate wood pieces. Keep the canvas eyelets
        // and rust marks on the tarps, off the cotton laundry.
        g.attributes.uv.setX(n,.12+.76*g.attributes.uv.getX(n));
        p.setXYZ(n,s,sag(pos+s/w)-y-h*v-neck+.019*v*fold,
          .094*v+.042*fold*Math.min(1,5*v));
      }
      g.setAttribute('color',new T.BufferAttribute(wear,3));
      g.computeVertexNormals();
      k.mesh(g,u,y,z,tint,maps.weave);
    }
  }
  function shed(x,z,w,h,d) {
    box(x,h/2,z,w,h,d,0xac957f,'brick');
    box(x,h,z,w+.24,.153,d+.24,0xb9ad9b,'concrete');
    box(x,h+.104,z,w+.13,.061,d+.13,0x7c7163,'roof');
    works.bulkhead(x,z,w,h,d);
    {wall(x,h/2,z,w,h,d+.16);shadow(x,.014,z,w*1.47,d*1.61,.68)}
  }
  function utility(x,z) {
    at(x,0,z,0,()=>{
      cyl(0,1.54,0,.069,3.08,0xdbc9a6,'timber');
      for(let y of [1.65,1.7,2.82,2.86,2.9])cyl(0,y,0,.078,.037,0xdcbd91,'rope');
      box(-.093,1.206,0,.161,.422,.304,0xddd5bf,maps.patina);
      box(-.181,1.206,0,.024,.367,.263,0xc1b49a,maps.patina);
      works.mast();
      for(let j=0;j<3;j++)ball(-.215,1.169,.081-j*.081,.009,.013,.013,white,k.glow([0xffc05a,0xff7142,0x90e7ea][j],1.8),6);
      for(let v of [-.093,.015,.093]){
        line([-.098,1.03,v],[-.146,.176,.085+v],.141,.017);
        line([-.146,.176,.085+v],[.594,.128,.11+v],.021,.016);
      }
      wall(0,1.501,0,.32,3,.193);
    })
  }
  function filtration(x,z) {
    tank(x,z);
    barrel(x+1.26,z,0x638393);
    for(let y of [.538,.802])box(x+.423,y,z+.615,.398,.041,.093,0x766753,'iron');
    for(let u of [x+.316,x+.543]){
      cyl(u,.674,z+.663,.079,.57,0xc3b593,'metal');
      cyl(u,.942,z+.663,.086,.101,0x49585a,'metal');
    }
    rod([x+.316,.429,z+.663],[x+.316,.429,z+.565],.022,0x946943,'metal');
    rod([x+.543,.429,z+.663],[x+.543,.429,z+.565],.022,0x946943,'metal');
    rod([x+.306,.941,z+.663],[x+1.27,.941,z+.663],.022,0x908270,'metal');
    rod([x+1.26,.941,z+.663],[x+1.26,.941,z],.022,0x908270,'metal');
  }
  function growingStation(){
    // Salvaged tomato stakes and hand-tied ties, a plant marker, feeding tube and tin pail.
    const x=-2.233,z=-1.217;
    const marker=maps.plantTag||(maps.plantTag=k.canvas(224,96,(ctx)=>{
      ctx.fillStyle='#c9b589';ctx.fillRect(0,0,224,96);
      ctx.font='italic bold 33px serif';ctx.fillStyle='#3f2b22';ctx.fillText('Roma',56,39);
      ctx.font='bold 23px monospace';ctx.fillText('TOMATO  4/12',28,73);
      for(let j=0;j<1100;j++){ctx.fillStyle='#70503936';ctx.fillRect((j*67)%219,(j*13)%92,3,1)}
    }));
    box(x,.545,z,.046,.825,.047,0xb49e7a,'timber',0,0,.089);
    box(x-.051,.871,z,.076,.054,.055,0x7f6241,'timber');
    box(x-.085,.871,z,.019,.126,.294,0xc7b48e,'plain',0,.082);
    plane(x-.098,.871,z,.294,.126,white,marker,0,-pi/2+.082);
    for(let i=0;i<2;i++)for(let j=0;j<4;j++){
      const v=z+(i?.298:-.19);
      cyl(-2.157,.543+j*.021,v,.066,.018,0xb39b79,'rope',8);
    }
    for(let v of [-1.35,-.865]){
      box(-2.231,.367,v,.022,.44,.041,0xa7a49b,'iron');
      for(let y of [.218,.356,.514])cyl(-2.249,y,v,.018,.024,zinc,'metal',6,0,0,pi/2);
    }
    for(let j=0;j<3;j++){
      let y=1.306+j*.24;
      line([-2.116,y,-1.24],[-.656,y+.035,-1.166],.084,.007,'rope',white);
    }
    line([-.541,.586,-1.364],[-2.156,.619,-1.357],.038,.015,'iron',black);
    line([-2.156,.619,-1.357],[-2.427,.137,-1.6],-.077,.015,'iron',black);
    at(-1.819,.091,-1.721,0,()=>{
      // The galvanized pail is only part full. One rolled shell,
      // crimp ribs and the dark inner waterline replace six capped discs.
      const pail=turned([[145,0,iron],[154,7,zinc],[154,19,iron],[149,24,0x7babb6],
        [162,180,0x9fbec2],[170,186,zinc],[170,192,iron],[164,197,0x98bfc5],
        [179,382,0x98bfc5],[186,389,iron],[184,397,zinc],[188,404,iron],
        [183,412,zinc],[175,409,0xd4d9ce],[174,393,0x7a9196],[166,269,0x282927]],15);
      k.mesh(pail,0,0,0,white,maps.patina);
      k.mesh(turned([[169,283,0x172327],[158,279,0x44514f],[0,279,0x203131]],15),0,0,0,white,'metal');
      for(let s of [-1,1])cyl(0,.36,s*.171,.029,.017,zinc,'metal',8,pi/2);
      let p=[0,.36,-.17];
      for(let j=1;j<=12;j++){
        const a=pi*j/12,q=[-.147*Math.sin(a),.36+.134*Math.sin(a),-.17*Math.cos(a)];
        rod(p,q,.005,0x80634e,'metal',5);p=q;
      }
      wall(0,.208,0,.334,.408,.334);shadow(0,.004,0,.59,.59,.56);
    });
    // A clipped canvas shade over the working shelf. Leeward edge is tied down.
    const cloth=new T.PlaneGeometry(1.34,1.875,13,12),a=cloth.attributes.position;
    for(let j=0;j<a.count;j++) {
      const u=a.getX(j),v=a.getY(j);
      a.setXYZ(j,u+.127*Math.sin(2*u)*(.85-v),v+.117*u,.048*Math.sin(u*27+v*.82)+.077*v*v);
    }
    cloth.computeVertexNormals();
    k.mesh(cloth,-.412,1.618,-4.795,0xb9a37a,maps.weave,-.045,-pi/2,.061);
    rod([-.41,2.71,-5.615],[-.41,2.64,-3.347],.028,0x967e67,'metal');
    for(let j=0;j<5;j++){
      let v=-5.331+.253*j;
      rod([-.41,2.693,v],[-.41,2.44+.043*j,v],.012,white,'rope');
    }
    wall(-.411,1.511,-4.795,.143,2.016,1.337);
    // Buckled galvanized jackets on the two side rails.
    for(let h of [.705,1.046]){
      const run=8.06;
      const pipe=new T.CylinderGeometry(.034,.034,run,12,1,false);
      const uv=pipe.attributes.uv;
      for(let j=0;j<uv.count;j++){
        let u=uv.getX(j),v=uv.getY(j);
        uv.setXY(j,6.1*v+.34*h,u);
      }
      k.mesh(pipe,-1.88,h,-.12,white,maps.patina,0,0,pi/2);
    }
    // Eye splice and a worn line running out to the PV controller.
    for(let u of [-3.31,-1.831,-.212]){
      for(let j=0;j<6;j++){
        k.mesh(sleeve(.048,.011,9),u+j*.012,1.046,-.12,0xcbb18f,'rope',.04,0,pi*.5+.04);
      }
      line([u+.02,1.045,-.144],[u+.074,.96,-.208],.012,.007,'rope',0xb6a484);
    }
    // Sails of patched canvas on the rear side of the shelf.
    const screen=new T.PlaneGeometry(1.393,1.92,21,8);
    let verts=screen.attributes.position;
    for(let j=0;j<verts.count;j++){
      const x=verts.getX(j),y=verts.getY(j);
      verts.setXYZ(j,x,y+.119*x+.043*Math.sin(8*x),.025*Math.sin(x*33+1.47*y)+.055*y*y);
    }
    screen.computeVertexNormals();
    k.mesh(screen,-.456,1.614,-3.443,0x897652,maps.weave,-.036,-pi/2);
    wall(-.456,1.57,-3.497,.14,1.997,1.274);
    // Last season's nursery trays, greenhouse clips and a hand-tool tin.
    box(-1.234,.763,-3.249,.764,.066,1.093,0xb4a187,'wood');
    for(let v of [-3.683,-2.87]){
      for(let u of [-1.54,-.934])box(u,.426,v,.067,.67,.064,0x97816b,'timber');
      beam([-1.54,.14,v],[-.934,.724,v],.047,.042,0xab8a74,'timber');
    }
    wall(-1.234,.447,-3.249,.774,.72,1.108);
    for(let i=0;i<3;i++){
      let z=-3.593+i*.329,u=-1.203+.1*Math.sin(i*3);
      cyl(u,.908,z,.084,.233,0x9f5740,'concrete',10,0,0,0,.126);
      cyl(u,1.004,z,.137,.047,0xb27354,'concrete',10);
      cyl(u,1.029,z,.117,.008,0x392218,'roof',10);
      for(let j=0;j<11;j++){
        const blade=maps.leafBlade.clone();
        const scale=.118+fine()*.236;
        blade.scale(scale,scale,scale).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(fine()*1.22,j*.87,.64,'YXZ')));
        k.mesh(blade,u,1.027,z,0xaac662,maps.garden);
      }
    }
    // Caged work light with a shallow enamel shade and glass chimney.
    line([-2.28,2.617,-2.015],[-2.28,2.192,-2.015],.066,.013,'iron',0x423429);
    at(-2.28,2.191,-2.015,0,()=>{
      cyl(0,-.051,0,.055,.114,0x524333,'iron',9);
      cyl(0,-.127,0,.162,.073,0x896949,'metal',13,0,0,0,.065);
      cyl(0,-.249,0,.077,.195,white,maps.litGlass,11);
      cyl(0,-.249,0,.029,.161,white,k.glow(0xffaa4b,1.71),7);
      cyl(0,-.351,0,.101,.034,0x513827,'iron',11);
      for(let j=0;j<7;j++){
        const a=j*tau/7;
        cyl(.091*Math.sin(a),-.247,.091*Math.cos(a),.006,.217,0x654d3e,'metal',4);
      }
    });
    // Crimp bands, galvanized couplings and cable ties along the edge rail.
    for(let i=0;i<10;i++){
      let x=-3.887+.572*i;
      for(let v of [-.04,.036])cyl(x+v,1.046,-.12,.041,.029,i%3===0?0x77644b:0xa19983,'iron',10,0,0,pi/2);
    }
    let p=[-3.89,.87,-.18];
    for(let j=1;j<=31;j++){
      let u=j/31;
      let q=[-3.89+3.39*u,.875-.203*Math.sin(pi*u),-.177-.042*Math.sin(pi*u)];
      rod(p,q,.014,0x252424,'plain',6);p=q;
    }
    // Stitched under-eave lashings connect a drooping second skin to the pole.
    const edge=new T.PlaneGeometry(4.98,.205,40,4);
    let pos=edge.attributes.position;
    for(let j=0;j<pos.count;j++){
      let u=pos.getX(j),v=pos.getY(j),t=u/4.98+.5;
      pos.setXYZ(j,u,v-.25*Math.sin(pi*t)+.012*Math.cos(29*t)-.281*(t-.5),.044*Math.sin(u*8+v*5));
    }
    edge.computeVertexNormals();k.mesh(edge,-.45,2.872,-3.196,0xcfb489,maps.weave,0,-pi/2);
    for(let j=0;j<5;j++){
      const h=2.512+j*.025;
      cyl(-.41,h,-.717,.087,.024,0xb6a17c,'rope',12,0,0,.071);
    }
    line([-.43,2.6,-.717],[-1.826,2.092,-.803],.119,.012,'rope',0xb9ab8e);
    line([-1.826,2.092,-.803],[-3.358,2.575,-.722],.069,.012,'rope',0xb9ab8e);
    rod([-1.826,2.092,-.803],[-1.93,1.89,-1.224],.015,white,'rope',6);
    // A battery on its rubber risers. The leads run to the post controller.
    at(-2.68,.091,-1.034,0,()=>{
      box(0,.504,0,.394,.022,.256,0x4d4b3d,'iron');
      plane(0,.518,0,.327,.138,white,maps.mark,-pi/2,0,-pi/2);
      for(let j=0;j<8;j++)box(0,.505,-.143-j*.011,.373,.018,.006,0x2e2e24,'metal');
      for(let s of [-1,1]){
        for(let u of [-.296,.296]){
          cyl(u,.516,s*.182,.032,.052,0x867e6c,'metal',10);
          cyl(u,.551,s*.182,.018,.024,s===-1?0x852f26:0x494b49,'metal',6);
        }
        for(let h of [.046,.414])box(-.373,h,s*.172,.021,.076,.114,0x918774,'iron');
        for(let j=0;j<6;j++)box(-.374,.126+j*.036,s*.101,.012,.012,.159,0x363933,'metal');
      }
      for(let u of [-.236,.236]) {
        box(u,.504,0,.055,.023,.446,0x7a6950,'iron');
        for(let v of [-.188,.188])cyl(u,.525,v,.012,.016,zinc,'metal',6);
      }
      line([.296,.553,.182],[.454,.393,.276],-.062,.013,'iron',black);
      line([.454,.393,.276],[.982,.684,.806],.133,.013,'iron',black);
      line([.982,.684,.806],[2.187,1.019,.37],.08,.012,'iron',black);
    });
  }
  function outlook(){
    // Timber extension bolted through the brick parapet and braced to
    // the steel heads above the top-floor windows.
    r=localRandom(324751);pick=list=>list[Math.floor(r()*list.length)];
    const edge=x=>2.454-Math.max(0,x+4.11)*.428;
    // Cut each plank to the outline of the angled balcony. The floor
    // strips and guardrail colliders follow that same cut.
    for(let j=0;j<31;j++){
      const dx=6.49/31,x=-5.885+dx*(j+.5),front=edge(x)+.035;
      at(x,0,(front-2.245)*.5,pi/2,()=>plank(0,0,front+2.245,dx-.005,timber(),j));
      k.floor(x,.089,(front-2.245)*.5,dx,front+2.245,'wood');
      wall(x,.637,edge(x),dx+.015,1.16,.108);
      for(let z of [front-.13,-.084])cyl(x,.091,z,.009,.006,iron,'iron',5);
    }
    const posts=[-5.79,-4.11,-2.66,-1.05,.532]
    for(let j=0;j<posts.length;j++){
      const x=posts[j],z=edge(x);
      beam([x,-.099,-1.825],[x,-.099,z+.09],.138,.181,0x846e5b,'iron');
      beam([x,-1.096,.035],[x,-.15,z-.129],.084,.135,0x796251,'iron');
      box(x,-.678,.034,.18,1.041,.071,0x726351,'iron');
      for(let y of [-.97,-.611,-.254])cyl(x,y,.079,.033,.024,zinc,'iron',6,pi/2);
      cyl(x,.55,z,.042,1.12,0xb89d7b,'iron',10);
      for(let y of [.143,.52,1.079])cyl(x,y,z,.063,.09,0x96775e,'metal',10);
      if(j===0)continue;
      const a=posts[j-1],b=edge(a);
      beam([a,-.066,b],[x,-.066,z],.152,.129,0xb29d8d,'wood');
      // Keep the survey profile under the birds. Lay the patina along
      // the rail, with a fresh section of plating on each length.
      const angle=Math.atan2(b-z,x-a),span=Math.hypot(x-a,z-b);
      const guard=new T.CylinderGeometry(.047,.047,span,5,1,true);
      const uv=guard.attributes.uv;
      for(let t=0;t<uv.count;t++)uv.setXY(t,j*.19+uv.getY(t)*span/1.25,uv.getX(t)+.32*j);
      delta.set(x-a,0,z-b).normalize();
      rotation.setFromUnitVectors(axis,delta);
      k.mesh(guard,(a+x)*.5,1.086,(b+z)*.5,j===2?0xc9dbea:0xffead2,maps.patina,rotation);
      line([a,.52,b],[x,.52,z],.076,.017,'rope',0xa9987a);
      // A crimp under the handrail supports the low-voltage feeder.
      // The bands and cable share an axis with the angled rail.
      at(a,1.086,b,angle,()=>{
        for(const m of [.092,span-.052]){
          k.mesh(sleeve(.055,.041,12),m,0,0,0xd0a77a,'metal',0,0,pi/2);
          box(m,-.058,0,.038,.042,.035,0x827260,'iron');
          cyl(m,-.063,.022,.012,.014,zinc,'metal',6,pi/2);
        }
        line([0,-.07,0],[span,-.07,0],.107,.011,'iron',black);
        for(const m of [.126,.143,.161,.179])
          k.mesh(sleeve(.053,.016,10),m,0,0,0xb29076,'rope',0,0,pi/2+.074);
      });
    }
    for(let x of [-5.79,.532]){
      const z=edge(x);
      wall(x,.61,(z-.115)*.5,.109,1.135,z+.115);
      cyl(x,.551,.048,.048,1.115,0x81684a,'iron',9);
      for(let y of [.52,1.086])rod([x,y,-.115],[x,y,z],.038,0xb19976,'iron',10);
    }
    pergola(-4.005,-.035,3.708,2.994,0xd9c29d,-.31);
    plane(-3.868,.094,.174,2.077,2.607,white,maps.rug,-pi/2,.0,pi/2);
    at(-.552,.106,.015,-1.232,()=>panel(0,0));
    plant(-1.989,.159,4,true,false);
    battery(-2.986,.631,.09,0x708072);
    battery(-3.799,.631,.09,0x91825a);
    at(-3.181,0,1.733,.405,()=>sandbags(0,0));
    utility(-2.151,1.462);
    barrel(-2.689,-.875,0x468483);
    at(-1.639,.095,-1.274,.06,()=>battery(0,0,0));
    line([-2.15,2.995,1.462],[1.279,5.299,-2.485],.514,.013,'iron',black,true);
    // The far cable clevis is bolted to the opposite end of the block.
    cyl(9.625,1.634,19.73,.061,5.012,0x9f8973,'iron',9);
    for(let h of [-.68,-.17,.31]){
      cyl(9.625,h,19.73,.094,.087,0x74665c,'metal',9);
      box(9.625,h,19.88,.143,.068,.379,0x644c3b,'iron');
    }
    rod([9.625,1.627,19.73],[10.917,0,19.846],.037,0x735d4a,'iron');
    line([-2.15,3.065,1.462],[9.625,3.964,19.73],1.13,.014,'iron',black,true);
    line([-2.22,1.107,1.492],[-2.618,.465,.803],.234,.022);
    line([-2.22,.946,1.500],[-3.119,.329,.889],.227,.017);
    line([-2.221,.942,1.452],[-.473,1.273,.215],.543,.021);
    // A loose, scalloped canvas flap on the canal side of the shelter.
    const flap=new T.PlaneGeometry(1,1,28,6);
    const pts=flap.attributes.position;
    for(let j=0;j<pts.count;j++){
      const u=pts.getX(j)+.5,v=.5-pts.getY(j);
      const top=3.115-.31*u-.25*Math.sin(pi*u);
      const sag=(.31+.13*Math.sin(pi*u)+.093*Math.sin(u*18.)+.02*Math.sin(u*41.))*(1.-smoothEnd(u));
      pts.setXYZ(j,-2.151+v*(.085+.115*Math.sin(u*19)),top-v*sag,-1.532+2.994*u);
    }
    function smoothEnd(u){let t=Math.min(1,Math.max(0,(u-.81)/.19));return t*t*(3-2*t)}
    flap.computeVertexNormals();
    k.mesh(flap,0,0,0,0xc5a781,maps.weave);
    for(let j=0;j<5;j++) {
      const u=-4.115+j*.489;
      bulb(u,2.89-.177*Math.sin(j*pi*.25),1.472);
    }
    line([-4.115,2.89,1.472],[-2.154,2.89,1.472],.174,.011);
    k.light(-1.867,2.542,1.391,0xffb261,1.35,2.94);
  }

  function sandbags(x,z){
    for(let j=0;j<5;j++){
      let layer=j<3?0:1;
      let u=x+(j-(layer?3.5:1))*.481;
      let v=z+r()*.053,h=.194+.187*layer;
      // Woven flood sacks. The fill spreads under load, thinning out
      // towards the selvage and pinching flat at both sewn ends.
      const sack=new T.BufferGeometry(),p=[],dye=[],uv=[],index=[];
      const stations=[-1,-.93,-.73,-.29,.29,.73,.93,1];
      const shape=t=>Math.sign(t)*Math.pow(Math.abs(t),.69);
      for(let row=0;row<stations.length;row++){
        const t=stations[row],fill=Math.sqrt(1-t**6);
        for(let col=0;col<=16;col++){
          const a=col*pi/8,s=Math.sin(a),q=Math.cos(a),seam=col%8===0;
          const x=.252*t+.009*Math.cos(6*q+j)*t**4;
          const z=shape(q)*(.137+.068*fill+(seam?.018:0));
          const gather=Math.cos(t*12+q*8+j)*(.005+.018*t**4);
          const y=shape(s)*fill*(layer?.117:.105)+gather+.009*q;
          const light=(seam?.49:.77+.17*s+.07*Math.cos(13*t+7*q+j))*(.71+.29*fill);
          p.push(x,Math.max(-.103,y),z);
          dye.push(light,light*(.95+.05*s),light*(.89+.11*s));
          uv.push(t*.45+.42*j,.123*j+col/8);
          if(row&&col){
            const n=row*17+col;
            index.push(n-18,n-1,n,n-18,n,n-17);
          }
        }
      }
      sack.setAttribute('position',new T.Float32BufferAttribute(p,3));
      sack.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      sack.setAttribute('color',new T.Float32BufferAttribute(dye,3));
      sack.setIndex(index);sack.computeVertexNormals();
      k.mesh(sack,u,h,v,pick([0xd6c5a1,0xd3c9b6,0xb6a48b]),'cloth',0,.044*Math.sin(j),0);
      shadow(u,.097,v,.746,.693,.74);
    }
    wall(x,.27,z,1.48,.418,.464);
  }

  at(0,b.roof,0,0,()=>{
    parapets();
    works.roof();
    if(i===1)crossing();
    if(left&&i===1){
      deck(-1.854,-3.05,7.54,5.566);
      pergola(-3.044,-3.196,5.27,4.98,0xdbcba5,-.281);
      living(-2.74,-4.42);
      // Copper service runs on the party wall behind the solar converter.
      for(const u of [-1.163,-1.262,-3.934]) {
        cyl(5.765,1.667,u,.037,3.24,0x96816a,'metal',7);
        for(let j=0;j<4;j++){
          const h=.521+.739*j;
          cyl(5.765,h,u,.051,.036,0x77624f,'iron',8);
          box(5.885,h,u,.239,.023,.035,0xa89785,'metal');
        }
      }
      for(const y of [2.036,2.162]){
        rod([5.765,y,-1.272],[5.765,y,-3.924],.029,0xaa8d6e,'metal');
      }
      box(5.626,1.707,-3.276,.366,.871,.715,0x887c61,'iron');
      box(5.427,1.719,-3.276,.065,.754,.638,0x8e8b7a,'metal');
      plane(5.389,1.741,-3.276,.43,.168,white,maps.mark,0,-pi/2);
      wall(5.611,1.7,-3.276,.382,.89,.723);
      growingStation();
      plane(-3.571,.096,-2.317,2.121,3.492,white,maps.rug,-pi/2,.0,pi/2);
      at(1.104,.289,-1.59,-1.194,()=>panel(0,0));
      plant(-1.381,-1.126,4,true,true);
      sandbags(-2.94,-.49);
      battery(-2.68,-1.034,.091,0x6a6a45);
      battery(-.896,-1.713,.091,0x737863);
      utility(-.41,-.717);
      // Feed cables share the mast supporting the festoon run.
      line([-.41,2.88,-.717],[4.912,3.19,-.282],.57,.015,'iron',black,true);
      cyl(4.912,1.652,-.282,.044,3.304,0x95836b,'metal');
      wall(4.912,1.612,-.282,.108,3.216,.108);
      line([4.912,3.19,-.282],[4.912,6.23,20.417],1.923,.018,'iron',black,true);
      line([-.42,1.14,-.706],[-.555,.441,-1.71],.441,.017);
      plant(4.836,-1.21,4,false,true);
      barrel(4.95,-2.413,0x62766d);
      shed(-3.731,-9.064,3.116,2.9,2.285);
      equipment(4.499,-8.892);
      clothes(-.89,-9.833,4.025);
      aerial(-1.635,-9.115);
      filtration(1.247,-7.871);
    }else if(!left&&i===1){
      deck(-2.713,-2.528,5.746,4.403);
      pergola(-2.657,-2.456,5.4,4.088,0x4b7395,.253);
      living(-2.66,-3.048);
      plane(-2.708,.101,-1.447,1.134,2.325,white,maps.rug,-pi/2,0,pi/2);
      plant(-3.883,-.904,6,true,true);
      battery(-.415,-2.097);
      battery(-.38,-2.655);
      panel(.973,-1.17);
      plant(4.92,-1.11,3,false,true);
      tower(3.186,-6.18,1.061);
      filtration(-4.541,-8.933);
      equipment(-.98,-9.226);
      clothes(.081,-9.622,4.94);
      aerial(-4.931,-10.07);
      line([-5.357,2.96,-.412],[3.186,3.11,-4.36],.835,.018,'iron',black,true);
    }else if(left&&i===2){
      tower(.451,-6.559,1.204);
      panel(-4.476,-1.19,2);
      plant(.41,-1.013,7,true,true);
      plant(3.628,-1.347,6,false,true);
      equipment(-4.017,-9.173);
      aerial(4.576,-8.68);
      tank(4.475,-5.282);
      barrel(4.352,-6.625);
      clothes(-4.91,-3.49,3.121);
      line([-4.91,2.42,-3.49],[-.019,3.71,-4.281],.463,.014,'iron',black,true);
    }else if(!left&&i===2){
      deck(-2.752,-2.776,5.69,4.628);
      pergola(-2.688,-2.821,5.29,4.608,0x718fb2,-.394);
      const tarp=new T.PlaneGeometry(5.29,.444,24,3);
      const edge=tarp.attributes.position;
      for(let j=0;j<edge.count;j++){
        const x=edge.getX(j),v=edge.getY(j),t=x/5.29+.5;
        edge.setXYZ(j,x,v-.308*Math.sin(t*pi)-.041*Math.sin(9*x),.034*Math.sin(x*12+v*4));
      }
      tarp.computeVertexNormals();
      k.mesh(tarp,-2.688,2.574,-.51,0x4f7fa6,maps.weave);
      living(-2.628,-3.336);
      plane(-2.596,.098,-1.706,1.565,2.811,white,maps.rug,-pi/2,0,pi/2);
      plant(-4.123,-1.111,5,true,true);
      plant(4.149,-2.946,5,true);
      panel(1.46,-1.24,2);
      tank(-4.285,-8.457);
      barrel(-4.63,-7.256);
      shed(1.708,-9.068,3.148,2.778,2.473);
      aerial(-.735,-9.834);
      tower(-1.824,-7.767,.97,true);
      equipment(3.568,-6.928);
      battery(2.91,-3.381,.0);
      battery(-.87,-.982);
      clothes(1.625,-4.49,3.611);
      line([-.043,2.741,-.514],[5.232,2.426,-4.49],.496,.013,'iron',black,true);
    }else if(near){
      if(left===(i===0)){
        tower(left?1.29:-1.903,-4.225,.92);
        panel(-3.942,left?-3.344:-1.251,2);
        aerial(3.73,-9.414);
        plant(3.707,-.779,6,false,true);
        shed(-2.073,-8.575,3.131,2.754,2.483);
        if(left)outlook();
      } else {
        tank(-4.396,-3.83);
        panel(2.532,-1.1,2);
        pergola(-1.421,-2.65,5.223,4.44,left?0x537e9f:0xd3b88e,.298);
        plant(-1.294,-.99,6,false,true);
        equipment(3.495,-5.385);
        aerial(4.671,-5.161);
        shed(-2.093,-8.339,3.024,3.12,2.276);
      }
    }else{
      if((i+b.side)%3===0) tower(-1.535,-3.998,.88+r()*.393);
      else {
        if(r()<.7)pergola(-1.751,-2.87,5.11,4.224,pick([0xd6bd89,0x557691,0xada27b]),.48);
        panel(2.304,-1.281,2);
        shed(-2.285,-7.65,3.087,2.711,2.181);
      }
      aerial(3.73,-6.341);
    }
    camp(k,b,{maps,rod,cyl,line,bulb,jumper});
  });
}
