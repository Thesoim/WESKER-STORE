// مشترك بين الصفحة الرئيسية وصفحات الألعاب
const $=s=>document.querySelector(s);
const BASE=window.BASE||'';
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const S={lang:ls.get('lang','ar'),fav:ls.get('fav',[]),cart:ls.get('cart',[]),orders:ls.get('orders',[]),route:'home'};
const t=k=>I18N[S.lang][k]||k, L=o=>o[S.lang]||o.ar;
const price=n=>n.toLocaleString('en')+' '+t('iqd');
const save=()=>{ls.set('fav',S.fav);ls.set('cart',S.cart);ls.set('orders',S.orders);ls.set('lang',S.lang)};
const wa=m=>`https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(m)}`;
const minP=g=>Math.min(...g.accounts.map(a=>a.price));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImg=u=>/^https:\/\/[^"'<>\s]+$/.test(u||'')?u:'';
function toast(m){let d=$('#toast');if(!d){d=document.createElement('div');d.id='toast';document.body.appendChild(d)}d.textContent=m;d.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>d.className='',2200)}
const cover=g=>{const i=g.images[0];if(i)return /^(data|http)/.test(i)?i:BASE+i;const h=(g.id*47)%360;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},55%,16%)"/><stop offset="1" stop-color="#0A0A0A"/></linearGradient></defs><rect width="200" height="200" fill="url(#a)"/><rect x="8" y="8" width="184" height="184" fill="none" stroke="#8B0000" stroke-width="2"/><text x="100" y="108" text-anchor="middle" font-family="Oswald,sans-serif" font-size="${g.title.length>14?15:22}" font-weight="700" fill="#fff">${g.title.replace(/&/g,'&amp;')}</text></svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(svg)};
const imgSrc=(g,i)=>/^(data|http)/.test(i)?i:BASE+i;

function chrome(){
  document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  const u=ls.get('user',null);
  $('#top').innerHTML=`<div class="hg"><button class="btn ic" data-go="cart" aria-label="${t('cart')}">${IC.cart}${S.cart.length?`<span class="badge">${S.cart.length}</span>`:''}</button><button class="btn ic ${u?'me':''}" data-act="${u?'account':'login'}" aria-label="${t('login')}">${u&&safeImg(u.picture)?`<img class="av" src="${safeImg(u.picture)}" referrerpolicy="no-referrer" alt="">`:IC.user}</button></div>
  <a class="logo" href="${BASE}index.html"><b>WESKER</b> <i>STORE</i><small>PLAYSTATION RENTAL</small></a>
  <div class="hg e"><button class="btn ic" data-act="menu" aria-label="${t('menu')}">${IC.menu}</button></div>`;
  const items=[['home','home'],['fav','heart'],['rewards','gift'],['set','gear'],['sup','sup']];
  $('#drawer').innerHTML=`<nav>${items.map(([k,i])=>`<button ${k==='rewards'?'data-act="rewards"':`data-go="${k}"`} class="${S.route===k?'on':''}">${IC[i]}${t(k)}</button>`).join('')}<button data-act="help">${IC.help}${t('help')}</button><span class="sp"></span>${u?`<button data-act="account">${IC.user}${esc(u.name)}</button>`:`<button data-act="login">${IC.user}${t('login')}</button>`}</nav>`}
function go(k){$('#drawer').hidden=true;close(true);if(window.PAGE==='index'){S.route=k;location.hash=k==='home'?'':k;window.onRoute&&window.onRoute();scrollTo(0,0)}else location.href=BASE+'index.html#'+k}
function open(html){const s=$('#sheet');s.innerHTML=`<div class="panel"><button class="x" data-close aria-label="${t('close')||'x'}">${IC.x}</button>${html}</div>`;s.hidden=false;document.body.style.overflow='hidden'}
function close(silent){$('#sheet').hidden=true;document.body.style.overflow='';if(!silent&&window.onRoute&&window.PAGE==='index')window.onRoute()}
function addToCart(g,i){const a=g.accounts[i];S.cart.push({title:g.title,kind:a.kind,type:a.mode,price:a.price});save();chrome();toast(g.title+' ✓')}
function orderMsg(g,a){return `WESKER STORE\n${g.title} (${g.plat.join('/')})\n${t(a.kind)} - ${t(a.mode==='rent'?'rentBtn':'buyBtn')}: ${price(a.price)}${a.mode==='rent'?'\n'+t('rentFor')+': '+L(g.rentTime):''}`}
function checkout(){const items=S.cart.map(c=>`${c.title} (${t(c.kind)}, ${t(c.type==='rent'?'rentBtn':'buyBtn')}) - ${price(c.price)}`);const total=S.cart.reduce((s,c)=>s+c.price,0);
  S.orders.unshift({date:new Date().toLocaleString(),items:items.join(' | '),total});S.cart=[];save();window.RW&&RW.add(10);const a=document.createElement('a');a.href=wa('WESKER STORE\n'+items.join('\n')+'\n'+t('total')+': '+price(total));a.target='_blank';a.rel='noopener';a.click()}

document.addEventListener('click',e=>{
  const d=e.target.closest('[data-fav],[data-go],[data-act],[data-add],[data-rm],[data-lang],[data-close],#drawer,#sheet');if(!d)return;const D=d.dataset;
  if(d.id==='drawer'){if(e.target===d)d.hidden=true;return}
  if(d.id==='sheet'){if(e.target===d)close();return}
  if('fav'in D){e.preventDefault();e.stopPropagation();const i=+D.fav;S.fav=S.fav.includes(i)?S.fav.filter(x=>x!==i):[...S.fav,i];save();d.classList.toggle('on');if(S.route==='fav'&&window.onRoute)window.onRoute();return}
  if('go'in D)return go(D.go);
  if('close'in D)return close();
  if('lang'in D){S.lang=D.lang;save();chrome();window.onRoute&&window.onRoute();return}
  if('rm'in D){S.cart.splice(+D.rm,1);save();chrome();window.onRoute&&window.onRoute();return}
  if('add'in D){const[id,i]=D.add.split(':');addToCart(window.GAME||GAMES.find(x=>x.id==id),+i);return}
  const a=D.act;
  if(a==='menu')$('#drawer').hidden=false;
  if(a==='help'){$('#drawer').hidden=true;open(`<h2 style="margin-top:0">${t('help')}</h2><pre>${t('helpText')}</pre>`)}
  if(a==='rewards'){$('#drawer').hidden=true;RW.show()}
  if(a==='login'||a==='account'){$('#drawer').hidden=true;AUTH.show()}
  if(a==='clear'){S.cart=[];save();chrome();window.onRoute&&window.onRoute()}
  if(a==='checkout'){checkout();chrome();window.onRoute&&window.onRoute()}
});
let last=0;addEventListener('scroll',()=>{const y=scrollY;$('#top').classList.toggle('hide',y>last&&y>80);last=y},{passive:true});
