// خادم الحسابات والتعليقات:  npm i express cors  &&  node server.js
// المتغيرات: GOOGLE_CLIENT_ID (نفس الموجود في config.js), SECRET (نص عشوائي طويل), ORIGIN (رابط موقعك)
// تخزين بسيط في data.json — للإنتاج استخدم قاعدة بيانات.
const express=require('express'),cors=require('cors'),crypto=require('crypto'),fs=require('fs');
const {GOOGLE_CLIENT_ID,SECRET,ORIGIN='*'}=process.env;if(!SECRET||!GOOGLE_CLIENT_ID){console.error('Set SECRET and GOOGLE_CLIENT_ID');process.exit(1)}
const app=express();app.use(express.json({limit:'4kb'}));app.use(cors({origin:ORIGIN}));
let DB={n:0,users:{},comments:{}};try{DB=JSON.parse(fs.readFileSync('data.json'))}catch{}
const save=()=>fs.writeFile('data.json',JSON.stringify(DB),()=>{});
const sign=b=>crypto.createHmac('sha256',SECRET).update(b).digest('base64url');
const token=id=>{const b=Buffer.from(JSON.stringify({id,exp:Date.now()+30*864e5})).toString('base64url');return b+'.'+sign(b)};
function auth(req,res,next){const [b,s]=(req.headers.authorization||'').slice(7).split('.');if(!b||s!==sign(b))return res.status(401).json({error:'auth'});
  const p=JSON.parse(Buffer.from(b,'base64url'));const u=Object.values(DB.users).find(x=>x.id===p.id);if(p.exp<Date.now()||!u)return res.status(401).json({error:'auth'});req.u=u;next()}
app.post('/auth/google',async(req,res)=>{try{
  const r=await fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(req.body.credential||''));const c=await r.json();
  if(!r.ok||c.aud!==GOOGLE_CLIENT_ID||c.email_verified!=='true')return res.status(401).json({error:'Invalid Google token'});
  let u=DB.users[c.sub];if(!u){u=DB.users[c.sub]={id:'WK-'+String(++DB.n).padStart(6,'0'),name:'',picture:c.picture||''};save()}
  res.json({token:token(u.id),user:{id:u.id,name:u.name,picture:u.picture,suggest:c.given_name||''}})}catch{res.status(500).json({error:'error'})}});
app.post('/me/name',auth,(req,res)=>{const n=String(req.body.name||'').trim();if(!/^[\p{L}\p{N} _.-]{3,20}$/u.test(n))return res.status(400).json({error:'bad'});
  if(Object.values(DB.users).some(x=>x!==req.u&&x.name.toLowerCase()===n.toLowerCase()))return res.status(409).json({error:'taken'});req.u.name=n;save();res.json({ok:true})});
app.get('/comments/:g',(req,res)=>res.json(DB.comments[req.params.g]||[]));
const last=new Map();
app.post('/comments/:g',auth,(req,res)=>{const tx=String(req.body.text||'').trim().slice(0,300);if(!tx||!req.u.name)return res.status(400).json({error:'bad'});
  if(Date.now()-(last.get(req.u.id)||0)<10000)return res.status(429).json({error:'slow'});last.set(req.u.id,Date.now());
  const a=DB.comments[req.params.g]=DB.comments[req.params.g]||[];a.unshift({id:crypto.randomUUID(),uid:req.u.id,name:req.u.name,pic:req.u.picture,text:tx,ts:Date.now()});DB.comments[req.params.g]=a.slice(0,500);save();res.json({ok:true})});
app.delete('/comments/:g/:id',auth,(req,res)=>{const a=DB.comments[req.params.g]||[];const c=a.find(x=>x.id===req.params.id);if(!c||c.uid!==req.u.id)return res.status(403).json({error:'forbidden'});
  DB.comments[req.params.g]=a.filter(x=>x!==c);save();res.json({ok:true})});
app.listen(process.env.PORT||3000,()=>console.log('API up'));
