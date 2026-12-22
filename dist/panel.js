import {icon,frame,cut,flare,path,palette,oval} from './instruments.js'

const {white,cyan,gray,steel,graphite}=palette
const display='Orbitron',body='Sora',mono='IBM Plex Mono Medium'
export const positions=['Dock','Rooftop','Bodega','Café','Shelter','Dive']
export const cameraModes=['Off','Reduced','Low','Standard','High']
export const blurModes=['Off','Low','Standard']
export const weatherModes=['Dynamic','Rain','Storm','Clear','Scattered','Cloudy','Overcast','Fog']
export const timeModes=['Cycle','Dawn','Day','Sunset','Night']
export const modes=['Auto','Performance','Balanced','High']
const routes=[
  ['Take the left walkway to the ladder beside the','bodega. On each landing, follow the wall to the','next flight. Look for more ladders on the rear','walkways.'],
  ['Walk under the canopy and around the solar','panels. Follow the aisle beside the water tower','to the ladder at the back of the roof. It leads','down to the rear walkway.'],
  ['Follow the aisle past the deli case to the','storeroom. Turn around for the glass door.','Outside, go right for the apartments or left','for the ladder to the rooftop garden.'],
  ['Look behind the coffee bar for the skiff crew’s','battery station. Step outside and turn right','along the dock. Take the next bridge to the','shops on the opposite bank.'],
  ['Orchard House is behind the starting dock.', 'Use the beds to rest until dawn. The station','by the bunks shows live cameras. Climb the', 'stairs past the kitchen to reach the roof.'],
  ['Hold C or Ctrl to dive. Swim forward to reach','the yellow cab beneath the streetlights. Hold','Space to surface. On a controller, hold B to','dive and A to rise.']
]
const brief=[
  ['Take the left walkway to the', 'ladder beside the bodega.', 'Follow the wall on each landing.'],
  ['Go around the solar panels.', 'Pass the water tower to find', 'the ladder at the back.'],
  ['Walk past the deli case to the', 'storeroom. Turn around to find', 'the glass door to the dock.'],
  ['Check the café’s back room for','the boat crew’s supplies. Face the','window to look across the canal.'],
  ['Rest in a bunk until dawn. Look','for the monitors by the beds or','take the stairs past the kitchen.'],
  ['Hold the down arrow to dive.', 'Swim toward the sunken taxi.', 'Hold the up arrow to surface.']
]
const bindings=[
  ['mouse','Walk & look',['W','A','S','D','/','Mouse']],
  ['run','Run & crouch',['Shift','+','C','or','Ctrl']],
  ['jump','Jump & mantle',['Space']],
  ['hand','Interact',['E','or','Gamepad X']],
  ['phone','Field phone',['P','or','D-pad ↑']],
  ['camera','Switch viewpoint',['1','2','3','4','5','6']],
  ['controls','Controls',['H']]
]
const gestures=[
  ['stick','Move','Left stick'],
  ['look','Look','Drag the scene'],
  ['jump','Jump & mantle','Tap the arrow'],
  ['hand','Interact','Tap the prompt'],
  ['phone','Field phone','Tap phone icon']
]
const a11y=t=>t.replaceAll('&','&amp;').replaceAll('"','&quot;')
function label(x,y,t,s=14,ink=white,tracking=0,font=body,anchor='start',baseline=.35) {
  const weight=font===mono?500:400
  return `<text x="${x}" y="${y+baseline*s}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}" font-size="${s}" letter-spacing="${tracking}" fill="${ink}">${a11y(t)}</text>`
}
const line=(x,y,x2,ink='url(#rule)',alpha=.86)=>path(`M${x} ${y} H${x2}`,ink,alpha,.95)
function rule(x,y,x2,i){
  // A gradient needs a nonzero bounding box, even on a one-pixel rule.
  return `<rect x="${x}" y="${y-.5}" width="${x2-x}" height="1" fill="url(#rule)"/>`+(i===1?flare(x+(x2-x)*.34,y,.45):'')
}
function control(id,description,x,y,w,h,content,attrs='',role='button'){
  // The hit area stays rectangular and covers the spaces around narrow glyphs.
  return `<g id="${id}" class="command" role="${role}" aria-label="${a11y(description)}" tabindex="0" transform="translate(${x} ${y})" ${attrs}>
    <rect width="${w}" height="${h}" fill="transparent" pointer-events="all"/>
    <g class="feedback" aria-hidden="true" pointer-events="none">${content}</g>
    <path class="focus-ring" d="${cut(w-4,h-4,7)}" transform="translate(2 2)" fill="none" stroke="${cyan}" stroke-width="1.7" opacity="0" pointer-events="none"/>
  </g>`
}
function tool(id,name,desc,x,y,size=46){
  const d=cut(size-10,size-10,8)
  return control(id,desc,x-size/2,y-size/2,size,size,
    `<path class="hot" transform="translate(5 5)" d="${d}" opacity="0" fill="url(#charged)" stroke="${cyan}"/>`+
    icon(name,size/2,size/2,name==='close'?24:21,name==='close'?white:'#C1D5DF',1.72))
}
function viewpoint(i,x,y,w,h,selected,small,tight){
  const active=selected, c=small?12:19, d=cut(w,h,c,c*.8)
  const num='0'+(i+1),name=positions[i].toUpperCase()
  const s=small||tight?Math.min(13,(w-7)/(tight?5.92:8.1)):Math.min(15.4,(w-6)/8.45)
  const offset=tight?0:small?13:19
  const cx=w/2+offset*.86,ny=tight?h*.295:h*.5,ty=tight?h*.704:h*.50
  const tx=tight?w/2:cx-[2.82,4.14,4.02,2.85,4.25,2.87][i]*s
  const clip='blade'+i
  const top=active?'url(#edge)':'url(#silver)'
  const content=`
    <defs><clipPath id="${clip}"><path d="${d}"/></clipPath></defs>
    ${active?oval(w*.48,2,w*.67,15,'haze')+oval(w*.37,h,w*.71,23,'haze'):''}
    <path d="${d}" fill="url(#lens)" stroke="${top}" stroke-width="${active?1.55:1.02}"/>
    <g class="${active?'selected':'hot'}" ${active?'filter="url(#tab-light)"':''} opacity="${active?1:0}">
      <path d="${d}" fill="url(#charged)" stroke="${cyan}" stroke-width="1.45"/>
      <path d="M2 ${h-5}h${w*.12}l4 4H6ZM${w-22} ${h-1}l5-4h7l-4 4Z" fill="${cyan}"/>
      ${line(7,h-.6,w*.36,cyan,1)}
      ${flare(w*.81,1,.35)}${flare(w-18,h-1,.43)}
      <g clip-path="url(#${clip})"><rect class="sweep" x="${-w}" width="${w}" height="${h}" opacity="0" fill="url(#sweep)"/></g>
    </g>
    ${label(tx,ny,num,tight?12:s,cyan,.25,mono,'middle')}
    ${label(cx,ty,name,s,white,small?.46:1.05,body,'middle')}`
  return control('place'+i,'Go to '+positions[i],x,y,w,h,content,`aria-pressed="${active}" aria-keyshortcuts="${i+1}"`)
}
function keycap(x,y,w,h,value,s) {
  if(['+','or','/','Mouse'].includes(value))return label(x+w/2,y,value.toUpperCase(),s*.92,value==='or'?gray:white,.36,body,'middle')
  const d=`M${x+4} ${y-h/2}h${w-8}l4 4v${h-8}l-4 4h-${w-8}l-4-4v-${h-8}Z`
  return `<path d="${d}" stroke="#B4D5E3" stroke-opacity=".95" fill="url(#cap)" stroke-width="1.1"/>`+
    line(x+4,y-h/2+1.6,x+w*.64,'#E6FCFF',.18)+
    label(x+w/2,y,value.toUpperCase(),s,white,.38,mono,'middle',.34)
}
function instructions(x,y,width,span,touch=false,small=false,largeLabels=false){
  const rows=touch?gestures:bindings
  const dy=span/rows.length
  const size=small?Math.max(10.6,Math.min(width*.039,14.2,dy*.72)):largeLabels?15.1:14.05
  const cx=x+width*(small?.037:.035),tx=x+width*(small?.104:.143)
  const keys=x+width*(small?.527:.55),avail=x+width-keys
  const sy=Math.min(1.07,dy/38)
  let s=''
  for(let i=0;i<rows.length;i++){
    const [symbol,text,cap]=rows[i],cy=y+(i+.5)*dy
    s+=`<g role="group" aria-label="${a11y(text+', '+(touch?cap:cap.join(' ')))}">`
    s+=icon(symbol,cx,cy,small?Math.min(25,width*.069,dy*.85):Math.min(30,dy*.73),white,1.39)
    const short=small&&width<414&&text==='Switch viewpoint'?'Viewpoint':text
    s+=label(tx,cy,short.toUpperCase(),size,white,small?.21:.52)
    if(touch)s+=label(x+width-3,cy,cap,Math.min(16,size*1.15),'#CCDEE6',.1,body,'end')
    else{
      let advance=keys
      const ratio=Math.min(1.1,avail/248)
      const gap=[7,8,0,8,8,9,0][i]*ratio
      const widths=[[29,29,29,29,29,60],[65,24,29,37,60],[86],[32,37,119],[32,37,96],[30,30,30,30,30,30],[32]][i]
      cap.forEach((key,j)=>{
        const w=widths[j]*ratio, h=Math.min(26,dy*.71,small?18+ratio*5:26*sy)
        s+=keycap(advance,cy,w,h,key,Math.min(16.4,h*.89,Math.max(9.3,ratio*17.35)))
        advance+=w+gap
      })
    }
    s+='</g>'
  }
  return s
}

