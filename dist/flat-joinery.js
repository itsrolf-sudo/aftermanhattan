import * as T from 'three'

// 127 Orchard. The room shell owns the station coordinates and tabletops
// carry the original dishes, radio, books and lamps. All dimensions in m.
const signs=[-1,1], half=Math.PI*.5
const stock='walnut', brass='brassware'
const grain=[0xbb895e,0xb37a4e,0xc78f62,0xb98357,0xae754c]
const brown=0x896241,umber=0x64412c,bronze=0xb68753

function foot(k,x,y,z,w){
  k.shadow(x,y,z,w*3.45,w*3.45,.66)
  k.shadow(x,y+.0005,z,w*1.81,w*1.81,.66)
}

export function table(k,x,z,w,d,h){
  const {box,plane,shadow}=k
  k.wall(x,1+h/2,z,w,h,d)
  const dining=h>.7,bedside=w<1
  const top=1+h,thick=dining?.051:bedside?.034:.067
  const floor=bedside||dining?1.001:1.015
  const side=bedside?.048:dining?.073:.085
  const X=w/2-(dining?.066:.085),Z=d/2-.075
  const rows=dining?5:4,step=d/rows
  // The tongue below each joint stops light shining through the cuts.
  box(x,top-thick+.006,z,w-.011,.011,d-.009,0x4f3424,stock)
  for(let i=0;i<rows;i++){
    const p=z+(i+.5)*step-d/2
    box(x,top-thick/2,p,w-(i%3)*.001,thick,step-.0016,grain[(i*3+(dining?1:2))%5],stock)
    for(const s of signs){
      const a=x+s*X
      // Endgrain plugs marking the original dowels.
      plane(a,top+.0006,p,.012,.012,umber,'wood',-half,0,.14*i)
    }
  }
  const seat=top-thick,apron=bedside?.128:dining?.096:.065
  const base=bedside?0x976946:dining?0x9e6943:0x8d5c37
  for(const s of signs){
    box(x,seat-apron/2,z+s*Z,X*2-side,apron,.029,base,stock)
    box(x+s*X,seat-apron/2,z,.032,apron,Z*2-side,base,stock)
    for(const t of signs){
      const a=x+s*X,b=z+t*Z
      box(a,(floor+seat)/2,b,side,seat-floor,side,base,stock)
      box(a,floor+.009,b,side+.001,.018,side+.001,umber,stock)
      foot(k,a,floor,b,side)
      plane(a,seat-.032,b+t*(side/2+.0005),.011,.011,umber,'wood',0,t<0?Math.PI:0,.08)
      plane(a+s*(side/2+.0005),seat-.032,b,.011,.011,umber,'wood',0,s*half,.24)
    }
  }
  if(bedside){
    const front=z+Z+.024
    box(x,seat-.067,front,2*X-side-.009,.117,.021,0xbc895a,stock)
    box(x,seat-.067,front+.013,.305,.061,.013,0x926541,stock)
    k.cyl(x,seat-.067,front+.027,.013,.023,0x6a482f,brass,8,half)
    k.cyl(x,seat-.067,front+.043,.024,.012,bronze,brass,9,half)
    box(x,floor+.116,z,w-.122,.024,d-.198,brown,stock)
    // Unfinished letter tucked between two old diaries.
    for(let i=0;i<2;i++){
      const y=floor+.128+i*.033,ang=i?.09:-.048
      box(x,y+.0165,z,.229,.033,.268,i?0x893f32:0x37524e,'cloth',0,ang)
      box(x,y+.0165,z,.225,.023,.271,0xceae7e,'plain',0,ang)
    }
    box(x+.016,floor+.162,z+.074,.127,.002,.205,0xd4c098,'plain',0,-.16)
  }else{
    for(const s of signs){
      box(x+s*X,floor+.119,z,.04,.054,2*Z-side,0x825737,stock)
      if(dining)box(x,seat-.091,z+s*(Z+.014),2*X-side,.012,.009,0x805330,stock)
    }
    if(!dining)box(x,floor+.126,z,X*2,.057,.063,0x754f32,stock)
  }
  shadow(x,floor,z,w*1.4,d*1.7,.66)
}

