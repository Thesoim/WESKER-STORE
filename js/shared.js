// مشترك بين الرئيسية وصفحات المنشورات
const $=s=>document.querySelector(s);
const BASE=window.BASE||'';
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const S={lang:ls.get('lang','ar'),fav:ls.get('fav',[]),cart:ls.get('cart',[]),orders:ls.get('orders',[]),route:'home',hiddenPins:(Array.isArray(ls.get('hiddenPins',[]))?ls.get('hiddenPins',[]):[])};
const t=k=>(I18N[S.lang]||I18N.ar)[k]||k;
const price=n=>Number(n).toLocaleString('en')+' '+t('iqd');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImg=u=>/^https:\/\/[^"'<>\s]+$/.test(u||'')?u:'';
const save=()=>{ls.set('fav',S.fav);ls.set('cart',S.cart);ls.set('orders',S.orders);ls.set('lang',S.lang)};
const wa=m=>`https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(m)}`;
function toast(m){let d=$('#toast');if(!d){d=document.createElement('div');d.id='toast';document.body.appendChild(d)}d.textContent=m;d.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>d.className='',2200)}
/* ---- data ---- */
let POSTS=[],ST={views:{},ratings:{}};
async function loadPosts(){try{const r=await fetch(BASE+'data/posts.json?t='+Date.now());const j=await r.json();POSTS=(j.posts||[]).sort((a,b)=>b.created-a.created)}catch{POSTS=[];window.LOADFAIL=1}}
async function loadStats(){if(CONFIG.API_URL){try{ST=await (await fetch(CONFIG.API_URL+'/stats')).json()}catch{}}
  else ST={views:ls.get('views',{}),ratings:Object.fromEntries(Object.entries(ls.get('ratings',{})).map(([k,v])=>[k,{avg:v,n:1}]))}}
const views=p=>(ST.views||{})[p.id]||0;
const rating=p=>(ST.ratings||{})[p.id]||null;
const imgSrc=u=>/^(data|https?:)/.test(u)?u:BASE+u;
const main=p=>p.images&&p.images[0]?imgSrc(p.images[0]):'';
const offers=a=>[a.rent&&['rent',a.rent],a.sale&&['sale',a.sale]].filter(Boolean);
const st=a=>a.status==='reserved'&&(!a.until||a.autoRelease===false||a.until>Date.now())?'reserved':'available';
const minP=p=>{const v=p.accounts.flatMap(a=>offers(a).map(o=>o[1]));return v.length?Math.min(...v):0};
const plats=p=>(p.platform||[]).join('/');
const genres=()=>[...new Set(POSTS.flatMap(p=>p.genres||[]))];
const find=id=>POSTS.find(p=>p.id===id);
/* ---- cart ---- */
function addToCart(p,i,ty){const a=p.accounts[i];S.cart.push({title:p.title,kind:a.kind,type:ty,price:a[ty]});save();chrome();toast(p.title+' ✓')}
function orderMsg(p,a,ty){return `WESKER STORE\n${p.title} (${plats(p)})\n${t(a.kind==='primary_ps4'?'primaryPs4':a.kind)} - ${t(ty==='rent'?'rentBtn':'buyBtn')}: ${price(a[ty])}${ty==='rent'&&p.rentTime?'\n'+t('rentTime')+': '+p.rentTime:''}\n${location.href.split('#')[0]}`}
function checkout(){const items=S.cart.map(c=>`${c.title} (${t(c.kind==='primary_ps4'?'primaryPs4':c.kind)}, ${t(c.type==='rent'?'rentBtn':'buyBtn')}) - ${price(c.price)}`);const total=S.cart.reduce((s,c)=>s+c.price,0);
  S.orders.unshift({date:new Date().toLocaleString(),items:items.join(' | '),total});S.cart=[];save();const a=document.createElement('a');a.href=wa('WESKER STORE\n'+items.join('\n')+'\n'+t('total')+': '+price(total));a.target='_blank';a.rel='noopener';a.click()}
/* ---- chrome ---- */
function chrome(){
  document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  const u=ls.get('user',null);
  $('#top').innerHTML=`<div class="hg"><button class="btn ic" data-go="cart" aria-label="${t('cart')}">${IC.cart}${S.cart.length?`<span class="badge">${S.cart.length}</span>`:''}</button><button class="btn ic ${u?'me':''}" data-act="${u?'account':'login'}" aria-label="${t('login')}">${u&&safeImg(u.picture)?`<img class="av" src="${safeImg(u.picture)}" referrerpolicy="no-referrer" alt="">`:u?`<span class="av">${esc((u.name||'?')[0])}</span>`:IC.user}</button></div>
  <a class="logo" href="${BASE}index.html" aria-label="WESKER STORE"><img src="${BASE}images/logo.png" alt="WESKER STORE" width="720" height="182" decoding="async"></a>
  <div class="hg e"><button class="btn ic" data-act="menu" aria-label="${t('menu')}">${IC.menu}</button></div>`;
  const items=[['home','home'],['fav','heart'],['set','gear'],['sup','sup']];
  $('#drawer').innerHTML=`<nav>${items.map(([k,i])=>`<button data-go="${k}" class="${S.route===k?'on':''}">${IC[i]}${t(k)}</button>`).join('')}<button data-act="help">${IC.help}${t('help')}</button><span class="sp"></span>${u?`<button data-act="account">${IC.user}${esc(u.name)}</button>`:`<button data-act="login">${IC.user}${t('login')}</button>`}</nav>`;
  let nav=$('#bottomNav');if(!nav){nav=document.createElement('nav');nav.id='bottomNav';nav.className='bottom-nav';document.body.appendChild(nav)}
  const rt=S.route==='sup'?'sup':S.route==='orders'?'orders':S.route==='offers'?'offers':'home',nb=(typeof OR!=='undefined'&&OR.needs)?OR.needs():0;
  nav.innerHTML=`<button data-go="offers" class="${rt==='offers'?'on':''}">${IC.gift}<span>${t('offersNav')}</span></button><button data-go="sup" class="${rt==='sup'?'on':''}">${IC.sup}<span>${t('sup')}</span></button><button data-go="home" class="${rt==='home'?'on':''}">${IC.home}<span>${t('home')}</span></button><button data-go="orders" class="${rt==='orders'?'on':''}">${IC.orders}${nb?`<i class="nb">${nb}</i>`:''}<span>${t('myOrders')}</span></button>`}
