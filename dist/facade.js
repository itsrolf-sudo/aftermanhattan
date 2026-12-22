import {plateW,plateH,printTrim,patch,trough,frieze,court,cable} from './tenement-trim.js';
import * as T from 'three';
import {graffiti,entranceX,oldAds} from './stores.js';
import {roomPrint,shadeSlats} from './window-flats.js';

const iron = 0xb6a194, soot = 0x91837b, white=0xffffff;
const schemes = [
 // masonry, tint, lintel and sill, upper cornice, sash, windows, window width, crown
 ['brick',  0xfaded1,0xb9a497,0x445451,0x594539,[-4.55,-2.6,0,2.6,4.55],1.18,2],
 ['brick2', 0xffeee6,0xd6cbbc,0x435556,0x887963,[-4.36,-1.72,1.72,4.36],1.35,1],
 ['brick',  0xffc6a3,0xc69377,0x493c33,0x763926,[-4.8,-2.8,-.9,1.1,3.1,4.8],1.02,0],
 ['brick2', 0xdcc3b4,0xf3eee2,0xb19271,0x776c5a,[-4.42,-2.22,.25,2.73,4.69],1.12,1],
 ['brick',  0xffddbf,0xc8b8a4,0x756358,0x48392e,[-4.5,-2.1,2.1,4.5],1.26,0],
 ['brick',  0xc3a19c,0xe7ccb0,0x456764,0xa09786,[-4.5,-1.4,1.4,4.5],1.18,1],
 ['brick2', 0xe0daca,0x9a755b,0x655b51,0x514137,[-4.72,-2.36,0,2.36,4.72],1.22,2],
 ['brick',  0xe8ccc6,0xd3b599,0x343730,0x704c3c,[-4.55,-2.86,0,2.86,4.55],1,2],
 ['brick2', 0xedd1c9,0xcdaf90,0x464b45,0x312f2e,[-4.7,-2.4,0,2.4,4.7],1.1,0],
 ['brick',  0xffc9b7,0xf7ebde,0x437068,0x493b34,[-4.65,-2.45,.16,2.43,4.65],1.14,2],
 ['brick2', 0xfcebd2,0xb8a38b,0x665b4f,0x6e422e,[-4.5,-2.72,0,2.72,4.5],1.2,1],
 ['brick',  0xe5a292,0xa89b88,0x435957,0x73533d,[-4.2,-1.75,1.75,4.2],1.28,2],
 ['brick',  0xffedc9,0xecd6ab,0x385d59,0x564b3c,[-4.6,-2.35,0,2.35,4.6],1.12,1],
 ['brick2', 0xe6beb2,0x996943,0x5d4c49,0x50352e,[-4.7,-2.98,-.85,.85,2.98,4.7],1.03,2],
 ['brick',  0xdfaea2,0xf2e3d2,0x65736c,0x634436,[-4.25,-1.25,1.25,4.25],1.38,1],
 ['brick2', 0xfbf5f0,0xc6a580,0x6f5944,0x514431,[-4.4,-2.48,0,2.48,4.4],1.16,0]
];
// Tileable weathering in metre-scale wall space. Low frequencies control the
// plaster loss and salts; a second, elongated channel carries rainwater.
function masonrySurface(k) {
 const N=512,field=new Float32Array(N*N),drip=new Float32Array(N*N);
 let state=276;
 const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5;
 function octave(out,w,h,weight) {
  const lattice=Float32Array.from({length:w*h},noise),mx=w-1,my=h-1;
  for(let y=0;y<N;y++){
   const v=y*h/N,j=v|0,b=v-j,i0=j*w,i1=((j+1)&my)*w;
   for(let x=0;x<N;x++){
    const u=x*w/N,i=u|0,z=(i+1)&mx,a=u-i;
    out[y*N+x]+=weight*((lattice[i0+i]*(1-a)+lattice[i0+z]*a)*(1-b)+(lattice[i1+i]*(1-a)+lattice[i1+z]*a)*b);
   }
  }
 }
 for(let f=4;f<=N;f*=2){
  octave(field,f,f,1.1/Math.pow(f,.24));
  octave(drip,f,Math.max(2,f/8),.42);
 }
 const bytes=new Uint8Array(N*N*4),pack=a=>Math.min(255,Math.max(0,Math.round(a*255)));
 for(let i=0;i<N*N;i++){
  // Fractured lime wash has a sharper transition than the underlying
  // masonry tone. Retain broad dry patches between the vertical tracks.
  const salt=field[i],seep=drip[i];
  bytes[4*i]=pack(.45+1.19*salt+.09*seep);bytes[4*i+1]=pack(.48+seep*(1.13-.34*salt));
  bytes[4*i+2]=pack(.5+noise());bytes[4*i+3]=255;
 }
 const mask=new T.DataTexture(bytes,N,N,T.RGBAFormat);
 mask.wrapS=mask.wrapT=T.RepeatWrapping;mask.magFilter=T.LinearFilter;
 mask.minFilter=T.LinearMipmapLinearFilter;mask.generateMipmaps=mask.needsUpdate=true;
 for(const m of [k.mats.brick,k.mats.brick2]){

  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'/masonry-5';
  m.onBeforeCompile=function(shader,r){
   prior.call(this,shader,r);
   shader.uniforms.uDeposit={value:mask};
   shader.fragmentShader='uniform sampler2D uDeposit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 wallP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
    // Drive facade runoff in metres. Slightly skew the sampling axes so
    // neither the drip pattern nor lime wash repeats every building.
    vec2 swept=vec2(wallP.x+wallP.z,wallP.y+.016*wallP.z-.007*wallP.x);
    vec3 grit=texture2D(uDeposit,swept*vec2(.081,.091)).rgb;
    vec2 pore=texture2D(uDeposit,swept*vec2(.359,.324)).rg;
    // Wet line by the current water level, then a thin chalk line left by
    // the old surge. Both wick up the same porous mortar.
    float level=wallP.y-.19*(grit.r-.5)-.056*(pore.r-.5);
    float floodBand=1.-smoothstep(.96,1.42,level);
    float wrack=1.-smoothstep(.009,.094,abs(level-1.446));
    float damp=1.-smoothstep(.09,.74,grit.r*.5+grit.g*.5);
    // Mortar efflorescence creeps up the pilasters and follows wet patches.
    float wallEdge=abs(fract((wallP.z+(wallP.z<-43.?14.:0.))/12.+.5)-.5)*12.;
    float efflorescence=1.-smoothstep(.05,1.15,wallEdge);
    float age=.52*grit.r+.44*pore.r+.201*(grit.b-.5)+.21*pore.g+efflorescence*.166;
    float salt=smoothstep(.715,.956,age);
    // Patchy green growth where the downspout joints seep and across the
    // splash zone. Discolouration remains on the bricks after they dry.
    float leak=efflorescence*(1.-smoothstep(.05,.57,grit.g));
    float moss=smoothstep(.52,.84,.53*pore.r+.37*pore.g+.32*grit.b);
    moss*=max(leak,floodBand);
    float grain=dot(diffuseColor.rgb,vec3(.28,.57,.15));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grain)*vec3(1.16,1.,.89),.18+.39*grit.r);
    diffuseColor.rgb*=mix(.51,1.21,1.-damp)*mix(.82,1.13,pore.g);
    // Uneven limewash remains brighter on the protected brick near the
    // joint. Dissolved iron runs down from rusting service brackets.
    vec3 limeTone=(.25+.92*grain)*vec3(1.,.925,.795);
    diffuseColor.rgb=mix(diffuseColor.rgb,limeTone,salt*(.65+.21*efflorescence));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.67,.51),leak*(.26+.54*pore.g));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.48,.32),floodBand);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.31,.23),wrack*(.17+.23*pore.g));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.63,.24)*(.026+grain),moss*.81);
   `);
  };
 }
}
// Thin pickets are triangular profiles. Their ends are welded into a solid beam.
function pickets(k){
 let geo=panels();
 // Give the visibility bins one section of rail at a time. A whole
 // building's balusters must not be inseparable in a street-level view.
 function flush(){
  if(!geo.length)return;
  k.mesh(geo.finish(),0,0,0,iron,'iron');geo=panels();
 }
 function bar(x,y,z,w,h){
  if(geo.length>=18*12)flush();
  const d=w*.58,s=.53*x+.82*z,t=.46*y;
  const a=[x-d,y-h/2,z+d*.53],b=[x+d,y-h/2,z+d*.53],c=[x,y-h/2,z-d];
  for(const [p,q] of [[a,b],[b,c],[c,a]]){
   geo.face(p,q,[q[0],q[1]+h,q[2]],[p[0],p[1]+h,p[2]],s,t,s+w,t+h*.5,[.42,.45,.87,1.19]);
  }
 }
 return {bar,flush};
}
let rooms,streak,grate,ac,rosette;
const slatDrops=[];
function materials(k) {
 const {rand,pick,canvas}=k;
 rooms=canvas(1024,1536,(c)=>{
  // Interior finishes behind the moving sashes. The blinds hang on a separate plane inside the room.
  for(let i=0;i<16;i++){
   c.save(); c.translate((i%4)*256,Math.floor(i/4)*384);
   c.beginPath();c.rect(0,0,256,384);c.clip();
   c.fillStyle=pick(['#3d3634','#494035','#353133','#48484b','#30373a']);c.fillRect(0,0,256,384);
   // Retain the original blind heights, colours, lean and cloth widths.
   // Brush detail has a separate seed from the playable district.
   const brush=stream(13577+i*217);
   if(i<6){
    slatDrops[i]=(28+rand()*315)/384;
    shadeSlats(c,pick(['#aa9579','#a1978b','#e7d5bb','#9d8f77']),rand()*.106-.053,brush);
   }else{
    roomPrint(c,i,brush);
    if(i<12){
     // Side falloff behind each gathered curtain. The actual folds
     // hang closer to the sash, clear of the furniture and ceiling.
     const dye=pick(['#846c5d','#777567','#988b7a','#6e5b4f','#8c8f8a']);
     for(const side of [0,1]){
      const x=side*256,end=x+(1-2*side)*(24+rand()*96);
      const shade=c.createLinearGradient(x,0,end,0);
      shade.addColorStop(0,'#171014d0');shade.addColorStop(.54,dye+'3a');shade.addColorStop(1,dye+'00');
      c.fillStyle=shade;c.fillRect(x,0,end-x,384);
     }
    }
   }
   let gl=c.createLinearGradient(0,0,56,384);
   gl.addColorStop(0,'#141214b8');gl.addColorStop(.37,'#36272216');gl.addColorStop(.68,'#ece1c40e');gl.addColorStop(1,'#190d0e8b');
   c.fillStyle=gl;c.fillRect(0,0,256,384);
   for(let j=0;j<6;j++){
    c.fillStyle=pick(['#d8c89f0b','#ffe8c00d','#392f2922']); c.fillRect(rand()*256,0,rand()*94,384);
   }
   if(i===15||i===5){
    for(let j=0;j<11;j++){
     const a=j*.571+rand()*.24; let x=232,y=373;
     c.strokeStyle='#251e1926'; c.beginPath();c.moveTo(x,y);
     for(let p=0;p<8;p++) c.lineTo(x+=Math.cos(a)*25+rand()*13-6,y+=Math.sin(a)*21+rand()*17-8);
     c.stroke();
    }
   }
   for(let j=0;j<2100;j++){
    c.fillStyle=pick(['#3e363329','#eee9e51f','#251f1a30']);
    c.fillRect(rand()*255,rand()*384,rand()*3,rand()*.18+(rand()>.98?rand()*64:2));
   }
   let dark=c.createRadialGradient(124,212,82,128,210,207);
   dark.addColorStop(0,'#110f0d00');dark.addColorStop(1,'#110f0d98');c.fillStyle=dark;c.fillRect(0,0,256,384);
   c.restore();
  }
 },{roughness:.94});
 masonrySurface(k);
 rosette=canvas(256,96,c=>{
  // Lost-wax leaf pattern on the cornice, filled with iron oxide.
  const r=stream(585);
  c.fillStyle='#897f6e';c.fillRect(0,0,256,96);
  c.strokeStyle='#312e2a';c.lineWidth=6;c.strokeRect(4,4,248,88);
  c.strokeStyle='#c0af8c';c.lineWidth=3;c.strokeRect(8,8,240,80);
  for(let dx of [-1,1]){
   c.save();c.translate(128,48);c.scale(dx,1);
   for(let j=0;j<6;j++){
    c.save();c.translate(39+j*12,0);c.rotate(j%2?.56:-.5);
    c.fillStyle='#464641';c.fillRect(-5,-19,11,42);
    c.fillStyle='#aba486';c.fillRect(-3,-19,7,40);
    c.restore();
   }
   c.restore();
  }
  c.translate(128,48);
  for(let j=0;j<8;j++){
   c.rotate(Math.PI/4);c.fillStyle='#36352e';c.fillRect(-9,4,18,29);
   c.fillStyle='#c5bd9c';c.fillRect(-5,6,12,24);
  }
  c.fillStyle='#776353';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();
  for(let j=0;j<3200;j++){
   c.fillStyle=r()<.49?'#211a1790':'#95643a88';
   c.fillRect(r()*256-128,r()*96-48,1+r()*3,1+r()*4);
  }
 },{roughness:.82,metalness:.32});
 streak=canvas(512,384,c=>{
  // Damp patches follow the ends of the drip edge below the track.
  // Use the original runoff sheet so this also reaches the service side.
  for(let x of [119,388]){
   const stain=c.createRadialGradient(x,3,6,x,3,88);
   stain.addColorStop(0,'#34221374');stain.addColorStop(.55,'#42321928');
   stain.addColorStop(1,'#42291600');c.fillStyle=stain;
   c.fillRect(x-90,0,180,93);
  }
  for(let i=0;i<1600;i++){
   const x=50+rand()*412,w=rand()*16,h=(1+rand()**4*310)*(.34+.66*Math.abs(x-256)/206);
   const g=c.createLinearGradient(x,0,x,h+28);
   g.addColorStop(0,pick(['#23191538','#29261d51','#341e085b','#d3c7a954','#40331570']));
   g.addColorStop(1,'#201c1000'); c.fillStyle=g;
   c.fillRect(x,0,w,h+32);
  }
  for(let i=0;i<290;i++){
   let x=42+rand()*408,y=rand()**3*310;
   c.fillStyle=pick(['#a498832d','#dbcfae24','#625e432f']);c.fillRect(x,y,2+rand()*8,2+rand()*10);
  }
 },{transparent:true,depthWrite:false});
 grate=canvas(256,256,c=>{
  c.fillStyle='#29231f';
  for(let x=0;x<256;x+=16)c.fillRect(x,0,6,256);
  for(let y=0;y<256;y+=72)c.fillRect(0,y,256,5);
  c.fillStyle='#69594c';
  for(let x=0;x<256;x+=16)c.fillRect(x,0,2,256);
  // Folded grating edges. Keep oxidation on the steel ribs and leave
  // the slots open to light and rain.
  const p=stream(1934);
  for(let x=0;x<256;x+=16){
   for(let y=0;y<256;y+=72){
    c.fillStyle='#161317';c.fillRect(x,y,6,5);
    c.fillStyle='#936f54';c.fillRect(x,y,4,3);
    c.fillStyle='#cbaa808c';c.fillRect(x,y,4,1);
   }
   for(let j=0;j<14;j++){
    const y=p()*256,d=3+p()*29;
    c.fillStyle='#9b613d90';c.fillRect(x+1,y,3,d);
    c.fillStyle='#dbbfa27a';c.fillRect(x,y,1,d*.65);
   }
  }
  for(let j=0;j<1500;j++){c.fillStyle='#b8775433'; c.fillRect(rand()*255,rand()*255,rand()*4,1);}
 },{alphaTest:.38,side:T.DoubleSide,roughness:.72,metalness:.4});
 grate.map.wrapS=grate.map.wrapT=T.RepeatWrapping;
 ac=canvas(256,128,c=>{
  c.fillStyle='#bfbab0';c.fillRect(0,0,256,128);
  // Louvered condenser coil, fan and corroded fasteners, seen through the cage.
  c.fillStyle='#221f1c'; c.fillRect(12,10,196,108);
  c.fillStyle='#817562';for(let i=13;i<207;i+=3)c.fillRect(i,10,1,108);
  c.save();c.translate(110,64);
  c.fillStyle='#181d21';c.beginPath();c.arc(0,0,53,0,6.29);c.fill();
  c.lineWidth=1;c.strokeStyle='#625446';c.stroke();
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3);
   c.fillStyle='#635749';
   c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-4,20,-27,30,-9,47);
   c.quadraticCurveTo(9,52,20,41);c.lineTo(5,1);c.fill();
   c.strokeStyle='#271f19';c.stroke();
  }
  c.fillStyle='#a6967d';c.beginPath();c.arc(0,0,10,0,6.29);c.fill();
  c.restore();
  for(let x=18;x<207;x+=28)for(const y of [5,123]){
   c.fillStyle='#705943';c.fillRect(x,y-2,4,4);
   c.fillStyle='#302d22';c.fillRect(x,y-1,3,2);
  }
  for(let x=13;x<207;x+=6) {
   c.fillStyle='#807460';c.fillRect(x,10,1,108);
  }
  for(let y=14;y<118;y+=9){
   c.fillStyle='#2c2119c9';c.fillRect(12,y+1,196,2);c.fillStyle='#bfb5a4';c.fillRect(12,y,196,1);
  }
  for(let x=35;x<201;x+=48){c.fillStyle='#a19c8e';c.fillRect(x,10,4,108)}
  c.fillStyle='#5d6269';c.fillRect(213,14,34,12);
  c.fillStyle='#c1ad9a';c.fillRect(217,17,15,4);
  c.fillStyle='#433e39';c.fillRect(218,69,24,36);
  for(const y of [77,94]){
   c.fillStyle='#b0a894';c.beginPath();c.arc(230,y,6,0,6.3);c.fill();
   c.fillStyle='#382e2b';c.fillRect(229,y-5,2,5);
  }
  c.fillStyle='#e4d7b6';c.fillRect(214,35,32,22);
  c.font='bold 8px sans-serif';c.fillStyle='#56351e';c.fillText('115 V',218,44,24);
  for(let i=0;i<4;i++)c.fillRect(217,46+2*i,21-i*3,1);
  const stain=stream(1771);
  for(let x=14;x<=248;x+=23){
   const d=stain()*23;
   c.fillStyle='#6a3b2159';c.fillRect(x,126-d,3,d);
   c.fillStyle='#8c6247';c.fillRect(x-3,120,8,3);
   c.fillStyle='#312520';c.fillRect(x-1,120,3,3);
  }
  for(let i=0;i<1200;i++){
   c.fillStyle=pick(['#54433316','#391e121d','#dcc8ae11']);c.fillRect(rand()*255,rand()*128,2,rand()> .92?rand()*40:2);
  }
 });
}
// Sparse planar faces retain continuous texture coordinates even across masonry reveals.
function panels() {
 const pos=[],uv=[],colors=[],idx=[];
 function face(a,b,c,d,s,t,u,v,shades=[1,1,1,1],coords){
  const n=pos.length/3;
  pos.push(...a,...b,...c,...d);
  if(coords)uv.push(...coords);else uv.push(s,t,u,t,u,v,s,v);
  for(const l of shades)colors.push(l,l,l);
  if(a!==b)idx.push(n,n+1,n+2);
  if(c!==d)idx.push(n,n+2,n+3);
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  return g;
 }
 return {face,finish,get length(){return idx.length}};
}
// New wear and fit-out choices stay independent from the district layout.
function stream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// A continuous course of masonry is cut around every opening. The reveals
// turn from exposed brick into dark plaster behind the weight pockets.
function elevation(k,b,tint,brick,du,dv,depth=.93,width=12,base=5){
 const face=panels(),room=panels(),recess=panels(),glass=[panels(),panels()];
 const m=1/3.25,half=width*.5;
 function slab(x,X,y,Y,low=1,high=1){
  face.face([x,y,0],[X,y,0],[X,Y,0],[x,Y,0],du+x*m,dv+y*m,du+X*m,dv+Y*m,[low,low,high,high]);
 }
 function jambs(a,A,l,h,id){
  // Leave a narrow air gap ahead of the building core, including on the
  // back elevations. Coincident faces here shimmer through the window glass.
  const z=-.24,d=-depth+.018;
  face.face([a,l,0],[a,l,z],[a,h,z],[a,h,0],du+a*m,dv+l*m,du+(a-z)*m,dv+h*m,[.7,.26,.29,.73]);
  face.face([A,l,z],[A,l,0],[A,h,0],[A,h,z],du+(A+z)*m,dv+l*m,du+A*m,dv+h*m,[.29,.83,.8,.22]);
  face.face([a,h,z],[A,h,z],[A,h,0],[a,h,0],du+a*m,dv+h*m,du+A*m,dv+(h-z)*m,[.37,.37,.83,.83]);
  // The apron and jambs stay visible at a grazing angle through open panes.
  const shade=[.65,.14,.09,.3];
  recess.face([a,l,z],[a,l,d],[a,h,d],[a,h,z],0,0,.58,h-l,shade);
  recess.face([A,l,d],[A,l,z],[A,h,z],[A,h,d],0,0,.58,h-l,[.14,.52,.21,.09]);
  recess.face([a,h,d],[A,h,d],[A,h,z],[a,h,z],0,0,A-a,.57,[.07,.07,.21,.21]);
  recess.face([a,l,0],[A,l,0],[A,l,d],[a,l,d],0,0,A-a,.57,[1,1,.17,.17]);
  // A separate sheet of slats, cropped at the top, clears the room
  // backing by at least 5 cm even on the shallow service elevations.
  const pick=stream(Math.imul(Math.round((a+l*31.7+(b.z||0))*501),33013));
  const flat=id<6?6+Math.floor(pick()*10):id;
  const t=(3-(flat>>2))*.25,s=(flat%4)*.25;
  // Crop each print around a different view axis. A few apartments have
  // the reverse plan, with pantry and hall on the other side.
  const inset=pick()*.048,u=s+.005+inset,v=s+.245-(.048-inset);
  const flip=pick()>.49,off=pick()*.025;
  // Indirect light falls differently behind each window. A high ceiling
  // leaves the lower wall near the sill brighter than the upper return.
  const bounce=[.91,1.07,.68,1.32,.73,1.44,.97,1.24,.76,1.38][flat-6];
  room.face([a,l,d],[A,l,d],[A,h,d],[a,h,d],flip?v:u,t+.004+off,flip?u:v,t+.222+off,
    [.83*bounce,.96*bounce,.78*bounce,.58*bounce]);
  if(id<6){
   const x=(id%4)*.25,y=(3-(id>>2))*.25;
   const drop=Math.min(.93,Math.max(.119,slatDrops[id]+(pick()-.5)*.39));
   const tilt=(pick()-.5)*.044,bottom=h-(h-l)*drop,z=Math.max(-.363,d+.054);
   room.face([a,bottom-tilt,z+.019],[A,bottom+tilt,z+.019],[A,h,z],[a,h,z],
     x+.004,y+.004,x+.246,y+.004+.242*drop,[.74,.86,1,.94]);
  }
 }
 function finish(){
  for(const s of [-1,1]){
   const x=s*half,Z=s*depth;
   face.face([x,base,(-depth+Z)/2],[x,base,(-depth-Z)/2],[x,b.roof,(-depth-Z)/2],[x,b.roof,(-depth+Z)/2],0,0,depth*m,(b.roof-base)*m);
  }
  face.face([-half,base,-depth],[half,base,-depth],[half,base,0],[-half,base,0],0,0,width*m,depth*m);
  k.mesh(face.finish(),0,0,0,tint,brick);
  if(!room.length)return;
  k.mesh(room.finish(),0,0,0,white,rooms);
  k.mesh(recess.finish(),0,0,0,0x685f56,'metal');
  glass.forEach((g,i)=>{if(g.length)k.mesh(g.finish(),0,0,0,white,k.glazing(i?'aged':'sash'))});
 }
 // Bake the occlusion cast by each projecting sill onto the brick below.
 // Keep the texture continuous through this extra horizontal course.
 function apron(y,l,windows,w){
  let a=-half;
  for(const x of windows){
   const L=x-w/2-.106,R=x+w/2+.106;
   slab(a,L,y,l,.95,.91);
   face.face([L,y,0],[R,y,0],[R,l,0],[L,l,0],du+L*m,dv+y*m,du+R*m,dv+l*m,[.95,.91,.32,.27]);
   a=R;
  }
  slab(a,half,y,l,.95,.91);
 }
 return {glass,slab,jambs,finish,apron};
}

// Real missing glass. The irregular hole cuts through the pane, with narrow
// polished faces along the broken rim and splinters still in the rebate.
function broken(k,g,L,R,B,U,z,r){
 const cx=.37+r()*.27,cy=.26+r()*.36,span=.52+r()*.39,edge=panels();
 const pt=(u,v,o=0)=>[L+(R-L)*u,B+(U-B)*v,z+o];
 const nick=stream(Math.floor(cx*1e7));
 let last;
 for(let s=0;s<=18;s++){
  const t=s%18;
  const u=t<5?t/5:t<9?1:t<14?(14-t)/5:0;
  const v=t<5?0:t<9?(t-5)/4:t<14?1:(18-t)/4;
  const f=s===18?last.first:span*(s%2?.55+nick()*.44:.18+r()*.76);
  const x=cx+f*(u-cx),y=cy+f*(v-cy),a=pt(u,v),b=pt(x,y),c=pt(x+(u-x)*.018,y+(v-y)*.018,.005);
  if(last){
   g.face(last.a,a,b,last.b,0,0,1,1,undefined,[last.u,last.v,u,v,x,y,last.x,last.y]);
   edge.face(last.c,c,b,last.b,0,0,.1,.01,[.67,1,.53,.36]);
   if(s%4===2)edge.face(pt(x,y,.003),pt(x+.004,y,.003),pt(u+.002,v,.003),pt(u,v,.003),0,0,.2,.01);
  }
  last={a,b,c,u,v,x,y,first:last?last.first:f};
 }
 k.mesh(edge.finish(),0,0,0,0xd2dfe0,'metal');
}

// A pair of heavy pleated drapes, occasionally gathered at one side.
function drapes(k,a,A,l,h,r,simple){
 const g=panels(),n=simple?4:8,draw=.14+r()*.29;
 for(const side of [-1,1]){
  const w=(A-a)*(draw+r()*.13),tie=r()>.64?.38:.92,shift=r()*.06;
  let p;
  for(let j=0;j<=n;j++){
   const t=j/n,wave=Math.sin(t*13+shift*8),x=(side<0?a:A)-side*w*t;
   const z=(simple?-.406:-.471)+.046*wave;
   const points=[[x,l+.014+r()*.04+shift,z+.039],[x+side*w*t*(1-tie),l+(h-l)*.42,z-.02],[x,h,z]];
   if(p)for(let row=0;row<2;row++){
    const [P,Q]=side<0?[p,points]:[points,p];
    // Vary the transmission between stretched crests and gathered
    // valleys. Darken both hems and track the textile at the tie.
    const f=(1.02+.46*wave)*(.86+.38*t),bottom=row?1:.67,top=row?.46:1;
    g.face(P[row],Q[row],Q[row+1],P[row+1],P[0][0],row*.74,Q[0][0],(row+1)*.74,
      [f*.78*bottom,f*bottom,f*top,f*.78*top]);
   }
   p=points;
  }
 }
 k.mesh(g.finish(),0,0,0,[0xe7d3b9,0x94877e,0xb2b3ac,0x89746a,0xd9bfb1][Math.floor(r()*5)],'cloth');
}

function windowUnit(k,b,wall,x,l,h,w,frame,id,r,{mullion=false,boarded=false,air=false,rear=false}={}){
 const a=x-w/2,A=x+w/2,near=b.hero&&!rear,close=b.escape&&Math.abs(x)<3.95&&!rear;
 wall.jambs(a,A,l,h,id);
 const lift=air?.45:boarded?0:r()<.235?(h-l)*(.046+r()*.382):0;
 const brokenLower=!air&&!boarded&&r()<.135,brokenUpper=!boarded&&r()<.032;
 const g=panels(),z=-.093,f=.045,mid=(l+h)*.5;
 const strip=(L,R,B,U,Z,v=1)=>g.face([L,B,Z],[R,B,Z],[R,U,Z],[L,U,Z],L,B,R,U,[v,v*.89,v*.77,v*.68]);
 function returnX(x,l,h,u,v){
  g.face([x,l,u],[x,l,v],[x,h,v],[x,h,u],0,l,.13,h,[.47,.62,.43,.35]);
 }
 function returnY(a,A,y,u,v){
  g.face([a,y,u],[A,y,u],[A,y,v],[a,y,v],a,0,A,.09,[.67,.74,.38,.34]);
 }
 strip(a,a+f,l,h,z);strip(A-f,A,l,h,z);
 returnX(a+f,l,h,z,-.226);returnX(A-f,l,h,-.226,z);
 strip(a+f,A-f,h-.054,h,z,.64);strip(a+f,A-f,l,l+.048,z);
 returnY(a+f,A-f,l+.048,z,-.221);returnY(a+f,A-f,h-.054,-.221,z);
 const L=a+f,R=A-f;
 // The upper sash runs on the street side of the lower one.
 const panel=(B,U,Z,split)=>{
  const v=Z-.026,d=.046,j=B+.053,J=U-.048;
  strip(L,L+d,B,U,Z);strip(R-d,R,B,U,Z);
  strip(L+d,R-d,B,j,Z);strip(L+d,R-d,J,U,Z);
  returnY(L+d,R-d,j,Z,v);returnY(L+d,R-d,J,v,Z);
  if(near){
   returnX(L+d,j,J,Z,v);returnX(R-d,j,J,v,Z);
   returnY(L,R,B,Z-.04,Z);returnY(L,R,U,Z,Z-.04);
   // Dried putty and a dark gasket along the lower rebate.
   strip(L+d,R-d,j-.006,j+.009,v+.005,1.84);
   if(close){
    strip(L+d,L+d+.009,j,J,v+.004,.32);
    strip(R-d-.009,R-d,j,J,v+.004,.29);
   }
  }
  const glass=wall.glass[r()<.31?1:0];
  if(split)broken(k,glass,L+d,R-d,j,J,v,r);
  else glass.face([L+d,j,v],[R-d,j,v],[R-d,J,v],[L+d,J,v],0,0,1,1);
  if(!split&&!boarded&&!air&&B>mid-.032&&(id===2||id===13)){
   const size=Math.min(.54,w*.42);
   patch(k,'glass',x+w*(id===2?-.18:.18),B+.38,v+.005,size,size,white,id*.1);
  }
  if(mullion){
   strip(x-.012,x+.012,j,J,Z-.01,.92);
   if(close){
    returnX(x-.012,j,J,v,Z-.01);
    returnX(x+.012,j,J,Z-.01,v);
   }
  }
  if(!split&&!boarded&&near&&B>mid-.032&&(id===7||id===14)){
   // The tenant taped one top light against a storm. The yellowed strips
   // sit on the room side of the glass, short of the glazing bars.
   const X=x+(id===7?-.07:.04);
   const dx=w*.293,dy=(J-j)*.362;
   for(const s of [-1,1]){
    const angle=Math.atan2(s*dy,dx);
    k.plane(X,(U+B)/2,v-.005,Math.hypot(dx,dy)*2,.029,0xbfaa80,'cloth',0,0,angle);
   }
  }
 };
 if(!boarded || near){
  panel(mid-.031,h-.046,-.122,brokenUpper);
  panel(l+.044+lift,mid+.014+lift,-.178,brokenLower);
 }
 if(near){
  strip(a+.006,a+.021,l,h,z+.006,1.68);strip(A-.021,A-.006,l,h,z+.006,1.68);
  // Recessed weight track, locking strike and meeting rail.
  strip(L,R,mid-.023,mid-.008,-.117,1.62);
  strip(x-.038,x+.038,mid-.025,mid+.009,-.114,1.3);
 }
 // Weathered timber and newer enamelled replacements share the same tracks.
 const patina=(id+Math.round(x)+b.i+16)%5;
 const painted=patina!==2;
 // Retain the shared base paint but separate replacement sashes from
 // soot-blackened upper-floor joinery without another surface batch.
 const color=new T.Color(frame).multiplyScalar(painted?[1.36,1.9,1,1.17,1.58][patina]:2.11);
 k.mesh(g.finish(),0,0,0,color,painted?'metal':'wood');
 if(id>=6&&id<12&&!boarded)drapes(k,a,A,l,h,r,!near);
 if(id>11&&!boarded&&!air&&r()<.72){
  // Books and old pots left on the inside stool.
  const start=x-(A-a)*.39;
  for(let i=0,n=2+Math.floor(r()*4);i<n;i++){
   const H=.16+r()*.123;
   k.box(start+.043*i,l+H/2,-.383,.041,H,.173,[0x715249,0x483732,0x585d54,0xb0a690][Math.floor(r()*4)],'cloth');
  }
  if(near){
   k.cyl(x+.26,l+.073,-.35,.054,.146,0xb08c70,'concrete',8,0,0,0,.087);
   for(let p=0;p<7;p++)k.plane(x+.26+r()*.12-.06,l+.147+r()*.135,-.34,.094,.17,0xb6a67b,'leaf',.4,r()*1.4-1,r()*2-1);
  }
 }
 if(close){
  const bottom=l+.044+lift;
  for(const s of [-1,1]){
   k.box(x+s*w*.264,bottom+.026,-.165,.101,.029,.03,0xcba976,'metal');
   k.box(x+s*w*.264,bottom+.036,-.147,.108,.009,.025,0x897c68,'metal');
   k.box(x+s*(w/2-.053),l+.219,-.126,.025,.31,.012,0xd1ccbc,'metal');
   k.box(x+s*w*.25,mid+.023,-.132,.061,.048,.033,0x958470,'metal');
   k.plane(x+s*w*.25,mid+.023,-.114,.009,.009,0x302b25,'metal',0,0,.785);
   const hinge=x+s*(w*.5-.045);
   k.box(hinge,h-.197,-.09,.032,.144,.011,0x97877a,'metal');
   k.cyl(hinge-s*.015,h-.197,-.083,.008,.093,0xb4a380,'metal',5);
   for(let H of [h-.257,h-.134]){
    k.plane(hinge,H,-.082,.009,.009,0x302b25,'metal',0,0,.785);
   }
  }
  k.box(x,mid+.009,-.112,.073,.017,.034,0xc29a69,'metal');
  k.rod([x-.016,mid+.014,-.11],[x+.039,mid+.031,-.099],.009,0xa98c5b,'metal',5);
 }
 if(boarded){
  const n=Math.ceil(w/.208);
  for(let i=0;i<n;i++){
   const u=a+w*(i+.5)/n,H=h-l-r()*.047;
   k.box(u,l+.5*H,-.047,w/n-.006,H,.049,r()<.63?0xc1a38e:0xa48b7e,'wood',0,0,.006-r()*.012);
   if(near)for(let v of [l+.063,h-.098])k.plane(u,v,-.017,.016,.016,iron,'iron');
  }
  const slant=r()<.5?.27:-.3;
  k.box(x,mid,.011,w+.21,.135,.064,0xb99b80,'wood',0,0,slant);
  if(near)for(const s of [-1,1]){
   const offset=s*(w/2+.024);
   k.plane(x+offset,mid+Math.tan(slant)*offset,.045,.031,.028,0x705d4b,'iron',0,0,.79);
  }
 }
}

// Segmented stone heads, a projecting keystone, bevelled drip edges and a
// recessed joint at the sill. Each face uses wall-space UVs to avoid repeats.
function stonework(k,x,l,h,w,stone,style,detail,r,arched){
 const g=panels();
 function block(u,v,y,H,d,flare,light,sill=false){
  const f=(a,b,c,e,dim,level,shades=[1,.91,.94,.87])=>{
   g.face(a,b,c,e,(u+y*.34)*.56,y*.68,(u+y*.34+dim)*.56,(y+level)*.68,shades.map(a=>a*light));
  };
  const L=u-flare,R=v+flare,q=sill?.026:0;
  const a=[u,y,d],b=[v,y,d],c=[R,y+H-q,d],e=[L,y+H-q,d];
  const j=[u,y,-.01],m=[v,y,-.01],n=[R,y+H,-.01],p=[L,y+H,-.01];
  const A=[L,y+H,d-q],B=[R,y+H,d-q];
  if(sill&&detail){
   const y0=y+H-q;
   const chips=[e];
   for(let i=1;i<9;i++)chips.push([L+(R-L)*i/9,y0-r()**3*.043,d]);
   chips.push(c);
   // Rain cuts pale limestone most deeply beneath the glazing tracks.
   // Darken the exposed aggregate in chipped pockets and below drip lines.
   const dry=chips.map((p,j)=>.91-.208*(j===1||j===8)-9.4*(y0-p[1]));
   for(let i=0;i<9;i++){
    const [a0,a1]=[chips[i],chips[i+1]],a=dry[i],b=dry[i+1];
    const P=[a0[0],y,d],Q=[a1[0],y,d];
    const T=[a0[0],y+H,d-q],U=[a1[0],y+H,d-q];
    const u0=a0[0]*.46+y,v0=a1[0]*.46+y;
    g.face(P,Q,a1,a0,u0,y*.73,v0,(y+H)*.73,[.46*a,.46*b,.86*b,.86*a]);
    g.face(a0,a1,U,T,u0,(y+H)*.73,v0,(y+H+q)*.73,[a,b,.85+.13*b,.85+.13*a]);
   }
  } else {
   f(a,b,c,e,v-u,H,[.58,.79,1,.84]);
   if(q)f(e,c,B,A,v-u,q);
  }
  f(A,B,n,p,v-u,d,[.94,.87,.49,.44]);f(j,m,b,a,v-u,d,[.22,.25,.53,.59]);
  if(q){
   // Close both small triangular ends of the chamfer. The old corner
   // went straight from the vertical face to the rear reveal.
   f(j,a,e,A,d,H);f(A,p,j,j,d,H);
   f(m,n,B,c,d,H);f(c,b,m,m,d,H);
  }else{
   f(j,a,e,p,d,H,[.36,.73,.94,.58]);f(b,m,n,c,d,H,[.83,.42,.54,.91]);
  }
 }
 const width=w*.5+.121;
 block(x-width,x+width,l-.128,.13,.164,0,1,true);
 if(style===1&&detail){
  for(const s of [-1,1]){
   const j=x+s*(w*.5+.013);
   block(j-.052,j+.052,l-.236,.108,.098,.018,.83);
  }
 }
 if(style===2)block(x-width+.074,x+width-.074,l-.174,.046,.106,0,.75);
 if(arched){
  arch(k,g,x,l,h,w,r);
  k.mesh(g.finish(),0,0,0,stone,'concrete');
  return;
 }
 const u=x-w/2-.104,v=x+w/2+.104;
 if(detail||style!==0){
  block(u,x-.106,h,.219,.096,.046,.81+r()*.31);
  block(x+.106,v,h,.219,.096,.046,.81+r()*.31);
  block(x-.092,x+.092,h-.012,.245,.14,.047,1.12);
  if(detail){
   k.plane(x,h+.152,.144,.041,.041,0x625c4d,'metal',0,0,.785);
   k.plane(x,h+.059,.144,.025,.025,0x93856b,'metal',0,0,.785);
  }
 }else block(u,v,h,.208,.094,.042,.92);
 if(style===1)block(u-.062,v+.062,h+.221,.049,.149,.018,.98);
 k.mesh(g.finish(),0,0,0,stone,'concrete');
}

// Low segmental arch over a rectangular sash. The spandrel fills the gap
// above the head, while the tapered voussoirs follow the rising intrados.
function arch(k,g,x,l,h,w,r){
 const a=w*.5+.016;
 const lip=.107;
 const point=(t,outer,d,key=0)=>{
  const u=(2*t-1);
  return [x+u*(a+outer*.139),h+.015+(1-u*u)*.192+outer*(.205+key),d];
 };
 for(let i=0;i<9;i++){
  const key=i===4?.069:0,L=i/9+.002,R=(i+1)/9-.002,z=.128+key*.7;
  const A=point(L,0,z),B=point(R,0,z),C=point(R,1,z,key),D=point(L,1,z,key);
  const dim=.79+r()*.21+key*2;
  g.face(A,B,C,D,A[0],h,B[0],h+.21,[dim*.68,dim*.76,dim,dim]);
  g.face(D,C,point(R,1,0,key),point(L,1,0,key),L,h,R,h+z);
  g.face(point(L,0,.053),point(R,0,.053),B,A,L,h,R,h+.1,[.32,.32,.67,.67]);
  if(key||i===0)g.face(point(L,0,0),A,D,point(L,1,0,key),0,h,z,h+.25);
  if(key||i===8)g.face(B,point(R,0,0),point(R,1,0,key),C,0,h,z,h+.25);
  const E=point(L,0,.058),F=point(R,0,.058);
  g.face([E[0],h,.058],[F[0],h,.058],F,E,L,h,R,F[1],[.51,.5,.38,.41]);
 }
 for(const s of [-1,1]){
  const u=x+s*(a+.045);
  // Recessed reveal, projecting spring block and chamfered jamb.
  const A=u-.061,B=u+.061,H=h-.113;
  g.face([A,l,.077],[B,l,.077],[B,H,.077],[A,H,.077],A,l,B,H,[.65,.73,.92,.88]);
  g.face([A-.017,l,0],[A,l,.077],[A,H,.077],[A-.017,H,0],0,l,.08,H,[.36,.66,.8,.35]);
  g.face([B,l,.077],[B+.017,l,0],[B+.017,H,0],[B,H,.077],0,l,.08,H,[.66,.35,.34,.8]);
  k.box(u+s*.015,h-.049,.062,.198,.122,lip+.028,0xbc9273,'concrete');
  k.plane(u,h-.049,.132,.151,.071,0xc7a78b,rosette);
 }
}

// A few formerly residential buildings retain the rusticated brownstone
// piano nobile. Lay out the courses around the actual window clearances.
function brownstone(k,xs,w,h,stone,index){
 const g=panels(),r=stream(80719+index);
 const spans=[-5.993,...xs.flatMap(x=>[x-w/2,x+w/2]),5.993];
 function course(y,Y,open){
  const bounds=open?spans:[-5.993,5.993];
  for(let i=0;i<bounds.length;i+=2){
   const L=bounds[i],R=bounds[i+1],n=Math.ceil((R-L)/(1.15+r()*.45));
   for(let j=0;j<n;j++){
    const u=L+(R-L)*j/n+.003,v=L+(R-L)*(j+1)/n-.003;
    const a=u+.009,b=v-.009,z=.038+r()*.012;
    const A=[a,y+.019,z],B=[b,y+.019,z],C=[b,Y-.013,z],D=[a,Y-.013,z];
    const s=u*.48+y,t=v*.48+y,v0=y*.44,v1=Y*.44,d=.65+r()*.235;
    g.face(A,B,C,D,s,v0,t,v1,[d*.86,d*.84,d,d*.97]);
    g.face([u,y,0],[v,y,0],B,A,s,v0,t,v0+.018,[.23,.23,.54,.52]);
    g.face(D,C,[v,Y,0],[u,Y,0],s,v1,t,v1+.016);
    g.face([u,y,0],A,D,[u,Y,0],s,v0,s+.014,v1,[.27,.61,.67,.28]);
    g.face(B,[v,y,0],[v,Y,0],C,t,v0,t+.014,v1,[.51,.23,.26,.59]);
   }
  }
 }
 course(5.07,5.64,false);
 for(let j=0;j<4;j++)course(5.64+(h-5.64)*j/4,5.64+(h-5.64)*(j+1)/4,true);
 course(h,8.18,false);
 k.mesh(g.finish(),0,0,0,stone,'concrete');
 k.box(0,8.219,.063,11.99,.098,.144,stone,'concrete');
 k.box(0,8.295,.085,11.99,.057,.189,stone,'concrete');
 for(const x of xs)k.plane(x,5.259,.052,w+.41,.51,white,streak);
}

function airConditioner(k,x,l,ax,w,paint){
 const {box,plane,rod}=k;
 box(ax,l+.27,.128,.754,.432,.62,paint,'metal');
 plane(ax,l+.27,.441,.72,.396,white,ac);
 box(ax,l+.486,.125,.776,.018,.668,paint,'metal');
 // Side panels show the punched intake (no duplicated control panel).
 const vent=panels();
 for(const s of [-1,1]){
  const x0=ax+s*.379,Z=.224+s*.153,z=.224-s*.153;
  vent.face([x0,l+.135,Z],[x0,l+.135,z],[x0,l+.397,z],[x0,l+.397,Z],.05,.096,.79,.9);
  box(ax+s*.285,l+.028,.21,.04,.048,.542,iron,'iron');
  rod([ax+s*.285,l-.36,.021],[ax+s*.285,l,.385],.021,iron,'iron',4);
  box(ax+s*.285,l-.34,.017,.077,.154,.025,iron,'iron');
  // Accordion extensions span the gap to the tracks on both sides.
  const outer=x+s*(w/2-.052),inner=ax+s*.377,span=Math.abs(outer-inner);
  box((outer+inner)/2,l+.268,-.146,span,.43,.028,0x8a8579,'metal');
  const count=Math.ceil(span/.055);
  for(let j=0;j<count;j++)plane(inner+s*(j+.47)*span/count,l+.268,-.128,.013,.429,0xc7bfae,'cloth');
  for(let i=0;i<3;i++)plane(ax+s*.353,l+.153+i*.113,.443,.017,.012,0x766655,'metal');
 }
 k.mesh(vent.finish(),0,0,0,0xb8b2a6,ac);
 rod([ax+.332,l+.056,.28],[ax+.357,l-.18,.28],.019,0x8f8a81,'metal',5);
 // Drip edge, nameplate and folded pressing along the bottom of the case.
 box(ax,l+.064,.437,.734,.027,.023,0xa49a83,'iron');
 box(ax+.281,l+.399,.445,.101,.033,.011,0x4d676c,'metal');
 plane(ax+.277,l+.399,.452,.069,.008,0xe6ceaa,'plain');
 // Pressed ribs catch a sliver of skylight over the dark coil. Runoff
 // bleeds rust from the tray rather than coating the whole condenser.
 for(let j=0;j<4;j++){
  const y=l+.142+j*.083;
  plane(ax-.052,y,.447,.553,.016,0xc3bfb2,'metal',-.66);
 }
 plane(ax+.288,l+.157,.449,.146,.206,0x895336,streak);
}

// Letters from previous occupants cling to the high, dry brickwork. The
// distressed screen-print has open mortar seams where paint flaked away.
let typeAtlas;
const jobs={
  0:[-1.3,12.18,1.18,3.46,['KATZ','BROS','TEXTILES','TRIMMINGS','NOTIONS','•','L.E.S.']],
  1:[0,9.94,1.8,3.58,['ORCHARD','IMPORT','CO.','•','EST. 1931']],
  4:[0,10.78,2.39,3.94,['L. STERN','& SON','FURRIERS','•','NEW YORK']],
  8:[-1.19,14,.982,3.76,['CANAL','TOOL','& DIE','•','125']],
  10:[1.36,9.8,1.08,3.71,['ESSEX','PRESS','•','BOOKS','PRINTING','BINDERY']],
  11:[0,10.82,1.94,3.89,['MORRIS','& CO.','FURNITURE','WHOLESALE','•','L.E.S.']],
  14:[0,10,.862,3.45,['GOLD','LEAF','SIGNS','•','N.Y.']]
 };
// One shared letterpress sheet. Leftover area holds glazed enamel address
// plaques which also label the boarded and shuttered premises.
const owners=Object.keys(jobs).map(Number);
function letterpress(k){
 if(typeAtlas)return typeAtlas;
 typeAtlas=k.canvas(plateW,plateH,c=>{
 printTrim(c);
 for(let n=0;n<owners.length;n++){
  const index=owners[n],rows=jobs[index][4],r=stream(3176+index);
  const W=226,H=568;
  c.save();c.translate(n%4*232+3,(n>>2)*576+4);
  c.beginPath();c.rect(0,0,W,H);c.clip();
  const ht=H/(rows.length+.45);
  c.fillStyle='#d4ba8e';c.fillRect(2,4,W-6,4);c.fillRect(2,H-8,W-6,4);
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=index%2?'#d7bc93':'#e5d9bf';
  rows.forEach((line,i)=>{
   c.font='bold '+Math.floor(ht*(i<2?.94:.74))+'px sans-serif';
   c.fillText(line,W/2,(i+.76)*ht,W-15);
  });
  c.globalCompositeOperation='destination-out';
  for(let j=0;j<5600;j++){
   const x=r()*W,y=r()*H;
   c.fillStyle=r()<.5?'#000a':'#0005';
   c.fillRect(x,y,1+r()**3*12,1+r()**3*7);
  }
  for(let j=0;j<20;j++){
   const y=r()*H;
   c.fillStyle='#000c';c.fillRect(r()*W*.55,y,W*.45,1+r()*2);
  }
  c.restore();
 }
 const r=stream(994);
 for(let i=0;i<16;i++){
  c.save();c.translate(698+(i%2)*116,578+(i>>1)*72);
  c.fillStyle=i%3?'#192d31':'#38231d';c.fillRect(0,0,112,68);
  c.strokeStyle='#c3ad83';c.lineWidth=2;c.strokeRect(3,3,106,62);
  c.fillStyle='#ede6d5';c.textAlign='center';c.font='bold 39px serif';
  c.fillText(String((i<8?123:175)+(i%8)*2),56,42,91);
  c.font='bold 10px sans-serif';c.fillText(i<8?'ORCHARD ST':'ESSEX ST',56,58,86);
  for(const x of [9,103]){
   c.fillStyle='#806146';c.fillRect(x-2,31,5,5);
   c.fillStyle='#bb7c4977';c.fillRect(x-1,35,2,18);
  }
  for(let j=0;j<260;j++){
   c.fillStyle=j%2?'#8c5b3977':'#bdb28b66';c.fillRect(r()*110,r()*66,1+r()*2,1+r()*2);
  }
  c.restore();
 }
 // Vitreous enamel from the same foundry survives in two colours on
 // either bank. Use the narrow gutter beside the water staff for the
 // landing plates, iron star washer and stamped fuse box cover.
 for(let bank=0;bank<2;bank++)for(let i=0;i<5;i++){
  c.save();c.translate(1081,3+(bank*5+i)*79);
  c.fillStyle='#463b2d';c.fillRect(0,0,98,74);
  c.fillStyle=bank?'#244540':'#763623';c.fillRect(2,1,94,70);
  c.lineWidth=2;c.strokeStyle='#d0bc94';c.strokeRect(5,5,88,62);
  c.textAlign='center';c.fillStyle='#f2dbb0';c.font='bold 13px sans-serif';
  c.fillText(bank?'ESSEX':'ORCHARD',49,20,78);
  c.font='bold 47px serif';c.fillText(String(i+2),49,60,64);
  for(const u of [11,87]){
   c.fillStyle='#321a17';c.beginPath();c.arc(u,37,4,0,Math.PI*2);c.fill();
   c.fillStyle='#bfa981';c.fillRect(u-2,34,4,3);
  }
  c.restore();
 }
 c.save();c.translate(1130,846);
 // Five ridged fins and a raised central nut.
 for(let i=0;i<5;i++){
  c.rotate(Math.PI*2/5);
  for(const s of [-1,1]){
   c.fillStyle=s>0?'#82583a':'#3a3026';
   c.beginPath();c.moveTo(0,0);c.lineTo(s*13,-17);c.lineTo(0,-47);c.closePath();c.fill();
  }
 }
 c.fillStyle='#bd9164';c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();
 c.fillStyle='#392f24';c.fillRect(-6,-5,12,13);c.restore();
 c.save();c.translate(1081,903);
 c.fillStyle='#c2b59a';c.fillRect(0,0,98,92);
 c.fillStyle='#413b31';c.fillRect(4,4,90,32);
 c.textAlign='center';c.fillStyle='#e7cc8c';c.font='bold 21px sans-serif';c.fillText('125 A',49,28,80);
 c.fillStyle='#362e25';c.font='bold 12px sans-serif';c.fillText('SERVICE',49,53,79);
 c.fillText('DISCONNECT',49,69,79);
 c.fillStyle='#9c402a';c.fillRect(8,75,82,9);c.restore();
 c.save();const mask=stream(1184);
 c.globalCompositeOperation='source-atop';
 for(let j=0;j<1670;j++){
  c.fillStyle=j%2?'#ddc88c55':'#54291774';c.fillRect(1081+mask()*97,mask()*1000,1+mask()*2,1+mask()**4*11);
 }
 c.restore();
 // The alley's flood staffs and enamel maintenance signs share this page.
 c.save();c.translate(932,4);
 c.fillStyle='#dbd3b4';c.fillRect(0,0,144,1000);
 c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<50;i++){
  const y=1000-i*20;
  c.fillStyle=i>=20?'#963624':'#25323a';
  if(i%5===0){
   c.font='bold 47px sans-serif';c.fillText(String(i/5),99,y-49);
  }
  c.fillRect(0,y-13,i%5===0?124:i%5===2?63:39,12);
 }
 for(let i=0;i<2;i++){
  c.save();c.translate(0,i===0?1008:1075);
  c.fillStyle=i?'#b1412e':'#304341';c.fillRect(0,0,246,64);
  c.lineWidth=2;c.strokeStyle='#d6bb8a';c.strokeRect(4,4,238,56);
  c.fillStyle='#ffedcc';c.font='bold 27px sans-serif';
  c.fillText(i?'NO ENTRY':'PUMP RELAY',123,33,208);
  c.restore();
 }
 for(let i=0;i<1600;i++){
  c.fillStyle=r()<.65?'#5c382e47':'#d5c4a85d';
  c.fillRect(r()*244,r()*1140,1+r()*6,1+r()**6*17);
 }
 c.restore();
 },{roughness:.93,alphaTest:.32});
 // Pennant hems occupy the two top right rows on the print sheet.
 // The page reuses the storm uniforms. Keep all rigid castings still.
 typeAtlas.onBeforeCompile=shader=>{
  shader.vertexShader='uniform float gust, clockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec2 stamp=vec2(uv.x,1.-uv.y)*vec2(2048.,1280.);
     if(stamp.x>1190. && stamp.y<528.){
       float hem=fract(stamp.y/264.);
       float phase=position.x*2.86+position.z*.84;
       float flex=sin(phase+clockTime*2.79)+.41*cos(phase*2.4+clockTime*3.27);
       transformed+=vec3(.003,.017,-.006)*gust*hem*hem*flex;
     }`);
 };
 return typeAtlas;
}
function enamel(k,x,y,z,w,h,left,top,W,H){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
 for(let i=0;i<4;i++)uv.setXY(i,(left+uv.getX(i)*W)/plateW,1-(top+(1-uv.getY(i))*H)/plateH);
 k.mesh(g,x,y,z,white,letterpress(k));
}
function lettering(k,b,index){
 const n=owners.indexOf(index);
 if(n>=0){
  const [x,y,w,h]=jobs[index];
  enamel(k,x,Math.min(y,b.roof-.78-h/2),.008,w,h,n%4*232+3,(n>>2)*576+4,226,568);
 }
 if(b.kind==='closed'){
  const x=entranceX(index)+.715;
  k.box(x,2.72,.177,.209,.133,.03,0x92714f,'metal');
  enamel(k,x,2.72,.194,.199,.123,698+(index%2)*116,578+(index>>1)*72,112,68);
 }
}

