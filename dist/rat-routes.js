import {field} from './rat-field.js'

// 5 cm cells. The upper nibble is a conservative Chebyshev distance to
// solid objects and deck edges. The remainder stores footing and cover.
const {abs,floor,min,max,sin,cos,hypot}=Math
const W=960,H=2320
let cells
function unpack(){
  const bytes=atob(field)
  let ptr=0,i=0
  function uint(){
    let v=0,shift=0,c
    do{c=bytes.charCodeAt(ptr++);v|=(c&127)<<shift;shift+=7}while(c&128)
    return v
  }
  cells=new Uint8Array(W*H)
  while(ptr<bytes.length){
    const start=i+uint(),length=uint()
    while(i<start){cells[i]=cells[i-W]||0;i++}
    cells.fill(bytes.charCodeAt(ptr++),i,i+length);i+=length
  }
  while(i<cells.length){cells[i]=cells[i-W];i++}
}
function tile(x,z){
  return abs(x)<24&&z>=-102&&z<14?cells[floor((z+102)*20)*W+floor((x+24)*20)]:0
}
const surfaces=['wood','tile','metal','concrete']
const material=(x,z)=>surfaces[tile(x,z)&3]
function cover(x,z){
  const p=tile(x,z)
  if(!p)return 0
  return p&8?1:p&4?.88:p>>4<10?.36:.09
}
const hide=(x,z)=>!!(tile(x,z)&12)
function canStand(x,z){
  if(!tile(x,z))return false
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
    if(tile(x+.07*i,z+.07*j)&8)return false
  return true
}

