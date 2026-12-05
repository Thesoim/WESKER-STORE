// الصفحة الرئيسية
window.PAGE='index';
const F={q:'',plat:'',g:'',sort:'',mode:'',sf:false};
function list(){let r=GAMES.filter(g=>(!F.plat||g.plat.includes(F.plat))&&(!F.g||g.tags.includes(F.g))&&g.title.toLowerCase().includes(F.q.toLowerCase()));
  if(F.mode)r=r.filter(g=>g.accounts.some(a=>a.mode===F.mode));
  if(F.sort==='best')r.sort((a,b)=>b.sold-a.sold);if(F.sort==='newest')r.sort((a,b)=>b.year-a.year);if(F.sort==='oldest')r.sort((a,b)=>a.year-b.year);return r}
const modes=g=>{const m=new Set(g.accounts.map(a=>a.mode));return [m.has('rent')&&t('modeRent'),m.has('buy')&&t('modeBuy')].filter(Boolean).join(' / ')};
const cardH=g=>`<a class="card" href="${BASE}games/${g.id}.html"><div class="im"><img src="${cover(g)}" alt="${esc(g.title)}" loading="lazy"><span class="tag">${g.plat.join('/')}</span><span class="mb">${modes(g)}</span><button class="fav ${S.fav.includes(g.id)?'on':''}" data-fav="${g.id}" aria-label="fav">${IC.heart}</button></div><div class="meta"><div class="t">${esc(g.title)}</div><div class="p">${t('from')} ${price(minP(g))}</div></div></a>`;
const grid=a=>a.length?`<div class="grid">${a.map(cardH).join('')}</div>`:`<p class="empty">${t('empty')}</p>`;
const chip=(a,v,l,on)=>`<button data-${a}="${v}" class="${on?'on':''}">${l}</button>`;
const genreChips=()=>Object.entries(GENRES).map(([k,v])=>chip('g',k,L(v),F.g===k)).join('');
const segH=()=>[['',t('all')],['PS4','PS4'],['PS5','PS5']].map(([v,l])=>chip('plat',v,l,F.plat===v)).join('');
const sfH=()=>`<b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${genreChips()}</div>`;
function refresh(){$('#res').innerHTML=grid(list());const s=$('.seg');if(s)s.innerHTML=segH();const p=$('#sf');if(p)p.innerHTML=sfH();
  const pop=$('#pop');if(pop)pop.hidden=!!(F.q||F.plat||F.g||F.sort||F.mode)}
function filterSheet(){open(`<h2 style="margin-top:0">${t('filter')}</h2><b>${t('sort')}</b><div class="chips">${chip('f','sort:best',t('best'),F.sort==='best')}${chip('f','sort:newest',t('newest'),F.sort==='newest')}${chip('f','sort:oldest',t('oldest'),F.sort==='oldest')}</div>
  <b>${t('type')}</b><div class="chips">${chip('f','mode:rent',t('rent'),F.mode==='rent')}${chip('f','mode:buy',t('sale'),F.mode==='buy')}</div>
  <b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${genreChips()}</div>
  <div style="display:flex;gap:8px"><button class="btn red" style="flex:1" data-close>${t('apply')}</button><button class="btn" data-act="reset">${t('reset')}</button></div>`)}
function view(){chrome();const A=$('#app'),r=S.route;
  if(r==='home'){const pop=[...GAMES].sort((a,b)=>b.sold-a.sold).slice(0,6);
    A.innerHTML=`<div class="sw"><div class="search">${IC.search}<input id="q" value="${F.q.replace(/"/g,'&quot;')}" placeholder="${t('search')}" autocomplete="off"><button class="sfb" data-act="sf" aria-label="${t('filter')}">${IC.filter}</button></div><div class="sf" id="sf" ${F.sf?'':'hidden'}>${sfH()}</div></div>
    <div class="tools"><div class="seg">${segH()}</div><button class="btn ic" data-act="filter" aria-label="${t('filter')}">${IC.filter}</button><button class="btn ic" data-act="help" aria-label="${t('help')}">${IC.help}</button></div>
    <div id="pop" ${(F.q||F.plat||F.g||F.sort||F.mode)?'hidden':''}><h2>${t('pop')}</h2>${grid(pop)}<h2>${t('all')}</h2></div><div id="res">${grid(list())}</div>`;
    const q=$('#q');q.oninput=e=>{F.q=e.target.value;refresh()};q.onfocus=()=>{F.sf=true;$('#sf').hidden=false}}
  else if(r==='fav')A.innerHTML=`<h2>${t('fav')}</h2>`+(S.fav.length?grid(GAMES.filter(g=>S.fav.includes(g.id))):`<p class="empty">${t('wishlist')}</p>`);
  else if(r==='cart'){const tot=S.cart.reduce((s,c)=>s+c.price,0);
    A.innerHTML=`<h2>${t('cart')}</h2>`+(S.cart.length?S.cart.map((c,i)=>`<div class="line"><span>${c.title}<br><small class="p">${t(c.kind)} · ${t(c.type==='rent'?'rentBtn':'buyBtn')}</small></span><span>${price(c.price)} <button class="btn ic" data-rm="${i}">${IC.x}</button></span></div>`).join('')+`<div class="line"><b>${t('total')}</b><b>${price(tot)}</b></div><button class="btn red wa" data-act="checkout">${IC.wa}${t('order')}</button><button class="btn wa" data-act="clear">${t('clear')}</button>`:`<p class="empty">${t('cartEmpty')}</p>`)
    +`<h2>${t('orders')}</h2>`+(S.orders.length?S.orders.map(o=>`<div class="line"><span>${o.date}<br><small class="p">${o.items}</small></span><span>${price(o.total)}</span></div>`).join(''):`<p class="empty">${t('noOrders')}</p>`)}
  else if(r==='set')A.innerHTML=`<h2>${t('set')}</h2><b>${t('lang')}</b><div class="chips"><button data-lang="ar" class="${S.lang==='ar'?'on':''}">العربية</button><button data-lang="en" class="${S.lang==='en'?'on':''}">English</button></div>`;
  else if(r==='sup')A.innerHTML=`<h2>${t('sup')}</h2><pre>${t('supText')}</pre><a class="btn red wa" href="${wa('')}" target="_blank" rel="noopener">${IC.wa}${t('chat')}</a>`}
window.onRoute=()=>{if(!$('#sheet').hidden&&!window._rr)return;view()};
document.addEventListener('click',e=>{const d=e.target.closest('[data-plat],[data-g],[data-f],[data-act]');
  if(!d){if(!e.target.closest('.sw')&&F.sf&&S.route==='home'){F.sf=false;const s=$('#sf');if(s)s.hidden=true}return}
  const D=d.dataset;
  if('plat'in D){F.plat=D.plat;refresh();const fs=$('#sheet');if(!fs.hidden)filterSheet()}
  if('g'in D){F.g=F.g===D.g?'':D.g;refresh();if(!$('#sheet').hidden)filterSheet()}
  if('f'in D){const[k,v]=D.f.split(':');F[k]=F[k]===v?'':v;refresh();filterSheet()}
  if(D.act==='sf'){F.sf=!F.sf;$('#sf').hidden=!F.sf}
  if(D.act==='filter')filterSheet();
  if(D.act==='reset'){Object.assign(F,{plat:'',g:'',sort:'',mode:''});refresh();filterSheet()}});
const hashRoute=()=>{const h=location.hash.slice(1);S.route=['fav','cart','set','sup'].includes(h)?h:'home';window._rr=1;view();window._rr=0};
addEventListener('hashchange',hashRoute);hashRoute();
