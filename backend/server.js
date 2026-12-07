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
const save=()=>fs.writeFile('data.json',JSON.stringify(DB),()=>{});
const sign=b=>crypto.createHmac('sha256',SECRET).update(b).digest('base64url');
const token=id=>{const b=Buffer.from(JSON.stringify({id,exp:Date.now()+90*864e5})).toString('base64url');return b+'.'+sign(b)};
const byId=id=>Object.values(DB.users).find(u=>u.id===id);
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

// إشعارات الحسابات الجديدة عبر Web Push. يتطلب HTTPS ومفاتيح VAPID.
app.get('/push/public-key',(req,res)=>{
  if(!VAPID_PUBLIC_KEY||!VAPID_PRIVATE_KEY)return res.status(503).json({error:'push_not_configured'});
  res.json({publicKey:VAPID_PUBLIC_KEY});
});
app.post('/push/subscribe',(req,res)=>{
  if(!VAPID_PUBLIC_KEY||!VAPID_PRIVATE_KEY)return res.status(503).json({error:'push_not_configured'});
  const sub=req.body||{};
  if(!sub.endpoint||!/^https:\/\//.test(sub.endpoint)||!sub.keys||!sub.keys.p256dh||!sub.keys.auth)return res.status(400).json({error:'subscription'});
  DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==sub.endpoint);
  DB.pushSubscriptions.push({endpoint:sub.endpoint,expirationTime:sub.expirationTime||null,keys:sub.keys});
  save();res.json({ok:true});
});
app.delete('/push/subscribe',(req,res)=>{
  const endpoint=String(req.body&&req.body.endpoint||'');
  DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==endpoint);save();res.json({ok:true});
});
app.post('/push/notify',async(req,res)=>{
  const supplied=Buffer.from(String(req.get('x-admin-key')||''));
  const expected=Buffer.from(String(ADMIN_NOTIFY_KEY||''));
  if(!expected.length||supplied.length!==expected.length||!crypto.timingSafeEqual(supplied,expected))return res.status(401).json({error:'admin_auth'});
  if(!VAPID_PUBLIC_KEY||!VAPID_PRIVATE_KEY)return res.status(503).json({error:'push_not_configured'});
  const body={title:String(req.body.title||'WESKER STORE').slice(0,80),body:String(req.body.body||'تم نشر حساب جديد').slice(0,140),url:String(req.body.url||'https://weskerstore.com/').slice(0,500),postId:String(req.body.postId||'').slice(0,60)};
  if(!/^https:\/\/weskerstore\.com\//.test(body.url))return res.status(400).json({error:'url'});
  const payload=JSON.stringify({...body,tag:'wesker-'+(body.postId||Date.now())});
  let sent=0,expired=0;
  const subs=[...DB.pushSubscriptions];
  await Promise.all(subs.map(async sub=>{try{await webpush.sendNotification(sub,payload,{TTL:86400});sent++}catch(e){if(e.statusCode===404||e.statusCode===410){DB.pushSubscriptions=DB.pushSubscriptions.filter(x=>x.endpoint!==sub.endpoint);expired++}}}));
  if(expired)save();res.json({ok:true,sent,expired,total:subs.length});
});

app.listen(process.env.PORT||3000,()=>console.log('API up'));