function brickTint([brick,hueBase]){
 return new T.Color(hueBase).multiply(brick==='brick2'?new T.Color(2.04,2.05,2.69):new T.Color(1.067,1.084,1.17));
}

function masonry(k,b,scheme){
 const [brick,,stoneBase,cornice,frame,xs,w,style]=scheme,{roof,hero,escape}=b;
 const {box,plane,rand,pick,wall,floor}=k;
 const tint=brickTint(scheme);
 const stone=new T.Color(stoneBase).multiplyScalar(1.43);
 if(b.kind==='closed'){
  // Recess the closed shop back walls behind their display bays. The
  // storefronts remain sealed, so keep the original collision envelope.
  box(0,1.5,-6.75,12,7,8.5,tint,brick);
  for(const s of [-1,1])box(5.77*s,1.5,-1.41,.46,7,2.18,tint,brick);
  wall(0,1.5,-5.66,12,7,10.68);
 }
 const height=roof-5,index=b.i+(b.side>0?8:0);
 const r=stream((index+2)*17113);
 const sandstone=index===2||index===6||index===13;
 const detail=hero||b.kind==='cafe';
 const close=detail===hero?b:{...b,hero:detail};
 const wear=stream(376463+index*497);
 // Leave a metre of room behind the street facade and a half-metre on
 // the service side. Upper floors are sealed, their collision stays solid.
 box(0,5+(height-.13)*.5,-5.695,12,height-.13,9.53,tint,brick);
 box(0,roof-.065,-5.5,11.993,.13,10.993,white,'roof');
 wall(0,5+height*.5,-5.46,12,height,11.08);floor(0,roof,-5.5,12,11,'roof');
 const front=elevation(k,b,tint,brick,rand(),rand()),hh=1.91+rand()*.13;
 if(sandstone)brownstone(k,xs,w,5.64+hh,stone,index);
 for(let i=0;i<b.n;i++){
  const y=5+3.15*i,l=y+.64,h=l+hh;
  front.apron(y,l,xs,w);
  front.slab(-6,6,h,y+3.15,.8,i===b.n-1?.51:1);
  let start=-6;
  for(const x of xs){
   const a=x-w/2,A=x+w/2;
   front.slab(start,a,l,h);start=A;
   const id=Math.floor(rand()*16);
   let hue=frame,mullion=style===2,air=false,boarded=false;
   const arched=(sandstone&&i<2)||(index===12&&i===0)||(index===8&&i===b.n-2);
   stonework(k,x,l,h,w,stone,style,detail,r,arched);
   if(hero){
    hue=rand()>.93?0xb8ae9a:frame;
    if(rand()<.87)plane(x,l-.78,.008,w+.76,1.32,white,streak);
    mullion=style===2||rand()>.71;
    const security=i===0&&!escape&&rand()<.3;
    if(rand()<.28&&!(escape&&Math.abs(x)<4.1)){
     const ax=x+(rand()-.5)*Math.min(.27,w-.883);
     airConditioner(k,x,l,ax,w,pick([0xafa697,0xd4cfc3,0x888172]));
     air=true;
    }else boarded=rand()>.965;
    if(security&&!air&&!boarded){
     for(let bar=0;bar<=6;bar++)box(a+w*bar/6,l+.51,.082,.023,1.01,.029,iron,'iron');
     box(x,l+.92,.09,w+.15,.05,.056,iron,'iron');
    }
   } else {
    boarded=r()<.076;
    if(!boarded&&wear()<.14){
     air=true;
     const ax=x+(wear()-.5)*Math.min(.21,w-.883);
     if(detail)airConditioner(k,x,l,ax,w,0xb3ae9b);
     else{
      box(ax,l+.27,.128,.754,.432,.62,0xb9b5a8,'metal');
      plane(ax,l+.27,.441,.72,.396,white,ac);
      box(x,l+.266,-.164,w-.102,.432,.019,0x868075,'metal');
      for(const s of [-1,1])k.beam([ax+s*.28,l-.36,.021],[ax+s*.28,l+.052,.385],.024,.032,iron,'iron');
     }
    }
    if(detail||wear()<.27)plane(x,l-.68,.008,w+.64,1.114,white,streak);
   }
   windowUnit(k,close,front,x,l,h,w,hue,id,r,{mullion,boarded,air});
   // Reclaimed street-side herb gardens, including the former pharmacy.
   // Keep all projection out of the public escape landings.
   const end=Math.abs(x)>3.9;
   if(end&&!air&&!boarded&&[0,2,4,6,9,11,12,13,14].includes(index)&&
      (i===(index%3)&&x<0||i===b.n-2&&x>0||index===4&&i===2)){
    trough(k,x,l,w*.75,173*i+index*11+Math.round(x)+24);
   }
   if((index===0||index===2||index===6||index===10||index===13||index===15)&&
      i>0&&(index%2?i===1:i===b.n-1)&&!arched){
    frieze(k,x,l-.38,w+.14,style===2,stone);
   }
  }
  front.slab(start,6,l,h);
 }
 front.finish();
 lettering(k,b,index);
 // A pressed-tin crown in horizontal courses, with paired scrolled modillions.
 // Rolled flashing on the first-storey belt. A folded drip edge, coved
 // soffit and lintel shadow pick up grazing light above the shop fronts.
 const belt=panels(),L=-5.998,R=5.998;
 const rolled=style===1||sandstone;
 const cut=rolled?[[4.9,0,.45],[4.9,.104,.56],[4.939,.123,.77],[4.98,.124,.85],[5.022,.167,.92],[5.027,.207,.73],[5.074,.207,1.25],[5.102,0,1]]:
  [[4.911,0,.35],[4.911,.086,.61],[4.989,.086,.69],[5.012,.138,.96],[5.055,.138,1.2],[5.085,0,1]];
 for(let j=1;j<cut.length;j++){
  const [a,d,u]=cut[j-1],[A,D,v]=cut[j];
  belt.face([L,a,d],[R,a,d],[R,A,D],[L,A,D],0,a,6.1,a+Math.hypot(A-a,D-d)*.69,[u,u,v,v]);
 }
 // Seal the cut ends where the run returns into the corner pier.
 for(const s of [-1,1]){
  const x=s*R;
  for(let j=1;j<cut.length;j++){
   const [a,d]=cut[j-1],[A,D]=cut[j];
   if(A===a)continue;
   const lower=[x,a,0],upper=[x,A,0];
   const p=[lower,d?[x,a,d]:lower,D?[x,A,D]:upper,upper];
   if(s>0)p.reverse();
   belt.face(...p,0,a,d,A);
  }
 }
 k.mesh(belt.finish(),0,0,0,cornice,'metal');
 if(detail&&rolled)for(const s of [-1,1]){
  plane(s*5.558,4.961,.129,.376,.05,0xbaa17f,rosette);
 }
 const lip=escape?.18:.43;
 box(0,roof-.215,lip*.35,12,.43,lip*.83,cornice,'metal');
 box(0,roof-.063,lip*.48,12,.126,lip*1.09,cornice,'metal');
 box(0,roof-.463,.055,12,.084,.23,cornice,'metal');
 if(detail){
  box(0,roof-.327,lip*.52,12,.063,lip*.82,cornice,'metal');
  box(0,roof-.123,lip*.54,12,.066,lip,0x867762,'metal');
  for(let j=-10;j<=10;j++){
   const x=j*.56;
   if(j<10)plane(x+.28,roof-.229,lip*.765+.005,.419,.136,cornice,rosette);
   box(x,roof-.244,lip*.52,.13,.28,lip*.97,cornice,'metal');
   if(j%2===0){
    box(x,roof-.455,.071,.178,.339,.18,cornice,'metal');
    box(x,roof-.455,.155,.11,.11,.08,0xbcac91,'metal',Math.PI*.25);
    box(x,roof-.612,.102,.163,.034,.205,cornice,'metal');
   }
  }
  if(style===1){
   for(const s of [-1,1]){
    box(5.77*s,5+height*.5,.025,.383,height-.04,.09,tint,brick);
    for(let j=0;j<b.n;j++)box(5.77*s,5.16+j*3.15,.073,.41,.168,.143,stone,'concrete');
   }
  }
 }else{
  // The far end keeps the projecting cornice rhythm with wider corbels
  // and inset pressed-metal panels in place of the paired cast brackets.
  const n=style===2?13:10;
  for(let j=0;j<n;j++){
   const x=(j+.5)*11.5/n-5.75;
   box(x,roof-.311,.195,.157,.43,.364,cornice,'metal');
   if(j<n-1)plane(x+5.75/n,roof-.266,.334,11.5/n-.237,.182,cornice,rosette);
  }
 }
}
function landingPlate(k,b,x,y,level){
 enamel(k,x,y,.008,.218,.166,1081,3+((b.side>0?5:0)+level)*79,98,74);
}
// Volunteer growth starts in the damp rust around each outer bracket.
function greenery(k,x,y,z,seed){
 const r=stream(seed),n=3+Math.floor(r()*4);
 for(let i=0;i<n;i++){
  const X=x+r()*.34-.17,L=3+Math.round(r()*9),s=i%2?1:-1;
  const tint=[0x72853b,0x9d9b51,0xc0b677,0x5a7329][Math.floor(r()*4)];
  let previous=[X,y-.09,z+.04];
  for(let j=0;j<L;j++){
   const phase=j*.41+i*1.03,size=.08+r()*.086;
   const P=[X+.046*Math.cos(phase),y-.064*j+.066,z+.065+.025*Math.sin(phase)];
   if(j%4===2){k.beam(previous,P,.008,.008,0x574b2c,'wood');previous=P}
   k.plane(P[0]+s*.065*Math.cos(j),P[1],P[2]+r()*.053,size,size*1.19,tint,'leaf',r()*1.3-.8,r()*1.7-.88,s*(1.58+r()));
  }
 }
}
// A forgotten sheet lies over the rail. The top follows the rail section
// while the ragged ends fall into uneven folds on opposite sides.
function railDrape(k,x,y,z,tint,seed){
 const g=panels(),w=.63+Math.cos(seed)*.14;
 let prev;
 for(let j=0;j<=18;j++){
  const t=j/18,u=x+w*(t-.5),d=.043*Math.sin(j*1.62)+.017*Math.sin(j*.63);
  const fray=.037*Math.cos(j*.67+seed)+.017*Math.sin(j*.72+seed)+.085*t;
  const p=[[u,y-.69+fray,z+.094+d],[u,y-.31,z+.061+d*.69],[u,y+.018,z+.041+d*.25],[u,y+.041,z],[u,y+.021,z-.043],[u,y-.29+fray,z-.067+d*.4]];
  if(prev)for(let i=0;i<p.length-1;i++){
   const a=.93-.21*Math.cos(j*1.62),b=.82-.21*Math.cos((j-1)*1.62);
   // Two woven ticking bands turn over the rail with the same warp as the fabric.
   const dim=(seed%2&&[2,4,15,17].includes(j))?.36:(j===1||j===18?.68:1);
   g.face(prev[i],p[i],p[i+1],prev[i+1],t-1/18,i*.27,t,(i+1)*.27,[b*.73*dim,a*.72*dim,a*dim,b*dim]);
  }
  prev=p;
 }
 k.mesh(g.finish(),0,0,0,tint,'cloth');
 for(const s of [-1,1]){
  k.box(x+s*w*.326,y+.052,z,.019,.02,.107,0xaa855f,'wood',.066,.2*s);
  k.box(x+s*w*.326,y+.028,z+.049,.017,.063,.018,0x997154,'wood',-.07);
 }
}

