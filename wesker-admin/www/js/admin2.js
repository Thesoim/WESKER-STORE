// ===== التبويبات + السلايدر + العروض =====
const tabsH=a=>`<div class="tabs">${[['list','المنشورات','list'],['slider','السلايدر','slider'],['offers','العروض','offers']].map(([k,l,i])=>`<button data-tab="${k}" class="${a===k?'on':''}">${ic(i)}<span>${l}</span></button>`).join('')}</div>`;
function bindTabs(){document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.tab;render()});const g=$('#gear');if(g)g.onclick=()=>{VIEW='settings';render()};const h=$('#hm');if(h)h.onclick=()=>{VIEW='list';render()}}
const barH=t=>`<div class="bar"><div class="who"><img src="${esc(ME.avatar_url||'')}" alt=""><b>${esc(ME.login)}</b></div><h1>${t}</h1>${ibt('gear','gear','الإعدادات')}</div>`;
const dlg=html=>{const o=$('#ov');o.hidden=false;o.innerHTML=`<div class="box">${html}</div>`;o.onclick=e=>{if(e.target===o)o.hidden=true}};
const closeDlg=()=>{$('#ov').hidden=true};
const pad=n=>String(n).padStart(2,'0');
const dayTxt=n=>n===1?'يوم واحد':n===2?'يومان':n<=10?n+' أيام':n+' يوماً';
const hourTxt=n=>n===1?'ساعة واحدة':n===2?'ساعتان':n<=10?n+' ساعات':n+' ساعة';
const durTxt=ms=>{const d=Math.floor(ms/864e5),h=Math.round(ms%864e5/36e5);return [d?dayTxt(d):'',h?hourTxt(h):''].filter(Boolean).join(' و')||'—'};
const fmtDT=ms=>new Date(ms).toLocaleString('ar-IQ',{dateStyle:'medium',timeStyle:'short'});

// ---------- تعديل أي ملف JSON بأمان (تعارض بين مديرين = إعادة محاولة) ----------
async function mutateJson(path,def,fn,msg){for(let i=0;i<5;i++){const f=await getF(path);const d=f?JSON.parse(dec(f.content)):JSON.parse(JSON.stringify(def));fn(d);d.updated=Date.now();
  try{await putF(path,enc(JSON.stringify(d,null,1)),msg,f&&f.sha);return d}catch(e){if(e.status===409||e.status===422){await sleep(600*(i+1));continue}throw e}}throw new Error('تعذر الحفظ بسبب تعارض، حاول مجدداً')}
/* =================== السلايدر العلوي =================== */
const SLD_DEF={items:[],autoplay:true,interval:4500};let SLD=null,slI=0;
const sortPin=()=>{SLD.items=[...SLD.items.filter(i=>i.pinned),...SLD.items.filter(i=>!i.pinned)]};
const slPost=it=>POSTS.find(p=>p.id===it.postId);
function slPreview(){const L=SLD.items.filter(slPost);if(!L.length)return '<p class="mut" style="text-align:center;padding:20px 0">السلايدر فارغ — لا يظهر في الموقع.</p>';
  const n=L.length,half=Math.floor(n/2);slI=Math.min(slI,n-1);
  return `<div class="pv"><div class="pvs">${L.map((it,i)=>{let o=((i-slI+n+half)%n)-half;if(n%2===0&&o===-half)o=half;const a=Math.abs(o),p=slPost(it);return `<span class="pvc ${o===0?'on':''}" style="--o:${o};--a:${Math.min(a,3)};${a>2?'opacity:0':''}">${p.images&&p.images[0]?`<img src="${esc(rawUrl(p.images[0]))}" alt="">`:esc(p.title)}</span>`}).join('')}</div>${n>1?`<button class="pva l" data-pv="-1" aria-label="السابق">${ic('chevL')}</button><button class="pva r" data-pv="1" aria-label="التالي">${ic('chevR')}</button>`:''}</div><div class="mut" style="text-align:center;margin-top:2px;font-size:12px">${esc(slPost(L[slI]).title)}</div>`}
