// Guarded mono edits, in seconds. See SURVIVAL.txt for source credits.
export const survivalBank={url:'audio/survival.mp3',clips:{
  nSoft1:[0.017234,0.363379],
  nSoft2:[0.411224,0.370658],
  nChew1:[0.812494,0.302971],
  nChew2:[1.146077,0.336145],
  nBite1:[1.512834,0.345283],
  nBite2:[1.888730,0.325351],
  nCrisp1:[2.244694,0.391723],
  nCrisp2:[2.667029,0.327211],
  nSwallow1:[3.024853,0.483379],
  nSwallow2:[3.538844,0.348413],
  nSip:[3.917868,0.392404],
  nPour:[4.340884,0.587234],
  nFlask:[4.958730,0.366395],
  nCap:[5.355737,0.334649],
  nPop:[5.720998,0.387279],
  nWrapper:[6.138889,0.379274],
  nPlate:[6.548776,0.361066],
  nHunger1:[6.940454,0.947891],
  nHunger2:[7.918957,0.941406],
  nMattress:[8.890975,0.561995],
  nQuilt:[9.483583,0.777778],
}}

// Contact material, opening, bite texture, empty container, pitch, mouth
// filter. Keep ceramic and paper contacts separate from internal sounds.
// The two takes of each mouth noise alternate within a single portion.
const menu={
  pizza:     ['lNews',null,'nSoft',null,1.02,6210],
  sandwich:  ['lNews',null,'nSoft',null,.92,5240],
  apple:     ['fSoft',null,'nBite',null,1.06,11200],
  orange:    ['fSoft',null,'nBite',null,.91,4900],
  banana:    ['fSoft',null,'nSoft',null,1.12,3190],
  tomato:    ['fSoft',null,'nBite',null,.84,3610],
  vegetable: ['fSoft',null,'nBite',null,1.17,9460],
  bread:     ['lNews',null,'nCrisp',null,.87,6800],
  pastry:    ['lNews',null,'nCrisp',null,1.04,9040],
  cake:      ['nPlate',null,'nSoft',null,1,4320],
  tin:       ['lTin','nPop','nChew','lTin',.83,4310],
  snack:     ['lFilm','nWrapper','nCrisp','lFilm',1.1,12100],
  candy:     ['lFilm','nWrapper','nChew','lFilm',1.17,6230],
  cereal:    ['lBox','lNews','nCrisp','lBox',1.03,8300],
  meal:      ['nPlate',null,'nChew','nPlate',1,4870],
  water:     ['lPET','nCap','nSip','lPET',1.06,6590],
  coffee:    ['lCup',null,'nSip','lCup',.86,4390],
  soda:      ['lTin','nPop','nSip','lTin',1.08,10200],
  juice:     ['lBox','nCap','nSip','lBox',.97,5180],
  milk:      ['lBox','nCap','nSip','lBox',.91,3640]
}
const takes={lNews:3,lTin:3,lCup:3,lFilm:3,lBox:3,lPET:3,fSoft:6,
  fCreak:5,fFolds:4,fInhale:4,fExhale:4,nBite:2,nChew:2,nCrisp:2,nSoft:2,nSwallow:2,nHunger:2}
const vary=()=>.93+Math.random()*.14

