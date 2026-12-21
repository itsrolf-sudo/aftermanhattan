import * as T from 'three'
import {wings} from './pigeon-wings.js'
import {feet} from './pigeon-feet.js'

const {cos,sin,PI,max,min,sqrt,pow}=Math, tau=PI*2, {smoothstep}=T.MathUtils

// Bind pose in millimetres. The same index topology describes an open
// wing and a furled one. Recompute its two normal fields just once.
function builder(){
  const p=[],st=[],color=[],skin=[],opened=[],ix=[]
  const tint=new T.Color()
  function v(x,y,z,c,part,u,w,joint,weight=0,bone2=0,ox=x,oy=y,oz=z,flex=0){
    const i=p.length/3
    p.push(x,y,z);st.push(u,w);tint.set(c)
    color.push(tint.r,tint.g,tint.b);skin.push(joint,bone2,weight,part)
    opened.push(ox,oy,oz,flex)
    return i
  }
  function tri(a,b,c){ix.push(a,b,c)}
  function quad(a,b,c,d){ix.push(a,b,c,c,d,a)}
  function finish(){
    const g=new T.BufferGeometry()
    const attrib=(name,a,n)=>g.setAttribute(name,new T.Float32BufferAttribute(a,n))
    attrib('position',p,3);attrib('color',color,3);attrib('uv',st,2)
    attrib('poseKey',skin,4);attrib('opened',opened,4)
    g.setIndex(ix)
    const rest=g.getAttribute('position')
    const alt=Float32Array.from(p,(_,i)=>opened[i+(i/3|0)])
    attrib('position',alt,3);g.computeVertexNormals()
    g.setAttribute('openNormal',g.getAttribute('normal'))
    g.deleteAttribute('normal')
    g.setAttribute('position',rest);g.computeVertexNormals()
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.116,0),.40)
    return g
  }
  return {v,tri,quad,finish}
}

// Horizontal sections through rump, breast, throat, occiput and cere.
// Height, half-width, station of greatest girth, rear and front limits.
const contours=[
  [49,3,-4,-8,0],[51,15,-4,-31,16],[57,26,-6,-53,34],
  [65,33,-10,-92,49],[73,38,-10,-115,58],[83,42,-9,-115,65],
  [98,47,0,-96,77],[114,49,6,-79,84],[128,48.6,12,-62,86],
  [141,46.5,19,-44,84],[151,43,27,-28,82],[162,38,36,-9,79],
  [174,32,44,9,78],[181,29,48,15,81],[188,28.5,52,20,86],
  [197,28.9,53,22,90],[205,27.3,53.5,23,86.6],[213,24.6,53.6,25,83],
  [220,20.6,54,29,78],[225,15,54,36,71],[228,8,54,44,64],[229,1,54,53,55]
]
function sample(y,t,inflate=0){
  let j=1
  while(j<contours.length-1&&contours[j][0]<y)j++
  const a=contours[j-1],b=contours[j],f=(y-a[0])/(b[0]-a[0])
  const w=a[1]+f*(b[1]-a[1]),cz=a[2]+f*(b[2]-a[2])
  const c=cos(t),s=sin(t),k=c>0?4:3
  const depth=Math.abs(a[k]+f*(b[k]-a[k])-cz)
  return [(w+inflate)*s,y,cz+(depth+inflate)*c]
}
const tones=[
  [49,0x39373a],[66,0x716f72],[89,0x81828a],[113,0x65646b],
  [131,0x50505c],[144,0x383444],[164,0x2a3340],[181,0x43444d],
  [194,0x555561],[202,0x484853],[229,0x717379]
]
function pigment(y,gain=1){
  let i=1
  while(i<tones.length-1&&y>tones[i][0])i++
  const [a,c]=tones[i-1],[b,d]=tones[i]
  return new T.Color(c).lerp(new T.Color(d),smoothstep(y,a,b)).multiplyScalar(gain)
}