export function ratRoutes(k){
  if(!cells)unpack()
  // Door leaves rotate about their actual hinges, independently of the
  // baked static scene. Never route through the wood or the bottom rail.
  const doors=(k.doors||[]).map(d=>({d,x:d.root.position.x,z:d.root.position.z,u:0,v:0}))
  function update(){
    for(const a of doors){
      const rot=a.d.root.rotation.y
      a.u=cos(rot);a.v=-sin(rot)
    }
  }
  update()
  function clear(x,z,r=.10){
    if((tile(x,z)>>4)<=r*20)return false
    for(let j=0;j<doors.length;j++){
      const a=doors[j],dx=x-a.x,dz=z-a.z
      if(abs(dx)>2.2||abs(dz)>2.2)continue
      const t=max(0,min(a.d.w,dx*a.u+dz*a.v))
      if((dx-t*a.u)**2+(dz-t*a.v)**2<(r+.048)**2)return false
    }
    return true
  }
  function line(x,z,tx,tz,r=.10){
    const dx=tx-x,dz=tz-z,n=max(1,Math.ceil(hypot(dx,dz)*32))
    for(let i=0;i<=n;i++)if(!clear(x+dx*i/n,z+dz*i/n,r))return false
    return true
  }
  function search(out,x,z,r,range){
    if(clear(x,z,r)){out.x=x;out.z=z;return true}
    // A moving panel cuts through the 5 cm field continuously. Project
    // to its capsule first so a shallow overlap moves the body only by
    // the penetration depth. A solid corner may still require a search.
    for(const a of doors){
      const dx=x-a.x,dz=z-a.z
      if(abs(dx)>2.2||abs(dz)>2.2)continue
      const t=max(0,min(a.d.w,dx*a.u+dz*a.v))
      const u=dx-t*a.u,v=dz-t*a.v,depth=hypot(u,v)
      const travel=r+.0481-depth
      if(travel<=0||travel>range||depth<1e-6)continue
      const nx=x+travel*u/depth,nz=z+travel*v/depth
      if(clear(nx,nz,r)){out.x=nx;out.z=nz;return true}
    }
    let best=range*range+1e-9,found=false
    const x0=(floor(x*20)+.5)/20,z0=(floor(z*20)+.5)/20
    for(let n=0;n<=Math.ceil(range*20)&&n*.05-.036<=Math.sqrt(best);n++){
      for(let i=-n;i<=n;i++){
        for(let j=-n;j<=n;j+=abs(i)===n?1:2*n){
          const u=x0+i*.05,v=z0+j*.05,d=(u-x)**2+(v-z)**2
          if(d<best&&clear(u,v,r)){best=d;found=true;out.x=u;out.z=v}
        }
      }
    }
    return found
  }
  function nearest(x,z,r=.10,range=2){
    const out={x,z}
    return search(out,x,z,r,range)?out:null
  }
  function project(point,r=.012){
    search(point,point.x,point.z,r,.36)
    return point
  }
  // Reuse the original plank rise and seam samples. A rat's paw is
  // narrower than a player's shoe. Spread its load only over the seam.
  const profiles=k.deckProfiles||[]
  let last=null
  const on=(f,x,z)=>abs(x-f.x)<=f.dx&&abs(z-f.z)<=f.dz
  function height(x,z){
    if(material(x,z)==='metal')return 1.023
    if(abs(z+33)<.8&&abs(x)<7.6)return 1+.466*min(1,(7.6-abs(x))/3.8)
    if(!last||!on(last.base,x,z)){
      if(abs(x)>10&&abs(x)<20.99)return 1
      let match=null
      for(let j=0;j<profiles.length;j++)if(on(profiles[j].base,x,z)){match=profiles[j];break}
      if(!match)return 1
      last=match
    }
    const {base,seams,rise,axisX,step}=last
    const a=axisX?x-base.x:z-base.z
    let i=min(rise.length-1,max(0,floor(a/step+rise.length*.5)))
    if(i&&a<seams[i-1])i--
    else if(i+1<rise.length&&a>seams[i])i++
    const left=i?a-seams[i-1]:1,right=i+1<rise.length?seams[i]-a:1
    const d=min(left,right)
    let y=rise[i]
    if(d<.012)y+=(rise[left<right?i-1:i+1]-y)*(.5-d/.024)
    return base.y+y
  }
  // Local A* in a reusable 24 m square around the animal. A short
  // direct ray resolves most moves without touching the search buffer.
  const size=241,centre=(size*size-1)/2
  const parent=new Int32Array(size*size),heap=new Int32Array(size*size)
  const cost=new Float32Array(size*size),score=new Float32Array(size*size)
  const offsets=[1,-1,size,-size,size+1,size-1,1-size,-1-size]
  function path(x,z,tx,tz,r=.10,maxNodes=3200){
    if(!clear(tx,tz,r)||!clear(x,z,r))return null
    if(line(x,z,tx,tz,r))return [{x:tx,z:tz}]
    if(max(abs(x-tx),abs(z-tz))>11.8)return null
    const X=i=>x+(i%size-120)*.1,Z=i=>z+(floor(i/size)-120)*.1
    parent.fill(0)
    let length=1
    parent[centre]=-1;heap[1]=centre;score[centre]=cost[centre]=0
    for(let n=0;length&&n<maxNodes;n++){
      const p=heap[1],end=heap[length--]
      let a=1
      while(a*2<=length){
        let b=a*2
        if(b<length&&score[heap[b+1]]<score[heap[b]])b++
        if(score[end]<=score[heap[b]])break
        heap[a]=heap[b];a=b
      }
      heap[a]=end
      const u=X(p),v=Z(p)
      if((tx-u)**2+(tz-v)**2<.04&&line(u,v,tx,tz,r)){
        let at=p
        const result=[{x:tx,z:tz}]
        while(at!==centre){
          const dest=result[result.length-1],from=parent[at]
          if(!line(X(from),Z(from),dest.x,dest.z,r))result.push({x:X(at),z:Z(at)})
          at=from
        }
        return result.reverse()
      }
      if(abs(p%size-120)>=120||abs(floor(p/size)-120)>=120)continue
      for(let j=0;j<8;j++){
        const next=p+offsets[j]
        if(parent[next])continue
        const xx=X(next),zz=Z(next)
        if(!clear(xx,zz,r)||!line(u,v,xx,zz,r))continue
        parent[next]=p
        cost[next]=cost[p]+(j<4?.10:.14142)*(1.08-.08*cover(xx,zz))
        const q=score[next]=cost[next]+hypot(tx-xx,tz-zz)
        let child=++length
        while(child>1&&score[heap[child>>1]]>q){
          heap[child]=heap[child>>1];child>>=1
        }
        heap[child]=next
      }
    }
    return null
  }
  const starts=[[-4.94,1.32,1.8],[-9.38,-2.7,3.4],[-11.71,-4.29,1.46],
    [-14.95,-8.31,-.41],[14.01,-56.83,2.61],[12.56,-53.75,1.43],
    [8.15,-4.76,3.29],[13.42,-18.26,.76],[-8.34,-21.63,2.2],
    [-9.47,-32.88,-.52],[8.61,-30.42,1.4],[-12.94,-17.16,-.9],
    [9.49,-58.62,-2.4],[-21.54,-15.27,-.81],[8.32,-69,1.69]
  ].map(([x,z,yaw])=>({...nearest(x,z,.16),yaw}))
  return {starts,update,clear,walk:clear,line,nearest,path,project,height,material,cover,hide,canStand}
}
