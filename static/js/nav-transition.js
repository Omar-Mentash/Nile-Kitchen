/* NileKitchen Supply – sidebar ⇄ full-screen transition. Load after js/app.js and js/wide-layout.js.
   The menu button used to animate layout (margins) frame by frame, which makes the page and charts re-flow
   while they move. Here the change is applied once, inside a View Transition: the browser slides the sidebar
   and icon dock as separate layers and blends the page into its new width on the GPU.
   Browsers without View Transitions, phones (drawer) and reduced-motion users keep the original behaviour. */
(()=>{
const mb=document.getElementById('mb'),root=document.documentElement,orig=mb&&mb.onclick;
if(!mb||!orig||!document.startViewTransition)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)'),mob=matchMedia('(max-width:820px)');
let busy=0;
const end=()=>{
 if(--busy>0)return;
 root.classList.remove('nav-anim','to-full','to-normal');
 try{CH.forEach(c=>c.resize())}catch(e){}};   /* charts measure their new width once, at the end */

mb.addEventListener('click',async e=>{
 if(mob.matches||calm.matches)return;
 e.stopImmediatePropagation();                 /* run app.js's own toggle, but inside the transition */
 busy++;
 const full=!root.classList.contains('nav-off'),dock=document.querySelector('.wl-dock');
 /* leaving full screen: the real dock fades away first, so no stale picture of it is left behind */
 let fade=null;
 if(!full&&dock&&getComputedStyle(dock).visibility=='visible'){
  const rtl=getComputedStyle(dock).direction=='rtl'?1:-1;
  fade=dock.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${rtl*18}px) scale(.9)`}],{duration:150,easing:'ease-in',fill:'forwards'});
  await fade.finished.catch(()=>{})}
 root.classList.add('nav-anim',full?'to-full':'to-normal');
 fade?.cancel();                               /* the class below now keeps the dock hidden */
 const vt=document.startViewTransition(()=>{orig.call(mb,e)});
 vt.finished.then(end,end)},true);
})();