function trunk(b,lod,rand){
  const fine=lod===2,n=fine?40:lod?16:7
  const slices=fine?contours.map(a=>a[0]):lod?[49,56,64,74,89,108,128,144,157,174,186,200,212,222,228]:
    [50,74,116,147,177,205,228]
  for(let j=0;j<slices.length;j++){
    const y=slices[j]
    for(let i=0;i<n;i++){
      const t=tau*i/n,p=sample(y,t),h=smoothstep(y,133,187)
      const v=b.v(...p,pigment(y,.9+.08*cos(t)),y>=131&&y<=181?2:y>=183?3:1,t*1.2,y*.053,0,h,1)
      if(i===n-1&&j>0){
        for(let q=0;q<n;q++){
          const a=v-q,c=q===0?v-n+1:a+1
          b.quad(a-n,c-n,c,a)
        }
      }
    }
  }
  if(!lod)return
  // Lay overlapping, curved vanes on the chest, gorget and cheeks.
  // Shorter neck feathers have a somewhat ragged, raised trailing edge.
  const rows=fine?18:6
  for(let j=0;j<rows;j++){
    const y=65+j*(163/(rows-1)),neck=y>127&&y<185,head=y>=185
    const n=fine?(neck?24:head?22:20):9
    for(let i=0;i<n;i++){
      const t=(i+(j%2)*.5+rand()*.35)*tau/n
      if(y<145&&cos(t)<-.2)continue
      if(head&&y>192&&Math.abs(cos(t)-.34)<.45&&y<219)continue
      const span=tau/n*(.6+rand()*.25)
      const length=(fine?neck?17:head?11:19:30)*(.75+.52*rand())
      const height=y+rand()*3
      const gain=.87+.32*rand()
      const lean=(rand()-.5)*.17+(sin(t)*.125)
      const vane=neck?2:head?3:1
      const rows=fine?3:2
      const fan=fine?4:2
      for(let r=0;r<=rows;r++)for(let q=0;q<=fan;q++){
        const u=q/fan,v=r/rows,w=u*2-1
        const z=height-v*length+v*v*w*w*(length*.12)+(r===rows?rand()*2.62:0)
        const h=min(228,max(51,z))
        const angle=t+w*span*(.75+.25*sin(v*PI))+lean*v
        const offset=(-.41+v*(neck?3.2:head?1.9:2.61))*(1-.59*w*w)
        const p=sample(h,angle,offset)
        const a=b.v(...p,pigment(h,gain*(.78+.31*v-.087*w*w)),vane,u,v,0,smoothstep(h,133,187),1)
        if(r&&q)b.quad(a-fan-2,a-1,a,a-fan-1)
      }
    }
  }
}