const options={
  quality:{title:'graphics setting',read:s=>modes[s.mode+1]},
  stats:{title:'frame rate display',read:s=>s.meter?'On':'Off',shortcut:'F'},
  weather:{title:'weather setting',read:s=>weatherModes[s.weather??0],shortcut:'R'},
  timeMode:{title:'Time of day',read:s=>timeModes[s.timeMode??0],shortcut:'T'},
  cameraMotion:{title:'Camera motion',read:s=>cameraModes[s.cameraMotion??3]},
  motionBlur:{title:'Motion blur',read:s=>blurModes[s.motionBlur??2]}
}
function selection(id,x,cy,w,h,small,state){
  const {title,read,shortcut}=options[id]
  const stats=id==='stats',value=read(state)
  const lit=!stats||state.meter
  const arrowW=Math.min(49,Math.max(29,w*.235)),font=small?Math.min(w*.088,15):16.4
  const text=small&&value==='Performance'?'Perf.':value
  const size=Math.min((w-2*arrowW-4)/(.731*text.length),font)
  let s=''
  for(let dir of [-1,1]){
    const action=dir<0?'Previous':'Next'
    const symbol=dir<0?'left':'right'
    const ox=dir<0?x:x+w-arrowW
    s+=control(id+action,action+' '+title,ox,cy-h/2,arrowW,h,
      oval(arrowW/2,h/2,arrowW*.56,h*.55,'haze').replace('<ellipse','<ellipse class="hot" opacity="0"')+
      icon(symbol,arrowW/2,h/2,small?22:24,lit?white:gray,1.48))
  }
  return s+control(id,title+', '+value,x+arrowW,cy-h/2,w-2*arrowW,h,
    label((w-2*arrowW)/2,h/2,text.toUpperCase(),size,lit?cyan:'#B8C9D1',.23,body,'middle'),
    `data-width="${w}" data-small="${+small}" `+(stats?`aria-pressed="${lit}" `:'')+
    (shortcut?`aria-keyshortcuts="${shortcut}"`:'')+
    (id==='motionBlur'?'aria-description="Off and Reduced camera motion suppress blur."':''))
}
// Only the icon, label and button contents need to be regenerated. Leave
// the original hit boxes, transforms and focus rings in the document.
export function settingMarkup(node,state){
  const id=node.id
  if(id==='full')return utilities(46,22,state)
  if(id==='gloves')return gloveSwitch(0,0,+node.firstElementChild.getAttribute('width'),+node.firstElementChild.getAttribute('height'),state.gloves)
  const h=Number(node.firstElementChild.getAttribute('height'))
  return selection(id,0,h/2,Number(node.dataset.width),h,!!Number(node.dataset.small),state)
}
function audioSwitch(x,cy,h,on){
  const track=`M-19 0a11.6 11.6 0 0 1 0-23.2h39a11.6 11.6 0 0 1 0 23.2Z`
  const content=`<g transform="translate(44 ${h/2})">
    <path d="${track}" transform="translate(0 11.6)" fill="${graphite}" stroke="#627984"/>
    <g class="lit-track" opacity="${on?1:0}">
     <path d="${track}" transform="translate(0 11.6)" fill="url(#litSwitch)" stroke="${cyan}" stroke-width="1.45"/>
     ${oval(16,0,45,26,'glint')}
    </g>
    <g class="switch-knob" transform="translate(${on?19:-19} 0)">
      <circle r="11.4" fill="${on?cyan:gray}"/>
      <circle r="6" fill="${on?'#1299AD':'#354750'}"/>
      <path d="M-7-6a9 9 0 0 1 11-2.4" fill="none" stroke="${white}" stroke-opacity=".6"/>
    </g>
  </g>`
  return control('audio','Ambient sound',x-44,cy-h/2,88,h,content,`aria-checked="${on}"`,'switch')
}
function preferences(x,y,w,h,state,small=false,largeLabels=false){
  const rows=[['screen','Graphics','quality'],['layers','Frame rate','stats'],
    ['weather','Weather','weather'],['clock','Time of day','timeMode'],
    ['motion','Camera motion','cameraMotion'],['blur','Motion blur','motionBlur'],
    ['sound','Ambient sound','audio']]
  const dy=h/rows.length,tx=x+w*(small?.104:.145),right=x+w,cx=x+w*(small?.037:.035)
  const area=small?Math.min(197,w*.535,w-118):w*.423
  const start=small?right-area:right-area+7
  const size=small?Math.min(14.4,Math.max(10.4,w*.0407)):largeLabels?15.1:14.5
  let s=''
  rows.forEach(([symbol,description,id],i)=>{
    const cy=y+dy*(i+.5)
    s+=icon(symbol,cx,cy,Math.min(dy*.87,small?Math.min(25,w*.07):30),white,1.38)+label(tx,cy,description.toUpperCase(),size,white,small?.22:.46)
    if(!state.touch&&(id==='weather'||id==='timeMode')){
      s+=keycap(tx+7.32*size,cy,size*1.62,size*1.4,options[id].shortcut,size*.96)
    }
    if(id!=='audio'){
      s+=selection(id,start,cy,area,dy,small,state)
      s+=line(tx,cy+dy/2,right-9,steel,.88)
    }else s+=audioSwitch(start+area/2,cy,dy,!state.muted)
  })
  return s
}
function resume(x,y,w,h,active){
  const name=active?'Resume':'Explore'
  return control('resume',name,x,y,w,h,
    `<path d="${cut(w,h,12)}" fill="url(#lens)" stroke="#45787F" stroke-width=".9"/>
    <path class="hot" opacity="0" d="${cut(w,h,12)}" fill="url(#charged)" stroke="${cyan}"/>
    ${label(w*.438,h/2,name.toUpperCase(),13,cyan,1.55,body,'middle')}
    ${icon('right',w*.78,h/2,15,cyan,1.9)}${icon('right',w*.82,h/2,15,cyan,1.9)}`)
}

