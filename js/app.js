// الصفحة الرئيسية
window.PAGE='index';
const F={q:'',plat:'',g:'',sort:'',mode:'',sf:false};
const act=()=>F.q||F.plat||F.g||F.sort||F.mode;
function list(){let r=POSTS.filter(p=>(!F.plat||p.platform.includes(F.plat))&&(!F.g||p.genres.includes(F.g))&&p.title.toLowerCase().includes(F.q.toLowerCase())&&(!F.mode||p.accounts.some(a=>a[F.mode])));
  if(F.sort==='popular')r.sort((a,b)=>views(b)-views(a));if(F.sort==='oldest')r.sort((a,b)=>a.created-b.created);if(F.sort==='newest')r.sort((a,b)=>b.created-a.created);return prioritize(r)}
const cardH=p=>{const r=rating(p),av=p.accounts.some(a=>st(a)==='available')?'available':'reserved';
  return `<a class="card" href="${BASE}games/${esc(p.id)}.html"><div class="im">${main(p)?`<img src="${esc(main(p))}" alt="${esc(p.title)}" loading="lazy">`:`<div class="ph">${esc(p.title)}</div>`}<span class="tag">${esc(plats(p))}</span><span class="ms ${av}">${t(av==='available'?'avail':'reserved')}</span><button class="fav ${S.fav.includes(p.id)?'on':''}" data-fav="${esc(p.id)}" aria-label="fav">${IC.heart}</button></div><div class="meta"><div class="t">${esc(p.title)}</div><div class="p">${t('from')} ${price(minP(p))}</div>${r?`<div class="rt">${IC.star}${r.avg.toFixed(1)}</div>`:''}</div></a>`};
const grid=a=>a.length?`<div class="grid">${prioritize(a).map(cardH).join('')}</div>`:`<p class="empty">${t('empty')}</p>`;
const hasPinned=p=>(p.accounts||[]).some(a=>a.pinned===true);
const prioritize=a=>[...a].sort((x,y)=>Number(hasPinned(y))-Number(hasPinned(x))||((y.created||0)-(x.created||0)));
const featured=()=>POSTS.flatMap(p=>(p.accounts||[]).filter(a=>a.pinned===true&&!S.hiddenPins.includes(p.id+':'+a.kind)).map(a=>({p,a})));
const featuredCard=({p,a})=>`<a class="feature-card" href="${BASE}games/${esc(p.id)}.html"><span class="feature-cover">${main(p)?`<img src="${esc(main(p))}" alt="" loading="lazy">`:`<b>${esc(p.title)}</b>`}</span><span class="feature-info"><b>${esc(p.title)}</b><small>${esc(KIND_LABEL(a.kind))} · ${esc(plats(p))}</small><strong>${st(a)==='available'?(offers(a).length?price(Math.min(...offers(a).map(o=>o[1]))):''):t('reserved')}</strong></span></a>`;
const KIND_LABEL=k=>({primary:t('primary'),secondary:t('secondary'),primary_ps4:t('primaryPs4')})[k]||t('primary');
function pinnedRail(){const list=featured();if(!list.length)return '';const cards=list.map(featuredCard).join('');return `<section class="featured-section"><div class="rh"><h2>${t('featured')}</h2><span class="live-dot">${t('featuredHint')}</span></div><div class="marquee" id="featuredMarquee" aria-label="${t('featured')}"><div class="marquee-track"><div class="marquee-group">${cards}</div><div class="marquee-group" aria-hidden="true">${cards}</div></div></div><button class="featured-hide" data-hide-featured>${t('hideFeatured')}</button></section>`;}
const row=(title,arr,g)=>arr.length?`<section><div class="rh"><h2>${esc(title)}</h2>${g?`<button data-see="${esc(g)}">${t('seeAll')}</button>`:''}</div><div class="rail">${prioritize(arr).map(cardH).join('')}</div></section>`:'';
function body(){
  if(window.LOADFAIL)return `<p class="empty">${t('loadFail')}</p>`;
  if(act())return grid(list());
  const pop=[...POSTS].filter(p=>views(p)>0).sort((a,b)=>views(b)-views(a)).slice(0,10);
  let h=notificationPrompt()+pinnedRail()+row(t('recent'),[...POSTS].sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,10))+row(t('allRow'),prioritize(POSTS).slice(0,12),'*');genres().forEach(g=>{h+=row(g,prioritize(POSTS.filter(p=>p.genres.includes(g))),g)});
  return h||`<p class="empty">${t('noPosts')}</p>`}
