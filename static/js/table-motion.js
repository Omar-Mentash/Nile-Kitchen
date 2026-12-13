/* A brief, still fade when a table is re-sorted or filtered. Nothing moves. Load after js/app.js. */
(()=>{
const view=document.getElementById('view'),calm=matchMedia('(prefers-reduced-motion:reduce)');
let lastBox=null,lastBody=null,lastRows='';
let lastTable=null,lastCols=[],lastW={},frame=0;
const MS=280,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const keyOf=h=>h.dataset.s||'';
/* All columns resize together on one clock, so nothing jumps while the table reflows. */
function columns(table){
  cancelAnimationFrame(frame);
  const heads=()=>Array.from(table.tHead.rows[0].cells),cols=heads().map(keyOf);
  const widths=Object.fromEntries(heads().map(h=>[keyOf(h),h.getBoundingClientRect().width]));
  const added=cols.filter(c=>!lastCols.includes(c)),removed=lastCols.filter(c=>!cols.includes(c));
  const old=lastTable,from=lastW,prev=lastCols;
  lastTable=table;lastCols=cols;lastW={...widths}; /* a copy: updated every frame, so a quick second click starts from here */
  if(!old||old==table||calm.matches||!(added.length||removed.length))return;
  if(getComputedStyle(heads()[0]).display!='table-cell'){table.animate?.([{opacity:.4},{opacity:1}],{duration:MS});return}
  /* Put the removed columns back for the length of the animation. */
  const ghosts=[];
  removed.forEach(k=>{const i=prev.indexOf(k),at=Math.min(i,table.tHead.rows[0].cells.length-1);
    Array.from(table.rows).forEach((tr,r)=>{const src=Array.from(old.rows[r]?.cells||[]).filter(c=>!c.classList.contains('col-ghost'))[i];if(!src)return;
      const c=src.cloneNode(true);c.classList.add('col-ghost');c.setAttribute('aria-hidden','true');c.removeAttribute('tabindex');c.dataset.g=k;
      tr.insertBefore(c,tr.cells[at]||null);ghosts.push(c);
    });
  });
  const H=heads(),K=H.map(h=>h.classList.contains('col-ghost')?h.dataset.g:keyOf(h));
  const pad=parseFloat(getComputedStyle(H[H.length-1]).paddingLeft)||0;
  const fresh=Array.from(table.rows).flatMap(tr=>K.map((k,i)=>added.includes(k)?tr.cells[i]:null).filter(Boolean));
  const moving=[...fresh,...ghosts];
  table.classList.add('col-moving');
  fresh.forEach(c=>c.animate([{backgroundColor:'color-mix(in srgb,var(--a) 20%,transparent)'},{}],{duration:900,easing:'ease-out'}));
  let t0;
  const step=now=>{
    if(!table.isConnected)return;
    t0??=now;const p=Math.min(1,(now-t0)/MS),e=ease(p);let total=0;
    H.forEach((h,i)=>{const k=K[i],a=added.includes(k)?0:from[k]||0,b=removed.includes(k)?0:widths[k]||0,w=a+(b-a)*e;h.style.width=w+'px';total+=w;lastW[k]=w});
    table.style.width=total+'px';
    moving.forEach(c=>{const show=c.classList.contains('col-ghost')?1-e:e;c.style.opacity=show*show;c.style.paddingLeft=c.style.paddingRight=pad*show+'px'});
    if(p<1){frame=requestAnimationFrame(step);return}
    ghosts.forEach(c=>c.remove());table.classList.remove('col-moving');table.style.width='';
    H.forEach(h=>h.style.width='');fresh.forEach(c=>c.style.opacity=c.style.paddingLeft=c.style.paddingRight='');
    lastW=widths;
  };
  step(performance.now());
}
new MutationObserver(()=>{
  const box=document.getElementById('tbl'),body=box?.querySelector('tbody')||null;
  if(body&&body==lastBody)return;
  if(box!=lastBox)lastTable=null; /* a different page */
  const order=body?Array.from(body.rows,tr=>tr.querySelector('td[data-k]')?.dataset.k).join():'';
  /* Skip the first load, unchanged results, and typing in the search box. */
  if(body&&box==lastBox&&order!=lastRows&&document.activeElement?.id!='q'&&!calm.matches)
    body.animate?.([{opacity:.35},{opacity:1}],{duration:140,easing:'ease-out'});
  lastBox=box;lastBody=body;lastRows=order;
  if(body)columns(body.closest('table'));
  else lastTable=null;
}).observe(view,{childList:true,subtree:true});
})();
