// Reproduce the composition and weather of each occupied bay. Coordinates
// below use finished floor height, matching the world start positions.
const tiles=[
  ['pizza',-8.65,1,2.55,1.5708,-.13],
  ['vintage',8.2,1,8.2,-1.5708,-.13],
  ['laundry',8.5,1,-30,-1.5708,-.23],
  ['bodega',-13.21,1,-4.84,1.56,-.18],
  ['cooler',-12.97,1,-4.572,-2.902,-.21],
  ['deli',12.72,1,-18,-1.63,-.14],
  ['coffee',11.973,1,-57.483,-1.858,-.148],
  ['counter',13.8,1,-57.44,-1.7,-.24],
  ['drinks',-11.77,1,-5.70,.13,-.255],
  ['roof',-12.86,14.54,-3.26,1.57,-.25],
  ['lounge',-11.78,14.54,-4.23,1.97,-.25],
  ['tent',11.54,14.45,-27.46,-1.52,-.49],
  ['garden',1.26,17.494,27.79,3.14,-.36],
  ['commons',-4.15,1.65,21.34,3.14,-.47],
  ['kitchen',5.80,1.65,22.13,-1.57,-.105],
  ['dorm',-1.85,1.65,25.69,2.98,-.37],
  ['workshop',-2.54,9.55,21.89,3.20,-.29],
  ['shelter',-5.79,1.65,20.11,3.86,-.104],
  ['flat',-14.05,1,-16.06,.2,-.14],
  ['transfer',-4.42,1.65,21.80,3.14,-1.03],
  ['prep',6.95,1.65,22.62,-1.57,-.17],
  ['night',-13.21,1,-4.84,1.56,-.18,2,4]
]
// Keep the original 22 positions in order so replay time is stable.
// Include every frontage and every habitable level, with views in both
// directions across the street and from the far side of the island.
if(process.env.DISTRICT_SWEEP==='1'){
  tiles.push(
    ['hall',-11.19,.94,-13.38,1.58,-.045],
    ['pantry',-15.58,.87,-18.53,2.11,-.075],
    ['bedroom',-17.32,.88,-20.81,1.17,-.22],
    ['studio',-10.92,1,-18.9,1.45,-.14],
    ['radio',-11.87,.6,-19.41,.79,-.39],
    ['mezzanine',.9,5.6,27.21,.104,-.1],
    ['library',1.83,13.5,20.28,-1.956,-.241],
    ['stove',-4.37,1.65,21.11,2.243,-.21],
    ['camp',-10.91,14.55,-2.143,1.804,-.193],
    ['flysheet',11.53,20.759,4.615,-1.778,-.411],
    ['landing',.07,1.65,16.12,3.12,-.09],
    ['desk',.15,9.55,26.18,2.07,-.101],
    ['dawn',-5.29,1.65,19.97,3.86,-.108,3,1],
    ['rain',11.973,1,-57.483,-1.858,-.148,2,3],
    ['canal',-4.8,1,4,.183,-.016])
  for(let i=0;i<8;i++)for(const side of [-1,1]){
    const z=6-12*i-(i>3?14:0)
    tiles.push([(side<0?'west':'east')+i,4.7*side,1,z+.87,-side*1.45,.035])
  }
}
if(process.env.ROOM_DETAIL==='1'){
  tiles.length=0
  tiles.push(
    ['library',1.83,13.5,20.28,-1.956,-.241],
    ['checkers',-2.11,13.5,20.15,.998,-.28],
    ['sleeper',-1.62,13.5,27.94,-.05,-.327],
    ['benches',6.8,13.5,22.61,.925,-.397])
}
module.exports=tiles.map(([name,x,y,z,a,b,mode=4,hour=2])=>[name+'-'+mode+'-'+hour,x,y+1.67,z,a,b])

if(process.env.FOOD_DETAIL==='1')module.exports=require('./food.cjs')(module.exports)
