// تسجيل الدخول/الإنشاء بالهاتف + OTP عبر واتساب.
// بدون CONFIG.API_URL يعمل بوضع تجريبي محلي (غير آمن، للعرض فقط). للإنتاج شغّل backend/server.js.
const AUTH={
  cc:'+964',
  async api(path,body){
    if(!CONFIG.API_URL)return AUTH.demo(path,body);
    const r=await fetch(CONFIG.API_URL+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'error');return j},
  demo(path,b){return new Promise((res,rej)=>setTimeout(()=>{
    if(path==='/auth/send-otp'){const code=String(Math.floor(100000+Math.random()*900000));sessionStorage.setItem('otp',JSON.stringify({p:b.phone,code,exp:Date.now()+3e5}));return res({demo:true,code})}
    const o=JSON.parse(sessionStorage.getItem('otp')||'null');if(!o||o.p!==b.phone||o.exp<Date.now()||o.code!==b.code)return rej(new Error('bad'));
    sessionStorage.removeItem('otp');res({token:'demo-'+Date.now(),name:b.name||''})},500))},
  phone(raw,cc){const d=raw.replace(/\D/g,'').replace(/^0+/,'');return d.length>=8&&d.length<=11?cc+d:null},
  show(){const u=ls.get('user',null);if(u)return AUTH.account(u);AUTH.form('login')},
  account(u){open(`<h2 style="margin-top:0">${t('account')}</h2><div class="rows"><div><b>${t('name')}:</b> ${u.name||'-'}</div><div dir="ltr" style="text-align:start"><b>${t('phone')}:</b> ${u.phone}</div></div><button class="btn wa" data-out>${IC.out}${t('logout')}</button>`);
    $('[data-out]').onclick=()=>{ls.set('user',null);close(true);chrome()}},
  form(mode,err=''){
    open(`<div class="tabs"><button data-m="login" class="${mode==='login'?'on':''}">${t('login')}</button><button data-m="register" class="${mode==='register'?'on':''}">${t('register')}</button></div>
    ${mode==='register'?`<div class="fld n"><input id="an" placeholder="${t('name')}" autocomplete="name"></div>`:''}
    <div class="fld"><select id="cc">${['+964','+966','+971','+962','+965','+20','+90'].map(c=>`<option ${c===AUTH.cc?'selected':''}>${c}</option>`).join('')}</select><input id="ap" type="tel" inputmode="numeric" placeholder="7XX XXX XXXX" autocomplete="tel-national"></div>
    <div class="err" id="er">${err}</div><button class="btn red wa" id="go">${IC.wa}${t('sendOtp')}</button>`);
    document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>AUTH.form(b.dataset.m));
    $('#go').onclick=async()=>{const name=mode==='register'?$('#an').value.trim():'';AUTH.cc=$('#cc').value;const phone=AUTH.phone($('#ap').value,AUTH.cc);
      if(mode==='register'&&name.length<2)return $('#er').textContent=t('badName');if(!phone)return $('#er').textContent=t('badPhone');
      const b=$('#go');b.disabled=true;$('#er').textContent=t('wait');
      try{const r=await AUTH.api('/auth/send-otp',{phone,mode});AUTH.otp(phone,name,mode,r)}catch(e){b.disabled=false;$('#er').textContent=e.message==='error'?t('badOtp'):e.message}}},
  otp(phone,name,mode,r){
    open(`<h2 style="margin-top:0">${t('otpTitle')}</h2><p class="p">${t('otpSent')} <b dir="ltr">${phone}</b></p>
    ${r&&r.demo?`<div class="note">${t('demo')} <b dir="ltr">${r.code}</b></div>`:''}
    <div class="otp">${[0,1,2,3,4,5].map(i=>`<input inputmode="numeric" maxlength="1" ${i===0?'autocomplete="one-time-code"':''} aria-label="${i+1}">`).join('')}</div>
    <div class="err" id="er"></div><button class="btn red wa" id="vf" disabled>${t('verify')}</button>
    <div class="line" style="border:0"><button class="btn" id="rs" disabled></button><button class="btn" id="ed">${t('edit')}</button></div>`);
    const ins=[...document.querySelectorAll('.otp input')];const code=()=>ins.map(i=>i.value).join('');
    const upd=()=>{$('#vf').disabled=code().length<6};
    ins.forEach((el,i)=>{el.oninput=()=>{el.value=el.value.replace(/\D/g,'').slice(-1);if(el.value&&ins[i+1])ins[i+1].focus();upd();if(code().length===6)$('#vf').click()};
      el.onkeydown=e=>{if(e.key==='Backspace'&&!el.value&&ins[i-1]){ins[i-1].focus()}};
      el.onpaste=e=>{const d=(e.clipboardData.getData('text')||'').replace(/\D/g,'').slice(0,6);if(!d)return;e.preventDefault();[...d].forEach((c,k)=>ins[k].value=c);ins[Math.min(d.length,5)].focus();upd();if(d.length===6)$('#vf').click()}});
    ins[0].focus();
    let n=60;const rs=$('#rs');const tick=()=>{if($('#sheet').hidden||!rs.isConnected)return clearInterval(tm);if(n>0){rs.disabled=true;rs.textContent=`${t('resendIn')} ${n--}${t('sec')}`}else{rs.disabled=false;rs.textContent=t('resend');clearInterval(tm)}};
    const tm=setInterval(tick,1000);tick();
    rs.onclick=async()=>{rs.disabled=true;try{const x=await AUTH.api('/auth/send-otp',{phone,mode});AUTH.otp(phone,name,mode,x)}catch(e){$('#er').textContent=e.message}};
    $('#ed').onclick=()=>AUTH.form(mode);
    $('#vf').onclick=async()=>{const b=$('#vf');if(b.disabled)return;b.disabled=true;
      try{const x=await AUTH.api('/auth/verify-otp',{phone,code:code(),name,mode});ls.set('user',{name:x.name||name||phone,phone,token:x.token});close(true);chrome();window.onRoute&&window.onRoute()}
      catch(e){$('#er').textContent=t('badOtp');ins.forEach(i=>i.value='');ins[0].focus();upd()}}}
};
