/* NileKitchen Supply – logistics add-ons. Display only: reads the data the API already returns,
   so no SQL or Flask changes are needed. Load right after js/app.js.
   1. Delivery route tracker  (truck rides Pending → Confirmed → Dispatched → Delivered)
   2. Stock freshness bars    (green → red as a batch approaches its expiry date)
   3. Cold-chain markers      (snowflake / thermometer on chilled & frozen items, snowflake on refrigerated vehicles) */
(()=>{
/* ---- icons + Arabic strings for the new UI text ---- */
Object.assign(P,{
 snow:'M12 2v20M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5M3.3 7l17.4 10M3.3 7l.9 3.4M3.3 7l3.4-.9M20.7 17l-.9-3.4M20.7 17l-3.4.9M20.7 7L3.3 17M20.7 7l-.9 3.4M20.7 7l-3.4-.9M3.3 17l.9-3.4M3.3 17l3.4.9',
 thermo:'M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z'});
Object.assign(DICT,Object.fromEntries(`refrigerated|مبرّدة
refrigerated vehicle|مركبة مبرّدة
cold storage|تخزين مبرد
keep at 0–4 °c|يُحفظ عند 0–4 °م
keep at −18 °c or colder|يُحفظ عند −18 °م أو أقل
frozen items|أصناف مجمدة
chilled items|أصناف مبردة
expires today|تنتهي اليوم
1 day left|متبقي يوم واحد`.split('\n').map(l=>{const i=l.indexOf('|');return[l.slice(0,i),l.slice(i+1)]})));
PATI.push([/^(\d+)% of shelf life left$/i,m=>m[1]+'% من مدة الصلاحية متبقية']);

/* ---- cold-chain markers ---- */
const COLD={Chilled:['thermo','Keep at 0–4 °C'],Frozen:['snow','Keep at −18 °C or colder']};
const storageOf=id=>{const it=find('Item',id);return it?find('Category',it.category_id)?.storage_type:null};
const mark=(st,s=14)=>COLD[st]?`<span class="cc ${st.toLowerCase()}" data-cc role="img" aria-label="${st}" title="${st} · ${COLD[st][1]}">${ic(COLD[st][0],s)}</span>`:'';
const snowChip=(label,s=14,pill)=>`<span class="cc reefer${pill?' pill':''}" data-cc role="img" aria-label="${label}" title="${label}">${ic('snow',s)}${pill?`<span>${pill}</span>`:''}</span>`;
const reefer=(s=14,pill)=>snowChip('Refrigerated vehicle',s,pill);

/* ---- freshness bars ---- */
/* Share of shelf life left = days to expiry ÷ days between received and expiry (30 days if no received date). */
function fresh(b){if(!b.expiry_date)return null;
 const left=dayDiff(today(),b.expiry_date),rc=b.received_at&&String(b.received_at).slice(0,10),span=rc&&dayDiff(rc,b.expiry_date)>0?dayDiff(rc,b.expiry_date):30;
 return{left,r:Math.max(0,Math.min(1,left/span))}}
function frHTML(b){const f=fresh(b);if(!f)return'';
 const exp=f.left<0,txt=exp?'Expired':f.left==0?'Expires today':f.left==1?'1 day left':f.left+' days left',pc=Math.round(f.r*100);
 return`<span class="fr${exp?' exp':f.left<=7?' soon':''}" title="${exp?txt:txt+' · '+pc+'% of shelf life left'}"><small>${txt}</small></span>`}

/* ---- decorate whatever is on screen (runs before paint, so nothing flickers) ---- */
function enhance(root){
 /* a. freshness bar under the expiry date in any row that links to a batch (batches table, FEFO widget) */
 root.querySelectorAll('tbody tr:not([data-fr])').forEach(tr=>{
  const a=tr.querySelector('a.lk[href^="#/Inventory_Batch/"]');if(!a)return;
  const b=find('Inventory_Batch',decodeURIComponent(a.getAttribute('href').split('/').pop()));if(!b?.expiry_date)return;
  const td=[...tr.cells].find(c=>c.textContent.trim()==b.expiry_date);if(!td)return;
  tr.dataset.fr=1;td.insertAdjacentHTML('beforeend',frHTML(b))});
 /* b. markers beside item links (chilled / frozen) and vehicle links (refrigerated) */
 root.querySelectorAll('a.lk:not([data-cc])').forEach(a=>{
  a.dataset.cc=1;const m=/^#\/(Item|Delivery_Vehicle)\/(.+)$/.exec(a.getAttribute('href')||'');if(!m)return;
  const id=decodeURIComponent(m[2]),h=m[1]=='Item'?mark(storageOf(id)):find('Delivery_Vehicle',id)?.has_refrigeration?reefer():'';
  if(h)a.insertAdjacentHTML('afterend',h)});
 /* c. the Chilled / Frozen tags themselves (category storage type) */
 root.querySelectorAll('.tag:not([data-cc])').forEach(t=>{
  const s={chilled:'Chilled','مبرد':'Chilled',frozen:'Frozen','مجمد':'Frozen'}[t.textContent.trim().toLowerCase()];if(!s)return;
  t.dataset.cc=s.toLowerCase();t.insertAdjacentHTML('afterbegin',ic(COLD[s][0],13))});
 /* d. yes/no cells: vehicle “has refrigeration”, warehouse “has cold storage” */
 root.querySelectorAll('table').forEach(tb=>{if(!tb.tHead||!tb.tBodies[0])return;const hs=[...tb.tHead.rows[0].cells];
  for(const[k,label,pill]of[['has_refrigeration','Refrigerated vehicle','Refrigerated'],['has_cold_storage','Cold storage','Cold storage']]){
   const i=hs.findIndex(h=>h.dataset.s==k);if(i<0)continue;
   for(const tr of tb.tBodies[0].rows){const td=tr.cells[i];if(td&&!td.dataset.cc&&td.querySelector('.yes')){td.dataset.cc=1;td.innerHTML=snowChip(label,14,pill)}}}})}

const vw=$('#view'),dl=$('#dlg'),cfg={childList:true,subtree:true};let raf=0;
const run=()=>{obs.disconnect();try{enhance(vw);enhance(dl)}finally{obs.observe(vw,cfg);obs.observe(dl,cfg)}},
 obs=new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(run)});   /* one pass per frame, still before paint */
