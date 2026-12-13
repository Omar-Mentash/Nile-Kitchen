/* NileKitchen Supply – global search (Ctrl K) enhancements. Display and convenience only; the search
   itself, keyboard handling and result routing in app.js are untouched. Load after js/app.js.
   • matched words highlighted in results      • recent items + "Jump to" shortcuts when the box is empty
   • clear button, result count, keyboard hints • hover selects a row • friendlier "no results" state */
(()=>{
Object.assign(DICT,Object.fromEntries(`recent|الأخيرة
clear|مسح
clear search|مسح البحث
jump to|انتقل إلى
navigate|تنقل
open|فتح
close|إغلاق
no results|لا توجد نتائج
try a restaurant name, order number, sku or supplier city.|جرّب اسم مطعم أو رقم طلب أو رمز صنف أو مدينة مورد.
overview|نظرة عامة`.split('\n').map(l=>{const i=l.indexOf('|');return[l.slice(0,i),l.slice(i+1)]})));
PATI.push([/^No results for “(.+)”$/,m=>'لا نتائج لـ “'+m[1]+'”'],[/^(\d+) results?$/i,m=>m[1]+' نتيجة']);

const KEY='nk-recent',MAXR=5;
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
const save=a=>{try{localStorage.setItem(KEY,JSON.stringify(a.slice(0,MAXR+1)))}catch(e){}};
const remember=x=>{if(x&&x.href)save([{label:x.label,sub:x.sub||'',icon:x.icon||'search',href:x.href},...load().filter(r=>r.href!=x.href)])};

let ready=false;
function boot(){
 const d=$('#cmdk'),cl=$('#cl'),cq=$('#cq');if(ready||!d||!cl||!cq)return;ready=true;
 /* clear button in the input row, keyboard hints + count in the footer */
 const cin=$('.cin',d);cin.insertAdjacentHTML('beforeend',`<button type="button" class="cx" aria-label="Clear search" hidden><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`);
 const cx=$('.cx',d);
 $('.chint',d).innerHTML='<span><kbd>↑</kbd><kbd>↓</kbd>Navigate</span><span><kbd>↵</kbd>Open</span><span><kbd>Esc</kbd>Close</span><span class="chn"></span>';
 const chn=$('.chn',d);
 cx.onclick=()=>{cq.value='';cq.dispatchEvent(new Event('input'));cq.focus()};

 const row=(x,i)=>`<li role="option" id="co${i}" data-i="${i}" style="--n:${Math.min(i,9)}" aria-selected="${i==0}">${ic(x.icon||'search',16)}<span class="ct">${esc(x.label)}</span><small>${esc(x.sub||'')}</small></li>`;

 /* empty box: recent items, then shortcuts to the main pages */
 function idle(){
  const quick=[['Dashboard','#/','dashboard'],['Overview','#/overview','store'],...['Purchase_Order','Item','Supplier','Inventory_Batch'].filter(t=>S[t]).map(t=>[S[t].name,'#/'+t,IC[t]])].map(([label,href,icon])=>({label,href,icon,sub:''}));
  const rec=load().slice(0,MAXR);let h='';const add=x=>{h+=row(x,FLAT.push(x)-1)};
  if(rec.length){h+='<li class="gh" role="presentation"><span>Recent</span><button type="button" class="gc">Clear</button></li>';rec.forEach(add)}
  h+='<li class="gh" role="presentation"><span>Jump to</span></li>';quick.forEach(add);
  cl.innerHTML=h;cq.setAttribute('aria-activedescendant','co0')}

 const none=q=>{cl.innerHTML=`<li class="cn" role="presentation"><b>No results for “${esc(q)}”</b><span>Try a restaurant name, order number, SKU or supplier city.</span></li>`;$('#cs').textContent='No results'};

 /* highlight every typed word inside the result titles and subtitles */
 function hl(q){
  const tk=[...new Set(q.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).toLowerCase().split(/\s+/).filter(Boolean))].sort((a,b)=>b.length-a.length);if(!tk.length)return;
  const src='('+tk.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')',split=new RegExp(src,'i'),has=new RegExp(src,'i');
  cl.querySelectorAll('.ct,small').forEach(el=>{
   const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);
   nodes.forEach(n=>{if(!has.test(n.nodeValue))return;const f=document.createDocumentFragment();
    n.nodeValue.split(new RegExp(src,'gi')).forEach((p,i)=>{if(!p)return;if(i%2){const s=document.createElement('span');s.className='hl';s.textContent=p;f.append(s)}else f.append(p)});n.replaceWith(f)})})}

 const obs=new MutationObserver(()=>{obs.disconnect();try{
  const q=cq.value.trim();cx.hidden=!q;
  if(!q){cl.classList.add('in');idle();cl.scrollTop=0}
  else{cl.classList.remove('in');FLAT.length?hl(q):none(q)}
  chn.textContent=q&&FLAT.length?FLAT.length+' results':''}finally{obs.observe(cl,{childList:true})}});
 obs.observe(cl,{childList:true});

 /* remember what was opened (click or Enter) */
 cl.addEventListener('click',e=>{
  if(e.target.closest('.gc')){e.stopPropagation();save([]);cq.dispatchEvent(new Event('input'));cq.focus();return}
  const o=e.target.closest('[role=option]');if(o)remember(FLAT[+o.dataset.i])},true);
 cq.addEventListener('keydown',e=>{if(e.key=='Enter')remember(FLAT[CUR])},true);

 /* hovering a row selects it (only on real mouse movement, so keyboard scrolling doesn't fight the pointer) */
 cl.addEventListener('pointermove',e=>{
  if(!e.movementX&&!e.movementY)return;const o=e.target.closest('[role=option]');
  if(!o||o.getAttribute('aria-selected')=='true')return;
  CUR=+o.dataset.i;cl.querySelectorAll('[role=option]').forEach(x=>x.setAttribute('aria-selected',x==o));cq.setAttribute('aria-activedescendant',o.id)});

 if(d.open)cq.dispatchEvent(new Event('input'));
}
boot();
if(!ready){const mo=new MutationObserver(()=>{boot();if(ready)mo.disconnect()});mo.observe(document.body,{childList:true})}
})();
