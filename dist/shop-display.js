import * as T from 'three';
import {sliceShop,spinCycle,vintage} from './display-fittings.js';

// Fixtures on the window sill, with independent rooms beyond the glass. Dimensions in metres.
const pi=Math.PI, steel=0xb2ae9e,black=0x231e19,oak=0xa78460;
const tubing={
  P:[[0,1],[0,0],[.64,0],[.85,.11],[.85,.36],[.61,.5],[0,.5]],
  I:[[.45,0],[.45,1]],
  Z:[[0,0],[.87,0],[0,1],[.87,1]],
  A:[[0,1],[.43,0],[.88,1],null,[.15,.67],[.72,.67]],
  L:[[0,0],[0,1],[.85,1]],
  S:[[.85,.11],[.62,0],[.19,0],[0,.16],[.07,.38],[.73,.6],[.86,.81],[.68,1],[.16,1],[0,.87]],
  H:[[0,0],[0,1],null,[.85,0],[.85,1],null,[0,.5],[.85,.5]],
  W:[[0,0],[.2,1],[.46,.45],[.73,1],[.92,0]],
  O:[[.27,0],[.64,0],[.86,.18],[.86,.8],[.63,1],[.26,1],[0,.8],[0,.2],[.27,0]],
  K:[[0,0],[0,1],null,[.82,0],[.08,.5],[.85,1]],
  V:[[0,0],[.44,1],[.9,0]],
  E:[[.85,0],[0,0],[0,1],[.85,1],null,[0,.5],[.71,.5]],
  T:[[0,0],[.88,0],null,[.44,0],[.44,1]],
  R:[[0,1],[0,0],[.64,0],[.85,.11],[.85,.36],[.61,.5],[0,.5],null,[.42,.5],[.87,1]]
};
// Bent glass letters and a starter case behind them. Some tubes have failed.
function neon(k,id,x,w,copy,lit){
  const y=2.917,h=Math.min(.26,w*.32,1.37/copy.length),p=h*.83,d=copy.length*p;
  const {beam,box,glow}=k;
  box(x,y,-.043,d+.11,h+.133,.043,black,'metal');
  for(const i of [-1,1]){
    box(x+i*d*.38,(y+3.46)*.5,-.065,.014,3.46-y,.014,steel,'metal');
    box(x,y+i*(h*.5+.044),-.012,d+.08,.013,.017,0xcb7a4c,'metal');
  }
  for(let j=0;j<copy.length;j++){
    const live=lit&&!(id===15&&j===2);
    const material=live?glow(0xffffff,1.6):'metal';
    const shade=live?(id===11?0x92f7ff:0xff824e):0x9e5645;
    let a;
    for(const v of tubing[copy[j]]){
      if(v){
        const b=[x+p*(j+.1+v[0]*.89)-d*.5,y+(.5-v[1])*h,.004];
        if(a)beam(a,b,.014,.014,shade,material);
        a=b;
      }else a=null;
    }
  }
}
// Lapped sleeve and body silhouettes on a little rack of salvaged shirts.
function garment(k,x,z,long,c,i,print){
  const y=2.888+Math.sin(i*3.2)*.037;
  const hook=[[x-.024,3.054,-.22],[x-.024,3.079,-.22],[x,3.09,-.22],
    [x+.024,3.079,-.22],[x+.024,3.043,-.22],[x,3.026,-.22],[x,y,z]];
  for(let j=1;j<hook.length;j++)k.beam(hook[j-1],hook[j],.006,.006,steel,'metal');
  k.beam([x-.216,y-.108,z],[x+.216,y-.108,z],.012,.012,oak,'wood');
  for(const s of [-1,1])k.beam([x,y,z],[x+s*.223,y-.106,z],.024,.024,oak,'wood');
  const length=long?.894:.61+.034*Math.cos(i);
  // Each crease descends from one shoulder and opens out towards
  // the lower selvedge. Work the ribbing into the cloth, including the
  // cuffs, so that the edge stripe never separates on angled views.
  const pos=[],col=[],uv=[],idx=[];
  const fold=(u,v)=>{
    const tension=Math.min(1,-v*2.66);
    const d=.013*Math.sin(u*43+i+v*.97)+.01*Math.cos(u*67-i+v*4.1);
    return [u+.009*Math.sin(9*v+i)*tension,v+.009*Math.sin(36*u+i)*tension,
      .012*Math.cos(v*7+i)+d*(.43+.57*tension)];
  };
  function sew(p,q,r,s,tint=1,edge=1){
    const n=pos.length/3;
    for(const pt of [p,q,r,s]){
      pos.push(...pt);uv.push(pt[0]*2,pt[1]*2);
      const shade=tint*(pt===p||pt===q?edge:1)*(.84+pt[2]*7);
      col.push(shade,shade,shade);
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const rows=[0,.024,.156,.254,.289,length-.049,length-.026,length];
  const pattern=[];
  let prev;
  for(let row=0;row<rows.length;row++){
    const w=row===0?.231:row===1?.229:row<3?.201:.211+(long?.045:.004)*row/7;
    const pts=[];
    for(let j=-4;j<=4;j++){
      const shoulder=[.116,.089,.046,.079,.1][Math.abs(j)];
      const v=rows[row]+(row<2?shoulder:row===2?.096:row<=4?.064:0);
      const p=fold(j*w*.25,-v);pts.push(p);
      if(j>-4&&row){
        const stripe=row===1||row===6||(row===4&&i%2);
        sew(prev[j+3],pts[j+3],p,prev[j+4],stripe?(i%3?.38:1.61):1,row===7?.66:.97);
      }
    }
    pattern.push(pts);
    prev=pts;
  }
  for(const side of [-1,1]){
    const tip=long?.487:.321;
    const outer=[fold(.231*side,-.1),fold(.338*side,-.194),fold(.392*side,-tip+.026),fold(.393*side,-tip)];
    const inner=[fold(.194*side,-.143),fold(.201*side,-.252),fold(.275*side,-tip-.021),fold(.276*side,-tip-.047)];
    for(let j=1;j<4;j++){
      const p=[inner[j-1],inner[j],outer[j],outer[j-1]];
      if(side<0)p.reverse();
      sew(...p,j===3?.47:.91,.79);
    }
  }
  const cloth=new T.BufferGeometry();
  cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  cloth.setAttribute('color',new T.Float32BufferAttribute(col,3));
  cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  cloth.setIndex(idx);
  cloth.computeVertexNormals();
  k.mesh(cloth,x,y,z+.019,c,'cloth',0,0,.047*Math.sin(i));
  // Follow the same pattern and offset along the curved silhouette, so
  // the flocked print and contrast stitching stay on the shirt.
  const design=i===2?'shirt':i===1||i===3?'pocket':null;
  const tilt=.047*Math.sin(i);
  if(design){
    const big=i===2,first=big?1:5,cols=big?6:2,top=big?2:1,down=big?3:1;
    const patch=new T.PlaneGeometry(1,1,cols,down),tri=[];
    for(let r=0;r<=down;r++)for(let j=0;j<=cols;j++){
      const a=r*(cols+1)+j,b=a+cols+1;
      patch.attributes.position.setXYZ(a,...pattern[top+r][first+j]);
      if(big)patch.attributes.uv.setY(a,[1,.759,.631,0][r]);
      if(r<down&&j<cols)tri.push(a,b,b+1,a,b+1,a+1);
    }
    patch.setIndex(tri);
    patch.computeVertexNormals();
    print(design,x,y,z+.0215,0,0,tilt,0,patch);
  }
  if(long){
    const cos=Math.cos(tilt),sin=Math.sin(tilt);
    const seam=pattern.map(row=>{
      const [u,v,d]=row[4];
      return [x+u*cos-v*sin,y+u*sin+v*cos,z+.023+d];
    });
    for(let j=1;j<seam.length;j++){
      k.beam(seam[j-1],seam[j],.016,.006,0x745439,'cloth');
      if(j!==3&&j<6)k.cyl(seam[j][0],seam[j][1],seam[j][2]+.006,.008,.006,steel,'metal',6,pi/2);
    }
  }
}
// Folded take-out cartons, broad at the rim and pinched at the base.
// Keep the discarded wire bail open and the fold turned down over the logo.
function carton(k,x,y,z,h,i,brand){
  const g=new T.BoxGeometry(.123,h,.103),p=g.attributes.position;
  for(let j=0;j<p.count;j++)if(p.getY(j)<0){
    p.setX(j,p.getX(j)*.79);p.setZ(j,p.getZ(j)*.76);
  }
  g.computeVertexNormals();
  k.mesh(g,x,y+h*.5,z,i%3===1?0xc09c73:0xecdabe,'cloth');
  k.box(x,y+h+.003,z,.125,.007,.11,0xcdbb9e,'cloth');
  k.plane(x,y+h-.018,z+.051,.074,.032,0xe8d1ab,'cloth',-.076);
  brand(x,y+h*.456,z+.049,.065,.065,true);
  if(i%3===0){
    for(const s of [-1,1])k.beam([x+s*.064,y+h-.033,z],[x+s*.043,y+h+.061,z+.026],.003,.003,steel,'metal');
    k.box(x,y+h+.061,z+.026,.088,.003,.003,steel,'metal');
  }
}

// Turn paper, glass and foil together. The kiosk's label sits on the
// front arc. The back always faces a wall behind the sealed window.
function glassStock(k,x,y,z,h,pills,type,body,label,brand){
  const r=pills?.046:.043
  const profile=pills?
    [[.96,0,body],[1,.18,label],[1,.66,label],[.89,.73,body],
     [1.08,.78,0x988874],[1.03,1,0xe0d6b7],[0,1,0xd4c8b1]]:
    [[.91,0,body],[1,.112,body],[1,.155,label],[1,.483,label],[1,.54,body],
     [.91,.625,body],[.37,.71+.027*type,body],[.39,.86,0xae7d41],[.433,1,0xb05535],[0,1,0x714329]]
  // Narrower facets along the front of the sealed bay.
  const angles=[0,.72,1.55,2.66,-2.66,-1.55,-.72]
  const n=angles.length,p=[],uv=[],colors=[],ix=[]
  const col=new T.Color()
  for(let j=0;j<profile.length;j++){
    const [d,v,tint]=profile[j],m=p.length/3
    col.set(tint).multiplyScalar(j===0?.34:j===1?.73:1)
    for(let i=0;i<(d?n:1);i++){
      const a=angles[i]
      p.push(Math.sin(a)*r*d,h*v,Math.cos(a)*r*d)
      uv.push(.5+.5*Math.sin(a),v*h/.69);colors.push(col.r,col.g,col.b)
    }
    if(j)for(let i=0;i<n;i++){
      const f=m+i,g=m+(i+1)%n
      ix.push(f-n,g-n,d?f:m)
      if(d)ix.push(f,g-n,g)
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,data,len] of [['position',p,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,len))
  g.setIndex(ix);g.computeVertexNormals()
  k.mesh(g,x,y,z,0xffffff,'metal')
  brand(x,y+h*(pills?.41:.319),z+r+.001,pills?.04:.049,h*(pills?.292:.166),true,Math.tan(.36))
}

function rack(k,id,x,w,base,r,brand){
  const liquor=id===7,coffee=id===12,pills=id===4;
  const spacing=coffee?.197:pills?.136:.166;
  const count=Math.min(13,Math.floor((w-.09)/spacing)),step=Math.min(w/count,spacing*1.32);
  k.box(x,base-.019,-.104,w,.038,.25,oak,'wood');
  k.box(x,base-.016,.024,w,.021,.012,steel,'metal');
  for(const side of [-1,1]){
    const u=x+side*(w*.5-.114);
    k.beam([u,base-.201,-.229],[u,base-.044,-.012],.033,.021,0x837560,'iron');
  }
  for(let i=0;i<count;i++){
    if(r()<(liquor?.46:.25))continue;
    const h=(coffee?.211:pills?.123:liquor?.295:.174)*(.79+r()*.32);
    const X=x+step*(i-(count-1)*.5)+r()*.026,z=-.103+.066*r(),type=(id+i)%4;
    const c=[0x434936,0x682e1d,0x333031,0x905b2d][type],label=[0xd1be96,0x963827,0xc79345,0x63838a][(i+1)%4];
    if(id===9){
      const height=.128+Math.sin(i*3.2+h*14)*.029;
      const takeout=(x,y,z,n)=>{
        const box=k.serving('meal',()=>carton(k,x,y,z,height,n,brand),'Fried rice')
        if(box)box.display=true
        return box
      }
      const lower=takeout(X,base,z,i)
      if(i%4===1){
        const upper=takeout(X+.005,base+height+.007,z+.014,i+1)
        if(lower)lower.above=upper
      }
    }else if(coffee){
      k.box(X,base+h*.5,z,.144,h,.087,type===2?0x6a4938:0xdbac77,'cloth');
      k.box(X,base+h,z,.141,.031,.058,0x75543a,'cloth');
      k.plane(X,base+h*.54,z+.045,.096,.102,c,'cloth');
      brand(X,base+h*.54,z+.048,.094,.044,false);
    }else if(liquor||pills){
      if(pills)glassStock(k,X,base,z,h,true,type,0xa15627,0xddc59a,brand)
      else{
        const bottle=k.serving('juice',()=>glassStock(k,X,base,z,h,false,type,c,label,brand),'Sparkling cider')
        if(bottle)bottle.display=true
      }
    }else{
      k.box(X,base+h*.5,z,.114,h,.088,id===3?0xc99363:label,'cloth');
      if(id===3){
        k.plane(X,base+h*.49,z+.045,.101,h*.76,0x7f3f26,'cloth');
        for(let s of [-1,1])k.plane(X,base+h*(.49+s*.327),z+.046,.093,.005,0xf2b860,'metal');
      }
      brand(X,base+h*.48,z+.047,.089,.041,false);
      k.box(X,base+h,z,.122,.021,.094,0x978267,'metal');
    }
  }
}

export function inventory(k,id,x,width,base,panes,r,brand,print){
  const {box,plane,cyl}=k;
  const w=width-.137;
  const spacing=w/panes;
  const signed={0:'PIZZA',7:'SPIRITS',9:'WOK',11:'WASH',15:'LIVE'}[id];
  if(signed)neon(k,id,x+(panes-1)*spacing*.5,spacing,signed,id!==7);
  switch(id){
    case 8:vintage(k,x,base,print,garment);break;
    case 11:spinCycle(k,x,base,print);break;
    case 0:sliceShop(k,x,base,print);break;
    case 6:{
      k.at(0,0,-2.14,0,()=>{
        // Tattoo flash. A rose and crossed blades in one of the framed sheets.
        for(let j=0;j<3;j++){
          const X=x+(j-1)*.623,Y=2.256+(j%2)*.151;
          box(X,Y,-.201,.517,.698,.055,0x40372d,'wood');
          plane(X,Y,-.172,.464,.637,0xddcba5,'cloth');
          if(j===1){
            print('flash',X,Y,-.169,.453,.589);
            continue;
          }
          for(let side of [-1,1]){
            box(X,Y,-.157,.024,.468,.006,0x2b2420,'plain',0,0,side*.69);
            box(X+.08*side,Y+.101,-.151,.13,.031,.008,0x956f36,'metal',0,0,-side*.69);
          }
          for(let i=0;i<6;i++){
            const a=i*1.0472;
            cyl(X+.063*Math.cos(a),Y+.063*Math.sin(a),-.14+i*.002,.052,.002,
              [0xa13d2d,0x353b37,0xa85338][j],'cloth',7,pi/2);
          }
          cyl(X,Y,-.125,.054,.005,0x543626,'plain',7,pi/2);
          plane(X,Y-.258,-.16,.25,.014,0x563c29,'plain');
        }
      });
      break;
    }
    case 13: case 15:{
      k.at(0,0,-2.148,0,()=>{
        for(let i=0;i<Math.floor(w/.451);i++){
          const X=x-w*.5+.238+i*.448,Y=base+.955-.412*(i%2),n=i+id;
          box(X,Y,-.195,.394,.395,.045,black,'wood',0,0,.037*Math.sin(i));
          if(i===2){
            print('sleeve',X,Y,-.166,.351,.352);
            continue;
          }
          plane(X,Y,-.166,.351,.352,[0xb16447,0x896f51,0x4b6363][n%3],'cloth');
          cyl(X,Y,-.148,.133,.017,0x191614,'plain',14,pi/2);
          cyl(X,Y,-.132,.043,.017,0xe1bf76,'plain',8,pi/2);
        }
      });
      if(id===13)for(let i=0;i<5;i++){
        const a=.06*Math.sin(i),u=x-.43+i*.23,z=-.132+i*.031;
        const y=base+.17*Math.cos(a)+Math.abs(.1585*Math.sin(a));
        box(u,y,z,.317,.34,.027,[oak,steel,0x4e6867][i%3],'cloth',0,0,a);
        if(i===4)print('sleeve',u,y,z+.015,.307,.327,a);
        else if(i===2)brand(u,y,z+.015,.276,.095);
        else{
          cyl(u,y,z+.016,.125,.004,black,'plain',14,pi/2);
          cyl(u,y,z+.02,.04,.005,i?0x934633:0xc5a55f,'metal',9,pi/2);
        }
      }
      break;
    }
    case 14:{
      box(x+.611,(base+3.403)*.5,-.226,.058,3.403-base,.064,steel,'metal');
      for(let i=0;i<3;i++){
        const X=x+(i-1)*.837;
        box(X,2.238,-2.339,.687,1.038,.049,steel,'metal');
        plane(X,2.238,-2.308,.632,.996,0xbbcfcb,'glass');
      }
      // Helical enamel bands rolled around the spindle, trimmed to both
      // end caps. The exposed front uses the same rust finish as the pole.
      const drum=new T.CylinderGeometry(.081,.081,.624,8,18,true);
      const points=drum.attributes.position,shade=[];
      for(let j=0;j<points.count;j++){
        const t=j%9,v=Math.floor(j/9);
        const band=(t+v)%8;
        const col=new T.Color(band<2?0xb43425:band>=4&&band<6?0x284773:0xffedd4);
        col.multiplyScalar(v===0||v===18?.53:1);
        shade.push(col.r,col.g,col.b);
      }
      drum.setAttribute('color',new T.Float32BufferAttribute(shade,3));
      k.mesh(drum,x+.611,2.286,.012,0xffffff,'metal');
      for(let y of [1.947,2.621]){
        cyl(x+.611,y,.012,.096,.065,steel,'metal',10);
        box(x+.611,y,-.133,.047,.042,.239,steel,'metal');
      }
      break;
    }
    case 5:{
      for(let i=0;i<8;i++){
        const X=x-.96+i*.263,h=.37+r()*.38;
        const head=[0x914332,0x907757,steel,0x476366][i%4];
        box(X,2.905-h*.5,-.121,.048,h,.052,oak,'wood',0,0,.07);
        box(X+.035*(h-.157),2.984-h,-.121,.056,.158,.059,i%2?0x2a231d:head,'metal',0,0,.07);
        box(X-.035*h,2.895,-.121,.173,.093,.081,head,'iron',0,0,.07);
        box(X+.085-.035*h,2.902,-.121,.03,.068,.063,steel,'metal',0,0,.07);
      }
      box(x,2.886,-.189,w,.056,.092,0x634b38,'wood');
      for(let s of [-1,1])box(x+s*.964,3.179,-.191,.024,.555,.024,steel,'metal');
      break;
    }
    default:
      rack(k,id,x,w,base+.032,r,brand);
      rack(k,id,x,w,base+.461,r,brand);
      if(id===4||id===7)rack(k,id,x,w,base+.87,r,brand);
  }
}

// A second plane of merchandise gives the viewer a changing sight line
// as they pass the display. All fittings use the original material bank
// and are emitted separately so the fine parts can disappear at distance.
export function stockroom(k,id,x,width,base,sign,brand,r){
  const {box,cyl,plane,beam}=k;
  const w=width-.155,metal=0x938d81,wood=0x8e6543;
  const kitchen=id===0||id===3||id===9;
  const tint=[0x8e5941,0x827864,0x747e73,0x6a5751,0x627f83][id%5];
  box(x,2.327,-2.397,w,2.332,.054,kitchen?0xddd1b6:tint,kitchen?'tile':id%2?'timber':'concrete');
  box(x,1.474,-2.352,w,.599,.045,0x584739,'wood');
  box(x,1.792,-2.303,w,.043,.114,metal,'metal');
  // Return the sill into the dark room. The gap behind the glass used
  // to be just deep enough for a single row of display props.
  box(x,(base+1)*.5,-.344,w,base-1,.32,0x574333,'timber');
  box(x,base-.027,-.253,w,.054,.525,0xb29770,'wood');
  if([3,4,7,9].includes(id)){
    for(let side of [-1,1])box(x+side*(w*.5-.114),base+.462,-.231,.049,.932,.052,metal,'metal');
  }
  const u=x-w*.247,length=Math.min(w*.41,1.331);
  if(id!==0){
    box(u,3.057,-2.337,length+.048,.527,.061,0x4e3c2f,'wood');
    sign(u,3.057,-2.303,length,.489);
  }
  // One rail and a fluorescent lamp, including failed tubes.
  const lamp=x+.173*w;
  box(lamp,3.36,-1.105,1.289,.093,.221,0x9d9989,'metal');
  for(const s of [-1,1]){
    const live=id%3===0||s===1&&(id%2===0||id===11);
    box(lamp+s*.477,3.453,-1.105,.018,.132,.017,metal,'metal');
    box(lamp+s*.61,3.301,-1.105,.062,.077,.175,tint,'metal');
    box(lamp,3.298,-1.105+s*.05,1.179,.028,.033,
      live?(id===11?0xc3eeff:0xf7dfba):0xaea589,live?k.glow(0xffffff,1.6):'metal');
  }

  if(id===8||id===11)return;
  if(kitchen){
    // Steel counter, sliding doors, range hood and greasy tile splash.
    const cook=x+w*.214;
    box(x,1.449,-1.985,w-.058,.894,.682,metal,'metal');
    box(x,1.914,-1.986,w,.053,.737,steel,'metal');
    const n=Math.ceil(w/.716);
    for(let j=0;j<n;j++){
      const X=x+(j-(n-1)*.5)*(w-.09)/n;
      box(X,1.51,-1.639,w/n-.028,.66,.031,0x9e9d89,'metal');
      box(X,1.759,-1.601,.206,.027,.052,black,'metal');
    }
    if(id===0)return;
    box(cook,3.14,-2.071,.53,.796,.473,metal,'metal');
    box(cook,2.928,-1.959,1.394,.233,.819,steel,'metal');
    box(cook,2.804,-1.956,1.376,.044,.806,black,'iron');
    for(let i=-3;i<=3;i++)box(cook+i*.172,2.781,-1.931,.059,.024,.685,metal,'metal');
    for(const s of [-1,1]){
      const X=cook+.275*s;
      cyl(X,1.958,-1.891,.224,.029,black,'iron',9);
      cyl(X,2.048,-1.891,id===9?.105:.173,.166,metal,'iron',12,0,0,0,.203);
      if(id===9)beam([X,2.089,-1.726],[X+.084,2.238,-1.306],.048,.038,wood,'wood');
      else{
        cyl(X,2.145,-1.891,.204,.022,steel,'metal',12);
        cyl(X,2.182,-1.891,.038,.054,black,'metal',8);
      }
    }
    for(let j=0;j<5;j++){
      const X=u+(j-2)*.169,h=.197+r()*.098;
      cyl(X,1.941+h*.5,-1.858,.053,h,j%2?0x9d3d26:0xaa8043,'cloth',7);
      cyl(X,1.949+h,-1.858,.057,.041,0xdcbc84,'metal',7);
      brand(X,1.941+h*.5,-1.8,.082,.063,true);
    }
  }else if(id===14||id===6){
    // Enamel base, chrome footrest and split vinyl cushions.
    for(let j=-1;j<=1;j++){
      const X=x+j*.849;
      cyl(X,1.066,-1.193,.306,.134,metal,'metal',12);
      cyl(X,1.307,-1.193,.103,.358,steel,'metal',9);
      const dye=(id===14?[0x783628,0x64382c,0x954831]:[0x434c43,0x485355,0x343430])[j+1];
      box(X,1.559,-1.193,.553,.172,.529,dye,'cloth');
      box(X,1.864,-.949,.527,.506,.135,dye,'cloth',.134);
      box(X,2.158,-.903,.231,.111,.138,dye,'cloth');
      for(const s of [-1,1]){
        box(X+.074*s,2.103,-.914,.016,.054,.016,steel,'metal');
        k.plane(X+s*.218,1.863,-.878,.009,.441,0xb09e83,'cloth',.134);
      }
      for(let s of [-1,1]){
        box(X+s*.298,1.754,-1.167,.037,.394,.125,metal,'metal');
        box(X+s*.298,1.948,-1.191,.084,.055,.461,0x463832,'wood');
      }
    }
  }else if(id===13||id===15){
    // Propped sleeves and a small PA with exposed bass drivers.
    for(let s of [-1,1]){
      const X=x+s*(w*.5-.358);
      box(X,1.72,-1.901,.567,1.438,.552,0x312c2b,'wood');
      for(let i of [-1,0,1]){
        const y=1.624+.387*i,rad=i===1?.086:.175;
        cyl(X,y,-1.596,rad,.049,0x63564a,'iron',12,pi/2);
        cyl(X,y,-1.569,rad*.79,.03,black,'plain',12,pi/2);
        cyl(X,y,-1.544,rad*.32,.038,0x777169,'metal',9,pi/2);
      }
    }
    if(id===15){
      const X=x-.23;
      cyl(X,1.027,-.984,.202,.046,black,'metal',10);
      cyl(X,1.772,-.984,.017,1.464,metal,'metal',6);
      beam([X-.194,2.401,-.984],[X+.478,2.651,-.984],.021,.017,metal,'metal');
      cyl(X+.478,2.651,-.984,.049,.193,black,'metal',8,pi/2);
    }
  }else{
    const hardware=id===5;
    // Real depth between the shop-window stock and the last back shelves.
    for(let i=0;i<3;i++){
      const y=1.281+i*.489;
      box(x,y,-2.075,w-.162,.049,.553,wood,'wood');
      box(x,y,-1.786,w-.159,.041,.023,metal,'metal');
      for(let j=0;j<9;j++){
        if(r()<(i===0?.5:.18))continue;
        const X=x+((j-4)*.098+r()*.017)*w,z=-2.003+r()*.068;
        const h=.216+r()*.157;
        if(hardware||id===7){
          const d=hardware?.117:.068;
          cyl(X,y+.025+h*.39,z,d,h*.78,hardware?0xaf9e82:0x434231,'metal',7);
          cyl(X,y+.025+h*.89,z,hardware?d+.009:.033,h*.219,0xb48b46,'metal',7);
          brand(X,y+.025+h*.41,z+d+.002,d*1.49,h*.28,j%2,.40);
        }else{
          box(X,y+.025+h*.5,z,.176,h,.137,[0xc1ac82,0x597474,0x975141][j%3],'cloth');
          brand(X,y+.025+h*.52,z+.071,.159,.091,false);
        }
      }
    }
    for(let s of [-1,1])box(x+s*(w/2-.097),1.762,-2.167,.056,1.528,.137,metal,'metal');
  }
}
