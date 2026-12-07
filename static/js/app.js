/* NileKitchen Supply – front end. Talks to the Flask API (/api/...) which stores everything in SQL Server. */
// Field spec: type[:arg][flags]  types t n d dt b e fk:Table en:A|B  flags * required ! unique ~ read-only/derived
const S={
Restaurants:{g:'Customers & catalog',id:'restaurant_id',lab:'restaurant_name',f:{restaurant_name:'t*',commercial_reg_no:'t!',contact_email:'e',created_at:'dt'}},
Branches:{id:'branch_id',lab:'branch_name',f:{restaurant_id:'fk:Restaurants*',branch_name:'t*',city:'t',address:'t',manager_name:'t',phone:'t'}},
Category:{id:'category_id',lab:'category_name',f:{category_name:'t*',storage_type:'en:Dry|Chilled|Frozen*'}},
Item:{id:'item_id',lab:'item_name',f:{category_id:'fk:Category*',sku_code:'t*!',item_name:'t*',unit_of_measure:'t',reorder_level:'n',is_perishable:'b'}},
Supplier:{g:'Sourcing & inventory',id:'supplier_id',lab:'supplier_name',f:{supplier_name:'t*',contact_phone:'t',city:'t',rating:'n'}},
Warehouse:{id:'warehouse_id',lab:'warehouse_name',f:{warehouse_name:'t*',city:'t',capacity_pallets:'n',has_cold_storage:'b'}},
Inventory_Batch:{id:'batch_id',lab:'batch_number',f:{item_id:'fk:Item*',warehouse_id:'fk:Warehouse*',supplier_id:'fk:Supplier*',batch_number:'t*',quantity_available:'n*',expiry_date:'d',received_at:'dt'}},
SupplierItems:{pk:['supplier_id','item_id'],f:{supplier_id:'fk:Supplier*',item_id:'fk:Item*',unit_cost:'n*',lead_time_days:'n',is_preferred:'b'}},
Purchase_Order:{g:'Ordering & billing',id:'po_id',f:{branch_id:'fk:Branches*',warehouse_id:'fk:Warehouse*',order_status:'en:Pending|Confirmed|Dispatched|Delivered|Cancelled*',order_date:'dt*',requested_delivery_date:'d',total_amount:'n~'}},
PurchaseOrderItems:{pk:['po_id','item_id'],f:{po_id:'fk:Purchase_Order*',item_id:'fk:Item*',quantity_ordered:'n*',unit_price:'n*'}},
Invoice:{id:'invoice_id',f:{po_id:'fk:Purchase_Order*!',supplier_id:'fk:Supplier*',issue_date:'d*',due_date:'d',net_amount:'n*',payment_status:'en:Unpaid|Partial|Paid*'}},
Driver:{g:'Fulfilment',id:'driver_id',lab:'full_name',f:{full_name:'t*',phone:'t',license_number:'t!',status:'en:Available|On trip|Off duty'}},
Delivery_Vehicle:{id:'vehicle_id',lab:'plate_number',f:{plate_number:'t*!',vehicle_type:'t',max_load_kg:'n',has_refrigeration:'b'}},
Delivery:{id:'delivery_id',f:{po_id:'fk:Purchase_Order*!',driver_id:'fk:Driver*',vehicle_id:'fk:Delivery_Vehicle*',delivery_status:'en:Scheduled|In transit|Delivered|Failed',dispatched_at:'dt',delivered_at:'dt',temp_check_ok:'b'}},
Return:{g:'Returns',id:'return_id',f:{po_id:'fk:Purchase_Order*',batch_id:'fk:Inventory_Batch*',item_id:'fk:Item~',quantity_returned:'n*',return_reason:'t',return_action:'en:Refund|Replace|Credit note',refund_amount:'n',return_status:'en:Pending|Approved|Rejected|Completed',created_at:'dt'}}
};
const $=(s,e=document)=>e.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let G;for(const t in S){const e=S[t];G=e.g||G;e.g=G;e.name=t.replace(/_/g,' ');e.pk=e.pk||[e.id];e.auto=!!e.id;e.cols={};
 for(const f in e.f){const m=e.f[f].match(/^([a-z]+)(?::([^*!~]+))?([*!~]*)$/);e.cols[f]={type:m[1],arg:m[2],req:m[3].includes('*'),uniq:m[3].includes('!'),ro:m[3].includes('~')}}
 e.ks=e.auto?[e.id,...Object.keys(e.f)]:Object.keys(e.f)}
/* ---- icons (inline SVG, no dependencies) ---- */
const P={
dashboard:'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
store:'M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3',
pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0116 0zM12 7a3 3 0 100 6 3 3 0 000-6z',
tag:'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01',
box:'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
users:'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
warehouse:'M3 21V9l9-6 9 6v12M7 21v-6h10v6M7 11h10',
layers:'M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
link:'M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
clipboard:'M9 2h6v4H9zM15 4h3a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h3M9 12h6M9 16h4',
list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
receipt:'M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8M8 16h5',
user:'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
truck:'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM18.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
nav:'M3 11l19-9-9 19-2-8z',
undo:'M3 7v6h6M21 17a9 9 0 00-15-6.7L3 13',
book:'M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5zM4 19.5V22h16',
download:'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
edit:'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
trash:'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
eye:'M2 12s4-8 10-8 10 8 10 8-4 8-10 8S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
plus:'M12 5v14M5 12h14',
x:'M18 6L6 18M6 6l12 12',
search:'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
clock:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
wallet:'M20 12V8H6a2 2 0 010-4h12v4M4 6v12a2 2 0 002 2h14v-4M18 12a2 2 0 000 4h4v-4z',
inbox:'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.5-6.9A2 2 0 0016.8 4H7.2a2 2 0 00-1.7 1.1z',
check:'M20 6L9 17l-5-5',
alert:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 8v4M12 16h.01',
moon:'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
sun:'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
wave:'M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M2 15c2-3 4-3 6 0s4 3 6 0 4-3 6 0'
};
const ic=(n,s=18)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const IC={Restaurants:'store',Branches:'pin',Category:'tag',Item:'box',Supplier:'users',Warehouse:'warehouse',Inventory_Batch:'layers',SupplierItems:'link',Purchase_Order:'clipboard',PurchaseOrderItems:'list',Invoice:'receipt',Driver:'user',Delivery_Vehicle:'truck',Delivery:'nav',Return:'undo'};