export function survivalAudio({play,k}){
  let last=null,age=0,load=0,lids=0,rumble=0,masking=1
  const previous={}
  const mattress={x:0,y:0,z:0}
  function hit(group,pos,gain,rate=1,cutoff=14000,pan=0){
    let id=group
    const count=takes[group]
    if(count){
      const skip=previous[group]||0
      let ix=1+Math.floor(Math.random()*(skip?count-1:count))
      if(skip&&ix>=skip)ix++
      previous[group]=ix
      id+=ix
    }
    play(id,pos,{gain:gain*masking*vary(),rate:rate*vary(),cutoff,pan,priority:3,ref:1.55,range:7})
  }

  // Pans for swallowing and chewing are head-relative. The shelf,
  // wrapper and empty packet use the room's actual transfer function.
  function eat(a,before){
    const {item,age:t}=a
    const spec=menu[item.type]
    if(!spec)return
    // The same coffee is sold by the cup, can and bottle. Match
    // the closure to the held mesh while retaining the liquid profile.
    const vessel=item.stock==='can'?menu.soda:item.stock==='bottle'?menu.water:spec
    const [lift,open,,drop]=vessel
    const [,,food,,rate,cut]=spec
    const drink=food==='nSip'
    const d=item.duration,from=before/d,to=t/d
    if(before<a.contact&&t>=a.contact)hit(lift,item.pos,lift==='fSoft'?.033:.057,rate,9700)
    if(from<.295&&to>=.295&&open){
      hit(open,a.held??item.pos,open==='nPop'?.084:.071,rate,item.type==='tin'?7140:13800)
    }
    if(drink&&open&&from<.397&&to>=.397)hit('nFlask',a.held??item.pos,.035,rate,6210)
    if((item.type==='tin'||item.type==='meal')&&
       (from<.36&&to>=.36||from<.60&&to>=.60))hit('nPlate',a.held??item.pos,.032,rate*1.07,9550)
    if(from<.49&&to>=.49||from<.73&&to>=.73)
      hit(food,null,drink?.049:.067,rate,cut,to<.73?-.063:.052)
    if(from<.604&&to>=.604)hit(drink?'nSwallow':'nChew',null,.047,rate*1.07,drink?3810:cut*.81,.018)
    if(from<.836&&to>=.836)hit('nSwallow',null,.051,rate,3320,-.033)
    if(drop&&from<.925&&to>=.925)hit(drop,a.held??item.pos,.046,1.13*rate,9900)
  }
  function kitchen(a,before){
    const t=a.age,{socket,pos}=a.item
    if(socket?.taste){
      if(before<.215&&t>=.215)hit('nPlate',pos,.052)
      if(before<.81&&t>=.81)hit('nSip',null,.047,1.11,5260)
      if(before<1.076&&t>=1.076)hit('nSwallow',null,.039,1.06,3080)
      if(before<1.246&&t>=1.246)hit('nPlate',pos,.038,.83)
    }else if(socket?.tap&&a.filled){
      if(before<a.contact&&t>=a.contact)hit('nPour',pos,.076)
      if(before<.807&&t>=.807)hit('dCup1',pos,.045,1.18)
      if(before<1.31&&t>=1.31)hit('nSip',null,.045,1.12,6140)
      if(before<1.53&&t>=1.53)hit('nSwallow',null,.048,1.03,3350)
      if(before<2.045&&t>=2.045)hit('dCup2',pos,.069)
    }
  }

  // Use actual mattress compression and eyelid travel, independent of
  // time-of-day acceleration. The room keeps playing throughout.
  function bedding(s,eye){
    const w=s.bedWeight,f=s.sleep
    if(load===0&&w>0){
      const p=k.pov?.reach?.item?.pos??eye
      mattress.x=p.x;mattress.y=p.y;mattress.z=p.z
    }
    if(load<.2&&w>=.2){
      hit('nMattress',mattress,.11,.87,3320)
      hit('fCreak',mattress,.053,.76,3510)
    }
    if(load<.71&&w>=.71)hit('nQuilt',mattress,.056,.87,7350)
    if(load<.91&&w>=.91)hit('nMattress',mattress,.064,1.09,2680)
    if(lids<.036&&f>=.036)hit('fExhale',null,.042,.69,4920)
    if(lids>.97&&f<=.97)hit('fInhale',null,.062,.86,5380)
    if(load>.86&&w<=.86)hit('nQuilt',mattress,.058,1.13)
    if(load>.54&&w<=.54){
      hit('fFolds',mattress,.054,.81)
      hit('fCreak',mattress,.044,1.06,5240)
    }
    load=w;lids=f
  }

  function update({eye,submerged,dt,rain=0}){
    const s=k.survival
    if(!s)return
    const a=k.pov?.reach
    if(s.sleeping)bedding(s,eye)
    else if(load||lids)load=lids=0
    if(a&&(a.kind==='consume'||a.kind==='water')){
      // Compare successive simulation samples. No delayed callbacks
      // survive cancellation, and unmuting cannot replay discarded cues.
      const before=Math.max(a===last?age:0,a.age-Math.max(.115,dt))
      // The mouth is only centimetres from the ears. Preserve its
      // transients above wind and rain without ducking the whole mix.
      masking=1.58+.44*rain
      if(a.kind==='consume')eat(a,before)
      else kitchen(a,before)
      masking=1
      last=a;age=a.age
    }else last=null
    if(s.hunger>20){rumble=0;return}
    if(last||s.sleeping||submerged>.2)return
    rumble-=dt
    if(rumble<=0){
      const need=1-s.hunger/20
      hit('nHunger',null,.038+.037*need,.84,1270,.036)
      rumble=27+Math.random()*23-need*12
    }
  }
  return {update}
}
