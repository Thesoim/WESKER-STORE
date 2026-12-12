// خادم الموقع: حسابات بكود البريد، تعليقات (للأعضاء فقط)، تقييمات، مشاهدات.
// التشغيل: npm i && node server.js     (Render/Railway/VPS)
// المتغيرات: SECRET (نص عشوائي طويل)، ORIGIN (رابط موقعك)، SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
// ملاحظة: يقبل أي بريد بما فيها المؤقت (mohmal). التخزين في data.json — للإنتاج استخدم قاعدة بيانات.
const express=require('express'),cors=require('cors'),crypto=require('crypto'),fs=require('fs'),nodemailer=require('nodemailer'),webpush=require('web-push');
const {SECRET,ORIGIN='*',SMTP_HOST,SMTP_PORT=587,SMTP_USER,SMTP_PASS,MAIL_FROM,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,VAPID_SUBJECT='mailto:admin@weskerstore.com',ADMIN_NOTIFY_KEY}=process.env;
if(!SECRET||!SMTP_HOST){console.error('Set SECRET and SMTP_* variables');process.exit(1)}
const mail=nodemailer.createTransport({host:SMTP_HOST,port:+SMTP_PORT,secure:+SMTP_PORT===465,auth:{user:SMTP_USER,pass:SMTP_PASS}});
const app=express();app.set('trust proxy',1);app.use(express.json({limit:'4kb'}));app.use(cors({origin:ORIGIN}));
if(VAPID_PUBLIC_KEY&&VAPID_PRIVATE_KEY)webpush.setVapidDetails(VAPID_SUBJECT,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY);
let DB={n:0,users:{},comments:{},views:{},ratings:{},pushSubscriptions:[]};try{DB={...DB,...JSON.parse(fs.readFileSync('data.json'))}}catch{}
DB.pushSubscriptions=Array.isArray(DB.pushSubscriptions)?DB.pushSubscriptions:[];
// ---- Firebase Realtime Database: يُستخدم فقط لنظام الحجز والعدّ التنازلي (rentals/*): اسم اللعبة وصورتها والكود والمدة والحالة.
// يعمل عند ضبط FIREBASE_SERVICE_ACCOUNT. بدونه تُحفظ الحجوزات في data.json (وضع تطوير).
let fdb=null,fbReady=true,fbCounter=0,fbTimer=null;const fbSent=new Map();
const save=()=>{const c={...DB};if(fdb){delete c.orders;delete c.on}fs.writeFile('data.json',JSON.stringify(c),()=>{});if(fdb)queueSync()};
function queueSync(){if(fbTimer||!fbReady)return;fbTimer=setTimeout(async()=>{fbTimer=null;
  try{const upd={},sent=new Map();for(const[id,o]of Object.entries(DB.orders||{})){const j=JSON.stringify(o);if(fbSent.get(id)!==j){upd['rentals/orders/'+id]={...JSON.parse(j),gameName:o.title,imageUrl:o.image?`${SITE_URL}/${o.image}`:null};sent.set(id,j)}}
    if(DB.on!==fbCounter)upd['rentals/counter']=DB.on;
    if(Object.keys(upd).length){await fdb.ref().update(upd);sent.forEach((j,id)=>fbSent.set(id,j));fbCounter=DB.on}}
  catch(e){console.error('RTDB sync failed:',e.message);setTimeout(queueSync,5000)}},250)}
async function loadRentals(){if(!fdb)return;fbReady=false;
  try{const v=(await fdb.ref('rentals').once('value')).val()||{};const local=DB.orders||{};DB.orders=v.orders||local;
    DB.on=Math.max(+v.counter||0,+DB.on||0,...Object.keys(DB.orders).map(k=>+String(k).slice(1)||0));
    for(const[id,o]of Object.entries(v.orders||{}))fbSent.set(id,JSON.stringify(o));fbCounter=+v.counter||0;
    fbReady=true;queueSync();console.log('RTDB rentals loaded:',Object.keys(DB.orders).length)}
  catch(e){console.error('RTDB load failed:',e.message);process.exit(1)}}
