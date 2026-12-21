// Shared monoline glyphs on a 24-unit grid. Control geometry and callouts
// use the same paths, including the touch variant of the navigation sheet.
export const glyphs={
  mouse:'M4 9a8 8 0 0 1 16 0v6a8 8 0 0 1-16 0ZM4 11h16M12 1v10',
  run:'M15 3.5a2.3 2.3 0 1 1 4.6 0 2.3 2.3 0 1 1-4.6 0ZM5.5 8.7l3-3 5.2 1.5 3.5 4.1 4.3-1.7M13.4 7.3l-4.1 6.6 5 2.1-1.9 6.4M8.9 15l-2.4 3.4-5.5-.5M2 11.5h4M1 14h3',
  jump:'M12 21V3m-8 8 8-8 8 8',
  hand:'M6.9 13.7 4 10.8c-1.5-1.4-3.8.3-2.6 2l4.9 7.6c1.3 1.8 2.9 2.4 5 2.4h3.4c4 0 5.9-3.2 5.9-7.3v-8a1.7 1.7 0 1 0-3.4 0v3.4-6.7a1.7 1.7 0 1 0-3.4 0v5.3-7a1.7 1.7 0 1 0-3.4 0v7-5a1.75 1.75 0 1 0-3.5 0Z',
  camera:'M2 5.5h14.4v13H2zM16.4 10 23 6v12l-6.6-4',
  phone:'M7.5 1.5h9A2.5 2.5 0 0 1 19 4v16a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 20V4a2.5 2.5 0 0 1 2.5-2.5ZM10.5 4h3M10 19.5h4',
  controls:'M10 2h4l.6 2.8 2.3 1.3 2.8-.8 2 3.5-2.1 2V13l2.1 2.2-2 3.5-2.8-.8-2.3 1.3L14 22h-4l-.7-2.8-2.2-1.3-2.8.8-2-3.5L4.4 13v-2.2l-2.1-2 2-3.5 2.8.8 2.2-1.3ZM8.6 12a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0',
  screen:'M1.5 3.5h21V17h-21zM12 17v4m-4 0h8',
  layers:'m1.5 8 10.5-5 10.5 5L12 13zM1.5 12l10.5 5 10.5-5M1.5 16l10.5 5 10.5-5',
  motion:'M6 5.8h4l1.5-2h5l1.5 2h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6M10 12.8a4 4 0 1 0 8 0 4 4 0 0 0-8 0M3 9h3m-5 3.8h4M3 16.6h3',
  blur:'M12 2a10 10 0 0 1 0 20ZM8.5 4h.5M4 8h5M1 12h8M4 16h5M8.5 20h.5',
  weather:'M6 15H5a4 4 0 1 1 .6-7.95A6.8 6.8 0 0 1 18.7 8a3.52 3.52 0 0 1 .1 7H18M9.5 13.5l-2 4.8M14.3 13.5l-3.6 8.7m6-4.8-1.3 3.1',
  clock:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM12 6v6l4.4 2.6',
  sound:'M2.5 11v2M7 7v10m5-15v20m5-15v10m4.5-6v2',
  left:'m15.5 4.5-7.5 7.5 7.5 7.5',
  right:'m8.5 4.5 7.5 7.5-7.5 7.5',
  close:'M4 4l16 16M20 4 4 20',
  full:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
  restore:'M9 3v6H3M21 9h-6V3M3 15h6v6m6 0v-6h6',
  play:'m6.5 3.5 13 8.5-13 8.5Z',
  stick:'M2.5 12a9.5 9.5 0 1 1 19 0 9.5 9.5 0 1 1-19 0M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
  look:'M1 12Q12-4.5 23 12 12 28.5 1 12ZM8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
  ladder:'M6 2v20M18 2v20M6 5h12M6 10h12M6 15h12M6 20h12',
  water:'M2 8q2.5-3 5 0t5 0 5 0 5 0M2 15q2.5-3 5 0t5 0 5 0 5 0',
  door:'M2 21h20M5 21V3h14v18M5 3l9 2v16m-3-9v1',
  pointer:'M5 2v17l4.4-4 4.3 7 3.2-2L13 13h6Z'
}
export function icon(name,x=12,y=12,size=24,ink='#F2F6F8',stroke=1.42) {
  return `<path d="${glyphs[name]}" transform="translate(${x-size/2} ${y-size/2}) scale(${size/24})" stroke="${ink}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
}
export const palette={night:'#080F14',graphite:'#111D24',cyan:'#48E9F5',white:'#F2F6F8',gray:'#94A5AE',steel:'#34464F',warning:'#F4BB77',critical:'#F18B82'}

// All highlights are short gradients or thin strokes. No framebuffer reads,
// full-screen filters or blur on the moving scene behind the interface.
const {cyan,white,night,graphite,steel}=palette
const stops=values=>values.map(([at,ink,alpha=1])=>`<stop offset="${at}%" stop-color="${ink}" stop-opacity="${alpha}"/>`).join('')
const linear=(id,values,axis='')=>`<linearGradient id="${id}" ${axis}>${stops(values)}</linearGradient>`
const radial=(id,ink,alpha)=>`<radialGradient id="${id}">${stops([[0,ink,alpha],[36,ink,alpha*.37],[100,ink,0]])}</radialGradient>`
const vertical='x2="0" y2="1"',oblique='x2="1" y2="1"'
export function paints(){
  return [
    // Confine the two soft halos to the title and selected tab. The low
    // tier disables both filters and keeps the luminous vector edges.
    ...['title','tab'].map((kind,i)=>`<filter id="${kind}-light" x="-24%" y="-65%" width="148%" height="230%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="${i?5:6}" result="soft"/>
      <feComponentTransfer in="soft" result="halo"><feFuncA type="linear" slope="${i?.82:.54}"/></feComponentTransfer>
      <feMerge><feMergeNode in="halo"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`),
    linear('shield',[[0,graphite,.95],[18,night,.967],[45,'#060D11',.962],[73,'#09141A',.94],[100,graphite,.81]],oblique),
    linear('facet',[[0,'#98DAE3',.09],[11,graphite,0],[40,night,0],[71,'#7FA9B8',.047],[81,night,0],[100,'#529DAE',.1]],'x1="0" y1="0" x2="0.89" y2="0.52"'),
    linear('alloy',[[0,'#BDFAFF',.81],[12,'#6C96A4',.43],[30,'#E0F7FF',.82],[46,steel,.95],[55,'#DAF8FF',.9],[75,'#658493',.38],[92,'#D6F7FF'],[100,cyan]],oblique),
    linear('bus',[[0,cyan,.1],[10,cyan],[25,cyan,.54],[36,cyan,0],[71,cyan,.06],[89,cyan,.75],[100,white]]),
    linear('silver',[[0,'#D7F3FC',.82],[21,'#A0C3CA',.4],[65,'#9AB0B4',.15],[100,'#CEE6EB',.85]],oblique),
    linear('rule',[[0,'#ABCED6',.56],[26,'#85E4F2',.66],[53,'#637F8C',.4],[86,'#BCE5EF',.61],[100,'#BCCDD1',.14]]),
    linear('lens',[[0,'#496171',.16],[52,'#0A1115',.42],[100,'#375468',.12]],vertical),
    linear('charged',[[0,'#20DCFB',.34],[18,'#137F9E',.16],[51,'#06151D',.65],[90,'#31D7FA',.16],[100,cyan,.38]],vertical),
    linear('edge',[[0,'#59F6FF'],[40,'#49EAF6'],[63,'#D7FFFF'],[96,'#1DBCCA'],[100,'#65F9FF']]),
    linear('cap',[[0,'#4A6576',.52],[45,'#0F1D26',.42],[92,'#21353E',.7],[100,'#7893A3',.38]],vertical),
    linear('litSwitch',[[0,'#041015'],[48,'#054755'],[100,'#22E9F7']]),
    linear('sweep',[[0,cyan,0],[45,cyan,.12],[60,'#C3FFFF',.38],[72,cyan,.11],[100,cyan,0]],'x1="0" y1="0" x2="1" y2="0.24"'),
    radial('haze','#49E7FF',.215),radial('pearl','#C5DEFA',.15),radial('glint','#48EEFF',.68),

  ].join('')
}

export const path=(d,stroke,opacity=1,width=1)=>`<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" fill="none"/>`
export const oval=(x,y,rx,ry,id)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`
const pin=(x,y,r=1,color=cyan)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
export function flare(x,y,scale=1,rot=0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">`+
    oval(0,0,57,13,'glint')+oval(0,0,7,30,'haze')+
    oval(0,0,52,2.25,'glint')+oval(0,0,12,1.5,'pearl')+pin(0,0,1.4,white)+'</g>'
}
export const cut=(w,h,t=14,b=t)=>`M${t} 0H${w-6}L${w} 6V${h-b}L${w-b} ${h}H6L0 ${h-6}V${t}Z`
export function frame(w,h,compact=false){
  const k=compact?.68:1
  const c=Math.round(24*k),q=Math.round(c*.75),r=w-.9,f=h-1
  const shape=`M${c+1} 1 H${r-q} L${r} ${q+1} V${f-c*1.33} L${r-c*1.33} ${f} H${c+3} L1 ${f-c-2} V${c+1}Z`
  const rail=`M-8 173V18L17 -7H${w*.51}`
  const tail=`M13 ${h-44}l25 26H${w*.42}q14 0 24 8t19 7H${w-26}l27-28v-122`
  let art=`<defs>${paints()}<clipPath id="shell"><path d="${shape}"/></clipPath></defs>
  <g clip-path="url(#shell)">
    <path d="${shape}" fill="url(#shield)"/><path d="${shape}" fill="url(#facet)"/>
    ${oval(w*.69,-10,w*.5,114,'pearl')}${oval(w+10,h-35,w*.46,210,'haze')}
    ${oval(50,20,93,80,'haze')}${oval(w*1.01,h*.32,94,224,'pearl')}
    ${oval(w*.22,h-8,200,69,'haze')}${oval(0,h*.51,42,h*.38,'pearl')}
    ${oval(w-22,h-25,132,30,'pearl')}
    <path d="M${w-137} 2H${w}V${h*.22}l-26 34V95L${w-77} 12Z" fill="#B2E8F6" fill-opacity=".023"/>
    <path d="M${w} ${h*.46}l-42 48v62l-63 75v82l105-122Z" fill="#8BCBEB" fill-opacity=".036"/>
    ${path(`M${w-219} 3h121l11 11h38l12 12h46 M34 44V24H${w*.30} M33 41v119l-19 23V${h-131}l21 20v56l17 18h${w*.4}`, '#8CDCE9',.14,.85)}
    ${path(`M0 ${h*.46}l18 18v79q0 8 6 14t7 12v${h*.2}l24 22 M1 ${h-221}l10 13v${k*97}q0 12 8 21l26 27q10 10 26 10H${w*.4}`,'#90B8CB',.18,.85)}
    ${path(`M${w*.6} 2h148l13 11H${w-39}`,'#F1FFFF',.26,.65)}
    ${path(`M${w-3} 63l-45 52q-16 20-35 20h-123M${w-2} 77l-40 45q-13 15-28 15h-59`, '#73A7BA',.28,.8)}
    ${path(`M${w*.075} ${h-32}H${w*.48}q19 0 28 8t25 8h36`, '#A1CADA',.22,.9)}
    ${path(`M${w*.50} ${h-45}q14 0 24 8t23 8H${w-118}q9 0 17-9l95-106M${w-10} ${h-159}l-100 112`, '#67DAEF',.18,.8)}
    ${path(`M${w-82} ${h-10}l72-85v-95M${w-69} ${h-2}l57-69M${w-5} ${h-206}v-221`, '#A8E5FE',.26,1)}
    ${path(`M${w-4} ${h-395}l-40 44v55l-56 67v24`,'#8EF6FF',.18,.9)}
  </g>`
  if(!compact){
    // A fine ruler and three banks of etched contacts along the inner spine.
    art+=`<g clip-path="url(#shell)" fill="#98EDFF">`
    for(const [i,start] of [48,h*.28,h*.60].entries()){
      art+=`<g opacity=".7">${pin(17,start,1.3)}${pin(31,start-4,.8,white)}`
      for(let n=0;n<22;n++){
        const y=start+8+n*(i?3.8:4.6),a=(n*7+i*3)%11
        art+=`<rect x="${14+a%3}" y="${y}" width="${a%5+1}" height="${a===3?3:a%2+.55}" opacity="${a%3*.28+.26}"/>`
      }
      art+='</g>'
    }
    let grid=''
    for(let n=0;n<7;n++){
      grid+=`M${w-12-9*n} ${h-389+12*n}v114M${w-12} ${h-384+n*18}l-54 69`
    }
    art+=path(grid,'#92CADD',.17,.65)
    for(let j=0;j<4;j++){
      const y=h*.42+j*8
      art+=path(`M${w-175} ${y}h${45+6*j}q24 0 35-22l33-63q10-17 23-27l45-32`,'#8DB5CB',.13+j*.03,.7)
    }
    for(let j=0;j<120;j++){
      const x=((j*73.74)%1)*w,y=((j*29.331)%1)*h
      if(x>w-64||x<48||y<39||y>h-59)art+=pin(x,y,.35+(j%5)*.11,'#B4F3FF')
    }
    art+='</g>'
  }
  // Separated metal and illuminated traces along the beveled perimeter.
  art+=path(shape,'url(#alloy)',.96,1.15)+path(rail,'url(#bus)',.84,.96)
  art+=path(`M-5 86V27L23 -2h35l24 24h83L141-2H59 M${w*.48} -7H${w-17}l24 24v194`,'#8AC7D9',.27,.8)
  art+=path(tail,'url(#bus)',1,1.55)
  art+=path(`M1 ${h*.26}v66M${w-1} ${h*.18}v69 M${w-1} ${f-209}v${h*.112}M${w*.112} ${f}h${w*.114}`,'#D4FAFF',.72,1.4)
  if(!compact)art+=pin(16,39,2.65)+pin(31,54,1)+pin(16,151,1.95)+path('M31 43v11M31 120v13',cyan,.46)
  art+=path(`M1 75V${c+1}L${c+1} 1h124 M14 ${h-44}l25 26h88 M${w-111} ${f}h79l31-32v-94`,cyan,.91,1.7)
  art+=path(`M1 ${h*.515}v${h*.24}M${w-1} ${h*.57}v${h*.33}M${w*.65} 1h${w*.24}`,white,.52,1.3)
  art+=`<g class="flares">${flare(w*.098,-7,.53)}${flare(w*.23,-7,.86)}
    ${flare(w*.51,-7,.39)}${flare(w*.80,1,.7)}${flare(1,74,.62,90)}
    ${flare(17,39,.28)}${flare(1,h*.52,.42,90)}
    ${flare(w*.47,h-18,.8)}${flare(w*.89,h-1,.84)}${flare(r,h-42,1.4,90)}
    ${flare(r,h*.63,.74,90)}${flare(r,h*.32,.58,90)}</g>`
  art+=`<path class="ignite" d="${shape}" fill="none" opacity="0" stroke="${cyan}" stroke-width="1.4" pathLength="1"/>`
  return art
}
