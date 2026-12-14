// التقييمات والتعليقات: القراءة علنية لكل الزوار، والكتابة للأعضاء فقط. تقييم واحد (1-5 نجوم + تعليق اختياري) لكل عضو على كل حساب.
// مع CONFIG.API_URL تُحفظ على الخادم، بدونه وضع محلي تجريبي.
const RV={
  api:()=>(CONFIG.API_URL||'').replace(/\/$/,''),
  fmtDate:ts=>new Date(ts).toLocaleDateString(S.lang==='ar'?'ar-IQ':'en-GB',{year:'numeric',month:'short',day:'numeric'}),
  /* ---- بيانات ---- */
  localAll:()=>ls.get('rvl',{}),
  async get(pid){
    if(RV.api()){const r=await fetch(`${RV.api()}/reviews/${encodeURIComponent(pid)}`,{headers:AUTH.headers()});if(!r.ok)throw new Error('net');return r.json()}
    const u=AUTH.user(),m=RV.localAll()[pid],items=m?[{uid:'local',name:m.name,username:m.username,stars:m.stars,text:m.text,ts:m.ts,edited:!!m.edited}]:[];
    return {avg:m?m.stars:0,n:m?1:0,dist:[1,2,3,4,5].map(i=>m&&m.stars===i?1:0),items,mine:u&&m?{stars:m.stars,text:m.text,ts:m.ts}:null}},
  async save(pid,stars,text){
    if(RV.api())return AUTH.req('PUT','/reviews/'+encodeURIComponent(pid),{stars,text});
    const u=AUTH.user(),A=RV.localAll(),old=A[pid];A[pid]={stars,text,ts:Date.now(),name:u.name,username:u.username,...(old?{edited:true}:{})};ls.set('rvl',A);return {ok:true}},
  async remove(pid){
    if(RV.api())return AUTH.req('DELETE','/reviews/'+encodeURIComponent(pid));
    const A=RV.localAll();delete A[pid];ls.set('rvl',A);return {ok:true}},
  async mineAll(){
    if(RV.api()){const r=await AUTH.req('GET','/my/reviews');return Object.fromEntries((r.reviews||[]).map(x=>[x.postId,x]))}
    return Object.fromEntries(Object.entries(RV.localAll()).map(([k,v])=>[k,{postId:k,...v}]))},
  /* ---- مكونات ---- */
  ro(avg,cls=''){return `<span class="sr ${cls}" style="--p:${Math.max(0,Math.min(100,avg/5*100))}%" aria-label="${(+avg).toFixed(1)}/5"><span class="sr-b">${IC.star.repeat(5)}</span><span class="sr-f">${IC.star.repeat(5)}</span></span>`},
  pick(n){return [1,2,3,4,5].map(i=>`<button type="button" data-rs="${i}" class="${i<=n?'on':''}" aria-label="${i}">${IC.star}</button>`).join('')},
  form(pid,mine,o={}){
    return `<div class="rvf ${o.cls||''}" data-pid="${esc(pid)}" data-val="${mine?mine.stars:0}"><div class="rvf-h"><b>${t(mine?'rv_yours':'rv_pick')}</b></div><div class="stars rv-pick">${RV.pick(mine?mine.stars:0)}</div>
      <textarea maxlength="500" rows="3" placeholder="${t('rv_ph')}">${esc(mine?mine.text:'')}</textarea>
      <div class="rvf-a"><button type="button" class="btn red" data-rvsave>${IC.send}${t(mine?'rv_update':'rv_post')}</button>${mine?`<button type="button" class="btn" data-rvdel>${IC.trash}${t('pf_del')}</button>`:''}${o.cancel?`<button type="button" class="btn" data-rvcancel>${t('pf_cancel')}</button>`:''}</div></div>`},
  loginBox(){return `<div class="lock">${IC.lock}<p>${t('rv_loginTo')}</p><div class="lock-b"><button class="btn red" data-act="login">${IC.user}${t('au_in')}</button><button class="btn" data-at-up>${IC.userplus}${t('au_up')}</button></div></div>`},
  summaryH(d){
    if(!d.n)return `<p class="empty" style="padding:18px 10px">${t('rv_none')}</p>`;
    const mx=Math.max(...d.dist,1);
    return `<div class="rv-sum"><div class="rv-big"><b>${d.avg.toFixed(1)}</b>${RV.ro(d.avg)}<small>${d.n} ${t('rv_count')}</small></div><div class="rv-bars">${[5,4,3,2,1].map(i=>`<div><span>${i}</span><i><u style="width:${d.dist[i-1]/mx*100}%"></u></i><em>${d.dist[i-1]}</em></div>`).join('')}</div></div>`},
  itemH(c,meId){
    const mineC=meId&&(c.uid===meId||(c.uid==='local'&&AUTH.user()));
    return `<div class="cmt"><span class="av">${esc((c.name||'?')[0])}</span><div class="cb"><div class="ch"><b>${esc(c.name)}</b>${c.username?`<small class="un" dir="ltr">@${esc(c.username)}</small>`:''}${mineC?`<em class="you">${t('rv_you')}</em>`:''}<small class="dt">${RV.fmtDate(c.ts)}${c.edited?' · '+t('rv_edited'):''}</small></div>${c.stars?RV.ro(c.stars,'sm'):''}${c.text?`<p>${esc(c.text)}</p>`:''}</div></div>`},
  shown:{},
  /* قسم التقييمات الكامل داخل صفحة الحساب */
  async render(box,pid){
    if(!box)return;const u=AUTH.user();let d;
    try{d=await RV.get(pid)}catch(e){box.innerHTML=`<h2 class="sec">${t('rv_title')}</h2><p class="empty">${t('gFail')}</p>`;return}
    const lim=RV.shown[pid]||10,rest=d.items.length-lim;
    box.innerHTML=`<h2 class="sec">${t('rv_title')}</h2>${RV.summaryH(d)}
      <div class="rv-write">${u?RV.form(pid,d.mine):RV.loginBox()}</div>
      <div class="rv-list">${d.items.slice(0,lim).map(c=>RV.itemH(c,u&&u.id)).join('')}</div>${rest>0?`<button class="btn wa" data-rvmore="${esc(pid)}">${t('rv_more')} (${rest})</button>`:''}`}
};
document.addEventListener('click',async e=>{
  const s=e.target.closest('.rvf [data-rs]');
  if(s){const f=s.closest('.rvf'),v=+s.dataset.rs;f.dataset.val=v;f.querySelectorAll('[data-rs]').forEach(b=>b.classList.toggle('on',+b.dataset.rs<=v));return}
  if(e.target.closest('[data-at-up]')){AUTH.sheet('up');return}
  const more=e.target.closest('[data-rvmore]');if(more){const pid=more.dataset.rvmore;RV.shown[pid]=(RV.shown[pid]||10)+20;RV.render(more.closest('#soc'),pid);return}
  const sv=e.target.closest('[data-rvsave]');
  if(sv){const f=sv.closest('.rvf'),pid=f.dataset.pid,stars=+f.dataset.val,text=f.querySelector('textarea').value.trim();
    if(!(stars>=1))return toast(t('rv_needStars'));sv.disabled=true;
    try{await RV.save(pid,stars,text);toast(t('rv_saved'));document.dispatchEvent(new CustomEvent('rv:change',{detail:{pid}}))}
    catch(x){sv.disabled=false;if(x.message!=='auth')toast(t(x.message==='slow'?'au_slow':'gFail'))}return}
  const dl=e.target.closest('[data-rvdel]');
  if(dl){const f=dl.closest('.rvf'),pid=f.dataset.pid;if(!confirm(t('rv_delConfirm')))return;
    try{await RV.remove(pid);toast(t('rv_deleted'));document.dispatchEvent(new CustomEvent('rv:change',{detail:{pid}}))}catch(x){toast(t('gFail'))}return}
  if(e.target.closest('[data-rvcancel]'))document.dispatchEvent(new CustomEvent('rv:cancel'))});
