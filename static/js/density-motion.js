/* NileKitchen Supply – animated row-density switch (comfortable ⇄ compact) for tables.
   1. a pill glides between the two buttons of the density switch
   2. while the density changes, rows shrink / grow smoothly instead of snapping
   Standalone: it only watches the page (data-dens on <html>, aria-pressed on the switch). Load after js/app.js. */
(()=>{
const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)');
let t=0,frame=0;

/* ---- the gliding pill ---- */
const SW='.seg:has(button[data-d])';
function place(seg,animate){
 const pill=seg.querySelector('.seg-pill'),on=seg.querySelector('button[aria-pressed=true]');
 if(!pill||!on)return;
 pill.classList.toggle('go',animate&&!calm.matches);
 pill.style.width=on.offsetWidth+'px';pill.style.transform='translateX('+on.offsetLeft+'px)'}
function ensure(){
 document.querySelectorAll(SW).forEach(seg=>{
  if(seg.querySelector('.seg-pill'))return;
  const p=document.createElement('i');p.className='seg-pill';p.setAttribute('aria-hidden','true');seg.prepend(p);
  place(seg,false)})}
const later=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(ensure)};
new MutationObserver(later).observe(document.body,{childList:true,subtree:true});
new MutationObserver(list=>{
 for(const m of list){const seg=m.target.closest?.(SW);if(seg)place(seg,true)}
}).observe(document.body,{attributes:true,attributeFilter:['aria-pressed'],subtree:true});
addEventListener('resize',()=>document.querySelectorAll(SW).forEach(s=>place(s,false)));
document.fonts?.ready.then(()=>document.querySelectorAll(SW).forEach(s=>place(s,false)));
ensure();

/* ---- rows ease to their new size ---- */
new MutationObserver(list=>{
 const m=list[list.length-1];
 if(m.oldValue===null||m.oldValue===root.dataset.dens||calm.matches)return;     /* the app re-sets the same value on every redraw */
 root.classList.add('dens-anim');clearTimeout(t);t=setTimeout(()=>root.classList.remove('dens-anim'),420)
}).observe(root,{attributes:true,attributeFilter:['data-dens'],attributeOldValue:true});
})();