/* ---- data layer (swap for Flask later) ---- */
let db={};
async function call(method,url,body){const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Request failed ('+r.status+')');return j}
const loadAll=async()=>{db=await call('GET','/api/all')};
const rows=t=>db[t],key=(t,r)=>S[t].pk.map(k=>r[k]).join('-'),find=(t,id)=>rows(t).find(r=>key(t,r)==id);
const lab=(t,id)=>{const r=find(t,id),e=S[t];return r?(e.lab?r[e.lab]:`${e.name.split(' ')[0]} #${key(t,r)}`):'–'};

/* ---- formatting ---- */
const MONEY=/amount|price|cost/;
const TONE={Delivered:'ok',Passed:'ok',Paid:'ok',Completed:'ok',Approved:'ok',Available:'ok',Confirmed:'info',Dispatched:'info','In transit':'info','On trip':'info',Chilled:'info',Frozen:'info',Pending:'warn',Partial:'warn',Scheduled:'warn',Unpaid:'bad',Cancelled:'bad',Failed:'bad',Rejected:'bad'};
const tag=v=>`<span class="tag ${TONE[v]||''}">${esc(v)}</span>`;
const money=v=>Number(v).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
/* only ISO date-times get their 'T' replaced; text like SKU “MT-001” is left alone */
const isoDT=s=>/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s)?s.replace('T',' '):s;
const plain=s=>String(s).replace(/<[^>]*>/g,'');
const fmt=(t,f,v)=>{const c=S[t].cols[f];if(v==null||v==='')return'–';if(!c)return esc(v);if(c.type=='fk')return esc(lab(c.arg,v));if(c.type=='b')return v?'<span class="yes">✓</span>':'–';if(c.type=='en')return tag(v);if(c.type=='n'&&MONEY.test(f))return money(v);return esc(isoDT(String(v)))};
const nice=(k,t)=>{let s=k.replace(/_/g,' ').replace(/\bpo\b/g,'PO').replace(/\bsku\b/g,'SKU');if(t&&S[t].cols[k]?.type=='fk')s=s.replace(/ id$/,'');return s};
const cls=(t,k)=>S[t].cols[k]?.type=='n'?'num':k==S[t].id?'id':'';
const abtn=(a,l,i,c='')=>`<button type="button" class="ib ${c}" data-a="${a}" title="${l}" aria-label="${l}">${ic(i,16)}</button>`;
const toast=(m,err)=>{const t=$('#toast');t.innerHTML=ic(err?'alert':'check',18)+`<span>${esc(m)}</span>`;clearTimeout(t.h);clearTimeout(t.h2);
 t.className=err?'err':'';/* popover = top layer, so the toast stays above open dialogs */
 if(t.showPopover){if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}requestAnimationFrame(()=>t.classList.add('show'));
 t.h=setTimeout(()=>{t.classList.remove('show');t.h2=setTimeout(()=>t.hidePopover?.(),250)},3400)};
const close=()=>$('#dlg').close();
const wire=()=>$('#dlg').querySelectorAll('[data-x]').forEach(b=>b.onclick=close);
function ask(msg,ok='Confirm',danger,title='Please confirm'){return new Promise(res=>{const d=$('#cfm');
 d.innerHTML=`<div><h2>${esc(title)}</h2><p class="msg">${msg}</p><form method="dialog" class="foot"><button class="btn ghost" value="0">Cancel</button><button class="btn${danger?' danger':''}" value="1">${esc(ok)}</button></form></div>`;
 d.returnValue='';d.onclose=()=>res(d.returnValue=='1');d.showModal()})}

/* ---- generic table page ---- */
function entity(t){const e=S[t];let sort={k:null,d:1};
 $('#view').innerHTML=`<div class="bar"><div class="search">${ic('search',16)}<input id="q" type="search" placeholder="Search ${esc(e.name.toLowerCase())}…" aria-label="Search ${esc(e.name.toLowerCase())}"></div><span class="meta" id="cnt"></span><button class="btn" id="add">${ic('plus',16)}Add ${esc(e.name.toLowerCase())}</button></div><div class="card flush" id="tbl"></div>`;
 const draw=()=>{const q=$('#q').value.toLowerCase().trim(),all=rows(t);
  let R=all.filter(r=>!q||e.ks.map(k=>plain(fmt(t,k,r[k]))).join(' ').toLowerCase().includes(q));
  if(sort.k){const v=r=>(e.cols[sort.k]?.type=='n'||sort.k==e.id)?Number(r[sort.k]):plain(fmt(t,sort.k,r[sort.k])).toLowerCase();
   R=[...R].sort((a,b)=>{const x=v(a),y=v(b);return(x<y?-1:x>y?1:0)*sort.d})}
  $('#cnt').textContent=q?`${R.length} of ${all.length}`:`${all.length} record${all.length==1?'':'s'}`;
  $('#tbl').innerHTML=R.length?`<table><thead><tr>${e.ks.map(k=>`<th class="${cls(t,k)}${sort.k==k?(sort.d>0?' asc':' desc'):''}" data-s="${k}" tabindex="0" aria-sort="${sort.k==k?(sort.d>0?'ascending':'descending'):'none'}">${nice(k,t)}</th>`).join('')}<th></th></tr></thead><tbody>${R.map(r=>`<tr>${e.ks.map(k=>`<td class="${cls(t,k)}">${fmt(t,k,r[k])}</td>`).join('')}<td class="act" data-k="${key(t,r)}">${t=='Purchase_Order'?abtn('v','View details','eye'):''}${abtn('e','Edit','edit')}${abtn('d','Delete','trash','d')}</td></tr>`).join('')}</tbody></table>`
   :`<div class="empty">${ic('inbox',34)}<p>${all.length?'No records match your search.':`No ${esc(e.name.toLowerCase())} yet.`}</p>${all.length?'':`<button class="btn" data-a="add">${ic('plus',16)}Add the first one</button>`}</div>`};
 draw();$('#q').oninput=draw;$('#add').onclick=()=>form(t);
 $('#tbl').onclick=ev=>{const s=ev.target.closest('th[data-s]');if(s){const k=s.dataset.s;sort=sort.k==k?{k,d:-sort.d}:{k,d:1};return draw()}
  const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a=='add')return form(t);
  const k=b.closest('td').dataset.k;a=='e'?form(t,find(t,k)):a=='d'?del(t,k):po(k)};
 $('#tbl').onkeydown=ev=>{if((ev.key=='Enter'||ev.key==' ')&&ev.target.matches('th[data-s]')){ev.preventDefault();ev.target.click()}}}

