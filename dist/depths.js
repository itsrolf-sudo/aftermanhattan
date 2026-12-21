import * as T from 'three'
import {wrecks} from './wrecks.js'
import {submergedProps} from './submerged-props.js'
import {drownedStreet} from './drowned-street.js'
import {suspension} from './suspension.js'

// Local shop coordinates are shared with the dry tenements. The original
// display windows now lie one storey below their replacement entrances.
export function depths(k){
  const solids=k.diveSolids=[],updates=[]
  const u=k.depths={
    solid(x,y,z,w,h,d){
      const p=k.world(x,y,z),a=Math.abs(Math.cos(k.yaw())),b=Math.abs(Math.sin(k.yaw()))
      const obstacle={x:p.x,y:p.y,z:p.z,dx:.5*(w*a+d*b),dy:h*.5,dz:.5*(w*b+d*a)}
      solids.push(obstacle)
      return obstacle
    },
    tick(fn){updates.push(fn)},
    update(t,dt,camera,q){
      const enabled=camera.position.y<.68
      if(enabled||u.last!==enabled){
        for(let step of updates)step(t,dt,camera,q,enabled)
      }
      u.last=enabled
    }
  }
  substructure(k,u)
  wrecks(k,u)
  submergedProps(k,u)
  drownedStreet(k,u)
  suspension(k,u)
}

