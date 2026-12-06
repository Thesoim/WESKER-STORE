// تسجيل الدخول بالبريد (يدعم البريد المؤقت mohmal) + كود تحقق + اسم + رقم حساب تلقائي.
// مع CONFIG.API_URL يرسل الخادم الكود للبريد. بدونه: وضع تجريبي محلي يعرض الكود على الشاشة.
const AUTH={
  async api(path,body){const r=await fetch(CONFIG.API_URL+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'error');return j},
  hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0},
  demo(path,b){const A=ls.get('accts',{});
    if(path==='/auth/send-code'){const code=String(Math.floor(100000+Math.random()*900000));sessionStorage.setItem('otp',JSON.stringify({e:b.email,code,exp:Date.now()+6e5}));const u=A[b.email];return {demo:true,code,exists:!!u,name:u&&u.name}}
    const o=JSON.parse(sessionStorage.getItem('otp')||'null');if(!o||o.e!==b.email||o.exp<Date.now()||o.code!==b.code)throw new Error('bad');
    let u=A[b.email];if(!u){u=A[b.email]={id:'WK-'+(100000+AUTH.hash(b.email)%900000),name:b.name};ls.set('accts',A)}sessionStorage.removeItem('otp');return {token:'demo',user:u}},
  call(path,b){return CONFIG.API_URL?AUTH.api(path,b):Promise.resolve().then(()=>AUTH.demo(path,b))},
  show(){const u=ls.get('user',null);u?AUTH.account(u):AUTH.login()},
  howto(){return `<div class="how"><b>${t('howTitle')}</b><ol>${I18N[S.lang].steps.map(s=>`<li>${s}</li>`).join('')}</ol><small>${t('mohNote')}</small><a class="btn" href="https://www.mohmal.com/" target="_blank" rel="noopener">${IC.mail}${t('openMohmal')}</a></div>`},
  login(err=''){
    open(`<h2>${t('login')}</h2><p class="p" style="text-align:start;margin:6px 0">${t('mailTxt')}</p>${AUTH.howto()}
    <div class="fld"><input id="em" type="email" inputmode="email" dir="ltr" placeholder="name@mohmal.com" autocomplete="email"></div><div class="err" id="er">${err}</div><button class="btn red wa" id="go">${IC.mail}${t('sendCode')}</button>`);
    $('#go').onclick=async()=>{const email=$('#em').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return $('#er').textContent=t('badEmail');
      const b=$('#go');b.disabled=true;$('#er').textContent=t('wait');
      try{AUTH.otp(email,await AUTH.call('/auth/send-code',{email}))}catch(e){b.disabled=false;$('#er').textContent=t('gFail')}}},
  otp(email,r){
    open(`<h2>${t('enterCode')||t('verify')}</h2><p class="p" style="text-align:start">${t('codeSent')} <b dir="ltr">${esc(email)}</b></p>
    ${r.demo?`<div class="note">${t('demo')}: <b dir="ltr">${r.code}</b></div>`:''}
    <div class="otp">${[0,1,2,3,4,5].map(i=>`<input inputmode="numeric" maxlength="1" ${i===0?'autocomplete="one-time-code"':''} aria-label="${i+1}">`).join('')}</div>
    ${r.exists?`<p class="p" style="text-align:center">${t('welcome')} <b>${esc(r.name)}</b></p>`:`<div class="fld"><input id="nm" maxlength="20" placeholder="${t('chooseName')}" autocomplete="off"></div>`}
    <div class="err" id="er"></div><button class="btn red wa" id="vf" disabled>${t('verify')}</button>
    <div class="line" style="border:0"><button class="btn" id="rs" disabled></button><button class="btn" id="ed">${t('change')}</button></div>`);
    const ins=[...document.querySelectorAll('.otp input')],code=()=>ins.map(i=>i.value).join(''),upd=()=>{$('#vf').disabled=code().length<6};
    ins.forEach((el,i)=>{el.oninput=()=>{el.value=el.value.replace(/\D/g,'').slice(-1);if(el.value&&ins[i+1])ins[i+1].focus();upd();if(code().length===6&&r.exists)$('#vf').click()};
      el.onkeydown=e=>{if(e.key==='Backspace'&&!el.value&&ins[i-1])ins[i-1].focus()};
      el.onpaste=e=>{const d=(e.clipboardData.getData('text')||'').replace(/\D/g,'').slice(0,6);if(!d)return;e.preventDefault();[...d].forEach((c,k)=>ins[k].value=c);ins[Math.min(d.length,5)].focus();upd();if(d.length===6&&r.exists)$('#vf').click()}});
    ins[0].focus();
    let n=60;const rs=$('#rs'),tick=()=>{if($('#sheet').hidden||!rs.isConnected)return clearInterval(tm);if(n>0){rs.disabled=true;rs.textContent=`${t('resendIn')} ${n--}${t('sec')}`}else{rs.disabled=false;rs.textContent=t('resend');clearInterval(tm)}};
    const tm=setInterval(tick,1000);tick();
    rs.onclick=async()=>{rs.disabled=true;try{AUTH.otp(email,await AUTH.call('/auth/send-code',{email}))}catch{$('#er').textContent=t('gFail')}};
    $('#ed').onclick=()=>AUTH.login();
    $('#vf').onclick=async()=>{const b=$('#vf');if(b.disabled)return;const name=r.exists?'':$('#nm').value.trim();
      if(!r.exists&&!/^[\p{L}\p{N} _.-]{3,20}$/u.test(name))return $('#er').textContent=t('badName');
      b.disabled=true;try{const x=await AUTH.call('/auth/verify',{email,code:code(),name});ls.set('user',{id:x.user.id,name:x.user.name,token:x.token});close(true);chrome();window.onRoute&&window.onRoute();toast(t('welcome')+' '+x.user.name)}
      catch(e){$('#er').textContent=e.message==='taken'?t('nameTaken'):t('badCode');if(e.message!=='taken'){ins.forEach(i=>i.value='');ins[0].focus()}upd()}}},
  account(u){
    open(`<div class="acct"><span class="av big">${esc((u.name||'?')[0])}</span><div><b style="font-size:18px">${esc(u.name)}</b><div class="p" dir="ltr" style="text-align:start">${esc(u.id)} <button class="cp" data-cp aria-label="${t('copy')}">${IC.copy}</button></div></div></div><button class="btn wa" id="lo">${IC.out}${t('logout')}</button>`);
    $('[data-cp]').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(u.id);toast(t('copied'))};
    $('#lo').onclick=()=>{ls.set('user',null);close(true);chrome();window.onRoute&&window.onRoute()}}
};
