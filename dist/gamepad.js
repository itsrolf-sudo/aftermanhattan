// Standard Gamepad layout. The caller owns input focus and integrates the
// right stick in radians/second. Never synthesize keyboard or touch events.
const MOVE=1,LOOK=2,SPRINT=4,CROUCH=8,USE=16,JUMP=32,PAUSE=64,UP=128,DOWN=256,LEFT=512,RIGHT=1024

function stick(slot,axes,i,dead){
  const x=axes[i],y=axes[i+1]
  const r=Math.sqrt(x*x+y*y)
  if(!Number.isFinite(r)||r<=dead)return 0
  // Radial dead zone with continuous remapping to the outer rim. Give the
  // camera a gentler response near center without filtering input in time.
  const t=Math.min(1,(r-dead)/(.98-dead))
  const scale=(i?t*(.30+.70*t):t)/r
  if(i){
    slot.lookX=x*scale;slot.lookY=y*scale
    return LOOK
  }
  slot.x=x*scale;slot.y=-y*scale
  return MOVE
}

function sample(slot,pad){
  const b=pad.buttons
  const leftTrigger=b[6]?.value>(slot.trigger?.38:.52)
  slot.trigger=leftTrigger
  return stick(slot,pad.axes,0,.16)|stick(slot,pad.axes,2,.13)|
    (b[10]?.pressed||leftTrigger?SPRINT:0)|(b[1]?.pressed?CROUCH:0)|
    (b[2]?.pressed?USE:0)|(b[0]?.pressed?JUMP:0)|(b[9]?.pressed?PAUSE:0)|
    (b[12]?.pressed?UP:0)|(b[13]?.pressed?DOWN:0)|(b[14]?.pressed?LEFT:0)|(b[15]?.pressed?RIGHT:0)
}

export function gamepad(device=globalThis.navigator){
  const slots=[]
  let owner=-1,unavailable=false
  const pad={x:0,y:0,lookX:0,lookY:0,sprint:false,crouch:false,
    jump:false,rise:false,use:false,pause:false,back:false,row:0,change:0,poll,reset}
  function neutral(){
    pad.x=pad.y=pad.lookX=pad.lookY=pad.row=pad.change=0
    pad.sprint=pad.crouch=pad.rise=pad.jump=pad.use=pad.pause=pad.back=false
  }
  function reset(){
    slots.length=0;owner=-1
    neutral()
  }
  function poll(){
    neutral()
    if(unavailable||!device?.getGamepads)return pad
    let devices
    try{devices=device.getGamepads()}
    catch(error){
      // Embedded previews may deny access through Permissions Policy.
      unavailable=error.name==='SecurityError'
      reset()
      return pad
    }
    slots.length=devices.length
    let index=-1
    for(let i=0;i<devices.length;i++){
      const d=devices[i]
      if(!d||d.connected===false||d.mapping!=='standard'){
        slots[i]=null
        continue
      }
      let slot=slots[i]
      if(!slot||slot.id!==d.id){
        // Controls held on connection or focus recovery must be released
        // first. Arm each independently so a held button cannot block look.
        slot=slots[i]={id:d.id,blocked:-1,held:0,edge:0,trigger:false,
          x:0,y:0,lookX:0,lookY:0}
      }
      const raw=sample(slot,d)
      slot.blocked&=raw
      const held=raw&~slot.blocked
      slot.edge=held&~slot.held
      slot.held=held
      if(held&&(index<0||i===owner))index=i
    }
    owner=index
    if(index<0)return pad
    // Don't replay another pad's held controls when the owner lets go.
    for(let i=0;i<slots.length;i++){
      if(i!==index&&slots[i])slots[i].blocked|=slots[i].held
    }
    const s=slots[index]
    if(s.held&MOVE){pad.x=s.x;pad.y=s.y}
    if(s.held&LOOK){pad.lookX=s.lookX;pad.lookY=s.lookY}
    pad.sprint=!!(s.held&SPRINT)
    pad.crouch=!!(s.held&CROUCH)
    pad.use=!!(s.edge&USE)
    pad.jump=!!(s.edge&JUMP)
    pad.rise=!!(s.held&JUMP)
    pad.pause=!!(s.edge&PAUSE)
    pad.back=!!(s.edge&CROUCH)
    pad.row=!!(s.edge&DOWN)-!!(s.edge&UP)
    pad.change=!!(s.edge&RIGHT)-!!(s.edge&LEFT)
    return pad
  }
  return pad
}
