import * as T from 'three'

// Seats sit between lamp sockets, clear of both brick banks. On a pair
// of cables the birds occupy the upper lead so their wings can open.
const seats=[[4,5,6],[3,4,5,6],[9,10,11],[],[6,7],[7,8,9],[9,10]]
const sides=6

// Match the existing lamp and cable vertex deformation in docks.js.
// The undisplaced coordinates belong to the middle of the gripping toes.
function windAt(node,t,wind){
  const x=node.x,z=node.z
  const weight=Math.max(0,1-(x/9.85)**2)
  node.wz=Math.sin(t*1.26+z*.54+x*.137)*weight*(.025+wind*.08)
  node.wy=Math.cos(t*1.19+z*.27)*weight*.012
}

export function pigeonWires(k,wire,filament,shell){
  const spans=[],perches=[],occupied=[],nodes=[],lamps=[],buffers=[]
  let crossing=-1,halos=null,linked=false
  function strand(a,b,dip,bulbs){
    const span={a,b,dip,bulbs,perches:[]}
    spans.push(span)
    if(a[0]>-7||b[0]<7)return span
    if(bulbs)crossing++
    if((bulbs&&crossing!==2)||!seats[crossing]?.length)return span
    const sockets=bulbs||spans[spans.length-2].bulbs
    const dx=b[0]-a[0],dz=b[2]-a[2],yaw=Math.atan2(-dz,dx)
    const n=(sockets+1)*4,radius=bulbs?.014:.011,L=Math.hypot(dx,dz)
    span.nodes=[];span.radius=radius;span.step=L/n
    for(const [i,index] of seats[crossing].entries()){
      const u=(index+.5)/(sockets+1),sign=(crossing+i)%3===0?-1:1
      const x=a[0]+u*dx,y=a[1]+(b[1]-a[1])*u-4*dip*u*(1-u)+radius,z=a[2]+u*dz
      const p={x,y,z,yaw:yaw+(sign<0?Math.PI:0),kind:'wire',sign,tilt:0,
        group:'strand-'+crossing,span,u,load:0,baseX:x,baseY:y,baseZ:z,
        index:index*4+2,drop:0,velocity:0}
      perches.push(p);span.perches.push(p)
    }
    // Insert actual cross sections at every foot contact and socket.
    // Keep the existing merged cable draw. Its otherwise unused UV tag
    // lets the simulation find each ring after material batching.
    const pos=[],uv=[],indices=[]
    for(let i=0;i<=n;i++){
      const u=i/n,x=a[0]+u*dx,y=a[1]+(b[1]-a[1])*u-4*dip*u*(1-u),z=a[2]+u*dz
      const node={x,y,z,dy:0,wy:0,wz:0,bindings:[],
        // Deflection of a tensioned cable under a moving point load.
        // Approximately 350 g at 570 N, with both endpoints pinned.
        weights:span.perches.map(p=>.006*L*Math.min(p.u,u)*(1-Math.max(p.u,u)))}
      const id=nodes.length
      span.nodes.push(node);nodes.push(node)
      if(bulbs&&i%4===0&&i>0&&i<n)lamps.push(node)
      for(let j=0;j<sides;j++){
        const theta=j*Math.PI*2/sides,r=radius*Math.sin(theta)
        pos.push(x-r*dz/L,y+radius*Math.cos(theta),z+r*dx/L)
        uv.push(id,-1)
        const m=i*sides+j,next=i*sides+(j+1)%sides
        if(i<n)indices.push(m,next,m+sides,next,next+sides,m+sides)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    k.mesh(g,0,0,0,0x221e1a,wire)
    occupied.push(span)
    return span
  }

  // A socket, its glass, emissive core, halo and nearby point light move as
  // one assembly. Include the unlit sockets on the line with broken bulbs.
  function fixture(span,i,light){
    const node=span.nodes[i*4]
    node.halo=k.halos.length-6
    node.cy=k.halos[node.halo+1]
    node.light=light
  }
  function bind(){
    if(!k.scene.getObjectByProperty('material',wire))return
    k.scene.traverse(obj=>{
      if(obj.material!==wire&&obj.material!==filament&&obj.material!==shell)return
      const {position,uv}=obj.geometry.attributes
      const b={position,dirty:false}
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
        let node=null
        if(obj.material===wire&&uv.getY(i)===-1)node=nodes[uv.getX(i)]
        // The kit shares a unit cylinder and sphere for all fittings.
        // Only the sockets on the selected strand occupy these bounds.
        else for(const lamp of lamps){
          if(Math.abs(x-lamp.x)<.07&&Math.abs(z-lamp.z)<.07&&y<lamp.y+.01&&y>lamp.y-.24){
            node=lamp;break
          }
        }
        if(node)node.bindings.push({b,i,y})
      }
      position.setUsage(T.DynamicDrawUsage)
      buffers.push(b)
    })
    halos=k.scene.getObjectByName('Lamp scatter')?.geometry.attributes.position.data
    linked=true
    for(const span of occupied)span.dirty=true
  }
  function update(dt,t,wind){
    if(!linked)bind()
    // Closed-form underdamped response. A landing dips the cable, a
    // launch leaves it ringing. A static load costs no further uploads.
    const seconds=Math.min(.25,Math.max(0,dt)),rate=12,damping=5
    const decay=Math.exp(-seconds*damping)
    const c=decay*Math.cos(rate*seconds),s=decay*Math.sin(rate*seconds)/rate
    let haloChange=false
    for(const span of occupied){
      const {perches:birds,nodes:ring}=span
      for(const p of birds){
        const goal=Math.max(0,Math.min(1.35,p.load)),d=p.drop-goal,v=p.velocity
        if(seconds>0&&(d||v)){
          if(Math.abs(d)+Math.abs(v)*.08<.001){p.drop=goal;p.velocity=0}
          else{
            p.drop=goal+c*d+s*(v+damping*d)
            p.velocity=c*v-s*(damping*v+(rate*rate+damping*damping)*d)
          }
          span.dirty=true
        }
      }
      if(span.dirty)for(const node of ring){
        let offset=0
        for(let i=0;i<birds.length;i++)offset-=birds[i].drop*node.weights[i]
        node.dy=offset
        for(const slot of node.bindings){
          slot.b.position.setY(slot.i,slot.y+offset)
          slot.b.dirty=true
        }
        if(node.halo!=null){
          k.halos[node.halo+1]=node.cy+offset
          if(halos){halos.array[node.halo+1]=node.cy+offset;haloChange=true}
        }
      }
      span.dirty=false
      for(const p of birds){
        const mid=ring[p.index],left=ring[p.index-1],right=ring[p.index+1]
        windAt(mid,t,wind);windAt(left,t,wind);windAt(right,t,wind)
        p.y=p.baseY+mid.dy+mid.wy
        p.z=p.baseZ+mid.wz
        p.tilt=p.sign*Math.atan2(right.y+right.dy+right.wy-left.y-left.dy-left.wy,2*span.step)
      }
    }
    for(const node of lamps)if(node.light){
      windAt(node,t,wind)
      node.light.pos.set(node.x,node.cy+node.dy+node.wy,node.z+node.wz)
    }
    if(haloChange)halos.needsUpdate=true
    for(const b of buffers)if(b.dirty){b.position.needsUpdate=true;b.dirty=false}
  }
  return {perches,spans,strand,fixture,update}
}
