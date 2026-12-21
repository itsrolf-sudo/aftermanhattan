import {surfaceContact,surfaceWetness} from './foley.js'
import {levelAt} from './water.js'

// Relative heel-strike strength and compression under load. These names
// come directly from the mixer. A wet surface can still be very rigid.
const transfer={Soft:.66,Membrane:.79,Wood:.90,Planks:.94,Dock:.87,Asphalt:1.01,
  Grit:.97,Stone:1.12,Tile:1.06,Iron:1.14,WetIron:1.08,Galvanized:1.16}
const compliance={Soft:.94,Membrane:.45,Wood:.21,Planks:.29,Dock:.38,Asphalt:.09,
  Grit:.24,Stone:0,Tile:.025,Iron:0,WetIron:0,Galvanized:.07,Crush:.18,TapPaper:.34,TapPlastic:.39}
const {abs,min,max,sin,cos,floor}=Math

function contains(section,x,z,pad=0){
  return abs(section.x-x)<=section.dx+pad&&abs(section.z-z)<=section.dz+pad
}

// Only static timber decks enter the index. Each 2 m cell references
// the original profiles. Neither foot can evict the other foot's deck.
function cell(x,z){return floor(x*.5)+128*floor(z*.5)}
function deckLookup(profiles){
  const grid=new Map()
  for(const profile of profiles){
    const {x,z,dx,dz}=profile.base
    for(let j=floor((z-dz)*.5);j<=floor((z+dz)*.5);j++){
      for(let i=floor((x-dx)*.5);i<=floor((x+dx)*.5);i++){
        const key=i+128*j
        let bin=grid.get(key)
        if(!bin)grid.set(key,bin=[])
        bin.push(profile)
      }
    }
  }
  return function deckAt(x,z){
    const bin=grid.get(cell(x,z))
    if(bin)for(let i=0;i<bin.length;i++){
      if(contains(bin[i].base,x,z,1e-7))return bin[i]
    }
    return null
  }
}

// The boards have small random seam offsets. Start at the nominal tread
// and check its neighbours. All sections are axis aligned in world space.
function plank(deck,x,z){
  const {axisX,base,seams,rise,step}=deck
  const a=axisX?x-base.x:z-base.z
  let i=min(rise.length-1,max(0,floor(a/step+rise.length*.5)))
  if(i&&a<seams[i-1])i--
  else if(i+1<rise.length&&a>seams[i])i++
  return i
}

// Fraction of the load carried by the neighbouring board within a
// 12 cm contact patch. Exactly half the load transfers at the seam.
const pad=.06
function share(distance){
  const f=.5*(1-distance/pad)
  return f*f*(3-2*f)
}