function substructure(k,u){
  const {box,cyl,rod,plane,beam}=k,pi=Math.PI
  let seed=42645
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const names=['EAST SIDE  •  PIZZA','ORTEGA  GROCERY','127 ORCHARD','LA ESTRELLA','FAMILY DRUGS','RIVINGTON  REPAIR','INK  STUDIO','BLUE MOON',
    'USED RECORDS','GOLDEN WOK','STANTON DELI','SPIN CYCLE','MERCER COFFEE','HI-FI SOUND','TONY’S BARBER','THE CELLAR']
  const signs=k.canvas(1024,1536,(c,w)=>{
    for(let i=0;i<16;i++){
      const y=i*96
      c.fillStyle=['#732e20','#22584c','#344240','#4a3b29','#343b51'][i%5]
      c.fillRect(0,y,w,96)
      c.fillStyle='#ddc99d'
      c.font=i%3?'bold 69px sans-serif':'bold 72px serif'
      c.textAlign='center';c.fillText(names[i],512,y+72,950)
      for(let n=0;n<1000;n++){
        c.fillStyle=n%3?'rgba(24,27,15,.31)':'rgba(173,145,113,.26)'
        c.fillRect(rand()*w,y+rand()*96,rand()*8,rand()*16)
      }
    }
  })
  const glass=new T.MeshStandardMaterial({color:0x69a29b,transparent:true,opacity:.32,depthWrite:false,roughness:.2,side:T.DoubleSide})
  glass.forceSinglePass=true
  k.stage('Submerged retaining walls',40)
  for(let a of k.walls){
    if(a.y-a.dy> -1.96||a.dx<3||a.dz<3||a.dy<3||Math.abs(a.x)>90||a.z< -151||a.z>67)continue
    if(Math.abs(a.x)<21&&a.z> -99&&a.z<12)continue
    box(a.x,-3.97,a.z,a.dx*2,4.08,a.dz*2,0xbfa78d,'brick2')
    u.solid(a.x,-3.1,a.z,a.dx*2,6.2,a.dz*2)
  }
  box(0,-3.96,25.5,17.4,4.06,13,0xaca498,'concrete')
  u.solid(0,-3,25.5,17.4,6,13)
  for(let side of [-1,1])for(let j=0;j<8;j++){
    const z=6-12*j-(j>3?14:0),id=j+(side===1?8:0)
    k.at(side*10,0,z,-side*pi/2,()=>{
      const stone=0xb5a98d,metal=0x968473,frame=0x625b51
      k.stage('Submerged retaining walls',40)
      box(0,-3.942,-6.12,12,4.087,9.76,0x867964,'brick')
      box(0,-5.47,-.62,12,.822,1.24,stone,'concrete')
      box(0,-1.94,-.605,12,.72,1.276,0x9e8774,'brick2')
      box(0,-2.36,-.599,12,.145,1.38,stone,'concrete')
      u.solid(0,-2.95,-5.5,12,6.1,11)
      for(const x of [-5.72,-2.18,2.18,5.72])box(x,-3.76,-.58,.54,2.73,1.32,0xad9680,j%2?'brick':'brick2')
      k.stage('Submerged windows',25)
      const g=new T.PlaneGeometry(7.5,.715),uv=g.attributes.uv
      for(let i=0;i<4;i++)uv.setY(i,1-(id+.03+(1-uv.getY(i))*.94)/16)
      box(0,-1.943,.104,7.64,.78,.141,metal,'iron')
      k.mesh(g,0,-1.942,.182,0xcdbdb2,signs)
      for(let x of [-5.224,5.224]){
        rod([x,-5.64,.16],[x,-1.36,.16],.069,metal,'iron')
        for(let h of [-5.16,-3.84,-2.51])cyl(x,h,.16,.092,.134,frame,'metal')
      }
      for(let b=0;b<3;b++){
        const x=[-3.803,0,3.803][b],w=b===1?3.91:3.14
        if((b*2+id)%5<2){
          for(let s=0;s<14;s++)box(x,-2.511-.19*s,-.061,w,.192,.071,s<3?0xa0a69b:0x7a796d,'iron',.16)
          box(x,-5.06,-.049,w,.089,.2,0x4e493b,'metal')
        }else{
          for(let h of [-2.506,-3.17,-5])box(x,h,-.097,w,.093,.14,frame,'metal')
          for(let s of [-1,0,1])box(x+s*(w/2-.05),-3.76,-.105,.089,2.58,.131,metal,'iron')
          for(let s of [-1,1]){
            const a=x+s*w/4
            if(s===1||b===0)plane(a,-3.759,-.131,w/2-.04,2.565,0x94bca9,glass)
            else{
              // Jagged crown of shards still embedded in the top rail.
              const pane=new T.PlaneGeometry(w/2-.082,.6,13,1),v=pane.attributes.position
              for(let i=14;i<28;i++)v.setY(i,.22-.64*rand()**2)
              k.mesh(pane,a,-3.497,-.127,0xbcdcd0,glass)
              for(let i=0;i<6;i++)box(a+(rand()-.5)*1.14,-5.033,-.24,.018+rand()*.12,.017,.08,0x87b6ac,'metal',.05,i*.51)
            }
          }
          if(id%3===0)for(let s of [-1,1])beam([x-1.28,-4.23+s*.53,.114],[x+1.28,-4.23-s*.53,.114+s*.043],.132,.081,0xb09e84,'wood')
          for(let h of [-4.73,-4.12])box(x,h,-.761,w,.079,.677,0x786356,'wood')
          for(let i=0;i<5;i++)cyl(x+rand()*2-1,-4.12+.16,-.671,.083,.24,0xc2b592,'metal')
          box(x,-4.26,-1.19,w,1.81,.088,0x342f23,'timber')
        }
      }
      for(let b=0;b<11;b++){
        const x=-5.7+rand()*11.4
        let len=.23+.88*rand()
        for(let n=0;n<3;n++)plane(x+rand()*.092,-2.34-len*.45,.134,.084,len,0x83843b,'leaf',.15,n*.4,-.017+n*.05)
      }
    })
  }
  k.stage('Submerged wharves',28)
  for(const [x,z,r] of k.pilings||[]){
    const w=r/.66,orchard=z>12&&r===.136
    if(orchard)cyl(x,-3.42,z,.124,4.92,0x918876,'timber',9)
    else box(x,-3.802,z,w,4.12,w,0x998c68,'timber')
    box(x,orchard?-1:-1.794,z,w+.046,.177,w+.046,0xa5957b,'iron')
    if(rand()>.56)box(x,-4.323,z,w+.1,.23,w+.1,0x888566,'concrete')
  }
  // Foundations for the existing signal standards and subway balustrade.
  for(let side of [-1,1]){
    const x=side*6.72,z=side===1?-35.5:-50.8
    cyl(x,-3.692,z,.151,4.45,0x877c59,'iron',10)
    cyl(x,-5.43,z,.258,.84,0x696852,'metal',10,0,0,0,.189)
    u.solid(x,-3,z,.36,6,.36)
  }
  box(-6.24,-3.774,-55.8,.22,4.25,3.7,0x757464,'concrete')
  u.solid(-6.24,-3,-55.8,.22,6,3.7)
  // The subway stairs disappeared under silt. Continue the tiled riser
  // right down to the kerb, with its enamel bands still visible.
  for(let h of [-2.11,-2.19,-4.71])box(-6.24,h,-55.8,.252,.061,3.7,0xc2c3a1,'tile')
}