run();

/* ---- delivery route tracker ---- */
const roll=el=>el&&requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('go')));
function routeHTML(k){const p=find('Purchase_Order',k);if(!p||p.order_status=='Cancelled')return'';
 const i=STEPS.indexOf(p.order_status);if(i<0)return'';
 const n=STEPS.length,done=i==n-1,d=rows('Delivery').find(x=>x.po_id==k),v=d&&find('Delivery_Vehicle',d.vehicle_id),
  st=rows('PurchaseOrderItems').filter(l=>l.po_id==k).map(l=>storageOf(l.item_id)),need=st.includes('Frozen')?'Frozen':st.includes('Chilled')?'Chilled':null,
  chip=(ic,t)=>`<span class="rt-chip">${ic}<span>${t}</span></span>`,
  meta=[need&&chip(mark(need,15),need+' items'),v&&(v.has_refrigeration?chip(reefer(15),'Refrigerated vehicle'):need&&'<span class="tag warn">No refrigeration</span>')].filter(Boolean).join('');
 return`<div class="route${done?' arrived':''}${p.order_status=='Dispatched'?' rolling':''}" style="--n:${n};--i:${i}"><div class="rt-road" aria-hidden="true"><i></i></div>`
  +`<span class="rt-truck" aria-hidden="true">${ic('truck',24)}${v?.has_refrigeration?`<b>${ic('snow',11)}</b>`:''}</span>`
  +`<ol class="rt-stops" aria-label="Order progress">${STEPS.map((x,j)=>{const ok=j<i||(j==i&&done);return`<li class="${ok?'done':j==i?'now':''}"${j==i?' aria-current="step"':''}><i>${ok?'✓':''}</i>${x}</li>`}).join('')}</ol>`
  +(meta?`<div class="rt-meta">${meta}</div>`:'')+'</div>'}

/* order summary dialog: swap the plain step bar for the route, mark cold items and the refrigerated vehicle */
const _po=window.po;
window.po=function(k){_po.apply(this,arguments);try{
 const ol=dl.querySelector('ol.steps'),h=routeHTML(k);
 if(ol&&h){ol.insertAdjacentHTML('beforebegin',h);ol.remove();roll(dl.querySelector('.route'))}
 const cards=dl.querySelectorAll('.card'),lines=rows('PurchaseOrderItems').filter(l=>l.po_id==k);
 cards[0]?.querySelectorAll('tbody tr').forEach((tr,j)=>{const s=storageOf(lines[j]?.item_id);if(s)tr.cells[0].insertAdjacentHTML('beforeend',mark(s))});
 const d=rows('Delivery').find(x=>x.po_id==k),v=d&&find('Delivery_Vehicle',d.vehicle_id),vb=cards[1]?.querySelector('.kv')?.children[5];
 if(vb&&v?.has_refrigeration)vb.insertAdjacentHTML('beforeend',' '+reefer())}catch(e){console.error(e)}};

/* record pages: route on a purchase order, freshness bar on a batch */
const _detail=window.detail;
window.detail=function(t,k){_detail.apply(this,arguments);try{
 if(t=='Purchase_Order'){const h=routeHTML(k);if(h){$('#dtl .card')?.insertAdjacentHTML('beforebegin',`<div class="card"><h3>Order progress</h3>${h}</div>`);roll($('#dtl .route'))}}
 if(t=='Inventory_Batch'){const b=find(t,k),c=$('#dtl .kv')?.children[S[t].ks.indexOf('expiry_date')*2+1];if(c&&b)c.insertAdjacentHTML('beforeend',frHTML(b))}}catch(e){console.error(e)}};
})();
