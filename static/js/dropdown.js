/* NileKitchen Supply – styled dropdown lists.
   Every single-choice <select> gets a themed button + popup list. The native <select> stays in the page
   (hidden), so existing code that reads .value, sets .value or listens for "change" keeps working.
   Browsers without the Popover API keep the native select. Load after js/app.js. */
(()=>{
if(!HTMLElement.prototype.showPopover)return;
const svg=d=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CHEV=svg('M6 9l6 6 6-6'),CHECK=svg('M5 12.5l4.5 4.5L19 7.5');
let cur=null,seq=0,typed='',typedAt=0;

/* keep the button in step with the native select (text, disabled, visibility) */
function sync(s){const b=s._dd;if(!b)return;
 const o=s.selectedOptions[0],t=(o?.textContent||'').trim();
 b.querySelector('.dd-v').textContent=t;
 b.classList.toggle('ph',!!o&&o.value==='');
 b.disabled=s.disabled;
 b.hidden=getComputedStyle(s).display=='none';
 const l=s.getAttribute('aria-label')||(s.labels?.[0]&&[...s.labels[0].childNodes].filter(n=>n.nodeType==3||(n.nodeType==1&&!n.matches('select,button,input,.dd-pop'))).map(n=>n.textContent).join(' ').trim())||'';
 b.setAttribute('aria-label',l?l+': '+t:t)}

function enhance(s){
 if(s.dataset.dd||s.multiple||s.size>1)return;
 s.dataset.dd=1;s.tabIndex=-1;s.setAttribute('aria-hidden','true');
 const b=document.createElement('button');b.type='button';b.className='dd-btn '+s.className;
 b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
 b.innerHTML=`<span class="dd-v"></span><span class="dd-c">${CHEV}</span>`;
 s.after(b);s._dd=b;b._sel=s;
 /* code that does select.value = … or selectedIndex = … updates the button too */
 for(const p of['value','selectedIndex']){const d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,p);
  Object.defineProperty(s,p,{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,v);sync(this)}})}
 s.focus=()=>b.focus();
 new MutationObserver(()=>sync(s)).observe(s,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','class','label']});
 s.addEventListener('change',()=>sync(s));
 b.addEventListener('click',()=>cur&&cur.s==s?close():open(s));
 b.addEventListener('keydown',e=>key(e,s));
 sync(s)}

/* ---- popup ---- */
const items=()=>[...cur.pop.querySelectorAll('.dd-o:not(.dis)')];
function setAct(el,scroll=true){if(!cur)return;cur.pop.querySelectorAll('.dd-o.act').forEach(x=>x.classList.remove('act'));
 if(!el)return;el.classList.add('act');cur.btn.setAttribute('aria-activedescendant',el.id);if(scroll)el.scrollIntoView({block:'nearest'});glide(el)}
/* one highlight pill that glides to the option under the pointer / keyboard focus */
function glide(el){const hl=cur.pop.querySelector('.dd-hl');if(!hl)return;
 hl.style.height=el.offsetHeight+'px';hl.style.width=el.offsetWidth+'px';hl.style.left=el.offsetLeft+'px';
 hl.style.transform='translateY('+el.offsetTop+'px)';hl.style.borderRadius=getComputedStyle(el).borderRadius;
 hl.classList.toggle('on',el.classList.contains('on'));hl.style.opacity=1;
 if(!hl.classList.contains('go'))requestAnimationFrame(()=>requestAnimationFrame(()=>hl.classList.add('go')))}   /* first placement is instant, later moves animate */
