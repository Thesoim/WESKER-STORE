// صفحة منشور مستقلة: games/<id>.html تحمل window.POST_ID وتقرأ data/posts.json
window.PAGE='game';
let PO=null,SEL=-1,lbI=0;
const me=()=>ls.get('user',null);
const hdr=()=>{const u=me();return {'Content-Type':'application/json',Authorization:'Bearer '+(u&&u.token)}};
const CM={
  async list(){if(CONFIG.API_URL){try{const r=await fetch(`${CONFIG.API_URL}/comments/${PO.id}`,{headers:hdr()});return r.ok?await r.json():[]}catch{return []}}return ls.get('cm:'+PO.id,[])},
  async add(text){const u=me();if(CONFIG.API_URL){const r=await fetch(`${CONFIG.API_URL}/comments/${PO.id}`,{method:'POST',headers:hdr(),body:JSON.stringify({text})});if(!r.ok)throw 0;return}
    const a=ls.get('cm:'+PO.id,[]);a.unshift({id:Date.now()+'-'+Math.random().toString(36).slice(2,6),uid:u.id,name:u.name,text,ts:Date.now()});ls.set('cm:'+PO.id,a.slice(0,200))},
  async del(id){const u=me();if(CONFIG.API_URL){const r=await fetch(`${CONFIG.API_URL}/comments/${PO.id}/${encodeURIComponent(id)}`,{method:'DELETE',headers:hdr()});if(!r.ok)throw 0;return}
    ls.set('cm:'+PO.id,ls.get('cm:'+PO.id,[]).filter(c=>!(c.id===id&&c.uid===u.id)))},
  async rate(n){if(CONFIG.API_URL){const r=await fetch(`${CONFIG.API_URL}/rate/${PO.id}`,{method:'POST',headers:hdr(),body:JSON.stringify({stars:n})});if(!r.ok)throw 0;await loadStats()}else{const R=ls.get('ratings',{});R[PO.id]=n;ls.set('ratings',R);await loadStats()}},
  async mine(){if(CONFIG.API_URL){try{const r=await fetch(`${CONFIG.API_URL}/rate/${PO.id}`,{headers:hdr()});return (await r.json()).stars||0}catch{return 0}}return ls.get('ratings',{})[PO.id]||0}
};
const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1e3)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);const p=n=>String(n).padStart(2,'0');return (d?d+(S.lang==='ar'?'ي ':'d '):'')+p(h)+':'+p(m)+':'+p(s%60)};
const kindLabel=k=>t(k==='primary_ps4'?'primaryPs4':k);
const statusH=a=>{const s=st(a);return `<span class="stt ${s}">${t(s==='available'?'avail':'reserved')}</span>`};
const pad2=n=>String(n).padStart(2,'0');
const units=ms=>{const s=Math.max(0,Math.floor(ms/1e3));return {d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}};
const tilesH=until=>{const u=units(until-Date.now());return [['d','days'],['h','hours'],['m','mins'],['s','secs']].map(([k,l])=>`<div class="tile"><b data-u="${k}">${pad2(u[k])}</b><small>${t(l)}</small></div>`).join('')};
const accPlat=a=>a.kind==='primary_ps4'?'PS4':((PO.accounts||[]).some(x=>x.kind==='primary_ps4')&&(PO.platform||[]).includes('PS5')?'PS5':plats(PO));
const ORDK={primary:0,primary_ps4:1,secondary:2};
const sorted=()=>(PO.accounts||[]).map((a,i)=>[a,i]).sort((x,y)=>(ORDK[x[0].kind]??9)-(ORDK[y[0].kind]??9));
const fmtEnd=ms=>new Date(ms).toLocaleString(S.lang==='ar'?'ar-IQ':'en-GB',{dateStyle:'medium',timeStyle:'short'});
const reservedOverview=()=>{const L=sorted().filter(([a])=>st(a)==='reserved');if(!L.length)return '';
  return `<div class="rsv-big" id="rsv">${L.map(([a])=>{const live=a.until&&a.until>Date.now();return `<div class="rsv-card"><div class="rsv-h"><span class="rsv-dot"></span><div><b class="rsv-t">${t('reservedBig')}</b><small>${kindLabel(a.kind)} · ${esc(accPlat(a))}</small></div></div>${live?`<p class="rsv-n">${t('resvEndsIn')}</p><div class="tiles" data-until="${a.until}">${tilesH(a.until)}</div><p class="rsv-e">${t('resvEndAt')}: <b>${fmtEnd(a.until)}</b></p>`:`<p class="rsv-n">${t(a.hold==='pending'?'holdPending':(a.until&&a.autoRelease===false?'resvExpired':'resvNow'))}</p>`}</div>`}).join('')}</div>`};