const sign=b=>crypto.createHmac('sha256',SECRET).update(b).digest('base64url');
const token=id=>{const b=Buffer.from(JSON.stringify({id,exp:Date.now()+90*864e5})).toString('base64url');return b+'.'+sign(b)};
const byId=id=>Object.values(DB.users).find(u=>u.id===id);
function userFrom(req){const [b,s]=(req.headers.authorization||'').slice(7).split('.');if(!b||s!==sign(b))return null;let p;try{p=JSON.parse(Buffer.from(b,'base64url'))}catch{return null}const u=byId(p.id);return p.exp<Date.now()||!u?null:u}
function auth(req,res,next){const [b,s]=(req.headers.authorization||'').slice(7).split('.');if(!b||s!==sign(b))return res.status(401).json({error:'auth'});
  let p;try{p=JSON.parse(Buffer.from(b,'base64url'))}catch{return res.status(401).json({error:'auth'})}const u=byId(p.id);if(p.exp<Date.now()||!u)return res.status(401).json({error:'auth'});req.u=u;next()}
const hits=new Map();const limit=(k,max,ms)=>{const n=Date.now(),a=(hits.get(k)||[]).filter(x=>n-x<ms);if(a.length>=max)return false;hits.set(k,[...a,n]);return true};
const codes=new Map(),hm=(e,c)=>crypto.createHmac('sha256',SECRET).update(e+':'+c).digest('hex');
const okMail=e=>/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e||'')&&e.length<120;
app.post('/auth/send-code',async(req,res)=>{const e=String(req.body.email||'').trim().toLowerCase();if(!okMail(e))return res.status(400).json({error:'email'});
  if(!limit('m'+e,3,6e5)||!limit('i'+req.ip,10,6e5))return res.status(429).json({error:'slow'});
  const code=String(crypto.randomInt(100000,1000000));codes.set(e,{h:hm(e,code),exp:Date.now()+6e5,tries:0});
  try{await mail.sendMail({from:MAIL_FROM||SMTP_USER,to:e,subject:'WESKER STORE - كود التحقق',text:`كود التحقق: ${code}\nصالح لمدة 10 دقائق.`})}catch{return res.status(502).json({error:'mail'})}
  const u=DB.users[e];res.json({exists:!!u,name:u&&u.name})});
app.post('/auth/verify',(req,res)=>{const e=String(req.body.email||'').trim().toLowerCase(),c=codes.get(e);
  if(!c||c.exp<Date.now()||c.tries>=5)return res.status(400).json({error:'bad'});c.tries++;
  const a=Buffer.from(c.h),b=Buffer.from(hm(e,String(req.body.code)));if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return res.status(400).json({error:'bad'});
  let u=DB.users[e];if(!u){const n=String(req.body.name||'').trim();if(!/^[\p{L}\p{N} _.-]{3,20}$/u.test(n))return res.status(400).json({error:'name'});
    if(Object.values(DB.users).some(x=>x.name.toLowerCase()===n.toLowerCase()))return res.status(409).json({error:'taken'});u=DB.users[e]={id:'WK-'+String(++DB.n).padStart(6,'0'),name:n};save()}
  codes.delete(e);res.json({token:token(u.id),user:{id:u.id,name:u.name}})});
