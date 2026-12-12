// أدلة المساعدة في صفحة الدعم: فيديوهات PS5 وخطوات PS4. كل خيار يفتح نافذة مرتبة.
const GD={
  items:[
    {id:'login5',type:'video',src:'media/login-ps5.mp4',poster:'media/login-ps5.jpg',ratio:'16/9',dur:'0:18'},
    {id:'logout5',type:'video',src:'media/logout-ps5.mp4',poster:'media/logout-ps5.jpg',ratio:'4/3',dur:'0:32'},
    {id:'logout4',type:'steps'}
  ],
  title:g=>t('g_'+g.id),
  html(){return `<h2 style="margin-top:24px">${t('guidesT')}</h2><div class="guides">${GD.items.map(g=>`<button class="gcard" data-guide="${g.id}"><span class="gi">${IC[g.type==='video'?'play':'steps']}</span><span class="gt"><b>${esc(GD.title(g))}</b><small>${g.type==='video'?t('watchVideo')+' · '+g.dur:t('viewSteps')}</small></span><span class="gc">${IC.chev}</span></button>`).join('')}</div>`},
  open(id){const g=GD.items.find(x=>x.id===id);if(!g)return;
    if(g.type==='video'){open(`<h2>${esc(GD.title(g))}</h2><div class="vwrap" style="aspect-ratio:${g.ratio}"><video controls playsinline preload="metadata" poster="${BASE+g.poster}" src="${BASE+g.src}"></video></div><p class="vnote">${t('videoNote')}</p>`)}
    else{open(`<h2>${esc(GD.title(g))}</h2><ol class="gsteps">${I18N[S.lang].g_logout4_steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`)}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-guide]');if(b)GD.open(b.dataset.guide)});
