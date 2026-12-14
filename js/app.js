// الصفحة الرئيسية
window.PAGE='index';
const F={q:'',plat:'',g:'',sort:'',mode:'',sf:false};
const act=()=>F.q||F.plat||F.g||F.sort||F.mode;
function list(){let r=POSTS.filter(p=>(!F.plat||p.platform.includes(F.plat))&&(!F.g||p.genres.includes(F.g))&&p.title.toLowerCase().includes(F.q.toLowerCase())&&(!F.mode||p.accounts.some(a=>a[F.mode])));
  if(F.sort==='oldest')r.sort((a,b)=>a.created-b.created);if(F.sort==='newest')r.sort((a,b)=>b.created-a.created);return F.sort?r:prioritize(r,F.g)}
const cardH=p=>{const r=rating(p),av=p.accounts.some(a=>st(a)==='available')?'available':'reserved';
  return `<a class="card" href="${BASE}games/${esc(p.id)}.html"><div class="im">${main(p)?`<img src="${esc(main(p))}" alt="${esc(p.title)}" loading="lazy">`:`<div class="ph">${esc(p.title)}</div>`}<span class="tag">${esc(plats(p))}</span><span class="ms ${av}">${t(av==='available'?'avail':'reserved')}</span><button class="fav ${S.fav.includes(p.id)?'on':''}" data-fav="${esc(p.id)}" aria-label="fav">${IC.heart}</button></div><div class="meta"><div class="t">${esc(p.title)}</div><div class="p">${t('from')} ${price(minP(p))}</div>${r?`<div class="rt">${IC.star}${r.avg.toFixed(1)}</div>`:''}</div></a>`};
const grid=a=>a.length?`<div class="grid">${a.map(cardH).join('')}</div>`:`<p class="empty">${t('empty')}</p>`;
// التثبيت داخل الصنف فقط: الحساب المثبت يتقدم في قسم الصنف الذي ثُبّت فيه (pinGenres) ولا يتأثر به غيره.
const hasPinned=p=>(p.accounts||[]).some(x=>x.pinned===true);
const pinnedIn=(p,g)=>!!g&&hasPinned(p)&&(!(p.pinGenres&&p.pinGenres.length)||p.pinGenres.includes(g));
const prioritize=(arr,g)=>g?[...arr].sort((x,y)=>Number(pinnedIn(y,g))-Number(pinnedIn(x,g))||((y.created||0)-(x.created||0))):[...arr];
const row=(title,arr,g)=>arr.length?`<section><div class="rh"><h2>${esc(title)}</h2>${g?`<button data-see="${esc(g)}">${t('seeAll')}</button>`:''}</div><div class="rail">${prioritize(arr,g&&g!=='*'?g:null).map(cardH).join('')}</div></section>`:'';
function body(){
  if(window.LOADFAIL)return `<p class="empty">${t('loadFail')}</p>`;
  if(act())return grid(list());
  let h=SL.html()+OFR.homeRow()+row(t('allRow'),POSTS.slice(0,12),'*');genres().forEach(g=>{h+=row(g,POSTS.filter(p=>p.genres.includes(g)),g)});
  return h||`<p class="empty">${t('noPosts')}</p>`}
const chip=(a,v,l,on)=>`<button data-${a}="${esc(v)}" class="${on?'on':''}">${esc(l)}</button>`;
const segH=()=>[['',t('all')],['PS4','PS4'],['PS5','PS5']].map(([v,l])=>chip('plat',v,l,F.plat===v)).join('');
const gChips=()=>genres().map(g=>chip('g',g,g,F.g===g)).join('');
const sfH=()=>`<b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${gChips()}</div>`;
function refresh(){$('#res').innerHTML=body();const s=$('.seg');if(s)s.innerHTML=segH();const p=$('#sf');if(p)p.innerHTML=sfH();SL.init()}
function filterSheet(){open(`<h2>${t('filter')}</h2><b>${t('sort')}</b><div class="chips">${chip('f','sort:newest',t('newest'),F.sort==='newest')}${chip('f','sort:oldest',t('oldest'),F.sort==='oldest')}</div>
  <b>${t('type')}</b><div class="chips">${chip('f','mode:rent',t('rent'),F.mode==='rent')}${chip('f','mode:sale',t('sale'),F.mode==='sale')}</div><b>${t('plat')}</b><div class="chips">${segH()}</div><b>${t('series')}</b><div class="chips">${gChips()}</div>
  <div style="display:flex;gap:8px"><button class="btn red" style="flex:1" data-close>${t('apply')}</button><button class="btn" data-act="reset">${t('reset')}</button></div>`)}