// Pressed steel pans between the two stringers. The visible rolled
// leading edge catches the light. The side returns sit above each stringer.
function stepPan(k,x,y,z,width,depth,close){
 const pan=panels(),l=x-width*.5,r=x+width*.5,h=y-.048,f=z+depth*.5,b=z-depth*.5;
 const shade=[.6,.87,.69,.55];
 pan.face([l,y,f],[r,y,f],[r,y,b],[l,y,b],l,z,r,z+depth,[1,.93,.91,.8]);
 pan.face([l,h,b],[r,h,b],[r,h,f],[l,h,f],l,z,r,z+depth,shade);
 pan.face([l,h,f],[l,y,f],[l,y,b],[l,h,b],h,z,y,z+depth,[.79,1,.96,.74]);
 pan.face([r,h,b],[r,y,b],[r,y,f],[r,h,f],h,z,y,z+depth,shade);
 pan.face([l,h,f],[r,h,f],[r,y,f],[l,y,f],l,h,r,y,shade);
 pan.face([r,h,b],[l,h,b],[l,y,b],[r,y,b],l,h,r,y,shade);
 k.mesh(pan.finish(),0,0,0,close?iron:soot,'iron');
 if(close){
  k.plane(l+.016,y+.002,z,.032,depth,0xb8a995,'metal',-Math.PI/2);
  k.plane(l-.002,y-.014,z,depth,.028,0x94816c,'metal',0,-Math.PI/2);
 }
}
// The facade-side return provides headroom below the following flight.
function escapeStairs(k,b) {
 const {box,rod,beam,cyl,floor,wall,ramp}=k;
 const z0=1.16,z1=2.14,run=4.96;
 const metalwork=panels(),bars=pickets(k);
 function deck(x,X,y,z,Z){
  const w=X-x,d=Z-z;
  floor((x+X)/2,y,(z+Z)/2,w,d,'metal');
  metalwork.face([x,y,Z],[X,y,Z],[X,y,z],[x,y,z],0,0,w,d);
  for(const edge of [z,Z]){
   box((x+X)/2,y-.062,edge,w,.117,.053,iron,'iron');
   box((x+X)/2,y-.013,edge,w,.021,.087,soot,'iron');
  }
  const n=Math.ceil(w/.67);
  for(let j=0;j<=n;j++)box(x+w*j/n,y-.06,(z+Z)*.5,.048,.093,d,iron,'iron');
 }
 function rail(x1,z1,x2,z2,y){
  const d=Math.hypot(x2-x1,z2-z1),n=Math.ceil(d/.176);
  const x=(x1+x2)*.5,z=(z1+z2)*.5;
  wall(x,y+.5,z,.05+Math.abs(x2-x1),1.06,.05+Math.abs(z2-z1));
  for(const h of [.14,.87,1.03])beam([x1,y+h,z1],[x2,y+h,z2],h===1.03?.048:.025,h===1.03?.041:.025,iron,'iron');
  for(let j=0;j<=n;j++){
   const bar=j===0||j===n||j%6===0?.046:.021;
   bars.bar(x1+(x2-x1)*j/n,y+.5,z1+(z2-z1)*j/n,bar,1.025);
  }
 }
 for(let i=0;i<=b.n;i++){
  const y=i===b.n?b.roof:5.28+i*3.15, Y=i===b.n-1?b.roof:y+3.15;
  const leftEdge=i===b.n&&b.side===-1?2.15:-3.8;
  if(i===0){
   deck(-3.8,3.8,y,0,z1);rail(-3.8,z1,3.8,z1,y);
   rail(-3.8,.015,-3.8,.989,y);
  } else {
   deck(leftEdge,3.8,y,0,z0);deck(2.48,3.8,y,z0,z1);
   if(i<b.n){
    deck(-3.8,-2.48,y,z0,z1); rail(-3.8,z1,-2.48,z1,y);
    rail(-2.48,z0,2.48,z0,y);rail(-3.8,0,-3.8,z1,y);
   }else{
    rail(leftEdge,z0,2.48,z0,y);rail(leftEdge,0,leftEdge,z0,y);
   }
   rail(2.48,z1,3.8,z1,y);
  }
  rail(3.8,0,3.8,z1,y);
  for(const x of [-3.45,-2.42,-1.24,0,1.24,2.42,3.45]){
   if(x<leftEdge)continue;
   const z=Math.abs(x)>3&&(i<b.n||x>0)?z1:z0;
   const drop=i===0?.431:.894;
   // Knees beneath the deck transfer the cantilever load to bolted wall shoes.
   if(i===0||Math.abs(x)>2.5){
    box(x,y-drop*.5,.041,.135,drop+.116,.086,iron,'iron');
    beam([x,y-drop,.07],[x,y-.106,z*.87],.077,.069,iron,'iron');
    for(const a of [0,.149])cyl(x,y-drop+a,.095,.035,.061,0x857260,'metal',6,Math.PI*.5);
   }
   box(x,y-.085,z/2,.078,.115,z,iron,'iron');
   cyl(x,y-.064,z+.038,.024,.041,0x947862,'metal',6,Math.PI*.5);
  }
  if(i===b.n)break;
  landingPlate(k,b,b.side<0?3.113:3.714,y+1.41,i);
  if(i===0&&b.side===-1)patch(k,'boat',-1.087,y+.618,z1+.051,1.394,.832);
  // Riveted fishplates below each landing, notched around the uprights.
  for(const s of [-1,1]){
   const X=s*3.685
   box(X,y+.018,z1+.033,.191,.228,.031,0x967358,'iron')
   for(const offset of [-.052,.052])k.plane(X+offset,y-.043,z1+.051,.034,.034,0xd3ae83,'metal',0,0,.785)
   k.plane(X,y+.081,z1+.051,.043,.043,0xa88857,'metal',0,0,.785)
  }
  // Bolted splice plates bridge the deck and flight stringers. The outer
  // edge has remnants of the same safety yellow paint as the grab rails.
  for(const end of [-1,1]){
   const X=2.48*end,H=end===1?Y:y;
   box(X,H-.071,z1+.047,.209,.138,.024,0x8b7565,'iron');
   for(const side of [-1,1])k.plane(X+side*.063,H-.071,z1+.061,.031,.031,0xc7af90,'metal',0,0,.785);
   box(X+end*.211,H+1.03,z1,.247,.052,.046,0xc4934d,'metal');
   k.plane(X+end*.211,H+1.057,z1,.13,.029,0x826d5b,'iron',-Math.PI/2);
  }
  if((i+b.side)%2)greenery(k,(b.side>0?3.5:-3.5),y,z1,i*1739+67*b.side);
  if(i===1)railDrape(k,3.08,y+1.03,z1,b.side===1?0x9d9b8a:0xcdbea6,b.side);
  const n=18,h=Y-y,d=run/n;
  ramp(-2.48,y,(z0+z1)/2,2.48,Y,(z0+z1)/2,z1-z0,'metal');
  for(const z of [z0,z1]){
   beam([-2.48,y-.052,z],[2.48,Y-.052,z],.084,.125,iron,'iron');
   for(const r of [.94,.18])beam([-2.48,y+r,z],[2.48,Y+r,z],r>.5?.047:.026,.044,iron,'iron');
   for(let j=0;j<=n*2;j++){
    const x=-2.48+(j*.5)*d,H=y+j*.5*h/n,t=j%6===0?.045:.02;
    bars.bar(x,H+.45,z,t,.946);
   }
   // Continuous barrier below a flight prevents a side entry through a stringer.
   wall(0,y+(h+1)*.5,z,run,h+1,.059);
  }
  for(let j=0;j<n;j++){
   const x=-2.48+d*(j+.5),H=y+h*(j+.5)/n;
   stepPan(k,x,H,1.65,d+.017,.978,true);
   // Rows of narrow traction strips, worn through in the middle.
   for(const side of [-1,1]){
    const w=.169+.063*Math.sin(j*14.17+side);
    k.plane(x-.072,H+.002,1.65+side*(.441-w/2),.041,w,0x746350,'iron',-Math.PI/2);
    if(j===0||j===n-1)k.plane(x-.111,H+.003,1.65+side*.297,.026,.292,0xe7ae51,'metal',-Math.PI/2);
   }
   // Flush rivet heads on the inclined stringer faces.
   for(const side of [-1,1]){
    k.plane(x,H-.046,1.65+side*.556,.042,.042,0xc1a277,'metal',0,side>0?0:Math.PI,.785);
   }
  }
 }
 bars.flush();
 k.mesh(metalwork.finish(),0,0,0,white,grate);
 // Upper rails extend to hand height. Gap in the first floor's rail aligns with this ladder.
 for(const z of [1.225,1.915]){
  box(-3.82,3.686,z,.066,5.238,.066,iron,'iron');
  box(-3.82,1.093,z,.128,.156,.114,iron,'iron');
  box(-3.82,5.16,z,.173,.332,.117,iron,'iron');
  cyl(-3.82,5.16,z,.052,.172,0x947865,'metal',8,0,0,Math.PI*.5);
  box(-3.82,1.57,z,.071,.287,.071,0xba8331,'plain');
 }
 for(let i=0;i<14;i++)rod([-3.82,1.287+i*.302,1.225],[-3.82,1.287+i*.302,1.915],.027,iron,'iron',7);
 wall(-3.82,3.11,1.57,.084,4.19,.77);
 k.ladder(-4.27,1,1.57,-3.3,5.28,1.57);
}
// The shuttered buildings retain narrower, retracted service escapes.
function serviceStairs(k,b,index) {
 const {box,rod,beam,rand}=k,{hero}=b;
 const x=[2.26,0,-.6,1.96,-1.05,0,2.05,-1.03,-1.2,0,1.78,-1.64,-.64,1.74,-.9,1.68][index];
 const width=(index===0?5.34:index%4===0?5.7:index%3===0?4.3:4.96),L=x-width*.5,R=x+width*.5;
 const depth=1.04+rand()*.31;
 const panelsGeo=panels(), bars=pickets(k);
 for(let j=0;j<b.n;j++){
  const y=5.18+3.15*j;
  if(hero){
   const outer=(j+index)%2?R-.23:L+.195;
   greenery(k,outer,y,depth,index*851+j*317);
   if(j===index%3&&!(index%2))railDrape(k,x+.43,y+.954,depth,index===10?0xae7a69:0xbfbab0,j+index);
  }
  if(hero){
   panelsGeo.face([L,y,depth],[R,y,depth],[R,y,0],[L,y,0],0,0,width,depth);
   box(x,y-.065,.46,width,.089,.076,iron,'iron');
  } else box(x,y-.063,depth*.5,width,.12,depth,soot,'iron');
  box(x,y-.081,depth,width,.159,.095,iron,'iron');
  for(const end of [L,R]){
   // Tie-rod plates around the wall shoe darken where the iron bleeds
   // into the masonry. Keep the casting off the moving slide ladder.
   const u=end+(end===L?.148:-.148);
   enamel(k,u,y-.247,.013,.246,.246,1081,798,98,96);
   box(end,y-.056,depth*.5,.068,.13,depth,iron,'iron');
   box(end,y+.948,depth*.5,.056,.043,depth,iron,'iron');
   beam([end,y-(j?.79:.488),.013],[end,y-.082,depth*.92],.068,.061,iron,'iron');
   if(hero){
    for(let bar=0;bar<6;bar++)bars.bar(end,y+.463,depth*bar/6,.026,.936);
    box(end,y-.32,.026,.13,.667,.066,iron,'iron');
   }
  }
  for(const h of (hero?[.146,.785,.963]:[.916]))box(x,y+h,depth,width,.049,.053,iron,'iron');
  const n=Math.round(width/(hero?.169:.296));
  for(let bar=0;bar<=n;bar++){
   const w=(bar%7===0||bar===n)?.05:.023;
   bars.bar(L+bar*width/n,y+.48,depth,w,.954);
  }
  // Older fire escapes have corner gussets and worn diagonal braces
  // between the bottom rail and the first pair of outer balusters.
  if(j===0||j===b.n-1){
   for(const end of [L,R]){
    const side=end===L?1:-1
    beam([end,y+.16,depth+.025],[end+side*.52,y+.77,depth+.025],.041,.029,0xad8564,'iron')
    box(end+side*.121,y-.069,depth+.056,.229,.112,.021,0x826b53,'iron')
    for(const off of [.062,.177])k.plane(end+side*off,y-.069,depth+.07,.035,.035,0xbb9e82,'metal',0,0,.74)
   }
  }
  if(j<b.n-1) {
   const a=L+.54,B=R-.69;
   if(index===4&&j===1){
    patch(k,'water',x+.267,y+.48,depth+.041,1.442,.871);
   }
   for(const z of [.352,depth-.092]){
    beam([a,y,z],[B,y+3.14,z],.065,.096,iron,'iron');
    beam([a,y+.9,z],[B,y+4.046,z],.034,.036,iron,'iron');
    if(hero)for(let i=0;i<=8;i++)bars.bar(a+(B-a)*i/8,y+.46+3.15*i/8,z,.034,.943);
   }
   const count=hero?14:10;
   for(let step=0;step<count;step++){
    const t=(step+.5)/count;
    stepPan(k,a+(B-a)*t,y+3.15*t+.024,.13+depth*.5,(B-a)/count,depth-.444,false);
   }
  }
 }
 bars.flush();
 if(hero){
  const X=index%2?L+.44:R-.44;
  // The sliding section is held in two sets of guides bolted to
  // the outer stringers. Keep the bottoms above the canopy fabric.
  for(const s of [-1,1]){
   const u=X+s*.364;
   box(u,6.792,depth+.142,.055,4.53,.05,iron,'iron');
   for(const y of [5.102,8.252]){
    box(u,y,depth+.043,.082,.099,.161,iron,'iron');
    box(u,y,depth+.148,.098,.116,.083,0x947664,'metal');
    k.plane(u,y,depth+.192,.038,.038,0xc5a983,'metal',0,0,.785);
   }
  }
  for(let i=0;i<16;i++){
   // Narrow welded rungs share the rail finish, with rubbed tops and
   // porous oxide pooled at the ends. Omit the two buried cut faces.
   const y=4.589+i*.292,d=depth+.14,g=panels();
   const shape=[[-.018,.021],[.018,.021],[.018,-.021],[-.018,-.021]];
   for(let s=0;s<4;s++){
    const [a,A]=shape[s],[v,V]=shape[(s+1)%4],u=X+i*.13;
    const tint=[.81,1,.62,.39][s];
    g.face([X-.362,y+a,d+A],[X+.362,y+a,d+A],[X+.362,y+v,d+V],[X-.362,y+v,d+V],
      u,y,u+.402,y+.021,[tint*.78,tint*.71,tint*.93,tint]);
   }
   k.mesh(g.finish(),0,0,0,iron,'iron');
  }
  k.mesh(panelsGeo.finish(),0,0,0,white,grate);
 }
}
function utilities(k,b,index){
 const {beam,cyl,box,rand,pick,plane}=k,{hero,roof}=b;
 const dir=b.kind==='closed'?b.side:index%3?1:-1;
 const x=dir*(b.kind==='closed'?5.777+index%2*.062:5.736);
 const pipeZ=b.kind==='closed'?.234:.172;
 const patina=pick([0x635348,0x4b5247,0x565245,0x37423f]);
 // The lower pipe meets the storefront drain on the same axis. An
 // elbow at each roof edge takes runoff from the parapet scupper.
 const base=hero&&b.kind==='closed'?5:b.kind==='closed'?0:4.653;
 cyl(x,(roof+base-.214)*.5,pipeZ,.078,roof-base-.214,patina,'metal',8);
 box(x,roof-.205,pipeZ*.5,.203,.177,pipeZ+.137,patina,'metal');
 box(x,roof-.281,pipeZ,.202,.063,.192,iron,'iron');
 // Crimped rain hopper under the scupper, with a flared rolled rim.
 cyl(x,roof-.397,pipeZ,.08,.184,patina,'metal',7,0,0,0,.137);
 cyl(x,roof-.317,pipeZ,.148,.033,0xa18f76,'iron',7);
 const pilaster=schemes[index][7]===1&&(hero||b.kind==='cafe');
 const dampZ=pilaster?.075:.011;
 for(let j=0;j<b.n;j++){
  if((index+j)%3===0)continue;
  const y=5.19+j*3.15;
  plane(x,y-.671,dampZ,.348,1.319,0x566b41,streak);
  if(hero&&(index+j)%4===2)greenery(k,x-dir*.096,y-.046,pipeZ,index*6241+j+287);
 }
 if(b.kind!=='closed')box(x,4.736,pipeZ*.5,.185,.173,pipeZ+.144,patina,'metal');
 if(!hero){
  for(let j=0;j<b.n;j++)box(x,5.17+3.15*j,pipeZ*.5,.177,.069,pipeZ+.139,iron,'iron');
  // Freight-house power service. Tilting roofs keep their iron contact
  // housings tucked below each rain hopper. Several runs are still tied
  // to the adjacent pipe. The lowest lead has pulled out of its shoe.
  const u=x-dir*.284, len=roof-5.27;
  box(u,5.27+len*.5,.118,.055,len,.066,0x68594b,'metal');
  for(let j=0;j<b.n;j++)box(u+dir*.096,5.17+3.15*j,.116,.258,.047,.098,iron,'iron');
  box(u,6.638,.134,.26,.437,.238,patina,'metal');
  box(u,6.629,.255,.209,.386,.034,0x986e4a,'iron');
  enamel(k,u,6.739,.274,.098,.092,1081,903,98,92);
  const runs=[[u,6.52,.192],[u-.056*dir,6.192,.229],[u,5.601,.16],[u+.17*dir,5.276,.127]];
  cable(k,runs,.029);
  const anchors=[-5.874,-1.97+(index%3)*1.57,5.874],lead=[];
  for(let j=0;j<2;j++){
   for(let i=0;i<6;i++){
    const a=i/6;
    lead.push([anchors[j]+a*(anchors[j+1]-anchors[j]),5.425-(.723+.088*(index%4))*a*(1-a),.158]);
   }
  }
  lead.push([5.874,5.425,.158]);cable(k,lead,.036);
  for(const a of anchors)box(a,5.427,.071,.096,.122,.208,iron,'iron');
  return;
 }
 for(let j=0;j<b.n;j++){
  let y=5.19+j*3.15;
  cyl(x,y,pipeZ,.094,.096,0xb79c7c,'iron',7);
  box(x,y,pipeZ*.5,.292,.075,pipeZ+.073,iron,'iron');
 }
 // Conduit and coax runs between anchors and a wall-mounted tap.
 const wire=0x211c1b,u=x-dir*.221;
 cyl(u,(roof+6.85)*.5,.117,.029,roof-6.85,0x61513f,'metal',6);
 box(u,roof-.284,.057,.059,.084,.141,iron,'iron');
 for(const a of [-5.96,0,5.96])box(a,5.379,.065,.071,.228,.159,iron,'iron');
 for(const h of [.337,.449]){
  const sag=rand()*.236+.086,pts=[];
  for(let i=0;i<=16;i++){
   const t=(i%8)/8;
   pts.push([-5.96+i*.745,5+h-4*t*(1-t)*sag,.145]);
  }
  cable(k,pts,h>.42?.031:.022);
 }
 box(u,6.8,.108,.226,.426,.228,patina,'metal');
 box(u,6.808,.233,.197,.373,.031,0x7a7971,'metal');
 enamel(k,u,6.868,.252,.105,.101,1081,903,98,92);
 // Drop lead with a loop for future repairs. Anchor to the conduit
 // throughout, rather than crossing any window or stair landing.
 const route=[];
 for(let j=0;j<=15;j++){
  const a=j*2*Math.PI/15;
  route.push([u+.118*Math.sin(a),6.446+.142*Math.cos(a),.216-.041*Math.sin(a*2)]);
 }
 route.push([u,6.619,.193]);cable(k,route,.017);
 for(const s of [-1,1])box(u+s*.077,6.963,.253,.018,.018,.015,0xb49f83,'metal',0,0,.785);
 for(let i=0;i<2;i++){
  const a=u-dir*.041*i;
  cyl(a,5.896,.143,.013,1.41,wire,'plain',4);
 }
 box(u,5.287,.135,.139,.198,.094,iron,'iron');
 plane(u,6.233,.006,.48,1.101,white,streak);
 // A rooted vine follows the downspout, tapering to clustered leaves on the brick.
 if([0,1,3,9,10].includes(index)){
  const count=index===1||index===10?7:4;
  for(let n=0;n<count;n++){
   const L=Math.floor(25+rand()*72),X=x-dir*rand()*.77;
   let p=null,ph=rand()*5;
   for(let i=0;i<L;i++){
    const t=i/L,x0=X+.127*Math.sin(i*.18+ph)+.13*Math.cos(i*.344+ph),y=roof-(i*.109),z=(i<5?.44-i*.042:.23)+Math.sin(i*.24+ph)*.064;
    if(i%4===0){
     const q=[x0,y,z-.017];
     if(p)beam(p,q,.009,.012,0x494123,'plain');
     p=q;
    }
    for(let j=0;j<3;j++){
     const w=.059+rand()*.12,s=j%2?-1:1;
     const tint=pick([0xf1ecb3,0xbdcf80,0x779b5e,white,0x9eac62,0xefbb77]);
     const lx=x0+s*rand()*(.067+.134*(1-t)),ly=y+rand()*.13,lz=z+rand()*.21;
     const ax=rand()*1.7-.2,ay=rand()*3-1.5,az=s*(-1.84+rand());
     if(j!==2||i%4===0)plane(lx,ly,lz,w,w*1.2,tint,'leaf',ax,ay,az);
    }
   }
  }
 }
}
// On the taller tenements, the exposed party walls above the neighbor's roof
// still carry cast iron tie-rod stars, reused conduit and weathered lettering.
function party(k,b,index){
 if(![0,2,3,8].includes(index))return;
 const side=index===0?1:-1;
 const {box,cyl,beam,plane}=k;
 k.at(side*6,b.roof-3.15,-5.5,side*Math.PI/2,()=>{
  const stain=index===2?2.67:index===8?1.64:0;
  plane(stain,1.35,.008,index===2?3.92:5.2,2.19,0xa49d87,graffiti(k,(index+4)%7),0,0,.018);
  for(let x of [-4.8,-2.5,0,2.46,4.76]){
   plane(x,1.85,.003,.64,1.71,0x6b4e36,streak);
   for(let a=0;a<3;a++)box(x,2.67,.023,.048,.364,.042,iron,'iron',0,0,a*Math.PI/3);
   cyl(x,2.67,.067,.059,.065,0x918168,'metal',6,Math.PI*.5);
  }
  for(let x of [3.87,4.014])cyl(x,1.57,.118,.047,3.1,0x6f5a46,'metal',7);
  for(let y of [.64,1.83,2.75])box(3.94,y,.097,.344,.061,.18,iron,'iron');
  for(let j=0;j<=1;j++){
   const pts=[];
   for(let i=0;i<=18;i++){
    const t=i/18,a=.52+j*.19;
    const next=[-4.79+t*8.72,2.67-4*a*t*(1-t),.105+j*.03];
    pts.push(next);
   }
   cable(k,pts,.022);
  }
  box(3.37,2.54,.103,.28,.39,.18,0x7d7463,'metal');
  box(3.37,2.54,.21,.248,.362,.04,0xafa089,'metal');
  box(3.37,2.61,.235,.154,.06,.016,0x574c3d,'metal');
 });
}
// Sealed basement access in the alley. The vent and warning lamp sit over
// the door head. The door stays within the player collider's wall clearance.
function steelDoor(k,b,index){
 const {box,plane,cyl}=k;
 const painted=[0x375553,0x584638,0x545f65,0x575b38][index%4];
 const side=b.side;
 box(0,2.067,.019,1.05,2.13,.065,painted,'metal');
 box(0,3.18,.055,1.218,.105,.133,iron,'iron');
 for(const s of [-1,1])box(s*.556,2.071,.05,.073,2.157,.114,iron,'iron');
 plane(0,1.22,.054,1.011,.395,0xb5987a,'iron');
 plane(0,1.505,.059,1.162,.962,0x544236,streak,0,0,Math.PI);
 for(const h of [1.212,2.943])box(side*.5,h,.078,.118,.146,.042,0x998670,'iron');
 // Folded ventilation slats on a dark welded recess.
 plane(0,2.707,.055,.656,.307,0x292922,'plain');
 for(let i=0;i<5;i++){
  const y=2.592+i*.055;
  plane(0,y,.071,.619,.044,0x839081,'metal',-.73);
 }
 box(-side*.423,2.006,.058,.086,.286,.019,0x937b5c,'metal');
 box(-side*.376,2.064,.11,.178,.036,.049,0xa99d87,'iron');
 if(index%3!==0)enamel(k,0,2.381,.055,.353,.093,932,1079,246,64);
 if(index%2===0){
  box(0,1.836,.124,1.225,.061,.055,0x776856,'iron');
  for(const s of [-1,1]){
   box(.534*s,1.836,.145,.115,.159,.055,0x937c61,'metal');
   plane(.534*s,1.836,.174,.028,.029,0x44342c,'iron',0,0,.75);
  }
 }
 if(b.hero){
  for(const h of [1.212,2.943])cyl(side*.514,h,.098,.015,.164,0xad997c,'metal',6);
  cyl(-side*.422,1.927,.074,.022,.018,0xcdaf73,'metal',8,Math.PI/2);
  plane(-side*.422,1.927,.084,.008,.021,0x24221b,'plain');
  for(const s of [-1,1])for(const h of [1.08,1.388])plane(.476*s,h,.062,.021,.02,0xcfc3ac,'metal');
 }
}

