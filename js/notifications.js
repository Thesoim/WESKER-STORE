// إشعارات الحسابات الجديدة: Web Push عند ربط الخادم، وفحص دوري بديل أثناء فتح الموقع.
const NOTIFY_KEY='wesker-notify-choice';
function notificationPromptHTML(){
  if(!('Notification' in window)||localStorage.getItem(NOTIFY_KEY)||Notification.permission==='denied')return '';
  return `<section class="notify-prompt"><span class="notify-icon">♢</span><div><b>${t('enableNotifications')}</b><small>${t('notificationText')}</small></div><button class="btn red" data-notify-enable>${t('enableNotifications')}</button><button class="notify-close" data-notify-hide aria-label="${t('close')}">×</button></section>`;
}
function b64ToBytes(value){const pad='='.repeat((4-value.length%4)%4),raw=atob((value+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
async function setupPush(){
  const api=(CONFIG.API_URL||'').replace(/\/$/,'');
  if(!api||!('serviceWorker' in navigator)||!('PushManager' in window))return false;
  try{const reg=await navigator.serviceWorker.register(BASE+'sw.js',{scope:BASE||'./'});const keyRes=await fetch(api+'/push/public-key');if(!keyRes.ok)return false;const {publicKey}=await keyRes.json();if(!publicKey)return false;
    let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToBytes(publicKey)});
    const r=await fetch(api+'/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)});return r.ok;
  }catch(e){console.warn('Push setup:',e);return false}
}
let _notifyBaseline=null,_notifyTimer=null;
function startNotificationPolling(){if(_notifyTimer)return;_notifyBaseline=new Set((POSTS||[]).map(p=>p.id));_notifyTimer=setInterval(async()=>{if(document.hidden||!('Notification' in window)||Notification.permission!=='granted')return;try{const r=await fetch(BASE+'data/posts.json?notify='+Date.now(),{cache:'no-store'});if(!r.ok)return;const data=await r.json(),items=data.posts||[];const fresh=items.filter(p=>!_notifyBaseline.has(p.id));_notifyBaseline=new Set(items.map(p=>p.id));fresh.slice(0,5).reverse().forEach(p=>new Notification('WESKER STORE · حساب جديد',{body:p.title,icon:BASE+'images/site-bg.webp',tag:'wesker-'+p.id,data:{url:BASE+'games/'+p.id+'.html'}}));}catch(e){}}
  ,60000)}
async function enableNotifications(){
  if(!('Notification' in window))return toast(t('notificationsBlocked'));
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){localStorage.setItem(NOTIFY_KEY,'off');refreshNotificationPrompt();return toast(t('notificationsBlocked'))}
  localStorage.setItem(NOTIFY_KEY,'on');const ready=await setupPush();if(!ready)startNotificationPolling();refreshNotificationPrompt();toast(t('notificationsEnabled'));
}
function refreshNotificationPrompt(){document.querySelectorAll('.notify-prompt').forEach(x=>x.remove());const h=notificationPromptHTML();if(!h)return;if(window.PAGE==='index'&&S.route==='home'){const r=$('#res');if(r)r.insertAdjacentHTML('afterbegin',h)}else if(window.PAGE==='game'){const article=$('.post');if(article)article.insertAdjacentHTML('beforebegin',h)}}
function initNotifications(){if(!('Notification' in window))return;if(Notification.permission==='granted'&&localStorage.getItem(NOTIFY_KEY)==='on'){setupPush().then(ready=>{if(!ready)startNotificationPolling()}).catch(()=>startNotificationPolling())}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-notify-enable],[data-notify-hide]');if(!b)return;if(b.hasAttribute('data-notify-enable'))enableNotifications();else{localStorage.setItem(NOTIFY_KEY,'later');refreshNotificationPrompt()}});