// Body-camera targets at the support point, before suspension damping.
// Distance and depth in metres, angles in radians. The return record is
// reused. Use stepSide ±1 to sample under the boot exactly as the mixer does.
export function footing(k){
  const deckAt=deckLookup(k.deckProfiles||[]),probe=surfaceContact()
  const pontoon=k.pontoon
  const slip=k.ramps?.find(r=>r.launch)
  const gangway=pontoon&&k.ramps?.find(r=>r.type==='wood'&&contains(pontoon.platform,r.start.x,r.start.z))
  const at={x:0,y:0,z:0}
  const result={height:0,roll:0,pitch:0,impact:1,wet:0,depth:0,wave:0,compliance:0,floating:0,supportY:0}
  // Resolve the local seam before blending adjacent decks. On an
  // L-shaped join the off-centre foot can cover three planks at once.
  let gradient=0
  function board(deck,x,z){
    const {axisX,base,seams,rise}=deck
    const i=plank(deck,x,z),height=rise[i]
    const a=axisX?x-base.x:z-base.z
    const left=i?a-seams[i-1]:pad
    const right=i+1<rise.length?seams[i]-a:pad
    const d=min(left,right)
    gradient=0
    if(d>=pad)return height
    const sign=left<right?-1:1,delta=rise[i+sign]-height
    gradient=sign*delta*.72*(1-d*d/(pad*pad))
    return height+delta*share(d)
  }
  return function sample(feet,type,t,yaw,swimming=false,stepSide=0,detail){
    const sx=sin(yaw),cx=cos(yaw)
    at.x=feet.x+cx*stepSide*.12;at.z=feet.z-sx*stepSide*.12;at.y=feet.y+.061
    let h=0,dx=0,dz=0,wave=0,depth=0,support=feet.y,floating=0
    if(swimming||feet.y<.1){
      const field=k.waterField?.levelAt||levelAt,wind=k.weather?.wind??.5
      wave=field(feet.x,feet.z,t,wind)
      depth=max(0,wave-feet.y)
      if(swimming){
        // Sample across a shoulder-width patch to reject short capillary
        // ripples. Angles are small, so slopes are in radians to first order.
        dx=(field(feet.x+.2,feet.z,t,wind)-field(feet.x-.2,feet.z,t,wind))*.42
        dz=(field(feet.x,feet.z+.2,t,wind)-field(feet.x,feet.z-.2,t,wind))*.42
      }
    }
    if(swimming){
      result.impact=.66;result.wet=1;result.compliance=1
      floating=1;support=wave
    }else{
      const c=probe(type,at,detail)
      const wet=max(c.wet,surfaceWetness(k.weather,at),min(1,depth*24))
      result.wet=wet
      const sole=(c.loose||c.flex) ? .88 : c.extra==='Crush' ? 1.11 : 1
      result.impact=(transfer[c.base]||1)*sole*(1-.09*wet)
      let give=compliance[c.base]??.1
      if(c.extra==='TapPaper')give+=.09
      if(c.extra==='TapPlastic')give+=.16
      if(c.creak)give+=.075
      if(c.loose)give+=.27
      if(c.flex)give+=.18
      // Place the contact on the same thin layer as the sound. Never
      // perturb collision height, or double count raft heave underfoot.
      if(c.base==='Stone'&&(type==='roof'||type==='tile'))h=.012
      else if(c.base==='Soft')h=.006
      else if(c.extra==='Crush'||c.extra==='TapMetal'||c.base==='Crush')h=.009
      else if(c.base==='Grit'||c.extra==='Grit')h=.004
      if(h&&c.base!=='Soft'&&c.base!=='Stone'){
        // Each loose patch tapers down at the edges of the same cells
        // used to locate scattered glass and gravel in the contact map.
        const u=(at.x*2.4-floor(at.x*2.4))*2-1,v=(at.z*2.6-floor(at.z*2.6))*2-1
        dx=-h*u*(1-v*v);dz=-h*v*(1-u*u)
        h*=.55+.45*(1-u*u)*(1-v*v)
      }
      if(c.loose)h-=.005
      if(c.flex)h-=.003
      const wood=type==='wood'||type==='wet'
      if(wood&&!c.ladder&&abs(feet.y-1)<.015){
        const deck=deckAt(at.x,at.z)
        if(deck){
          const {base,axisX}=deck
          const height=board(deck,at.x,at.z)
          h+=height
          if(axisX)dx=gradient
          else dz=gradient
          const x=at.x-base.x,z=at.z-base.z
          const edgeX=base.dx-abs(x),edgeZ=base.dz-abs(z),d=min(edgeX,edgeZ)
          if(d<pad){
            const side=edgeX<edgeZ,sign=(side?x:z)<0?-1:1
            const X=at.x+(side?sign*pad:0),Z=at.z+(side?0:sign*pad)
            const other=deckAt(X,Z)
            if(other&&deck!==other){
              const delta=board(other,X,Z)-height,f=share(d)
              h+=delta*f
              const slope=sign*delta*.72*(1-d*d/(pad*pad))
              dx=side?slope:dx*(1-f)+(other.axisX?gradient*f:0)
              dz=side?dz*(1-f)+(other.axisX?0:gradient*f):slope
            }
          }
        }
      }
      if(wood&&pontoon&&!c.ladder&&feet.y<1){
        const {platform,rotation}=pontoon
        if(type==='wet'&&abs(feet.y-platform.y)<.045&&contains(platform,feet.x,feet.z,.052)){
          floating=1;support=platform.y
          dx=rotation.z;dz=-rotation.x
          h=dx*(at.x-platform.x)+dz*(at.z-platform.z)
        }else{
          // Both hinged ramps follow the float at one end and remain
          // fixed at the other. Resolve the actual height at the boot.
          const ramp=type==='wet'?slip:gangway
          if(ramp){
            const {start,end,len,dir,width}=ramp
            const x=feet.x-start.x,z=feet.z-start.z
            const along=x*dir.x+z*dir.z
            if(abs(x*dir.z-z*dir.x)<=width*.5+.036&&along>=-.07&&along<=len+.07){
              const slope=(end.y-start.y)/len
              const y=start.y+min(len,max(0,along))*slope
              if(abs(y-feet.y)<.045){
                floating=1-min(1,max(0,((at.x-start.x)*dir.x+(at.z-start.z)*dir.z)/len))
                support=end.y+(start.y-end.y)*floating
                // Legs absorb most of the grade. Let the torso follow
                // only the small remaining inclination.
                dx=dir.x*slope*.019;dz=dir.z*slope*.019
              }
            }
          }
        }
      }
      result.compliance=min(1,give+.19*floating)
    }
    result.height=h;result.wave=wave;result.depth=depth
    result.floating=floating;result.supportY=support+h
    result.pitch=-sx*dx-cx*dz;result.roll=cx*dx-sx*dz
    return result
  }
}
