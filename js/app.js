const $=s=>document.querySelector(s);
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const S={lang:ls.get('lang','ar'),fav:ls.get('fav',[]),cart:ls.get('cart',[]),orders:ls.get('orders',[]),q:'',plat:'',f:{sort:'',mode:''},route:'home'};
const t=k=>I18N[S.lang][k]||k, L=o=>o[S.lang]||o.ar;
const price=n=>n.toLocaleString('en')+' '+t('iqd');
const cover=g=>{if(g.images[0])return g.images[0];const h=(g.id*47)%360;const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},55%,16%)"/><stop offset="1" stop-color="#0A0A0A"/></linearGradient></defs><rect width="200" height="200" fill="url(#a)"/><rect x="8" y="8" width="184" height="184" fill="none" stroke="#8B0000" stroke-width="2"/><text x="100" y="108" text-anchor="middle" font-family="Oswald,sans-serif" font-size="${g.title.length>14?15:22}" font-weight="700" fill="#fff">${g.title.replace(/&/g,'&amp;')}</text></svg>`;return 'data:image/svg+xml,'+encodeURIComponent(svg)};
const save=()=>{ls.set('fav',S.fav);ls.set('cart',S.cart);ls.set('orders',S.orders);ls.set('lang',S.lang)};
const minP=g=>Math.min(...g.accounts.map(a=>a.rent||a.buy));
const wa=m=>`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(m)}`;

function list(){
  let r=GAMES.filter(g=>(!S.plat||g.plat.includes(S.plat))&&g.title.toLowerCase().includes(S.q.toLowerCase()));
  if(S.f.mode==='rent')r=r.filter(g=>g.accounts.some(a=>a.rent));
  if(S.f.mode==='sale')r=r.filter(g=>g.accounts.some(a=>a.buy));
  if(S.f.sort==='best')r.sort((a,b)=>b.sold-a.sold);
  if(S.f.sort==='newest')r.sort((a,b)=>b.year-a.year);
  if(S.f.sort==='oldest')r.sort((a,b)=>a.year-b.year);
  return r}
const cardH=g=>`<div class="card" data-open="${g.id}"><img src="${cover(g)}" alt="${g.title}" loading="lazy"><span class="tag">${g.plat.join(' / ')}</span><button class="fav ${S.fav.includes(g.id)?'on':''}" data-fav="${g.id}" aria-label="fav">${IC.heart}</button><div class="meta"><div class="t">${g.title}</div><div class="p">${price(minP(g))}</div></div></div>`;
const grid=a=>a.length?`<div class="grid">${a.map(cardH).join('')}</div>`:`<p class="empty">${t('empty')}</p>`;

function chrome(){
  document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  $('#actions').innerHTML=`<button class="btn ic" data-act="filter" aria-label="${t('filter')}">${IC.filter}</button><button class="btn ic" data-act="help" aria-label="${t('help')}">${IC.help}</button><button class="btn ic" data-go="cart" aria-label="${t('cart')}">${IC.cart}${S.cart.length?`<span class="badge">${S.cart.length}</span>`:''}</button><button class="btn red" data-act="login">${IC.user}${t('login')}</button>`;
  $('#rail').innerHTML=[['home','home'],['fav','heart'],['set','gear'],['sup','sup']].map(([k,i])=>`<button data-go="${k}" class="${S.route===k?'on':''}">${IC[i]}<span>${t(k==='home'?'home':k)}</span></button>`).join('')}

function view(){
  chrome();const A=$('#app');const r=S.route;
  if(r==='home'){
    const pop=[...GAMES].sort((a,b)=>b.sold-a.sold).slice(0,4);const showPop=!S.q&&!S.plat&&!S.f.sort&&!S.f.mode;
    A.innerHTML=`<div class="search">${IC.search}<input id="q" value="${S.q.replace(/"/g,'&quot;')}" placeholder="${t('search')}" autocomplete="off"></div>
    <div class="seg">${[['',t('all')],['PS4','PS4'],['PS5','PS5']].map(([v,l])=>`<button data-plat="${v}" class="${S.plat===v?'on':''}">${l}</button>`).join('')}</div>
    ${showPop?`<h2>${t('pop')}</h2>${grid(pop)}<h2>${t('all')}</h2>`:''}<div id="res">${grid(list())}</div>`;
    const q=$('#q');q.oninput=e=>{S.q=e.target.value;$('#res').innerHTML=grid(list())}}
  if(r==='fav')A.innerHTML=`<h2>${t('fav')}</h2>`+(S.fav.length?grid(GAMES.filter(g=>S.fav.includes(g.id))):`<p class="empty">${t('wishlist')}</p>`);
  if(r==='cart'){
    const tot=S.cart.reduce((s,c)=>s+c.price,0);
    A.innerHTML=`<h2>${t('cart')}</h2>`+(S.cart.length?S.cart.map((c,i)=>`<div class="line"><span>${c.title}<br><small class="p">${t(c.kind)} · ${t(c.type==='rent'?'rentBtn':'buyBtn')}</small></span><span>${price(c.price)} <button class="btn ic" data-rm="${i}">${IC.x}</button></span></div>`).join('')+`<div class="line"><b>${t('total')}</b><b>${price(tot)}</b></div><button class="btn red wa" data-act="checkout">${IC.wa}${t('order')}</button><button class="btn wa" data-act="clear">${t('clear')}</button>`:`<p class="empty">${t('cartEmpty')}</p>`)
    +`<h2>${t('orders')}</h2>`+(S.orders.length?S.orders.map(o=>`<div class="line"><span>${o.date}<br><small class="p">${o.items}</small></span><span>${price(o.total)}</span></div>`).join(''):`<p class="empty">${t('noOrders')}</p>`)}
  if(r==='set')A.innerHTML=`<h2>${t('set')}</h2><div class="line"><span>${t('lang')}</span></div><div class="chips"><button data-lang="ar" class="${S.lang==='ar'?'on':''}">العربية</button><button data-lang="en" class="${S.lang==='en'?'on':''}">English</button></div>`;
  if(r==='sup')A.innerHTML=`<h2>${t('sup')}</h2><pre>${t('supText')}</pre><a class="btn red wa" href="${wa('')}" target="_blank" rel="noopener">${IC.wa}${t('chat')}</a>`}