function open(s){close();const b=s._dd,pop=document.createElement('div');
 pop.className='dd-pop';pop.setAttribute('popover','manual');pop.setAttribute('role','listbox');pop.id='ddp'+(++seq);
 const dlg=b.closest('dialog[open]'),sel=s.selectedIndex;
 const row=(o,i)=>`<div class="dd-o${i==sel?' on':''}${o.disabled?' dis':''}" role="option" style="--n:${Math.min(i,8)}" id="${pop.id}o${i}" data-i="${i}" aria-selected="${i==sel}"${o.disabled?' aria-disabled="true"':''}><span>${o.textContent.trim()||'&nbsp;'}</span>${CHECK}</div>`;
 let html='',n=0;
 for(const c of s.children){
  if(c.tagName=='OPTGROUP'){html+=`<div class="dd-g" role="presentation">${c.label}</div>`;for(const o of c.children)html+=row(o,n++)}
  else if(c.tagName=='OPTION')html+=row(c,n++)}
 pop.innerHTML='<i class="dd-hl" aria-hidden="true"></i>'+html;pop.setAttribute('aria-label',b.getAttribute('aria-label')||'');
 (dlg||document.body).append(pop);   /* inside the dialog, so a modal doesn't make it unclickable */
 cur={s,btn:b,pop};b.setAttribute('aria-expanded','true');
 pop.showPopover();place();
 setAct(pop.querySelector('.dd-o.on')||items()[0]);
 pop.addEventListener('pointermove',e=>{const o=e.target.closest('.dd-o:not(.dis)');if(o&&!o.classList.contains('act'))setAct(o,false)});
 pop.addEventListener('click',e=>{const o=e.target.closest('.dd-o:not(.dis)');if(o)choose(+o.dataset.i)})}
function place(){const{btn,pop}=cur,r=btn.getBoundingClientRect(),vh=innerHeight,vw=innerWidth,rtl=getComputedStyle(btn).direction=='rtl';
 pop.style.minWidth=r.width+'px';pop.style.maxHeight='300px';
 const h=pop.offsetHeight,w=pop.offsetWidth,below=vh-r.bottom-12,above=r.top-12,up=h>below&&above>below;
 pop.classList.toggle('up',up);pop.style.maxHeight=Math.min(300,up?above:below)+'px';
 const hh=pop.offsetHeight;pop.style.top=(up?r.top-4-hh:r.bottom+4)+'px';
 let x=rtl?r.right-w:r.left;x=Math.max(8,Math.min(x,vw-w-8));pop.style.left=x+'px'}
function close(focus){if(!cur)return;const{btn,pop}=cur;cur=null;btn.setAttribute('aria-expanded','false');btn.removeAttribute('aria-activedescendant');
 const done=()=>{try{pop.hidePopover()}catch(e){}pop.remove()};
 /* play the closing animation, then remove; reduced-motion users get an instant close */
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)done();
 else{pop.classList.add('out');pop.addEventListener('animationend',e=>{if(e.target==pop)done()});setTimeout(done,250)}
 if(focus)btn.focus()}
function choose(i){const{s}=cur;if(s.selectedIndex!=i){s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}close(true)}

/* ---- keyboard: arrows, Home/End, Enter/Space, Esc, type-to-find ---- */
function key(e,s){
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key,ch=k.length==1&&k!=' ',mine=()=>cur&&cur.s==s;
 if(k=='Tab'){close();return}
 if(k=='Escape'){if(mine()){e.preventDefault();e.stopPropagation();close(true)}return}
 if(!(ch||['ArrowDown','ArrowUp','Enter',' ','Home','End'].includes(k)))return;
 e.preventDefault();
 if(!mine()){open(s);if(!ch)return}
 const list=items(),i=list.indexOf(cur.pop.querySelector('.dd-o.act'));
 if(k=='ArrowDown')setAct(list[Math.min(list.length-1,i+1)]);
 else if(k=='ArrowUp')setAct(list[Math.max(0,i-1)]);
 else if(k=='Home')setAct(list[0]);
 else if(k=='End')setAct(list[list.length-1]);
 else if(k=='Enter'||k==' '){const a=cur.pop.querySelector('.dd-o.act');if(a)choose(+a.dataset.i)}
 else{const now=Date.now();typed=now-typedAt>700?k.toLowerCase():typed+k.toLowerCase();typedAt=now;
  const from=typed.length>1?Math.max(0,i):i+1,hit=[...list.slice(from),...list.slice(0,from)].find(o=>o.textContent.trim().toLowerCase().startsWith(typed));if(hit)setAct(hit)}}

/* ---- close on outside click, scroll or resize ---- */
document.addEventListener('pointerdown',e=>{if(cur&&!cur.pop.contains(e.target)&&!cur.btn.contains(e.target))close()},true);
addEventListener('resize',()=>{close();document.querySelectorAll('select[data-dd]').forEach(sync)});
addEventListener('scroll',e=>{if(cur&&!cur.pop.contains(e.target))close()},true);

/* ---- enhance selects now and whenever the app draws new ones ---- */
const scan=()=>{document.querySelectorAll('select:not([data-dd])').forEach(enhance);if(cur&&!cur.s.isConnected)close()};
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
scan();
})();
