// ملفي الشخصي: بطاقة العضو + المفضلة (مع التقييم والتعليق لكل حساب) + تقييماتي + الأمان.
const PR={
  tab:'fav',open:null,mine:{},
  async load(){if(!AUTH.user()){PR.mine={};return}try{PR.mine=await RV.mineAll()}catch(e){PR.mine={}}},
  since(u){return u&&u.created?new Date(u.created).toLocaleDateString(S.lang==='ar'?'ar-IQ':'en-GB',{year:'numeric',month:'long'}):''},
  headH(u){
    if(!u)return `<div class="pf-guest"><span class="pf-gi">${IC.shield}</span><h2>${t('pf_guestT')}</h2><p>${t('pf_guestTxt')}</p><div class="pf-gb"><button class="btn red" data-act="login">${IC.user}${t('au_in')}</button><button class="btn" data-at-up>${IC.userplus}${t('au_up')}</button></div></div>`;
    const favs=POSTS.filter(p=>S.fav.includes(p.id)).length,revs=Object.keys(PR.mine).length;
    return `<div class="pf-head"><span class="av big">${esc((u.name||'?')[0])}</span><div class="pf-id"><b>${esc(u.name)}</b><small dir="ltr">@${esc(u.username)}</small>${u.created?`<small>${t('pf_since')} ${PR.since(u)}</small>`:''}</div></div>
    <div class="pf-stats"><div><b>${favs}</b><small>${t('pf_favN')}</small></div><div><b>${revs}</b><small>${t('pf_revN')}</small></div></div>`},
  tabsH(u){const T=u?[['fav',t('pf_fav')],['rev',t('pf_rev')],['acc',t('pf_security')]]:[['fav',t('pf_fav')]];
    return `<div class="pf-tabs">${T.map(([k,l])=>`<button data-pft="${k}" class="${PR.tab===k?'on':''}">${l}</button>`).join('')}</div>`},
  /* بطاقة تقييم المستخدم داخل بطاقة الحساب */
  rvBlock(p,u){
    const m=PR.mine[p.id];
    if(PR.open===p.id&&u)return RV.form(p.id,m,{cancel:true,cls:'in'});
    if(!u)return `<button class="btn pf-rb" data-act="login">${IC.star}${t('pf_rate')}</button>`;
    if(m)return `<div class="pf-my"><div class="pf-my-h">${RV.ro(m.stars,'sm')}<button class="btn ic" data-pfopen="${esc(p.id)}" aria-label="${t('pf_edit')}">${IC.edit}</button></div>${m.text?`<p>${esc(m.text)}</p>`:''}</div>`;
    return `<button class="btn pf-rb" data-pfopen="${esc(p.id)}">${IC.star}${t('pf_rate')}</button>`},
  favCard(p,u){
    const r=rating(p),av=p.accounts.some(a=>st(a)==='available')?'available':'reserved';
    return `<article class="pf-c" data-pid="${esc(p.id)}"><div class="pf-top"><a class="pf-im" href="${BASE}games/${esc(p.id)}.html">${main(p)?`<img src="${esc(main(p))}" alt="" loading="lazy">`:`<span class="ph">${esc(p.title)}</span>`}</a>
      <div class="pf-b"><a class="pf-t" href="${BASE}games/${esc(p.id)}.html">${esc(p.title)}</a><div class="pf-tags"><span>${esc(plats(p))}</span><span class="ms ${av}">${t(av==='available'?'avail':'reserved')}</span></div>
      <div class="pf-rt">${r?`${RV.ro(r.avg,'sm')}<b>${r.avg.toFixed(1)}</b><small>(${r.n})</small>`:`<small>${t('rv_none').split('.')[0]}</small>`}</div><div class="pf-p">${t('from')} ${price(minP(p))}</div></div>
      <button class="fav on pf-x" data-fav="${esc(p.id)}" aria-label="${t('pf_removeFav')}" title="${t('pf_removeFav')}">${IC.heart}</button></div>
      <div class="pf-rv">${PR.rvBlock(p,u)}</div></article>`},
  favH(u){const L=POSTS.filter(p=>S.fav.includes(p.id));return L.length?`<div class="pf-list">${L.map(p=>PR.favCard(p,u)).join('')}</div>`:`<p class="empty">${IC.heart}<br>${t('pf_emptyFav')}</p>`},
  revH(u){
    const L=Object.values(PR.mine).sort((a,b)=>b.ts-a.ts).map(r=>[find(r.postId),r]).filter(x=>x[0]);
    if(!L.length)return `<p class="empty">${t('pf_emptyRev')}</p>`;
    return `<div class="pf-list">${L.map(([p,m])=>`<article class="pf-c" data-pid="${esc(p.id)}"><div class="pf-top"><a class="pf-im" href="${BASE}games/${esc(p.id)}.html">${main(p)?`<img src="${esc(main(p))}" alt="" loading="lazy">`:`<span class="ph">${esc(p.title)}</span>`}</a>
      <div class="pf-b"><a class="pf-t" href="${BASE}games/${esc(p.id)}.html">${esc(p.title)}</a><div class="pf-rt">${RV.ro(m.stars,'sm')}<small>${RV.fmtDate(m.ts)}</small></div>${m.text?`<p class="pf-txt">${esc(m.text)}</p>`:''}</div></div>
      <div class="pf-rv">${PR.open===p.id?RV.form(p.id,m,{cancel:true,cls:'in'}):`<button class="btn" data-pfopen="${esc(p.id)}">${IC.edit}${t('pf_edit')}</button>`}</div></article>`).join('')}</div>`},
  accH(u){
    return `<div class="pf-acc"><div class="pf-row"><span>${t('au_name')}</span><b>${esc(u.name)}</b></div><div class="pf-row"><span>${t('au_user')}</span><b dir="ltr">@${esc(u.username)}</b></div><div class="pf-row"><span>ID</span><b dir="ltr">${esc(u.id)}</b></div>
    <h3>${t('pf_changePw')}</h3><form id="pwf" novalidate><label class="fl"><span>${t('pf_oldPw')}</span><input type="password" id="pw-o" dir="ltr" autocomplete="current-password" maxlength="64"></label><label class="fl"><span>${t('pf_newPw')}</span><input type="password" id="pw-n" dir="ltr" autocomplete="new-password" maxlength="64"></label>
    <div class="err" id="pw-e"></div><button class="btn red wa" type="submit">${IC.check}${t('pf_save')}</button></form>
    <button class="btn wa" data-act="logout">${IC.out}${t('logout')}</button></div>`},
  async view(A){
    const u=AUTH.user();if(!u&&PR.tab!=='fav')PR.tab='fav';
    const draw=()=>{A.innerHTML=`<div class="pf">${PR.headH(u)}${PR.tabsH(u)}<div id="pfc">${PR.tab==='fav'?PR.favH(u):PR.tab==='rev'?PR.revH(u):PR.accH(u)}</div></div>`;PR.bind(A,u)};
    draw();if(u){await PR.load();if(S.route==='me'&&$('.pf'))draw()}},
  bind(A,u){
    const f=$('#pwf');if(f)f.onsubmit=async e=>{e.preventDefault();const o=$('#pw-o').value,n=$('#pw-n').value,er=$('#pw-e');er.textContent='';
      if(n.length<6||n.length>64)return er.textContent=t('au_passBad');
      try{await AUTH.req('POST','/auth/password',{old:o,next:n});f.reset();toast(t('pf_pwOk'))}catch(x){er.textContent=x.message==='bad'?t('pf_pwBad'):AUTH.errMsg(x)}}}
};
document.addEventListener('click',e=>{
  const tb=e.target.closest('[data-pft]');if(tb){PR.tab=tb.dataset.pft;PR.open=null;window.onRoute&&window.onRoute();return}
  const op=e.target.closest('[data-pfopen]');if(op){PR.open=op.dataset.pfopen;window.onRoute&&window.onRoute();return}});
document.addEventListener('rv:cancel',()=>{PR.open=null;window.onRoute&&window.onRoute()});
document.addEventListener('rv:change',async()=>{if(window.PAGE!=='index')return;PR.open=null;await loadStats();window.onRoute&&window.onRoute()});