const chip=(a,v,l,on)=>`<button data-${a}="${esc(v)}" class="${on?'on':''}">${esc(l)}</button>`;
const segH=()=>[['',t('all')],['PS4','PS4'],['PS5','PS5']].map(([v,l])=>chip('plat',v,l,F.plat===v)).join('');
const gChips=()=>genres().map(g=>chip('g',g,g,F.g===g)).join('');
const sfH=()=>`<b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${gChips()}</div>`;
function refresh(){$('#res').innerHTML=body();const s=$('.seg');if(s)s.innerHTML=segH();const p=$('#sf');if(p)p.innerHTML=sfH();startMarquee()}
function filterSheet(){open(`<h2>${t('filter')}</h2><b>${t('sort')}</b><div class="chips">${chip('f','sort:popular',t('popular'),F.sort==='popular')}${chip('f','sort:newest',t('newest'),F.sort==='newest')}${chip('f','sort:oldest',t('oldest'),F.sort==='oldest')}</div>
  <b>${t('type')}</b><div class="chips">${chip('f','mode:rent',t('rent'),F.mode==='rent')}${chip('f','mode:sale',t('sale'),F.mode==='sale')}</div><b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${gChips()}</div>
  <div style="display:flex;gap:8px"><button class="btn red" style="flex:1" data-close>${t('apply')}</button><button class="btn" data-act="reset">${t('reset')}</button></div>`)}

