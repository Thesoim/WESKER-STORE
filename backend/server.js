// خادم OTP عبر واتساب (WhatsApp Cloud API). Node 18+:  npm i express cors  &&  node server.js
// المتغيرات: WA_TOKEN, WA_PHONE_ID, WA_TEMPLATE (قالب Authentication معتمد), SECRET, ORIGIN
const express=require('express'),cors=require('cors'),crypto=require('crypto');
const {WA_TOKEN,WA_PHONE_ID,WA_TEMPLATE='wesker_otp',SECRET=crypto.randomBytes(32).toString('hex'),ORIGIN='*'}=process.env;
const app=express();app.use(express.json({limit:'2kb'}));app.use(cors({origin:ORIGIN}));
const otps=new Map(),sends=new Map(); // في الإنتاج استخدم Redis/قاعدة بيانات
const h=(p,c)=>crypto.createHmac('sha256',SECRET).update(p+':'+c).digest('hex');
const okPhone=p=>/^\+\d{9,15}$/.test(p||'');
app.post('/auth/send-otp',async(req,res)=>{const {phone}=req.body;if(!okPhone(phone))return res.status(400).json({error:'Invalid phone'});
  const now=Date.now(),hist=(sends.get(phone)||[]).filter(x=>now-x<6e5);if(hist.length>=3)return res.status(429).json({error:'Too many requests, try later'});
  sends.set(phone,[...hist,now]);const code=String(crypto.randomInt(100000,1000000));otps.set(phone,{hash:h(phone,code),exp:now+3e5,tries:0});
  const r=await fetch(`https://graph.facebook.com/v20.0/${WA_PHONE_ID}/messages`,{method:'POST',headers:{Authorization:'Bearer '+WA_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({messaging_product:'whatsapp',to:phone.slice(1),type:'template',template:{name:WA_TEMPLATE,language:{code:'ar'},components:[{type:'body',parameters:[{type:'text',text:code}]},{type:'button',sub_type:'url',index:'0',parameters:[{type:'text',text:code}]}]}})});
  if(!r.ok)return res.status(502).json({error:'WhatsApp send failed'});res.json({ok:true})});
app.post('/auth/verify-otp',(req,res)=>{const {phone,code,name}=req.body,o=otps.get(phone);
  if(!o||o.exp<Date.now()||o.tries>=5)return res.status(400).json({error:'Code expired'});o.tries++;
  const a=Buffer.from(o.hash),b=Buffer.from(h(phone,String(code)));if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return res.status(400).json({error:'Wrong code'});
  otps.delete(phone);const body=Buffer.from(JSON.stringify({phone,exp:Date.now()+30*864e5})).toString('base64url');
  res.json({token:body+'.'+crypto.createHmac('sha256',SECRET).update(body).digest('base64url'),name:name||''})});
app.listen(process.env.PORT||3000,()=>console.log('OTP server up'));