app.get('/stats',(req,res)=>{const r={};for(const[id,m]of Object.entries(DB.ratings)){const v=Object.values(m);if(v.length)r[id]={avg:v.reduce((a,b)=>a+b,0)/v.length,n:v.length}}res.json({views:DB.views,ratings:r})});
app.post('/view/:id',(req,res)=>{const id=req.params.id.slice(0,40);if(limit('v'+req.ip+id,1,36e5)){DB.views[id]=(DB.views[id]||0)+1;save()}res.json({ok:true})});
app.get('/rate/:id',auth,(req,res)=>res.json({stars:(DB.ratings[req.params.id]||{})[req.u.id]||0}));
app.post('/rate/:id',auth,(req,res)=>{const n=+req.body.stars;if(!(n>=1&&n<=5))return res.status(400).json({error:'bad'});(DB.ratings[req.params.id]=DB.ratings[req.params.id]||{})[req.u.id]=Math.round(n);save();res.json({ok:true})});
app.get('/comments/:g',auth,(req,res)=>res.json(DB.comments[req.params.g]||[]));
app.post('/comments/:g',auth,(req,res)=>{const tx=String(req.body.text||'').trim().slice(0,300);if(!tx)return res.status(400).json({error:'bad'});if(!limit('c'+req.u.id,1,1e4))return res.status(429).json({error:'slow'});
  const a=DB.comments[req.params.g]=DB.comments[req.params.g]||[];a.unshift({id:crypto.randomUUID(),uid:req.u.id,name:req.u.name,text:tx,ts:Date.now()});DB.comments[req.params.g]=a.slice(0,500);save();res.json({ok:true})});
app.delete('/comments/:g/:id',auth,(req,res)=>{const a=DB.comments[req.params.g]||[],c=a.find(x=>x.id===req.params.id);if(!c||c.uid!==req.u.id)return res.status(403).json({error:'forbidden'});DB.comments[req.params.g]=a.filter(x=>x!==c);save();res.json({ok:true})});

// ================= إشعارات الحسابات الجديدة (Web Push) =================
// يصل الإشعار لكل شخص فعّل الإشعارات، حتى والموقع مغلق. HTTPS + مفاتيح VAPID مطلوبة.
// آليتان تعملان معاً دون تكرار:
//  1) مراقب تلقائي: كل دقيقة يقرأ data/posts.json من الموقع المنشور، وأي منشور جديد يُرسل له إشعار فوراً (لا يحتاج إعداد في تطبيق الأدمن).
//  2) /push/notify: يستدعيه تطبيق الأدمن اختيارياً (مع x-admin-key).
const SITE_URL=(process.env.SITE_URL||'https://weskerstore.com').replace(/\/$/,'');
const POSTS_URL=process.env.POSTS_URL||SITE_URL+'/data/posts.json';
const pushOn=()=>!!(VAPID_PUBLIC_KEY&&VAPID_PRIVATE_KEY);
DB.notified=DB.notified||{};
const adminOk=req=>{const a=Buffer.from(String(req.get('x-admin-key')||'')),b=Buffer.from(String(ADMIN_NOTIFY_KEY||''));return b.length>0&&a.length===b.length&&crypto.timingSafeEqual(a,b)};
async function broadcast(msg){
  if(!pushOn())return {sent:0,expired:0,total:0};
  const payload=JSON.stringify(msg),subs=[...DB.pushSubscriptions];let sent=0,expired=0;
  for(let i=0;i<subs.length;i+=50){
    await Promise.all(subs.slice(i,i+50).map(async sub=>{try{await webpush.sendNotification(sub,payload,{TTL:86400,urgency:'high',topic:String(msg.tag||'wesker').replace(/[^A-Za-z0-9_-]/g,'').slice(0,32)||undefined});sent++}
      catch(e){if(e.statusCode===404||e.statusCode===410){DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==sub.endpoint);expired++}}}))}
  if(expired)save();return {sent,expired,total:subs.length}}
const money=n=>Number(n).toLocaleString('en')+' د.ع';
function postMsg(p){const prices=(p.accounts||[]).flatMap(a=>[a.rent,a.sale]).filter(Boolean);
  return {title:'حساب جديد: '+String(p.title).slice(0,60),body:`${(p.platform||[]).join('/')}${prices.length?' · من '+money(Math.min(...prices)):''}`,
    url:`${SITE_URL}/games/${p.id}.html`,image:p.images&&p.images[0]?`${SITE_URL}/${p.images[0]}`:undefined,postId:p.id,tag:'wesker-'+p.id}}
