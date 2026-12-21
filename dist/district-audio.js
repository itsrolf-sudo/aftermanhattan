// Mono location recordings. Clip offsets and durations in seconds include fade guards.
export const districtBank={url:'audio/district.mp3',clips:{
  dCoo:[0.02400,1.24180],
  dWing3:[1.31380,1.11254],
  dWing1:[2.47434,1.11402],
  dWing2:[3.63636,1.46241],
  dChirp1:[5.14677,3.32402],
  dChirp2:[8.51878,2.19402],
  dGull1:[10.76080,2.05400],
  dGull2:[12.86280,3.14400],
  dWood1:[16.05479,0.87402],
  dWood2:[16.97681,2.08402],
  dWood3:[19.10883,2.19402],
  dCrate1:[21.35085,0.49465],
  dCrate2:[21.89350,0.49465],
  dSteel1:[22.43615,2.20402],
  dSteel2:[24.68817,2.56402],
  dSteel3:[27.30019,2.76402],
  dHaul1:[30.11221,1.61404],
  dHaul2:[31.77425,2.17402],
  dWharf1:[33.99627,3.32402],
  dWharf2:[37.36829,2.78400],
  dChain1:[40.20028,1.06402],
  dChain2:[41.31230,3.58402],
  dCabinet:[44.94432,0.84599],
  dShutter1:[45.83831,1.08400],
  dShutter2:[46.97030,0.84404],
  dShutter3:[47.86234,1.19402],
  dPlastic1:[49.10436,1.34402],
  dPlastic2:[50.49638,1.86402],
  dFabric1:[52.40840,3.12402],
  dFabric2:[55.58042,2.43402],
  dWire:[58.06244,1.17402],
  dLeaf1:[59.28445,2.47402],
  dLeaf2:[61.80647,1.99402],
  dRemote1:[63.84849,2.04402],
  dRemote2:[65.94051,2.23400],
  dHeave:[68.22250,2.61400],
  dPaper1:[70.88450,1.40402],
  dPaper2:[72.33652,1.31402],
  dPipe1:[73.69854,2.27402],
  dPipe2:[76.02055,2.01402],
  dCup1:[78.08257,0.71921],
  dCup2:[78.84978,0.80631],
  dBottle1:[79.70409,1.03402],
  dBottle2:[80.78611,0.90402],
  dPanel1:[81.73813,0.88402],
  dPanel2:[82.67015,1.24402],
}}

// Each group shares an acoustic size and a playback range. Captures are
// deliberately short, dry and mono so the district mixer owns the space.
// [versions, gain at reference distance, reference, reach, pitch, low-pass]
const voices={
  Wood:[3,.095,2.8,14,.91,11200], Crate:[2,.088,2.5,11,.85,8400],
  Haul:[2,.109,2.6,11,.99,14400], Chain:[2,.091,2.9,15,.91,11300],
  Wharf:[2,.114,3.5,18,.91,7900], Steel:[3,.114,3.9,22,.86,9050],
  Cabinet:[1,.074,2.4,12,.93,10200], Shutter:[3,.109,3.1,16,.95,11400],
  Wire:[1,.111,3.1,17,.97,10100], Panel:[2,.094,2.8,15,.78,9650],
  Fabric:[2,.099,3,14,.91,11900], Leaf:[2,.097,2.8,13,1,15000],
  Paper:[2,.082,2.4,10,.95,13800], Plastic:[2,.103,2.6,11,.98,13700],
  Cup:[2,.069,2.3,10,.9,11500], Bottle:[2,.066,2.4,11,.96,12400],
  Pipe:[2,.069,3,13,.84,7700],
  Coo:[1,.096,4.6,26,1,9800], Wing:[3,.111,4.3,21,1,13800],
  Chirp:[2,.061,6,32,.94,11800], Gull:[2,.071,8,53,.94,8310],
  Remote:[2,.105,8,60,.85,4200], Heave:[1,.122,9.5,62,.95,2700]
}
const random=(lo,hi)=>lo+Math.random()*(hi-lo)
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2