// A pressure transducer runs alongside a mechanical high-water scale.
// Route the leads into the weatherhead and leave a drip loop at the box.
function pumpRelay(k,s){
 const {box,plane,rod,cyl}=k;
 box(0,1.782,.043,.222,1.581,.07,iron,'iron');
 enamel(k,0,1.765,.081,.204,1.524,933,5,142,998);
 for(const y of [1.081,2.474])plane(.073,y,.083,.022,.022,0x9b8057,'metal',0,0,.785);
 box(0,2.815,.08,.401,.49,.187,0x716855,'iron');
 box(0,2.815,.172,.364,.445,.037,0x8b8d83,'metal');
 box(0,3.066,.097,.458,.034,.231,0x777466,'metal');
 enamel(k,0,2.956,.194,.295,.076,932,1012,246,64);
 plane(0,2.818,.194,.291,.12,0x192623,'metal');
 for(let i=0;i<6;i++)plane(-.115+i*.031,2.812,.196,.019,.044,0x83ebdf,k.glow(white,1.6));
 for(const x of [-.14,0,.14])cyl(x,2.677,.195,.018,.028,0x766247,'metal',6,Math.PI/2);
 const X=.209*s;
 cyl(X,1.728,.099,.025,1.521,0x9a8f7a,'metal',6);
 for(const y of [1.174,2.329])box(X,y,.061,.074,.047,.133,iron,'iron');
 cable(k,[[X,2.488,.099],[X,2.523,.099],[s*.155,2.54,.099],[s*.155,2.57,.099]],.024);
 cable(k,[[-.157*s,2.598,.114],[-.191*s,2.412,.149],[-.238*s,2.37,.144],[-.304*s,2.408,.111],[-.316*s,2.522,.087],[-.316*s,3.24,.064]],.022);
 rod([-.316*s,3.24,.064],[-.316*s,4.85,.064],.02,0x957d6a,'metal',5);
 box(-.316*s,4.853,.035,.126,.146,.099,0x6a665a,'metal');
}

