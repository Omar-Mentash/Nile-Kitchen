/* NileKitchen Supply – "Settings" group in the sidebar: language, dark / light mode and the Liquid Glass switch.
   It drives the app's own buttons (#lg, #th, #lgt), which stay in the page but are hidden, so every existing
   behaviour (page reload for language, theme transition, glass transition, quick-dock shortcuts) is unchanged.
   Load after js/app.js and js/liquid-glass.js. */
(()=>{
const nav=document.getElementById('nav'),root=document.documentElement;
if(!nav)return;
const ar=()=>typeof LANG!='undefined'&&LANG=='ar',T=(en,a)=>ar()?a:en,
 night=()=>typeof dark=='function'?dark():root.dataset.theme=='dark',
 drop='<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 01-13 0C5.5 9.6 12 3 12 3zM9 14.5a3 3 0 003 3"/></svg>',
 shut=()=>{try{return JSON.parse(localStorage.getItem('nk-nav')||'{}').Settings===1}catch(e){return false}},
 click=id=>()=>document.getElementById(id)?.click();

function refresh(){
 const g=nav.querySelector('.st-grp');if(!g)return;
 g.querySelector('.st-val').textContent=ar()?'العربية':'English';
 const th=g.querySelector('#st-theme'),n=night();
 th.setAttribute('aria-checked',n);
 th.querySelector('.st-ic').innerHTML=typeof ic=='function'?ic(n?'moon':'sun',16):'';
 g.querySelector('#st-glass').setAttribute('aria-checked',root.hasAttribute('data-glass'))}

function build(){
 if(nav.querySelector('.st-grp')||typeof ic!='function')return;
 const sp=nav.querySelector('.sp');if(!sp)return;     /* the app has not drawn the sidebar yet */
 const s=shut(),sec=document.createElement('section');
 sec.className='grp st-grp'+(s?' shut':'');sec.dataset.g='Settings';
 sec.innerHTML=
  `<h4><button type="button" class="gh" id="ghst" aria-expanded="${!s}" aria-controls="glst">${ic('chev',14)}<span>${T('Settings','الإعدادات')}</span></button></h4>`+
  `<div class="gl" id="glst" role="group" aria-labelledby="ghst"${s?' inert':''}><div>`+
   `<button type="button" class="nb st-row" id="st-lang">${ic('globe',16)}<span>${T('Language','اللغة')}</span><em class="st-val"></em></button>`+
   `<button type="button" class="nb st-row" id="st-theme" role="switch" aria-checked="false"><i class="st-ic"></i><span>${T('Dark mode','الوضع الداكن')}</span><i class="st-sw" aria-hidden="true"></i></button>`+
   `<button type="button" class="nb st-row" id="st-glass" role="switch" aria-checked="false">${drop}<span>${T('Liquid Glass','الزجاج السائل')}</span><i class="st-sw" aria-hidden="true"></i></button>`+
  `</div></div>`;
 sp.after(sec);
 sec.querySelector('#st-lang').onclick=click('lg');
 sec.querySelector('#st-theme').onclick=click('th');
 sec.querySelector('#st-glass').onclick=click('lgt');
 refresh()}

new MutationObserver(build).observe(nav,{childList:true});          /* the app redraws the sidebar after loading data */
new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-theme','data-glass','lang']});
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',refresh);
build();
})();
