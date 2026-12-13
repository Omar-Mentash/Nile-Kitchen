/* Spring highlight that glides to the selected sidebar item. Load after js/app.js. */
(()=>{
const nav=document.getElementById('nav'),pill=document.createElement('span');
pill.className='nav-pill';pill.setAttribute('aria-hidden','true');pill.hidden=true;
let goal='',anim=null;
function move(){
  if(!pill.isConnected)nav.prepend(pill);
  const a=nav.querySelector('a.on');
  if(!a||a.closest('.shut')){pill.hidden=true;goal='';return}
  const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect(),
   rtl=getComputedStyle(nav).direction=='rtl',bw=nav.clientLeft,bt=nav.clientTop;
  /* Arabic (right-to-left): the sidebar's scrollbar sits on the LEFT, which moves the left edge that an absolutely
     placed pill measures from. Measuring from the right edge in RTL (the side with no scrollbar) keeps it on the item. */
  const to={t:r.top-n.top-bt+nav.scrollTop,h:r.height,l:rtl?n.right-r.right-bw:r.left-n.left-bw,w:r.width},key=[rtl,...Object.values(to).map(Math.round)].join();
  if(key==goal||!r.height)return;
  const was=!pill.hidden,p=pill.getBoundingClientRect(),from={t:p.top-n.top+nav.scrollTop,h:p.height};
  goal=key;anim?.cancel();pill.hidden=false;
  pill.style.cssText=`top:${to.t}px;height:${to.h}px;${rtl?'right':'left'}:${to.l}px;width:${to.w}px`;
  if(!was||Math.abs(from.t-to.t)<1||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  /* Each edge has its own spring; the leading edge is stiffer, so the pill stretches and settles. */
  const down=to.t>from.t,spring=(x,b,lead)=>({x,v:0,b,k:lead?420:210,c:lead?30:25});
  const A=spring(from.t,to.t,!down),B=spring(from.t+from.h,to.t+to.h,down),frames=[],dt=1/60;
  for(let i=0;i<55;i++){
    frames.push({top:A.x+'px',height:Math.max(8,B.x-A.x)+'px'});
    for(const e of[A,B])for(let s=0;s<4;s++){e.v+=(e.k*(e.b-e.x)-e.c*e.v)*dt/4;e.x+=e.v*dt/4}
  }
  frames.push({top:to.t+'px',height:to.h+'px'});
  anim=pill.animate(frames,{duration:frames.length*dt*1000,easing:'linear'});
}
new MutationObserver(move).observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
nav.addEventListener('transitionend',e=>{if(!e.target.closest('a'))move()});
addEventListener('resize',move);
document.fonts?.ready.then(move);
move();
})();
