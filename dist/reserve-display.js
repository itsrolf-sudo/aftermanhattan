// DOM work only on a reserve tick or while the lids are in motion.
// CSS moves the meter fills independently of the WebGL render targets.
export function reserveDisplay(s){
  const get=id=>document.getElementById(id)
  const veil=get('weariness'),lids=get('eyelids')
  const bars=['energy','hunger','hydration'].map(key=>{
    const el=get(key)
    return {key,el,num:el.querySelector('b'),fill:el.querySelector('i'),flash:0}
  })
  let rev=-1,last=0
  return function display(){
    if(last!==s.sleep){
      last=s.sleep
      lids.hidden=!last
      lids.style.setProperty('--open',((1-last)*100).toFixed(2)+'%')
    }
    if(rev===s.revision)return
    rev=s.revision
    for(let i=0;i<3;i++){
      const a=bars[i],n=Math.round(s[a.key]*10)/10
      if(n!==a.n){
        a.n=n
        a.el.setAttribute('aria-valuenow',n)
        a.num.textContent=Math.ceil(n)+'%'
        a.el.dataset.low=n<=12?'critical':n<=27?'low':''
        a.fill.style.setProperty('--reserve',n*.01)
      }
      if(s.flash[i]!==a.flash){
        a.flash=s.flash[i]
        a.el.classList.toggle('refilled',!!(a.flash%2))
        a.el.classList.toggle('restored',!(a.flash%2))
      }
    }
    veil.style.opacity=s.fatigue.toFixed(2)
  }
}
