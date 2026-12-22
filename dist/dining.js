// All portions live in one kitchen sheet and one printed-stock sheet.
// The hand is the origin. Coordinates below are millimetres. +Y is
// the long axis of the grip, +Z is the front of a label.
import * as T from 'three'
import {empties} from './empties.js'
import {foodMaterial} from './food.js'
import {stockMaterial} from './goods.js'

const {sin,cos,PI,pow,abs,max,min}=Math,TAU=2*PI
const {smoothstep,lerp,clamp}=T.MathUtils
const rows=[0,384,704,928,1104,1312,1536,1632,1880,1944,2048]
const white=0xffffff
const sheet=4,foil=5,pet=6,steel=7
const grains=['cheese','crust','pepperoni','sauce','pastry','crumb','roll','cocoa',
  'lettuce','slice','ham','tomato','coffee','orange','rice','herbs']
const power=(x,e)=>Math.sign(x)*pow(abs(x),e)

// Addresses, surface normals and ranges are baked once. A portion change
// selects an existing index interval, even on the first bite.
function plate(material,name){
  material.vertexColors=true
  const p=[],uv=[],rgb=[],tri=[],color=new T.Color()
  function grid(tile,n,m,point,tint=white){
    const food=typeof tile==='string',t=food?grains.indexOf(tile):tile[0]
    let ox,oy,sx,sy
    if(food){
      ox=t%4*.25+.009765625;oy=(3-(t>>2))*.25+.009765625
      sx=sy=.23046875
    }else{
      ox=(256*tile[1]+4)/2048;oy=1-(rows[t+1]-4)/2048
      sx=248/2048;sy=(rows[t+1]-rows[t]-8)/2048
    }
    color.set(tint)
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m
      const [x,y,z,a=1,s=u,b=v]=point(u,v,i,j)
      p.push(x*.001,y*.001,z*.001)
      uv.push(ox+sx*clamp(s,0,1),oy+sy*clamp(b,0,1))
      rgb.push(color.r*a,color.g*a,color.b*a)
      if(i&&j){
        const d=p.length/3-1
        tri.push(d-n-2,d-n-1,d,d,d-1,d-n-2)
      }
    }
  }
  function section(draw){
    const start=tri.length,first=p.length/3
    draw()
    return {start,count:tri.length-start,first,end:p.length/3}
  }
  function lathe(tile,profile,tint=white,n=24){
    grid(tile,n,profile.length-1,(u,v,i,j)=>{
      const [y,r,d=r,shade=1,x=0,z=0]=profile[j]
      const t=(u-.5)*TAU
      return [x+r*sin(t),y,z+d*cos(t),shade]
    },tint)
  }
  function disc(tile,y,r,tint=white,x=0,z=0,d=r){
    grid(tile,24,1,(u,v)=>{
      const a=(u-.5)*TAU,b=(1-v)*sin(a),c=(1-v)*cos(a)
      return [x+r*b,y,z+d*c,v?.94:.76,.5+b*.5,.5-c*.5]
    },tint)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Uint8BufferAttribute(rgb.map(x=>min(255,x*255)),3,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(tri)
    g.computeVertexNormals();g.computeBoundingSphere()
    const m=new T.Mesh(g,material)
    m.layers.set(1);m.name=name;m.receiveShadow=true;m.visible=false
    return m
  }
  return {grid,lathe,disc,section,finish}
}

