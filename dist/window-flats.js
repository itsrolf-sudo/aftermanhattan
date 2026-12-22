// Six slatted screens and ten furnished rooms share the existing sash
// sheet. Coordinates below are in the 256 x 384 print cell. The air gap
// between a lowered shade and this back wall is real, even in the alleys.
export function shadeSlats(c,cloth,skew,r){
  c.save()
  c.translate(10,0)
  c.rotate(skew)
  for(let y=-24;y<=408;y+=8){
    c.fillStyle=cloth;c.fillRect(-36,y,320,7)
    c.fillStyle='#1b10115c';c.fillRect(-36,y+4,320,3)
    c.fillStyle='#ead8ac58';c.fillRect(-36,y,320,.86)
    for(const x of [36,201]){
      c.fillStyle='#17130994';c.fillRect(x,y,2,8)
      c.fillStyle='#f9e6bc5e';c.fillRect(x-1,y,1,8)
    }
    if(r()<.15){
      const x=19+r()*148
      c.fillStyle='#33282373';c.fillRect(x,y,75,3)
      c.fillStyle='#e7cd995c';c.fillRect(x+8,y+6,54,2)
    }
  }
  // The room-facing tape casts a soft displaced shadow. Dust builds
  // at the two ends of the slats where the strings run through them.
  for(const x of [36,201]){
    const grime=c.createLinearGradient(x-8,0,x+11,0)
    grime.addColorStop(0,'#3a1c1200')
    grime.addColorStop(.48,'#30191552')
    grime.addColorStop(1,'#31221800')
    c.fillStyle=grime;c.fillRect(x-8,-24,19,444)
    for(let j=0;j<27;j++){
      c.fillStyle='#29191373'
      c.fillRect(x+2,16*j+4,4,2);c.fillRect(x-3,16*j+12,4,2)
    }
  }
  c.restore()
  // Always sample the bottom rail, shortening a blind from the top.
  c.fillStyle='#49392e';c.fillRect(0,364,256,20)
  c.fillStyle=cloth;c.fillRect(0,366,256,9)
  c.fillStyle='#ceb991';c.fillRect(0,366,256,1.7)
  for(const x of [46,199]){
    c.fillStyle='#30231d';c.fillRect(x,367,4,6)
    c.fillStyle='#ceb991';c.fillRect(x,367,1.5,4)
  }
}

