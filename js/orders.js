// طلباتي + حجز الإيجار + تفعيل الكود. يعمل مع الخادم (CONFIG.API_URL) ويتطلب تسجيل الدخول.
// التدفق: طلب حجز (أو حجز يدوي من الأدمن) -> الأدمن يحدد المدة ويولّد كوداً + رابطاً -> الشخص يفتح الرابط/يدخل الكود
// -> يراجع التفاصيل (الصورة والاسم والمدة) -> «متابعة» -> يبدأ الإيجار والعد التنازلي.
const OR={
  list:[],skew:0,poll:null,pvCode:null,
  api:()=>(CONFIG.API_URL||'').replace(/\/$/,''),
  user:()=>ls.get('user',null),
  H(){const u=OR.user();return {'Content-Type':'application/json',Authorization:'Bearer '+(u&&u.token)}},
  now:()=>Date.now()+OR.skew,
  disp(o){return o.status==='active'&&o.endsAt<=OR.now()?'ended':o.status},
  needs(){return OR.list.filter(o=>OR.disp(o)==='confirmed').length},
  loc:()=>S.lang==='ar'?'ar-IQ':'en-GB',
  fmt:ms=>new Date(ms).toLocaleString(OR.loc(),{dateStyle:'medium',timeStyle:'short'}),
  kind:o=>t(o.kind==='primary_ps4'?'primaryPs4':o.kind),
  async load(){if(!OR.api()||!OR.user()){OR.list=[];return false}
    try{const r=await fetch(OR.api()+'/orders',{headers:OR.H()});if(!r.ok)return false;const j=await r.json();OR.skew=j.now-Date.now();
      const prev=new Map(OR.list.map(o=>[o.id,OR.disp(o)]));OR.list=j.orders;
      OR.list.forEach(o=>{if(prev.get(o.id)==='active'&&OR.disp(o)==='ended')OR.endedNotice(o)});
      if(typeof chrome==='function')chrome();return true}catch(e){return false}},
  endedNotice(o){toast(t('rentEnded')+': '+o.title);if(NF.enabled()&&!NF.pushActive)NF.show(t('rentEnded'),o.title,new URL(BASE+'index.html#orders',location.href).href,'order-'+o.id)},
  stLabel:s=>t({pending:'stPending',confirmed:'stConfirmed',active:'stActive',ended:'stEnded',cancelled:'stCancelled',expired:'stExpired'}[s]||'stPending'),
  durTxt(ms){const d=Math.floor(ms/864e5),h=Math.round(ms%864e5/36e5);return [d?dayTxt(d):'',h?hourTxt(h):''].filter(Boolean).join(S.lang==='ar'?' و':' ')},
  tiles(end){const s=Math.max(0,Math.floor((end-OR.now())/1e3)),u={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60},p=n=>String(n).padStart(2,'0');
    return [['d','days'],['h','hours'],['m','mins'],['s','secs']].map(([k,l])=>`<div class="tile"><b data-u="${k}">${p(u[k])}</b><small>${t(l)}</small></div>`).join('')},
  head(o,big){return `<div class="oh"><span class="oim ${big?'big':''}">${o.image?`<img src="${esc(imgSrc(o.image))}" alt="" loading="lazy">`:''}</span><div class="om"><b>${esc(o.title)}</b><small>${OR.kind(o)} · ${esc(o.plat)}</small><span class="op">${price(o.price)}</span></div></div>`},
  cardH(o){const s=OR.disp(o);let body='',badge=`<span class="ob ${s}">${OR.stLabel(s)}</span>`;
    if(s==='pending')body=`<p class="ohelp">${t('pendingHelp')}${o.rentTime?` <b>${t('rentTime')}: ${esc(o.rentTime)}</b>`:''}</p><div class="orow"><a class="btn red" target="_blank" rel="noopener" href="${wa(OR.waMsg(o))}">${IC.wa}${t('resvWa')}</a><button class="btn" data-ocancel="${o.id}">${t('cancelOrder')}</button></div>`;
    else if(s==='confirmed')body=`<p class="ohelp">${t('confirmedHelp')}${o.durationMs?` <b>${t('rentDur')}: ${OR.durTxt(o.durationMs)}</b>`:''}</p><p class="ohelp mut">${t('timerStarts')}</p><div class="orow"><button class="btn red" data-focuscode>${t('enterCodeBtn')}</button><button class="btn" data-ocancel="${o.id}">${t('cancelOrder')}</button></div>`;
    else if(s==='active')body=`<p class="ohelp">${t('remaining')}</p><div class="tiles" data-end="${o.endsAt}">${OR.tiles(o.endsAt)}</div><div class="oend">${t('resvEndAt')}: <b>${OR.fmt(o.endsAt)}</b></div><p class="ohelp mut" style="margin-top:8px">${t('rentDur')}: ${OR.durTxt(o.durationMs)}</p>`;
    else body=`<p class="ohelp mut">${s==='ended'?t('endedHelp')+' '+OR.fmt(o.endsAt||o.endedAt):OR.fmt(o.endedAt||o.created)}${o.durationMs?' · '+t('rentDur')+': '+OR.durTxt(o.durationMs):''}</p>`;
    return `<article class="oc s-${s}" data-id="${o.id}" data-s="${s}">${OR.head(o)}<div style="margin-top:8px">${badge}</div>${body}<div class="ofoot"><span>${t('orderNo')}: <b dir="ltr">${esc(o.id)}</b></span><span>${new Date(o.created).toLocaleDateString(OR.loc())}</span></div></article>`},
  waMsg(o){const u=OR.user();return `WESKER STORE\n${t('resvTitle')} ${o.id}\n${o.title} (${o.plat})\n${OR.kind(o)} - ${t('rentL')}: ${price(o.price)}${o.rentTime?'\n'+t('rentTime')+': '+o.rentTime:''}\n${t('accName')}: ${u?u.name+' ('+u.id+')':''}`},
  takeCode(){try{return sessionStorage.getItem('wk-code')}catch(e){return null}},
  dropCode(){try{sessionStorage.removeItem('wk-code')}catch(e){}},
  codeBox(){return `<div class="cbox"><b>${t('haveCode')}</b><p class="ohelp mut">${t('haveCodeHelp')}</p><div class="code-row"><input class="code-in" id="rcode" maxlength="12" placeholder="XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn red" id="rbtn">${t('check')}</button></div></div>`},
  local(){return OR.user()&&S.orders.length?`<h2 style="margin-top:22px">${t('orders')}</h2>`+S.orders.map(o=>`<div class="line"><span>${esc(o.date)}<br><small class="p">${esc(o.items)}</small></span><span>${price(o.total)}</span></div>`).join(''):''},
  async view(A){
    const code=OR.takeCode();
    if(!OR.api()){A.innerHTML=`<h2>${t('myOrders')}</h2><p class="empty">${t('ordersNeedApi')}</p>`;return}
    if(!OR.user()){A.innerHTML=`<h2>${t('myOrders')}</h2><div class="lock">${IC.lock}<p>${code?t('loginForCode'):t('loginFirst')}</p><button class="btn red" data-act="login">${IC.user}${t('login')}</button></div>`;return}
    A.innerHTML=`<h2>${t('myOrders')}</h2>${OR.codeBox()}<div id="pv"></div><div id="ol"><p class="empty"><span class="spinner"></span></p></div>${OR.local()}`;
    await OR.load();OR.paint();OR.startPoll();
    if(code){OR.dropCode();const i=$('#rcode');if(i)i.value=code;OR.lookup(code)}},
  paint(){const box=$('#ol');if(!box)return;
    if(!OR.list.length){box.innerHTML=`<p class="empty">${t('noOrdersYet')}</p>`;return}
    const have=new Map([...box.querySelectorAll('.oc')].map(e=>[e.dataset.id,e]));
    if(!have.size||box.querySelector('.empty'))box.innerHTML='';
    OR.list.forEach((o,i)=>{const s=OR.disp(o),el=have.get(o.id);
      if(!el){const d=document.createElement('div');d.innerHTML=OR.cardH(o);box.insertBefore(d.firstElementChild,box.children[i]||null)}
      else if(el.dataset.s!==s){const d=document.createElement('div');d.innerHTML=OR.cardH(o);el.replaceWith(d.firstElementChild)}});
    const ids=new Set(OR.list.map(o=>o.id));box.querySelectorAll('.oc').forEach(e=>{if(!ids.has(e.dataset.id))e.remove()})},
  startPoll(){clearInterval(OR.poll);OR.poll=setInterval(async()=>{if(S.route!=='orders'||!$('#ol')){clearInterval(OR.poll);return}if(document.hidden)return;await OR.load();OR.paint()},15000)},
  // 1) تحقق من الكود وأظهر تفاصيل الحساب (دون بدء العد)
  async lookup(raw){const code=String(raw||'').trim(),pv=$('#pv');if(!pv)return;
    if(code.replace(/[^A-Za-z0-9]/g,'').length!==8)return toast(t('codeBad'));
    pv.innerHTML=`<p class="empty"><span class="spinner"></span></p>`;
    try{const r=await fetch(OR.api()+'/orders/lookup?code='+encodeURIComponent(code),{headers:OR.H()});const j=await r.json().catch(()=>({}));
      if(!r.ok){pv.innerHTML='';toast({bad:t('codeWrong'),used:t('codeUsed'),locked:t('codeLocked'),expired:t('codeExpired')}[j.error]||t('gFail'));return}
      OR.pvCode=code;pv.innerHTML=OR.previewH(j.order);pv.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){pv.innerHTML='';toast(t('gFail'))}},
  previewH(o){return `<div class="oc pvc"><div class="pvh">${t('pvTitle')}</div>${OR.head(o,true)}<div class="pvd"><div><small>${t('rentDur')}</small><b>${OR.durTxt(o.durationMs)}</b></div><div><small>${t('pvStart')}</small><b>${t('pvOnContinue')}</b></div></div><p class="ohelp mut">${t('pvNote')}</p><div class="orow"><button class="btn red" id="pvgo">${t('goOn')}</button><button class="btn" id="pvno">${t('cancelBtn')}</button></div></div>`},
  // 2) متابعة: يبدأ الإيجار والعد التنازلي
  async redeem(btn){const code=OR.pvCode;if(!code)return;btn.disabled=true;
    try{const r=await fetch(OR.api()+'/orders/redeem',{method:'POST',headers:OR.H(),body:JSON.stringify({code})});const j=await r.json().catch(()=>({}));
      if(!r.ok){toast({bad:t('codeWrong'),used:t('codeUsed'),locked:t('codeLocked'),expired:t('codeExpired')}[j.error]||t('gFail'));btn.disabled=false;return}
      OR.skew=j.now-Date.now();OR.pvCode=null;const pv=$('#pv');if(pv)pv.innerHTML='';const i=$('#rcode');if(i)i.value='';
      await OR.load();OR.paint();if(typeof loadHolds==='function')loadHolds();toast(t('rentStarted'));
      const el=$(`#ol [data-id="${j.order.id}"]`);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){toast(t('gFail'));btn.disabled=false}},
  async cancel(id){if(!confirm(t('cancelAsk')))return;try{const r=await fetch(OR.api()+'/orders/'+id+'/cancel',{method:'POST',headers:OR.H(),body:'{}'});if(!r.ok)throw 0;await OR.load();OR.paint();toast(t('cancelled'))}catch(e){toast(t('gFail'))}},
  async reserve(p,i){const a=p.accounts[i],u=OR.user();if(!u){toast(t('loginFirst'));AUTH.login();return}
    try{const r=await fetch(OR.api()+'/orders',{method:'POST',headers:OR.H(),body:JSON.stringify({postId:p.id,kind:a.kind,title:p.title,plat:plats(p),price:a.rent,image:(p.images||[])[0]||'',rentTime:p.rentTime||''})});const j=await r.json().catch(()=>({}));
      if(!r.ok){toast(t({taken:'resvTaken',limit:'resvLimit',slow:'resvSlow',notfound:'resvGone',auth:'loginFirst'}[j.error]||'gFail'));if(j.error==='taken'){await loadHolds();if(typeof rerenderAcc==='function')rerenderAcc()}return}
      await OR.load();await loadHolds();if(typeof rerenderAcc==='function')rerenderAcc();OR.success(j.order)}catch(e){toast(t('gFail'))}},
  success(o){open(`<h2>${t('resvDone')}</h2><div class="rows"><div><b>${t('orderNo')}:</b> <span dir="ltr">${esc(o.id)}</span></div><div><b>${esc(o.title)}</b> · ${esc(o.plat)}</div></div><p class="ohelp">${t('resvSteps')}</p><a class="btn red wa" target="_blank" rel="noopener" href="${wa(OR.waMsg(o))}">${IC.wa}${t('resvWa')}</a><button class="btn wa" data-go="orders">${IC.orders}${t('myOrders')}</button>`)}
};
document.addEventListener('click',e=>{const a=e.target.closest('#rbtn,#pvgo,#pvno,[data-focuscode],[data-ocancel],[data-resv]');if(!a)return;
  if(a.id==='rbtn'){const i=$('#rcode');OR.lookup(i&&i.value)}
  else if(a.id==='pvgo')OR.redeem(a);
  else if(a.id==='pvno'){OR.pvCode=null;const pv=$('#pv');if(pv)pv.innerHTML=''}
  else if('focuscode'in a.dataset){const i=$('#rcode');if(i){i.scrollIntoView({block:'center',behavior:'smooth'});i.focus()}}
  else if(a.dataset.ocancel)OR.cancel(a.dataset.ocancel);
  else{const [id,i]=a.dataset.resv.split(':'),p=find(id);if(p)OR.reserve(p,+i)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rcode'){const b=$('#rbtn');if(b)b.click()}});
// عدّ تنازلي حي + تحويل الحالة تلقائياً عند الانتهاء
setInterval(()=>{let ended=false;document.querySelectorAll('.oc .tiles[data-end]').forEach(el=>{const l=+el.dataset.end-OR.now();if(l<=0){ended=true;return}const s=Math.floor(l/1e3),u={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};el.querySelectorAll('[data-u]').forEach(b=>b.textContent=String(u[b.dataset.u]).padStart(2,'0'))});
  if(ended){OR.paint();OR.list.forEach(o=>{if(o.status==='active'&&o.endsAt<=OR.now()&&!o._n){o._n=1;OR.endedNotice(o)}});OR.load().then(()=>OR.paint())}},1000);
window.addEventListener('load',()=>{if(CONFIG.API_URL&&OR.user())OR.load()});
