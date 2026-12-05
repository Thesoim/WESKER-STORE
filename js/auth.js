// تسجيل الدخول عبر Google الرسمي (Google Identity Services) + اسم مستخدم + رقم حساب تلقائي.
// مع CONFIG.API_URL: يتحقق الخادم من توكن Google ويعطي رقماً تسلسلياً. بدونه: وضع محلي على الجهاز.
const AUTH={
  async api(path,body,token){
    const r=await fetch(CONFIG.API_URL+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'error');return j},
  hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0},
  decode(j){const b=j.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))))},
  show(){const u=ls.get('user',null);u?AUTH.account(u):AUTH.login()},
  loadGsi(){return new Promise((ok,no)=>{if(window.google&&google.accounts)return ok();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=ok;s.onerror=no;document.head.appendChild(s)})},
  login(){
    open(`<h2 style="margin-top:0">${t('login')}</h2><p class="p" style="margin:8px 0 14px">${t('gTxt')}</p><div id="gbtn" class="gwrap"></div>${CONFIG.GOOGLE_CLIENT_ID?'':`<div class="note">${t('gSetup')}</div><button class="btn wa" id="demo">${IC.user}${t('demoLogin')}</button>`}`);
    if(CONFIG.GOOGLE_CLIENT_ID){AUTH.loadGsi().then(()=>{google.accounts.id.initialize({client_id:CONFIG.GOOGLE_CLIENT_ID,callback:AUTH.onCred});google.accounts.id.renderButton($('#gbtn'),{theme:'filled_black',size:'large',shape:'pill',text:'continue_with',width:280,locale:S.lang})}).catch(()=>{$('#gbtn').textContent=t('gFail')})}
    else $('#demo').onclick=()=>{let k=ls.get('demosub',null);if(!k){k='demo-'+Math.random().toString(36).slice(2,10);ls.set('demosub',k)}AUTH.local(k,'','','')}},
  async onCred(res){try{
    if(CONFIG.API_URL){const r=await AUTH.api('/auth/google',{credential:res.credential});AUTH.done({id:r.user.id,name:r.user.name,picture:r.user.picture,token:r.token},!r.user.name,r.user.suggest)}
    else{const c=AUTH.decode(res.credential);if(c.aud!==CONFIG.GOOGLE_CLIENT_ID||c.exp*1000<Date.now())throw 0;AUTH.local(c.sub,c.picture||'',c.given_name||c.name||'')}
  }catch(e){toast(t('gFail'))}},
  local(sub,pic,sug){const P=ls.get('profiles',{});const p=P[sub]||{id:'WK-'+(100000+AUTH.hash(sub)%900000),name:''};AUTH.sub=sub;AUTH.done({id:p.id,name:p.name,picture:pic},!p.name,sug)},
  done(u,need,sug){need?AUTH.name(u,sug):AUTH.save(u)},
  save(u){ls.set('user',u);close(true);chrome();window.onRoute&&window.onRoute();toast(t('welcome')+' '+u.name)},
  name(u,sug){
    open(`<h2 style="margin-top:0">${t('chooseName')}</h2><p class="p">${t('nameHint')}</p><div class="fld n"><input id="nm" maxlength="20" value="${esc(sug||'')}" autocomplete="off"></div><div class="rows"><div><b>${t('yourId')}:</b> <span dir="ltr">${esc(u.id)}</span></div></div><div class="err" id="er"></div><button class="btn red wa" id="sv">${t('saveName')}</button>`);
    $('#sv').onclick=async()=>{const n=$('#nm').value.trim();if(!/^[\p{L}\p{N} _.-]{3,20}$/u.test(n))return $('#er').textContent=t('badName');
      try{if(CONFIG.API_URL)await AUTH.api('/me/name',{name:n},u.token);else{const P=ls.get('profiles',{});P[AUTH.sub]={id:u.id,name:n};ls.set('profiles',P)}u.name=n;AUTH.save(u)}
      catch(e){$('#er').textContent=e.message==='taken'?t('nameTaken'):t('badName')}}},
  account(u){
    open(`<div class="acct">${safeImg(u.picture)?`<img class="av big" src="${safeImg(u.picture)}" referrerpolicy="no-referrer" alt="">`:`<span class="av big">${esc((u.name||'?')[0])}</span>`}<div><b style="font-size:18px">${esc(u.name)}</b><div class="p" dir="ltr" style="text-align:start">${esc(u.id)} <button class="cp" data-cp aria-label="${t('copy')}">${IC.copy}</button></div></div></div>
    <button class="btn wa" data-act="rewards">${IC.gift}${t('rewards')}</button><button class="btn wa" id="lo">${IC.out}${t('logout')}</button>`);
    $('[data-cp]').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(u.id);toast(t('copied'))};
    $('#lo').onclick=()=>{ls.set('user',null);close(true);chrome();window.onRoute&&window.onRoute()}}
};