function slList(){return SLD.items.length?SLD.items.map((it,i)=>{const p=slPost(it);if(!p)return `<div class="item"><div class="m mut">منشور محذوف <button class="pn" data-srm="${i}">إزالة</button></div></div>`;
  return `<div class="item sli"><div class="ph">${p.images&&p.images[0]?`<img src="${esc(rawUrl(p.images[0]))}" alt="" style="width:100%;height:100%">`:esc(p.title)}</div><div class="m"><b>${esc(p.title)}</b>${p.trailer&&p.trailer.url?`<span class="tg trc">${ic('film')}انترو</span>`:''}<select data-sk="${i}"><option value="">عرض اللعبة (أقل سعر)</option>${p.accounts.map(a=>`<option value="${a.kind}" ${it.kind===a.kind?'selected':''}>${kindName(a.kind)}</option>`).join('')}</select></div><div class="sla"><button data-sup="${i}" aria-label="للأعلى">${ic('up')}</button><button data-sdn="${i}" aria-label="للأسفل">${ic('down')}</button><button class="pn ${it.pinned?'on':''}" data-spin="${i}">${ic('pin')}${it.pinned?'مثبت':'تثبيت'}</button><button data-srm="${i}" aria-label="إزالة">${ic('x')}</button></div></div>`}).join(''):'<p class="mut" style="text-align:center;padding:16px">لم تضف أي لعبة بعد.</p>'}
function slPaint(){const w=$('#slw');if(!w)return;w.innerHTML=`${slPreview()}<div class="card" style="margin-top:10px"><div class="sw"><span>تشغيل تلقائي</span><button class="tog ${SLD.autoplay!==false?'on':''}" id="sap" aria-label="تلقائي"></button></div><label>مدة بقاء كل عنصر (ثواني)</label><input id="sin" type="number" min="3" max="15" value="${Math.round((SLD.interval||4500)/1000)}"></div>
  <div class="row" style="margin:12px 0"><button class="btn" id="sad">+ إضافة لعبة</button><button class="btn red" id="ssv">حفظ ونشر</button></div><div id="sll">${slList()}</div>`;
  $('#sap').onclick=()=>{SLD.autoplay=!SLD.autoplay;$('#sap').classList.toggle('on',SLD.autoplay)};$('#sin').onchange=e=>{SLD.interval=Math.max(3,Math.min(15,+e.target.value||4.5))*1000};
  $('#sad').onclick=slAdd;$('#ssv').onclick=slSave}
async function vSlider(A){A.innerHTML=`${barH('السلايدر')}${tabsH('slider')}<div class="wrap" id="slw"><span class="spin"></span></div>`;bindTabs();
  try{if(!SLD){const f=await getF('data/slider.json');SLD=f?JSON.parse(dec(f.content)):JSON.parse(JSON.stringify(SLD_DEF));SLD.items=SLD.items||[]}sortPin();slPaint()}catch(e){$('#slw').innerHTML=`<div class="err">${esc(e.message)}</div>`}
  A.onclick=e=>{const b=e.target.closest('[data-pv],[data-sup],[data-sdn],[data-spin],[data-srm]');if(!b||VIEW!=='slider')return;const D=b.dataset,I=SLD.items,i=+(D.sup??D.sdn??D.spin??D.srm??0);
    if(D.pv){const n=I.filter(slPost).length;slI=(slI+ +D.pv+n)%n}
    else if('sup'in D||'sdn'in D){const j='sup'in D?i-1:i+1;if(j<0||j>=I.length)return;if(!!I[i].pinned!==!!I[j].pinned)return toast('الترتيب يكون داخل المثبتة أو غير المثبتة');[I[i],I[j]]=[I[j],I[i]]}
    else if('spin'in D){I[i].pinned=!I[i].pinned;if(I[i].pinned)I.unshift(I.splice(i,1)[0]);else{const it=I.splice(i,1)[0];const k=I.filter(x=>x.pinned).length;I.splice(k,0,it)}}
    else if('srm'in D)I.splice(i,1);
    sortPin();slPaint()};
  A.onchange=e=>{const s=e.target.closest('[data-sk]');if(s)SLD.items[+s.dataset.sk].kind=s.value||null}}
function slAdd(){dlg(`<b>إضافة إلى السلايدر</b><label>بحث</label><input id="aq" placeholder="اسم اللعبة"><div id="al" class="pick"></div><button class="btn full" id="dno" style="margin-top:10px">إغلاق</button>`);
  const fill=()=>{const q=$('#aq').value.toLowerCase();$('#al').innerHTML=POSTS.filter(p=>p.title.toLowerCase().includes(q)).slice(0,40).map(p=>`<button data-ap="${esc(p.id)}"><span class="ph">${p.images&&p.images[0]?`<img src="${esc(rawUrl(p.images[0]))}" alt="">`:''}</span><span><b>${esc(p.title.slice(0,50))}</b><small>${esc((p.platform||[]).join('/'))}</small></span></button>`).join('')};
  fill();$('#aq').oninput=fill;$('#dno').onclick=closeDlg;$('#al').onclick=e=>{const b=e.target.closest('[data-ap]');if(!b)return;if(SLD.items.some(i=>i.postId===b.dataset.ap)){toast('اللعبة موجودة بالفعل');return}SLD.items.push({postId:b.dataset.ap,kind:null,pinned:false});sortPin();closeDlg();slPaint();toast('أُضيفت — اختر الحساب إن أردت ثم احفظ')}}
