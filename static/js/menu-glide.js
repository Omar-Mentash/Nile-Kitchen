/* NileKitchen Supply – Columns menu (show / hide table columns): one highlight pill glides between the rows.
   Standalone; load after js/app.js (anywhere after, e.g. right after js/dropdown.js). */
(()=>{
const SEL='#colm .mi';
function hl(menu){let h=menu.querySelector('.mi-hl');if(!h){h=document.createElement('i');h.className='mi-hl';h.setAttribute('aria-hidden','true');menu.prepend(h)}return h}
function glide(el){
 const menu=el.closest('#colm');if(!menu)return;const h=hl(menu);
 h.style.height=el.offsetHeight+'px';h.style.width=el.offsetWidth+'px';h.style.left=el.offsetLeft+'px';
 h.style.transform='translateY('+el.offsetTop+'px)';h.style.borderRadius=getComputedStyle(el).borderRadius;h.style.opacity=1;
 if(!h.classList.contains('go'))requestAnimationFrame(()=>requestAnimationFrame(()=>h.classList.add('go')))}   /* first placement is instant */
function rest(menu){const h=menu?.querySelector('.mi-hl');if(h){h.classList.remove('go');h.style.opacity=0}}
document.addEventListener('pointerover',e=>{const el=e.target.closest?.(SEL);if(el)glide(el)});
document.addEventListener('pointerout',e=>{const m=e.target.closest?.('#colm');if(m&&!m.contains(e.relatedTarget))rest(m)});
document.addEventListener('focusin',e=>{const el=e.target.closest?.(SEL);if(el&&e.target.matches(':focus-visible'))glide(el)});
document.addEventListener('focusout',e=>{const m=e.target.closest?.('#colm');if(m&&!m.contains(e.relatedTarget))rest(m)});
})();
