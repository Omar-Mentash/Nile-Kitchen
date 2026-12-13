/* NileKitchen Supply – animated selection in the wide-screen icon dock (sidebar hidden).
   1. a highlight pill stretches and glides to the item of the current page (a category once one of its tabs is selected)
   2. when you switch from one category to another, the flyout slides to its new spot and its links slide in
   The dock is rebuilt from scratch by js/wide-layout.js whenever the sidebar changes, so the pill remembers where
   it was and animates from there. Load after js/wide-layout.js. */
(()=>{
const dock=document.querySelector('.wl-dock'),fly=document.querySelector('.wl-fly');
if(!dock)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let last=null,frame=0,lastTitle='',swapT=0;

/* ---------- the pill ---------- */
/* only the current page's item gets the pill: opening a category (flyout) does not move it; it moves there once a tab inside is chosen */
const target=()=>dock.querySelector('.wl-b.on');
function update(){
 const b=target();
 if(!b||!dock.offsetHeight){dock.querySelector('.wl-pill')?.remove();last=null;return}
 const top=b.offsetTop,h=b.offsetHeight;
 let p=dock.querySelector('.wl-pill');const fresh=!p;
 if(!fresh&&top===last)return;                       /* nothing moved: let a running glide finish */
 if(!p){p=document.createElement('i');p.className='wl-pill';p.setAttribute('aria-hidden','true');dock.prepend(p)}
 p.getAnimations().forEach(a=>a.cancel());
 Object.assign(p.style,{left:b.offsetLeft+'px',width:b.offsetWidth+'px',height:h+'px',top:top+'px'});
 if(last!=null&&Math.abs(last-top)>1&&!calm.matches){
  const d=Math.abs(top-last);                        /* stretch while travelling, settle into the new item */
  p.animate([{top:last+'px',height:h+'px'},{top:Math.min(top,last)+'px',height:(h+d)+'px',offset:.45},{top:top+'px',height:h+'px'}],
   {duration:480,easing:'cubic-bezier(.3,1,.4,1)'})}
 last=top}
const later=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update)};
const own=m=>m.type=='childList'&&[...m.addedNodes,...m.removedNodes].every(n=>n.classList?.contains('wl-pill'));
new MutationObserver(list=>{if(!list.every(own))later()})
 .observe(dock,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
addEventListener('resize',()=>{last=null;later()});
later();

/* ---------- the flyout ---------- */
if(fly)new MutationObserver(list=>{
 for(const m of list){
  if(m.type=='childList'){
   const t=fly.querySelector('h4')?.textContent||'';
   if(t&&lastTitle&&t!==lastTitle&&!calm.matches){        /* switched category while the flyout was open */
    fly.classList.remove('swap');void fly.offsetWidth;
    [...fly.children].forEach((c,i)=>c.style.setProperty('--i',i));
    fly.classList.add('swap');clearTimeout(swapT);swapT=setTimeout(()=>fly.classList.remove('swap'),520)}
   if(t)lastTitle=t}
  else if(fly.hidden)lastTitle=''}
}).observe(fly,{childList:true,attributes:true,attributeFilter:['hidden']});
})();
