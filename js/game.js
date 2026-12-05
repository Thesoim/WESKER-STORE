// صفحة لعبة مستقلة: البيانات مضمّنة في window.GAME داخل ملف HTML الخاص بها
window.PAGE='game';
const g=window.GAME;
function view(){chrome();document.title=g.title+' | WESKER STORE';
  const imgs=(g.images.length?g.images.slice(0,10).map(i=>imgSrc(g,i)):[cover(g)]);
  $('#app').innerHTML=`<div class="hero"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">${g.title}</h2><button class="fav on" style="position:static;${S.fav.includes(g.id)?'':'opacity:.6'}" data-fav="${g.id}" aria-label="fav">${IC.heart}</button></div>
  <div class="gal">${imgs.map(i=>`<img src="${i}" alt="${g.title}">`).join('')}</div>
  <div class="rows"><div><b>${t('genre')}:</b> ${L(g.genre)}</div><div><b>${t('time')}:</b> ${L(g.rentTime)}</div><div><b>${t('lang')}:</b> ${g.arabic?t('ar'):t('noar')}</div><div><b>${g.plat.join(' / ')}</b> · ★ ${g.rating} (${g.sold})</div><div><b>${t('story')}:</b> ${L(g.story)}</div></div>
  <h2>${t('accs')}</h2><div class="acc">${g.accounts.map((a,i)=>`<div><span><b>${t(a.kind)}</b><br><span class="pr">${[a.rent&&t('rentBtn')+' '+price(a.rent),a.buy&&t('buyBtn')+' '+price(a.buy)].filter(Boolean).join(' · ')}</span></span><span class="b">
  ${a.rent?`<a class="btn red" target="_blank" rel="noopener" href="${wa(orderMsg(g,a,'rent'))}">${t('rentBtn')}</a>`:''}${a.buy?`<a class="btn" target="_blank" rel="noopener" href="${wa(orderMsg(g,a,'buy'))}">${t('buyBtn')}</a>`:''}
  <button class="btn ic" data-add="${g.id}:${i}:${a.rent?'rent':'buy'}" aria-label="${t('add')}">${IC.cart}</button></span></div>`).join('')}</div></div>`}
window.onRoute=view;view();