// Local coordinates follow the kit's facade frame. Positive v faces the
// canal. Use the actual slabs so the lines sit at their own roof elevation.
const escapeCenters=[2.26,0,null,1.96,-1.05,0,null,-1.03,-1.2,0,1.78,-1.64,-.64,null,-.9,1.68]
function emitters(k){
  const spots=[],roosts=[],far=[]
  const add=(name,pos,force='',room='')=>spots.push({name,pos,force,room,until:0})
  for(const floor of k.floors){
    if(floor.type!=='roof'||floor.dz<5.99||floor.z>12)continue
    const {y,z}=floor,side=Math.sign(floor.x),left=side<0
    const i=Math.round((6-z-(z<-40?14:0))/12)
    const at=(u,h,v)=>({x:side*(10-v),y:h,z:z+side*u})
    const roof=(name,u,h,v,force='wind')=>add(name,at(u,y+h,v),force)
    const room=i===1&&left?'bodega':i===2?(left?'apartment':'deli'):i===4&&!left?'cafe':''
    const inside=(name,u,h,v)=>add(name,at(u,h,v),'',room)
    const street=(name,u,h,v)=>add(name,at(u,h,v),'wind')
    if(room==='bodega'){
      inside('Paper',1.3,1.9,-4.06)
      inside('Plastic',.92,2,-5.94)
      inside('Bottle',1.18,2,-1.52)
      inside('Cup',-3.24,2,-5.29)
      inside('Panel',3.57,4.15,-4.15)
      inside('Pipe',-2.8,4,-7)
      inside('Wood',1.31,1.5,-4.07)
    }else if(room==='deli'){
      inside('Plastic',5.26,1.88,-6.19)
      inside('Cup',-2.27,2.26,-5.67)
      inside('Bottle',-3.47,2,-9.87)
      inside('Cabinet',4.92,2,-1.95)
      inside('Panel',-2.83,4,-6.28)
      inside('Paper',.91,1.88,-1.53)
      inside('Wood',5.26,1.36,-6.19)
    }else if(room==='cafe'){
      inside('Cup',-1.09,2.12,-4.614)
      inside('Cabinet',-4.817,2.37,-6.37)
      inside('Bottle',.53,2.32,-6.89)
      inside('Paper',1.348,1.622,-4.36)
      inside('Wood',3.62,1.56,-5.39)
      inside('Panel',.1,4.04,-9.04)
    }else if(room==='apartment'){
      inside('Paper',-1.61,1.82,-7.69)
      inside('Wood',4,1.2,-9.53)
      inside('Cup',-1,1.82,-7.63)
      inside('Wood',2.69,1.23,-4.66)
      inside('Paper',2.83,1.47,-2.97)
      inside('Pipe',-4.8,1.85,-8.8)
    }else{
      street('Shutter',3.21,2.4,.23)
      street('Panel',side*5.36,4.09,.78)
    }
    if(room!=='apartment')street('Fabric',-2.54,3.58,1)
    street('Wire',side*5.55,4,.43)
    street('Plastic',2.9,1.15,.41)
    street('Cabinet',3.37,2.54,-11.22)
    street('Panel',-3.95,3.4,-11.15)
    const facade=i+(left?0:8),center=escapeCenters[facade],accessible=i===1
    if(center!==null){
      for(let h=accessible?5.28:5.18,j=0;h<y;h+=3.15,j++){
        const landing=at(center,h,accessible?1.51:1.08)
        if(accessible||h<6||h>y-3.15)add('Steel',landing)
        if(h<6||h>y-3.15)roosts.push(landing)
        if(h<6)far.push(landing)
        if(accessible&&j===1)street('Fabric',3.08,h+1.03,1.95)
        if(accessible&&j%2===0)street('Leaf',3.5*side,h+.47,1.95)
        if(!accessible&&i<4&&j===facade%3&&facade%2===0)street('Fabric',center+.43,h+.95,1.08)
      }
    }
    const mast=at(3.73,y+1.4,-.2)
    roosts.push(mast);far.push(mast)
    if(i===1||(!left&&i===2)){
      const u=left?-3.04:-2.66,v=left?-3.19:i===1?-2.46:-2.82
      roof('Fabric',u,2.55,v)
      roof('Haul',u+2.45,2.42,v+1.83)
      roof('Cup',u,1,v-.81,'')
      roof('Wood',u,.4,v-.67,'')
      roof('Leaf',left?-1.38:-3.98,1,-1.11)
      if(left){
        roof('Pipe',5.76,1.98,-2,'')
        roof('Cabinet',5.61,1.7,-3.28)
        roof('Fabric',-.89,2,-9.83)
        roof('Wire',-1.64,2.5,-9.12)
        roof('Panel',4.5,1,-8.89)
        roof('Pipe',1.25,1,-7.87,'')
      }else if(i===1){
        roof('Pipe',3.19,3,-6.18,'')
        roof('Fabric',1.5,2.3,-9.62)
        roof('Panel',-.98,1,-9.23)
        roof('Wire',-4.93,2,-10.07)
      }else{
        roof('Pipe',-1.82,3,-7.77,'')
        roof('Panel',3.56,1,-6.92)
        roof('Fabric',2,2,-4.49)
        roof('Wire',-.74,2,-9.83)
      }
    }else if(i===2){
      roof('Steel',.45,4,-6.56)
      roof('Pipe',4.48,1,-5.28,'')
      roof('Fabric',-4.91,2,-3.49)
      roof('Panel',-4,1,-9.17)
      roof('Leaf',.41,.95,-1.02)
      roof('Wire',4.58,2,-8.68)
    }else if(i<4&&left===(i===0)){
      roof('Pipe',left?1.29:-1.9,3,-4.23,'')
      roof('Wire',3.73,3,-9.41)
      roof('Leaf',3.71,.83,-.78)
      roof('Panel',-4.63,.7,-6.04)
      if(left){
        // The watch platform overhangs the street.
        roof('Leaf',-4,1.3,1.46)
        roof('Cup',-3.1,.58,.57,'')
        roof('Paper',-3.77,.59,.63)
        roof('Wire',-4.12,2.89,1.47)
        roof('Wood',-4.31,.09,1.72,'')
      }
    }else if(i<4){
      roof('Fabric',-2.13,1,-3.3)
      roof('Haul',-1.42,2.55,-2.65)
      roof('Leaf',-1.29,.85,-.99)
      roof('Panel',3.49,1,-5.38)
      roof('Wire',4.67,2,-5.16)
      roof('Pipe',-4.4,1,-3.83,'')
    }else{
      roof('Wire',3.73,2.45,-6.34)
      roof('Panel',4.42,.77,-8.31)
      if((i+side)%3===0)roof('Pipe',-1.53,3,-3.99,'')
      else{
        roof('Fabric',-2.19,1,-3.14)
        roof('Haul',-1.21,.89,-2.18)
      }
    }
  }

  // Loose fittings on the landing, bridge piles and rope fenders. The
  // underwater probes share the coordinates used by the water simulation.
  const joint=(name,x,y,z)=>add(name,{x,y,z},'wave')
  const piles=k.pilings||[]
  for(let j=0;j<piles.length;j++){
    const [x,z]=piles[j]
    const wall=Math.abs(x)>9.7
    if(wall&&j%2===0)continue
    if(wall||j%4===0)joint('Wood',x,.74,z)
    else if(j%4===1)joint('Wharf',x,.47,z)
    else if(j%4===2)joint('Wood',x,.72,z)
    else joint('Chain',x,.89,z)
  }
  joint('Haul',-6.75,1.09,.86)
  for(const side of [-1,1]){
    for(const z of [-35.17,-21.98,-12.47,-8.45,4.79]){
      if((side<0&&(z>0||z===-21.98))||(side>0&&z===-12.47))continue
      joint('Haul',side*7.5,.75,z)
    }
    for(const z of [-33.71,-32.29])joint('Haul',3.8*side,1.8,z)
  }
  for(const [x,z] of [[-6.4,-25],[6.4,-17],[6.4,-62]]){
    joint('Crate',x,1.15,z+.62)
    joint('Haul',x*.894,1.87,z+.124)
  }
  joint('Crate',-2.98,1.12,5.28)
  joint('Crate',-3.18,1.12,1.19)
  joint('Haul',5.44,.74,-23.88)
  joint('Wharf',5.44,.6,-27.12)
  joint('Chain',-6.17,.29,-29.11)
  joint('Wood',-6.17,.29,-31.84)
  if(k.refuge){
    // Share the district's one-shot scheduler and per-material cooldowns.
    add('Wood',{x:-3.9,y:5.48,z:25.2},'wind','hall')
    add('Wood',{x:3.74,y:5.46,z:22.4},'','hall')
    add('Cup',{x:6.6,y:2.61,z:22},'','hall')
    add('Paper',{x:-6,y:2.48,z:30},'','hall')
    add('Pipe',{x:7.95,y:7.4,z:29.6},'','hall')
    for(const y of [10.11,14.16]){
      add('Wood',{x:-3.2,y,z:24.2},'','quarters')
      add('Panel',{x:6.3,y:y+1.17,z:19.42},'wind','quarters')
      add('Pipe',{x:7.8,y:y+1.8,z:28.9},'','quarters')
    }
    add('Panel',{x:7.9,y:19.88,z:29},'wind','headhouse')
    add('Wire',{x:-1.4,y:19.55,z:20.49},'wind')
    joint('Wood',-3.4,1.55,17.62)
    joint('Haul',4.5,1.39,17.08)
  }
  return {spots,roosts,far}
}

