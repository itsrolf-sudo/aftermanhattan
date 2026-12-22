import * as T from 'three'
import {collect} from './pantry.js'
const {clamp,smoothstep}=T.MathUtils
const bounded=x=>clamp(x,0,100)
const key='after-manhattan.survival.1'
// Nutrition, fluids, alertness, seconds and fallback names. The units are
// percentage points of a full reserve, not real-world dietary advice.
export const portions={
  pizza:[32,2,0,3.35,'Pizza slice'], sandwich:[37,4,0,3.55,'Sandwich'],
  apple:[14,9,0,2.92,'Apple'], orange:[12,12,0,3.08,'Orange'],
  banana:[18,4,0,2.94,'Banana'], tomato:[8,9,0,2.72,'Tomato'],
  vegetable:[9,6,0,2.85,'Greens'], bread:[22,0,0,3.12,'Bread'],
  pastry:[19,1,0,2.98,'Pastry'], cake:[23,2,0,3.22,'Cake'],
  tin:[34,6,0,4.25,'Preserves'], snack:[16,0,0,3.42,'Chips'],
  candy:[10,0,2,2.65,'Candy'], cereal:[21,0,0,3.52,'Cereal'],
  meal:[42,14,0,4.15,'Hot meal'], water:[0,43,0,3.18,'Water'],
  coffee:[2,16,8,2.86,'Coffee'], soda:[6,25,3,3.27,'Soda'],
  juice:[9,32,0,3.16,'Juice'], milk:[13,26,0,3.47,'Milk']
}
const storey=(x,y,z)=>Math.floor(x/2)*65536+Math.floor(y/3)*1024+Math.floor(z/2)
const stamp=x=>Math.round(x*1000).toString(36)
export function survival(k,feet,eye,walls){
  const s=k.survival={energy:94,hunger:78,hydration:72,fatigue:0,stamina:1,
    sleeping:false,sleep:0,bedWeight:0,revision:0,cistern:4,exhausted:false,
    tick,leap,choose,swallow,save,restore,rest,drain,finishRest,available,flash:[0,0,0]}
  // The map lookup is independent of stock in other buildings or floors.
  const grid=new Map(),byId=new Map(),used=new Set()
  for(const item of k.stock||[]){
    if(!item.bounds||item.bounds.isEmpty())continue
    const {x,y,z}=item.pos,data=portions[item.type]
    if(!data)throw Error('Unknown serving '+item.type)
    const base=item.type+'-'+stamp(x)+'.'+stamp(y)+'.'+stamp(z)
    let id=base,i=0
    while(byId.has(id))id=base+'~'+(++i)
    item.id=id;byId.set(id,item)
    item.duration=data[3]
    item.name||=data[4]
    item.label=(data[1]>=16?'Drink ':'Eat ')+item.name
    item.prompt={item,text:item.label}
    const cell=storey(x,y,z)
    if(!grid.has(cell))grid.set(cell,[])
    grid.get(cell).push(item)
  }
  for(const target of k.refuge?.targets||[])if(target.serving)target.serving.station=target
  let storage=null,elapsed=0,checkpoint=0,pending=0,work=0,effort=0,exposure=0,exertion=0
  const notice=text=>k.refuge?.report?.(text)
  const saved=(value,fallback)=>Number.isFinite(value)?bounded(value):fallback
  function restore(db){
    if(!db||storage)return
    storage=db
    let record,data
    try{record=db.getItem(key)}catch{storage=null;return}
    try{data=JSON.parse(record)}catch{return}
    if(!data||!Array.isArray(data.used))return
    const spent=[]
    for(const id of data.used)if(byId.has(id)&&!used.has(id)){used.add(id);spent.push(byId.get(id))}
    collect(spent)
    for(const name of ['energy','hunger','hydration','cistern'])s[name]=saved(data[name],s[name])
    s.cistern=Math.min(6,s.cistern)
    if(k.weather&&Number.isFinite(data.hour)&&data.hour>=0&&data.hour<24){
      if(k.weather.restoreHour)k.weather.restoreHour(data.hour)
      else k.weather.hour=data.hour
    }
    condition(false)
  }
  function save(){
    if(!storage)return
    try{
      const {energy,hunger,hydration,cistern}=s
      storage.setItem(key,JSON.stringify({energy,hunger,hydration,cistern,hour:k.weather?.hour,used:[...used]}))
      checkpoint=elapsed
    }catch{storage=null;notice('Survival progress is limited to this session')}
  }
  function condition(warn=true){
    const low=Math.min(s.energy,s.hunger,s.hydration)
    const previous=s.exhausted
    s.exhausted=low<=.01
    s.fatigue=1-smoothstep(low,0,30)
    if(warn&&low<19&&(!warning||s.exhausted&&!previous)){
      const need=low===s.energy?'Rest at Orchard House':low===s.hunger?'Find a meal':'Find clean water'
      notice((s.exhausted?'Exhausted · ':'')+need)
    }
    warning=low<19
    s.revision++
  }
  let warning=false
  // The solar clock runs at one game minute per second. Integrate actual
  // motion, then settle the reserves four times a second. No wall-clock
  // decay, including while the browser is closed or the panel is open.
  function tick(dt,speed,swim,depth,climbing,sitting,indoor){
    elapsed+=dt
    const sky=k.weather,weather=(sky?.rain||0)*(1-indoor)
    const rate=sitting?.2:climbing?2.64:swim?1.45+Math.min(speed,2)*.78+Math.min(depth,3)*.22:
      speed<.12?.47:1+Math.max(0,speed-1.7)*.76
    work+=dt*rate
    effort+=dt*(.68+.32*rate)
    exposure+=dt*weather
    exertion+=dt*(!sitting&&(climbing||speed>2.32||swim&&speed>.8)?1:0)
    pending+=dt
    if(pending<.24999)return
    s.energy=bounded(s.energy-(work+.17*exposure)/12.6)
    s.hunger=bounded(s.hunger-effort/14.5)
    s.hydration=bounded(s.hydration-(effort*.57+work*.43)*(1+.1*(1-indoor)*(sky?.daylight||0))/10.8)
    s.cistern=Math.min(6,s.cistern+pending*(sky?.rain||0)/76)
    // Fresh players keep full sprint. At critical reserves, bursts are
    // shorter and a walking break restores some capacity.
    s.stamina=clamp(s.stamina+(pending-exertion)*.13-exertion*s.fatigue*.105,0,1)
    pending=work=effort=exposure=exertion=0
    condition()
    if(elapsed-checkpoint>=12)save()
  }
  function leap(){work+=2.25;effort+=.96}
  function rest(hours){
    s.energy=bounded(s.energy+hours*12.5)
    s.hunger=bounded(s.hunger-hours*1.16)
    s.hydration=bounded(s.hydration-hours*1.38)
    s.cistern=Math.min(6,s.cistern+hours*60*(k.weather?.rain||0)/76)
    s.stamina=1
    condition(false)
  }
  function finishRest(){s.flash[0]++;s.sleep=s.bedWeight=0;s.sleeping=false;condition();save()}
  function available(item){
    return !item.taken&&(!item.above||item.above.taken)
  }
  function drain(item){
    if(!available(item))return false
    collect([item]);used.add(item.id)
    save()
    return true
  }
  function swallow(type,scale=1){
    const [food,water,pickup]=portions[type]
    s.energy=bounded(s.energy+pickup*scale)
    s.hunger=bounded(s.hunger+food*scale)
    s.hydration=bounded(s.hydration+water*scale)
    if(pickup)s.flash[0]++
    if(food)s.flash[1]++
    if(water)s.flash[2]++
    condition();save()
  }

  const direction=new T.Vector3(),ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3()
  function blocked(item,d){
    const p=item.pos
    ray.origin.copy(eye);ray.direction.subVectors(p,eye).normalize()
    for(const a of walls(feet.x,feet.z)){
      const dx=Math.abs(a.x-p.x)-a.dx,dz=Math.abs(a.z-p.z)-a.dz
      if(dx>2||dz>2||a.y+a.dy<Math.min(eye.y,p.y)-.005||a.y-a.dy>Math.max(eye.y,p.y))continue
      // A filled cabinet uses a solid player collider around its contents.
      // Permit its own shelf and the street-facing serving hatch only.
      if(dx<=.075&&dz<=.075&&Math.abs(p.y-a.y)<=a.dy+.11)continue
      if(item.display&&Math.abs(feet.x)<10.05&&Math.abs(a.x)>9.75&&Math.abs(a.x)<11.6)continue
      box.min.set(a.x-a.dx,a.y-a.dy,a.z-a.dz)
      box.max.set(a.x+a.dx,a.y+a.dy,a.z+a.dz)
      if(ray.intersectBox(box,hit)&&eye.distanceToSquared(hit)<(d-.075)**2)return true
    }
    for(const door of k.doors||[]){
      const origin=door.root.position
      if(Math.abs(eye.x-origin.x)>3.5||Math.abs(eye.z-origin.z)>3.5)continue
      const r=door.root.rotation.y,sn=Math.sin(r),cs=Math.cos(r)
      const dot=sn*ray.direction.x+cs*ray.direction.z
      if(Math.abs(dot)<1e-6)continue
      const u=((origin.x-eye.x)*sn+(origin.z-eye.z)*cs)/dot
      if(u<0||u>d)continue
      ray.at(u,hit).sub(origin)
      const across=cs*hit.x-sn*hit.z
      if(hit.y>0&&hit.y<door.h&&across>=0&&across<=door.w)return true
    }
    return false
  }
  function choose(action,yaw,pitch){
    if(!grid.size)return action
    const x=feet.x,z=feet.z,y=feet.y,cp=Math.cos(pitch)
    direction.set(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp)
    let best=.035,choice=null
    const base=storey(x,y,z)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let l=0;l<2;l++){
      const list=grid.get(base+i*65536+j+l*1024)
      if(!list)continue
      for(const o of list){
        if(!available(o)||o.station)continue
        const p=o.pos,dist=(p.x-x)**2+(p.z-z)**2
        if(dist>(o.display?3.98:2.21)||p.y<y+.015||p.y>y+2.52)continue
        if(o.display?Math.abs(x)>10.08:Math.abs(x)<10&&Math.abs(p.x)>10.2&&p.y<4.9)continue
        const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z
        const dot=dx*direction.x+dy*direction.y+dz*direction.z
        if(dot<=.025)continue
        const d2=dx*dx+dy*dy+dz*dz
        const offset=1-dot*dot/d2
        if(offset>=best)continue
        const d=Math.sqrt(d2),score=offset+.0018*d
        if(score>=best||blocked(o,d))continue
        best=score;choice=o
      }
    }
    // Don't steal an aimed lever, ladder, handle or filter prompt.
    if(!choice||action&&best>.009)return action
    if(action?.item||action?.object){
      const v=(action.item||action.object).pos
      const c=hit.subVectors(v,eye).normalize().dot(direction)
      if(c>.97&&1-c*c<best+.001)return action
    }
    return choice.prompt
  }
  return s
}