export function roomPrint(c,id,r){
  const dark='#17151a',iron='#2e2b2a',honey='#c79e66',ivory='#e2c899'
  const spines=['#5d775f','#9f5943','#8e723f','#49606b','#564037','#7f3030','#c1a178']
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function gradient(x,y,u,v,a,b){
    const g=c.createLinearGradient(x,y,u,v)
    g.addColorStop(0,a);g.addColorStop(1,b)
    return g
  }
  function oval(x,y,w,h,color,rot=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fill()
  }
  function line(x,y,u,v,color,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function board(x,y,w,h){
    rect(x-1,y+2,w+2,h+5,'#100e10a1')
    rect(x,y,w,h,gradient(x,y,x+w,y+h,'#855837','#382821'))
    rect(x+1,y+1,w-2,1.5,'#d4b380ac')
    for(let j=0;j<w*.12;j++)rect(x+r()*(w-20),y+r()*h,5+14*r(),1,'#2016174a')
  }
  function shelf(x,y,w){
    rect(x,y+3,w,24,gradient(0,y,0,y+27,'#100d0dc8','#100d0d00'))
    for(const u of [x+11,x+w-14])rect(u,y,5,17,iron)
    board(x,y,w,7)
  }
  function books(x,y,n){
    for(let j=0;j<n;j++){
      const h=28+23*r(),w=6+7*r()
      c.save();c.translate(x,y);if(j===n-1)c.rotate(.21)
      rect(1,-h,w,h,spines[Math.floor(r()*spines.length)])
      rect(0,-h,1.5,h,dark);rect(2,-h,1,h,'#eddfb380')
      rect(2,-h+6,w-3,1.3,honey)
      if(r()<.7)rect(2,-h+10,w-3,6,'#dbbf9573')
      rect(1,-4,w-2,1,honey)
      if((x|0)%3){
        rect(2,-h+16,w-3,2,'#251a16')
        rect(2,-h+19,w-3,1,honey)
      }
      c.restore()
      x+=w
    }
  }
  function jars(x,y,n){
    for(let i=0;i<n;i++){
      const h=17+27*r(),w=9+13*r()
      rect(x,y-h,w,h,gradient(x,0,x+w,0,i%2?'#967542':'#7a5242','#211a19'))
      rect(x+1,y-h*.73,w-2,h*.44,i%3?'#dfc59a':'#973f2d')
      rect(x+2,y-h*.61,w-5,2,iron)
      rect(x+2,y-h*.44,w-5,.91,iron)
      rect(x+2,y-h,2,h-1,'#fff0bd78')
      rect(x,y-2,w,2,'#100a087c')
      rect(x+w-2,y-h,2,h-1,'#120e0ba1')
      rect(x+.6,y-h-2,w-1,4,i%2?iron:'#806248')
      rect(x+1,y-h-2,w-3,1,honey)
      x+=w+3
    }
  }
  function poster(x,y,w,h,night=false){
    board(x-4,y-4,w+8,h+8)
    rect(x,y,w,h,ivory)
    const ink=night?'#262931':'#4a392d'
    rect(x+5,y+5,w-10,h-10,gradient(x,y,x,y+h,night?'#514b48':'#907e67',night?'#c58754':'#d5bd95'))
    const max=y+h-8
    for(let u=x+6;u<x+w-11;u+=5){
      const k=(.12+r()*.39)*(h-10)
      rect(u,max-k,5,k,ink)
      if(r()<.25)rect(u+2,max-k-8,1,9,ink)
      for(let j=0;j<k-3;j+=4)if((u+j)%3<1)
        rect(u+1,max-k+j+1,1.7,2,night?'#d6a356':'#a68558')
    }
    rect(x+5,max,w-10,3,ink)
    line(x-3,y+h+4,x+w+3,y+h+4,'#271c18',2)
  }
  function ivy(x,y){
    rect(x-15,y-23,30,23,gradient(x-18,y,x+12,y,'#c08052','#4a2e20'))
    rect(x-17,y-26,34,6,'#904e30');rect(x-17,y-26,34,1,honey)
    for(let n=0;n<4;n++){
      let a=x,b=y-24,dir=n%2?1:-1
      for(let j=0;j<9;j++){
        const u=a+dir*(6+4*r()),v=b+(j-3)*3-3*r()
        line(a,b,u,v,'#3e4426',2)
        oval(u,v,9,4+r()*2,j%3?'#5b622d':'#868348',r()*2)
        a=u;b=v
      }
    }
  }
  function lamp(x,y){
    oval(x,y-2,23,4,dark);rect(x-3,y-65,6,63,iron);rect(x-2,y-65,2,58,honey)
    c.beginPath();c.moveTo(x-34,y-51);c.lineTo(x-19,y-92)
    c.lineTo(x+19,y-92);c.lineTo(x+34,y-51);c.closePath()
    c.fillStyle=gradient(x-28,0,x+34,0,'#e9c794','#8a5c39');c.fill()
    for(let i=-3;i<=3;i++)line(x+i*5,y-92,x+i*9,y-51,'#49261661',1.6)
    oval(x,y-51,34,3,'#503828');rect(x+24,y-51,1,17,honey)
    oval(x+24,y-33,2,3,iron);oval(x,y-93,3,3,honey)
  }
  function radio(x,y){
    line(x+63,y-41,x+84,y-116,'#60554b',2)
    board(x,y-48,71,46)
    rect(x+4,y-44,63,38,iron)
    rect(x+7,y-40,56,9,honey)
    for(let t=0;t<12;t++)rect(x+8+t*4.5,y-39,1,4+t%4,dark)
    for(let t=0;t<7;t++)rect(x+7,y-28+t*3,33,1,'#9b8366')
    for(const u of [48,59]){oval(x+u,y-18,5,5,dark);oval(x+u-1,y-19,3,3,'#836b4d')}
  }
  function closet(x,w){
    rect(x-6,48,w+12,336,dark)
    rect(x+4,54,w-8,330,gradient(x+3,0,x+w-6,0,'#a16e44','#241a19'))
    rect(x,52,w*.73,332,'#392b24')
    for(const y of [76,254]){
      board(x+6,y,w*.73-13,128)
      rect(x+10,y+4,w*.73-21,118,'#453227')
    }
    board(x-9,43,w+18,13)
    oval(x+w*.69,231,4,5,honey)
  }

  rect(0,0,256,384,gradient(0,0,213,328,'#a882617f','#9b887147'))
  rect(0,0,256,98,gradient(0,0,0,98,'#100d0da8','#20140d00'))
  board(-2,27,264,7)
  for(let j=0;j<53;j++)rect(r()*254,35,2+r()*8,r()**3*134,'#2219180f')
  rect(0,284,256,100,iron);board(-4,278,266,8)
  // Ten distant back walls at one common scale. All apparent practicals
  // are fabric and reflected daylight, with no emissive pass.
  switch(id){
    case 6:
      poster(84,67,91,121);shelf(4,253,232);books(36,253,6);ivy(175,253)
      break
    case 7:
      rect(25,41,233,343,'#32241c')
      for(const [y,x,n] of [[110,51,9],[177,103,12],[244,43,5],[311,68,11]]){
        shelf(22,y,236);books(x,y,n)
      }
      radio(112,244);board(26,42,8,340)
      break
    case 8:
      closet(171,95);poster(53,83,65,87,true)
      board(-4,297,178,92);lamp(119,297);books(24,297,4)
      break
    case 9:
      shelf(16,128,226);jars(40,128,8);shelf(31,198,184);jars(55,198,6)
      board(0,285,256,99);rect(81,247,70,38,iron);rect(65,250,99,4,dark)
      oval(115,245,36,7,'#827160');rect(109,232,13,9,dark)
      break
    case 10:
      poster(54,118,85,54);poster(76,193,63,51,true)
      poster(159,118,59,71);shelf(12,316,212);radio(108,316)
      break
    case 11:
      board(16,73,214,12);ivy(139,73)
      shelf(9,216,241);ivy(96,216);jars(157,216,3)
      shelf(12,310,237);ivy(163,310);ivy(66,310)
      break
    case 12:
      closet(26,106);poster(156,100,56,77)
      shelf(129,265,130);jars(148,265,5)
      break
    case 13:
      poster(88,61,117,92,true)
      board(18,273,220,111);lamp(62,273);books(144,273,7)
      break
    case 14:
      poster(18,92,68,48,true)
      line(5,167,261,129,dark,2)
      for(let i=0;i<4;i++){
        c.save();c.translate(52+i*44,160-6.5*i);c.rotate(.24*r()-.18)
        rect(-12,0,26,35,ivory);rect(-10,2,22,26,i%2?'#947554':'#676254')
        oval(-3,13,4,4,dark);oval(3,15,3.5,3.5,dark)
        oval(-3,24,7,6,dark);oval(4,25,6,5,dark)
        rect(-2,-6,5,11,honey);c.restore()
      }
      shelf(0,300,212);radio(63,300);books(153,300,4)
      break
    case 15:
      shelf(36,157,229);ivy(195,157);books(49,157,6)
      board(-4,222,192,10)
      for(let i=0;i<26;i++)rect(46+i*5,233,5,156,i%2?'#7c4833':'#5d3528')
      for(let j=0;j<5;j++)rect(46,242+j*27,130,5,j%2?'#c39b72':'#342f2c')
      break
  }
  // Faded paint on the side facing the sash and the dark return where
  // the wall meets the lintel. All folds of daylight remain reflected,
  // so an abandoned room goes dark at night along with its neighbours.
  const from=id%3===1?256:0,to=256-from
  rect(0,0,256,384,gradient(from,25,to,90,'#100d11b5','#20100600'))
  rect(0,0,256,384,gradient(25,8,66,360,'#07060549','#8d633710'))
  for(let i=0;i<5;i++){
    const u=from+(i+1)*(to-from)*.151
    line(u,0,u+17,384,'#efdab30d',15)
  }
}
