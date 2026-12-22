import * as T from 'three'
import {food} from './food.js'

const {sin,cos,PI}=Math
// Build a compact strip in the store's static batches. From the centre of
// the pie toward the pan lip, then down the outside of the cornicione.
function strip(k,tile,steps,rings,vertex,color=0xffffff,fan=false){
  const p=[],uv=[],tone=[],indices=[]
  for(let j=0;j<rings;j++)for(let i=0;i<=steps;i++){
    const index=p.length/3
    const [x,y,z,s,t,c=1]=vertex(i/steps,j)
    p.push(x,y,z);uv.push(s,t);tone.push(c,c,c)
    if(i<steps&&j<rings-1){
      const next=index+steps+1
      if(j||!fan)indices.push(index,next,index+1)
      indices.push(index+1,next,next+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  g.setIndex(indices)
  // Join every other spoke at small projected sizes. Keep all profile
  // rings and identical sample points on the adjoining crust and sauce.
  if(steps>=10&&steps%2===0){
    const far=[]
    // The scored centre of each topping spans only a few pixels here.
    // Preserve its lifted edge, contact band and full UV footprint.
    for(let j=0;j<rings-1;){
      const next=tile==='pepperoni'&&j===0?2:tile==='cheese'&&j<4?j+2:j+1
      for(let i=0;i<steps;i+=2){
        const a=j*(steps+1)+i,b=next*(steps+1)+i
        if(j||!fan)far.push(a,b,a+2)
        far.push(a+2,b,b+2)
      }
      j=next
    }
    g.userData.tray=tile==='pepperoni'?'topping':'pie'
    g.userData.shelfIndex=far
  }
  food(k,g,tile,0,0,0,color)
}
// Six independent cuts share the original pie's continuous cheese UVs
// and crust islands. Keep the knife kerf below 1 mm at the pan edge.
const cut=PI/3
function pie(k,whole,seed,sector){
  const count=10,span=whole?cut-.004:.765
  const angle=t=>(t-.5)*span+(whole?(sector-2.5)*cut:0)
  function topping(a,d,r){
    if(!whole)return a
    const local=Math.atan2(sin(a),cos(a))-angle(.5)
    if(local<-.5*cut||local>=.5*cut)return null
    // Nudge toppings away from the knife so the next slice never
    // leaves slivers of pepperoni or herbs hanging over an empty pan.
    const limit=span*.5-Math.asin(Math.min(.497,r/d))
    return angle(.5)+T.MathUtils.clamp(local,-limit,limit)
  }
  const bulge=a=>.0027*sin(7*a+seed)+.0012*cos(17*a)+.001*sin(22*a+seed)
  const height=(r,a)=>.0107+.002*r+.0011*sin(4*a+seed+r*4)+.0014*r*cos(11*a+r*3)
  const edge=a=>.177+bulge(a)
  strip(k,'cheese',count,6,(t,j)=>{
    const d=j*.2,a=angle(t),r=edge(a)*d
    const x=r*sin(a),z=r*cos(a)
    return [x,d?height(d,a):.0107,z,whole?.5+2.74*x:.5+6.9*x,whole?.5-2.74*z:1-5.5*z,j===5?.74:1]
  },0xffffff,true)
  // Tomato peeks through just inside the blistered ring. Adjoining strips
  // use the very same boundary points and stay closed from grazing angles.
  const bake=(t,j)=>{
    const a=angle(t),b=bulge(a),h=height(1,a)
    const r=edge(a)+[0,.005,.013,.024,.033,.035,.03][j]
    const y=[h,h+.0015,.025+b,.03+b*1.51,.024+b,.01+b,0][j]
    const toast=.87+.11*cos(a*32+seed)+.085*sin(j*3+a*23)
    return [r*sin(a),y,r*cos(a),t,1-j/6,toast*[.8,.87,1,1,.88,.61,.38][j]]
  }
  strip(k,'sauce',count,2,bake)
  // Separate UV islands keep the char roughly circular all the way round
  // the raised edge. Their positions coincide even at the pan seam.
  strip(k,'crust',count,6,(t,j)=>{
    const v=bake(t,j+1)
    v[3]=sector%2?1-t:t
    v[4]=.13+.091*j+.09*sin(sector*5+t*6)
    return v
  },0xffe2ad)
  for(const end of [0,1]){
    const a=angle(end)
    // Follow every spoke height, with front-facing normals on both cuts.
    strip(k,'crumb',11,2,(t,j)=>{
      const i=Math.round(11*(end?1-t:t)),r=i*.2*edge(a)
      const [x,h,z]=i>=5?bake(end,i-5):[r*sin(a),i?height(i*.2,a):.0107,r*cos(a)]
      return [x,j?0:h,z,t,j?.89:.5,j?.38:.95]
    },0xd79a54)
  }
  // Cupped, crinkled edges, a darker contact band and a moist centre.
  function pepper(a,d,id){
    const size=.018+.002*cos(id*5)
    a=topping(a,d,size)
    if(a===null)return
    const X=d*sin(a),Z=d*cos(a)
    strip(k,'pepperoni',12,4,(t,j)=>{
      const b=t*2*PI+id,r=[0,.81,1,1][j]*size
      const x=X+r*sin(b),z=Z+r*cos(b)
      const y=height(Math.hypot(x,z)/.177,Math.atan2(x,z))
      const lift=.004+.0015*sin(b*3+id)+.001*cos(b*2)
      return [x,y+[.0016,.002,lift+.001,-.0018][j],z,.5+.49*sin(b)*r/size,
        .5+.49*cos(b)*r/size,[1,.92,.66,.37][j]]
    },0xfed4ac,true)
  }
  if(whole){
    for(let j=0;j<13;j++)pepper(.4833*j+.082*sin(j*8)+.12,.139+.013*cos(j*5),j)
    for(let j=0;j<8;j++)pepper(.785*j+.31+.082*cos(j*5),.082+.011*sin(j*5),j+41)
    pepper(.42,.04,71);pepper(3.58,.041,72)
    // Broken oregano follows the hot cheese, clear of the rolled rim.
    for(let j=0;j<35;j++){
      const d=.048+.112*(.5+.5*cos(j*8.7)),a=topping(j*2.403,d,.0055)
      if(a===null)continue
      const x=d*sin(a),z=d*cos(a),y=height(d/.177,a)+.0009
      const leaf=new T.PlaneGeometry(.002+.002*(1+cos(j)),.006+.003*sin(j))
      food(k,leaf,'herbs',x,y,z,0x91b751,-PI/2,0,a*4)
    }
  }else if(seed===1){
    pepper(-.18,.141,2);pepper(.136,.128,3);pepper(-.072,.071,4)
  }else{
    // Fold basil along its midrib and curl the tips over two plum tomatoes.
    for(const [x,z] of [[.015,.138],[-.003,.081]]){
      const y=height(z/.177,Math.atan2(x,z))
      strip(k,'slice',11,3,(t,j)=>[x+j*.011*sin(t*6.283),y+[.003,.0035,-.002][j],
        z+j*.011*cos(t*6.283),.5+j*.239*sin(t*6.283),.5+j*.239*cos(t*6.283)],0xffffff,true)
      strip(k,'herbs',2,5,(t,j)=>{
        const r=(j-2)*.01,w=(t-.5)*.026*sin(PI*j/4)
        return [x+r*.67+w*.73-.003,y+.006+.002*(1-Math.abs(t-.5)*2)-r*.09,z+r*.73-w*.67,t,j/4]
      })
    }
  }
}
export function orchard(k){
  function plate(whole,seed,label,sector=0){
    const bake=()=>pie(k,whole,seed,sector)
    if(!k.serving)return bake()
    const serving=k.serving('pizza',bake,label)
    if(serving)serving.display=true
  }
  k.at(-.555,.0555,-.034,.21,()=>{
    for(let i=0;i<6;i++)plate(true,4,'Pepperoni slice',i)
  })
  for(let i=0;i<2;i++)k.at(.029,.0555,-.034,-.53+1.01*i,()=>plate(false,i+1,i?'Basil slice':'Pepperoni slice'))
}