// Splined rail, raked stiles, four slats in a shallow bow and a pair of
// side stretchers. The front chair was repaired with a lighter seat board.
export function chair(k,s){
  const x=-1.348,z=-7.683+s*.711,top=1.485
  const {box,beam,plane,shadow}=k
  k.wall(x,1+.485/2,z,.454,.485,.439)
  const c=s<0?0x875533:0x754933
  const seat=.439/3
  for(let i=-1;i<=1;i++)box(x,top-.019,z+i*seat,.454,.038,seat-.001,
    i===s&&s>0?0xc29065:i?0xac774a:0xa17148,stock)
  for(const side of signs){
    const X=x+side*.181
    const front=z-s*.172,rear=z+s*.166
    for(const [zz,sign] of [[front,-1],[rear,1]]){
      box(X,1.224,zz,.043,.446,.043,c,stock)
      foot(k,X,1.001,zz,.043)
      if(side===1)box(x,1.411,zz,.319,.072,.027,c,stock)
      if(sign<0)plane(X,1.408,zz-s*.022,.009,.009,umber,stock,0,s>0?Math.PI:0)
    }
    box(X,1.415,z,.03,.064,.297,c,stock)
    box(X,1.173,z,.023,.03,.309,c,stock)
    beam([X,top,z+s*.166],[X+side*.013,2.098,z+s*.213],.043,.041,c,stock)
    plane(X+side*.012,2.055,z+s*.236,.012,.012,bronze,brass,0,s<0?Math.PI:0)
  }
  box(x,1.217,z-s*.172,.323,.023,.022,c,stock)
  box(x,1.554,z+s*.171,.327,.054,.029,c,stock)
  box(x,2.054,z+s*.21,.445,.092,.046,0x986441,stock,s*.08)
  box(x,2.104,z+s*.214,.443,.011,.052,0xb37c52,stock)
  for(const n of [-3,-1,1,3]){
    const X=x+n*.037
    beam([X,1.577,z+s*.173],[X+n*.003,2.016,z+s*(.205+.001*n*n)],.031,.019,n===1&&s>0?0x916544:c,stock)
  }
  shadow(x,1.001,z,.674,.76,.66)
}

