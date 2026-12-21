// The trim follows the screen. Type, corner cuts and light points retain
// their proportions at every aspect ratio. All lettering is live SVG text.
const frost='#F4FBFF',ice='#1EFAFF',line='#55BACD'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const url=id=>'url(#tt-'+id+')'
const rect=(x,y,w,h,fill,opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${opacity}"/>`
const oval=(x,y,rx,ry,id,opacity=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${url(id)}" opacity="${opacity}"/>`
const path=(d,stroke=line,alpha=.46,width=.9,cls='')=>`<path d="${d}" class="${cls}" pathLength="1" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${alpha}"/>`
const dot=(x,y,r=1.2,fill=ice,alpha=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${alpha}"/>`
const text=(value,x,y,size,spacing=0,ink=frost,anchor='middle',face='Sora',extra='')=>
  `<text x="${x}" y="${y}" font-family="${face}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${spacing}" fill="${ink}" ${extra}>${value}</text>`
function paint(id,values,axis=''){
  const kind=axis==='radial'?'radialGradient':'linearGradient'
  const colors=values.map(([p,c,a=1])=>`<stop offset="${p}%" stop-color="${c}" stop-opacity="${a}"/>`).join('')
  return `<${kind} id="tt-${id}" ${axis==='radial'?'':axis}>${colors}</${kind}>`
}
function definitions(){
  const radial=(id,c,a)=>paint(id,[[0,c,a],[34,c,a*.42],[100,c,0]],'radial')
  return `<defs>
    ${paint('night',[[0,'#041017'],[22,'#020C10'],[60,'#06141A'],[100,'#020C11']],'x2="0" y2="1"')}
    ${paint('titanium',[[0,'#C6FBFF'],[11,'#2FABBD'],[27,'#A4EAF8'],[44,'#4BB1C1'],[65,'#B3F6FF'],[72,'#228798'],[87,'#8BEBFF'],[100,'#D3FBFF']],'x2=".98" y2=".39"')}
    ${paint('slice',[[0,ice,0],[30,ice,.27],[70,'#9DF6FF'],[100,ice,0]])}
    ${paint('bar',[[0,'#00FFF2'],[34,'#00DAD9'],[80,'#24F2FF'],[98,'#B0FFFF'],[100,'#FFFFFF']])}
    ${paint('core',[[0,'#00DEFF',0],[67,'#00FFFF',.11],[97,'#68FFFF',.55],[100,'#CFFFFF',.6]])}
    ${paint('stripe',[[0,'#4699B0',.02],[52,'#266680',.13],[100,'#4EB6D5',.04]],'x1="0" y1="1" x2="1" y2="0"')}
    ${radial('pool','#0B3D4D',.53)}${radial('blue','#2F8EB5',.34)}${radial('air','#32708B',.19)}
    ${radial('aqua','#00EDFF',.64)}${radial('glow','#00DFFF',.43)}${radial('hot','#68FCFF',1)}
    <pattern id="tt-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M-1 1L1-1M0 6L6 0M5 7L7 5" stroke="#E1FFFF" stroke-width=".75" opacity=".38"/></pattern>
    <filter id="tt-halo" x="-15%" y="-64%" width="130%" height="228%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7.4" result="bloom"/>
      <feFlood flood-color="#9DE9FF" flood-opacity=".65"/>
      <feComposite in2="bloom" operator="in"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`
}
function spark(x,y,s=1,angle=0,len=64,i=0){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
    <g class="bead" style="--delay:${-(i*1.77).toFixed(2)}s">
      ${oval(0,0,len+55,51,'glow',.68)}${oval(0,0,len+17,14,'aqua',.82)}
      ${oval(0,0,len+7,5,'hot',.89)}${oval(0,0,len,2.35,'hot')}
      ${rect(-len*.7,-1.24,len*1.4,2.48,'#ECFFFF')+rect(-len*.49,-1.78,len*.98,3.56,'#C8FFFF',.78)}
    </g></g>`
}
function field(w,h){
  return `<g class="night-surface">
    ${rect(0,0,w,h,url('night'))}
    ${oval(w*.49,h*.84,w*.55,h*.71,'pool',.67)}
    ${oval(w*.51,h*.42,w*.43,h*.42,'air',.6)}
    ${oval(w*.03,h*.09,w*.2,h*.22,'blue',.31)}
    ${oval(w*.995,h*.16,w*.19,h*.49,'blue',.83)}
    ${oval(w*.999,h*.78,w*.21,h*.43,'blue',.64)}
    ${oval(w*.046,h*.83,w*.20,h*.4,'blue',.28)}
    ${oval(w*.5,h*.93,w*.21,h*.15,'glow',.23)}
  </g>`
}
function frame(w,h,u,narrow){
  const l=Math.max(9,27*u),r=w-l,t=Math.max(12,33*u),b=h-Math.max(16,52*u)
  const cx=w/2,notch=Math.min(w*.14,225*u),k=u,cut=38*k
  const d=`M${l+cut} ${t}H${cx-notch-24*k}l${24*k} ${24*k}H${cx+notch}l${24*k} -${24*k}H${r-cut}L${r} ${t+cut}V${b-cut*1.15}L${r-cut*1.15} ${b}H${w*.755}l-${18*k} -${18*k}H${w*.284}l-${18*k} ${18*k}H${l+cut}L${l} ${b-cut}V${t+cut}Z`
  const a=l+16*k,e=r-11*k,edge=b-18*k
  const leftX=narrow?l+25*k:l+74*k,rightX=w-leftX
  const topLine=narrow?t+78*k:t+90*k
  const unit=Math.max(.49,Math.min(k,1.4))
  const side=narrow?'':`<g class="side-codes">
    <g transform="translate(${l+45*k} ${h*.322}) rotate(-90)">
      ${text('AM-NYC',0,0,11.6*k,3*k,'#B9E9F6')}
    </g>
    ${dot(l+42*k,h*.38,2.8*k)}${oval(l+42*k,h*.38,15*k,15*k,'glow',.5)}
    <g transform="translate(${r-38*k} ${h*.469}) rotate(90)">
      ${text('40.7202° N  ·  73.9857°W',0,0,13.6*k,1.74*k,'#B6E6EF','middle','IBM Plex Mono Medium','font-weight="500"')}
    </g>
    ${dot(r-36*k,h*.323,3*k)}${oval(r-36*k,h*.323,16*k,16*k,'glow',.64)}
  </g>`
  // Secondary facets have their own vanishing lines, separate from the frame.
  const lower=`M${r} ${b-346*k}L${r-330*k} ${b-72*k}H${r-167*k}L${r} ${b-242*k}Z`
  const upper=`M${r} ${t+38*k}L${r-104*k} ${t+139*k}V${t+356*k}l${21*k} ${21*k}v-${94*k}L${r} ${t+207*k}Z`
  let art=`<g class="facets">
    <path fill="${url('stripe')}" d="${lower} ${upper}"/>
    <path fill="#52D9F8" opacity=".032" d="M${e} ${b-174*k}l-${145*k} ${146*k}h${58*k}l${87*k} -${85*k}Z M${r} ${t+85*k}l-${66*k} ${68*k}v${65*k}l${66*k} -${67*k}Z"/>
    ${oval(e,b-82*k,164*k,196*k,'blue',.5)}
    ${oval(a,t+63*k,67*k,220*k,'blue',.48)}
    ${oval(a,b-45*k,76*k,250*k,'blue',.32)}
    ${oval(e,t+132*k,120*k,122*k,'blue',.78)}
    ${oval(l,t+154*k,19*k,176*k,'aqua',.23)}
    ${oval(r,t+121*k,17*k,173*k,'aqua',.58)}
    ${oval(r,b-146*k,22*k,212*k,'aqua',.34)}
    ${oval(a+120*k,b-12*k,150*k,47*k,'glow',.54)}
    ${oval(cx,edge,135*k,28*k,'glow',.71)}
    ${oval((a+leftX)/2,h*.464,62*k,140*k,'blue',.42)}
    </g>
    <g class="framework">
    ${path(d,url('titanium'),.94,1.06*unit,'perimeter')}
    ${path(`M${a} ${b-57*k}V${t+49*k}l${39*k} -${39*k}H${cx-notch-41*k} M${a} ${b-57*k}l${39*k} ${39*k}H${w*.281} M${w*.61} ${edge-25*k}H${e-93*k}l${93*k} -${93*k}V${t+48*k}`,line,.26,.9,'rail')}
    ${path(`M${a} ${h*.463}L${leftX} ${h*.401}V${topLine+79*k}L${leftX+82*k} ${topLine}H${w*.26} M${r} ${t+206*k}L${rightX} ${t+287*k}V${narrow?b-198*k:h*.617}L${r-329*k} ${b-72*k}H${Math.min(r-330*k,w*.62)}l-${50*k} ${49*k}`,url('titanium'),.53,.92,'rail')}
    ${path(`M${leftX+8*k} ${h*.763}V${b-75*k}l${23*k} ${23*k}H${w*.43} M${w*.741} ${t+119*k}l${46*k} -${46*k}H${r-24*k} M${r-94*k} ${t+103*k}v${74*k}l-${(narrow?22:68)*k} ${(narrow?22:68)*k}`,'#4BACCC',.25,.83,'rail')}
    ${path(`M${e} ${b-271*k}l-${94*k} ${96*k}v${72*k}l-${77*k} ${77*k}H${w*.864} M${r} ${b-115*k}l-${93*k} ${93*k}H${e-170*k}`,url('titanium'),.86,1,'rail')}
    ${path(`M${a} ${b-57*k}l${45*k} ${45*k}h${136*k}`,ice,.87,4.5*unit,'rail')}
    ${oval(a+104*k,b-12*k,130*k,22*k,'aqua',.78)}
    ${path(`M${l} ${t+cut}V${h*.3} M${r} ${t+cut}V${t+136*k} M${e} ${h*.737}V${h*.862}`,ice,.77,1.22,'rail')}
    </g>`
  const points=[
    [w*.172,t,1,0,110],[w*.512,t+24*k,.81,0,20],[w*.871,t,.78,0,34],
    [l,h*.258,1,90,57],[l,h*.766,.84,90,27],[a,h*.578,.68,90,26],
    [r,t+90*k,.98,90,47],[r,h*.506,.64,90,33],[r,h*.786,1,90,26],
    [w*.221,b-52*k,.63,0,41],[w*.5,edge,.93,0,28],[w*.888,b-23*k,.78,0,24],[w*.916,b,1.02,0,31]
  ]
  art+='<g class="rim">'+points.map(([x,y,q,angle,len],i)=>spark(x,y,unit*q,angle,len,i)).join('')+'</g>'
  let detail=''
  if(!narrow){
    for(let i=0;i<8;i++)detail+=rect(l+36*k,t+(96+i*13.4)*k,5*k,(i===0?5.7:i%3?2.15:3.7)*k,ice,i%3?.62:.95)
    for(let p of [.12,.898])detail+=path(`M${w*p-9*k} ${h*.173}h${18*k}m-${9*k} -${9*k}v${18*k}`,'#69D0E4',.55,.86)
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)detail+=dot(l+(114+j*16)*k,b-(156-i*14)*k,.84*k,ice,(i+j)%3===1?.86:.46)
    for(let i=0;i<13;i++)for(let j=0;j<2;j++)detail+=dot(w*.665+i*11*k,t+(90+j*10)*k,.82*k,ice,.73-.05*i)
  }
  for(let i=0;i<34;i++){
    detail+=dot(a+(i*7%9)*.6*k,t+(54+i*3.1)*k,.7*k,ice,i%6*.116)
    detail+=dot(a+(44+i*12.9)*k,t+(14+(i*7%6))*k,.74*k,ice,(i%4)*.084)
    detail+=dot(r-(286-i*3.7)*k,b-(77+i*3.7+i%6*4)*k,.79*k,ice,(i%5)*.101)
  }
  return art+`<g class="engraving">${side}${detail}</g>`
}
function identifiers(w,h,u,narrow){
  const y=Math.max(86*u,narrow?38:35),x=(narrow?65:107)*u
  const s=Math.min(Math.max(10,15*u),(w-2*x-(narrow?0:206*u))/26.8)
  const title=text('AFTER MANHATTAN',x,y,s,s*.257,frost,'start')
  const rail=`M${x} ${y+23*u}H${Math.max(x+s*27.9,w*.375)}l${27*u} -${27*u}H${w*.638}l${40*u} -${40*u}H${w-73*u}`
  let code=''
  for(let i=0;i<3;i++)code+=`<path d="M${i*15} 0h7l-13 16h-7Z" fill="${ice}"/>`+rect(69+i*22,3,8.5,8.5,'none').replace('fill="none"','stroke="#ADE5F0" fill="none"')
  return `<g class="identifiers">
    ${narrow?path(`M${x} ${y+19*u}H${w-x}`,line,.43,.82):path(rail,line,.32,.95,'rail')}
    ${rect(x,y+(narrow?18:22)*u,108*u,1.56*u,url('slice'))}
    ${title}
    ${narrow?'':`<g transform="translate(${w-216*u} ${y-15*u}) scale(${u})">${code}</g>`}
  </g>`
}

// Letter centers relative to each word, in the title's design coordinates.
function lettering(word,centers,x,y,scale,base){
  const letters=centers.map((center,i)=>
    text(word[i],center,0,94,0,'#FCFEFF','middle','Libre Baskerville',`class="glyph" style="--lag:${base+i*46}ms"`)
  ).join('')
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="lit-type" filter="url(#tt-halo)">${letters}</g></g>`
}
function masthead(w,h,u,split){
  const cx=w/2,cy=h*(split?.483:.449)
  const size=split?Math.min(w/1030,h/786):Math.min(w/1720,h/974)
  const baseline=cy-size*(split?0:24)
  let title=lettering('AFTER',[-170,-83,0,81,166],cx-(split?0:459*size),baseline-(split?124*size:0),size,450)
  title+=lettering('MANHATTAN',[-367,-263,-167,-68,22,103,184,265,354],cx+(split?0:248*size),baseline,size,710)
  const tip=cx-330*size,dy=u*27
  const distance=Math.max(0,tip-101*u)
  const font=split?Math.min(w/37,17):Math.min(w/46,Math.max(11.5,19.1*u))
  const labelY=cy+Math.max(h<390?26:31,61*u)
  const wings=`M${tip-distance*.8} ${labelY-dy}H${tip-distance*.21}l${dy} ${dy}H${tip}`
  const location=text('LOWER EAST SIDE  ·  MANHATTAN',cx,labelY,font,font*.38,'#FFE3A4','middle')
  return `<g class="masthead">
    <g class="title-mask">${title}</g>
    <g class="title-wings">
      ${split?'':path(wings,url('slice'),1,1.21,'bracket')+`<g transform="translate(${w} 0) scale(-1 1)">${path(wings,url('slice'),1,1.21,'bracket')}</g>`}
    </g>
    <g class="location-code">${location}</g>
  </g>`
}

export function dimensions(w,h){
  const narrow=w<700||w/h<.98
  const split=w/h<.93
  const u=Math.max(.42,Math.min(w/(narrow?830:1420),h/974))
  const width=Math.min(w*(narrow?.804:.736),Math.max(Math.min(580,w*.78),888*u))
  const height=clamp(40*u,28,62),cy=h*(split?.647:.654)
  const caption=clamp(20.4*u,Math.min(13,w*.033),26)
  return {w,h,narrow,split,u,width,height,cy,caption}
}
// Reserve a fixed pocket for all four characters of "100%". The bright
// edge can never cross the readout, even on a 320px portrait display.
export function tipAt(width,height,n){
  return height*.28+(width-height*2.84)*n/100
}
export function fillPath(width,height,n){
  const start=height*.28,end=tipAt(width,height,n)
  const half=height*.213,cut=Math.min(half,(end-start)*.35)
  if(!n)return 'M0 0'
  return `M${start} 0l${cut} -${half}H${end}l-${cut*1.78} ${half*2}H${start+cut}Z`
}
function gauge(box,n,caption){
  const {w,width,height,cy,u}=box
  const x=(w-width)/2,h=height*.5,c=h*.62
  const frame=`M0 -${h-c}L${c} -${h}H${width-c}L${width} -${h-c}V${h-c}L${width-c} ${h}H${c}L0 ${h-c}Z`
  const tip=tipAt(width,height,n)
  const px=width-height*.62
  const status=text(caption,width/2,h+box.caption*1.82,box.caption,box.caption*.119,frost,'middle','Sora','id="status"')
  return `<g transform="translate(${x} ${cy})" id="loading-bar" role="progressbar" aria-label="Loading the Lower East Side" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}">
    <defs><clipPath id="tt-track"><path d="${frame}"/></clipPath><clipPath id="tt-fill-mask"><path id="progress-clip" d="${fillPath(width,height,n)}"/></clipPath></defs>
    ${oval(width*.26,0,width*.38,75*u,'aqua',.23)}
    <g id="bar-light" opacity="${n>0?1:0}" transform="scale(${n/100} 1)">
      ${oval(width*.41,0,width*.53,height*.93,'aqua',.77)}
      ${oval(width*.25,0,width*.4,height*1.56,'aqua',.34)}
    </g>
    <g class="readout">
      <path d="${frame}" fill="#020B11" fill-opacity=".59" stroke="${url('titanium')}" stroke-width="1.1"/>
      <g id="glimmer" opacity="${n>0?1:0}" transform="translate(${tip} 0)">
        ${oval(-12*u,0,98*u,58*u,'glow',.62)}
      </g>
      <g clip-path="url(#tt-track)">
        <g id="ignition" opacity="${n>0?1:0}" transform="translate(${tip} 0)">
          ${oval(0,0,107*u,34*u,'glow')+oval(-8*u,0,34*u,17*u,'hot')}
        </g>
        <path id="progress" d="${fillPath(width,height,n)}" fill="${url('bar')}"/>
        <g clip-path="url(#tt-fill-mask)">
          ${rect(0,-h,width,height,url('hatch'),.39)}
          ${rect(0,-h,width,height,url('core'))}
          <g id="tip" transform="translate(${tip} 0)">${oval(-6*u,0,96*u,height*.55,'hot',.87)}${oval(-10*u,0,35*u,height*.63,'hot')}
            <path d="M0 ${-h*.426}l${-h*.76} ${h*.852}h${-h*.43}l${h*.76} ${-h*.852}Z" fill="#DAFFFF"/>
          </g>
          ${rect(0,-h*.42,width,1.15,'#DAFFFF',.62)}
          <g class="polish">${rect(-width*.31,-h,width*.31,height,url('slice'),.68)}</g>
        </g>
      </g>
      ${text(n+'%',px,height*.17,height*.56,.3,frost,'end','IBM Plex Mono Medium','font-weight="500" id="percent"')}
    </g>
    ${status}
  </g>`
}
export function titleArt(box,n=0,caption='Loading the waterfront…'){
  const {w,h,u,narrow,split}=box
  return `<svg xmlns="http://www.w3.org/2000/svg" class="intro-art" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="group" aria-label="After Manhattan, Lower East Side, Manhattan">
    ${definitions()}
    <g aria-hidden="true">
      ${field(w,h)}
      ${frame(w,h,u,narrow)}
      ${identifiers(w,h,u,narrow)}
      ${masthead(w,h,u,split)}
    </g>
    ${gauge(box,n,caption)}
  </svg>`
}