async function notifyPost(p){if(DB.notified[p.id])return null;DB.notified[p.id]=1;save();return broadcast(postMsg(p))}
let LAST_POSTS=null;
async function loadPostsCache(){try{const r=await fetch(POSTS_URL+'?t='+Date.now(),{headers:{'Cache-Control':'no-cache'}});if(r.ok){const j=await r.json();LAST_POSTS=j.posts||[]}}catch(e){}return LAST_POSTS}
let watching=false;
async function watch(){if(watching)return;watching=true;
  try{const posts=await loadPostsCache();if(!posts||!pushOn())return;
    if(!DB.watchInit){posts.forEach(p=>DB.notified[p.id]=1);DB.watchInit=1;save();return}  // أول تشغيل: لا نرسل عن المنشورات القديمة
    const fresh=posts.filter(p=>!DB.notified[p.id]).sort((a,b)=>(a.created||0)-(b.created||0));
    for(const p of fresh.slice(-5))await notifyPost(p);
    fresh.slice(0,-5).forEach(p=>DB.notified[p.id]=1);if(fresh.length)save();
  }catch(e){}finally{watching=false}}
setInterval(watch,60000);setTimeout(watch,5000);
app.get('/push/public-key',(req,res)=>{if(!pushOn())return res.status(503).json({error:'push_not_configured'});res.json({publicKey:VAPID_PUBLIC_KEY})});
app.post('/push/subscribe',(req,res)=>{
  if(!pushOn())return res.status(503).json({error:'push_not_configured'});
  if(!limit('ps'+req.ip,30,6e5))return res.status(429).json({error:'slow'});
  const sub=req.body||{};
  if(!sub.endpoint||!/^https:\/\//.test(sub.endpoint)||String(sub.endpoint).length>600||!sub.keys||!sub.keys.p256dh||!sub.keys.auth)return res.status(400).json({error:'subscription'});
  DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==sub.endpoint);
  const who=userFrom(req);DB.pushSubscriptions.push({endpoint:sub.endpoint,expirationTime:sub.expirationTime||null,keys:sub.keys,at:Date.now(),uid:who?who.id:null});
  if(DB.pushSubscriptions.length>200000)DB.pushSubscriptions.shift();
  save();res.json({ok:true})});