export function districtAudio({play,k}){
  const {spots,roosts,far}=emitters(k)
  const available={},last={}
  const platform=k.floors.find(f=>f.type==='wet'&&Math.abs(f.x-6.4)<.01&&Math.abs(f.z+25.5)<.01)
  let check=0,localAt=0,birdAt=0,farAt=0,quiet=0,lastTime=-1
  let previousLift=0,previousSpeed=0,bumpAt=0,perch=null
  let lastBird='',lastFar=''
  function voice(name,pos,now,strength=1,delay=0,priority=0){
    const [count,gain,ref,range,pitch,cutoff]=voices[name]
    const previous=last[name]||0
    let index=1+Math.floor(Math.random()*(previous&&count>1?count-1:count))
    if(count>1&&previous&&index>=previous)index++
    last[name]=index
    const id='d'+name+(count>1?index:'')
    const rate=pitch*random(.91,1.09)
    available[name]=now+delay+(count===1?random(19,34):random(6,12))
    play(id,pos,{
      gain:gain*strength*random(.81,1.08),ref,range,delay,priority,rate,
      cutoff:cutoff*random(.76,1.04)
    })
    return districtBank.clips[id][1]/rate
  }

  function nearby({now,t,eye,wind,exposure,room,altitude}){
    // Weighted reservoir sample only when a sound is due. This avoids a
    // timer, audio node or attenuation calculation per district emitter.
    let selected,total=0,level=0
    const waves=k.waterField?.levelAt
    const gust=wind*(.57+.43*exposure)
    for(const spot of spots){
      const {pos,name,force}=spot
      if(spot.until>now||available[name]>now)continue
      if(spot.room&&spot.room!==room)continue
      const d=distance2(pos,eye),range=voices[name][3]
      if(d>=range*range)continue
      let pressure=0,weight=(1-d/(range*range))**2/(5+d)
      if(force==='wave'){
        const {x,z}=pos
        // Strain rises at the fast part of the heave. Avoid making the
        // simultaneous motion of dozens of adjacent posts into a chorus.
        const velocity=waves?Math.abs(waves(x,z,t,wind)-waves(x,z,t-.14,wind))/.14:.02
        pressure=Math.min(1,velocity*21+.23*wind)
        weight*=.08+.69*pressure
      }else if(force==='wind'){
        pressure=Math.min(1,gust*(.88+altitude*.39))
        weight*=.16+1.67*pressure
        if(name==='Leaf'||name==='Fabric')weight*=1.68
      }else pressure=.41+.31*gust
      if(room&&!spot.room)weight*=.053
      if(spot.room)weight*=1.4
      total+=weight
      if(Math.random()*total<weight){selected=spot;level=pressure}
    }
    if(!selected)return 1.2
    const {name,pos,force}=selected
    selected.until=now+random(14,25)
    const duration=voice(name,pos,now,.61+.54*level,0,1)
    // A loaded fitting can release with a different, softer material.
    if(level>.57&&Math.random()<.39){
      const tail=force==='wave'?(name==='Wood'?'Haul':'Wood'):
        name==='Fabric'?'Haul':name==='Wire'?'Panel':
        name==='Shutter'?'Chain':name==='Cabinet'?'Panel':
        name==='Wood'&&selected.room==='bodega'?'Bottle':''
      if(tail&&!(available[tail]>now)&&distance2(eye,pos)<voices[tail][3]**2)voice(tail,pos,now,.52,random(.15,.91))
    }
    const gap=random(1.47,3.65)*(1.19-.53*gust)
    return gap+.65*duration+(Math.random()<.087?random(2.9,6.8):0)
  }

  function choose(points,eye,near,far){
    let count=0,p
    for(const point of points){
      const d=distance2(point,eye)
      if(d>near*near&&d<far*far&&Math.random()*++count<1)p=point
    }
    return p
  }

  function birds({eye,room,now,wind,rain=0}){
    // The living flock owns all local coos, launches and wingbeats.
    // Keep only distant sparrows and gulls on the ambient timer.
    if(k.pigeonSounds?.length){
      if(room||now<birdAt||now<quiet||wind>.87||rain>.28)return
      const gull=Math.random()<.42
      const pos=choose(roosts,eye,gull?16:8,gull?37:21)
      birdAt=now+(pos?random(27,61):random(4,10))
      if(pos)quiet=now+voice(gull?'Gull':'Chirp',pos,now)+.54
      return
    }
    if(perch){
      const arriving=distance2(perch.pos,eye)<14
      if(arriving||now>perch.leave){
        if(!room&&distance2(perch.pos,eye)<240){
          voice('Wing',perch.pos,now,arriving?1.11:.82)
          quiet=now+1.15
        }
        perch=null
      }
    }
    if(room||now<birdAt||now<quiet||wind>.87||rain>.28)return
    const roll=Math.random()
    let name=roll<.42?'Coo':roll<.67?'Chirp':roll<.84?'Gull':'Wing'
    if(name===lastBird)name=name==='Coo'?'Wing':'Coo'
    const distant=name==='Gull'
    const pos=choose(roosts,eye,distant?16:3,distant?37:name==='Chirp'?19:12)
    birdAt=now+(pos?random(19,46):random(3,6))
    if(!pos)return
    lastBird=name
    const duration=voice(name,pos,now)
    quiet=now+duration+.58
    if(name==='Coo'){
      if(Math.random()<.41)voice(name,pos,now,.81,duration+random(.36,.97))
      if(Math.random()<.68)perch={pos,leave:now+random(4.1,8.7)}
    }
  }

  // Follow the moving floor itself. A person stepping onto the pontoon
  // changes both its sink and speed. Use that same trajectory for the
  // knock against the landing and the subsequent strain at its tether.
  function pontoon({now,eye,room},elapsed){
    if(!platform)return
    const lift=platform.y,speed=(lift-previousLift)/elapsed
    previousLift=lift
    if(!room&&now>bumpAt&&distance2(platform,eye)<64&&previousSpeed<0&&speed>=0&&lift<.511){
      const loaded=lift<.485
      const pos={x:platform.x+.98,y:lift,z:platform.z}
      voice('Crate',pos,now,(loaded?.86:.54)*Math.min(1.2,.74+Math.abs(previousSpeed)*6))
      if(loaded||Math.random()<.41)
        voice('Haul',{x:5.44,y:.71,z:-23.88},now,.61,random(.15,.35))
      bumpAt=now+random(9,18)
      quiet=now+1.51
    }
    previousSpeed=speed
  }

  function update(frame){
    const {now,eye,submerged,room}=frame
    if(now<check)return
    const elapsed=now-lastTime
    check=now+.129
    if(lastTime<0||elapsed>1.65){
      localAt=now+random(.52,1.48)
      birdAt=now+random(4.8,13.8)
      farAt=now+random(17,43)
      previousLift=platform?.y||0
      previousSpeed=0;perch=null;quiet=now+.17
    }
    lastTime=now
    if(submerged>.63){perch=null;return}
    pontoon(frame,elapsed)
    birds(frame)
    if(now<quiet)return
    if(now>=farAt&&!room){
      const pos=choose(far,eye,17,42)
      farAt=now+random(35,83)
      if(pos){
        const name=lastFar==='Heave'||(lastFar!=='Remote'&&Math.random()<.67)?'Remote':'Heave'
        lastFar=name
        quiet=now+voice(name,pos,now)+random(.7,2.22)
        return
      }
    }
    if(now>=localAt){
      localAt=now+nearby(frame)
      quiet=now+1.36
    }
  }
  return {update}
}
