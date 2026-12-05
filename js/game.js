// صفحة لعبة مستقلة: البيانات مضمّنة في window.GAME داخل ملف HTML الخاص بها
window.PAGE='game';
const g=window.GAME,API=CONFIG.API_URL;
const me=()=>ls.get('user',null);
const CM={
  async list(){if(API){try{return await (await fetch(`${API}/comments/${g.id}`)).json()}catch{return []}}return ls.get('cm:'+g.id,[])},
  async add(text){const u=me();if(API){const r=await fetch(`${API}/comments/${g.id}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+u.token},body:JSON.stringify({text})});if(!r.ok)throw 0;return}
    const a=ls.get('cm:'+g.id,[]);a.unshift({id:Date.now()+'-'+Math.random().toString(36).slice(2,6),uid:u.id,name:u.name,pic:u.picture||'',text,ts:Date.now()});ls.set('cm:'+g.id,a.slice(0,200))},
  async del(id){const u=me();if(API){const r=await fetch(`${API}/comments/${g.id}/${encodeURIComponent(id)}`,{method:'DELETE',headers:{Authorization:'Bearer '+u.token}});if(!r.ok)throw 0;return}
    ls.set('cm:'+g.id,ls.get('cm:'+g.id,[]).filter(c=>!(c.id===id&&c.uid===u.id)))}
};
const avatar=(n,p)=>safeImg(p)?`<img class="av" src="${safeImg(p)}" referrerpolicy="no-referrer" alt="">`:`<span class="av">${esc((n||'?')[0])}</span>`;
async function renderComments(){const box=$('#cl');if(!box)return;const u=me();const list=await CM.list();
  $('#cc').textContent=list.length;
  box.innerHTML=list.length?list.map(c=>`<div class="cmt">${avatar(c.name,c.pic)}<div class="cb"><div class="ch"><b>${esc(c.name)}</b><small>${new Date(c.ts).toLocaleDateString(S.lang==='ar'?'ar-IQ':'en-GB')}</small>${u&&u.id===c.uid?`<button class="btn ic dl" data-cdel="${esc(c.id)}" aria-label="${t('del')}">${IC.trash}</button>`:''}</div><p>${esc(c.text)}</p></div></div>`).join(''):`<p class="empty" style="padding:20px">${t('noComments')}</p>`}
function accRow(a,i){const rent=a.mode==='rent';
  return `<div class="ar ${rent?'r':'b'}"><span class="am">${rent?IC.clock:IC.tag}</span><span class="ai"><b>${t(a.kind)}</b><span class="pr">${rent?t('modeRent')+' · '+L(g.rentTime):t('modeBuy')}</span></span><span class="ap">${price(a.price)}</span>
  <span class="b"><a class="btn ${rent?'red':'wh'}" target="_blank" rel="noopener" href="${wa(orderMsg(g,a))}">${IC.wa}${rent?t('rentBtn'):t('buyBtn')}</a><button class="btn ic" data-add="${g.id}:${i}" aria-label="${t('add')}">${IC.cart}</button></span></div>`}
function view(){chrome();document.title=g.title+' | WESKER STORE';const u=me();
  const imgs=(g.images.length?g.images.slice(0,10).map(i=>imgSrc(g,i)):[cover(g)]);
  $('#app').innerHTML=`<div class="hero"><div class="gh"><h1>${esc(g.title)}</h1><button class="fav on" style="${S.fav.includes(g.id)?'':'opacity:.5'}" data-fav="${g.id}" aria-label="fav">${IC.heart}</button></div>
  <div class="gal ${imgs.length===1?'one':''}">${imgs.map(i=>`<img src="${i}" alt="${esc(g.title)}">`).join('')}</div>
  <div class="rows"><div><b>${t('genre')}:</b> ${L(g.genre)}</div><div><b>${t('lang')}:</b> ${g.arabic?t('ar'):t('noar')}</div><div><b>${g.plat.join(' / ')}</b> · ${IC.star.replace('<svg','<svg class="si"')} ${g.rating} (${g.sold})</div><div><b>${t('story')}:</b> ${esc(L(g.story))}</div></div>
  <h2>${t('accs')}</h2><div class="acc2">${g.accounts.map((a,i)=>[a,i]).sort((x,y)=>(x[0].mode==='rent'?0:1)-(y[0].mode==='rent'?0:1)||(x[0].kind==='primary'?0:1)-(y[0].kind==='primary'?0:1)).map(([a,i])=>accRow(a,i)).join('')}</div>
  <h2>${t('comments')} (<span id="cc">0</span>)</h2>
  ${u?`<div class="cf"><textarea id="ct" maxlength="300" rows="2" placeholder="${t('writeComment')}"></textarea><button class="btn red" id="cs">${IC.send}${t('post')}</button></div>`:`<button class="btn wa" data-act="login">${IC.user}${t('loginToComment')}</button>`}
  <div id="cl"></div></div>`;renderComments()}
document.addEventListener('click',async e=>{
  const s=e.target.closest('#cs');if(s){const el=$('#ct'),tx=el.value.trim();if(!tx)return;const last=ls.get('lastc',0);if(Date.now()-last<10000)return toast(t('tooFast'));
    s.disabled=true;try{await CM.add(tx);ls.set('lastc',Date.now());el.value='';window.RW&&RW.addComment();await renderComments()}catch{toast(t('gFail'))}s.disabled=false;return}
  const d=e.target.closest('[data-cdel]');if(d&&confirm(t('delConfirm'))){try{await CM.del(d.dataset.cdel);renderComments()}catch{toast(t('gFail'))}}});
window.onRoute=view;view();