function form(t,r){const e=S[t],isNew=!r;r=r||{};
 const fields=Object.entries(e.cols).map(([f,c])=>{const v=r[f],dis=c.ro||(!isNew&&!e.auto&&e.pk.includes(f)),L=nice(f,t)+(c.req?'<sup>*</sup>':''),a=`id="f_${f}" ${dis?'disabled':''}`;
  if(c.type=='b')return`<label class="ck"><input type="checkbox" ${a} ${v?'checked':''}><span>${L}</span></label>`;
  let h;if(c.type=='fk'){const pk=S[c.arg].pk[0];h=`<select ${a}><option value="">Select…</option>${rows(c.arg).filter(x=>!c.uniq||x[pk]==v||!rows(t).some(y=>y[f]==x[pk])).map(x=>`<option value="${x[pk]}" ${x[pk]==v?'selected':''}>${esc(lab(c.arg,x[pk]))}</option>`).join('')}</select>`}
  else if(c.type=='en')h=`<select ${a}><option value="">Select…</option>${c.arg.split('|').map(o=>`<option ${o==v?'selected':''}>${o}</option>`).join('')}</select>`;
  else h=`<input ${a} type="${{n:'number',d:'date',dt:'datetime-local',e:'email'}[c.type]||'text'}" ${c.type=='n'?'step="any" min="0"':''} value="${esc(v)}">`;
  return`<label>${L}${h}</label>`}).join('');
 $('#dlg').innerHTML=`<div><div class="dh"><h2 id="dt">${isNew?'Add':'Edit'} ${esc(e.name.toLowerCase())}</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x',18)}</button></div><form id="frm" novalidate><div class="grid">${fields}</div><div class="foot"><span class="hint"><sup>*</sup> Required</span><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">${isNew?'Add record':'Save changes'}</button></div></form></div>`;
 $('#dlg').showModal();wire();
 if(t=='Return'){const sync=()=>{const b=find('Inventory_Batch',$('#f_batch_id').value);$('#f_item_id').value=b?b.item_id:''};$('#f_batch_id').onchange=sync;sync()}
 if(t=='PurchaseOrderItems'&&isNew)$('#f_item_id').onchange=()=>{const s=rows('SupplierItems').filter(x=>x.item_id==$('#f_item_id').value).sort((a,b)=>b.is_preferred-a.is_preferred)[0];if(s&&!$('#f_unit_price').value)$('#f_unit_price').value=s.unit_cost};
 $('#frm').onsubmit=async ev=>{ev.preventDefault();const o={...r};
  for(const f in e.cols){const c=e.cols[f],el=$('#f_'+f);let v=c.type=='b'?+el.checked:el.value;if(v!==''&&(c.type=='fk'||c.type=='n'))v=Number(v);o[f]=v===''?null:v}
  if(t=='Return')o.item_id=find('Inventory_Batch',o.batch_id)?.item_id??null;
  const bad=(m,f)=>{toast(m,1);const el=f&&$('#f_'+f);if(el){const l=el.closest('label');l.classList.add('err');el.focus();el.addEventListener('input',()=>l.classList.remove('err'),{once:true})}};
  for(const f in e.cols){const c=e.cols[f];if(c.req&&o[f]==null)return bad(`Please fill in “${nice(f,t)}”.`,f);
   if(c.uniq&&o[f]!=null&&rows(t).some(y=>y!==r&&y[f]==o[f]))return bad(`“${nice(f,t)}” must be unique — ${o[f]} already exists.`,f)}
  if(isNew&&!e.auto&&rows(t).some(y=>key(t,y)==key(t,o)))return bad('This combination already exists.');
  if(t=='Inventory_Batch'&&o.expiry_date&&o.received_at&&o.expiry_date<o.received_at.slice(0,10))return bad('Expiry date cannot be before the received date.','expiry_date');
  if(t=='Delivery'){const per=rows('PurchaseOrderItems').some(l=>l.po_id==o.po_id&&find('Item',l.item_id)?.is_perishable),v=find('Delivery_Vehicle',o.vehicle_id);
   if(per&&v&&!v.has_refrigeration&&!await ask('This order has perishable items but the vehicle has no refrigeration. Save anyway?','Save anyway',0,'No refrigeration'))return}
  try{await call(isNew?'POST':'PUT',isNew?`/api/${t}`:`/api/${t}/${key(t,r)}`,o);await loadAll();close();toast(isNew?'Record added':'Changes saved');go()}catch(x){bad(x.message)}}}

async function del(t,k){const refs=[];for(const T in S)for(const f in S[T].cols){const c=S[T].cols[f];if(c.type=='fk'&&c.arg==t){const n=rows(T).filter(x=>x[f]==k).length;if(n)refs.push(`${n} in ${S[T].name.toLowerCase()}`)}}
 if(refs.length)return toast('Can’t delete: still used by '+refs.join(', ')+'.',1);
 if(!await ask(`Delete “${esc(lab(t,k))}”? This can’t be undone.`,'Delete record',1,'Delete record?'))return;
 try{await call('DELETE',`/api/${t}/${k}`);await loadAll();toast('Record deleted');go()}catch(x){toast(x.message,1)}}

/* ---- purchase order detail ---- */
const STEPS=['Pending','Confirmed','Dispatched','Delivered'];
const steps=s=>{if(s=='Cancelled')return`<div style="margin-bottom:16px">${tag('Cancelled')}</div>`;const i=STEPS.indexOf(s);
 return`<ol class="steps" aria-label="Order progress">${STEPS.map((x,j)=>`<li class="${j<i||(j==i&&s=='Delivered')?'done':j==i?'now':''}"${j==i?' aria-current="step"':''}><i>${j<i||(j==i&&s=='Delivered')?'✓':''}</i>${x}</li>`).join('')}</ol>`};