// A family library doubling as the building's manual exchange. Use one
// small, opaque sheet for all bindings, page edges and the lending card.
const volumes=[
  'Orchard St|Needle Trades|The Garment Loft|The Boroughs|A Small Atlas|Ludlow|Delancey|The Night Market|Essex Street|The East River',
  'Cut and Fit|On Tailoring|Making a Coat|Alterations|The Dye Works|Weaving|The Stitch Book|Embroidery|Tools|Buttonholes',
  'River Walks|The Last Ferry|Winter Sun|By the Bridge|Undertow|The Long Wait|Floodplain|Oral Histories|Night Music|Summer Storm',
  'A Seed Guide|Window Garden|Compost|Basil|Cuttings|Rain Barrels|The Pantry|Preserves|The Bread Oven|Drying Fruit',
  'Night Watch|The Bowery|Letters to Ann|Two Roads|Chinatown|Houston Street|After Rain|The Battery|Morning Light|New Poems',
  'Daybook|Tenants|Block Registry|Street Plans|Canal Works|Old New York|Salt Marsh|Fire Patrol|Signal Flags|First Aid',
  'Switches|On Power|Dry Cells|Cell Testing|Making Coils|The Shortwave|Band Plan|Home Radio|Antenna Guide|Morse Code',
  'Pipe Repairs|Valves|Roof Tanks|Measuring Rain|The Boat Shop|Knots|Water Testing|Storm Windows|The Hand Pump|Heat Loss',
  'Late Trains|A Diary|The Other Side|Ashes|Twenty Stories|Tideways|Canal St|A Walk Home|No. 127|The Invitation',
  'Mending|The Work Room|Tailor’s Chalk|Shirt Patterns|Linen|Pattern Drafting|The Loom|Sewing Machine|The Paper Doll|Thimbles',
  'Bird Studies|Herring Gulls|High Water|The Wild East|The City Tree|Four Winds|Natural Light|Currents|All Seasons|Blue Heron',
  'Shipyard|Painted Signs|Posters|Type Studies|Sheet Music|Film Notes|The Arches|The South Pier|Contact Sheets|The Print Room'
].flatMap(row=>row.split('|'))
const dyes=['#743324','#a5653d','#976532','#264746','#62412c','#9e723e','#303e4a','#30535d','#6a2d25','#64553b','#654f33','#363930','#93735c','#8a4230','#485e57']
function imprint(k){
  let state=541379
  const roll=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const mat=k.canvas(1024,768,c=>{
    function ink(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function type(txt,x,y,col,font,width){
      c.fillStyle=col;c.font=font;c.fillText(txt,x,y,width)
    }
    ink('#4e3e2f',0,0,1024,768)
    c.textAlign='center';c.textBaseline='middle'
    for(let i=0;i<volumes.length;i++){
      c.save()
      c.translate(i%30*34,Math.floor(i/30)*172)
      const base=dyes[(13*i+Math.floor(i/4))%dyes.length]
      ink(base,0,0,34,172)
      const foil=i%5?'#f1d5a1':'#eddcbf'
      if(!(i%3))ink(i%2?'#332624':'#5d3529',3,24,28,104)
      // Faded paper wrappers and embossed tooling alternate with leather.
      // Stay clear of the narrow colour swatch used by the cover boards.
      if(i%8===2){
        ink('#d6bd8c',4,25,26,102)
        ink('#47362b',6,27,22,98)
      }
      for(let y of [11,15,132]){
        ink('#2f1c1696',5,y+1,24,2)
        ink(foil,6,y,22,i%2?1:1.65)
      }
      ink('#35221899',4,17,26,2)
      if(i%5===4){
        ink('#bf935a',4,6,26,2)
        ink('#bf935a',4,164,26,2)
      }
      c.save();c.translate(17,76);c.rotate(half)
      type(i%3?volumes[i]:volumes[i].toUpperCase(),0,.5,foil,i%2?'bold 12px serif':'bold 11px sans-serif',96)
      c.restore()
      if((i+4)%7<2){
        ink('#d1bf93',3,140,28,21)
        type('NY',17,145,'#271f18','bold 9px serif',20)
        type(String(300+i),17,155,'#271f18','9px monospace',24)
      }else{
        c.save();c.translate(17,149);c.rotate(.7854)
        ink(foil,-4,-4,8,8);ink(base,-2,-2,4,4);c.restore()
      }
      for(let n=0;n<150;n++)ink(n%3?'#321a0e39':'#d5bc925c',1+roll()*30,roll()*171,roll()*1.6,roll()*3)
      for(let x of [2,29]){
        ink('#1e120f6e',x,0,3,172)
        ink('#ffe0af55',x<5?6:27,0,1,172)
        // Worn joints reveal the pale cloth under the binding leather.
        const scuff=(i*53+x*33)%132
        ink('#d6c09873',x,scuff,2,8+i%14)
        ink('#d4b182af',x,scuff+3,1,8)
      }
      c.restore()
    }
    ink('#cdaa7f',0,688,552,80)
    for(let i=0;i<250;i++)ink(i%2?'#fceac44d':'#643f2352',roll()*170,691+roll()*74,100+roll()*280,.57)
    // A faded East River snapshot in an old brass folding frame.
    c.save();c.translate(375,693)
    const sky=c.createLinearGradient(0,0,0,69)
    sky.addColorStop(0,'#846852');sky.addColorStop(.6,'#e6c996');sky.addColorStop(1,'#ae8a65')
    ink(sky,0,0,126,69)
    for(let i=0;i<70;i++){
      const x=roll()*125,h=2+roll()*14
      ink(i%3?'#806958':'#ab8c67',x,47-h,roll()*6+2,h)
      ink('#5b4737',x,53+roll()*13,roll()*6,.4)
    }
    ink('#382e25',0,31,126,3)
    for(let x=0;x<126;x+=3){
      const y=7+.017*(x%67-32)**2
      ink('#4b3928',x,y,2.9,1.6);ink('#674c35',x,y,.7,31-y)
    }
    for(let x of [31,98]){
      ink('#47382d',x-4,7,8,41)
      ink('#4e3a27',x-5,6,10,2)
      for(let side of signs)ink('#ccaa7e',x+side*1.9-.9,15,2,15)
    }
    ink('#66503c',0,47,126,3)
    // Two children at the rail. Light from the water rims their coats.
    for(const [x,y,w] of [[56,39,7],[69,44,6]]){
      c.fillStyle='#31271e';c.beginPath();c.arc(x,y,w*.68,0,Math.PI*2);c.fill()
      for(let i=0;i<24;i++)ink('#34281e',x-w+i*.06,y+w*.56+i,2*w-i*.12,1.5)
      ink('#b69472',x-w-1,y+w*.7,1,16)
    }
    for(let i=0;i<1100;i++)ink(i%3?'#fff9e322':'#21181035',roll()*125,roll()*68,.75,1)
    type('JUN 17',100,62,'#f0c298','bold 5px monospace',23)
    c.restore()
    ink('#d5c7a3',552,688,261,80)
    type('127 ORCHARD   /   BOOK SHARE',682,710,'#873a28','bold 14px sans-serif',218)
    ink('#995334',576,723,212,1)
    type('Borrow a book, leave a note',682,741,'#292623','italic bold 15px serif',215)
    ink('#6f4530',813,688,211,80)
    type('PATTERNS',917,719,'#e3c08c','bold 21px serif',177)
    type('S. VEGA   •   1958–89',917,744,'#efd5a9','bold 12px sans-serif',164)
  },{roughness:.8})
  return mat
}

function vignette(k,mat,x,y,z,w,h,slot){
  const page=new T.PlaneGeometry(w,h),uv=page.attributes.uv
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(slot?818+200*uv.getX(i):557+251*uv.getX(i))/1024,(4+72*uv.getY(i))/768)
  }
  k.mesh(page,x,y,z,0xffffff,mat)
}