app.delete('/push/subscribe',(req,res)=>{const ep=String(req.body&&req.body.endpoint||'');DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==ep);save();res.json({ok:true})});
app.get('/push/stats',(req,res)=>{if(!adminOk(req))return res.status(401).json({error:'admin_auth'});res.json({subscribers:DB.pushSubscriptions.length,watching:pushOn(),site:SITE_URL})});
// يستدعيه الأدمن: يرسل فوراً أو بعد delay ثانية (لانتظار نشر GitHub Pages). التكرار يُمنع تلقائياً بحسب postId.
app.post('/push/notify',async(req,res)=>{
  if(!adminOk(req))return res.status(401).json({error:'admin_auth'});
  if(!pushOn())return res.status(503).json({error:'push_not_configured'});
  const b=req.body||{},url=String(b.url||SITE_URL+'/').slice(0,500);
  if(!url.startsWith(SITE_URL+'/'))return res.status(400).json({error:'url'});
  const msg={title:String(b.title||'WESKER STORE').slice(0,80),body:String(b.body||'تم نشر حساب جديد').slice(0,140),url,postId:String(b.postId||'').slice(0,60),tag:'wesker-'+(String(b.postId||'')||Date.now()),image:/^https:\/\//.test(b.image||'')?String(b.image).slice(0,500):undefined};
  const delay=Math.max(0,Math.min(300,+b.delay||0));
  const go=async()=>{if(msg.postId){if(DB.notified[msg.postId])return {skipped:true};DB.notified[msg.postId]=1;save()}return broadcast(msg)};
  if(delay){setTimeout(()=>go().catch(()=>{}),delay*1000);return res.json({ok:true,scheduled:delay,total:DB.pushSubscriptions.length})}
  res.json({ok:true,...await go()})});

// ================= الحجوزات وأكواد تفعيل الإيجار =================
// طلب حجز (pending) -> الأدمن يؤكد ويولّد كود فريد (confirmed) -> المستخدم يدخل الكود فيبدأ العد (active) -> ينتهي (ended) + إشعارات.
DB.orders=DB.orders||{};DB.on=DB.on||0;DB.adminDevices=DB.adminDevices||[];
const PENDING_TTL=(+process.env.PENDING_TTL_HOURS||12)*36e5,CODE_TTL=(+process.env.CODE_TTL_HOURS||48)*36e5,ADMIN_URL=(process.env.ADMIN_URL||'').replace(/\/$/,'');
const KINDS=['primary','primary_ps4','secondary'],liveSt=o=>['pending','confirmed','active'].includes(o.status);
const admin=(req,res,next)=>adminOk(req)?next():res.status(401).json({error:'admin_auth'});
const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,''),fmtCode=c=>c?c.slice(0,4)+'-'+c.slice(4):null;
const genCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',used=new Set(Object.values(DB.orders).map(o=>o.code).filter(Boolean));let c;do{c=Array.from(crypto.randomBytes(8),b=>A[b%A.length]).join('')}while(used.has(c));return c};
const pubO=o=>({id:o.id,postId:o.postId,kind:o.kind,title:o.title,plat:o.plat,price:o.price,image:o.image,rentTime:o.rentTime,status:o.status,created:o.created,durationMs:o.durationMs||null,startedAt:o.startedAt||null,endsAt:o.endsAt||null,endedAt:o.endedAt||null,locked:!!(o.lockUntil&&o.lockUntil>Date.now())});
const admO=o=>({...pubO(o),uid:o.uid,uname:o.uname,code:fmtCode(o.code),link:o.code?`${SITE_URL}/index.html#code=${fmtCode(o.code)}`:null,codeUsed:!!o.codeUsed,codeExp:o.codeExp||null,confirmedAt:o.confirmedAt||null});
let fcm=null;try{if(process.env.FIREBASE_SERVICE_ACCOUNT){const fa=require('firebase-admin');fa.initializeApp({credential:fa.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),databaseURL:process.env.FIREBASE_DATABASE_URL||'https://wesker-store-default-rtdb.firebaseio.com'});fcm=fa.messaging();fdb=fa.database()}}catch(e){console.error('Firebase init failed:',e.message)}
async function sendFcm(token,m){try{await fcm.send({token,notification:{title:m.title,body:m.body},data:Object.fromEntries(Object.entries(m.data||{}).map(([k,v])=>[k,String(v)])),android:{priority:'high',notification:{channelId:'orders',tag:m.tag}}});return true}catch(e){return /not-registered|invalid-argument|invalid-registration/.test((e.code||'')+(e.message||''))?'dead':false}}
async function pushAdmins(m){const dead=[];const w=pushOn()?DB.adminDevices.filter(d=>d.type==='web'):[],f=fcm?DB.adminDevices.filter(d=>d.type==='fcm'):[];
  const payload=JSON.stringify({title:m.title,body:m.body,url:ADMIN_URL?`${ADMIN_URL}#order=${m.data.orderId}`:undefined,tag:`adm-${m.data.type}-${m.data.orderId}`,orderId:m.data.orderId,type:m.data.type,admin:1});
  await Promise.all([...w.map(async d=>{try{await webpush.sendNotification(d.sub,payload,{TTL:86400,urgency:'high'})}catch(e){if(e.statusCode===404||e.statusCode===410)dead.push(d)}}),...f.map(async d=>{if(await sendFcm(d.token,{...m,tag:`adm-${m.data.type}-${m.data.orderId}`})==='dead')dead.push(d)})]);
  if(dead.length){DB.adminDevices=DB.adminDevices.filter(d=>!dead.includes(d));save()}}