function notificationPrompt(){return notificationPromptHTML()}
function startMarquee(){const el=$('#featuredMarquee');if(!el)return;const track=el.querySelector('.marquee-track'),group=el.querySelector('.marquee-group');if(!track||!group)return;const set=()=>{const w=group.getBoundingClientRect().width;if(w>0){let count=track.querySelectorAll('.marquee-group').length;while(track.scrollWidth<el.clientWidth+w&&count<20){const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');track.appendChild(clone);count++}track.style.setProperty('--marquee-distance',w+'px');track.style.setProperty('--marquee-duration',Math.max(18,w/38)+'s')}};set();if(window.ResizeObserver){if(window._marqueeRO)window._marqueeRO.disconnect();window._marqueeRO=new ResizeObserver(set);window._marqueeRO.observe(group);window._marqueeRO.observe(el)}el.addEventListener('pointerdown',()=>el.classList.add('paused'),{passive:true});['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,()=>el.classList.remove('paused'),{passive:true}));}
function view(){chrome();const A=$('#app'),r=S.route;
  if(r==='home'){A.innerHTML=`<div class="search">${IC.search}<input id="q" value="${esc(F.q)}" placeholder="${t('search')}" autocomplete="off"><button class="sfb" data-act="sf" aria-label="${t('filter')}">${IC.filter}</button></div><div class="sf" id="sf" ${F.sf?'':'hidden'}>${sfH()}</div>
    <div class="tools"><div class="seg">${segH()}</div><button class="btn ic" data-act="filter" aria-label="${t('filter')}">${IC.filter}</button><button class="btn ic" data-act="help" aria-label="${t('help')}">${IC.help}</button></div><div id="res">${body()}</div>`;startMarquee();
    const q=$('#q');q.oninput=e=>{F.q=e.target.value;refresh()};q.onfocus=()=>{F.sf=true;$('#sf').hidden=false}}
  else if(r==='fav')A.innerHTML=`<h2>${t('fav')}</h2>`+(S.fav.length?grid(POSTS.filter(p=>S.fav.includes(p.id))):`<p class="empty">${t('wishlist')}</p>`);
  else if(r==='cart'){const tot=S.cart.reduce((s,c)=>s+c.price,0);
    A.innerHTML=`<h2>${t('cart')}</h2>`+(S.cart.length?S.cart.map((c,i)=>`<div class="line"><span>${esc(c.title)}<br><small class="p">${t(c.kind==='primary_ps4'?'primaryPs4':c.kind)} · ${t(c.type==='rent'?'rentBtn':'buyBtn')}</small></span><span>${price(c.price)} <button class="btn ic" data-rm="${i}">${IC.x}</button></span></div>`).join('')+`<div class="line"><b>${t('total')}</b><b>${price(tot)}</b></div><button class="btn red wa" data-act="checkout">${IC.wa}${t('order')}</button><button class="btn wa" data-act="clear">${t('clear')}</button>`:`<p class="empty">${t('cartEmpty')}</p>`)
    +`<h2 style="margin-top:20px">${t('orders')}</h2>`+(S.orders.length?S.orders.map(o=>`<div class="line"><span>${esc(o.date)}<br><small class="p">${esc(o.items)}</small></span><span>${price(o.total)}</span></div>`).join(''):`<p class="empty">${t('noOrders')}</p>`)}
  else if(r==='set')A.innerHTML=`<h2>${t('set')}</h2><b style="display:block;margin:12px 0 6px">${t('lang')}</b><div class="chips"><button data-lang="ar" class="${S.lang==='ar'?'on':''}">العربية</button><button data-lang="en" class="${S.lang==='en'?'on':''}">English</button></div>`;
  else if(r==='sup')A.innerHTML=`<h2>${t('sup')}</h2><pre>${t('supText')}</pre><a class="btn red wa" href="${wa('')}" target="_blank" rel="noopener">${IC.wa}${t('chat')}</a>`}
window.onRoute=()=>{if(!$('#sheet').hidden&&!window._rr)return;view()};
document.addEventListener('click',e=>{const d=e.target.closest('[data-plat],[data-g],[data-f],[data-see],[data-act],[data-hide-featured]');
  if(!d){if(!e.target.closest('.search,.sf')&&F.sf&&S.route==='home'){F.sf=false;const s=$('#sf');if(s)s.hidden=true}return}
  const D=d.dataset;
  if('see'in D){if(D.see==='*')F.sort='newest';else F.g=D.see;view();scrollTo(0,0)}
  if('plat'in D){F.plat=D.plat;refresh();if(!$('#sheet').hidden)filterSheet()}
  if('g'in D){F.g=F.g===D.g?'':D.g;refresh();if(!$('#sheet').hidden)filterSheet()}
  if('f'in D){const[k,v]=D.f.split(':');F[k]=F[k]===v?'':v;refresh();filterSheet()}
  if(D.act==='sf'){F.sf=!F.sf;$('#sf').hidden=!F.sf}
  if(D.act==='filter')filterSheet();
  if(D.act==='reset'){Object.assign(F,{plat:'',g:'',sort:'',mode:''});refresh();filterSheet()}
  if(d.hasAttribute('data-hide-featured')){S.hiddenPins=[...new Set([...S.hiddenPins,...featured().map(x=>x.p.id+':'+x.a.kind)])];ls.set('hiddenPins',S.hiddenPins);refresh();toast(t('featuredHidden'))}});
const hashRoute=()=>{const h=location.hash.slice(1);if(h==='offers')Object.assign(F,{q:'',plat:'',g:'',sort:'',mode:'sale'});else if(h==='home'||h==='categories')Object.assign(F,{q:'',plat:'',g:'',sort:'',mode:''});S.route=['fav','cart','set','sup'].includes(h)?h:'home';window._rr=1;view();window._rr=0;if(h==='categories')filterSheet()};
addEventListener('hashchange',hashRoute);
(async()=>{await Promise.all([loadPosts(),loadStats()]);initNotifications();hashRoute()})();