async function slSave(){const b=$('#ssv');b.disabled=true;ov.show('جاري نشر السلايدر...');try{sortPin();const snap=JSON.parse(JSON.stringify(SLD));await mutateJson('data/slider.json',SLD_DEF,d=>{d.items=snap.items.filter(i=>POSTS.some(p=>p.id===i.postId));d.autoplay=snap.autoplay!==false;d.interval=snap.interval||4500});ov.hide();toast('تم نشر السلايدر');slPaint()}catch(e){ov.hide();alert(e.message);b.disabled=false}}
/* =================== العروض =================== */
let OFF=null,OE=null;
async function loadOffers(){const f=await getF('data/offers.json');OFF=f?(JSON.parse(dec(f.content)).offers||[]):[];OFF.sort((a,b)=>(a.order??999)-(b.order??999)||(b.created||0)-(a.created||0))}
const offState=o=>o.active===false?['d','متوقف']:o.end&&o.end<=Date.now()?['d','منتهي']:o.start&&o.start>Date.now()?['c','مجدول']:['a','منشور'];
function offList(){const w=$('#ow');if(!w)return;w.innerHTML=OFF.length?OFF.map((o,i)=>{const [c,l]=offState(o);return `<div class="item"><div class="ph">${o.image?`<img src="${esc(rawUrl(o.image))}" alt="" style="width:100%;height:100%">`:esc(o.title)}</div><div class="m"><b>${esc(o.title)}</b><div class="mut">${o.badge?esc(o.badge)+' · ':''}${o.newPrice?money(o.newPrice):''}${o.postId&&POSTS.find(p=>p.id===o.postId)?' · '+esc(POSTS.find(p=>p.id===o.postId).title.slice(0,24)):''}</div><span class="st ${c}">${l}</span>
    <div class="oa"><button class="pn" data-oed="${o.id}">تعديل</button><button class="pn ${o.active===false?'':'on'}" data-otg="${o.id}">${o.active===false?'نشر':'إيقاف'}</button><button class="pn" data-oup="${i}" aria-label="للأعلى">${ic('up')}</button><button class="pn" data-odn="${i}" aria-label="للأسفل">${ic('down')}</button><button class="pn" data-odl="${o.id}" style="color:#ff6b6b">حذف</button></div></div></div>`}).join(''):'<p class="mut" style="text-align:center;padding:24px">لا توجد عروض. أضف أول عرض.</p>'}
async function vOffers(A){A.innerHTML=`${barH('العروض')}${tabsH('offers')}<div class="wrap"><button class="btn red full" id="on">+ عرض جديد</button><div id="ow" style="margin-top:12px"><span class="spin"></span></div></div>`;bindTabs();
  $('#on').onclick=()=>{OE={isNew:true,title:'',desc:'',badge:'',oldPrice:'',newPrice:'',postId:'',active:true,start:'',end:'',image:null,oldImage:null};VIEW='offerEdit';render()};
  try{await loadOffers();offList()}catch(e){$('#ow').innerHTML=`<div class="err">${esc(e.message)}</div>`}
  $('#ow').onclick=async e=>{const b=e.target.closest('[data-oed],[data-otg],[data-oup],[data-odn],[data-odl]');if(!b)return;const D=b.dataset;
    if(D.oed){const o=OFF.find(x=>x.id===D.oed);OE={isNew:false,id:o.id,created:o.created,order:o.order,title:o.title,desc:o.desc||'',badge:o.badge||'',oldPrice:o.oldPrice||'',newPrice:o.newPrice||'',postId:o.postId||'',active:o.active!==false,start:o.start||'',end:o.end||'',image:o.image?{path:o.image}:null,oldImage:o.image||null};VIEW='offerEdit';render();return}
    try{if(D.otg){const o=OFF.find(x=>x.id===D.otg),v=o.active===false;ov.show('جاري التحديث...');await mutateJson('data/offers.json',{offers:[]},d=>{const x=d.offers.find(y=>y.id===D.otg);if(x)x.active=v},(v?'نشر':'إيقاف')+' عرض: '+o.title);ov.hide();await loadOffers();offList()}
      else if('oup'in D||'odn'in D){const i=+(D.oup??D.odn),j=D.oup!==undefined?i-1:i+1;if(j<0||j>=OFF.length)return;ov.show('جاري الترتيب...');const ids=OFF.map(x=>x.id);[ids[i],ids[j]]=[ids[j],ids[i]];await mutateJson('data/offers.json',{offers:[]},d=>{ids.forEach((id,k)=>{const x=d.offers.find(y=>y.id===id);if(x)x.order=k})},'ترتيب العروض');ov.hide();await loadOffers();offList()}
      else if(D.odl){const o=OFF.find(x=>x.id===D.odl);if(!confirm('حذف العرض «'+o.title+'» نهائياً؟'))return;ov.show('جاري الحذف...');await mutateJson('data/offers.json',{offers:[]},d=>{d.offers=d.offers.filter(y=>y.id!==D.odl)},'حذف عرض: '+o.title);if(o.image&&!/^https?:/.test(o.image)){try{await delF(o.image,'remove offer image')}catch{}}ov.hide();await loadOffers();offList();toast('تم الحذف')}}
    catch(er){ov.hide();alert(er.message)}}}