const rentHl=()=>{const v=String(PO.rentTime||'').trim();return v?`<div class="rent-hl"><span class="rent-ic">${IC.clock}</span><div class="rent-tx"><small>${t('rentTime')}</small><b>${esc(v)}</b></div></div>`:''};
const cleanStory=()=>String(PO.story||'').trim().replace(/^\.$/,'');
const boxH=(a,i)=>`<button class="abox ${i===SEL?'sel':''}" data-acc="${i}"><span class="ak">${kindLabel(a.kind)}<em>${esc(accPlat(a))}</em></span><span class="prices">${offers(a).map(([k,v])=>`<span class="pc"><small>${t(k==='rent'?'rentL':'saleL')}</small><b>${Number(v).toLocaleString('en')}</b></span>`).join('')}</span>${statusH(a)}</button>`;
const boxesH=()=>sorted().map(([a,i])=>boxH(a,i)).join('');
function panelH(){if(SEL<0)return `<p class="hint">${t('tapAcc')}</p>`;const a=PO.accounts[SEL],s=st(a),extra=(PO.images||[]).slice(1);
  return `<div class="ap"><h3>${kindLabel(a.kind)} · ${esc(accPlat(a))}</h3>${statusH(a)}${offers(a).map(([k,v])=>`<div class="of"><span>${t(k==='rent'?'rentL':'saleL')}: ${price(v)}</span>${k==='rent'&&CONFIG.API_URL?`<button class="btn red" ${s==='reserved'?'disabled':''} data-resv="${PO.id}:${SEL}">${IC.clock}${t('resvBtn')}</button>`:`<a class="btn ${k==='rent'?'red':'wh'}" ${s==='reserved'?'disabled':''} target="_blank" rel="noopener" href="${wa(orderMsg(PO,a,k))}">${IC.wa}${t(k==='rent'?'rentBtn':'buyBtn')}</a>`}<button class="btn ic" data-add="${PO.id}:${SEL}:${k}" aria-label="${t('cart')}">${IC.cart}</button></div>`).join('')}
  ${extra.length?`<div class="sec"><b>${t('images')}</b><div class="gl">${extra.map((u,i)=>`<img src="${esc(imgSrc(u))}" data-lb="${i}" alt="" loading="lazy">`).join('')}</div></div>`:''}</div>`}
const stars=(n)=>[1,2,3,4,5].map(i=>`<button data-star="${i}" class="${i<=n?'on':''}" aria-label="${i}">${IC.star}</button>`).join('');
async function renderSocial(){const box=$('#soc');if(!box)return;const u=me(),r=rating(PO);
  const avg=r?`<div class="avg">${IC.star}${r.avg.toFixed(1)} <small>(${r.n} ${t('ratings')})</small></div>`:'';
  if(!u){box.innerHTML=`${avg}<div class="lock">${IC.lock}<p><b>${t('locked')}</b><br>${t('lockedTxt')}</p><button class="btn red" data-act="login">${IC.user}${t('login')}</button></div>`;return}
  const [list,mine]=await Promise.all([CM.list(),CM.mine()]);
  box.innerHTML=`${avg}<b>${t('rate')}</b><div class="stars" id="stars">${stars(mine)}</div>
  <h2 class="sec">${t('comments')} (${list.length})</h2><div class="cf"><textarea id="ct" maxlength="300" rows="2" placeholder="${t('writeComment')}"></textarea><button class="btn red" id="cs">${IC.send}${t('post')}</button></div>
  <div>${list.length?list.map(c=>`<div class="cmt"><span class="av">${esc((c.name||'?')[0])}</span><div class="cb"><div class="ch"><b>${esc(c.name)}</b><small>${new Date(c.ts).toLocaleDateString(S.lang==='ar'?'ar-IQ':'en-GB')}</small>${u.id===c.uid?`<button class="btn ic dl" data-cdel="${esc(c.id)}" aria-label="${t('del')}">${IC.trash}</button>`:''}</div><p>${esc(c.text)}</p></div></div>`).join(''):`<p class="empty" style="padding:20px">${t('noComments')}</p>`}</div>`}
