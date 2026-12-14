// حسابات الموقع: الاسم + اليوزر + كلمة السر. لكل شخص يوزر خاص به.
// مع CONFIG.API_URL تُحفظ الحسابات على الخادم (backend/server.js). بدونه: وضع تجريبي محلي داخل المتصفح فقط.
const AUTH={
  V:{user:/^[a-z0-9_]{3,20}$/,name:/^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,29}$/u},
  api:()=>(CONFIG.API_URL||'').replace(/\/$/,''),
  user:()=>ls.get('user',null),
  headers(){const u=AUTH.user();return {'Content-Type':'application/json',...(u&&u.token&&AUTH.api()?{Authorization:'Bearer '+u.token}:{})}},
  /* ---- طلب إلى الخادم (أو المحاكي المحلي) ---- */
  async req(method,path,body){
    if(!AUTH.api())return AUTH.local(method,path,body);
    let r;try{r=await fetch(AUTH.api()+path,{method,headers:AUTH.headers(),body:body?JSON.stringify(body):undefined})}catch(e){throw new Error('net')}
    const j=await r.json().catch(()=>({}));
    if(r.status===401&&AUTH.user()&&!/^\/auth\/(login|password)/.test(path)){AUTH.expire();throw new Error('auth')}
    if(!r.ok)throw new Error(j.error||'error');return j},
  expire(){ls.set('user',null);chrome();window.onRoute&&window.onRoute();toast(t('au_expired'))},
  /* ---- المحاكي المحلي (بدون خادم) ---- */
  hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0},
  async sha(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return 'h'+AUTH.hash(s)}},
  async local(method,path,b={}){
    const A=ls.get('accts',{});const pubU=u=>({id:u.id,name:u.name,username:u.username,created:u.created});
    if(path.startsWith('/auth/check')){const u=decodeURIComponent(path.split('username=')[1]||'').toLowerCase();return {valid:AUTH.V.user.test(u),available:AUTH.V.user.test(u)&&!A[u]}}
    if(path==='/auth/register'){const u=String(b.username||'').toLowerCase(),n=String(b.name||'').trim().replace(/\s+/g,' ');
      if(!AUTH.V.name.test(n))throw new Error('name');if(!AUTH.V.user.test(u))throw new Error('username');if(String(b.password||'').length<6)throw new Error('password');if(A[u])throw new Error('taken');
      const salt=Math.random().toString(36).slice(2),rec=A[u]={id:'WK-'+(100000+AUTH.hash(u)%900000),name:n,username:u,salt,hash:await AUTH.sha(salt+b.password),created:Date.now()};ls.set('accts',A);return {token:'local',user:pubU(rec)}}
    if(path==='/auth/login'){const u=A[String(b.username||'').toLowerCase()];if(!u||u.hash!==await AUTH.sha(u.salt+String(b.password||'')))throw new Error('bad');return {token:'local',user:pubU(u)}}
    if(path==='/auth/password'){const x=A[(AUTH.user()||{}).username];if(!x||x.hash!==await AUTH.sha(x.salt+String(b.old||'')))throw new Error('bad');if(String(b.next||'').length<6)throw new Error('password');x.salt=Math.random().toString(36).slice(2);x.hash=await AUTH.sha(x.salt+b.next);ls.set('accts',A);return {ok:true}}
    throw new Error('error')},
  /* ---- جلسة ---- */
  set(x){ls.set('user',{id:x.user.id,name:x.user.name,username:x.user.username,created:x.user.created,token:x.token})},
  async finish(x){AUTH.set(x);close(true);await AUTH.syncFavs();chrome();window.onRoute&&window.onRoute();toast(t('au_hi')+' '+x.user.name);if(typeof NF!=='undefined'&&NF.enabled())NF.subscribe()},
  logout(){ls.set('user',null);close(true);chrome();window.onRoute&&window.onRoute()},
  async init(){const u=AUTH.user();if(!u)return;
    if(AUTH.api()){try{const r=await AUTH.req('GET','/me');if(r.user)AUTH.set({user:r.user,token:u.token});await AUTH.syncFavs()}catch(e){}}},
  /* ---- المفضلة: تُدمج مع الخادم عند الدخول وتتزامن بعد كل تغيير ---- */
  async syncFavs(){const u=AUTH.user();if(!u||!AUTH.api())return;
    try{const r=await AUTH.req('GET','/favs'),merged=[...new Set([...(r.ids||[]),...S.fav])];S.fav=merged;save();
      if(merged.length!==(r.ids||[]).length)await AUTH.req('PUT','/favs',{ids:merged})}catch(e){}},
  pushFavs(){const u=AUTH.user();if(!u||!AUTH.api())return;clearTimeout(AUTH._ft);AUTH._ft=setTimeout(()=>AUTH.req('PUT','/favs',{ids:S.fav}).catch(()=>{}),600)},
  /* ---- واجهة ---- */
  show(tab){if(AUTH.user())return go('me');AUTH.sheet(tab||'in')},
  errMsg(e){const m=e&&e.message;return t({taken:'au_taken',bad:'au_bad',slow:'au_slow',net:'au_net',name:'au_nameBad',username:'au_userBad',password:'au_passBad'}[m]||'au_net')},
  sheet(tab){
    const up=tab==='up';
    open(`<div class="au"><span class="au-ic">${up?IC.userplus:IC.user}</span><h2>${t(up?'au_up':'au_in')}</h2>
    <div class="au-tabs" role="tablist"><button type="button" data-at="in" class="${up?'':'on'}">${t('au_in')}</button><button type="button" data-at="up" class="${up?'on':''}">${t('au_up')}</button></div>
    <form id="auf" novalidate>
      ${up?`<label class="fl"><span>${t('au_name')}</span><input id="au-n" name="name" maxlength="30" autocomplete="name" placeholder="${t('au_name')}"></label>`:''}
      <label class="fl"><span>${t('au_user')}</span><input id="au-u" name="username" dir="ltr" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="username"></label>
      ${up?`<small class="au-h" id="au-uh">${t('au_userHint')}</small>`:''}
      <label class="fl"><span>${t('au_pass')}</span><div class="pw"><input id="au-p" type="password" name="password" dir="ltr" maxlength="64" autocomplete="${up?'new-password':'current-password'}" placeholder="••••••"><button type="button" class="pw-t" data-pwt aria-label="${t('au_show')}">${IC.eye}</button></div></label>
      <div class="err" id="er" role="alert"></div>
      <button class="btn red wa" id="go" type="submit">${t(up?'au_create':'au_go')}</button>
    </form>
    <p class="au-sw">${t(up?'au_hasacc':'au_noacc')} <button type="button" data-at="${up?'in':'up'}">${t(up?'au_in':'au_up')}</button></p>
    ${AUTH.api()?'':`<p class="au-h" style="text-align:center">${t('au_local')}</p>`}</div>`);
    const $u=$('#au-u'),$p=$('#au-p'),$n=$('#au-n'),er=m=>$('#er').textContent=m||'';
    setTimeout(()=>($n||$u).focus(),50);
    $('[data-pwt]').onclick=()=>{const s=$p.type==='password';$p.type=s?'text':'password';$('[data-pwt]').innerHTML=s?IC.eyeoff:IC.eye;$('[data-pwt]').setAttribute('aria-label',t(s?'au_hide':'au_show'))};
    if(up){let tm,seq=0;$u.oninput=()=>{$u.value=$u.value.toLowerCase().replace(/[^a-z0-9_]/g,'');const h=$('#au-uh');h.className='au-h';h.textContent=t('au_userHint');clearTimeout(tm);
      if(!AUTH.V.user.test($u.value))return;const my=++seq;tm=setTimeout(async()=>{try{const r=await AUTH.req('GET','/auth/check?username='+encodeURIComponent($u.value));if(my!==seq)return;h.className='au-h '+(r.available?'ok':'bad');h.textContent=t(r.available?'au_avail':'au_taken')}catch(e){}},350)}}
    $('#auf').onsubmit=async e=>{e.preventDefault();er('');const u=$u.value.trim().toLowerCase(),p=$p.value,n=$n?$n.value.trim().replace(/\s+/g,' '):'';
      if(up&&!AUTH.V.name.test(n))return er(t('au_nameBad'));
      if(!AUTH.V.user.test(u))return er(t('au_userBad'));
      if(up&&(p.length<6||p.length>64))return er(t('au_passBad'));
      if(!up&&!p)return er(t('au_bad'));
      const b=$('#go');b.disabled=true;
      try{await AUTH.finish(await AUTH.req('POST',up?'/auth/register':'/auth/login',up?{name:n,username:u,password:p}:{username:u,password:p}))}
      catch(x){b.disabled=false;er(AUTH.errMsg(x))}}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-at]');if(b&&b.closest('.au'))AUTH.sheet(b.dataset.at)});