function servings(k,recipes){
  const {grid,section,lathe,finish}=plate(foodMaterial(k),'Serving • bite surfaces')
  function bake(key,r,y,draw){
    const meal=recipes[key]={r:r*.001,top:y*.001,food:[]}
    for(let i=0;i<2;i++)meal.food.push(section(()=>draw(i)))
  }
  // Wedge with a soft folded centre, blistered lip and cupped salami.
  // Keep the near end fixed at the grip as the tip is eaten.
  bake('pizza',21,149,cut=>{
    const tip=x=>cut?92+10*x*x+1.4*sin(20*x)+1.2*cos(9*x):149
    const w=y=>56*(1-y/154)
    const h=(x,y)=>6+8*(x/70)**2+.88*sin(.27*x+y*.056)+1.6*cos(y*.144)
    for(let face of [1,-1])grid(face===1?'cheese':'crumb',22,10,(u,v)=>{
      const a=(2*u-1)*face,y=lerp(-6,tip(a),v),x=a*w(y)
      return [x,y,h(x,y)+(face<0?-11:0),face<0?.59:.99,.5+x/120,y/155]
    })
    for(const side of [-1,1])grid('crumb',2,12,(u,v)=>{
      const y=lerp(-6,tip(side),v),x=side*w(y)
      return [x,y,h(x,y)-11*(side>0?u:1-u),.72]
    })
    grid('crumb',22,1,(u,v)=>{
      const a=2*u-1,y=tip(a),x=a*w(y)
      return [x,y,h(x,y)-v*11,.91,u,.44+v*.15]
    })
    grid('crust',26,11,(u,v)=>{
      const t=TAU*v,x=119*(u-.5),r=14.5+1.2*sin(14*u+t)+abs(x)*.038
      return [x,-17+cos(t)*r,sin(-t)*r+2,1-.31*(v>.45&&v<.9),u,.18+.6*v]
    },0xffd291)
    for(const [cx,cy,r] of [[-21,18,16],[17,34,15],[-7,69,14],[1,106,10]]){
      if(cut&&cy>90)continue
      grid('pepperoni',17,3,(u,v)=>{
        const a=TAU*u,rho=v===0?1:(1-v)*1.32,dx=rho*cos(a),dy=rho*sin(a)
        const x=cx+dx*r,y=cy+dy*r
        return [x,y,h(x,y)+(v===0?-1:2+rho*rho*(2+sin(3*a))),v===0?.53:1,.5+.49*dx,.5+.49*dy]
      })
    }
  })
  // Each filling has a folded edge and its own irregular bite profile.
  function loaf(kind,cut,w,h,d,tile,expo=1){
    const sandwich=kind==='sandwich',pastry=kind==='pastry'
    const n=24
    function rise(t){
      const dx=sin(t)
      return cut?h*.52+dx*dx*10+2*sin(t*13)+1.7*cos(t*6):h
    }
    function fold(t,v){
      return pastry?1+.112*sin(57*v+3*cos(t))+.073*sin(28*v+t):1+.021*cos(t*5+v*4)
    }
    function sample(t,v){
      const y=lerp(-43,rise(t),v)
      const edge=min(smoothstep(v,0,.137),cut?1:1-smoothstep(v,.83,1))
      const neck=pastry?.41+.6*sin(v*PI*(cut?.676:1)):1
      const bulge=fold(t,v)*neck*(.68+.32*edge)
      const x=w*power(sin(t),expo)*bulge+(pastry?16*cos(v*TAU*(cut?.676:1)):0)
      const z=d*power(cos(t),expo)*bulge
      return [x,y,z,.68+.32*edge]
    }
    if(sandwich){
      for(const [tile,depth,y,tint] of [['roll',9,18,white],['lettuce',4,7,white],
        ['ham',5,0,white],['slice',3,-6,white],['crumb',9,-16,0xeeb269]]){
        grid(tile,n,12,(u,v)=>{
          const t=TAU*(u-.5),p=sample(t,v)
          const loose=tile==='lettuce'||tile==='ham'
          if(loose){p[0]*=1.06+.068*sin(t*9+v*32);p[3]*=.76}
          p[2]=y+depth*power(cos(t),.51)+1.31*sin(v*26+t*3)
          return p
        },tint)
        for(let side of [0,1])grid(cut&&side&&tile==='roll'?'crumb':tile,n,1,(u,v)=>{
          const t=TAU*u*(side?1:-1),[x,h]=sample(t,side)
          return [x*(1-v),h,y+depth*power(cos(t),.51)*(1-v)+1.31*sin(side*26+t*3)*(1-v),.79]
        })
      }
    }else{
      grid(tile,n,pastry?32:14,(u,v)=>sample(TAU*(u-.5),v))
      for(const side of [0,1])grid(cut&&side?'crumb':tile,n,3,(u,v)=>{
        const t=TAU*u*(side?1:-1),[x,y,z]=sample(t,side)
        return [x*(1-v),lerp(y,side?h*(cut?.54:1)+3:-45,v),z*(1-v),.92,.5+(1-v)*.5*sin(t),.5-(1-v)*.5*cos(t)]
      },kind==='cake'?0xcc9664:white)
    }
  }
  bake('sandwich',32,103,cut=>loaf('sandwich',cut,38,103,26,'roll',.49))
  bake('bread',29,121,cut=>loaf('bread',cut,32,121,28,'roll'))
  bake('pastry',30,114,cut=>loaf('pastry',cut,35,114,28,'pastry'))
  bake('cake',28,80,cut=>loaf('cake',cut,28,80,22,'cocoa',.36))
  for(const [type,tile,w,h,tint] of [['apple','tomato',39,47,0xffcbac],
    ['tomato','tomato',36,38,white],['orange','orange',39,44,white],
    ['vegetable','lettuce',29,86,0xc4e582],['banana','crumb',22,114,0xffff9a]]){
    bake(type,w,h,cut=>{
      const long=type==='banana'||type==='vegetable'
      const shoulder=type==='apple'||type==='tomato'
      function edge(a,v){
        const b=lerp(-1.57,cut?.479+.134*cos(a*4)+.052*sin(a*13):1.57,v)
        const ridge=1+(shoulder?.044:.012)*sin(a*5+v*.55)
        const r=w*power(cos(b),long?.51:.8)*ridge
        const y=(long?.62*h:h)*sin(b)+(long?.38*h:0)
        const x=long?.003*y*y:0
        const crown=shoulder?11*pow(sin(b),9):0
        return [x+r*sin(a),y-crown,r*cos(a),.96+.035*cos(a*9+v*4)]
      }
      grid(tile,24,14,(u,v)=>edge((u-.5)*TAU,v),tint)
      if(cut)grid(type==='tomato'?'slice':'crumb',24,5,(u,v)=>{
        const a=TAU*u,[x,y,z]=edge(a,1)
        return [(1-v)*x,lerp(y,long?h*.61:11,v)-3*sin(v*PI),(1-v)*z,1-.31*v,.5+.5*sin(a)*(1-v),.5+.5*cos(a)*(1-v)]
      },type==='orange'?0xffb344:white)
      else if(shoulder){
        lathe('crust',[[h-11,2],[h-3,2,2,1,-2],[h+3,1,1,1,-5]],0x5b3e1c,7)
        grid('herbs',6,3,(u,v)=>[-3+25*u,h-4+6*u+3*sin(v*PI),sin(u*PI)*(7-14*v)])
      }
    })
  }
  // Vanish the remaining volume of the hot meal below the utensil.
  for(const [name,key,tint] of [['meal','rice',0xf9cf95],['tin','sauce',0xee905a],
    ['coffee','crumb',0x9c5334],['snack','crust',0xffd168],['cereal','roll',0xfed974]]){
    const soup=name==='meal',coffee=name==='coffee'
    const r=soup?54:coffee?37:name==='snack'?28:name==='cereal'?29:39
    const y=soup?25:coffee?49:name==='snack'?63:name==='cereal'?78:49
    const food=recipes[name].food=[]
    for(let i=0;i<2;i++)food.push(section(()=>{
      grid(key,coffee?36:26,coffee?13:7,(u,v)=>{
        const a=TAU*u,rho=1-v,dx=sin(a)*rho,dz=cos(a)*rho
        const level=y-i*(coffee?36:21)
        if(coffee){
          // Crema against the meniscus. The centre stays dark and still.
          const foam=.8+.16*sin(a*11)+.1*sin(a*31)
          const ring=v===0?foam:v<.1?.21*foam:.085+.02*sin(4*a+13*v)
          const width=r-i*2
          return [dx*width,level+1.42*pow(rho,13),dz*width,ring,.33+.085*dx,.4+.085*dz]
        }
        const height=sin(8*a)*v*(1-v)*9+sin(33*v)*2
        return [dx*(r-i*(soup?18:0)),level+height,dz*(r-i*(soup?18:0)),.57+.43*v,.5+dx*.5,.5-dz*.5]
      },tint)
      if(soup)lathe('herbs',[[y-i*21-1,9,6,1,-4,5],[y-i*21+3,5,3,1,0,4],[y-i*21+5,.3]],0xc1df7f,12)
    }))
  }
  recipes.jar.food=recipes.tin.food
  recipes.candy.food=[0,1].map(i=>section(()=>loaf('candy',i,18,81,10,'cocoa',.31)))
  return finish()
}