function po(k){const p=find('Purchase_Order',k),b=find('Branches',p.branch_id),L=rows('PurchaseOrderItems').filter(l=>l.po_id==k),d=rows('Delivery').find(x=>x.po_id==k),iv=rows('Invoice').find(x=>x.po_id==k),R=rows('Return').filter(x=>x.po_id==k);
 const kv=(a,v)=>`<span>${a}</span><b>${v}</b>`,tb=(h,B)=>`<table><thead><tr>${h.map(x=>x[0]=='>'?`<th class="num">${x.slice(1)}</th>`:`<th>${x}</th>`).join('')}</tr></thead><tbody>${B}</tbody></table>`;
 $('#dlg').innerHTML=`<div><div class="dh"><h2 id="dt">Purchase order #${k}</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x',18)}</button></div>${steps(p.order_status)}
 <div class="kv">${kv('Restaurant',esc(lab('Restaurants',b.restaurant_id)))}${kv('Branch',esc(b.branch_name))}${kv('Warehouse',esc(lab('Warehouse',p.warehouse_id)))}${kv('Status',tag(p.order_status))}${kv('Ordered',fmt('Purchase_Order','order_date',p.order_date))}${kv('Total (EGP)',fmt('Purchase_Order','total_amount',p.total_amount))}</div>
 <div class="card"><h3>Items</h3>${L.length?tb(['Item','>Qty','>Unit price','>Line total'],L.map(l=>`<tr><td>${esc(lab('Item',l.item_id))}</td><td class="num">${l.quantity_ordered}</td><td class="num">${money(l.unit_price)}</td><td class="num">${money(l.quantity_ordered*l.unit_price)}</td></tr>`).join('')):'<div class="empty">No items yet.</div>'}</div>
 <div class="card"><h3>Delivery</h3>${d?`<div class="kv">${kv('Status',tag(d.delivery_status))}${kv('Driver',esc(lab('Driver',d.driver_id)))}${kv('Vehicle',esc(lab('Delivery_Vehicle',d.vehicle_id)))}${kv('Temperature check',d.temp_check_ok?tag('Passed'):'Not recorded')}</div>`:'<div class="empty">Not dispatched yet.</div>'}</div>
 <div class="card"><h3>Invoice</h3>${iv?`<div class="kv">${kv('Net amount',money(iv.net_amount))}${kv('Due',iv.due_date||'–')}${kv('Payment',tag(iv.payment_status))}</div>`:'<div class="empty">Not invoiced yet.</div>'}</div>
 <div class="card"><h3>Returns</h3>${R.length?tb(['Item','>Qty','Reason','Status'],R.map(x=>`<tr><td>${esc(lab('Item',x.item_id))}</td><td class="num">${x.quantity_returned}</td><td>${esc(x.return_reason)}</td><td>${tag(x.return_status)}</td></tr>`).join('')):'<div class="empty">No returns.</div>'}</div>
 <div class="foot"><button class="btn ghost" data-x>Close</button></div></div>`;$('#dlg').showModal();wire()}

/* ---- dashboard: customizable analytics (widgets saved per browser in localStorage) ---- */
Object.assign(P,{left:'M19 12H5M12 19l-7-7 7-7',right:'M5 12h14M12 5l7 7-7 7',copy:'M9 9h11v11H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',sliders:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',reset:'M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5'});
const MON=d=>d?String(d).slice(0,7):null,TIME=new Set(['Month']),PAL=8,DK='nk-dash',IDS={Orders:'clipboard',Lines:'list',Invoices:'wallet',Stock:'layers',Deliveries:'truck',Returns:'undo'};
const expB=d=>{if(!d)return'No expiry';const n=Math.ceil((new Date(d)-new Date())/864e5);return n<0?'Expired':n<=30?'Within 30 days':n<=90?'31–90 days':'Over 90 days'};
const ctx=id=>{const p=find('Purchase_Order',id)||{},b=find('Branches',p.branch_id)||{};return{p,b,r:b.restaurant_id,R:lab('Restaurants',b.restaurant_id)}};
/* Datasets: d = dimensions you can group/filter by, num = numeric fields [label, isMoney]. Rows are flattened across the joins. */
const DS={
Orders:{n:'Purchase orders',u:'Orders',d:'Status,Restaurant,Branch,City,Warehouse,Month'.split(','),num:{Amount:['Order value',1]},
 get:()=>rows('Purchase_Order').map(o=>{const{b,r,R}=ctx(o.po_id);return{_d:o.order_date,_r:r,Status:o.order_status,Restaurant:R,Branch:lab('Branches',o.branch_id),City:b.city||'–',Warehouse:lab('Warehouse',o.warehouse_id),Month:MON(o.order_date),Amount:o.total_amount}})},
Lines:{n:'Order lines (items sold)',u:'Lines',d:'Item,Category,Storage,Restaurant,Month'.split(','),num:{Quantity:['Quantity'],Revenue:['Line value',1]},
 get:()=>rows('PurchaseOrderItems').map(l=>{const{p,r,R}=ctx(l.po_id),it=find('Item',l.item_id)||{},c=find('Category',it.category_id)||{};return{_d:p.order_date,_r:r,Item:lab('Item',l.item_id),Category:c.category_name||'–',Storage:c.storage_type||'–',Restaurant:R,Month:MON(p.order_date),Quantity:l.quantity_ordered,Revenue:l.quantity_ordered*l.unit_price}})},
Invoices:{n:'Invoices',u:'Invoices',d:'Payment,Supplier,Restaurant,Month'.split(','),num:{Amount:['Net amount',1]},
 get:()=>rows('Invoice').map(i=>{const{r,R}=ctx(i.po_id);return{_d:i.issue_date,_r:r,Payment:i.payment_status,Supplier:lab('Supplier',i.supplier_id),Restaurant:R,Month:MON(i.issue_date),Amount:i.net_amount}})},
Stock:{n:'Inventory batches',u:'Batches',d:'Warehouse,Item,Category,Storage,Supplier,Expiry,Month'.split(','),num:{Quantity:['Units in stock'],Value:['Stock value (at supplier cost)',1]},
 get:()=>rows('Inventory_Batch').map(b=>{const it=find('Item',b.item_id)||{},c=find('Category',it.category_id)||{},sc=rows('SupplierItems').find(s=>s.supplier_id==b.supplier_id&&s.item_id==b.item_id);
  return{_d:b.received_at,Warehouse:lab('Warehouse',b.warehouse_id),Item:lab('Item',b.item_id),Category:c.category_name||'–',Storage:c.storage_type||'–',Supplier:lab('Supplier',b.supplier_id),Expiry:expB(b.expiry_date),Month:MON(b.received_at),Quantity:b.quantity_available,Value:sc?b.quantity_available*sc.unit_cost:null}})},
Deliveries:{n:'Deliveries',u:'Deliveries',d:['Status','Driver','Vehicle','Cold chain','Restaurant','Month'],num:{Hours:['Transit hours']},
 get:()=>rows('Delivery').map(x=>{const{p,r,R}=ctx(x.po_id),t=x.dispatched_at||p.order_date;return{_d:t,_r:r,Status:x.delivery_status,Driver:lab('Driver',x.driver_id),Vehicle:lab('Delivery_Vehicle',x.vehicle_id),'Cold chain':x.temp_check_ok?'Passed':'Not passed',Restaurant:R,Month:MON(t),Hours:x.dispatched_at&&x.delivered_at?(new Date(x.delivered_at)-new Date(x.dispatched_at))/36e5:null}})},
Returns:{n:'Returns',u:'Returns',d:'Reason,Action,Status,Item,Restaurant,Month'.split(','),num:{Quantity:['Quantity returned'],Refund:['Refund amount',1]},
 get:()=>rows('Return').map(x=>{const{r,R}=ctx(x.po_id);return{_d:x.created_at,_r:r,Reason:x.return_reason||'–',Action:x.return_action||'–',Status:x.return_status,Item:lab('Item',x.item_id),Restaurant:R,Month:MON(x.created_at),Quantity:x.quantity_returned,Refund:x.refund_amount}})}
};
const MS=D=>[['count','Count of '+D.u.toLowerCase()],...Object.entries(D.num).flatMap(([k,[n]])=>[['sum:'+k,'Total '+n.toLowerCase()],['avg:'+k,'Average '+n.toLowerCase()]])];
const mname=(D,m)=>MS(D).find(x=>x[0]==m)?.[1]||m;
const agg=(R,dim,f)=>{const g=new Map;for(const r of R){const k=r[dim]??'–';let a=g.get(k);if(!a)g.set(k,a={s:0,n:0,c:0});a.c++;const v=f?r[f]:null;if(v!=null&&v!==''&&!isNaN(v)){a.s+=+v;a.n++}}return g};
const val=(a,A)=>!a?0:A=='count'?a.c:A=='sum'?a.s:a.n?a.s/a.n:0;
const fm=(D,A,F,v)=>A!='count'&&D.num[F]?.[1]?money(v):(+v).toLocaleString(undefined,{maximumFractionDigits:1});
const short=v=>{const a=Math.abs(v);return a>=1e6?+(v/1e6).toFixed(1)+'M':a>=1e3?+(v/1e3).toFixed(1)+'k':+(+v).toFixed(1)+''};
const nm=m=>{if(m<=0)return 1;const p=10**Math.floor(Math.log10(m)),f=m/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p};
const TC={ok:'var(--ok-fg)',warn:'var(--a)',bad:'var(--bad-fg)',info:'var(--info-fg)'};
const colr=(k,i)=>TC[TONE[k]]||`var(--c${i%PAL+1})`;
const uid=()=>'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const DEF=()=>({per:'all',rest:'',w:[
 {t:'kpi',title:'Purchase orders',ds:'Orders',m:'count',w:3,ic:'clipboard'},
 {t:'kpi',title:'Open orders',ds:'Orders',m:'count',f:{d:'Status',v:['Pending','Confirmed','Dispatched']},w:3,ic:'clock',tone:'info'},
 {t:'kpi',title:'Unpaid invoices',ds:'Invoices',m:'sum:Amount',f:{d:'Payment',v:['Unpaid','Partial']},w:3,ic:'wallet',tone:'bad'},
 {t:'kpi',title:'Batches expiring within 30 days',ds:'Stock',m:'count',f:{d:'Expiry',v:['Expired','Within 30 days']},w:3,ic:'alert',tone:'warn'},
 {t:'area',title:'Order value by month',ds:'Orders',m:'sum:Amount',dim:'Month',by:'',top:12,w:8},
 {t:'donut',title:'Invoices by payment status',ds:'Invoices',m:'sum:Amount',dim:'Payment',by:'',top:6,sort:'val',w:4},
 {t:'hbar',title:'Orders by status',ds:'Orders',m:'count',dim:'Status',by:'',top:8,sort:'val',w:6},
 {t:'hbar',title:'Units in stock by warehouse',ds:'Stock',m:'sum:Quantity',dim:'Warehouse',by:'',top:8,sort:'val',w:6},
 {t:'bar',title:'Top items by sales value',ds:'Lines',m:'sum:Revenue',dim:'Item',by:'',top:8,sort:'val',w:6},
 {t:'bar',title:'Returns by reason',ds:'Returns',m:'count',dim:'Reason',by:'Status',top:6,sort:'val',w:6},
 {t:'fefo',title:'Stock to ship first',top:10,w:12}].map(w=>({id:uid(),...w}))});