// Pair equipment with Resume. Keep the seven preference rows and
// their original touch targets even on the shortest landscape phones.
function gloveSwitch(x,y,w,h,active){
  const ink=active?cyan:gray
  const size=Math.min(w*.096,13)
  return control('gloves','Winter gloves, '+(active?'on':'off'),x,y,w,h,
    `<path d="${cut(w,h,10)}" fill="url(#${active?'charged':'lens'})" stroke="${active?cyan:'#45787F'}"/>
     ${icon('hand',w*.16,h*.5,1.43*size,ink,1.44)}
     ${label(w*.475,h*.5,'GLOVES',size,white,.44,body,'middle')}
     ${label(w*.83,h*.5,active?'ON':'OFF',size,ink,.51,mono,'middle')}`,
    `aria-pressed="${!!active}" aria-keyshortcuts="G"`)
}
function footer(x,y,w,h,state){
  const half=Math.min(158,(w-10)*.5)
  return gloveSwitch(x,y,half,h,state.gloves)+resume(x+w-half,y,half,h,state.active)
}

function header(x,y,width,state,small){
  const h=small?Math.min(width/10.12,36):42
  const word=small?Math.min(12.2,(width-(state.canFull?81:34))/22.7):13.3
  const spacing=word*(small?.125:.235)
  const title='Lower East Side'
  return `<g role="heading" aria-level="1" aria-label="After Manhattan. Lower East Side">
    ${label(x,y,'AFTER MANHATTAN',word,white,spacing)}
    <g class="location" filter="url(#title-light)">${label(x-2,y+(small?38:47),title,h,white,small?.05:.4,display,'start',.347)}</g>
  </g>`
}
function utilities(right,cy,state){
  return (state.canFull?tool('full',state.full?'restore':'full',state.full?'Exit fullscreen':'Enter fullscreen',right-46,cy,44):'')+
    tool('close','close',state.active?'Resume exploration':'Start exploring',right,cy,44)
}
function navigation(x,y,w,h,state,small){
  const gap=small?5:10,tab=(w-gap*(positions.length-1))/positions.length
  return `<g aria-label="Viewpoints" role="group">`+positions.map((v,i)=>viewpoint(i,x+(tab+gap)*i,y,tab,h,state.view===i,small,tab<116)).join('')+'</g>'
}
function directions(x,y,w,h,state,small){
  const words=state.view===5?(state.touch?brief[5]:small?['Hold C or Ctrl to dive. Swim','toward the sunken taxi. Hold','Space to surface.']:routes[5]):(small?brief:routes)[state.view]
  const s=small?Math.min(16.2,w/16.75,h/3.78):Math.min(19.65,h/5.12)
  const dy=small?s*1.37:s*1.334
  const text=words.map((str,i)=>label(x,y+(i-(words.length-1)*.5)*dy,str,s,white,small?.02:.13,body,'start',.312)).join('')
  return `<g role="note" aria-label="${words.join(' ')}">${text}</g>`
}
function standard(w,h,state){
  // Anchor groups to the divider lines and compress gaps on short laptops.
  const t=Math.min(1,Math.max(0,(h-635)/227))
  const x=66,width=515
  const y=106+38*t,d1=y+(state.touch?60:51)+19*t
  const finalH=state.touch?215+44*t:204+54*t
  const d2=d1+92+54*t,d3=h-finalH-(state.touch?70:66+13*t)
  const first=d3+(state.touch?10:8+12*t),room=d3-d2
  const labels=t<.76
  return header(x,32+12*t,width,state,false)+utilities(w-46,30+4*t,state)+
    navigation(51,y,w-74,state.touch?50:44,state,false)+rule(x,d1,w-22,0)+
    directions(x,(d1+d2)/2+1,width,d2-d1-6,state,false)+rule(x,d2,w-53,1)+
    instructions(x,d2+room*.053,width,room*.89,state.touch,false,labels)+
    rule(x,d3,w-50,2)+preferences(x,first,width-5,finalH,state,false,labels)+
    footer(x,h-(state.touch?60:52),width-48,state.touch?46:37,state)
}
function compact(w,h,state){
  const x=w<345?17:27,width=w-2*x
  const t=Math.min(1,(h-542)/180)
  const y=81+33*t,navH=41+9*t,d1=y+navH+10+4*t
  const finalH=Math.min(state.touch?245:231,(state.touch?181:170)+(h-542)*.37)
  const d2=d1+70+37*t,d3=h-70-finalH
  const top=h>670?36:h<590?23:29
  return header(x,top,width,state,true)+utilities(w-28,top,state)+
    navigation(x-3,y,width+6,navH,state,true)+rule(x,d1,w-x,0)+
    directions(x,(d1+d2)/2,width,d2-d1,state,true)+rule(x,d2,w-x,1)+
    instructions(x,d2+6,width,d3-d2-12,state.touch,true)+
    rule(x,d3,w-x,2)+preferences(x,d3+5,width,finalH,state,true)+
    footer(x,h-61,width,43,state)
}
function horizontal(w,h,state){
  const x=w<600?14:22,width=(w-4*x)*.50,other=w*.5+x
  const finalH=Math.min(252,(state.touch?181:171)+(h-296)*.56)
  const split=h-finalH-16,top=h>355?31:24,d1=h>355?177:153
  return header(x,top,width,state,true)+utilities(w*.5-29,top,state)+
    navigation(x,d1-60,width,49,state,true)+rule(x,d1,x+width,0)+
    directions(x,(d1+h-66)*.5,width,h-66-d1,state,true)+
    footer(x,h-59,width,43,state)+
    path(`M${w*.5} 22V${h-22}`,steel)+instructions(other,12,width,split-19,state.touch,true)+
    rule(other,split,w-x,2)+preferences(other,split+4,width,finalH,state,true)
}
// Rebuild only on opening, viewport changes or a new viewpoint. Normal
// setting changes replace only their label, icon or switch state.
export function layout(W,H,touch){
  let w,h,scale=1,draw,left
  if((W>=564&&H<596)||(W>=480&&H<542)){
    draw=horizontal
    scale=Math.min(1,(W-28)/536)
    w=Math.min((W-28)/scale,944);h=Math.max(296,Math.min(460,(H-24)/scale))
  }else if(W<810||H<596||W/H<.92){
    draw=compact
    w=Math.min(491,W-(W<400?26:38))
    h=Math.min(touch?722:798,Math.max(542,H-26))
  }else{
    draw=standard
    scale=Math.min(1.25,Math.max(.84,Math.min(H/1024+.045,1+(H-1024)/1400)),W/1090)
    if(touch)scale=Math.min((H-44)/642,Math.max(.97,scale))
    w=628
    h=Math.max(642,Math.min(862,Math.floor((H-44)/scale)))
    left=Math.max(22,Math.round(.039*W))
  }
  const width=w*scale,height=h*scale
  const top=Math.max(12,Math.round(Math.min((H-height)*.49,draw===standard?H*.0468:(H-height)*.45)))
  return {w,h,width,height,left:left??Math.round((W-width)/2),top,draw}
}
export function panelMarkup(layout,state){
  const {w,h,draw}=layout
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="group" aria-label="Lower East Side" class="panel">
    <g aria-hidden="true" pointer-events="none">${frame(w,h,draw!==standard)}</g>
    ${draw(w,h,state)}
  </svg>`
}