function head(b,lod,rand){
  const fine=lod===2,n=fine?22:lod?8:3
  const eyeZ=63,eyeY=205
  // Rings are oriented to the lateral orbit, with a slight forward cant.
  for(const side of [-1,1]){
    const rings=fine?[
      [6.61,25.48,0x413b3a],[5.88,26.82,0x956a5d],[5.23,27.15,0xc78968],
      [4.73,26.91,0x5e3933],[4.44,27.17,0x17151c],[4.05,27.68,0x7d311b],
      [3.65,28.13,0xe26328],[2.66,28.68,0xff9e32],[2.17,28.92,0x863321],
      [2.01,29.02,0x150f16],[1.48,29.19,0x090a11],[.04,29.31,0x090b12]
    ]:lod?[[6.4,25.5,0x532f28],[4.68,27.29,0x241617],[4.19,27.79,0xef6028],[2.62,28.74,0xff9633],[2.26,28.85,0x080912],[0,29.18,0x080818]]:
      [[5.6,26,0xff6e20],[2.87,28.8,0x281115],[0,29,0x000008]]
    for(let r=0;r<rings.length;r++)for(let i=0;i<n;i++){
      const [rad,x,c]=rings[r],a=i*tau/n
      const z=cos(a)*rad
      const v=b.v(side*(x-z*.31),eyeY+sin(a)*rad,eyeZ+z,
        new T.Color(c).multiplyScalar(.8+.4*rand()),r<(fine?4:1)?10:6,0,0,4)
      if(r&&i===n-1)for(let q=0;q<n;q++){
        const j=v-q,k=q===0?v-n+1:j+1
        if(side<0)b.quad(j-n,k-n,k,j)
        else b.quad(j,k,k-n,j-n)
      }
    }
  }
  // Split dark keratin mandibles with a hooked culmen, chalky cere and
  // a recessed nostril on each side. Sections are z, y, width and height.
  function bill(rows,joint,part){
    const m=fine?22:lod?7:3
    if(!lod)rows=[rows[0],rows[rows.length-2],rows[rows.length-1]]
    for(let j=0;j<rows.length;j++){
      const [z,y,w,h,tone]=rows[j]
      for(let i=0;i<m;i++){
        const a=i*tau/m,wear=fine&&part===10?rand()*.35:0
        const v=b.v((w+wear)*sin(a),y+(h+wear)*cos(a),z,
          new T.Color(tone).multiplyScalar(.94+.14*cos(a)+.12*rand()),part,i/m,j/rows.length,joint)
        if(j&&i===m-1)for(let q=0;q<m;q++){
          const k=v-q,u=q===0?v-m+1:k+1
          b.quad(k-m,k,u,u-m)
        }
      }
    }
  }
  bill([[78,194,10,5,0x63504c],[93,191,7.7,4.4,0x433634],[101,188,6.1,4.3,0x393337],
    [110,183,4.2,3.3,0x30313a],[114,180,2.8,2.8,0x555158],[117,175,.38,.44,0x2b2424]],1,7)
  bill([[78,186.6,9,3.1,0x473738],[94,184.24,6.7,2.81,0x261f23],[109,179.18,2.8,1.87,0x504448],[114,176,.53,.3,0x2e272b]],2,7)
  if(!lod)return
  bill([[79,197,9.1,4.1,0x83665b],[85,197.42,9.48,5.74,0xc6ac96],[90,196.68,9.26,5.55,0xf9dfc5],
    [95,195,8.04,4.32,0xeed8c8],[100,192.33,5.93,2.57,0xf4e0cc],[102,191.46,4.26,1.16,0x9d8471]],1,10)
  for(const side of [-1,1]){
    const a=b.v(8.95*side,194.4,92,0x261b17,7,.5,.5,1)
    for(let j=0;j<=n;j++){
      const angle=j*tau/n
      const v=b.v(side*(8.92-cos(angle)*.78),194.4-cos(angle)*1.03+sin(angle)*.84,92+cos(angle)*2.5,0x8e7464,7,0,0,1)
      if(j)b.tri(a,v-1,v)
    }
  }
}

function tail(b,lod){
  const count=lod===2?12:lod?7:4,cols=lod===2?4:lod?2:1,rows=lod===2?6:lod?3:1
  for(let i=0;i<count;i++){
    const s=(i/(count-1))*2-1,r=Math.abs(s)
    for(let j=0;j<=rows;j++)for(let q=0;q<=cols;q++){
      const u=q/cols,v=j/rows,w=u*2-1
      const x=s*(13+v*20)+w*(8+v*2.1)
      const y=84-52*v+3.3*v*v-r*6.6-w*w*.83+8*sin(v*PI)+v*1.75*cos(3.1*i)
      const z=-70-139*v+13*r*v+w*w*v*5.9+v*4.3*sin(12.91*i+1.3)
      const c=v>.81&&v<.99?0x272732:v>=.99?0x4d4c52:j===0?0x33343a:0x535460
      const a=b.v(x,y,z,c,5,u,v,3,0,0,x+s*42*v,y+r*9*v,z+r*18*v)
      if(q&&j)b.quad(a-cols-2,a-cols-1,a,a-1)
    }
  }
}

export function pigeonModel(level){
  const b=builder()
  let seed=74192833
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  trunk(b,level,random)
  head(b,level,random)
  tail(b,level)
  wings(b,level)
  feet(b,level)
  return b.finish()
}