function go(k){$('#drawer').hidden=true;close(true);if(window.PAGE==='index'){S.route=k;location.hash=k==='home'?'':k;window.onRoute&&window.onRoute();scrollTo(0,0)}else location.href=BASE+'index.html#'+k}
function open(html){const s=$('#sheet');s.innerHTML=`<div class="panel"><button class="x" data-close aria-label="close">${IC.x}</button>${html}</div>`;s.hidden=false;document.body.style.overflow='hidden'}
function close(silent){document.querySelectorAll('#sheet video').forEach(v=>v.pause());$('#sheet').hidden=true;document.body.style.overflow='';if(!silent&&window.onRoute&&window.PAGE==='index')window.onRoute()}
document.addEventListener('click',e=>{
  const d=e.target.closest('[data-fav],[data-go],[data-act],[data-add],[data-rm],[data-lang],[data-close],[data-bnav],#drawer,#sheet');if(!d)return;const D=d.dataset;
  if(d.id==='drawer'){if(e.target===d)d.hidden=true;return}
  if(d.id==='sheet'){if(e.target===d)close();return}
  if('fav'in D){e.preventDefault();e.stopPropagation();S.fav=S.fav.includes(D.fav)?S.fav.filter(x=>x!==D.fav):[...S.fav,D.fav];save();d.classList.toggle('on');if(S.route==='fav'&&window.onRoute)window.onRoute();return}
  if('go'in D){if(D.go==='home'&&window.PAGE==='index'){F.mode='';F.q='';F.plat='';F.g='';F.sort='';}return go(D.go)}
  if(D.bnav==='offers'){if(window.PAGE==='index'){Object.assign(F,{q:'',plat:'',g:'',sort:'',mode:'sale'});S.route='home';location.hash='offers';view();scrollTo(0,0)}else location.href=BASE+'index.html#offers';return}
  if(D.bnav==='categories'){if(window.PAGE==='index'){filterSheet()}else location.href=BASE+'index.html#categories';return}
  if('close'in D)return close();
  if('lang'in D){S.lang=D.lang;save();chrome();window.onRoute&&window.onRoute();return}
  if('rm'in D){S.cart.splice(+D.rm,1);save();chrome();window.onRoute&&window.onRoute();return}
  if('add'in D){const[id,i,ty]=D.add.split(':');const p=find(id);if(p)addToCart(p,+i,ty);return}
  const a=D.act;
  if(a==='menu')$('#drawer').hidden=false;
  if(a==='help'){$('#drawer').hidden=true;open(`<h2>${t('help')}</h2><div class="how"><b>${t('howTitle')}</b><ol>${I18N[S.lang].steps.map(s=>`<li>${s}</li>`).join('')}</ol><small>${t('mohNote')}</small><a class="btn" href="https://www.mohmal.com/" target="_blank" rel="noopener">${IC.mail}${t('openMohmal')}</a></div>`)}
  if(a==='login'||a==='account'){$('#drawer').hidden=true;AUTH.show()}
  if(a==='clear'){S.cart=[];save();chrome();window.onRoute&&window.onRoute()}
  if(a==='checkout'){checkout();chrome();window.onRoute&&window.onRoute()}
});
let last=0;addEventListener('scroll',()=>{const y=scrollY;$('#top').classList.toggle('hide',y>last&&y>80);last=y},{passive:true});

/* ---- حجوزات على الحسابات (طبقة من الخادم فوق posts.json) ---- */
let HOLDS={},SKEW=0;
async function loadHolds(){if(CONFIG.API_URL){try{const r=await fetch(CONFIG.API_URL.replace(/\/$/,'')+'/holds');if(r.ok){const j=await r.json();HOLDS=j.holds||{};SKEW=j.now-Date.now()}}catch(e){}}applyHolds()}
function applyHolds(){POSTS.forEach(p=>(p.accounts||[]).forEach(a=>{if(!a.__o)a.__o={status:a.status,until:a.until,autoRelease:a.autoRelease,hold:a.hold};const o=a.__o;a.status=o.status;a.until=o.until;a.autoRelease=o.autoRelease;a.hold=o.hold;
  const h=HOLDS[p.id+':'+a.kind];if(h){a.status='reserved';a.hold=h.s;if(h.s==='active'){a.until=h.until-SKEW;a.autoRelease=true}else a.until=null}}))}
const dayTxt=n=>S.lang==='ar'?(n===1?'يوم واحد':n===2?'يومان':n<=10?n+' أيام':n+' يوماً'):n+(n===1?' day':' days');
const hourTxt=n=>S.lang==='ar'?(n===1?'ساعة واحدة':n===2?'ساعتان':n<=10?n+' ساعات':n+' ساعة'):n+(n===1?' hour':' hours');
