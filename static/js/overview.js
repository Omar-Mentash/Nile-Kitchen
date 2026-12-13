/* Overview pages (read-only). Load after js/app.js. No API or schema changes. */
(()=>{
const T=(e,a)=>LANG=='ar'?a:e,A=id=>encodeURIComponent(id),n0=v=>Math.round(v).toLocaleString();
const ST=['Pending','Confirmed','Dispatched','Delivered','Cancelled'];
const SN={Pending:'قيد الانتظار',Confirmed:'مؤكد',Dispatched:'تم الشحن',Delivered:'تم التسليم',Cancelled:'ملغى'};
let days=0,q='';
const inP=o=>!days||Date.now()-new Date(o.order_date)<=days*864e5;
function stats(bids){
  const O=rows('Purchase_Order').filter(o=>bids.has(o.branch_id)&&inP(o)),ids=new Set(O.map(o=>o.po_id));
  const I=rows('Invoice').filter(i=>ids.has(i.po_id)),D=rows('Delivery').filter(d=>ids.has(d.po_id)&&d.delivery_status=='Delivered');
  const R=rows('Return').filter(r=>ids.has(r.po_id)),live=O.filter(o=>o.order_status!='Cancelled');
  return{O,R,value:sum(live,'total_amount'),open:sum(I.filter(i=>i.payment_status!='Paid'),'net_amount'),
    temp:D.length?Math.round(D.filter(d=>d.temp_check_ok).length/D.length*100):null,
    last:O.map(o=>String(o.order_date).slice(0,10)).sort().pop()||'–'};
}
const flow=(O,legend)=>{
  const c=ST.map(s=>[s,O.filter(o=>o.order_status==s).length]).filter(x=>x[1]);
  if(!c.length)return`<p class="ov-none">${T('No orders in this period.','لا توجد طلبات في هذه الفترة.')}</p>`;
  return`<div class="ov-flow" role="img" aria-label="${c.map(([s,n])=>T(s,SN[s])+' '+n).join(', ')}">${c.map(([s,n])=>`<i class="s-${s}" style="flex:${n}"></i>`).join('')}</div>`+
  (legend?`<ul class="ov-leg">${c.map(([s,n])=>`<li><i class="s-${s}"></i>${T(s,SN[s])} <b>${n}</b></li>`).join('')}</ul>`:'');
};
const fact=(i,l,v,c='',k='')=>`<div class="${c}" ${k?`data-fig="${k}" role="button" tabindex="0"`:''}><span class="ov-ic">${ic(i,17)}</span><dt>${l}</dt><dd>${v}</dd></div>`;
const facts=s=>`<dl class="ov-facts">${fact('clipboard',T('Orders','الطلبات'),s.O.length,'','orders')}${fact('wallet',T('Value, EGP','القيمة (ج.م)'),n0(s.value),'','value')}${fact('receipt',T('Open invoices','فواتير مفتوحة'),n0(s.open),s.open>0?'warn':'ok','open')}${fact('undo',T('Returns','المرتجعات'),s.R.length,s.R.length?'bad':'ok','returns')}</dl>`;
const ring=s=>{const n=s.O.filter(o=>o.order_status!='Cancelled').length,d=s.O.filter(o=>o.order_status=='Delivered').length,p=n?Math.round(d/n*100):0,l=T('Delivered','تم التسليم'),tip=n?T(`${d} of ${n} orders delivered (cancelled orders not counted)`,`تم تسليم ${d} من ${n} طلب (دون احتساب الملغاة)`):T('No orders to deliver yet','لا توجد طلبات للتسليم بعد');return`<span class="ov-del" role="img" aria-label="${tip}" title="${tip}"><span class="ov-ring" style="--pct:${p}"><b>${n?p+'%':'–'}</b></span><small>${l}</small></span>`};
const meta=(i,t)=>`<small class="ov-meta">${ic(i,14)}<span>${t}</span></small>`;
const hero=(title,s)=>`<div class="ov-hero"><div><small>${title}</small><strong>${n0(s.value)} <span>${T('EGP','ج.م')}</span></strong><small>${T('Order value, cancelled excluded','قيمة الطلبات دون الملغاة')}${s.temp==null?'':' · '+s.temp+'% '+T('passed temperature check','اجتازت فحص الحرارة')}</small></div>${flow(s.O,1)}</div>`;
const tabs=c=>`<div class="ov-bar"><nav class="ov-tabs">${[['',T('Restaurants','المطاعم')],['supply',T('Supply','الإمداد')]].map(([k,l])=>`<a href="#/overview${k?'/'+k:''}" ${k==c?'aria-current="page"':''}>${l}</a>`).join('')}</nav>${c=='supply'?'':`<select id="ov-per" aria-label="${T('Period','الفترة')}">${[[0,T('All time','كل الوقت')],[90,T('Last 90 days','آخر 90 يومًا')],[30,T('Last 30 days','آخر 30 يومًا')]].map(([v,l])=>`<option value="${v}" ${v==days?'selected':''}>${l}</option>`).join('')}</select>`}</div>`;
const branchIds=r=>new Set(rows('Branches').filter(b=>b.restaurant_id==r).map(b=>b.branch_id));
function list(){
  const all=stats(new Set(rows('Branches').map(b=>b.branch_id)));
  const C=rows('Restaurants').map(r=>({r,s:stats(branchIds(r.restaurant_id)),b:branchIds(r.restaurant_id).size})).sort((a,b)=>b.s.value-a.s.value);
  const top=C[0]?.s.value||1;
  return tabs('')+hero(T('All restaurants','كل المطاعم'),all)+
  `<input id="ov-q" type="search" value="${esc(q)}" placeholder="${T('Find a restaurant','ابحث عن مطعم')}" aria-label="${T('Find a restaurant','ابحث عن مطعم')}"><div class="ov-grid">${C.map(({r,s,b})=>`<article class="ov-card" data-card="r:${esc(r.restaurant_id)}" data-n="${esc(r.restaurant_name.toLowerCase())}"><div class="ov-head"><span class="ov-mono h${r.restaurant_id%4}">${esc(r.restaurant_name.trim()[0])}</span><div class="ov-name"><h3><button type="button">${esc(r.restaurant_name)}</button></h3>${meta('pin',b+' '+T('branches','فروع'))}${meta('clock',T('Last order','آخر طلب')+' '+s.last)}</div>${ring(s)}</div>${facts(s)}${flow(s.O,1)}<div class="ov-share" style="--w:${s.value/top*100}%"></div></article>`).join('')}</div>`;
}
/* Branch comparison: order value and delivered rate, side by side, longest bar = top branch. */
function compare(B){
  if(!B.length)return'';
  const X=B.map(b=>{const x=stats(new Set([b.branch_id])),n=x.O.filter(o=>o.order_status!='Cancelled').length,d=x.O.filter(o=>o.order_status=='Delivered').length;return{b,v:x.value,p:n?Math.round(d/n*100):null}}).sort((a,b)=>b.v-a.v);
  const top=Math.max(...X.map(x=>x.v),1);
  const row=x=>`<li data-card="b:${esc(x.b.branch_id)}" role="button" tabindex="0"><span class="ov-cn">${esc(x.b.branch_name)}</span><span class="ov-cb" title="${n0(x.v)} ${T('EGP','ج.م')}"><i class="v" style="--w:${x.v/top*100}%"></i><b>${n0(x.v)}</b></span><span class="ov-cb" title="${x.p==null?'–':x.p+'%'}"><i class="${x.p==null?'':x.p>=90?'good':x.p>=70?'mid':'low'}" style="--w:${x.p||0}%"></i><b>${x.p==null?'–':x.p+'%'}</b></span></li>`;
  return`<section class="ov-cmp"><h2>${T('Compare branches','مقارنة الفروع')}</h2><ul><li class="ov-ch" aria-hidden="true"><span></span><span>${T('Order value, EGP','قيمة الطلبات (ج.م)')}</span><span>${T('Delivered rate','نسبة التسليم')}</span></li>${X.map(row).join('')}</ul><small>${T('Cancelled orders are not counted. Uses the selected period.','دون الطلبات الملغاة، وحسب الفترة المختارة.')}</small></section>`;
}
function profile(r){
  const B=rows('Branches').filter(b=>b.restaurant_id==r.restaurant_id),s=stats(new Set(B.map(b=>b.branch_id)));
  const recent=[...s.O].sort((a,b)=>String(b.order_date).localeCompare(a.order_date)).slice(0,8);
  return tabs('r')+`<div>${stmtBtn(r.restaurant_id)}</div>`+hero(esc(r.restaurant_name),s)+compare(B)+`<h2>${T('Branches','الفروع')}</h2><div class="ov-grid">${B.map(b=>{const x=stats(new Set([b.branch_id]));return`<article class="ov-card" data-card="b:${esc(b.branch_id)}"><div class="ov-head"><span class="ov-mono h${b.branch_id%4}">${ic('store',22)}</span><div class="ov-name"><h3><button type="button">${esc(b.branch_name)}</button></h3>${meta('pin',esc([b.city,b.address].filter(Boolean).join(', ')||'–'))}</div>${ring(x)}</div>${meta('user',esc(b.manager_name||'–')+(b.phone?` · <a href="tel:${esc(b.phone)}"><bdi dir="ltr">${esc(b.phone)}</bdi></a>`:''))}${facts(x)}${flow(x.O,1)}</article>`}).join('')}</div>
  <h2>${T('Recent orders','أحدث الطلبات')}</h2><div class="ov-list">${recent.map(o=>`<a href="#/Purchase_Order/${A(o.po_id)}"><b>#${o.po_id}</b><span>${esc(lab('Branches',o.branch_id))}</span><time>${String(o.order_date).slice(0,10)}</time>${tag(o.order_status)}<em>${money(o.total_amount)}</em></a>`).join('')||`<p class="ov-none">${T('No orders in this period.','لا توجد طلبات في هذه الفترة.')}</p>`}</div>`;
}
function supply(){
  const now=Date.now();
  const W=rows('Warehouse').map(w=>{const B=rows('Inventory_Batch').filter(b=>b.warehouse_id==w.warehouse_id&&b.quantity_available>0),d=b=>(new Date(b.expiry_date)-now)/864e5;
    const exp=B.filter(b=>b.expiry_date&&d(b)<0).length,soon=B.filter(b=>b.expiry_date&&d(b)>=0&&d(b)<=30).length;
    return`<article class="ov-card" data-card="w:${esc(w.warehouse_id)}"><div class="ov-head"><span class="ov-mono h${w.warehouse_id%4}">${ic('warehouse',22)}</span><div class="ov-name"><h3><button type="button">${esc(w.warehouse_name)}</button></h3>${meta('pin',esc(w.city||'–'))}</div>${w.has_cold_storage?`<span class="ov-chip">❄ ${T('Cold','مبرد')}</span>`:''}</div><dl class="ov-facts">${fact('box',T('Units','الوحدات'),n0(sum(B,'quantity_available')),'','units')}${fact('layers',T('Batches','الدفعات'),B.length,'','batches')}${fact('clock',T('Expiring in 30 days','تنتهي خلال 30 يومًا'),soon,soon?'warn':'ok','soon')}${fact('alert',T('Expired','منتهية'),exp,exp?'bad':'ok','expired')}</dl></article>`}).join('');
  const S_=[...rows('Supplier')].sort((a,b)=>(b.rating||0)-(a.rating||0)).map(p=>{const open=sum(rows('Invoice').filter(i=>i.supplier_id==p.supplier_id&&i.payment_status!='Paid'),'net_amount');
    return`<button type="button" data-card="s:${esc(p.supplier_id)}"><b>${p.rating==null?'–':'★ '+Number(p.rating).toFixed(1)}</b><span>${esc(p.supplier_name)}</span><time>${esc(p.city||'')}</time><span>${rows('SupplierItems').filter(x=>x.supplier_id==p.supplier_id).length} ${T('items','صنف')}</span><em>${money(open)}</em></button>`}).join('');
  return tabs('supply')+`<h2>${T('Warehouses','المستودعات')}</h2><div class="ov-grid">${W}</div><h2>${T('Suppliers by rating, with open invoice amount (EGP)','الموردون حسب التقييم، مع قيمة الفواتير المفتوحة')}</h2><div class="ov-list">${S_}</div>`;
}
const filter=()=>document.querySelectorAll('.ov-card[data-n]').forEach(c=>c.hidden=!c.dataset.n.includes(q.toLowerCase()));
/* Sliding tab pill. The page is rebuilt on each switch, so remember where the pill was. */
let pillAt=null;
function slidePill(){
  const a=$('.ov-tabs a[aria-current]');if(!a)return;
  const to={x:a.offsetLeft,w:a.offsetWidth},from=pillAt||to;pillAt=to;
  const p=document.createElement('span');p.className='ov-pill';p.setAttribute('aria-hidden','true');
  p.style.cssText=`left:${to.x}px;width:${to.w}px`;a.parentNode.prepend(p);
  if(from.x==to.x||!p.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  /* Each edge is its own spring: the leading one is stiffer, so the pill stretches, then settles. */
  const right=to.x>from.x,spring=(a,b,k,c)=>({x:a,v:0,b,k,c});
  const L=spring(from.x,to.x,right?210:420,right?25:30),R=spring(from.x+from.w,to.x+to.w,right?420:210,right?30:25);
  const frames=[],dt=1/60;
  for(let n=0;n<60;n++){
    const w=R.x-L.x,sy=1-Math.max(-.06,Math.min(.16,(w/to.w-1)*.3));
    frames.push({left:L.x+'px',width:w+'px',transform:`scaleY(${sy})`});
    for(const e of[L,R])for(let h=0;h<4;h++){e.v+=(e.k*(e.b-e.x)-e.c*e.v)*dt/4;e.x+=e.v*dt/4}
  }
  frames.push({left:to.x+'px',width:to.w+'px',transform:'none'});
  p.animate(frames,{duration:frames.length*dt*1000,easing:'linear'});
  navigator.vibrate?.(8);
}
/* Dashboard-style entrance: cards rise one after another and figures count up. */
function enter(v){
  requestAnimationFrame(()=>v.querySelectorAll('.ov-cmp i').forEach(i=>i.classList.add('on')));
  v.querySelectorAll('.ov>:not(.ov-bar):not(.ov-grid),.ov-grid>*').forEach((e,i)=>{e.classList.add('ov-rise');e.style.animationDelay=Math.min(i,10)*55+'ms'});
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  v.querySelectorAll('.ov-hero strong,.ov-facts dd').forEach(b=>{
    const n=b.firstChild,str=n?.nodeValue,m=/^(\d[\d,]*)\s*$/.exec(str||'');if(!m)return;
    const to=+m[1].replace(/,/g,''),tail=str.slice(m[1].length),t0=performance.now();if(!to)return;
    n.nodeValue='0'+tail;
    const step=t=>{if(!n.isConnected)return;const k=Math.max(0,Math.min(1,(t-t0)/650)),x=1-Math.pow(1-k,3);n.nodeValue=k<1?Math.round(to*x).toLocaleString('en-US')+tail:str;if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step);
  });
}
function render(){
  const[,page,id]=location.hash.slice(2).split('/'),r=page=='r'&&find('Restaurants',decodeURIComponent(id||''));
  const title=r?r.restaurant_name:T('Overview','نظرة عامة'),v=$('#view');
  killCharts();$('#title').textContent=title;$('#sub').textContent=T('Restaurants, branches, orders and supply in one place','المطاعم والفروع والطلبات والإمداد في مكان واحد');
  document.title=title+' · NileKitchen Supply';
  bcrumb([[T('Dashboard','لوحة المؤشرات'),'#/'],[T('Overview','نظرة عامة'),r?'#/overview':null],...(r?[[title]]:[])]);
  v.innerHTML=`<div class="ov">${r?profile(r):page=='supply'?supply():list()}</div>`;
  slidePill();enter(v);
  const per=$('#ov-per'),f=$('#ov-q');
  if(per)per.onchange=()=>{days=+per.value;render()};
  if(f){f.oninput=()=>{q=f.value;filter()};filter()}
}
/* Full-screen details, filtered lists, monthly statement */
document.body.insertAdjacentHTML('beforeend','<dialog id="ov-full" class="ov" aria-labelledby="ov-ft"></dialog>');
const dlg=$('#ov-full');let stack=[],month='',from='',to='';
const day=v=>v?String(v).slice(0,10):'–',open_=i=>i.payment_status!='Paid';
const table=(title,head,body)=>`<section><h2>${title} <span class="ov-chip">${body.length}</span></h2>${body.length?`<div class="ov-table"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="ov-none">${T('Nothing to show.','لا يوجد ما يعرض.')}</p>`}</section>`;
const link=(t,id,x)=>`<a class="lk" href="#/${t}/${A(id)}">${x}</a>`;
const orders=(O,h=T('Orders','الطلبات'))=>table(h,['#',T('Branch','الفرع'),T('Date','التاريخ'),T('Status','الحالة'),T('Total, EGP','الإجمالي')],O.map(o=>[link('Purchase_Order',o.po_id,o.po_id),esc(lab('Branches',o.branch_id)),day(o.order_date),tag(o.order_status),money(o.total_amount||0)]));
const invoices=(I,h=T('Invoices','الفواتير'))=>table(h,['#',T('Supplier','المورد'),T('Issued','الإصدار'),T('Due','الاستحقاق'),T('Status','الحالة'),T('Net, EGP','الصافي')],I.map(i=>[link('Invoice',i.invoice_id,i.invoice_id),esc(lab('Supplier',i.supplier_id)),day(i.issue_date),day(i.due_date),tag(i.payment_status),money(i.net_amount)]));
const returns=R=>table(T('Returns','المرتجعات'),['#',T('Item','الصنف'),T('Quantity','الكمية'),T('Reason','السبب'),T('Status','الحالة'),T('Refund, EGP','المسترد')],R.map(r=>[link('Return',r.return_id,r.return_id),esc(lab('Item',r.item_id)),r.quantity_returned,esc(r.return_reason||'–'),tag(r.return_status),money(r.refund_amount||0)]));
const batches=B=>table(T('Stock batches','دفعات المخزون'),[T('Batch','الدفعة'),T('Item','الصنف'),T('Units','الوحدات'),T('Expiry','الانتهاء')],B.map(b=>[link('Inventory_Batch',b.batch_id,esc(b.batch_number)),esc(lab('Item',b.item_id)),b.quantity_available,day(b.expiry_date)]));
const bar=(title,extra='')=>`<header class="ov-top">${stack.length>1?`<button type="button" class="btn ghost" data-back>${T('Back','رجوع')}</button>`:''}<h2 id="ov-ft">${title}</h2>${extra}<button type="button" class="btn" data-shut>${T('Close','إغلاق')}</button></header>`;
const stmtBtn=(id,k='r')=>`<button type="button" class="btn ghost" data-stmt="${k}:${esc(id)}">${ic('receipt',16)} ${T('Monthly statement','كشف شهري')}</button>`;
function detailHTML(kind,id,fig){
  const want=(...k)=>!fig||k.includes(fig);
  const all=fig?`<button type="button" class="btn ghost" data-card="${kind}:${esc(id)}">${T('All details','كل التفاصيل')}</button>`:'';
  if(kind=='w'){
    let B=rows('Inventory_Batch').filter(b=>b.warehouse_id==id&&b.quantity_available>0);
    const left=b=>(new Date(b.expiry_date)-Date.now())/864e5;
    if(fig=='soon')B=B.filter(b=>b.expiry_date&&left(b)>=0&&left(b)<=30);
    if(fig=='expired')B=B.filter(b=>b.expiry_date&&left(b)<0);
    return bar(esc(lab('Warehouse',id)),all)+batches(B.sort((a,b)=>String(a.expiry_date||'9').localeCompare(b.expiry_date||'9')));
  }
  if(kind=='s'){
    const I=rows('Invoice').filter(i=>i.supplier_id==id);
    return bar(esc(lab('Supplier',id)),stmtBtn(id,'s'))+table(T('Items supplied','الأصناف الموردة'),[T('Item','الصنف'),T('Unit cost, EGP','تكلفة الوحدة'),T('Lead days','أيام التوريد'),T('Preferred','مفضل')],rows('SupplierItems').filter(x=>x.supplier_id==id).map(x=>[esc(lab('Item',x.item_id)),money(x.unit_cost),x.lead_time_days??'–',x.is_preferred?'✓':'–']))+invoices(I.filter(open_),T('Open invoices','فواتير مفتوحة'))+batches(rows('Inventory_Batch').filter(b=>b.supplier_id==id));
  }
  const bids=kind=='r'?branchIds(id):new Set([find('Branches',id).branch_id]),s=stats(bids),ids=new Set(s.O.map(o=>o.po_id));
  const I=rows('Invoice').filter(i=>ids.has(i.po_id));
  return bar(esc(lab(kind=='r'?'Restaurants':'Branches',id)),all+(kind=='r'?stmtBtn(id):''))+
    (fig?'':hero(T('Summary','الملخص'),s)+(kind=='r'?compare(rows('Branches').filter(b=>b.restaurant_id==id)):''))+
    (want('orders','value')?orders(fig=='value'?s.O.filter(o=>o.order_status!='Cancelled'):s.O):'')+
    (want('open')?invoices(I.filter(open_),T('Open invoices','فواتير مفتوحة')):'')+
    (want('returns')?returns(s.R):'');
}
function statement(key){
  const[k,id]=key.includes(':')?key.split(/:(.*)/s):['r',key];
  let O,I,R,head;
  if(k=='s'){
    I=rows('Invoice').filter(i=>i.supplier_id==id);const ids=new Set(I.map(i=>i.po_id));
    O=rows('Purchase_Order').filter(o=>ids.has(o.po_id));R=rows('Return').filter(x=>ids.has(x.po_id));
    head=`<h1>${esc(lab('Supplier',id))}</h1><small>${T('Supplier','المورد')}</small>`;
  }else{
    const r=find('Restaurants',id),bids=branchIds(id);O=rows('Purchase_Order').filter(o=>bids.has(o.branch_id));const ids=new Set(O.map(o=>o.po_id));
    I=rows('Invoice').filter(i=>ids.has(i.po_id));R=rows('Return').filter(x=>ids.has(x.po_id));
    head=`<h1>${esc(r.restaurant_name)}</h1><small>${esc(r.commercial_reg_no||'')} ${esc(r.contact_email||'')}</small>`;
  }
  const m=v=>String(v||'').slice(0,7),d=v=>String(v||'').slice(0,10);
  const months=[...new Set([...O.map(o=>m(o.order_date)),...I.map(i=>m(i.issue_date)),...R.map(x=>m(x.created_at))])].filter(Boolean).sort().reverse();
  const custom=month=='custom';
  if(!custom&&!months.includes(month))month=months[0]||'';
  if(custom&&from&&to&&from>to)[from,to]=[to,from];
  const inn=v=>custom?(!!d(v)&&(!from||d(v)>=from)&&(!to||d(v)<=to)):m(v)==month;
  const o=O.filter(x=>inn(x.order_date)),i=I.filter(x=>inn(x.issue_date)),t=R.filter(x=>inn(x.created_at));
  const period=custom?(from||to?`${from||'…'} → ${to||'…'}`:T('All dates','كل التواريخ')):(month||'–');
  const tot=(l,v)=>`<div><dt>${l}</dt><dd>${money(v)}</dd></div>`;
  const pick=`<select id="ov-month" aria-label="${T('Period','الفترة')}">${months.map(x=>`<option value="${x}" ${x==month?'selected':''}>${x}</option>`).join('')}<option value="custom" ${custom?'selected':''}>${T('Custom period…','فترة مخصصة…')}</option></select>`+
    (custom?`<label class="ov-range">${T('From','من')} <input type="date" id="ov-from" value="${from}" ${to?`max="${to}"`:''}></label><label class="ov-range">${T('To','إلى')} <input type="date" id="ov-to" value="${to}" ${from?`min="${from}"`:''}></label>`:'')+
    `<button type="button" class="btn" data-print>${ic('download',16)} ${T('Print / Save as PDF','طباعة / حفظ PDF')}</button>`;
  return bar(custom?T('Statement','كشف حساب'):T('Monthly statement','كشف شهري'),pick)+`<article id="ov-sheet"><div class="ov-letter"><div>${head}</div><div><b>NileKitchen Supply</b><small>${T('Statement for','كشف عن')} ${period}</small></div></div>
  <dl class="ov-totals">${tot(T('Order value, EGP','قيمة الطلبات'),sum(o.filter(x=>x.order_status!='Cancelled'),'total_amount'))}${tot(T('Invoiced, EGP','المفوتر'),sum(i,'net_amount'))}${tot(T('Open invoices, EGP','فواتير مفتوحة'),sum(i.filter(open_),'net_amount'))}${tot(T('Refunds, EGP','المسترد'),sum(t.filter(x=>x.return_status!='Rejected'),'refund_amount'))}</dl>
  ${orders(o)}${invoices(i)}${returns(t)}<small>${T('Grouped by order date, invoice issue date and return date. Open invoices show the full amount, including part-paid ones. Refunds exclude rejected returns.','التجميع حسب تاريخ الطلب وإصدار الفاتورة والمرتجع. الفواتير المفتوحة بكامل قيمتها. المسترد دون المرفوض.')}</small></article>`;
}
/* Card to full screen and back: the dialog is revealed from the card's own outline. */
let origin=null,closing=false;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const EASE='cubic-bezier(.32,.72,0,1)';
function outline(){
  if(!origin?.isConnected||!origin.offsetParent)return'inset(8% 8% 8% 8% round 22px)';
  const c=origin.getBoundingClientRect(),d=dlg.getBoundingClientRect();
  return`inset(${c.top-d.top}px ${d.right-c.right}px ${d.bottom-c.bottom}px ${c.left-d.left}px round 22px)`;
}
/* The card stays in place underneath, and the view cross-fades with it, so there is no blank frame. */
const FULL='inset(0px 0px 0px 0px round 0px)';
function grow(){
  if(calm()||!dlg.animate)return;
  const from=outline();
  dlg.animate([{clipPath:from},{clipPath:FULL}],{duration:460,easing:EASE});
  dlg.animate([{opacity:0},{opacity:1,offset:.4},{opacity:1}],{duration:460});
}
function shut(){
  if(closing)return;
  if(calm()||!dlg.animate)return dlg.close();
  closing=true;dlg.classList.add('closing');
  const move=dlg.animate([{clipPath:FULL},{clipPath:outline()}],{duration:420,easing:EASE,fill:'forwards'});
  const fade=dlg.animate([{opacity:1},{opacity:1,offset:.12},{opacity:0,offset:.8},{opacity:0}],{duration:420,fill:'forwards'});
  move.onfinish=()=>{dlg.close();move.cancel();fade.cancel()};
}
dlg.addEventListener('cancel',e=>{e.preventDefault();shut()});
dlg.addEventListener('close',()=>{closing=false;dlg.classList.remove('closing');origin=null});
function paint(){const x=stack[stack.length-1];dlg.innerHTML=x[0]=='stmt'?statement(x[1]):detailHTML(...x);const fresh=!dlg.open;if(fresh)dlg.showModal();requestAnimationFrame(()=>dlg.querySelectorAll('.ov-cmp i').forEach(i=>i.classList.add('on')));dlg.scrollTop=0;if(fresh)grow()}
const push=x=>{if(!dlg.open)stack=[];stack.push(x);paint()};
document.addEventListener('click',e=>{
  const t=e.target,q_=s=>t.closest(s);
  if(!q_('.ov')||q_('a,select'))return;
  if(q_('[data-shut]'))return shut();
  if(closing)return;
  if(q_('[data-back]')){stack.pop();return paint()}
  if(q_('[data-print]')){
    document.body.insertAdjacentHTML('beforeend',`<div id="ov-print" class="ov">${$('#ov-sheet').innerHTML}</div>`);
    document.body.classList.add('ov-printing');
    addEventListener('afterprint',()=>{$('#ov-print')?.remove();document.body.classList.remove('ov-printing')},{once:true});
    return window.print();
  }
  if(q_('[data-stmt]'))return push(['stmt',q_('[data-stmt]').dataset.stmt]);
  const c=q_('[data-card]');if(!c)return;
  if(!dlg.open)origin=c;
  const[k,id]=c.dataset.card.split(':');push([k,id,q_('[data-fig]')?.dataset.fig]);
});
document.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches('[data-fig],.ov-cmp li[data-card]')){e.preventDefault();e.target.click()}});
document.addEventListener('change',e=>{const v=e.target.value;if(e.target.id=='ov-month'){if(v=='custom'&&month!='custom'&&!from&&!to&&/^\d{4}-\d\d$/.test(month)){from=month+'-01';to=month+'-'+String(new Date(+month.slice(0,4),+month.slice(5),0).getDate()).padStart(2,'0')}month=v;paint()}else if(e.target.id=='ov-from'){from=v;paint()}else if(e.target.id=='ov-to'){to=v;paint()}});
addEventListener('hashchange',()=>dlg.open&&dlg.close());
const base=go;
removeEventListener('hashchange',base);
go=function(){base();if(Object.keys(db).length&&/^#\/overview(\/|$)/.test(location.hash))render()};
addEventListener('hashchange',go);
document.querySelector('#nav a[data-t="dash"]')?.insertAdjacentHTML('afterend',`<a href="#/overview" data-t="overview">${ic('store',17)}<span>${T('Overview','نظرة عامة')}</span></a>`);
/* The first load was wired to the original go(), so repaint once data arrives. */
let tries=0;const wait=setInterval(()=>{if(Object.keys(db).length){clearInterval(wait);if(location.hash.startsWith('#/overview'))go()}else if(++tries>300)clearInterval(wait)},100);
})();