let CFG;try{CFG=JSON.parse(localStorage.getItem(DK))}catch(e){}if(!CFG||!Array.isArray(CFG.w))CFG=DEF();
const saveCfg=()=>{try{localStorage.setItem(DK,JSON.stringify(CFG))}catch(e){}};

function calc(w){const D=DS[w.ds],[A,F]=w.m.split(':'),fv=v=>fm(D,A,F,v),cut=CFG.per!='all'?new Date(Date.now()-CFG.per*864e5).toISOString().slice(0,10):null;
 let R=D.get().filter(r=>(!cut||!r._d||String(r._d).slice(0,10)>=cut)&&(!CFG.rest||r._r==null||r._r==CFG.rest));
 if(w.f?.d&&w.f.v?.length)R=R.filter(r=>w.f.v.includes(String(r[w.f.d]))!=!!w.f.not);
 if(w.t=='kpi')return{v:val(agg(R,'__',F).get('–'),A),fv,money:A!='count'&&D.num[F]?.[1]};
 const dim=w.dim,g=agg(R,dim,F);let L=[...g.keys()],Sx;
 L=TIME.has(dim)?L.sort().slice(-w.top):L.sort(w.sort=='lab'?(x,y)=>x.localeCompare(y):(x,y)=>val(g.get(y),A)-val(g.get(x),A)).slice(0,w.top);
 if(w.by&&w.by!=dim&&['bar','line','area'].includes(w.t)){const sg=agg(R,w.by,F),N=[...sg.keys()].sort((x,y)=>val(sg.get(y),A)-val(sg.get(x),A)).slice(0,6);
  Sx=N.map(n=>{const m=agg(R.filter(r=>(r[w.by]??'–')==n),dim,F);return{name:n,v:L.map(l=>val(m.get(l),A))}})}
 else Sx=[{name:mname(D,w.m),v:L.map(l=>val(g.get(l),A))}];
 return{L,Sx,fv,A}}

