// نظام المكافآت: مكافأة يومية متسلسلة، مستويات، واستبدال النقاط بكوبونات.
// النقاط محلية على الجهاز حالياً (للتحقق الحقيقي اربطها بالخادم).
const RW={
  LV:[[0,'bronze'],[200,'silver'],[500,'gold'],[1000,'plat']],DAYS:[5,5,10,10,15,15,30],OFF:[[100,1000],[250,3000],[500,7000]],
  key(){const u=ls.get('user',null);return u?'rw:'+u.id:null},
  get(){const k=RW.key();return k?ls.get(k,{pts:0,streak:0,last:'',coupons:[],cd:{d:'',n:0}}):null},
  put(d){ls.set(RW.key(),d)},
  day:o=>new Date(Date.now()-(o||0)*864e5).toISOString().slice(0,10),
  add(n){const d=RW.get();if(!d)return;d.pts+=n;RW.put(d)},
  addComment(){const d=RW.get();if(!d)return;if(d.cd.d!==RW.day())d.cd={d:RW.day(),n:0};if(d.cd.n>=3)return;d.cd.n++;d.pts+=2;RW.put(d)},
  show(){
    const u=ls.get('user',null);if(!u){open(`<h2 style="margin-top:0">${t('rewards')}</h2><p class="empty">${t('needLogin')}</p><button class="btn red wa" data-act="login">${IC.user}${t('login')}</button>`);return}
    const d=RW.get(),today=RW.day();const alive=d.last===today||d.last===RW.day(1);const st=alive?d.streak:0;const done=d.last===today;
    let li=0;RW.LV.forEach((l,i)=>{if(d.pts>=l[0])li=i});const nx=RW.LV[li+1];const pr=nx?Math.round((d.pts-RW.LV[li][0])/(nx[0]-RW.LV[li][0])*100):100;
    open(`<h2 style="margin-top:0">${IC.gift.replace('<svg','<svg class="hi"')} ${t('rewards')}</h2>
    <div class="rw-top"><div><div class="pts">${d.pts}</div><div class="p">${t('points')}</div></div><div class="lvl">${IC.star}${t('level')}: ${t(RW.LV[li][1])}</div></div>
    <div class="bar"><i style="width:${pr}%"></i></div><p class="p" style="margin:6px 0 14px">${nx?`${nx[0]-d.pts} ${t('points')} → ${t(nx[1])}`:'MAX'}</p>
    <b>${t('daily')}</b><div class="days">${RW.DAYS.map((v,i)=>`<div class="${i<st?'on':''} ${i===st&&!done?'next':''}"><small>${t('day')} ${i+1}</small>${i<st?IC.check:`<b>+${v}</b>`}</div>`).join('')}</div>
    <button class="btn red wa" id="rwc" ${done?'disabled':''}>${IC.gift}${done?t('claimed'):t('claim')}</button>
    <h2>${t('redeem')}</h2><div class="acc">${RW.OFF.map(([c,o],i)=>`<div><span><b>${t('coupon')} ${o.toLocaleString('en')} ${t('iqd')}</b><br><span class="pr">${c} ${t('points')}</span></span><button class="btn ${d.pts>=c?'red':''}" data-rd="${i}" ${d.pts>=c?'':'disabled'}>${IC.tag}${t('off')}</button></div>`).join('')}</div>
    ${d.coupons.length?`<h2>${t('myCoupons')}</h2><div class="acc">${d.coupons.map(c=>`<div><span><b dir="ltr">${c.code}</b><br><span class="pr">${c.off.toLocaleString('en')} ${t('iqd')} ${t('off')}</span></span><button class="btn ic" data-cc="${c.code}" aria-label="${t('copy')}">${IC.copy}</button></div>`).join('')}</div><p class="p" style="margin-top:8px">${t('couponNote')}</p>`:''}
    <p class="p" style="margin-top:14px">${t('earn')}<br>${t('localNote')}</p>`);
    $("#rwc").onclick=()=>{const x=RW.get();if(x.last===RW.day())return;x.streak=(x.last===RW.day(1))?(x.streak%7)+1:1;x.last=RW.day();x.pts+=RW.DAYS[x.streak-1];RW.put(x);RW.show();toast('+'+RW.DAYS[x.streak-1])};
    document.querySelectorAll('[data-rd]').forEach(b=>b.onclick=()=>{const x=RW.get(),[c,o]=RW.OFF[+b.dataset.rd];if(x.pts<c)return;x.pts-=c;x.coupons.unshift({code:'WK'+Math.random().toString(36).slice(2,8).toUpperCase(),off:o});RW.put(x);RW.show()});
    document.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(b.dataset.cc);toast(t('copied'))})}
};