function view(){chrome();const A=$('#app'),r=S.route;
  if(r==='home'){A.innerHTML=`<div class="search">${IC.search}<input id="q" value="${esc(F.q)}" placeholder="${t('search')}" autocomplete="off"><button class="sfb" data-act="sf" aria-label="${t('filter')}">${IC.filter}</button></div><div class="sf" id="sf" ${F.sf?'':'hidden'}>${sfH()}</div>
    <div class="tools"><div class="seg">${segH()}</div><button class="btn ic" data-act="filter" aria-label="${t('filter')}">${IC.filter}</button><button class="btn ic" data-act="help" aria-label="${t('help')}">${IC.help}</button></div><div id="res">${body()}</div>`;SL.init();
    const q=$('#q');q.oninput=e=>{F.q=e.target.value;refresh()};q.onfocus=()=>{F.sf=true;$('#sf').hidden=false}}
  else if(r==='cart'){const tot=S.cart.reduce((s,c)=>s+c.price,0);
    A.innerHTML=`<h2>${t('cart')}</h2>`+(S.cart.length?S.cart.map((c,i)=>`<div class="line"><span>${esc(c.title)}<br><small class="p">${t(c.kind==='primary_ps4'?'primaryPs4':c.kind)} · ${t(c.type==='rent'?'rentBtn':'buyBtn')}</small></span><span>${price(c.price)} <button class="btn ic" data-rm="${i}">${IC.x}</button></span></div>`).join('')+`<div class="line"><b>${t('total')}</b><b>${price(tot)}</b></div><button class="btn red wa" data-act="checkout">${IC.wa}${t('order')}</button><button class="btn wa" data-act="clear">${t('clear')}</button>`:`<p class="empty">${t('cartEmpty')}</p>`)
    +`<h2 style="margin-top:20px">${t('orders')}</h2>`+(S.orders.length?S.orders.map(o=>`<div class="line"><span>${esc(o.date)}<br><small class="p">${esc(o.items)}</small></span><span>${price(o.total)}</span></div>`).join(''):`<p class="empty">${t('noOrders')}</p>`)}
  else if(r==='set')A.innerHTML=`<h2>${t('set')}</h2><b style="display:block;margin:12px 0 6px">${t('lang')}</b><div class="chips"><button data-lang="ar" class="${S.lang==='ar'?'on':''}">العربية</button><button data-lang="en" class="${S.lang==='en'?'on':''}">English</button></div>${NF.settingsHTML()}`;
  else if(r==='me')PR.view(A);
  else if(r==='offers')OFR.view(A);
  else if(r==='sup')A.innerHTML=`<h2>${t('sup')}</h2><pre>${t('supText')}</pre><a class="btn red wa" href="${wa('')}" target="_blank" rel="noopener">${IC.wa}${t('chat')}</a>${GD.html()}`}
window.onRoute=()=>{if(!$('#sheet').hidden&&!window._rr)return;view()};
document.addEventListener('click',e=>{const d=e.target.closest('[data-plat],[data-g],[data-f],[data-see],[data-act]');
  if(!d){if(!e.target.closest('.search,.sf')&&F.sf&&S.route==='home'){F.sf=false;const s=$('#sf');if(s)s.hidden=true}return}
  const D=d.dataset;
  if('see'in D){if(D.see==='*')F.sort='newest';else F.g=D.see;view();scrollTo(0,0)}
  if('plat'in D){F.plat=D.plat;refresh();if(!$('#sheet').hidden)filterSheet()}
  if('g'in D){F.g=F.g===D.g?'':D.g;refresh();if(!$('#sheet').hidden)filterSheet()}
  if('f'in D){const[k,v]=D.f.split(':');F[k]=F[k]===v?'':v;refresh();filterSheet()}
  if(D.act==='sf'){F.sf=!F.sf;$('#sf').hidden=!F.sf}
  if(D.act==='filter')filterSheet();
  if(D.act==='reset'){Object.assign(F,{plat:'',g:'',sort:'',mode:''});refresh();filterSheet()}});
const hashRoute=()=>{let h=location.hash.slice(1);
  if(h==='fav'||h==='orders'){if(h==='fav')PR.tab='fav';h='me';history.replaceState(null,'',location.pathname+location.search+'#me')}
  if(h==='home'||h==='categories')Object.assign(F,{q:'',plat:'',g:'',sort:'',mode:''});S.route=['cart','set','sup','me','offers'].includes(h)?h:'home';window._rr=1;view();window._rr=0;if(h==='categories')filterSheet()};
addEventListener('hashchange',hashRoute);
if(typeof PR==='undefined'||typeof RV==='undefined'||typeof AUTH.sheet!=='function'){document.body.insertAdjacentHTML('afterbegin','<div style="position:relative;z-index:99;padding:14px;text-align:center;background:#7a0b10;color:#fff;font:600 14px/1.6 system-ui">ملفات الموقع غير محدّثة بالكامل. ارفع كل ملفات المجلد (js و css و index.html) ثم حدّث الصفحة بقوة (Ctrl+Shift+R) أو امسح بيانات الموقع.</div>')}
(async()=>{await Promise.all([loadPosts(),loadStats(),SL.load(),OFR.load()]);initNotifications();hashRoute();AUTH.init().then(()=>{if(S.route==='me')view()})})();
