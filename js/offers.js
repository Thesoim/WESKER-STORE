// قسم العروض: العروض المنشورة فقط (active) وضمن تاريخ البداية/النهاية. تُدار من تطبيق الأدمن (data/offers.json).
const OFR={
  data:{offers:[]},
  async load(){try{const r=await fetch(BASE+'data/offers.json?t='+Date.now());if(r.ok)OFR.data=await r.json()}catch(e){}},
  active(){const n=Date.now();return (OFR.data.offers||[]).filter(o=>o.active!==false&&(!o.start||o.start<=n)&&(!o.end||o.end>n)).sort((a,b)=>(a.order??999)-(b.order??999)||(b.created||0)-(a.created||0))},
  left(end){const ms=end-Date.now(),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d>0?dayTxt(d):hourTxt(Math.max(1,h))},
  img(o){return o.image?`<img src="${esc(imgSrc(o.image))}" alt="${esc(o.title)}" loading="lazy">`:`<span class="ph">${esc(o.title)}</span>`},
  prices(o){return (o.newPrice?`<div class="of-pr">${o.oldPrice?`<s>${price(o.oldPrice)}</s>`:''}<b>${price(o.newPrice)}</b></div>`:'')},
  cardH(o){const p=o.postId?find(o.postId):null;
    return `<article class="of-card"><div class="of-im">${OFR.img(o)}${o.badge?`<span class="of-badge">${esc(o.badge)}</span>`:''}</div><div class="of-b"><h3>${esc(o.title)}</h3>${o.desc?`<p>${esc(o.desc)}</p>`:''}${OFR.prices(o)}${o.end?`<small class="of-end">${IC.clock}${t('endsInD')} ${OFR.left(o.end)}</small>`:''}${p?`<a class="btn red" href="${BASE}games/${esc(p.id)}.html">${t('viewAccount')}</a>`:''}</div></article>`},
  miniH(o){const p=o.postId?find(o.postId):null;return `<a class="of-mini" href="${p?BASE+'games/'+esc(p.id)+'.html':'#offers'}"><div class="of-im">${OFR.img(o)}${o.badge?`<span class="of-badge">${esc(o.badge)}</span>`:''}</div><div class="of-mb"><b>${esc(o.title)}</b>${o.newPrice?`<span>${price(o.newPrice)}</span>`:''}</div></a>`},
  homeRow(){const L=OFR.active();if(!L.length)return '';return `<section><div class="rh"><h2>${t('offersT')}</h2><button data-go="offers">${t('seeAll')}</button></div><div class="rail ofrail">${L.map(OFR.miniH).join('')}</div></section>`},
  view(A){const L=OFR.active();A.innerHTML=`<h2>${t('offersT')}</h2>${L.length?`<div class="of-grid">${L.map(OFR.cardH).join('')}</div>`:`<p class="empty">${t('noOffers')}</p>`}`}
};