async function pushUser(uid,m){if(!pushOn())return;const payload=JSON.stringify(m);const subs=DB.pushSubscriptions.filter(x=>x.uid===uid);let ch=false;
  await Promise.all(subs.map(async sub=>{try{await webpush.sendNotification(sub,payload,{TTL:86400,urgency:'high'})}catch(e){if(e.statusCode===404||e.statusCode===410){DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==sub.endpoint);ch=true}}}));if(ch)save()}
function finish(o,why){o.status='ended';o.endedAt=Date.now();save();
  pushUser(o.uid,{title:'انتهى الإيجار',body:`انتهى إيجار حساب ${o.title}`,url:`${SITE_URL}/index.html#orders`,tag:'order-'+o.id}).catch(()=>{});
  pushAdmins({title:'انتهى حجز',body:`${o.title} · ${o.uname} (${o.id})`,data:{type:'ended',orderId:o.id}}).catch(()=>{})}
function tick(){if(!fbReady)return;const n=Date.now();let ch=false;for(const o of Object.values(DB.orders)){
  if(o.status==='active'&&o.endsAt<=n)finish(o);
  else if((o.status==='pending'&&n-o.created>PENDING_TTL)||(o.status==='confirmed'&&o.codeExp<n)){o.status='expired';o.endedAt=n;ch=true}}
  if(ch)save()}
setInterval(tick,15000);
app.get('/holds',(req,res)=>{const h={};for(const o of Object.values(DB.orders)){if(!liveSt(o))continue;h[o.postId+':'+o.kind]=o.status==='active'?{s:'active',until:o.endsAt}:{s:'pending'}}res.json({now:Date.now(),holds:h})});
app.post('/orders',auth,async(req,res)=>{const b=req.body||{},kind=String(b.kind||''),pid=String(b.postId||'').slice(0,60);
  if(!pid||!KINDS.includes(kind))return res.status(400).json({error:'bad'});
  if(!limit('o'+req.u.id,6,36e5))return res.status(429).json({error:'slow'});
  const posts=await loadPostsCache();let t={title:String(b.title||'').slice(0,80),plat:String(b.plat||'').slice(0,20),price:Math.max(0,+b.price||0),image:String(b.image||'').slice(0,300),rentTime:String(b.rentTime||'').slice(0,40)};
  if(posts){const p=posts.find(x=>x.id===pid),a=p&&(p.accounts||[]).find(x=>x.kind===kind);if(!p||!a||!a.rent)return res.status(404).json({error:'notfound'});
    if(a.status==='reserved'&&(!a.until||a.until>Date.now()||a.autoRelease===false))return res.status(409).json({error:'taken'});
    t={title:p.title,plat:kind==='primary_ps4'?'PS4':(p.platform||[]).join('/'),price:a.rent,image:(p.images&&p.images[0])||'',rentTime:p.rentTime||''}}
  const all=Object.values(DB.orders);
  if(all.some(o=>liveSt(o)&&o.postId===pid&&o.kind===kind))return res.status(409).json({error:'taken'});
  if(all.filter(o=>o.uid===req.u.id&&liveSt(o)).length>=3)return res.status(429).json({error:'limit'});
  const id='R'+String(++DB.on).padStart(4,'0');const o=DB.orders[id]={id,uid:req.u.id,uname:req.u.name,postId:pid,kind,...t,status:'pending',created:Date.now(),code:null,tries:0};save();
  pushAdmins({title:'طلب حجز جديد',body:`${o.title} · ${o.uname} (${id})`,data:{type:'new',orderId:id}}).catch(()=>{});
  res.json({ok:true,order:pubO(o)})});
app.get('/orders',auth,(req,res)=>res.json({now:Date.now(),orders:Object.values(DB.orders).filter(o=>o.uid===req.u.id).sort((a,b)=>b.created-a.created).map(pubO)}));
app.post('/orders/:id/cancel',auth,(req,res)=>{const o=DB.orders[req.params.id];if(!o||o.uid!==req.u.id)return res.status(404).json({error:'notfound'});
  if(!['pending','confirmed'].includes(o.status))return res.status(400).json({error:'state'});o.status='cancelled';o.endedAt=Date.now();save();res.json({ok:true})});