// A convex, lettered spine, worn boards and recessed leaves, all in a
// single indexed object so that distance culling retains complete books.
function book(k,mat,x,y,z,w,h,d,id,turn){
  const ix=id%30*34,iy=Math.floor(id/30)*172
  const p=[],uv=[],index=[],color=[]
  function quad(a,b,c,e,u,v,r,t,shade=1){
    const j=p.length/3
    p.push(...a,...b,...c,...e)
    for(const [X,Y] of [[u,t],[r,t],[r,v],[u,v]])uv.push(X/1024,1-Y/768)
    for(const f of [.66,.66,1,1]){
      const light=shade*(turn===half?1:f)
      color.push(light,light,light)
    }
    index.push(j,j+1,j+2,j,j+2,j+3)
  }
  const D=-d,H=h/2,W=w/2,R=.0034
  const a=[-W,-H,0], b=[W,-H,0],c=[W,H,0],e=[-W,H,0]
  const l=[0,-H,R],m=[0,H,R]
  const u=ix+3,r=ix+31,v=iy+4,t=iy+168
  quad(a,l,m,e,u,v,u+14,t)
  quad(l,b,c,m,u+14,v,r,t)
  quad([-W,-H,D],[-W,H,D],[W,H,D],[W,-H,D],4,693,344,764,.69)
  // Narrow unprinted bands next to the foil title supply matching dye.
  for(const s of signs){
    const X=s*W,Z=-d,F=s*(W-.0025),shade=s<0?.92:.82
    const side=s<0?[[-W,-H,D],a,e,[-W,H,D]]:[b,[W,-H,D],[W,H,D],c]
    quad(...side,ix+8,iy+18,ix+26,iy+22,shade)
    const end=s<0?[[X,H,0],[F,H,0],[F,H,Z],[X,H,Z]]:[[F,H,0],[X,H,0],[X,H,Z],[F,H,Z]]
    quad(...end,ix+7,iy+18,ix+27,iy+22)
  }
  const B=W-.0025,Y=H-.0028
  // Top board bevels close the gap to the leaves at oblique angles.
  quad([-B,H,0],[-B,Y,0],[-B,Y,D],[-B,H,D],ix+8,iy+18,ix+26,iy+22,.59)
  quad([B,Y,0],[B,H,0],[B,H,D],[B,Y,D],ix+8,iy+18,ix+26,iy+22,.59)
  quad([-W,H,0],[0,H,R],[W,H,0],[0,Y,0],u,iy+18,r,iy+22)
  quad([B,Y,0],[B,Y,D],[-B,Y,D],[-B,Y,0],8,695,341,761)
  // The bottom cut is flush against solid oak on upright editions.
  // Keep it on leaning bindings and horizontal stacks.
  if(turn)quad([-W,-H,D],[W,-H,D],b,a,u,iy+18,r,iy+22)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(index)
  g.computeVertexNormals()
  k.mesh(g,x,y,z,0xffffff,mat,0,0,turn)
}

