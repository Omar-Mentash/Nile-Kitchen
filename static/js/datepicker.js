/* NileKitchen Supply – date pickers.
   Every <input type="date"> and <input type="datetime-local"> gets a themed trigger button and a calendar popup.
   The native input stays in the page (hidden) and remains the source of truth, so .value, min/max and
   "change" listeners in app.js keep working. Browsers without the Popover API keep the native picker.
   Uses the trigger styles from css/dropdown.css, so load that too. Load after js/app.js. */
(()=>{
if(!HTMLElement.prototype.showPopover)return;
const AR=typeof LANG!=='undefined'&&LANG=='ar',loc=AR?'ar-u-nu-latn':'en-GB',WS=AR?6:0;   /* week starts Saturday in Arabic, Sunday in English */
const T=s=>typeof L=='function'?L(s):s;
if(typeof DICT!=='undefined')Object.assign(DICT,Object.fromEntries(`select date|اختر تاريخًا
select date & time|اختر التاريخ والوقت
choose date|اختيار التاريخ
choose date & time|اختيار التاريخ والوقت
choose month|اختيار الشهر
choose year|اختيار السنة
previous month|الشهر السابق
next month|الشهر التالي
previous year|السنة السابقة
next year|السنة التالية
previous years|السنوات السابقة
next years|السنوات التالية
today|اليوم
now|الآن
clear|مسح
done|تم
time|الوقت
hour|الساعة
minute|الدقيقة`.split('\n').map(l=>{const i=l.indexOf('|');return[l.slice(0,i),l.slice(i+1)]})));
const svg=(d,s=16)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CAL=svg('M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z'),PREV=svg('M15 6l-6 6 6 6'),NEXT=svg('M9 6l6 6-6 6');

const pad=n=>String(n).padStart(2,'0'),iso=(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`;
const parse=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?/.exec(v||'');return m?{y:+m[1],m:+m[2]-1,d:+m[3],h:+(m[4]||0),n:+(m[5]||0)}:null};
const now=()=>{const d=new Date();return{y:d.getFullYear(),m:d.getMonth(),d:d.getDate(),h:d.getHours(),n:d.getMinutes()}};
const norm=(y,m,d)=>{const x=new Date(y,m,d);return{y:x.getFullYear(),m:x.getMonth(),d:x.getDate()}};
const dim=(y,m)=>new Date(y,m+1,0).getDate();
const F=(o)=>new Intl.DateTimeFormat(loc,o);
const fmt=(p,dt)=>F({day:'numeric',month:'short',year:'numeric'}).format(new Date(p.y,p.m,p.d))+(dt?' · '+pad(p.h)+':'+pad(p.n):'');
const lim=(inp,k)=>(inp.getAttribute(k)||'').slice(0,10);
const off=(inp,v)=>{const a=lim(inp,'min'),b=lim(inp,'max');return!!((a&&v<a)||(b&&v>b))};
const partner=inp=>inp.id=='rf'?$('#rt'):inp.id=='rt'?$('#rf'):null;   /* the “From / To” report period highlights the range between them */
let cur=null;

/* ---- trigger ---- */
function sync(inp){const b=inp._dp;if(!b)return;const p=parse(inp.value),dt=inp.type!='date';
 b.querySelector('.dd-v').textContent=p?fmt(p,dt):T(dt?'Select date & time':'Select date');
 b.classList.toggle('ph',!p);b.disabled=inp.disabled;b.hidden=getComputedStyle(inp).display=='none';
 const l=inp.getAttribute('aria-label')||(inp.labels?.[0]&&[...inp.labels[0].childNodes].filter(n=>n.nodeType==3||(n.nodeType==1&&!n.matches('input,select,button,.dp-pop'))).map(n=>n.textContent).join(' ').trim())||'';
 const v=b.querySelector('.dd-v').textContent;b.setAttribute('aria-label',l?l+': '+v:v)}
function enhance(inp){
 if(inp.dataset.dp||(inp.type!='date'&&inp.type!='datetime-local'))return;
 inp.dataset.dp=1;inp.tabIndex=-1;inp.setAttribute('aria-hidden','true');
 const b=document.createElement('button');b.type='button';b.className='dd-btn dp-btn';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
 b.innerHTML=`<span class="dd-v"></span><span class="dd-c">${CAL}</span>`;
 inp.after(b);inp._dp=b;
 const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
 Object.defineProperty(inp,'value',{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,v);sync(this)}});
 inp.focus=()=>b.focus();
 new MutationObserver(()=>sync(inp)).observe(inp,{attributes:true,attributeFilter:['disabled','min','max','class','required']});
 inp.addEventListener('change',()=>sync(inp));
 b.addEventListener('click',()=>cur&&cur.inp==inp?close():open(inp));
 b.addEventListener('keydown',e=>{if(e.key=='ArrowDown'){e.preventDefault();open(inp)}});
 sync(inp)}

/* ---- popup ---- */
function open(inp){close();const b=inp._dp,pop=document.createElement('div'),p=parse(inp.value)||now();
 pop.className='dp-pop';pop.setAttribute('popover','manual');pop.setAttribute('role','dialog');pop.setAttribute('aria-label',T(inp.type=='date'?'Choose date':'Choose date & time'));
 cur={inp,btn:b,pop,mode:'days',y:p.y,m:p.m,fd:{y:p.y,m:p.m,d:p.d},dir:0};
 (b.closest('dialog[open]')||document.body).append(pop);   /* inside the dialog, so a modal doesn't block it */
 b.setAttribute('aria-expanded','true');render();pop.showPopover();place();focusCell();
 pop.addEventListener('click',onClick);pop.addEventListener('keydown',onKey);
 pop.addEventListener('input',e=>{if(e.target.classList.contains('dp-tn'))e.target.value=e.target.value.replace(/\D/g,'')});
 pop.addEventListener('change',e=>{if(e.target.classList.contains('dp-tn'))commitTime()})}
function place(){const{btn,pop}=cur,r=btn.getBoundingClientRect(),rtl=getComputedStyle(btn).direction=='rtl',w=pop.offsetWidth,h=pop.offsetHeight,below=innerHeight-r.bottom-12,above=r.top-12,up=h>below&&above>below;
 pop.classList.toggle('up',up);pop.style.top=Math.max(8,up?r.top-4-h:r.bottom+4)+'px';
 pop.style.left=Math.max(8,Math.min(rtl?r.right-w:r.left,innerWidth-w-8))+'px'}
function close(focus){if(!cur)return;const{btn,pop}=cur;cur=null;btn.setAttribute('aria-expanded','false');
 const done=()=>{try{pop.hidePopover()}catch(e){}pop.remove()};
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)done();
 else{pop.classList.add('out');pop.addEventListener('animationend',e=>{if(e.target==pop)done()});setTimeout(done,250)}
 if(focus)btn.focus()}
const fire=inp=>{inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))};
const focusCell=()=>requestAnimationFrame(()=>cur?.pop.querySelector('.dp-d[tabindex="0"],.dp-m.sel,.dp-y.sel')?.focus({preventScroll:true}));

/* ---- drawing ---- */
function render(){const c=cur,{inp,pop}=c,dt=inp.type!='date',val=parse(inp.value),t=now(),tv=iso(t.y,t.m,t.d);
 let title,body,pl,nl;
 if(c.mode=='days'){
  title=F({month:'long',year:'numeric'}).format(new Date(c.y,c.m,1));pl='Previous month';nl='Next month';
  const lead=(new Date(c.y,c.m,1).getDay()-WS+7)%7,sel=val?iso(val.y,val.m,val.d):'',pe=partner(inp),pv=pe&&parse(pe.value)?iso(...(p=>[p.y,p.m,p.d])(parse(pe.value))):'',
   a=sel&&pv?(sel<pv?sel:pv):'',z=sel&&pv?(sel<pv?pv:sel):'',fdv=iso(c.fd.y,c.fd.m,c.fd.d);
  body='<div class="dp-r" role="row">'+Array.from({length:7},(_,i)=>`<span class="dp-wd" role="columnheader">${F({weekday:AR?'narrow':'short'}).format(new Date(2021,7,1+(WS+i)%7)).slice(0,AR?9:2)}</span>`).join('')+'</div>';
  for(let r=0;r<6;r++){body+='<div class="dp-r" role="row">';
   for(let i=0;i<7;i++){const x=new Date(c.y,c.m,1-lead+r*7+i),v=iso(x.getFullYear(),x.getMonth(),x.getDate()),dis=off(inp,v),
     cls=['dp-d',x.getMonth()!=c.m&&'out',v==tv&&'td',v==sel&&'sel',dis&&'dis',a&&a!=z&&v>=a&&v<=z&&'rg',a&&a!=z&&v==a&&'rs',a&&a!=z&&v==z&&'re'].filter(Boolean).join(' ');
    body+=`<button type="button" role="gridcell" class="${cls}" data-v="${v}" tabindex="${v==fdv?0:-1}" aria-label="${F({dateStyle:'full'}).format(x)}"${v==sel?' aria-selected="true"':''}${dis?' aria-disabled="true"':''}>${x.getDate()}</button>`}
   body+='</div>'}
 }else if(c.mode=='months'){
  title=String(c.y);pl='Previous year';nl='Next year';
  body='<div class="dp-g">'+Array.from({length:12},(_,m)=>{const dis=off(inp,iso(c.y,m,1))&&off(inp,iso(c.y,m,dim(c.y,m)));
   return`<button type="button" class="dp-m${val&&val.y==c.y&&val.m==m?' sel':''}${t.y==c.y&&t.m==m?' td':''}${dis?' dis':''}" data-mo="${m}"${dis?' aria-disabled="true"':''}>${F({month:'short'}).format(new Date(c.y,m,1))}</button>`}).join('')+'</div>';
 }else{
  const s=c.y-((c.y%12)+12)%12;title=s+' – '+(s+11);pl='Previous years';nl='Next years';
  body='<div class="dp-g">'+Array.from({length:12},(_,i)=>{const y=s+i;
   return`<button type="button" class="dp-y${val&&val.y==y?' sel':''}${t.y==y?' td':''}" data-y="${y}">${y}</button>`}).join('')+'</div>'}
 const td=off(inp,tv);
 pop.innerHTML=`<div class="dp-h"><button type="button" class="dp-nav" data-a="prev" aria-label="${T(pl)}">${PREV}</button><button type="button" class="dp-t" data-a="up"${c.mode=='years'?' disabled':''} aria-label="${T(c.mode=='days'?'Choose month':'Choose year')}">${title}</button><button type="button" class="dp-nav" data-a="next" aria-label="${T(nl)}">${NEXT}</button></div>`
  +`<div class="dp-b${c.dir?' sl'+(c.dir>0?'n':'p'):''}" role="${c.mode=='days'?'grid':'group'}">${body}</div>`
  +(dt?`<div class="dp-time"><span>${T('Time')}</span><input class="dp-tn" type="text" inputmode="numeric" maxlength="2" aria-label="${T('Hour')}" value="${pad(val?val.h:t.h)}"><b>:</b><input class="dp-tn" type="text" inputmode="numeric" maxlength="2" aria-label="${T('Minute')}" value="${pad(val?val.n:t.n)}"></div>`:'')
  +`<div class="dp-f"><button type="button" class="dp-fb" data-a="today"${td?' disabled':''}>${T(dt?'Now':'Today')}</button>${inp.required?'':`<button type="button" class="dp-fb" data-a="clear">${T('Clear')}</button>`}${dt?`<button type="button" class="dp-fb pri" data-a="done">${T('Done')}</button>`:''}</div>`;
 c.dir=0}

/* ---- actions ---- */
function setVal(v,keepOpen){const c=cur,{inp}=c,dt=inp.type!='date';
 if(v&&dt){const p=parse(inp.value)||now();v=v+'T'+pad(p.h)+':'+pad(p.n)}
 inp.value=v;fire(inp);
 if(keepOpen){const p=parse(v);if(p){c.y=p.y;c.m=p.m;c.fd={y:p.y,m:p.m,d:p.d}}render();focusCell()}else close(true)}
function commitTime(){const c=cur;if(!c)return;const[h,n]=[...c.pop.querySelectorAll('.dp-tn')],H=Math.min(23,+h.value||0),N=Math.min(59,+n.value||0),p=parse(c.inp.value)||now();
 h.value=pad(H);n.value=pad(N);c.inp.value=`${iso(p.y,p.m,p.d)}T${pad(H)}:${pad(N)}`;fire(c.inp)}
function go(dir,a){const c=cur;
 if(c.mode=='days'){const x=norm(c.y,c.m+dir,1);c.y=x.y;c.m=x.m;c.fd=norm(c.y,c.m,Math.min(c.fd.d,dim(c.y,c.m)))}
 else c.y+=c.mode=='months'?dir:12*dir;
 c.dir=dir;render();c.pop.querySelector(`[data-a=${a}]`)?.focus()}
function onClick(e){const c=cur,t=e.target.closest('button');if(!c||!t||t.disabled)return;
 const a=t.dataset.a;
 if(a=='prev'||a=='next')go(a=='prev'?-1:1,a);
 else if(a=='up'){c.mode=c.mode=='days'?'months':'years';render();focusCell()}
 else if(a=='today'){const n=now();setVal(iso(n.y,n.m,n.d),c.inp.type!='date');if(c.inp.type!='date'){const p=parse(c.inp.value);c.inp.value=`${iso(p.y,p.m,p.d)}T${pad(n.h)}:${pad(n.n)}`;fire(c.inp);render()}}
 else if(a=='clear'){c.inp.value='';fire(c.inp);close(true)}
 else if(a=='done')close(true);
 else if(t.dataset.v){if(t.getAttribute('aria-disabled'))return;setVal(t.dataset.v,c.inp.type!='date')}
 else if(t.dataset.mo!=null){if(t.getAttribute('aria-disabled'))return;c.m=+t.dataset.mo;c.fd=norm(c.y,c.m,Math.min(c.fd.d,dim(c.y,c.m)));c.mode='days';c.dir=0;render();focusCell()}
 else if(t.dataset.y){c.y=+t.dataset.y;c.mode='months';render();focusCell()}}

/* keyboard: arrows move by day/week, PageUp/PageDown by month (Shift: year), Home/End within the week, Esc closes */
function onKey(e){const c=cur;if(!c)return;
 if(e.key=='Escape'){e.preventDefault();e.stopPropagation();close(true);return}
 const tn=e.target.closest('.dp-tn');
 if(tn){if(e.key=='ArrowUp'||e.key=='ArrowDown'){e.preventDefault();const max=tn==c.pop.querySelector('.dp-tn')?24:60;tn.value=pad(((+tn.value||0)+(e.key=='ArrowUp'?1:-1)+max)%max);commitTime()}
  else if(e.key=='Enter'){e.preventDefault();commitTime();close(true)}return}
 if(!e.target.closest('.dp-d'))return;
 const rtl=getComputedStyle(c.pop).direction=='rtl',f=c.fd,idx=(new Date(f.y,f.m,f.d).getDay()-WS+7)%7;let x=null;
 switch(e.key){
  case'ArrowLeft':x=norm(f.y,f.m,f.d+(rtl?1:-1));break;case'ArrowRight':x=norm(f.y,f.m,f.d+(rtl?-1:1));break;
  case'ArrowUp':x=norm(f.y,f.m,f.d-7);break;case'ArrowDown':x=norm(f.y,f.m,f.d+7);break;
  case'Home':x=norm(f.y,f.m,f.d-idx);break;case'End':x=norm(f.y,f.m,f.d+6-idx);break;
  case'PageUp':case'PageDown':{const k=(e.key=='PageUp'?-1:1)*(e.shiftKey?12:1),y=norm(f.y,f.m+k,1);x=norm(y.y,y.m,Math.min(f.d,dim(y.y,y.m)));break}
  default:return}
 e.preventDefault();c.dir=x.y*12+x.m>c.y*12+c.m?1:x.y*12+x.m<c.y*12+c.m?-1:0;c.fd=x;c.y=x.y;c.m=x.m;render();focusCell()}

/* ---- housekeeping ---- */
document.addEventListener('pointerdown',e=>{if(cur&&!cur.pop.contains(e.target)&&!cur.btn.contains(e.target))close()},true);
document.addEventListener('focusin',e=>{if(cur&&!cur.pop.contains(e.target)&&!cur.btn.contains(e.target))close()});
addEventListener('resize',()=>{close();document.querySelectorAll('input[data-dp]').forEach(sync)});
addEventListener('scroll',e=>{if(cur&&!cur.pop.contains(e.target))close()},true);
const scan=()=>{document.querySelectorAll('input[type=date]:not([data-dp]),input[type=datetime-local]:not([data-dp])').forEach(enhance);if(cur&&!cur.inp.isConnected)close()};
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
scan();
})();
