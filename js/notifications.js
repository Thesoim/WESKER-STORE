// الإشعارات: Web Push حقيقي عبر الخادم (يصل حتى والموقع مغلق) + بديل محلي أثناء فتح الموقع.
// - طلب التفعيل بنافذة عائمة عند أول زيارة (وتذكير بعد 3 أيام إذا اختار لاحقاً)
// - إدارة التفعيل/الإيقاف من الإعدادات
// - إعادة مزامنة الاشتراك عند كل زيارة حتى لا يضيع المشترك
const NF={
  K:'wk-notify',
  api:()=>(CONFIG.API_URL||'').replace(/\/$/,''),
  supported:()=>'Notification' in window&&'serviceWorker' in navigator&&window.isSecureContext,
  canPush:()=>NF.supported()&&'PushManager' in window&&!!NF.api(),
  get(){return ls.get(NF.K,null)},
  set(v){ls.set(NF.K,v)},
  enabled:()=>NF.supported()&&Notification.permission==='granted'&&NF.get()==='on',
  pushActive:false,
  bytes(v){const raw=atob((v+'='.repeat((4-v.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))},
  async reg(){if(!NF.supported())return null;try{return await navigator.serviceWorker.register(BASE+'sw.js?api='+encodeURIComponent(NF.api()),{scope:BASE||'./'})}catch(e){return null}},
  async subscribe(){
    if(!NF.canPush())return false;const reg=await NF.reg();if(!reg)return false;await navigator.serviceWorker.ready;
    try{const kr=await fetch(NF.api()+'/push/public-key');if(!kr.ok)return false;const {publicKey}=await kr.json();if(!publicKey)return false;
      let sub=await reg.pushManager.getSubscription();
      const mk=()=>reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:NF.bytes(publicKey)});
      if(!sub)sub=await mk();
      let r=await fetch(NF.api()+'/push/subscribe',{method:'POST',headers:AUTH.headers(),body:JSON.stringify(sub)});
      if(!r.ok&&r.status===400){await sub.unsubscribe();sub=await mk();r=await fetch(NF.api()+'/push/subscribe',{method:'POST',headers:AUTH.headers(),body:JSON.stringify(sub)})}
      NF.pushActive=r.ok;return r.ok}catch(e){console.warn('push:',e);return false}},
  async unsubscribe(){try{const reg=await navigator.serviceWorker.getRegistration(BASE||'./');const sub=reg&&await reg.pushManager.getSubscription();
      if(sub){if(NF.api())fetch(NF.api()+'/push/subscribe',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})}).catch(()=>{});await sub.unsubscribe()}}catch(e){}NF.pushActive=false},
  async enable(){
    if(!NF.supported()){toast(t('notifNA'));return false}
    const p=await Notification.requestPermission();NF.hidePrompt();
    if(p!=='granted'){NF.set('off');toast(t('notifDenied'));return false}
    NF.set('on');const ok=await NF.subscribe();if(!ok)NF.startPolling();toast(t('notifOn'));NF.show(t('notifTestT'),t('notifTestB'),new URL(BASE+'index.html',location.href).href,'wk-welcome');NF.refreshSettings();return true},
  async disable(){NF.set('off');NF.stopPolling();await NF.unsubscribe();toast(t('notifOff'));NF.refreshSettings()},
  async toggle(){if(NF.enabled())return NF.disable();if(NF.supported()&&Notification.permission==='denied')return toast(t('notifDenied'));return NF.enable()},
  async show(title,body,url,tag,image){try{const r=await navigator.serviceWorker.ready;await r.showNotification(title,{body,icon:BASE+'icon-192.png',badge:BASE+'icon-192.png',image:image||undefined,tag,renotify:true,dir:'rtl',lang:'ar',vibrate:[120,60,120],data:{url}})}catch(e){}},
  /* ----- بديل محلي: يعمل عند فتح الموقع ----- */
  seen(){return new Set(ls.get('wk-seen',[]))},
  remember(ids){ls.set('wk-seen',[...new Set([...ls.get('wk-seen',[]),...ids])].slice(-400))},
  async diff(items,first){const had=ls.get('wk-seen',null)!==null;const seen=NF.seen();const fresh=items.filter(p=>!seen.has(p.id));NF.remember(items.map(p=>p.id));
    if(!had||!fresh.length||!NF.enabled()||NF.pushActive)return;
    if(fresh.length===1){const p=fresh[0];NF.show(t('notifNewOne')+': '+p.title,plats(p),new URL(BASE+'games/'+p.id+'.html',location.href).href,'wesker-'+p.id,p.images&&p.images[0]?new URL(BASE+p.images[0],location.href).href:undefined)}
    else NF.show('WESKER STORE',fresh.length+' '+t('notifMany'),new URL(BASE+'index.html',location.href).href,'wesker-many')},
  timer:null,
  startPolling(){if(NF.timer)return;NF.timer=setInterval(NF.poll,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)NF.poll()})},
  stopPolling(){clearInterval(NF.timer);NF.timer=null},
  async poll(){if(document.hidden||!NF.enabled()||NF.pushActive)return;try{const r=await fetch(BASE+'data/posts.json?n='+Date.now(),{cache:'no-store'});if(!r.ok)return;const d=await r.json();NF.diff(d.posts||[])}catch(e){}},
  /* ----- واجهة ----- */
  hidePrompt(){const p=document.getElementById('np');if(p)p.remove()},
  prompt(){
    if(!NF.supported()||document.getElementById('np')||Notification.permission!=='default')return;
    if(NF.get()==='on'||NF.get()==='off')return;if(Date.now()-ls.get('wk-notify-later',0)<3*864e5)return;
    setTimeout(()=>{if(document.getElementById('np')||Notification.permission!=='default')return;const d=document.createElement('div');d.id='np';d.setAttribute('role','dialog');
      d.innerHTML=`<span class="np-i">${IC.bell}</span><div class="np-t"><b>${t('notifTitle')}</b><small>${t('notifTxt')}</small></div><div class="np-b"><button class="btn red" data-np="yes">${t('notifEnable')}</button><button class="btn" data-np="no">${t('notifLater')}</button></div>`;document.body.appendChild(d)},2500)},
  settingsHTML(){
    let st,btn='',hint='';
    if(!NF.supported()){st=t('notifNA');hint=`<p>${t('notifIOS')}</p>`}
    else if(Notification.permission==='denied')st=t('notifDenied');
    else if(NF.enabled()){st=t('notifOn');btn=`<button class="btn" data-np="toggle">${t('turnOff')}</button>`;if(!NF.canPush())hint=`<p>${t('notifPollOnly')}</p>`}
    else{st=t('notifOff');btn=`<button class="btn red" data-np="toggle">${t('turnOn')}</button>`}
    return `<h2 style="margin-top:22px">${t('setNotif')}</h2><div class="nset"><div class="row"><b>${IC.bell}${st}</b>${btn}</div>${hint}</div>`},
  refreshSettings(){if(window.PAGE==='index'&&S.route==='set'&&window.onRoute)window.onRoute()},
  async init(posts){
    try{const old=localStorage.getItem('wesker-notify-choice');if(old&&NF.get()===null){NF.set(old==='on'?'on':old==='off'?'off':null);localStorage.removeItem('wesker-notify-choice')}}catch(e){}
    if(NF.supported())NF.reg();
    if(NF.enabled()){const ok=await NF.subscribe();if(!ok)NF.startPolling()}
    NF.diff(posts||POSTS||[]);NF.prompt()}
};
function initNotifications(){NF.init(typeof POSTS!=='undefined'?POSTS:[])}
document.addEventListener('click',e=>{const b=e.target.closest('[data-np]');if(!b)return;const a=b.dataset.np;
  if(a==='yes')NF.enable();else if(a==='no'){ls.set('wk-notify-later',Date.now());NF.hidePrompt()}else if(a==='toggle')NF.toggle()});