function cart(w,c){const{L,Sx,fv}=c,W=600,H=250,l=46,r=10,t=10,b=30,pw=W-l-r,ph=H-t-b,stack=w.t=='bar'&&Sx.length>1,n=L.length,sw=pw/n,step=Math.ceil(n/8);
 const mx=nm(Math.max(0,...L.map((_,i)=>stack?Sx.reduce((s,x)=>s+x.v[i],0):Math.max(...Sx.map(x=>x.v[i]))))),y=v=>t+ph-v/mx*ph;
 let o=`<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${esc(w.title)}">`;
 for(let i=0;i<=4;i++){const v=mx*i/4;o+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l-6}" y="${y(v)+4}" text-anchor="end" class="ax">${short(v)}</text>`}
 L.forEach((x,i)=>{if(i%step==0)o+=`<text x="${l+sw*(i+.5)}" y="${H-10}" text-anchor="middle" class="ax">${esc(x.length>10?x.slice(0,9)+'…':x)}</text>`});
 if(w.t=='bar'){const k=stack?1:Sx.length,bw=Math.min(44,sw*.72/k);L.forEach((x,i)=>{let acc=0;Sx.forEach((s,j)=>{const v=s.v[i];o+=`<rect x="${l+sw*(i+.5)-bw*k/2+(stack?0:j*bw)}" y="${y(acc+v)}" width="${bw}" height="${Math.max(v/mx*ph,0)}" rx="2" fill="${colr(s.name,j)}"><title>${esc(x)} · ${esc(s.name)}: ${fv(v)}</title></rect>`;acc+=v})})}
 else Sx.forEach((s,j)=>{const P2=s.v.map((v,i)=>[l+sw*(i+.5),y(v)]),k=colr(s.name,j),d=P2.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  if(w.t=='area'&&P2.length)o+=`<path d="${d}L${P2.at(-1)[0]} ${t+ph}L${P2[0][0]} ${t+ph}Z" fill="${k}" opacity=".16"/>`;
  o+=`<path d="${d}" fill="none" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/>`+P2.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${k}"><title>${esc(L[i])} · ${esc(s.name)}: ${fv(s.v[i])}</title></circle>`).join('')});
 return o+'</svg>'+(Sx.length>1?`<div class="lg">${Sx.map((s,j)=>`<span><i style="background:${colr(s.name,j)}"></i>${esc(s.name)}</span>`).join('')}</div>`:'')}

function fefo(w){const days=d=>Math.ceil((new Date(d)-new Date())/864e5),B=rows('Inventory_Batch').filter(b=>b.expiry_date).sort((a,b)=>a.expiry_date<b.expiry_date?-1:1).slice(0,w.top||10);
 return B.length?`<table><thead><tr><th>Order</th><th>Batch</th><th>Item</th><th>Warehouse</th><th class="num">Qty</th><th>Expires</th><th>Status</th></tr></thead><tbody>${B.map((b,n)=>{const d=days(b.expiry_date);return`<tr><td><span class="rank">${n+1}</span></td><td>${esc(b.batch_number)}</td><td>${esc(lab('Item',b.item_id))}</td><td>${esc(lab('Warehouse',b.warehouse_id))}</td><td class="num">${b.quantity_available}</td><td>${b.expiry_date}</td><td><span class="tag ${d<0?'bad':d<=30?'warn':'ok'}">${d<0?'Expired':d+' days left'}</span></td></tr>`}).join('')}</tbody></table>`:'<div class="empty">No batches recorded yet.</div>'}

function wbody(w){if(w.t=='fefo')return fefo(w);const c=calc(w);
 if(w.t=='kpi')return`<b>${c.fv(c.v)}${c.money?' EGP':''}</b>`;
 if(!c.L.length)return'<div class="empty">No data for these filters.</div>';
 const v=c.Sx[0].v;
 if(w.t=='hbar'){const m=Math.max(...v,1e-9);return c.L.map((l,i)=>`<div class="row v"><span title="${esc(l)}">${esc(l)}</span><div class="trk"><i style="width:${v[i]/m*100}%;background:${colr(l,i)}"></i></div><em>${c.fv(v[i])}</em></div>`).join('')}
 if(w.t=='donut'){const T=v.reduce((a,b)=>a+b,0)||1,R=70,C=2*Math.PI*R;let a=0;
  return`<div class="dn"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(w.title)}">${v.map((x,i)=>{const n=x/T*C,s=`<circle cx="100" cy="100" r="${R}" fill="none" stroke="${colr(c.L[i],i)}" stroke-width="28" stroke-dasharray="${n.toFixed(2)} ${(C-n).toFixed(2)}" stroke-dashoffset="${(-a).toFixed(2)}" transform="rotate(-90 100 100)"><title>${esc(c.L[i])}: ${c.fv(x)}</title></circle>`;a+=n;return s}).join('')}${c.A=='avg'?'':`<text x="100" y="102" text-anchor="middle" class="dv">${short(T)}</text><text x="100" y="120" text-anchor="middle" class="ax">Total</text>`}</svg><div class="lg">${c.L.map((l,i)=>`<span><i style="background:${colr(l,i)}"></i>${esc(l)} · <b>${c.fv(v[i])}</b> (${Math.round(v[i]/T*100)}%)</span>`).join('')}</div></div>`}
 return cart(w,c)}
const subT=w=>{if(w.t=='fefo')return'Earliest expiry first (FEFO), so the oldest stock leaves before it spoils.';const D=DS[w.ds];return mname(D,w.m)+' by '+w.dim.toLowerCase()+(w.by&&['bar','line','area'].includes(w.t)?' and '+w.by.toLowerCase():'')+(w.f?.d&&w.f.v?.length?` · ${w.f.not?'excluding':'only'} ${w.f.d.toLowerCase()}: ${w.f.v.join(', ')}`:'')};
const autoT=n=>n.t=='fefo'?'Stock to ship first':n.t=='kpi'?mname(DS[n.ds],n.m):`${mname(DS[n.ds],n.m)} by ${n.dim.toLowerCase()}`;

function wedit(w,isNew,cb){const o=JSON.parse(JSON.stringify(w)),T={kpi:'Single number (KPI)',bar:'Column chart',hbar:'Ranked bars',line:'Line chart',area:'Area chart',donut:'Donut chart',fefo:'FEFO expiry table'};
 const opts=L=>L.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join(''),sel=(id,L)=>`<select id="w_${id}">${opts(L)}</select>`,g=id=>$('#w_'+id);
 $('#dlg').innerHTML=`<div><div class="dh"><h2 id="dt">${isNew?'Add':'Edit'} widget</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x',18)}</button></div><form id="wf" novalidate><div class="grid">
 <label style="grid-column:1/-1">Title<input id="w_title" value="${esc(o.title)}" placeholder="Leave blank to name it automatically"></label>
 <label>Display as${sel('t',Object.entries(T))}</label><label>Width${sel('w',[[3,'¼ (small)'],[4,'⅓'],[6,'½'],[8,'⅔'],[12,'Full width']])}</label>
 <label>Data${sel('ds',Object.entries(DS).map(([k,v])=>[k,v.n]))}</label><label>Measure<select id="w_m"></select></label>
 <label>Group by<select id="w_dim"></select></label><label>Break down by (optional)<select id="w_by"></select></label>
 <label>Show top<input id="w_top" type="number" min="1" max="50"></label><label>Order${sel('sort',[['val','Highest first'],['lab','A → Z']])}</label>
 <label>Only where<select id="w_fd"></select></label><label>…is one of<select id="w_fv" multiple size="4"></select></label>
 <label class="ck"><input type="checkbox" id="w_not"><span>Exclude those values instead</span></label><label>Accent colour${sel('tone',[['','Teal'],['info','Blue'],['warn','Amber'],['bad','Red']])}</label>
 </div><div class="foot"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">${isNew?'Add widget':'Save'}</button></div></form></div>`;
 const fill=(id,L,v,blank)=>{g(id).innerHTML=(blank?'<option value="">None</option>':'')+opts(L);if(v!=null&&L.some(x=>x[0]==v))g(id).value=v},
 fv=()=>{const D=DS[g('ds').value],d=g('fd').value,V=d?[...new Set(D.get().map(r=>String(r[d]??'–')))].sort():[];g('fv').innerHTML=V.map(x=>`<option ${o.f?.d==d&&o.f.v?.includes(x)?'selected':''}>${esc(x)}</option>`).join('')},
 lock=()=>{const t=g('t').value,k=t=='kpi',f=t=='fefo';for(const i of['ds','m','dim','by','top','sort','fd','fv','not'])g(i).disabled=f&&i!='top'||k&&['dim','by','top','sort'].includes(i);if(!['bar','line','area'].includes(t))g('by').disabled=true},
 ds=()=>{const D=DS[g('ds').value],X=D.d.map(x=>[x,x]);fill('m',MS(D),o.m);fill('dim',X,o.dim);fill('by',X,o.by,1);fill('fd',X,o.f?.d,1);fv();lock()};
 g('t').value=o.t;g('w').value=o.w;g('ds').value=o.ds||'Orders';g('top').value=o.top||8;g('sort').value=o.sort||'val';g('tone').value=o.tone||'';g('not').checked=!!o.f?.not;ds();
 g('ds').onchange=()=>{o.m=o.dim=o.by='';o.f=null;ds()};g('fd').onchange=fv;g('t').onchange=lock;
 $('#dlg').showModal();wire();
 $('#wf').onsubmit=ev=>{ev.preventDefault();const n={id:o.id,t:g('t').value,w:+g('w').value,ds:g('ds').value,m:g('m').value,dim:g('dim').value,by:g('by').value,top:Math.max(1,Math.min(50,+g('top').value||8)),sort:g('sort').value,tone:g('tone').value,ic:o.ic},fd=g('fd').value,fvs=[...g('fv').selectedOptions].map(x=>x.value);
  if(fd&&fvs.length)n.f={d:fd,v:fvs,not:g('not').checked};n.title=g('title').value.trim()||autoT(n);close();cb(n)}}

function dash(){let ed=false,drag=null;
 const rs=rows('Restaurants'),opt=(L,v)=>L.map(([a,b])=>`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`).join('');
 $('#view').innerHTML=`<div class="bar"><label class="inl">Period<select id="per">${opt([['all','All time'],[30,'Last 30 days'],[90,'Last 90 days'],[180,'Last 6 months'],[365,'Last 12 months']],CFG.per)}</select></label><label class="inl">Restaurant<select id="rst">${opt([['','All restaurants'],...rs.map(r=>[r.restaurant_id,r.restaurant_name])],CFG.rest)}</select></label><span class="meta" id="em"></span><span class="tools" id="tl"></span></div><div class="wgrid" id="grid"></div>`;
 const tools=()=>{$('#tl').innerHTML=ed?`<button class="btn ghost" id="rst0">${ic('reset',16)}Reset</button><button class="btn ghost" id="aw">${ic('plus',16)}Add widget</button><button class="btn" id="cz">${ic('check',16)}Done</button>`:`<button class="btn ghost" id="cz">${ic('sliders',16)}Customize</button>`;
  $('#em').textContent=ed?'Drag cards or use the arrows to reorder.':'';
  $('#cz').onclick=()=>{ed=!ed;tools();draw()};
  if(ed){$('#aw').onclick=()=>wedit({id:uid(),t:'bar',w:6,ds:'Orders',m:'count',dim:'Status',by:'',top:8,sort:'val',title:''},1,n=>{CFG.w.push(n);saveCfg();draw();toast('Widget added')});
   $('#rst0').onclick=async()=>{if(!await ask('Restore the default dashboard? Your custom widgets will be removed.','Reset',1,'Reset dashboard?'))return;CFG=DEF();saveCfg();$('#per').value='all';$('#rst').value='';draw();toast('Dashboard reset')}}};
 const draw=()=>{$('#grid').innerHTML=CFG.w.map(w=>{let b,s='';try{b=wbody(w);s=subT(w)}catch(x){b=`<div class="empty">Can’t draw this widget: ${esc(x.message)}</div>`}
  const k=w.t=='kpi',tb=ed?`<div class="wt">${abtn('l','Move earlier','left')}${abtn('r','Move later','right')}${abtn('e','Edit widget','sliders')}${abtn('c','Duplicate','copy')}${abtn('d','Remove','trash','d')}</div>`:'';
  return`<article class="${k?'kpi':'card'} wg${ed?' ed':''}" style="--w:${w.w}" data-id="${w.id}"${ed?' draggable="true"':''}>${tb}${k?`<div class="ico ${w.tone||''}">${ic(w.ic||IDS[w.ds],20)}</div>${b}<small>${esc(w.title)}</small>`:`<h3>${esc(w.title)}<small>${esc(s)}</small></h3>${b}`}</article>`}).join('')||`<div class="card empty">${ic('inbox',34)}<p>Your dashboard is empty.</p></div>`};
 $('#per').onchange=e=>{CFG.per=e.target.value;saveCfg();draw()};$('#rst').onchange=e=>{CFG.rest=e.target.value;saveCfg();draw()};
 const gr=$('#grid'),idx=id=>CFG.w.findIndex(w=>w.id==id),mv=(i,j)=>{if(j<0||j>=CFG.w.length||i==j)return;CFG.w.splice(j,0,CFG.w.splice(i,1)[0]);saveCfg();draw()};
 gr.onclick=async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const id=b.closest('.wg').dataset.id,i=idx(id),w=CFG.w[i],a=b.dataset.a;
  if(a=='l')mv(i,i-1);else if(a=='r')mv(i,i+1);
  else if(a=='e')wedit(w,0,n=>{CFG.w[idx(id)]=n;saveCfg();draw();toast('Widget saved')});
  else if(a=='c'){CFG.w.splice(i+1,0,{...JSON.parse(JSON.stringify(w)),id:uid(),title:w.title+' (copy)'});saveCfg();draw()}
  else if(a=='d'&&await ask(`Remove “${esc(w.title)}” from the dashboard?`,'Remove',1,'Remove widget?')){CFG.w.splice(idx(id),1);saveCfg();draw()}};
 gr.ondragstart=e=>{drag=e.target.closest('.wg')?.dataset.id};gr.ondragover=e=>{if(drag&&e.target.closest('.wg'))e.preventDefault()};
 gr.ondrop=e=>{const t=e.target.closest('.wg');if(drag&&t){e.preventDefault();mv(idx(drag),idx(t.dataset.id))}drag=null};
 tools();draw()}

/* ---- project documentation ---- */
const TY={t:'text',n:'number',d:'date',dt:'date & time',b:'yes / no',e:'email',en:'list'};
function docs(){const T=Object.keys(S),fks=T.reduce((n,t)=>n+Object.values(S[t].cols).filter(c=>c.type=='fk').length,0),junc=T.filter(t=>S[t].pk.length>1).length;
 $('#view').innerHTML=`<div class="card"><h3>About the project</h3><p class="lead">NileKitchen Supply coordinates ingredient procurement, cold-chain warehouse storage, branch ordering, fleet dispatch, invoicing and returns for partner restaurants. Stock is issued first-expired-first-out (FEFO) using each batch’s expiry date.</p>
 <div class="stats"><div><b>${T.length-junc}</b><span>Entities</span></div><div><b>${T.length}</b><span>Tables (3NF)</span></div><div><b>${fks}</b><span>Foreign keys</span></div><div><b>${junc}</b><span>Junction tables</span></div><div><b>SQL Server</b><span>Database</span></div></div></div>
 <div class="card"><h3>Conceptual ERD<small>Select the diagram to open it full size.</small></h3><a href="assets/ERD.png" target="_blank" rel="noopener"><img class="erd" src="assets/ERD.png" alt="Conceptual ERD of NileKitchen Supply"></a></div>
 <h3 class="sec">Data dictionary</h3><div class="dict">${T.map(t=>`<div class="card"><h4>${esc(t)}<small>${S[t].pk.length>1?'junction table':S[t].g}</small></h4><ul>${S[t].ks.map(f=>{const c=S[t].cols[f],pk=S[t].pk.includes(f);return`<li>${nice(f)} ${pk?'<span class="tag pk">PK</span>':''}${c?.type=='fk'?`<span class="tag fk">FK → ${c.arg}</span>`:''}<span class="ty">${c?(c.type=='fk'?'':TY[c.type]):'number'}</span></li>`}).join('')}</ul></div>`).join('')}</div>`}

/* ---- export ---- */
function exportSQL(){const v=x=>x==null?'NULL':typeof x=='number'?x:`N'${isoDT(String(x)).replace(/'/g,"''")}'`;let s='-- NileKitchen sample data\n';
 for(const t in S){const e=S[t];if(!rows(t).length)continue;if(e.auto)s+=`SET IDENTITY_INSERT [${t}] ON;\n`;
  rows(t).forEach(r=>s+=`INSERT INTO [${t}] (${e.ks.join(', ')}) VALUES (${e.ks.map(k=>v(r[k])).join(', ')});\n`);if(e.auto)s+=`SET IDENTITY_INSERT [${t}] OFF;\n`}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s]));a.download='nilekitchen_data.sql';a.click();toast('SQL file downloaded')}

