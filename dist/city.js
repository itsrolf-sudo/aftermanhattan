import {depths} from './depths.js'
import {refuge} from './refuge.js'
import {skylines} from './skyline.js'
import {manhattan} from './manhattan.js'
import {facade} from './facade.js'
import {rooftop} from './rooftop.js'
import {store,frontage} from './stores.js'
import {street} from './street.js'
import {salvage} from './salvage.js'
import {interior} from './interior.js'
import {coffeeHouse} from './mercer.js'
import {docks} from './docks.js'
const pi=Math.PI
// The game yields between buildings so layout, audio and texture decoding can
// progress. Synchronous tools exhaust exactly the same deterministic sequence.
export function district(k){
  for(const step of districtSteps(k)){}
}
export function* districtSteps(k){
  const skyline=skylines(k)
  const names=[['ORCHARD PIZZA','BODEGA','127 ORCHARD','LA ESTRELLA','PHARMACY','REPAIR & SUPPLY','TATTOO','BLUE MOON BAR'],['SECOND HAND','GOLDEN WOK','DELI • GROCERY','SPIN CYCLE','MERCER COFFEE','HI-FI RECORDS','BARBER SHOP','THE CELLAR']]
  for(let i=0;i<8;i++)for(let side of [-1,1]){
    const n=(side<0?[4,3,4,5,3,5,4,4]:[5,4,4,3,5,4,3,5])[i]
    const x=side*10,z=6-12*i-(i>3?14:0)
    const b={i,x,z,side,n,name:names[side<0?0:1][i],roof:5+n*3.15,kind:i===1&&side<0?'bodega':i===2?side<0?'apartment':'deli':i===4&&side>0?'cafe':'closed',escape:i===1,hero:i<4}
    k.at(x,0,z,-side*pi/2,()=>{
      k.stage('Tenements '+side)
      facade(k,b)
      if(b.kind==='closed')store(k,b)
      else {
        k.stage('Inside '+b.name,53,b.kind==='apartment'?{x,z,side,bake:b.name==='127 ORCHARD'?'orchard-flat':null}:null)
        if(b.kind==='cafe')coffeeHouse(k);else interior(k,b)
      }
      k.stage('Tenements '+side)
      frontage(k,b)
      rooftop(k,b)
    })
    yield 'Building the neighborhood…'
  }
  k.batch('Walks');docks(k)
  street(k)
  salvage(k)
  yield 'Assembling the docks…'
  k.batch('');refuge(k)
  yield 'Fitting out Orchard House…'
  k.batch('Manhattan');manhattan(k,skyline)
  yield 'Building the skyline…'
  k.batch('');depths(k)
  yield 'Surveying submerged streets…'
  k.batch('Shallows')
}