app.post('/orders/:id/activate',auth,(req,res)=>{const o=DB.orders[req.params.id];if(!o||o.uid!==req.u.id)return res.status(404).json({error:'notfound'});
  if(o.codeUsed||o.status==='active'||o.status==='ended')return res.status(409).json({error:'used'});
  if(o.status!=='confirmed')return res.status(400).json({error:'notconfirmed'});
  if(o.lockUntil&&o.lockUntil>Date.now())return res.status(429).json({error:'locked'});
  if(o.codeExp<Date.now()){o.status='expired';o.endedAt=Date.now();save();return res.status(400).json({error:'expired'})}
  const g=Buffer.from(normCode(req.body.code)),r=Buffer.from(o.code||'');
  if(!g.length||g.length!==r.length||!crypto.timingSafeEqual(g,r)){o.tries=(o.tries||0)+1;let left=5-o.tries;if(o.tries>=5){o.lockUntil=Date.now()+15*6e4;o.tries=0;left=0}save();return res.status(400).json({error:'bad',left})}
  o.status='active';o.codeUsed=true;o.startedAt=Date.now();o.endsAt=o.startedAt+o.durationMs;save();res.json({ok:true,now:Date.now(),order:pubO(o)})});

// الأدمن يُنشئ حجزاً يدوياً: يحدد الحساب وعدد الأيام -> يظهر كود. يعطيه للشخص فيدخله في «طلباتي» ويبدأ العد عنده.
app.post('/admin/orders',admin,async(req,res)=>{const b=req.body||{},kind=String(b.kind||''),pid=String(b.postId||'').slice(0,60);
  if(!pid||!KINDS.includes(kind))return res.status(400).json({error:'bad'});
  const d=Math.max(0,Math.min(365,+b.days||0)),h=Math.max(0,Math.min(23,+b.hours||0)),ms=(d*24+h)*36e5;if(ms<36e5)return res.status(400).json({error:'duration'});
  const posts=await loadPostsCache();const p=posts&&posts.find(x=>x.id===pid),a=p&&(p.accounts||[]).find(x=>x.kind===kind);if(!p||!a)return res.status(404).json({error:'notfound'});
  if(a.status==='reserved'&&(!a.until||a.until>Date.now()||a.autoRelease===false))return res.status(409).json({error:'taken'});
  if(Object.values(DB.orders).some(o=>liveSt(o)&&o.postId===pid&&o.kind===kind))return res.status(409).json({error:'taken'});
  const id='R'+String(++DB.on).padStart(4,'0');
  const o=DB.orders[id]={id,uid:null,uname:'',postId:pid,kind,title:p.title,plat:kind==='primary_ps4'?'PS4':(p.platform||[]).join('/'),price:+a.rent||+a.sale||0,image:(p.images&&p.images[0])||'',rentTime:p.rentTime||'',status:'confirmed',created:Date.now(),confirmedAt:Date.now(),durationMs:ms,code:genCode(),codeExp:Date.now()+CODE_TTL,tries:0,manual:true};
  save();res.json({ok:true,order:admO(o)})});
// المستخدم يدخل الكود أو يفتح الرابط: lookup يعرض تفاصيل الحساب دون بدء العد، وredeem («متابعة») يبدأ الإيجار والعد.
// الكود لحجز واحد ولمرة واحدة. 8 محاولات خاطئة خلال 15 دقيقة = قفل مؤقت.
const rdFails=new Map(),RD_WIN=15*6e4,RD_MAX=8;
const rdLocked=uid=>(rdFails.get(uid)||[]).filter(x=>Date.now()-x<RD_WIN).length>=RD_MAX;
const rdFail=uid=>rdFails.set(uid,[...(rdFails.get(uid)||[]).filter(x=>Date.now()-x<RD_WIN),Date.now()]);
function findUsable(req,res,code){
  if(rdLocked(req.u.id)){res.status(429).json({error:'locked'});return null}
  const c=normCode(code);if(c.length!==8){rdFail(req.u.id);res.status(400).json({error:'bad'});return null}
  const o=Object.values(DB.orders).find(x=>x.code===c);
  if(!o||(o.uid&&o.uid!==req.u.id)){rdFail(req.u.id);res.status(400).json({error:'bad'});return null}
  if(o.codeUsed||o.status==='active'||o.status==='ended'){res.status(409).json({error:'used'});return null}
  if(o.status!=='confirmed'){res.status(400).json({error:'bad'});return null}
  if(o.codeExp<Date.now()){o.status='expired';o.endedAt=Date.now();save();res.status(400).json({error:'expired'});return null}
  return o}