// The service side has narrower utility-room windows and louver vents. Keep
// trim clear of the access-ladder rails and the drain riser next to them.
function rear(k,b,index){
 const access=[1.19,0,0,2.19,-4.61,2.46,1.56,-4.95][b.i]+.14*b.side;
 const shafts=b.i===1||b.i===2?[]:[access,access+1.39];
 const free=x=>shafts.every(u=>Math.abs(u-x)>1.09);
 const [brick]=schemes[index],tint=brickTint(schemes[index]);
 const r=stream(392221+index*7941);
 k.at(0,0,-11,Math.PI,()=>{
  const back=elevation(k,b,tint,brick,r(),r(),.54);
  for(let i=0;i<b.n;i++){
   const base=5+i*3.15,y=base+.96,Y=y+1.46;
   back.slab(-6,6,base,y,.79,.98);back.slab(-6,6,Y,base+3.15,.81,.94);
   let start=-6;
   for(const x of [-4.05,-1.48,1.48,4.05]){
    if(!free(-x)||(i+Math.round(-x)+index)%5===0)continue;
    const cell=(i*3+Math.ceil(8-x)+index)%16;
    back.slab(start,x-.477,y,Y);start=x+.477;
    windowUnit(k,b,back,x,y,Y,.954,0x72675b,cell,r,{rear:true,boarded:r()<.083});
    k.box(x,y-.059,.016,1.14,.121,.21,0xb5a68c,'concrete');
    k.box(x,Y+.082,.015,1.17,.17,.154,0x98897b,'concrete');
    if(b.hero&&r()<.68)k.plane(x,y-.532,.009,1.24,.87,white,streak);
   }
   back.slab(start,6,y,Y);
   if(shafts.length)landingPlate(k,b,-access-.628,base+1.44,i);
  }
  back.finish();
 });
 const x=access>0?-3.44:3.11;
 if(b.kind==='closed')k.at(x,0,-11,Math.PI,()=>{
  steelDoor(k,b,index);
  const s=Math.sign(-x);
  if([0,3,5,8,11,14].includes(index))k.at(s*1.012,0,0,0,()=>pumpRelay(k,s));
 });
 if(b.hero){
  k.box(x,3.839,-11.067,1.12,.78,.164,0x8a7966,'metal');
  k.plane(x,3.839,-11.154,1.014,.674,0x704f36,ac,0,Math.PI);
  if(b.kind==='closed'){
   k.box(x,3.393,-11.106,.69,.077,.189,0x625847,'metal');
   k.box(x,3.345,-11.179,.583,.051,.081,0xffdfa3,k.glow(white,1.6));
   k.light(x,3.255,-11.446,0xffce93,3.85,3.47);
  }
  k.plane(x,2.61,-11.01,1.27,1.19,0x6e5d43,streak,0,Math.PI);
  k.plane(x,1.99,-11.017,4.21,1.95,0xb7ab9a,graffiti(k,index%3),0,Math.PI);
 }
}

