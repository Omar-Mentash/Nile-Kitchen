/* NileKitchen Supply – wide workspace. While the sidebar is hidden, an icon dock keeps every page one or two
   clicks away. It is built from the sidebar itself, so names, counts, language and the current page always match.
   Load last, after js/app.js and the other scripts. */
(()=>{
const root=document.documentElement,nav=document.getElementById('nav'),header=document.querySelector('header');
if(!nav||!header)return;
const dock=document.createElement('nav'),fly=document.createElement('div');
dock.className='wl-dock';fly.className='wl-fly';fly.hidden=true;fly.id='wlfly';
dock.setAttribute('aria-label',typeof LANG!='undefined'&&LANG=='ar'?'تنقل سريع':'Quick navigation');
document.body.append(dock,fly);
let open=null,frame=0,groups=[];
const text=el=>el?.textContent.trim()||'',icon=el=>el?.querySelector('svg')?.outerHTML||'';

function make(tag,tip,svg,on){
 const b=document.createElement(tag);b.className='wl-b'+(on?' on':'');if(tag=='button')b.type='button';
 b.dataset.tip=tip;b.setAttribute('aria-label',tip);b.innerHTML=svg;return b}
function build(){
 const focused=dock.contains(document.activeElement)?document.activeElement.dataset.tip:null;
 dock.textContent='';
 nav.querySelectorAll(':scope > a').forEach(a=>{
  const x=make('a',text(a.querySelector('span')),icon(a),a.classList.contains('on'));x.href=a.getAttribute('href');dock.append(x)});
 groups=[...nav.querySelectorAll('.grp')].map(g=>({title:text(g.querySelector('.gh span')),links:[...g.querySelectorAll('a')]})).filter(g=>g.links.length);
 if(groups.length)dock.append(document.createElement('hr'));
 groups.forEach((g,i)=>{
  const b=make('button',g.title,icon(g.links[0]),g.links.some(a=>a.classList.contains('on')));
  b.dataset.g=i;b.setAttribute('aria-haspopup','true');b.setAttribute('aria-expanded',open==i);b.setAttribute('aria-controls','wlfly');dock.append(b)});
 dock.append(document.createElement('hr'));
 for(const[id,tip]of[['gs',text(document.querySelector('#gs span'))],['th',text(document.getElementById('th'))],['lgt',text(document.querySelector('#lgt span'))]]){
  const src=document.getElementById(id);if(!src)continue;
  const b=make('button',tip,icon(src));b.onclick=()=>document.getElementById(id)?.click();dock.append(b)}
 if(focused)dock.querySelector(`[data-tip="${CSS.escape(focused)}"]`)?.focus();
 if(open!=null)show(open)}
function show(i){
 const g=groups[i],b=dock.querySelector(`[data-g="${i}"]`);if(!g||!b)return hide();
 open=i;fly.innerHTML='<h4></h4>';fly.firstChild.textContent=g.title;
 g.links.forEach(a=>{const c=a.cloneNode(true);c.removeAttribute('data-t');fly.append(c)});
 dock.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-expanded',x==b));
 fly.hidden=false;
 const r=b.getBoundingClientRect();fly.style.top=Math.max(12,Math.min(r.top-10,innerHeight-fly.offsetHeight-12))+'px'}
function hide(focus){
 if(open==null)return;const b=dock.querySelector(`[data-g="${open}"]`);open=null;fly.hidden=true;
 b?.setAttribute('aria-expanded','false');if(focus)b?.focus()}

dock.addEventListener('click',e=>{
 const b=e.target.closest('[data-g]');
 if(!b)return hide();
 if(open==+b.dataset.g)return hide();
 show(+b.dataset.g);if(!e.detail)fly.querySelector('a')?.focus()});   /* keyboard: move into the list */
fly.addEventListener('click',e=>{if(e.target.closest('a'))hide()});
document.addEventListener('pointerdown',e=>{if(!fly.contains(e.target)&&!dock.contains(e.target))hide()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&open!=null){e.preventDefault();hide(true)}});
addEventListener('hashchange',()=>hide());

/* keep the dock in step with the sidebar */
const later=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(build)};
new MutationObserver(later).observe(nav,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-checked']});
later();

/* the dashboard filter bar sticks just below the title bar, whatever its height */
const head=()=>root.style.setProperty('--wl-head',header.offsetHeight+(parseFloat(getComputedStyle(header).top)||0)+3+'px');
new ResizeObserver(head).observe(header);
new MutationObserver(head).observe(root,{attributes:true,attributeFilter:['data-glass']});
head();

/* after hiding or showing the menu, let tables and charts measure the new width */
let off=root.classList.contains('nav-off');
new MutationObserver(()=>{const now=root.classList.contains('nav-off');if(now==off)return;off=now;hide();setTimeout(()=>dispatchEvent(new Event('resize')),360)})
 .observe(root,{attributes:true,attributeFilter:['class']});
})();
