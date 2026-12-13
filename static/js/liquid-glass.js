/* NileKitchen Supply – Liquid Glass: on/off switch, pointer light and edge refraction.
   Load in <head> (after the theme script), so the saved choice applies before the first paint.
   The choice is kept in localStorage 'nk-glass' ('on' | 'off'); it is on until the user turns it off. */
(()=>{
const root=document.documentElement,KEY='nk-glass';
let on=true;try{on=localStorage.getItem(KEY)!='off'}catch(e){}
const apply=()=>on?root.setAttribute('data-glass','on'):root.removeAttribute('data-glass');
apply();

document.addEventListener('DOMContentLoaded',()=>{
const nav=document.getElementById('nav'),calm=matchMedia('(prefers-reduced-motion:reduce)');
let relens=()=>{};   /* replaced below where refraction is supported */

/* ---------- switch in the sidebar ---------- */
function button(){
 const th=document.getElementById('th');if(!th||document.getElementById('lgt'))return;
 const b=document.createElement('button');b.type='button';b.id='lgt';b.className='nb';
 b.setAttribute('role','switch');b.setAttribute('aria-checked',on);
 const label=typeof LANG!='undefined'&&LANG=='ar'?'الزجاج السائل':'Liquid Glass';
 b.innerHTML=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 01-13 0C5.500 9.600 12 3 12 3zM9 14.500a3 3 0 003 3"/></svg><span>${label}</span><i class="lg-sw" aria-hidden="true"></i>`;
 b.onclick=e=>set(!on,e);th.after(b);sync()}
function sync(){
 document.getElementById('lgt')?.setAttribute('aria-checked',on);
 document.getElementById('lgh')?.setAttribute('aria-pressed',on)}
/* where the switch was pressed: the spreading "liquid" starts from here */
function origin(ev){
 if(ev&&ev.clientX>0)return[ev.clientX,ev.clientY];
 const el=[document.getElementById('lgh'),document.getElementById('lgt')].find(x=>x&&x.offsetWidth);
 if(el){const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}
 return[innerWidth/2,0]}
let vt=null;
function set(v,ev){
 if(v==on&&!vt)return;
 vt?.skipTransition();                                 /* a quick second press finishes the running one at once */
 on=v;try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}
 const redraw=()=>{if(typeof mountCharts=='function')mountCharts(1)};   /* chart tooltips: done after the animation */
 const swap=()=>{apply();sync();relens();dispatchEvent(new Event('resize'));
  document.querySelector('.nav-pill')?.getAnimations().forEach(an=>an.finish())};   /* pill jumps to its new spot, no slide inside the snapshot */
 if(!document.startViewTransition||calm.matches||document.hidden){swap();return redraw()}
 /* the new look spreads from the switch with a soft, feathered edge, while the title bar, sidebar and dock
    morph into their new size and shape (css/glass-transition.css gives them their own layers) */
 const[x,y]=origin(ev),r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+120;
 const D=900,ease='cubic-bezier(.22,.8,.24,1)',
  radius=el=>el?parseFloat(getComputedStyle(el).borderTopLeftRadius)||0:0,
  hd=document.querySelector('header'),pl=document.querySelector('.nav-pill'),r0={head:radius(hd),nav:radius(nav)};
 pl?.getAnimations().forEach(an=>an.finish());          /* a sliding pill must be at rest before the snapshot */
 root.style.setProperty('--nk-x',x+'px');root.style.setProperty('--nk-y',y+'px');
 root.classList.add('glass-anim');
 const t=vt=document.startViewTransition(swap);
 t.ready.then(()=>{
  root.animate({'--nk-r':['0px',r+'px']},{duration:D,easing:ease,fill:'both',pseudoElement:'::view-transition-new(root)'});
  for(const[k,el]of[['head',hd],['nav',nav]]){
   if(!el)continue;
   const to=radius(el);
   if(r0[k]!=to)root.animate({borderRadius:[r0[k]+'px',to+'px']},{duration:D,easing:ease,fill:'both',pseudoElement:`::view-transition-group(nk-g-${k})`})}
 }).catch(()=>{});
 t.finished.finally(()=>{if(vt==t){vt=null;root.classList.remove('glass-anim')}requestAnimationFrame(redraw)})}

/* ---------- quick access: a header button, Alt+G, and the same choice in every open tab ---------- */
const drop='<path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 01-13 0C5.5 9.6 12 3 12 3zM9 14.5a3 3 0 003 3"/>';
const hb=document.createElement('button');hb.type='button';hb.id='lgh';hb.className='ib';
const name=typeof LANG!='undefined'&&LANG=='ar'?'الزجاج السائل':'Liquid Glass';
hb.setAttribute('aria-label',name);hb.title=name+' (Alt+G)';
hb.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drop}</svg>`;
hb.onclick=e=>set(!on,e);document.getElementById('pr')?.before(hb);sync();
document.addEventListener('keydown',e=>{
 if(e.code=='KeyG'&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!e.target.closest?.('input,textarea,select')){e.preventDefault();set(!on)}});
addEventListener('storage',e=>{if(e.key==KEY&&(e.newValue!='off')!=on)set(e.newValue!='off')});

/* ---------- chart tooltips become small panes of glass ---------- */
const glow=(col,night)=>typeof col=='string'&&/^#[0-9a-f]{6}$/i.test(col)?col+'80':(night?'rgba(0,0,0,.5)':'rgba(8,60,64,.3)');
if(window.Chart)Chart.register({id:'liquidGlass',beforeUpdate(chart){
 if(!on)return;
 const css=getComputedStyle(root),v=n=>css.getPropertyValue(n).trim(),night=typeof dark=='function'&&dark(),
  t=chart.options.plugins.tooltip,pane=v('--c'),ink=v('--t');
 t.backgroundColor=/^#[0-9a-f]{6}$/i.test(pane)?pane+'e0':pane;
 t.titleColor=ink;t.bodyColor=ink;t.footerColor=ink;
 t.borderColor=night?'rgba(255,255,255,.2)':'rgba(15,92,90,.22)';t.borderWidth=1;t.cornerRadius=14;t.padding=12;
 /* soft glass grid lines and rounded, un-clipped bars */
 const sc=chart.options.scales||{};
 for(const k in sc){const g=sc[k].grid;if(g&&g.display!==false)g.color=night?'rgba(255,255,255,.07)':'rgba(15,92,90,.10)'}
 const eb=chart.options.elements&&chart.options.elements.bar;if(eb){eb.borderRadius=8;eb.borderSkipped=false}},

 /* ---------- liquid finish ----------
    1. a glass plate sunk into the card behind the plot area
    2. glow / shadow under lines, bars and slices
    3. gloss, specular strip and bright rim over bars; glass-tube highlight and beads on lines; shine on slices */
 beforeDatasetsDraw(chart){
  if(!on||!chart.scales||!chart.scales.x||!chart.scales.y||!chart.chartArea)return;
  const A=chart.chartArea,c=chart.ctx,night=typeof dark=='function'&&dark(),x=A.left,y=A.top,w=A.right-A.left,h=A.bottom-A.top,R=14;
  if(w<40||h<40)return;
  const path=()=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,R):c.rect(x,y,w,h)};
  c.save();path();c.clip();
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,night?'rgba(0,0,0,.20)':'rgba(255,255,255,.10)');g.addColorStop(1,night?'rgba(0,0,0,.05)':'rgba(255,255,255,.34)');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.shadowColor=night?'rgba(0,0,0,.55)':'rgba(10,50,55,.22)';c.shadowBlur=12;c.shadowOffsetY=3;   /* inner shadow: the frame casts into the plate */
  c.beginPath();c.rect(x-40,y-40,w+80,h+80);c.roundRect?c.roundRect(x,y,w,h,R):c.rect(x,y,w,h);c.fillStyle='#000';c.fill('evenodd');
  c.restore();
  c.save();path();c.lineWidth=1;c.strokeStyle=night?'rgba(255,255,255,.08)':'rgba(255,255,255,.7)';c.stroke();c.restore()},

 beforeDatasetDraw(chart,a){
  if(!on)return;
  const m=a.meta,c=chart.ctx,night=typeof dark=='function'&&dark(),ds=chart.data.datasets[a.index];
  if(m.type=='line'){c.save();if(typeof ds.borderColor=='string'){c.shadowColor=ds.borderColor;c.shadowBlur=14;c.shadowOffsetY=4}}
  else if(m.type=='bar'){c.save();c.shadowColor=glow(ds.backgroundColor,night);c.shadowBlur=16;c.shadowOffsetY=6}
  else if(m.type=='doughnut'||m.type=='pie'){c.save();c.shadowColor=night?'rgba(0,0,0,.5)':'rgba(8,60,64,.28)';c.shadowBlur=14;c.shadowOffsetY=5}},

 afterDatasetDraw(chart,a){
  const m=a.meta,c=chart.ctx;
  if(!on)return;
  const night=typeof dark=='function'&&dark(),hi=night?.2:.45;
  if(m.type=='line'||m.type=='bar'||m.type=='doughnut'||m.type=='pie')c.restore();   /* ends the glow set in beforeDatasetDraw */

  if(m.type=='line'){
   try{                                                     /* a thin bright core makes the line read as a glass tube */
    const A=chart.chartArea,pth=new Path2D();m.dataset.path(pth);
    c.save();c.beginPath();c.rect(A.left-4,A.top-4,A.right-A.left+8,A.bottom-A.top+8);c.clip();
    c.translate(0,-1);c.lineJoin='round';c.lineCap='round';
    c.lineWidth=Math.max(1,(m.dataset.options.borderWidth||2)*.35);c.strokeStyle='rgba(255,255,255,'+(night?.35:.6)+')';c.stroke(pth);c.restore()
   }catch(e){}
   m.data.forEach(el=>{                                     /* visible points (and the hovered one) become glass beads */
    const r=el.options&&el.options.radius;if(!(r>=2.5)||el.skip)return;
    const g=c.createRadialGradient(el.x-r*.35,el.y-r*.4,0,el.x,el.y,r);
    g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.beginPath();c.arc(el.x,el.y,r,0,6.2832);c.fillStyle=g;c.fill();
    c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.65)';c.stroke()})}

  else if(m.type=='bar'){
   const horiz=chart.options.indexAxis=='y';
   m.data.forEach(el=>{
    const q=el.getProps(['x','y','base','width','height'],true);
    let l,r,tp,b;
    if(horiz){l=Math.min(q.x,q.base);r=Math.max(q.x,q.base);tp=q.y-q.height/2;b=q.y+q.height/2}
    else{l=q.x-q.width/2;r=q.x+q.width/2;tp=Math.min(q.y,q.base);b=Math.max(q.y,q.base)}
    const w=r-l,h=b-tp;if(!(w>2&&h>2))return;
    const br=el.options&&el.options.borderRadius,rad=Math.min(typeof br=='number'?br:(br&&br.topLeft)||0,w/2,h/2);
    const shape=()=>{c.beginPath();c.roundRect?c.roundRect(l,tp,w,h,rad):c.rect(l,tp,w,h)};
    c.save();shape();c.clip();
    const g=c.createLinearGradient(0,tp,0,b);                /* gloss on top, soft light pooling at the base */
    g.addColorStop(0,'rgba(255,255,255,'+hi+')');g.addColorStop(.45,'rgba(255,255,255,0)');
    g.addColorStop(.8,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,'+(night?.08:.2)+')');
    c.fillStyle=g;c.fillRect(l,tp,w,h);
    if(w>10&&h>14){                                          /* specular strip near the left edge */
     const sw=Math.max(2,Math.min(5,w*.12)),sh=Math.min(h*.55,h-8),sg=c.createLinearGradient(0,tp+3,0,tp+3+sh);
     sg.addColorStop(0,'rgba(255,255,255,'+(night?.35:.7)+')');sg.addColorStop(1,'rgba(255,255,255,0)');
     c.beginPath();c.roundRect?c.roundRect(l+w*.16,tp+3,sw,sh,sw/2):c.rect(l+w*.16,tp+3,sw,sh);c.fillStyle=sg;c.fill()}
    shape();const rg=c.createLinearGradient(l,tp,r,b);       /* rim: bright where the light hits, faint opposite */
    rg.addColorStop(0,'rgba(255,255,255,'+(night?.4:.9)+')');rg.addColorStop(.5,'rgba(255,255,255,.12)');rg.addColorStop(1,'rgba(255,255,255,'+(night?.12:.4)+')');
    c.lineWidth=1.6;c.strokeStyle=rg;c.stroke();c.restore()})}

  else if(m.type=='doughnut'||m.type=='pie'){
   m.data.forEach(el=>{
    const q=el.getProps(['x','y','startAngle','endAngle','innerRadius','outerRadius'],true);
    if(!(q.outerRadius>2&&q.endAngle-q.startAngle>.01))return;
    c.save();c.beginPath();c.arc(q.x,q.y,q.outerRadius,q.startAngle,q.endAngle);
    c.arc(q.x,q.y,q.innerRadius,q.endAngle,q.startAngle,true);c.closePath();c.clip();
    const g=c.createLinearGradient(0,q.y-q.outerRadius,0,q.y+q.outerRadius);
    g.addColorStop(0,'rgba(255,255,255,'+hi+')');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.12)');
    c.fillStyle=g;c.fillRect(q.x-q.outerRadius,q.y-q.outerRadius,q.outerRadius*2,q.outerRadius*2);
    const sg=c.createLinearGradient(0,q.y-q.outerRadius,0,q.y+q.outerRadius);   /* bright specular edge on the top of the outer rim */
    sg.addColorStop(0,'rgba(255,255,255,'+(night?.4:.85)+')');sg.addColorStop(.5,'rgba(255,255,255,0)');
    c.lineWidth=3;c.strokeStyle=sg;c.beginPath();c.arc(q.x,q.y,q.outerRadius-1.5,q.startAngle,q.endAngle);c.stroke();
    if(q.innerRadius>0){c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.14)';c.beginPath();c.arc(q.x,q.y,q.innerRadius+1,q.startAngle,q.endAngle);c.stroke()}
    c.beginPath();c.arc(q.x,q.y,q.outerRadius,q.startAngle,q.endAngle);c.arc(q.x,q.y,q.innerRadius,q.endAngle,q.startAngle,true);c.closePath();
    c.lineWidth=2;c.strokeStyle=night?'rgba(255,255,255,.2)':'rgba(255,255,255,.7)';c.stroke();c.restore()})}}});
new MutationObserver(button).observe(nav,{childList:true});   /* the app redraws the sidebar after loading data */
button();

/* ---------- light that follows the mouse across cards ---------- */
const SURF='.card:not(.flush),.kpi,.al,.ov-card,.ov-list,.ov-cmp,.ov-totals div,.wl-fly';let lit=null,frame=0;
const dim=()=>{lit?.style.removeProperty('--lg-x');lit?.style.removeProperty('--lg-y');lit=null};
document.addEventListener('pointermove',e=>{
 if(!on||calm.matches||e.pointerType!='mouse')return;
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  const el=e.target.closest?.(SURF);if(el!=lit)dim();if(!el)return;lit=el;
  const r=el.getBoundingClientRect();
  el.style.setProperty('--lg-x',e.clientX-r.left+'px');el.style.setProperty('--lg-y',e.clientY-r.top+'px')})},{passive:true});
document.documentElement.addEventListener('pointerleave',dim);

/* ---------- edge refraction ----------
   The rim of floating glass bends what is behind it, like a lens. Only Chromium can use an SVG filter
   inside backdrop-filter; other browsers keep the blur, rim and highlights from the CSS. */
const chromium=navigator.userAgentData?.brands.some(b=>b.brand=='Chromium');
if(!chromium)return;
const NS='http://www.w3.org/2000/svg',defs=document.createElementNS(NS,'svg'),lenses=new Map();
defs.setAttribute('width','0');defs.setAttribute('height','0');defs.setAttribute('aria-hidden','true');
defs.style.position='absolute';document.body.append(defs);
const LENS='header,.dd-pop,.dp-pop,#toast,#top,.wl-fly';let seq=0;

/* displacement map: red = sideways shift, green = vertical shift, 128 = none */
function map(w,h,rad,bezel){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),img=g.createImageData(w,h),d=img.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=x+.5-w/2,py=y+.5-h/2,qx=Math.abs(px)-(w/2-rad),qy=Math.abs(py)-(h/2-rad);
  let dist,nx=0,ny=0;                                   /* depth inside the rounded rectangle + outward direction */
  if(qx>0&&qy>0){const l=Math.hypot(qx,qy);dist=rad-l;nx=qx/l;ny=qy/l}
  else if(qx>qy){dist=rad-qx;nx=1}else{dist=rad-qy;ny=1}
  const t=Math.max(0,1-Math.max(0,dist)/bezel),m=t*t,i=(y*w+x)*4;
  d[i]=128-127*m*nx*Math.sign(px);d[i+1]=128-127*m*ny*Math.sign(py);d[i+2]=128;d[i+3]=255}
 g.putImageData(img,0,0);return c.toDataURL()}

const svgEl=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);return n};
function draw(el){
 const L=lenses.get(el);if(!L)return;
 const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);
 if(!on||!w||!h){el.style.removeProperty('--lg-lens');L.key='';return}
 const rad=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2),key=[w,h,rad].join();
 if(key!=L.key){L.key=key;
  const bezel=Math.max(8,Math.min(26,h/2,w/2)),box={x:0,y:0,width:w,height:h};
  L.f?.remove();
  L.f=svgEl('filter',{id:L.id+'-'+(++seq),...box,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
  L.f.append(svgEl('feImage',{...box,href:map(w,h,rad,bezel),result:'m',preserveAspectRatio:'none'}),
             svgEl('feDisplacementMap',{in:'SourceGraphic',in2:'m',scale:bezel*1.6,xChannelSelector:'R',yChannelSelector:'G'}));
  defs.append(L.f)}
 el.style.setProperty('--lg-lens',`url(#${L.f.id})`)}
const size=new ResizeObserver(list=>list.forEach(e=>draw(e.target)));
function watch(el){if(lenses.has(el))return;lenses.set(el,{id:'lg-lens'+lenses.size+'-'+(++seq),key:'',f:null});size.observe(el)}
function lensAll(){
 on?root.setAttribute('data-lens',''):root.removeAttribute('data-lens');
 lenses.forEach((L,el)=>draw(el))}
function scan(){
 lenses.forEach((L,el)=>{if(!el.isConnected){size.unobserve(el);L.f?.remove();lenses.delete(el)}});   /* closed popups */
 document.querySelectorAll(LENS).forEach(watch)}
new MutationObserver(list=>{
 if(list.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType==1&&n.matches(LENS))))scan()
}).observe(document.body,{childList:true,subtree:true});
relens=lensAll;scan();lensAll();
});
})();
