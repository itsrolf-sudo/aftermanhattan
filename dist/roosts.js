// Feet are anchored in metres, between the toes. Each run is surveyed
// against the actual beam, coping stone, crate rim or plank. The working
// escape on the west bank and the one on the east are mirror images.
export function roosts(k){
  const out=[]
  const half=Math.PI*.5
  function spot(group,x,y,z,yaw,kind,walk=0,via){
    const perch={x,y,z,yaw,kind,group,walk,load:0}
    if(via)perch.via=via
    out.push(perch)
    return perch
  }
  // Cross-sections are physical sizes, not alignment tolerances.
  // Toes hook around a round pipe differently than a rectangular rail.
  const iron={width:.041},timber={width:.066},pipe={radius:.035},roof={radius:.034}
  function rail(group,x,y,profile,...zs){
    for(const z of zs)Object.assign(spot(group,x,y,z,x<0?half:-half,'rail'),profile)
  }

  // Leave the rescue ladder free and keep the birds off the whip antenna.
  // Millimetre samples of the warped planks across each walking range.
  // Average over the width of the feet to bridge the gaps between boards.
  function deck(x,y,z,yaw,walk,mm){
    const p=spot('landing',x,y,z,yaw,'deck',walk)
    p.surface=offset=>{
      const t=Math.max(0,Math.min(24,12+offset*12/walk))
      const a=Math.min(23,Math.floor(t))
      return y+.001*(mm[a]+(t-a)*(mm[a+1]-mm[a]))
    }
  }
  deck(-5.68,.996,.276,3.32,.219,[-7,-5,-4,-3,-3,-3,-5,-5,-7,-2,2,1,0,1,3,5,5,4,4,4,5,5,5,8,11])
  deck(-4.91,.998,.46,2.88,.279,[-6,-7,-8,-7,-6,-7,-7,1,1,1,0,0,0,0,-1,-3,-2,-1,-1,-1,-1,-1,-1,-1,-2])
  deck(-4.28,1.003,.193,3.21,.151,[-6,-6,0,2,2,2,2,2,1,1,1,0,0,0,1,1,2,1,2,3,3,2,2,1,1])
  rail('receiver',-2.535,2.015,{radius:.04},1.265,1.949)
  spot('receiver',-3.346,1.7055,1.501,-.17,'ledge')
  spot('cargo',-3.141,1.6895,4.986,3.18,'ledge')
  spot('cargo',-2.434,2.0425,5.862,half,'rail').width=.066

  // Railings at the overlook. Two birds sit on an angled section
  // whose forward normal follows the timber extension over the cornice.
  for(const z of [10.41,11.24]){
    spot('lookout',-7.546,18.726,z,half,'rail',0,[[-5.97,19.11,z-.17],[-4.25,19.67,9.16]]).radius=.047
  }
  for(const z of [9.465,8.757]){
    spot('lookout',-7.546-.428*(10.11-z),18.7303,z,half+Math.atan(.428),'rail').radius=.047
  }

  // The 48 mm tall iron handrails on the routes to the roof. Avoid the
  // ladder openings and the draped fabric on the second landing.
  rail('bodega escape',-7.86,6.334,iron,-7.08,-6.29,-7.953)
  rail('stair turn',-7.86,9.484,iron,-3.118,-2.581)
  rail('switchback',7.86,12.634,iron,-9.41,-8.532)
  rail('wok escape',7.86,6.334,iron,-3.924,-4.715,-5.522)
  rail('upper stair',-7.86,15.504,iron,-9.415,-8.54)

  // Rolled fabric meets the awning stay here. Avoid the fluttering hem.
  spot('deli canopy',8.856,4.2965,-17.2,-half,'ledge').tailLift=.495
  spot('deli canopy',8.856,4.2905,-16.1,-half,'ledge').tailLift=.495
  spot('market canopy',-8.856,4.2948,-8.39,half,'ledge').tailLift=.495
  spot('market canopy',-8.856,4.2933,-7.59,half,'ledge').tailLift=.495

  // Stepped cornices, coping stones and top-floor guard pipes.
  rail('pizza roof',-10.12,18.6749,roof,2.32,3.16)
  rail('tailor roof',10.12,21.8249,roof,3.67,4.49,5.417)
  rail('orchard roof',-10.12,18.6749,roof,-15.41,-16.17,-17.34)
  rail('deli roof',10.12,18.6749,roof,-20.05,-19.04)
  for(const z of [-78.95,-77.88,-76.617])spot('tattoo roof',-10.125,18,z,half,'ledge',.285)

  // Pairs resting along the boardwalk, beside the shops and the slips.
  // Low galvanized pipe on the piers, square timber above rope fenders.
  rail('west pier',-7.623,2.0425,timber,-5.59,-6.37,-7.748)
  rail('east pier',7.724,2.007,pipe,-10.08,-11.14)
  rail('deli steps',7.623,2.0425,timber,-20.3,-21.8)
  rail('west slip',-7.724,2.007,pipe,-26.987,-26.183,-25.651)
  rail('coffee rail',7.623,2.0425,timber,-54.18,-55.437)
  rail('storm pier',-7.724,2.007,pipe,-58.42,-59.26)
  rail('bar rail',7.724,2.007,pipe,-92.84,-91.76)
  // The outer ends of the old projecting signs. The inboard bird
  // balances on the sloped 34 mm diagonal brace, clear of the lettering.
  for(const [group,side,z] of [['pharmacy sign',-1,-50.64],['bar sign',-1,-86.64],['records sign',1,-62.64]]){
    spot(group,side*8.354,4.646,z,-side*2.18,'ledge')
    spot(group,side*8.89,4.6581,z,-side*.18,'rail',0,[[side*8.49,5.19,z+.78],[side*6.07,6.07,z+1.88]]).radius=.017
  }
  return out
}