function containers(k,m){
  const stock=stockMaterial(k)
  const {section,grid,lathe,disc,finish}=plate(stock,'Provision • vessel')
  const steelwork=[9,steel],glass=[9,pet],paper=[9,sheet]
  function vessel(name,r,top,lid,build,spoon=false){
    const item=m[name]={r:r*.001,top:top*.001,lid,spoon,drink:!spoon}
    item.shell=section(()=>build(item))
  }
  function barrel(item,row,y0,y1,r,back){
    item.panel=section(()=>grid([row,0],16,1,(u,v)=>{
      const a=(u-.5)*PI
      return [r*sin(a),lerp(y0,y1,v),r*cos(a),.91+.09*v]
    }))
    grid([7,back],16,1,(u,v)=>{
      const a=(u+.5)*PI
      return [r*sin(a),lerp(y0,y1,v),r*cos(a),.88]
    })
  }
  vessel('water',39,115,'cap',item=>{
    // Bands are pitched along the shoulders and heels to allow a liquid
    // boundary to move under gravity when the player lifts the bottle.
    item.bottom=section(()=>lathe(glass,[[-95,3],[-105,28],[-103,36],[-99,39],[-91,38],
      [-87,39],[-83,38],[-79,39],[-71,39],[-61,39],[-51,38],[-47,39]]))
    barrel(item,2,-47,51,39,2)
    item.neck=section(()=>lathe(glass,[[51,39],[57,39],[63,38],[69,36],[75,32],[81,27],
      [86,22],[90,17],[94,15],[98,15],[102,15],[107,16],[111,15],[115,15]]))
    lathe(glass,[[100,15],[101,18],[103,18],[104,15],[108,16],[111,17],[115,17],[116,13],[103,12,12,.42]])
    disc(glass,103,12,0x25363e)
  })
  vessel('soda',33,66,'pull',item=>{
    lathe(steelwork,[[-62,1],[-65,25],[-66,26],[-66,28],[-63,28],[-58,32],[-55,33]])
    barrel(item,2,-55,54,33,2)
    lathe(steelwork,[[54,33],[57,32],[61,28],[64,28],[65,29],[66,29],[66,27],[64,26]])
    disc([9,2],64,26)
    disc(steelwork,64.4,10,0x2b2322,0,13,8)
    disc(steelwork,65,3)
  })
  vessel('tin',41,56,'seal',item=>{
    lathe(steelwork,[[-56,0],[-57,41],[-57,42],[-53,42],[-52,41]])
    barrel(item,3,-52,52,41,3)
    lathe(steelwork,[[52,41],[53,42],[57,42],[58,40],[57,39],[-54,39,39,.52]])
    disc(steelwork,-54,39,0x514530)
  },true)
  vessel('jar',43,64,'screw',item=>{
    lathe(glass,[[-66,1],[-68,35],[-66,42],[-61,43],[-46,43]],0xb7c3af)
    barrel(item,3,-46,42,43,3)
    lathe(glass,[[42,43],[47,43],[54,41],[57,39],[59,42],[61,42],[63,40],
      [64,40],[65,37],[52,37],[48,39],[-59,39,39,.48]],0xb7c3af)
    disc(glass,-59,39,0x624b26)
  },true)
  vessel('coffee',38,57,null,()=>{
    lathe(paper,[[-54,1],[-58,32],[-57,33],[-52,33],[52,40],[56,42],[58,40],
      [57,38],[-51,31,31,.6]],0xffffef)
    lathe([9,foil],[[-31,34.5],[26,38.8]],0x754332)
    for(const y of [-47,36,42])lathe([9,foil],[[y,37+.065*y],[y+3,37.2+.065*y]],0x174766)
    disc(paper,-51,31,0x713516)
  })
  vessel('meal',42,35,null,()=>{
    lathe([9,foil],[[-41,1],[-42,32],[-41,36],[-28,41],[2,44],[24,55],
      [29,57],[31,58],[34,58],[35,55],[31,54],[28,54],[-27,35,35,.49]],0x799ca1)
    lathe(steelwork,[[27,56.7],[29,59],[34,59],[35.1,55],[34,54]])
    disc(steelwork,-27,35,0x695844)
  },true)
  vessel('juice',41,109,'cap',item=>{
    // Folded paper spout, laminated sides, ridge seam at the top.
    const w=35
    for(const side of [1,-1]){
      const label=section(()=>grid(side===1?[5,0]:[7,4],8,2,(u,v)=>{
        const a=2*u-1
        return [w*side*a,lerp(-91,63,v),side*(w+1.1*(1-a*a)-13*abs(a)**7),.92+.08*v]
      }))
      if(side===1)item.panel=label
      grid(paper,4,1,(u,v)=>[side*w,lerp(-91,63,v),side*22*(1-2*u),.8])
      grid(paper,6,2,(u,v)=>{
        const a=2*u-1
        return [w*side*a,lerp(63,94,v),side*lerp(w+1.1*(1-a*a)-13*abs(a)**7,14,v)]
      })
      grid(paper,2,1,(u,v)=>[side*w,lerp(63,94,v),side*lerp(22,14,v)*(1-2*u)])
    }
    grid(paper,4,1,(u,v)=>[w*(2*u-1),94,14*(1-2*v)])
    grid(paper,4,1,(u,v)=>[w*(2*u-1),-91,22*(2*v-1)])
    lathe(steelwork,[[94,15],[99,15],[101,16],[104,16],[105,12],[95,11]])
    disc(steelwork,95,11,0x222520)
  })
  // The sealed ends peel away from the folded liner. The bag narrows
  // under the fingers and near the seam but stays broad above the grip.
  for(const key of ['candy','snack','cereal']){
    const bar=key==='candy',bag=key==='snack'
    const row=bar?6:bag?0:1
    vessel(key,bar?19:42,bar?32:bag?87:98,'tear',item=>{
      item.drink=!bar
      for(const side of [1,-1]){
        const span=section(()=>grid(side===1?[row,0]:[7,1],14,10,(u,v)=>{
          const x=2*u-1,r=bar?21:38+v*v*17
          const pleat=1.9*cos(20*u+10*v)
          const h=bar?lerp(-46,29,v):lerp(-81,bag?81:94,v)
          const z=(bar?12:32)*(1-abs(x)**5)*(.6+.4*sin(PI*v))
          const y=h+pleat*v*v
          return [side*x*r,y,side*z+.7*pleat,.94+pleat*.031,bar?v:u,bar?1-u:v]
        }))
        if(side===1)item.panel=span
      }
      disc(foilTile,bar?27:bag?56:72,bar?18:38,0x392019,0,0,bar?8:17)
    })
  }
  return finish()
}
const foilTile=[9,foil]
function closures(k){
  const {section,grid,lathe,disc,finish}=plate(stockMaterial(k),'Provision • closure')
  const ranges={}
  ranges.cap=section(()=>{
    lathe([9,3],[[-9,16],[-7,18],[6,18],[8,17],[9,16]],0x2c739b)
    disc([9,1],9,16,0x62a8c6)
    disc([9,1],-9,15,0x386086)
  })
  ranges.screw=section(()=>{
    lathe([9,3],[[-7,40],[-6,43],[4,43],[6,41],[7,40]],0x923725)
    disc([9,2],7,40,0xb54e30)
  })
  ranges.seal=section(()=>{
    lathe([9,steel],[[-1,39],[1,39]])
    disc([9,2],1,39)
  })
  ranges.pull=section(()=>{
    // Scored panel folds through the opening on the front while the
    // ring over the rivet pivots up on the back.
    disc([9,steel],0,10.6,0xcbbfb3,0,13,8.6)
    // Rolled torus with a real finger opening above the scored metal.
    grid([9,steel],22,7,(u,v)=>{
      const a=TAU*u,t=TAU*v,b=2.4*cos(t)
      return [(7+b)*sin(a),1.24*sin(t),(10+b)*cos(a)-8]
    })
  })
  ranges.tear=section(()=>{
    for(const d of [1,-1])grid([9,foil],16,4,(u,v)=>{
      const x=2*u-1
      return [d*55*x,lerp(-7,12,v)+2*sin(20*u),d*22*(1-x*x)*(1-v)+1.8*cos(u*37),.93]
    },0xeaad58)
  })
  return {mesh:finish(),ranges}
}