function view(){chrome();
  if(!PO){$('#app').innerHTML=`<p class="empty">${t(window.LOADFAIL?'loadFail':'empty')}</p>`;return}
  document.title=PO.title+' | WESKER STORE';document.documentElement.style.setProperty('--ac',/^#[0-9a-f]{6}$/i.test(PO.color||'')?PO.color:'#c4121a');
  const r=rating(PO);
  $('#app').innerHTML=`<article class="post"><div class="gh"><h1>${esc(PO.title)}</h1><button class="fav ${S.fav.includes(PO.id)?'on':''}" data-fav="${esc(PO.id)}" aria-label="fav">${IC.heart}</button></div>
  <div class="hero">${main(PO)?`<img src="${esc(main(PO))}" alt="${esc(PO.title)}">`:`<div class="ph">${esc(PO.title)}</div>`}</div><div id="rsvwrap">${reservedOverview()}</div>
  ${rentHl()}<div class="chipsr"><span class="pl">${esc(plats(PO))}</span>${(PO.genres||[]).map(g=>`<span>${esc(g)}</span>`).join('')}${r?`<span>★ ${r.avg.toFixed(1)}</span>`:''}</div>
  <h2>${t('accounts')}</h2><div class="agrid ${PO.accounts.length===1?'one':''}" id="boxes">${boxesH()}</div><div id="panel">${panelH()}</div>
  <div class="rows"><div><b>${t('genre')}:</b> ${esc((PO.genres||[]).join('، '))}</div><div><b>${t('langL')}:</b> ${PO.arabic?t('arabic'):t('notArabic')}</div><div><b>${t('platform')}:</b> ${esc(plats(PO))}</div>${PO.completionTime&&String(PO.completionTime).trim()?`<div><b>${t('completionTime')}:</b> ${esc(PO.completionTime)}</div>`:''}${cleanStory()?`<div><b>${t('story')}:</b> ${esc(cleanStory())}</div>`:''}${PO.endings!==undefined&&String(PO.endings).trim()!==''?`<div><b>${t('endings')}:</b> ${esc(PO.endings)}</div>`:''}${PO.note?`<div class="nt"><b>${t('note')}:</b> ${esc(PO.note)}</div>`:''}</div>
  <div id="soc"></div></article>`;renderSocial()}
function lightbox(i){const ex=(PO.images||[]).slice(1);lbI=(i+ex.length)%ex.length;open(`<div class="lb"><img src="${esc(imgSrc(ex[lbI]))}" alt=""><div class="nav"><button class="btn" data-lbn="-1">${t('prev')}</button><button class="btn" data-lbn="1">${t('next')}</button></div></div>`)}
const rerenderAcc=()=>{const w=$('#rsvwrap'),b=$('#boxes'),p=$('#panel');if(w)w.innerHTML=reservedOverview();if(b)b.innerHTML=boxesH();if(p)p.innerHTML=panelH()};
setInterval(()=>{let exp=false;document.querySelectorAll('.tiles[data-until]').forEach(el=>{const l=+el.dataset.until-Date.now();if(l<=0){exp=true;return}const u=units(l);el.querySelectorAll('[data-u]').forEach(b=>b.textContent=pad2(u[b.dataset.u]))});if(exp)rerenderAcc()},1000);
document.addEventListener('click',async e=>{
  const a=e.target.closest('[data-acc]');if(a){SEL=+a.dataset.acc;$('#boxes').innerHTML=boxesH();$('#panel').innerHTML=panelH();$('#panel').scrollIntoView({behavior:'smooth',block:'nearest'});return}
  const lb=e.target.closest('[data-lb]');if(lb)return lightbox(+lb.dataset.lb);
  const ln=e.target.closest('[data-lbn]');if(ln)return lightbox(lbI+ +ln.dataset.lbn);
  const sr=e.target.closest('[data-star]');if(sr){try{await CM.rate(+sr.dataset.star);toast('★ '+sr.dataset.star);view()}catch{toast(t('gFail'))}return}
  const s=e.target.closest('#cs');if(s){const el=$('#ct'),tx=el.value.trim();if(!tx)return;if(Date.now()-ls.get('lastc',0)<10000)return toast(t('tooFast'));
    s.disabled=true;try{await CM.add(tx);ls.set('lastc',Date.now());await renderSocial()}catch{toast(t('gFail'));s.disabled=false}return}
  const d=e.target.closest('[data-cdel]');if(d&&confirm(t('delConfirm'))){try{await CM.del(d.dataset.cdel);renderSocial()}catch{toast(t('gFail'))}}});
window.onRoute=view;
(async()=>{await Promise.all([loadPosts(),loadStats()]);await loadHolds();PO=find(window.POST_ID);setInterval(()=>loadHolds().then(rerenderAcc),30000);initNotifications();view();
  if(PO){if(CONFIG.API_URL){if(!sessionStorage.getItem('v'+PO.id)){sessionStorage.setItem('v'+PO.id,1);fetch(`${CONFIG.API_URL}/view/${PO.id}`,{method:'POST'}).catch(()=>{})}}else{const V=ls.get('views',{});V[PO.id]=(V[PO.id]||0)+1;ls.set('views',V)}}})();