const dtv=ms=>{if(!ms)return '';const d=new Date(ms-new Date().getTimezoneOffset()*6e4);return d.toISOString().slice(0,16)};
function vOfferEdit(A){const known=POSTS;
  A.innerHTML=`<div class="bar"><button class="btn sm" id="bk">رجوع</button><h1>${OE.isNew?'عرض جديد':'تعديل العرض'}</h1></div><div class="wrap">
  <label>عنوان العرض</label><input id="ot" value="${esc(OE.title)}" placeholder="مثال: خصم نهاية الأسبوع"><label>الوصف (اختياري)</label><textarea id="od">${esc(OE.desc)}</textarea>
  <div class="row"><div><label>الشارة (اختياري)</label><input id="ob" value="${esc(OE.badge)}" placeholder="خصم 20%"></div></div>
  <div class="row"><div><label>السعر القديم (اختياري)</label><input id="oo" type="number" inputmode="numeric" value="${esc(OE.oldPrice)}"></div><div><label>سعر العرض</label><input id="on2" type="number" inputmode="numeric" value="${esc(OE.newPrice)}"></div></div>
  <label>ربط بحساب منشور (اختياري)</label><select id="op"><option value="">بدون ربط</option>${known.map(p=>`<option value="${esc(p.id)}" ${OE.postId===p.id?'selected':''}>${esc(p.title.slice(0,60))}</option>`).join('')}</select>
  <div class="row"><div><label>يبدأ (اختياري)</label><input id="os" type="datetime-local" value="${dtv(OE.start)}"></div><div><label>ينتهي (اختياري)</label><input id="oe" type="datetime-local" value="${dtv(OE.end)}"></div></div>
  <label>صورة العرض (يفضل 16:9)</label><div class="imgs"><div class="im" id="oim" ${OE.image?'':'hidden'}>${OE.image?`<img src="${esc(OE.image.data||rawUrl(OE.image.path))}" alt="">`:''}<div class="ac"><button id="orm">حذف</button></div></div><label class="add"><input id="ofi" type="file" accept="image/*" hidden>+ صورة</label></div>
  <div class="sw" style="margin-top:12px"><span>منشور (ظاهر في الموقع)</span><button class="tog ${OE.active?'on':''}" id="oac" aria-label="منشور"></button></div><div class="err" id="er"></div><button class="btn red full" id="osv">${OE.isNew?'نشر العرض':'حفظ التعديلات'}</button></div>`;
  const keep=()=>{OE.title=$('#ot').value;OE.desc=$('#od').value;OE.badge=$('#ob').value;OE.oldPrice=$('#oo').value;OE.newPrice=$('#on2').value;OE.postId=$('#op').value;OE.start=$('#os').value?new Date($('#os').value).getTime():'';OE.end=$('#oe').value?new Date($('#oe').value).getTime():''};
  $('#bk').onclick=()=>{if(!confirm('الخروج دون حفظ؟'))return;VIEW='offers';render()};$('#oac').onclick=()=>{keep();OE.active=!OE.active;$('#oac').classList.toggle('on',OE.active)};
  $('#ofi').onchange=async e=>{keep();const f=e.target.files[0];if(!f)return;ov.show('معالجة الصورة...');try{OE.image={data:await shrink(f,1280)}}catch{}ov.hide();render()};
  $('#orm').onclick=()=>{keep();OE.image=null;render()};
  $('#osv').onclick=async()=>{keep();const er=$('#er');er.textContent='';
    try{if(!OE.title.trim())throw new Error('اكتب عنوان العرض');const np=parseInt(OE.newPrice)||0,op=parseInt(OE.oldPrice)||0;if(op&&np&&np>=op)throw new Error('سعر العرض يجب أن يكون أقل من السعر القديم');if(OE.start&&OE.end&&OE.end<=OE.start)throw new Error('تاريخ النهاية يجب أن يكون بعد البداية');
      ov.show('جاري النشر...');const id=OE.id||('o'+Date.now().toString(36)+Math.random().toString(36).slice(2,4));let image=OE.image&&OE.image.path||null;
      if(OE.image&&OE.image.data){image=`images/offers/${id}/${Date.now().toString(36)}.jpg`;await putF(image,OE.image.data.split(',')[1],'offer image: '+OE.title)}
      const rec={id,title:OE.title.trim(),desc:OE.desc.trim(),badge:OE.badge.trim(),oldPrice:op||null,newPrice:np||null,postId:OE.postId||null,image,active:OE.active,start:OE.start||null,end:OE.end||null,created:OE.created||Date.now(),by:ME.login};
      await mutateJson('data/offers.json',{offers:[]},d=>{const i=d.offers.findIndex(x=>x.id===id);if(i>=0){rec.order=d.offers[i].order;d.offers[i]=rec}else{const min=Math.min(0,...d.offers.map(x=>x.order??0));rec.order=min-1;d.offers.unshift(rec)}},(OE.isNew?'نشر':'تعديل')+' عرض: '+rec.title);
      if(OE.oldImage&&OE.oldImage!==image&&!/^https?:/.test(OE.oldImage)){try{await delF(OE.oldImage,'remove old offer image')}catch{}}
      ov.hide();toast('تم الحفظ. يظهر في الموقع خلال دقيقة');VIEW='offers';render()}catch(e){ov.hide();er.textContent=e.message}}}
