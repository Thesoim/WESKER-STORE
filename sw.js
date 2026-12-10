// Service worker: استقبال إشعارات الحسابات الجديدة وفتح صفحة الحساب عند الضغط.
const API=(new URL(self.location.href).searchParams.get('api')||'').replace(/\/$/,'');
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let d={};try{d=event.data.json()}catch(e){d={body:event.data?event.data.text():''}}
  const icon=d.icon||new URL('icon-192.png',self.registration.scope).href;
  event.waitUntil(self.registration.showNotification(d.title||'WESKER STORE',{
    body:d.body||'تم نشر حساب جديد',icon,badge:icon,image:d.image||undefined,tag:d.tag||d.postId||'wesker-new',renotify:true,
    dir:'rtl',lang:'ar',vibrate:[120,60,120],timestamp:Date.now(),data:{url:d.url||self.registration.scope},
    actions:[{action:'open',title:'فتح الحساب'}]}))});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL((event.notification.data&&event.notification.data.url)||'./',self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){if(c.url===target&&'focus' in c)return c.focus()}
    for(const c of list){if('navigate' in c&&'focus' in c)return c.navigate(target).then(x=>x&&x.focus())}
    return self.clients.openWindow?self.clients.openWindow(target):undefined}))});
// عند تجدد الاشتراك من المتصفح: أعد الاشتراك وأرسله للخادم
self.addEventListener('pushsubscriptionchange',event=>{
  event.waitUntil((async()=>{try{const opts=(event.oldSubscription&&event.oldSubscription.options)||{userVisibleOnly:true};
    const sub=await self.registration.pushManager.subscribe(opts);
    if(API)await fetch(API+'/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)})}catch(e){}})())});
