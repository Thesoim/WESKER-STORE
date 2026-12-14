// صفحة منشور مستقلة: games/<id>.html تحمل window.POST_ID وتقرأ data/posts.json
window.PAGE='game';
let PO=null,SEL=-1,lbI=0;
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
  return `<div class="ap"><h3>${kindLabel(a.kind)} · ${esc(accPlat(a))}</h3>${statusH(a)}${offers(a).map(([k,v])=>`<div class="of"><span>${t(k==='rent'?'rentL':'saleL')}: ${price(v)}</span><a class="btn ${k==='rent'?'red':'wh'}" ${s==='reserved'?'disabled':''} target="_blank" rel="noopener" href="${wa(orderMsg(PO,a,k))}">${IC.wa}${t(k==='rent'?'rentBtn':'buyBtn')}</a><button class="btn ic" data-add="${PO.id}:${SEL}:${k}" aria-label="${t('cart')}">${IC.cart}</button></div>`).join('')}
  ${extra.length?`<div class="sec"><b>${t('images')}</b><div class="gl">${extra.map((u,i)=>`<img src="${esc(imgSrc(u))}" data-lb="${i}" alt="" loading="lazy">`).join('')}</div></div>`:''}</div>`}
const renderSocial=()=>RV.render($('#soc'),PO.id);
function view(){chrome();
  if(!PO){$('#app').innerHTML=`<p class="empty">${t(window.LOADFAIL?'loadFail':'empty')}</p>`;return}
  document.title=PO.title+' | WESKER STORE';document.documentElement.style.setProperty('--ac',/^#[0-9a-f]{6}$/i.test(PO.color||'')?PO.color:'#c4121a');
  const r=rating(PO);
  $('#app').innerHTML=`<article class="post"><div class="gh"><h1>${esc(PO.title)}</h1><button class="fav ${S.fav.includes(PO.id)?'on':''}" data-fav="${esc(PO.id)}" aria-label="fav">${IC.heart}</button></div>
  <div class="hero">${main(PO)?`<img src="${esc(main(PO))}" alt="${esc(PO.title)}">`:`<div class="ph">${esc(PO.title)}</div>`}</div><div id="rsvwrap">${reservedOverview()}</div>
  ${rentHl()}<div class="chipsr"><span class="pl">${esc(plats(PO))}</span>${(PO.genres||[]).map(g=>`<span>${esc(g)}</span>`).join('')}${r?`<span class="rtc">${IC.star}${r.avg.toFixed(1)}</span>`:''}</div>
  <h2>${t('accounts')}</h2><div class="agrid ${PO.accounts.length===1?'one':''}" id="boxes">${boxesH()}</div><div id="panel">${panelH()}</div>
  <div class="rows"><div><b>${t('genre')}:</b> ${esc((PO.genres||[]).join('، '))}</div><div><b>${t('langL')}:</b> ${PO.arabic?t('arabic'):t('notArabic')}</div><div><b>${t('platform')}:</b> ${esc(plats(PO))}</div>${PO.completionTime&&String(PO.completionTime).trim()?`<div><b>${t('completionTime')}:</b> ${esc(PO.completionTime)}</div>`:''}${cleanStory()?`<div><b>${t('story')}:</b> ${esc(cleanStory())}</div>`:''}${PO.endings!==undefined&&String(PO.endings).trim()!==''?`<div><b>${t('endings')}:</b> ${esc(PO.endings)}</div>`:''}${PO.note?`<div class="nt"><b>${t('note')}:</b> ${esc(PO.note)}</div>`:''}</div>
  <div id="soc"></div></article>`;renderSocial()}
function lightbox(i){const ex=(PO.images||[]).slice(1);lbI=(i+ex.length)%ex.length;open(`<div class="lb"><img src="${esc(imgSrc(ex[lbI]))}" alt=""><div class="nav"><button class="btn" data-lbn="-1">${t('prev')}</button><button class="btn" data-lbn="1">${t('next')}</button></div></div>`)}
const rerenderAcc=()=>{const w=$('#rsvwrap'),b=$('#boxes'),p=$('#panel');if(w)w.innerHTML=reservedOverview();if(b)b.innerHTML=boxesH();if(p)p.innerHTML=panelH()};
setInterval(()=>{let exp=false;document.querySelectorAll('.tiles[data-until]').forEach(el=>{const l=+el.dataset.until-Date.now();if(l<=0){exp=true;return}const u=units(l);el.querySelectorAll('[data-u]').forEach(b=>b.textContent=pad2(u[b.dataset.u]))});if(exp)rerenderAcc()},1000);
document.addEventListener('click',async e=>{
  const a=e.target.closest('[data-acc]');if(a){SEL=+a.dataset.acc;$('#boxes').innerHTML=boxesH();$('#panel').innerHTML=panelH();$('#panel').scrollIntoView({behavior:'smooth',block:'nearest'});return}
  const lb=e.target.closest('[data-lb]');if(lb)return lightbox(+lb.dataset.lb);
  const ln=e.target.closest('[data-lbn]');if(ln)return lightbox(lbI+ +ln.dataset.lbn);});
window.onRoute=view;
(async()=>{await Promise.all([loadPosts(),loadStats()]);PO=find(window.POST_ID);initNotifications();view();AUTH.init().then(()=>{if(AUTH.user())view()});
  if(PO){if(CONFIG.API_URL){if(!sessionStorage.getItem('v'+PO.id)){sessionStorage.setItem('v'+PO.id,1);fetch(`${CONFIG.API_URL}/view/${PO.id}`,{method:'POST'}).catch(()=>{})}}else{const V=ls.get('views',{});V[PO.id]=(V[PO.id]||0)+1;ls.set('views',V)}}})();
document.addEventListener('rv:change',async()=>{await loadStats();view()});
