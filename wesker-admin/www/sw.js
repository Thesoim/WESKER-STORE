// عامل خدمة بسيط لتطبيق الأدمن (يجعل الصفحة قابلة للتثبيت كتطبيق).
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