/* ---- theme ---- */
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t=='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const themeBtn=()=>{$('#th').innerHTML=ic(dark()?'sun':'moon',16)+(dark()?'Light mode':'Dark mode')};

/* ---- shell & routing ---- */
const SUB={dash:'Orders, stock and payments at a glance',docs:'How the database is designed'};
function nav(){let g;const link=(id,i,n,c)=>`<a href="#/${id}" data-t="${id}">${ic(i,17)}<span>${n}</span>${c?'<small class="n"></small>':''}</a>`;
 let h=`<div class="brand"><div class="mark">${ic('wave',22)}</div><div><div class="logo">NileKitchen <span>Supply</span></div><div class="tagline">Fresh supply, zero kitchen downtime</div></div></div>`+link('dash','dashboard','Dashboard');
 for(const t in S){if(S[t].g!=g){g=S[t].g;h+=`<h4>${g}</h4>`}h+=link(t,IC[t],S[t].name,1)}
 $('#nav').innerHTML=h+`<h4>Project</h4>${link('docs','book','ERD &amp; data dictionary')}<h4>Data</h4><button class="nb" id="ex">${ic('download',16)}Export as SQL</button><div class="sp"></div><button class="nb" id="th"></button>`;
 $('#ex').onclick=exportSQL;themeBtn();
 $('#th').onclick=()=>{const n=dark()?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('nk-theme',n)}catch(e){}themeBtn()}}