/* ===== مدة (أيام/ساعات) + معاينة النهاية — مشتركة ===== */
const PRESETS=[1,3,7,15,30];
const durFields=k=>`<div class="dur"><div class="chips">${PRESETS.map(d=>`<button type="button" data-dp="${k}:${d}">${d===1?'يوم':d+' أيام'}</button>`).join('')}</div><div class="g2"><div class="fld"><label>الأيام</label><input type="number" inputmode="numeric" min="0" id="dd-${k}" placeholder="0"></div><div class="fld"><label>الساعات</label><input type="number" inputmode="numeric" min="0" max="23" id="dh-${k}" placeholder="0"></div></div><div class="endp" id="ep-${k}"></div></div>`;
const readDur=k=>(((+($('#dd-'+k)||{}).value||0)*24)+(+($('#dh-'+k)||{}).value||0))*36e5;
function bindDur(k,st0,cb){const d=$('#dd-'+k),h=$('#dh-'+k),ep=$('#ep-'+k);if(!d)return;
  if(st0){d.value=st0.rdays||'';h.value=st0.rhours||''}
  const upd=()=>{const ms=readDur(k);if(st0){st0.rdays=d.value;st0.rhours=h.value}
    if(ep)ep.innerHTML=ms>0?`${ic('clock')}<span>سينتهي الحجز في: <b>${fmtDT(Date.now()+ms)}</b> (${durTxt(ms)})</span>`:'';
    document.querySelectorAll(`[data-dp^="${k}:"]`).forEach(x=>x.classList.toggle('on',+d.value===+x.dataset.dp.split(':')[1]&&!(+h.value)));
    if(cb)cb(ms)};
  d.oninput=h.oninput=upd;document.querySelectorAll(`[data-dp^="${k}:"]`).forEach(x=>x.onclick=()=>{d.value=x.dataset.dp.split(':')[1];h.value='';upd()});upd()}
async function sliderLoad(){if(!SLD){const f=await getF('data/slider.json');SLD=f?JSON.parse(dec(f.content)):JSON.parse(JSON.stringify(SLD_DEF));SLD.items=SLD.items||[]}return SLD}
async function sliderHas(id){const f=await getF('data/slider.json');const d=f?JSON.parse(dec(f.content)):SLD_DEF;return (d.items||[]).some(i=>i.postId===id)}
async function sliderSet(id,on){const d=await mutateJson('data/slider.json',SLD_DEF,x=>{x.items=x.items||[];const has=x.items.some(i=>i.postId===id);if(on&&!has)x.items.push({postId:id,kind:null,pinned:false});if(!on)x.items=x.items.filter(i=>i.postId!==id)},on?'السلايدر: إضافة':'السلايدر: إزالة');SLD=d}
window.EXTRA_VIEWS={slider:vSlider,offers:vOffers,offerEdit:vOfferEdit};