// Uninhabitable blocks across the alleys. Reuse the same cut brickwork,
// glazing and shaded reveals, with simplified joinery. Caller supplies the
// building core behind -.39 and has initialized the main facade materials.
let shutter;
export function serviceWindows(k,height,width,id){
 const r=stream(Math.imul(id+319,19417)),scheme=schemes[(id+11)%16];
 const [brick,,stone,crown,frame]=scheme;
 const patina=brickTint(scheme).multiply(new T.Color([0xc6c0b8,0xefecec,0xd8a279,0xffead6,0xc5afb6,0xecd2b8][id%6]));
 const wall=elevation(k,{roof:height},patina,brick,r(),r(),.37,width,0);
 const half=width*.5,levels=Math.max(1,Math.min(7,Math.round((height-4.74)/3.15)));
 const base=Math.min(4.74,height*.49),story=(height-base)/levels;
 wall.slab(-half,half,0,base,.42,.88);
 const sash=panels(),trim=panels();
 const front=(p,a,A,l,h,d,v=1)=>p.face([a,l,d],[A,l,d],[A,h,d],[a,h,d],a,l,A,h,[v*.78,v*.85,v,v]);
 const xs=(id%3===0?[-.327,-.05,.327]:id%3===1?[-.347,.086,.312]:[-.29,0,.29]).map(t=>width*t);
 const w=Math.min(width*.12,1.082+.18*r()),skip=Math.floor(r()*3);
 for(let j=0;j<levels;j++){
  const y=base+story*j,l=y+.23*story,h=l+Math.min(1.83,story*.59);
  wall.slab(-half,half,y,l,.85,.72);wall.slab(-half,half,h,y+story,.8,.74);
  let start=-half;
  for(let i=0;i<3;i++){
   if(i===skip&&j%3===0)continue;
   const x=xs[i],a=x-w/2,A=x+w/2;
   wall.slab(start,a,l,h);start=A;
   const cell=Math.floor(r()*16);
   wall.jambs(a,A,l,h,cell);
   const L=a+.067,R=A-.067,B=l+.06,U=h-.06,M=(l+h)*.5;
   front(sash,a,L,l,h,-.122);front(sash,R,A,l,h,-.122);
   front(sash,L,R,l,B,-.122);front(sash,L,R,U,h,-.122);
   front(sash,L,R,M-.032,M+.032,-.122);
   const g=wall.glass[1];
   g.face([L,M,-.15],[R,M,-.15],[R,U,-.15],[L,U,-.15],0,0,1,1);
   if(r()>.18)g.face([L,B,-.174],[R,B,-.174],[R,M,-.174],[L,M,-.174],0,0,1,1);
   // Return the lintel and sill into the brick at both jambs. Exposed
   // edges of the old single-plane trim vanished at grazing angles.
   for(const [X,Y,Z,W,d] of [[a-.083,A+.083,l-.122,l,.112],[a-.091,A+.091,h,h+.167,.048]]){
    trim.face([X,Z,0],[X,Z,d],[X,W,d],[X,W,0],X,Z,X+d,W,[.45,.63,1,.68]);
    trim.face([Y,Z,d],[Y,Z,0],[Y,W,0],[Y,W,d],Y,Z,Y+d,W,[.63,.45,.68,1]);
   }
   trim.face([a-.091,h+.167,.048],[A+.091,h+.167,.048],[A+.091,h+.167,0],[a-.091,h+.167,0],a,0,A,.048);
   trim.face([a-.091,h,0],[A+.091,h,0],[A+.091,h,.048],[a-.091,h,.048],a,0,A,.048,[.28,.28,.54,.54]);
   front(trim,a-.083,A+.083,l-.122,l,.112);
   front(trim,a-.091,A+.091,h,h+.167,.048);
   trim.face([a-.083,l,.112],[A+.083,l,.112],[A+.083,l,0],[a-.083,l,0],a,0,A,.112);
   trim.face([a-.083,l-.122,0],[A+.083,l-.122,0],[A+.083,l-.122,.112],[a-.083,l-.122,.112],a,0,A,.112);
   if(j<2&&i!==skip)k.plane(x,l-.54,.008,w+.37,.86,white,streak);
  }
  wall.slab(start,half,l,h);
 }
 wall.finish();
 k.mesh(sash.finish(),0,0,0,frame,'metal');
 k.mesh(trim.finish(),0,0,0,stone,'concrete');
 // Six strips of rolled steel, with worn enamel, tenancy paint and the
 // more recent evacuation marks. Share the same batch as the old shutter.
 if(!shutter)shutter=k.canvas(768,512,c=>{
  const noise=stream(8014);
  const text=[['NO PARKING','24 HOUR ACCESS'],['DELIVERIES','BEFORE 10 AM'],
    ['BAY  03','COLD STORAGE'],['CLEAR','10 • 13'],['WATER','ROOF  ↑'],['PUMP  2','SERVICE ACCESS']];
  for(let j=0;j<6;j++){
   c.save();c.translate((j%3)*256,(j>2?256:0));
   c.beginPath();c.rect(0,0,256,256);c.clip();
   c.fillStyle=['#85847b','#60645a','#65443d','#816f59','#536663','#6b6b6c'][j];c.fillRect(0,0,256,256);
   c.textAlign='center';
   if(j<2||j===5){
    c.fillStyle=j===5?'#693126':'#2a2d2d';c.fillRect(54,75,148,50);
   }
   c.font='bold '+(j<2?17:j===5?21:33)+'px sans-serif';
   c.fillStyle=['#ebe0c8','#e1d3b6','#cfaf87','#ebe2c3','#dfac5d','#f2e6cf'][j];
   if(j===3||j===4)c.rotate((j-3.5)*.118);
   c.fillText(text[j][0],128,98,140);c.font='bold '+(j===4?21:12)+'px sans-serif';c.fillText(text[j][1],128,116,118);
   if(j===3||j===4)c.rotate((3.5-j)*.118);
   for(let y=0;y<256;y+=5.7){
    c.fillStyle='#efdabe4f';c.fillRect(0,y,256,1);
    c.fillStyle='#17131282';c.fillRect(0,y+4,256,1.45);
   }
   for(let i=0;i<1580;i++){
    c.fillStyle=noise()>.39?'#552d1b53':'#dfd6bd50';
    c.fillRect(noise()*256,256-noise()**2*256,.41+noise()*3,.8+noise()**9*39);
   }
   c.restore();
  }
 },{metalness:.37,roughness:.64});
 const dx=width*(id%2?.21:-.22),dock=width*.285;
 const hatch=panels(),slot=[1,3,2,5,0,4,1,0,3,4,1,2,5,0,2,3,4,2,3,1,5,0][id%22];
 const left=dx-dock*.5,right=dx+dock*.5,low=base*.0555,high=base*.8145;
 const s=slot%3/3,t=slot<3?.5:0;
 // A bowed shutter. Roll up an uneven last slat, with the old sign
 // spanning the folds, and leave the sill recessed behind the runners.
 const folds=[[0,.017,.49],[.031,.034,.91],[.04,.013,.39],[.227,.023,.74],[.58,.029,.87],[.874,.015,.8],[.969,.034,.69],[1,.061,.35]];
 for(let j=1;j<folds.length;j++){
  const [a,d,u]=folds[j-1],[A,D,v]=folds[j],y=low+(high-low)*a,Y=low+(high-low)*A;
  hatch.face([left,y,d],[right,y,d],[right,Y,D],[left,Y,D],s+.003,t+.004+a*.492,s+.33,t+.004+A*.492,[u,u,v,v]);
 }
 k.mesh(hatch.finish(),0,0,0,id%2?0xd6d2c6:0xb1c3c6,shutter);
 for(const s of [-1,1])k.box(dx+s*dock*.5,base*.435,.054,.11,.774*base,.168,iron,'iron');
 k.box(dx,base*.842,.085,dock+.16,.23,.254,crown,'metal');
 k.box(-dx,2.21,.042,1.11,2.54,.09,0x68615a,'iron');
 k.box(-dx,3.536,.068,1.35,.147,.17,stone,'concrete');
 const vent=panels(),a=-dx-.341,A=-dx+.341;
 vent.face([a,2.63,.099],[A,2.63,.099],[A,2.98,.099],[a,2.98,.099],.035,.063,.826,.944);
 k.mesh(vent.finish(),0,0,0,0xbaa88b,ac);
 for(const s of [-1,1]){
  k.box(-dx+s*.552,2.21,.063,.063,2.54,.133,crown,'metal');
  k.box(-dx-.5,2.24+s*.871,.094,.064,.156,.037,iron,'iron');
 }
 k.plane(-dx,1.153,.095,.98,.294,0x998f79,'metal');
 k.plane(-dx+.383,2.09,.089,.084,.233,0x9a8764,'metal');
 k.box(-dx+.383,2.09,.122,.143,.044,.088,0xb1a080,'metal');
 const pipe=(id%2?1:-1)*(half-.524);
 k.cyl(pipe,height*.5,.102,.072,height,0x91847a,'iron',6);
 for(let j=0;j<levels;j+=2){
  k.box(pipe,base+j*story,.056,.153,.103,.123,0x938778,'metal');
 }
 k.plane(dx,.65,.036,dock+.11,1.23,0x7e6148,streak);
 court(k,id,width,dx,base)
 // Surviving high signs run between the sill and head courses, before
 // the building was subdivided into separate freight bays.
 if([0,2,5,8,10,13,15,18,20,28,35,41].includes(id)){
  const y=base+story*(id%3===1?1:2)
  patch(k,['steam','coal','paint'][id%3],id%2?.291:-.47,y,.021,6.698,Math.min(.796,story*.22),0xe9d6b4)
 }
}

export function facade(k,b) {
 // The window treatments consume the district's seeded scatter stream.
 // A rebuilt district must replay it before positioning crops and shelves.
 if(!k.facadePrint){materials(k);k.facadePrint=rooms}
 k.mats.streetType=letterpress(k);k.mats.bleed=streak;
 const index=b.i+(b.side>0?8:0);
 masonry(k,b,schemes[index]);
 if(b.escape)escapeStairs(k,b);
 else if(index!==2&&index!==6&&index!==13)serviceStairs(k,b,index);
 utilities(k,b,index);
 party(k,b,index);
 rear(k,b,index);
 if(index===12)oldAds(k,b,index);
}