const menu=o=>{$('#nav').classList.toggle('open',o);$('#scrim').classList.toggle('show',o);$('#mb').setAttribute('aria-expanded',o)};
function go(){const t=location.hash.slice(2)||'dash',ok=Object.hasOwn(S,t),v=$('#view');menu(false);
 document.querySelectorAll('#nav a').forEach(a=>{const on=a.dataset.t==t;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 document.querySelectorAll('#nav a .n').forEach(n=>n.textContent=rows(n.parentNode.dataset.t)?.length??'');
 $('#title').textContent=t=='dash'?'Dashboard':t=='docs'?'ERD & data dictionary':ok?S[t].name:'Not found';
 $('#sub').textContent=SUB[t]||(ok?S[t].g:'');document.title=($('#title').textContent)+' · NileKitchen Supply';
 t=='dash'?dash():t=='docs'?docs():ok?entity(t):v.innerHTML='<div class="empty">Page not found.</div>';
 if(go.t!==t){v.classList.remove('in');void v.offsetWidth;v.classList.add('in');scrollTo(0,0)}go.t=t}
$('#mb').onclick=()=>menu(!$('#nav').classList.contains('open'));$('#scrim').onclick=()=>menu(false);
for(const id of['#dlg','#cfm'])$(id).addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
addEventListener('keydown',e=>{if(e.key=='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)&&!document.querySelector('dialog[open]')&&$('#q')){e.preventDefault();$('#q').focus()}});
addEventListener('hashchange',go);nav();
loadAll().then(go).catch(e=>{$('#view').innerHTML=`<div class="card"><h3>Can’t load the data</h3><p>${esc(e.message)}</p><p>Make sure the Flask server is running (python app.py) and SQL Server is reachable, then reload this page.</p></div>`});