function open(html){const s=$('#sheet');s.innerHTML=`<div class="panel"><button class="x" data-close aria-label="close">${IC.x}</button>${html}</div>`;s.hidden=false;document.body.style.overflow='hidden'}
function close(){$('#sheet').hidden=true;document.body.style.overflow=''}
function detail(id){
  const g=GAMES.find(x=>x.id==id);const imgs=g.images.length?g.images.slice(0,10):[cover(g)];
  open(`<h2 style="margin-top:0">${g.title}</h2><div class="gal">${imgs.map(i=>`<img src="${i}" alt="">`).join('')}</div>
  <div class="rows"><div><b>${t('genre')}:</b> ${L(g.genre)}</div><div><b>${t('time')}:</b> ${L(g.rentTime)}</div><div><b>${t('lang')}:</b> ${g.arabic?t('ar'):t('noar')}</div><div><b>${g.plat.join(' / ')}</b> · ★ ${g.rating} (${g.sold})</div><div><b>${t('story')}:</b> ${L(g.story)}</div></div>
  <h2>${t('accs')}</h2><div class="acc">${g.accounts.map((a,i)=>`<div><span><b>${t(a.kind)}</b><br><span class="pr">${[a.rent&&t('rentBtn')+' '+price(a.rent),a.buy&&t('buyBtn')+' '+price(a.buy)].filter(Boolean).join(' · ')}</span></span><span class="b">${a.rent?`<button class="btn red" data-add="${g.id}:${i}:rent">${t('rentBtn')}</button>`:''}${a.buy?`<button class="btn" data-add="${g.id}:${i}:buy">${t('buyBtn')}</button>`:''}</span></div>`).join('')}</div>`)}
function filterSheet(){
  const c=(g,v,l)=>`<button data-f="${g}:${v}" class="${S.f[g]===v?'on':''}">${l}</button>`;
  open(`<h2 style="margin-top:0">${t('filter')}</h2><b>${t('sort')}</b><div class="chips">${c('sort','best',t('best'))}${c('sort','newest',t('newest'))}${c('sort','oldest',t('oldest'))}</div><b>${t('type')}</b><div class="chips">${c('mode','rent',t('rent'))}${c('mode','sale',t('sale'))}</div><b>${t('plat')}</b><div class="chips">${['PS4','PS5'].map(p=>`<button data-plat="${p}" class="${S.plat===p?'on':''}">${p}</button>`).join('')}</div><div style="display:flex;gap:8px"><button class="btn red" style="flex:1" data-close>${t('apply')}</button><button class="btn" data-act="reset">${t('reset')}</button></div>`)}

document.addEventListener('click',e=>{
  const d=e.target.closest('[data-fav],[data-open],[data-go],[data-act],[data-plat],[data-add],[data-rm],[data-f],[data-lang],[data-close]');if(!d)return;
  const D=d.dataset;
  if('fav'in D){e.stopPropagation();const i=+D.fav;S.fav=S.fav.includes(i)?S.fav.filter(x=>x!==i):[...S.fav,i];save();d.classList.toggle('on');if(S.route==='fav')view();return}
  if('open'in D)return detail(D.open);
  if('go'in D){close();S.route=D.go;view();scrollTo(0,0);return}
  if('close'in D){close();view();return}
  if('plat'in D){S.plat=S.plat===D.plat&&$('#sheet').hidden===false?'':D.plat;if($('#sheet').hidden)view();else filterSheet();return}
  if('f'in D){const[k,v]=D.f.split(':');S.f[k]=S.f[k]===v?'':v;filterSheet();return}
  if('lang'in D){S.lang=D.lang;save();view();return}
  if('rm'in D){S.cart.splice(+D.rm,1);save();view();return}
  if('add'in D){const[id,i,ty]=D.add.split(':');const g=GAMES.find(x=>x.id==id),a=g.accounts[i];S.cart.push({title:g.title,kind:a.kind,type:ty,price:a[ty]});save();close();chrome();return}
  const a=D.act;
  if(a==='filter')filterSheet();
  if(a==='reset'){S.f={sort:'',mode:''};S.plat='';filterSheet()}
  if(a==='help')open(`<h2 style="margin-top:0">${t('help')}</h2><pre>${t('helpText')}</pre>`);
  if(a==='login')open(`<h2 style="margin-top:0">${t('login')}</h2><pre>${t('loginText')}</pre>`);
  if(a==='clear'){S.cart=[];save();view()}
  if(a==='checkout'){const items=S.cart.map(c=>`${c.title} (${t(c.kind)}, ${t(c.type==='rent'?'rentBtn':'buyBtn')}) - ${price(c.price)}`);const total=S.cart.reduce((s,c)=>s+c.price,0);
    S.orders.unshift({date:new Date().toLocaleString(),items:items.join(' | '),total});S.cart=[];save();window.open(wa('WESKER STORE\n'+items.join('\n')+'\n'+t('total')+': '+price(total)),'_blank');view()}
});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'){close();view()}});
let last=0;addEventListener('scroll',()=>{const y=scrollY;$('#top').classList.toggle('hide',y>last&&y>80);last=y},{passive:true});
view();
