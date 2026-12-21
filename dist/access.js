import * as T from 'three'

// Galvanized access ladders on the narrow service alleys behind the shops.
// All dimensions here are in the building's local frame, relative to sea level.
// Marker plates share one atlas, including the faded paint and screw shadows.
let plates
const sign=new T.PlaneGeometry()
function placard(k,x,index){
  if(!plates)plates=k.canvas(640,864,c=>{
    let seed=401
    const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let j=0;j<8;j++){
      c.save();c.translate(j%2*320,Math.floor(j/2)*216)
      c.beginPath();c.rect(0,0,320,216);c.clip()
      c.fillStyle='#303c39';c.fillRect(0,0,320,216)
      c.fillStyle='#e9c879';c.fillRect(0,0,320,73)
      c.fillStyle='#272321';c.textAlign='center';c.font='bold 39px sans-serif'
      c.fillText('ROOF  '+(j+1).toString().padStart(2,'0'),160,50)
      c.fillStyle='#dfd4b6';c.font='bold 36px sans-serif'
      c.fillText('ONE AT A TIME',160,128)
      c.font='24px sans-serif';c.fillText('KEEP ACCESS CLEAR',160,182)
      for(let i=0;i<700;i++){
        c.fillStyle=i%2?'#17120f46':'#e0ceb125'
        const y=i<300?(i%3?215:0)+(roll()-.5)*18:roll()*216
        c.fillRect(roll()*320,y,1+roll()*5,roll()*11)
      }
      for(let a of [15,305])for(let b of [14,201]){
        c.fillStyle='#9e40197a';c.fillRect(a-3,b,5,12+roll()*27)
        c.fillStyle='#241808';c.beginPath();c.arc(a,b,7,0,7);c.fill()
        c.fillStyle='#908673';c.beginPath();c.arc(a,b-2,5,0,7);c.fill()
        c.fillStyle='#d5d4be';c.fillRect(a-2,b-5,5,2)
      }
      c.restore()
    }
  },{metalness:.16,roughness:.54})
  for(let j=0;j<4;j++){
    sign.attributes.uv.setXY(j,(index%2+.01+.98*(j%2))/2,1-(Math.floor(index/2)+.01+.98*(j>>1))/4)
  }
  k.mesh(sign,x,2.39,-11.073,0xffffff,plates,0,Math.PI)
}

// An extruded tread with a rolled front edge. Both cut ends are embedded
// in the upright channels. Bake the dark welds into vertex colours.
const tread=(()=>{
  const g=new T.BufferGeometry(),p=[],uv=[],rgb=[],indices=[]
  const profile=[[-.032,-.023,.41],[-.032,.013,.75],[-.023,.022,1.13],[.031,.022,.86],[.031,-.023,.36]]
  for(let i=0;i<profile.length;i++){
    const [z,y,v]=profile[i]
    for(const [x,a] of [[-.344,.39],[-.235,1],[.235,1],[.344,.39]]){
      p.push(x,y,z);uv.push(x+.43,.08+i*.039);rgb.push(a*v,a*v,a*v)
    }
    if(i)for(let j=i*4;j<i*4+3;j++)indices.push(j-4,j,j+1,j-4,j+1,j-3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
})()

export function service(k,b,x) {
  const {box,rod,cyl,wall,glow}=k
  const top=b.roof, color=b.i%2?0xac9987:0xb3b4ab, pipe=0x796d63
  const depth=-11.34
  for(const s of [-1,1]){
    const X=x+s*.365
    box(X,top/2+.966,depth,.06,top+.094,.083,color,'metal')
    for(let h=1.18;h<top-.24;h+=2.54){
      box(X,h,depth+.15,.074,.065,.38,pipe,'iron')
      box(X,h,-11.021,.15,.24,.064,color,'metal')
      for(let d of [-.072,.072])cyl(X,h+d,-11.064,.019,.026,0xb69868,'metal',5,Math.PI*.5)
    }
    // Flanged feet, worn hazard bands and curved grab returns at the coping.
    for(const z of [depth,-10.7])box(X,z===depth?1.014:top+.014,z,.146,.041,.149,pipe,'iron')
    for(let y of [2.26,2.36,top+.78,top+.88])box(X,y,depth,.064,.048,.089,0xefb453,'metal')
    for(let z of [depth,-10.7]){
      const dir=z===depth?1:-1
      rod([X,top+1,z],[X,top+1.106,z+dir*.09],.037,color,'metal')
    }
    rod([X,top+1.106,depth+.072],[X,top+1.106,-10.77],.037,color,'metal')
    rod([X,top+1.02,-10.7],[X,top,-10.7],.037,color,'metal')
    wall(X,top+.55,-11.03,.067,1.12,.64)
  }
  const steps=Math.round((top-1)/.286)
  for(let j=1;j<steps;j++){
    const y=1+j*(top-1)/steps
    k.mesh(tread,x,y-.021,depth,(j+b.i)%7===0?0x9f8871:0xcac1ae,'metal')
  }
  // Last rung and roof lip are one continuous, collision-backed sill.
  box(x,top-.024,-11.17,.732,.048,.42,0xb0a18e,'iron')
  k.floor(x,top,-11.17,.732,.42,'metal')
  wall(x,top*.5+.475,depth,.74,top-.96,.078)
  k.ladder(x,1,-11.73,x,top,-10.24)
  const X=x+.835
  box(X,2.39,-11.04,.596,.423,.052,pipe,'iron')
  placard(k,X,b.i)
  box(X,2.704,-11.11,.469,.083,.232,0x8a8274,'metal')
  box(X,2.651,-11.135,.412,.042,.133,0xffffff,glow(0xffda8a,2.38))
  k.light(X,2.572,-11.382,0xffcf91,1.32,2.06)
  // Align to the window-free chase in facade.rear. Run the scupper into
  // the coping and carry the downpipe past the decking to the waterline.
  const u=x+1.39
  cyl(u,top/2,-11.125,.069,top,pipe,'iron')
  box(u,top-.082,-11.114,.242,.231,.25,0x877260,'iron')
  rod([X+.197,2.706,-11.116],[u,2.706,-11.116],.015,pipe,'metal',4)
  for(let j=1.15;j<top-.35;j+=2.84){
    cyl(u,j,-11.125,.084,.077,0x9e9081,'metal',6)
    box(u,j,-11.036,.109,.051,.123,pipe,'iron')
  }
}
