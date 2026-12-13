/* NileKitchen Supply – order pressure calendar. Reads the data already loaded by app.js; no API or SQL changes.
   Darker day = more orders. Cancelled orders are not counted. Load after js/app.js.
   Keys: arrows move by day/week, Home/End jump to the first/last day, PageUp/PageDown change month, Esc closes. */
(()=>{
const T=(e,a)=>LANG=='ar'?a:e,hact=document.querySelector('.hact');
if(!hact)return;
P.calendar='M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z';
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,
  play=(el,frames,o)=>el&&!calm()&&el.animate?.(frames,o),
  SPRING='cubic-bezier(.3,1.5,.5,1)',loc=()=>LANG=='ar'?'ar-EG-u-nu-latn':'en-GB',
  name=(date,o)=>new Intl.DateTimeFormat(loc(),o).format(date),
  words=c=>`${c} ${T(c==1?'order':'orders','طلب')}`;

const btn=document.createElement('button');
btn.type='button';btn.className='ib';btn.innerHTML=ic('calendar',20);
btn.title=T('Order calendar','تقويم الطلبات');btn.setAttribute('aria-label',btn.title);
hact.prepend(btn);

const d=document.createElement('dialog'),start=LANG=='ar'?6:0;
d.className='ocal';d.setAttribute('aria-label',btn.title);
const tool=(go,l,txt)=>`<button type="button" class="btn ghost" data-go="${go}" aria-label="${l}">${txt}</button>`;
d.innerHTML=`<div><div class="oc-h"><h2 aria-live="polite"><button type="button" class="oc-t"></button></h2>${tool(-1,T('Previous month','الشهر السابق'),'<b class="oc-ar">‹</b>')}${tool(0,T('Today','اليوم'),T('Today','اليوم'))}${tool(1,T('Next month','الشهر التالي'),'<b class="oc-ar">›</b>')}<button type="button" class="ib" data-x aria-label="${T('Close','إغلاق')}">${ic('x',18)}</button></div>
<div class="oc-bar"><div class="oc-seg"><i aria-hidden="true"></i><button type="button" data-f="order_date">${T('By order date','حسب تاريخ الطلب')}</button><button type="button" data-f="requested_delivery_date">${T('By delivery date','حسب تاريخ التسليم')}</button></div>
<div class="oc-key"><span>${T('Fewer','أقل')}</span>${[0,1,2,3,4].map(l=>`<i class="l${l}"></i>`).join('')}<span>${T('More','أكثر')}</span></div></div>
<p><span class="oc-lab"></span>: <b class="oc-total">0</b></p>
<div class="oc-wk">${[0,1,2,3,4,5,6].map(i=>`<span>${name(new Date(2021,7,1+(start+i)%7),{weekday:'short'})}</span>`).join('')}</div>
<div class="oc-view"><div class="oc-g"></div></div><div class="oc-over" hidden></div><div class="oc-list" aria-live="polite"></div></div>`;
document.body.append(d);
const $d=s=>d.querySelector(s),grid=$d('.oc-g');

let y,m,view='m',sel=null,field='order_date',map=new Map(),total=0,frame=0;
const day=v=>String(v||'').slice(0,10),cell=k=>k&&grid.querySelector(`[data-k="${k}"]`);
function load(){
  map=new Map();
  for(const o of rows('Purchase_Order')||[]){
    const k=day(o[field]);
    if(!k||o.order_status=='Cancelled')continue;
    map.has(k)?map.get(k).push(o):map.set(k,[o]);
  }
}
function count(to){
  const el=$d('.oc-total'),from=total,t0=performance.now();total=to;
  cancelAnimationFrame(frame);
  if(calm())return el.textContent=to;
  const step=now=>{const p=Math.max(0,Math.min(1,(now-t0)/450));el.textContent=Math.round(from+(to-from)*(1-(1-p)**3));if(p<1)frame=requestAnimationFrame(step)};
  step(t0);
}
/* dir: 1 next month, -1 previous, 0 a fresh wave */
function render(dir=0){
  const peak=Math.max(4,...[...map.values()].map(a=>a.length)),lead=(new Date(y,m,1).getDay()-start+7)%7,
    days=new Date(y,m+1,0).getDate();
  let sum=0,h='<span></span>'.repeat(lead);
  for(let n=1;n<=days;n++){
    const k=ld(new Date(y,m,n)),c=map.get(k)?.length||0,p=lead+n-1;
    sum+=c;
    h+=`<button type="button" class="oc-d l${c?Math.ceil(c/peak*4):0}${k==today()?' td':''}" data-k="${k}" tabindex="${(sel?k==sel:n==1)?0:-1}" style="--w:${dir?p%7:p%7+Math.floor(p/7)}" aria-label="${k}: ${words(c)}" aria-pressed="${k==sel}"><span>${n}</span>${c?`<small>${ic('clipboard',13)}<b>${c}</b><em>${T(c==1?'order':'orders','طلب')}</em></small>`:''}</button>`;
  }
  grid.innerHTML=h+'<i class="oc-tip" aria-hidden="true"></i>';
  const title=name(new Date(y,m,1),{month:'long',year:'numeric'}),h2=$d('h2'),x=(LANG=='ar'?-1:1)*dir;
  $d('.oc-t').textContent=title;
  if(dir){
    play(h2,[{opacity:0,transform:`translateX(${x*18}px)`},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
    play(grid,[{opacity:0,transform:`translateX(${x*60}px)`},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.9,.25,1)'});
  }
  count(sum);list();
}
function list(){
  const box=$d('.oc-list'),a=map.get(sel)||[];
  box.innerHTML=sel?`<h3>${name(new Date(sel+'T12:00'),{weekday:'long',day:'numeric',month:'long'})}<small>${words(a.length)}</small></h3>${a.map((o,i)=>`<a href="#/Purchase_Order/${encodeURIComponent(o.po_id)}" style="--n:${Math.min(i,10)}"><b>#${esc(o.po_id)}</b><span>${esc(lab('Restaurants',ctx(o.po_id).r))} · ${esc(lab('Branches',o.branch_id))}</span>${tag(o.order_status)}<em>${money(o.total_amount)}</em></a>`).join('')}`:'';
  box.classList.remove('in');void box.offsetWidth;box.classList.add('in');
}
const rect=b=>({left:b.offsetLeft+'px',top:b.offsetTop+'px',width:b.offsetWidth+'px',height:b.offsetHeight+'px'});
/* At rest the orange outline belongs to the day itself, so it can never drift from it. A temporary
   copy flies between days, then hands the outline over on landing. */
function land(b){
  b.classList.remove('await');
  play(b,[{transform:'scale(1)'},{transform:'scale(.91,.93)',offset:.18},{transform:'scale(1.08,1.06)',offset:.48},{transform:'scale(.98)',offset:.74},{transform:'scale(1)'}],{duration:460,easing:'ease-out'});
  play(b,[{boxShadow:'0 0 0 0 rgba(232,145,45,.65)'},{boxShadow:'0 0 0 14px rgba(232,145,45,0)'}],{duration:560,easing:'ease-out'});
}
function fly(from,b){
  grid.querySelectorAll('.oc-ring').forEach(x=>x.remove());
  grid.querySelectorAll('.await').forEach(x=>x.classList.remove('await'));
  if(!from||calm()||!b.animate)return land(b);
  const r=document.createElement('i');r.className='oc-ring';r.setAttribute('aria-hidden','true');
  grid.append(r);b.classList.add('await');
  const l=Math.min(from.offsetLeft,b.offsetLeft),t=Math.min(from.offsetTop,b.offsetTop),
    mid={left:l+'px',top:t+'px',width:Math.max(from.offsetLeft,b.offsetLeft)+b.offsetWidth-l+'px',height:Math.max(from.offsetTop,b.offsetTop)+b.offsetHeight-t+'px'};
  r.animate([{...rect(from),easing:'cubic-bezier(.5,0,.7,.4)'},{...mid,offset:.45,easing:'cubic-bezier(.2,.8,.2,1)'},rect(b)],{duration:300,fill:'forwards'}).onfinish=()=>{
    if(!r.isConnected)return;   /* a newer click replaced this flight */
    r.remove();land(b);
  };
}
function select(k,at){
  if(k==sel)return;
  const old=cell(sel),b=cell(k);sel=k;
  grid.querySelectorAll('.oc-d').forEach(x=>{const on=x.dataset.k==k;x.setAttribute('aria-pressed',on);x.tabIndex=on?0:-1});
  list();fly(old,b);   /* the list goes first: it can change the layout */
  if(calm())return;
  /* ripple from the point that was pressed (the centre, for keyboard) */
  const q=b.getBoundingClientRect(),s=document.createElement('i');
  s.className='oc-rip';s.style.left=(at?.clientX?at.clientX-q.left:q.width/2)+'px';s.style.top=(at?.clientY?at.clientY-q.top:q.height/2)+'px';
  b.append(s);setTimeout(()=>s.remove(),600);
}
function show(date,dir){y=date.getFullYear();m=date.getMonth();sel=null;render(dir)}
/* zoomed out: 'y' = the twelve months of a year, 'ys' = every year that has orders */
function overview(){
  const sumOf=pre=>{let c=0;for(const[k,a]of map)if(k.startsWith(pre))c+=a.length;return c},
    peak=Math.max(4,...[...map.values()].map(a=>a.length)),now=new Date();
  let h='';
  if(view=='y'){
    for(let mo=0;mo<12;mo++){
      const lead=(new Date(y,mo,1).getDay()-start+7)%7,n=new Date(y,mo+1,0).getDate(),c=sumOf(ld(new Date(y,mo,1)).slice(0,7));
      let dots='<i></i>'.repeat(0)+'<u></u>'.repeat(lead);
      for(let i=1;i<=n;i++){const q=map.get(ld(new Date(y,mo,i)))?.length||0;dots+=`<i class="l${q?Math.ceil(q/peak*4):0}"></i>`}
      h+=`<button type="button" class="oc-mo${y==now.getFullYear()&&mo==now.getMonth()?' td':''}" data-mo="${mo}" style="--w:${mo}" aria-label="${name(new Date(y,mo,1),{month:'long',year:'numeric'})}: ${words(c)}"><span><b>${name(new Date(y,mo,1),{month:'short'})}</b><small>${c?words(c):''}</small></span><span class="oc-dots" aria-hidden="true">${dots}</span></button>`;
    }
  }else{
    const ys=[...[...map.keys()].map(k=>+k.slice(0,4)),now.getFullYear()],a=Math.min(...ys),z=Math.max(...ys),
      top=Math.max(1,...Array.from({length:z-a+1},(_,i)=>sumOf(a+i+'-')));
    for(let v=a;v<=z;v++){
      const c=sumOf(v+'-');
      h+=`<button type="button" class="oc-yr l${c?Math.ceil(c/top*4):0}${v==now.getFullYear()?' td':''}" data-yr="${v}" style="--w:${v-a}"><b>${v}</b><small>${words(c)}</small></button>`;
    }
  }
  const box=$d('.oc-over');box.className='oc-over '+view;box.innerHTML=h;
  $d('.oc-t').textContent=view=='y'?y:T('All years','كل السنوات');
  count(view=='y'?sumOf(y+'-'):sumOf(''));
}
/* draws the current zoom level; z = 1 zooming in, -1 zooming out */
function draw(dir=0,z=0){
  const month=view=='m';
  $d('.oc-wk').hidden=$d('.oc-view').hidden=$d('.oc-list').hidden=!month;
  $d('.oc-over').hidden=month;
  d.querySelectorAll('[data-go="1"],[data-go="-1"]').forEach(b=>b.hidden=view=='ys');
  $d('.oc-t').disabled=view=='ys';
  $d('.oc-lab').textContent=month?T('Orders this month','طلبات هذا الشهر'):view=='y'?T('Orders this year','طلبات هذه السنة'):T('All orders','كل الطلبات');
  month?render(dir):overview();
  if(z)for(const el of month?[$d('.oc-wk'),grid]:[$d('.oc-over')])play(el,[{opacity:0,transform:`scale(${z>0?.82:1.18})`},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.9,.25,1)'});
}
/* keyboard and Today: go to a date, changing month first if needed */
function goTo(date){
  if(view!='m'){view='m';y=date.getFullYear();m=date.getMonth();sel=null;draw(0,1)}
  const k=ld(date),dir=Math.sign((date.getFullYear()-y)*12+date.getMonth()-m);
  if(dir)show(date,dir);
  select(k);cell(k)?.focus({preventScroll:true});
}
function setField(f){
  field=f;sel=null;load();
  d.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==f));
  pill();
}
function pill(){const b=$d(`[data-f="${field}"]`),i=$d('.oc-seg>i');i.style.left=b.offsetLeft+'px';i.style.width=b.offsetWidth+'px'}
function shut(){
  const a=play(d,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px) scale(.96)'}],{duration:160,easing:'ease-in',fill:'forwards'});
  const done=()=>{d.close();a?.cancel()};
  a?a.onfinish=done:done();
}

btn.onclick=()=>{
  if(!db.Purchase_Order)return;
  load();
  /* open on this month, or on the latest month that has orders if this one is empty */
  const keys=[...map.keys()].sort(),now=today().slice(0,7),k=keys.some(x=>x.startsWith(now))||!keys.length?today():keys.at(-1);
  total=0;view='m';d.showModal();setField(field);y=+k.slice(0,4);m=+k.slice(5,7)-1;sel=null;draw();
  play(d,[{opacity:0,transform:'translateY(24px) scale(.94)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,1.2,.4,1)'});
};
d.addEventListener('cancel',e=>{e.preventDefault();shut()});
d.addEventListener('click',e=>{
  if(e.target===d||e.target.closest('[data-x]'))return shut();
  if(e.target.closest('a'))return d.close();
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.k)return select(b.dataset.k,e);
  if(b.dataset.f){if(b.dataset.f!=field){setField(b.dataset.f);draw()}return}
  if(b.classList.contains('oc-t')){
    view=view=='m'?'y':'ys';sel=null;draw(0,-1);
    return $d(view=='y'?`[data-mo="${m}"]`:`[data-yr="${y}"]`)?.focus({preventScroll:true});
  }
  if(b.dataset.mo){m=+b.dataset.mo;view='m';draw(0,1);return cell(ld(new Date(y,m,1))).focus({preventScroll:true})}
  if(b.dataset.yr){y=+b.dataset.yr;view='y';draw(0,1);return $d('[data-mo="0"]').focus({preventScroll:true})}
  const g=b.dataset.go;
  if(g==0)goTo(new Date());else if(g){if(view=='m')show(new Date(y,m+ +g,1),+g);else{y+=+g;overview();play($d('.oc-over'),[{opacity:0,transform:`translateX(${(LANG=='ar'?-1:1)*g*50}px)`},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})}}
});
d.addEventListener('keydown',e=>{
  if(view!='m')return;
  const k=e.target.dataset?.k;
  if(e.key=='PageUp'||e.key=='PageDown'){e.preventDefault();const g=e.key=='PageUp'?-1:1;return goTo(new Date(y,m+g,1))}
  if(!k)return;
  const x=new Date(k+'T12:00'),rtl=LANG=='ar'?-1:1,step={ArrowLeft:-rtl,ArrowRight:rtl,ArrowUp:-7,ArrowDown:7}[e.key];
  if(step)x.setDate(x.getDate()+step);else if(e.key=='Home')x.setDate(1);else if(e.key=='End')x.setMonth(m+1,0);else return;
  e.preventDefault();goTo(x);
});
/* hover: one small bubble that glides from day to day */
grid.addEventListener('pointerover',e=>{
  const b=e.target.closest('.oc-d'),tip=$d('.oc-tip');
  if(!b||e.pointerType=='touch')return;
  const a=map.get(b.dataset.k)||[];
  tip.textContent=a.length?`${words(a.length)} · ${money(sum(a,'total_amount'))} ${T('EGP','ج.م')}`:T('No orders','لا توجد طلبات');
  const x=b.offsetLeft+b.offsetWidth/2-tip.offsetWidth/2;
  tip.style.left=Math.max(0,Math.min(x,grid.clientWidth-tip.offsetWidth))+'px';
  tip.style.top=b.offsetTop-tip.offsetHeight-8+'px';
  tip.classList.add('on');
});
grid.addEventListener('pointerleave',()=>$d('.oc-tip')?.classList.remove('on'));
/* swipe between months on touch screens */
let sx=null,sy=0;
grid.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
grid.addEventListener('touchend',e=>{
  const t=e.changedTouches[0],dx=t.clientX-sx;
  if(sx==null||Math.abs(dx)<60||Math.abs(dx)<Math.abs(t.clientY-sy)*1.5)return;
  const g=(dx<0?1:-1)*(LANG=='ar'?-1:1);show(new Date(y,m+g,1),g);
},{passive:true});
addEventListener('resize',()=>{if(d.open)pill()});
})();