// A single prewarmed branch under the existing first-person rig.
// Drink labels share their indices across all eight shop variants.
export function portions(k){
  const root=new T.Group(),recipes=Object.create(null)
  const shell=containers(k,recipes),food=servings(k,recipes),closure=closures(k)
  const lid=closure.mesh
  root.name='Held provision'
  root.add(shell,food,lid)
  root.visible=false;root.layers.set(1)
  root.updateMatrixWorld=function(force){
    if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)
  }
  const {position,uv,color}=shell.geometry.attributes
  // One contiguous upload per label change or visible meniscus. Some
  // GLES backends ignore the source offset of bufferSubData overloads.
  color.setUsage(T.DynamicDrawUsage)
  const liquid=new T.Color(),air=new T.Color(0xb2c9d3),up=new T.Vector3()
  const tints=[0xed902b,0x90b65c,0x702e23,0x49231b,0x73482c,0x6391ae,0x6a97ac,0xd06136]
  function recipe(item){
    if(item.stock==='jar')return recipes.jar
    if(item.stock==='can')return recipes.soda
    if(item.stock==='bottle')return recipes.water
    if(item.type==='milk')return recipes.juice
    return recipes[item.type]||recipes.bread
  }
  function shift(panel,col){
    const offset=(col-(panel.col||0))*.125
    if(!offset)return
    panel.col=col
    for(let j=panel.first;j<panel.end;j++)uv.array[j*2]+=offset
    uv.needsUpdate=true
  }
  function fluid(span,level){
    // Only the exposed neck and heel of the bottle show the drink.
    // Approximate transmission by tinting the existing PET profile.
    for(let j=span.first;j<span.end;j++){
      const h=up.x*position.getX(j)+up.y*position.getY(j)+up.z*position.getZ(j)-level
      const fill=1-smoothstep(h,-.004,.003)
      const ring=max(0,1-abs(h)*210)*.15
      color.setXYZ(j,lerp(air.r,liquid.r,fill)+ring,lerp(air.g,liquid.g,fill)+ring,lerp(air.b,liquid.b,fill)+ring)
    }
  }
  function select(mesh,range){
    mesh.visible=!!range
    if(range)mesh.geometry.setDrawRange(range.start,range.count)
  }
  function show(m,item,t,opening,first,second){
    root.visible=true
    const variant=item.variant??(m===recipes.water?5:m===recipes.soda?2:item.type==='juice'?2:0)
    if(m.panel)shift(m.panel,variant)
    select(shell,m.shell)
    const stage=t<.49?0:t<.73?1:2
    select(food,m.food?.[stage])
    food.rotation.x=0
    food.position.y=!m.shell&&m.top<.05?.011:0
    if(m===recipes.coffee){
      // Slight lag along the wall on the second sip.
      const amount=first+second
      food.position.y=.036*(min(1,stage)-amount)
      const {x,y,z,w}=root.quaternion
      food.rotation.x=clamp(2*(w*x-y*z)*-.61,-.12,.12)
    }
    if(m.neck){
      liquid.set(tints[variant]??tints[5])
      // Local direction of the horizon, independent of camera roll.
      const {x,y,z,w}=root.quaternion
      up.set(2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x))
      const level=(.075-.085*first-.103*second)*max(.37,up.y)+.002*sin(49*t)
      fluid(m.neck,level);fluid(m.bottom,level)
      color.needsUpdate=true
    }
    const pull=m.lid==='pull',tear=m.lid==='tear'
    const travel=smoothstep(t,.299,.371)
    select(lid,m.lid&&(pull||t<.39)?closure.ranges[m.lid]:null)
    shell.scale.set(1,1,1)
    if(m===recipes.snack||m===recipes.cereal||m===recipes.candy){
      const pressure=(.09+.013*sin(47*t))*opening+.12*first+.21*second
      shell.scale.set(1+.048*pressure,1-.27*pressure,1-pressure)
      if(m===recipes.candy)food.position.y=-.042*(1-opening)
    }
    if(!lid.visible)return
    const candy=m===recipes.candy
    lid.scale.set(candy?.38:1,1,candy?.38:1)
    lid.position.set(0,m.top,0)
    if(pull){
      lid.rotation.set(.05+1.09*opening-.72*smoothstep(t,.32,.384),0,0)
    }else{
      const cap=m.lid==='cap'||m.lid==='screw'
      lid.position.x=-.119*travel
      lid.position.y+=(cap?.005:.015)*opening+.054*travel
      lid.position.z=-.058*travel
      lid.rotation.set(.69*travel,cap?3.14*opening:.24*travel,tear?.34*opening:.27*travel)
    }
  }
  if(k.scene&&k.tick)k.discard=empties(k,shell,recipes,recipe)
  return {root,recipe,show,lid}
}