export function library(k,label){
  const mat=imprint(k)
  const {box,wall,shadow,plane,at}=k
  at(5.23,0,-3.71,-half,()=>{
    // The original back and carcase carry the same two collision planes.
    wall(0,2.197,-.189,2.713,2.383,.042)
    wall(0,2.19,0,2.752,2.379,.434)
    for(let i=0;i<12;i++){
      const x=(i-5.5)*(2.713/12)
      box(x,2.197,-.189,2.713/12-.001,2.383,.042,[0x775036,0x694529,0x70442f,0x795039][i%4],stock)
    }
    for(let x of [-1.352,0,1.352]){
      box(x,2.201,0,.059,2.397,.421,0x9f6c46,stock)
      box(x,2.201,.219,.069,2.397,.026,0x966039,stock)
      for(const y of [1.059,3.334])plane(x,y,.2328,.012,.012,bronze,brass)
    }
    box(0,1.047,.137,2.681,.089,.068,umber,stock)
    box(0,3.405,.008,2.798,.035,.487,0xa67146,stock)
    box(0,3.365,.225,2.81,.042,.038,0x926342,stock)
    shadow(0,1.001,.083,3.22,.75,.66)
    let number=0
    for(let j=0;j<7;j++){
      const y=1.102+j*.372,level=y+.0215
      box(0,y,.01,2.71,.043,.428,j%2?0xa57046:0xb28153,stock)
      box(0,y+.009,.225,2.71,.018,.007,0xb48254,stock)
      if(j===6)continue
      for(let a=0;a<2;a++){
        const bay=2*j+a,vols=[]
        let span=0
        // Retain the district's original variable-length inventory roll.
        // Arrangement, wear and typography never spend the district seed.
        for(let i=0;i<4+k.rand()*11;i++){
          const w=.031+k.rand()*.043,h=.173+k.rand()*.154
          const style=Math.floor(k.rand()*8),d=.153+style*.008+.058*(h-.17)/.16
          vols.push({w,h,d,z:.121+Math.sin(5*i+bay)*.029})
          span+=w
        }
        const stack=(j+a)%3===0
        const left=a? .043:-1.311
        const spare=1.268-span-(stack?.377:0)
        const fraction=[.02,.98,.81,.02,.05,.02,.02,.54,.59,.03,.03,.21][bay]
        const offset=left+Math.max(0,spare)*fraction
        let x=offset
        let i=0
        for(const v of vols){
          const {w,h,z,d}=v
          const lean=i++===vols.length-1&&bay%3!==1?.21:0
          const angle=Math.sin(lean),f=Math.cos(lean)
          book(k,mat,x+(w*f+h*angle)/2,level+(h*f+w*angle)/2,z,w-.0015,h,d,(number++*53)%120,lean)
          x+=w+(lean?h*angle:0)
        }
        shadow((offset+x)/2,level,.008,x-offset+.142,.387,.66)
        if(stack){
          x=Math.min(x+.167,left+1.101)
          let base=level
          for(let n=0;n<4;n++){
            const w=.052-.005*n,h=.292-.017*n
            book(k,mat,x+.011*Math.sin(bay+n),base+w/2,.154-n*.009,w,h,.225-.009*n,(number++*53)%120,half)
            base+=w
          }
          shadow(x,level,.026,.405,.34,.66)
        }
        if(bay===5&&x<.91){
          // A matted harbour print in a folding frame on the eye-level shelf.
          at(1.113,level,.092,-.19,()=>{
            box(0,.115,0,.304,.23,.022,0x653f28,stock)
            box(0,.115,.012,.274,.2,.004,0xdfc297,'plain')
            const g=new T.PlaneGeometry(.242,.161),uv=g.attributes.uv
            for(let t=0;t<4;t++)uv.setXY(t,(376+124*uv.getX(t))/1024,(7+67*uv.getY(t))/768)
            k.mesh(g,0,.115,.015,0xffffff,mat)
            k.beam([0,.172,-.012],[0,.002,-.125],.039,.011,brown,stock)
            shadow(0,0,-.022,.339,.18,.66)
          })
        }
        if(bay===2&&offset>-.848){
          box(-1.083,level+.095,.006,.402,.19,.304,0x72503b,'cloth')
          box(-1.083,level+.198,.006,.414,.034,.312,0x905438,'cloth')
          label(k,'ledger',-1.062,level+.216,.04,.143,.185,0,-.25,-half)
          vignette(k,mat,-1.083,level+.087,.159,.185,.069,1)
          shadow(-1.083,level,.025,.538,.409,.66)
        }
      }
      if(j===3){
        box(.018,y-.015,.239,.284,.099,.008,0x795840,stock)
        vignette(k,mat,.018,y-.015,.244,.271,.087,0)
        for(const x of [-.112,.148])plane(x,y+.018,.245,.008,.008,bronze,brass)
      }
    }
  })
}