app.get('/orders/lookup',auth,(req,res)=>{const o=findUsable(req,res,req.query.code);if(o)res.json({ok:true,order:pubO(o)})});
app.post('/orders/redeem',auth,(req,res)=>{const o=findUsable(req,res,req.body.code);if(!o)return;
  o.uid=req.u.id;o.uname=req.u.name;o.status='active';o.codeUsed=true;o.startedAt=Date.now();o.endsAt=o.startedAt+o.durationMs;save();
  res.json({ok:true,now:Date.now(),order:pubO(o)})});
// ----- إدارة (x-admin-key) -----
app.get('/admin/orders',admin,(req,res)=>res.json({now:Date.now(),orders:Object.values(DB.orders).sort((a,b)=>b.created-a.created).slice(0,400).map(admO)}));
app.post('/admin/orders/:id/confirm',admin,(req,res)=>{const o=DB.orders[req.params.id];if(!o||!['pending','confirmed'].includes(o.status))return res.status(400).json({error:'state'});
  const d=Math.max(0,Math.min(365,+req.body.days||0)),h=Math.max(0,Math.min(23,+req.body.hours||0)),ms=(d*24+h)*36e5;if(ms<36e5)return res.status(400).json({error:'duration'});
  o.durationMs=ms;o.code=genCode();o.codeExp=Date.now()+CODE_TTL;o.status='confirmed';o.confirmedAt=Date.now();o.tries=0;o.lockUntil=0;save();res.json({ok:true,order:admO(o)})});
app.post('/admin/orders/:id/cancel',admin,(req,res)=>{const o=DB.orders[req.params.id];if(!o||!liveSt(o))return res.status(400).json({error:'state'});o.status='cancelled';o.endedAt=Date.now();save();res.json({ok:true})});
app.post('/admin/orders/:id/end',admin,(req,res)=>{const o=DB.orders[req.params.id];if(!o||o.status!=='active')return res.status(400).json({error:'state'});finish(o);res.json({ok:true})});
app.post('/admin/devices',admin,(req,res)=>{const b=req.body||{};
  if(b.type==='fcm'&&typeof b.token==='string'&&b.token.length>20&&b.token.length<400){DB.adminDevices=DB.adminDevices.filter(d=>d.token!==b.token);DB.adminDevices.push({type:'fcm',token:b.token,at:Date.now()})}
  else if(b.type==='web'&&b.sub&&/^https:\/\//.test(b.sub.endpoint||'')&&b.sub.keys){DB.adminDevices=DB.adminDevices.filter(d=>!(d.sub&&d.sub.endpoint===b.sub.endpoint));DB.adminDevices.push({type:'web',sub:{endpoint:b.sub.endpoint,keys:b.sub.keys},at:Date.now()})}
  else return res.status(400).json({error:'bad'});save();res.json({ok:true,devices:DB.adminDevices.length})});
app.delete('/admin/devices',admin,(req,res)=>{const k=String((req.body||{}).id||'');DB.adminDevices=DB.adminDevices.filter(d=>d.token!==k&&!(d.sub&&d.sub.endpoint===k));save();res.json({ok:true})});
app.get('/health',(req,res)=>res.json({ok:true}));

loadRentals().then(()=>app.listen(process.env.PORT||3000,()=>console.log('API up')));
