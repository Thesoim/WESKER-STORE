// تطبيق الأدمن: ينشر مباشرة إلى مستودع GitHub (data/posts.json + images + games/<id>.html)
const $=s=>document.querySelector(s);
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=s=>btoa(unescape(encodeURIComponent(s))),dec=b=>decodeURIComponent(escape(atob(b.replace(/\s/g,''))));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const toast=m=>{const d=$('#toast');d.textContent=m;d.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>d.className='',2400)};
let CFG=ls.get('cfg',null),ME=null,POSTS=[],E=null,VIEW='login';
/* ---------- GitHub API ---------- */
async function gh(path,opt={}){
  const r=await fetch('https://api.github.com'+path,{...opt,headers:{Authorization:'Bearer '+CFG.token,Accept:'application/vnd.github+json','Content-Type':'application/json'}});
  if(r.status===404&&opt.nf)return null;const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(r.status===401?'التوكن غير صالح أو منتهي':r.status===403?'لا توجد صلاحية (تأكد من Contents: Read and write)':r.status===404?'المستودع غير موجود':(j.message||'خطأ '+r.status));e.status=r.status;throw e}return j}
const cp=p=>`/repos/${CFG.repo}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;
const getF=p=>gh(`${cp(p)}?ref=${encodeURIComponent(CFG.branch)}&t=${Date.now()}`,{nf:1});
const putF=(p,b64,msg,sha)=>gh(cp(p),{method:'PUT',body:JSON.stringify({message:msg,content:b64,branch:CFG.branch,...(sha?{sha}:{})})});
const delF=async(p,msg)=>{const f=await getF(p);if(f)await gh(cp(p),{method:'DELETE',body:JSON.stringify({message:msg,sha:f.sha,branch:CFG.branch})})};
async function loadPosts(){const f=await getF('data/posts.json');POSTS=f?(JSON.parse(dec(f.content)).posts||[]):[];POSTS.sort((a,b)=>b.created-a.created)}
// تعديل posts.json بأمان: عند تعارض مع أدمن آخر يعيد القراءة والمحاولة
async function mutate(fn,msg){for(let i=0;i<5;i++){const f=await getF('data/posts.json');const d=f?JSON.parse(dec(f.content)):{posts:[]};d.posts=d.posts||[];fn(d);d.updated=Date.now();
  try{await putF('data/posts.json',enc(JSON.stringify(d,null,1)),msg,f&&f.sha);POSTS=d.posts.sort((a,b)=>b.created-a.created);return}catch(e){if(e.status===409||e.status===422){await sleep(600*(i+1));continue}throw e}}throw new Error('تعذر الحفظ بسبب تعارض، حاول مجدداً')}
const rawUrl=p=>/^https?:/.test(p)?p:`https://raw.githubusercontent.com/${CFG.repo}/${CFG.branch}/${p}`;
/* ---------- overlay ---------- */
const ov={show(t){const o=$('#ov');o.onclick=null;o.hidden=false;o.innerHTML=`<div class="box"><span class="spin"></span> <b>${esc(t)}</b><div class="log" id="lg"></div></div>`},log(m){const l=$('#lg');if(l){l.textContent+=m+'\n';l.scrollTop=1e9}},hide(){$('#ov').hidden=true}};
/* ---------- helpers ---------- */
const st=a=>a.status==='reserved'&&(!a.until||a.until>Date.now())?'r':'a';
const fmtLeft=ms=>{const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h}س ${m}د`:`${m}د`};
const KIND={primary:'أساسي',primary_ps4:'أساسي PS4',secondary:'ثانوي'};
const KINDS=['primary','primary_ps4','secondary'];
const money=n=>Number(n).toLocaleString('en')+' د.ع';
const expiredManual=a=>a.status==='reserved'&&a.until&&a.until<=Date.now()&&a.autoRelease===false;
function shrink(file,max=1280){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))};im.onerror=rej;im.src=u})}
/* ---------- أيقونات SVG (بديل عن الإيموجي) ---------- */
const _I={
 pin:'<path d="M9 4h6l-.8 5.5 3 3.2H6.8l3-3.2z"/><path d="M12 12.7V20"/>',
 image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
 bell:'<path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13a7.6 7.6 0 000-2l2-1.5-2-3.4-2.3.9a7.6 7.6 0 00-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 00-1.7 1l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 000 2l-2 1.5 2 3.4 2.3-.9c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.3.9 2-3.4z"/>',
 star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 up:'<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>',
 down:'<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/>',
 chevL:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
 chevR:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 trash:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 send:'<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
 expand:'<path d="M9 4H5v4M15 4h4v4M9 20H5v-4M15 20h4v-4"/>',
 shrink:'<path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/>',
 out:'<path d="M14 4.5h4.5A1.5 1.5 0 0120 6v12a1.5 1.5 0 01-1.5 1.5H14M10 8l-4 4 4 4M6 12h9"/>',
 users:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.5-3.2 2.8-4.8 5.5-4.8s5 1.6 5.5 4.8M16 5.6a3 3 0 010 5.8M17.5 15c2 .5 3 2 3.3 4.5"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 pad:'<rect x="3" y="7" width="18" height="11" rx="5.5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".7"/><circle cx="17.6" cy="13.6" r=".7"/>',
 list:'<rect x="4" y="4.5" width="16" height="4.2" rx="1.4"/><rect x="4" y="10" width="16" height="4.2" rx="1.4"/><rect x="4" y="15.5" width="16" height="4.2" rx="1.4"/>',
 slider:'<rect x="7" y="6" width="10" height="12" rx="2"/><path d="M3.5 8.5v7M20.5 8.5v7"/>',
 offers:'<path d="M3.5 12.5v-8h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.3"/>',
 film:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M10 9.2v5.6l4.6-2.8z"/>',
 upload:'<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 15v3.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V15"/>',
 link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'
};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${_I[n]||''}</svg>`;
const ibt=(id,icon,label)=>`<button class="ibtn" id="${id}" aria-label="${label}" title="${label}">${ic(icon)}</button>`;
const backBtn=`<button class="ibtn txt" id="bk">${ic('chevR')}<span>رجوع</span></button>`;
const fld=(label,inner,o={})=>`<div class="fld"><label>${label}${o.opt?'<em class="opt">اختياري</em>':''}</label>${inner}${o.hint?`<p class="hint">${o.hint}</p>`:''}</div>`;
const sec=(icon,title,body,sub)=>`<section class="card sec"><div class="ch"><span class="chi">${ic(icon)}</span><div><h3>${title}</h3>${sub?`<small>${sub}</small>`:''}</div></div>${body}</section>`;
const bigText=(id,label,val,ph)=>`<div class="fld bt" id="bt-${id}"><div class="bth"><label for="${id}">${label}<em class="opt">اختياري</em></label><button type="button" class="ibtn sm" data-bx="${id}" aria-label="تكبير وتصغير مربع الكتابة">${ic('expand').replace('class="i"','class="i ic-e"')}${ic('shrink').replace('class="i"','class="i ic-s"')}<span class="t-e">تكبير للكتابة</span><span class="t-s">تصغير</span></button></div><textarea id="${id}" placeholder="${esc(ph)}">${esc(val)}</textarea><div class="btf"><span class="cnt" id="cnt-${id}"></span><button type="button" class="btn sm red" data-bx="${id}">${ic('check')}تم</button></div></div>`;
function bindBig(A){A.querySelectorAll('.bt').forEach(w=>{const ta=w.querySelector('textarea'),cn=w.querySelector('.cnt');const upd=()=>{cn.textContent=ta.value.length+' حرف'};upd();ta.addEventListener('input',upd);
  const tg=on=>{w.classList.toggle('full',on);document.body.classList.toggle('noscroll',!!document.querySelector('.bt.full'));if(on)setTimeout(()=>{ta.focus();try{ta.setSelectionRange(ta.value.length,ta.value.length)}catch(e){}},60)};
  w.querySelectorAll('[data-bx]').forEach(b=>b.onclick=()=>tg(!w.classList.contains('full')));
  ta.addEventListener('keydown',e=>{if(e.key==='Escape')tg(false)})})}
/* ---------- views ---------- */
function render(){const A=$('#app');document.body.classList.remove('noscroll');const m={login:vLogin,list:vList,edit:vEdit,team:vTeam,settings:vSettings,...(window.EXTRA_VIEWS||{})};m[VIEW](A);if(window.bindTabs)bindTabs()}
function vLogin(A){const c=CFG||{repo:'',branch:'main',token:''};
  A.innerHTML=`<div class="bar"><h1>WESKER Admin</h1></div><div class="wrap"><div class="card"><b>تسجيل دخول الأدمن</b><p class="mut" style="margin-top:6px">يدخل كل مدير بحسابه الخاص في GitHub (مضاف كمتعاون على المستودع)، ويمكن لأكثر من شخص النشر في نفس الوقت.</p>
  <label>المستودع (owner/repo)</label><input id="repo" dir="ltr" placeholder="username/my-store" value="${esc(c.repo)}"><label>الفرع</label><input id="br" dir="ltr" value="${esc(c.branch||'main')}">
  <label>توكن GitHub (Fine-grained)</label><input id="tk" type="password" dir="ltr" placeholder="github_pat_..." value="${esc(c.token)}"><div class="err" id="er"></div>
  <button class="btn red full" id="go">دخول</button>
  <details><summary>كيف أنشئ التوكن؟</summary><ol><li>GitHub › Settings › Developer settings › Personal access tokens › Fine-grained tokens.</li><li>Generate new token، واختر المستودع فقط (Only select repositories).</li><li>Permissions › Repository permissions › Contents: Read and write.</li><li>انسخ التوكن وألصقه هنا. لا تشاركه مع أحد.</li></ol></details></div></div>`;
  $('#go').onclick=async()=>{const repo=$('#repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/$/,''),branch=$('#br').value.trim()||'main',token=$('#tk').value.trim();
    if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!token)return $('#er').textContent='أدخل المستودع بصيغة owner/repo والتوكن';
    CFG={repo,branch,token};$('#go').disabled=true;$('#er').textContent='جاري التحقق...';
    try{ME=await gh('/user');const r=await gh('/repos/'+repo);if(!r.permissions||!r.permissions.push)throw new Error('حسابك لا يملك صلاحية الكتابة على هذا المستودع');
      ls.set('cfg',CFG);await loadPosts();await syncExpired();VIEW='list';render()}catch(e){CFG=null;$('#go').disabled=false;$('#er').textContent=e.message}}}
const itemH=p=>{const pinned=p.accounts.some(a=>a.pinned);
  return `<div class="item"><div class="ph" data-edit="${esc(p.id)}">${p.images&&p.images[0]?`<img src="${esc(rawUrl(p.images[0]))}" alt="" style="width:100%;height:100%">`:esc(p.title)}</div><div class="m"><b data-edit="${esc(p.id)}">${esc(p.title)}</b><div class="mut">${(p.platform||[]).map(x=>`<span class="tg">${x}</span>`).join('')}${esc((p.genres||[]).join('، '))}</div>
  <div class="chs">${p.accounts.map(a=>`<button class="st ${st(a)}" data-q="${esc(p.id)}:${a.kind}"><i class="dt"></i>${KIND[a.kind]||a.kind} · ${expiredManual(a)?'انتهى الوقت (حرّره)':st(a)==='a'?'متاح':'محجوز'}${st(a)==='r'&&a.until&&a.until>Date.now()?' ('+fmtLeft(a.until-Date.now())+')':''}</button>`).join('')}<button class="pn ${pinned?'on':''}" data-pin="${esc(p.id)}">${ic('pin')}${pinned?'مثبت في '+(p.pinGenres&&p.pinGenres.length?esc(p.pinGenres.join('، ')):'كل أصنافه'):'تثبيت في الصنف'}</button></div></div></div>`};
function vList(A){const q=(window._q||'').toLowerCase();const L=POSTS.filter(p=>p.title.toLowerCase().includes(q));
  A.innerHTML=`<div class="bar"><div class="who"><img src="${esc(ME.avatar_url)}" alt=""><b>${esc(ME.login)}</b></div><h1></h1>${ibt('tm','users','الفريق')}${ibt('sg','bell','الإشعارات')}${ibt('lo','out','خروج')}</div>
  ${typeof tabsH==='function'?tabsH('list'):''}<div class="wrap"><button class="btn red full lg" id="nw">${ic('plus')}منشور جديد</button><div class="srch">${ic('search')}<input id="sq" placeholder="ابحث باسم اللعبة" value="${esc(window._q||'')}"></div><div class="cnt-l">${L.length} منشور</div><div>${L.length?L.map(itemH).join(''):'<p class="mut" style="text-align:center;padding:30px">لا توجد منشورات.</p>'}</div></div>`;
  $('#nw').onclick=()=>newPost();$('#lo').onclick=()=>{ls.set('cfg',null);CFG=null;VIEW='login';render()};$('#tm').onclick=()=>{VIEW='team';render()};$('#sg').onclick=()=>{VIEW='settings';render()};
  $('#sq').oninput=e=>{window._q=e.target.value;const p=e.target.selectionStart;render();const i=$('#sq');i.focus();i.setSelectionRange(p,p)};
  A.querySelectorAll('[data-edit]').forEach(el=>el.onclick=()=>editPost(el.dataset.edit));
  A.querySelectorAll('[data-q]').forEach(el=>el.onclick=()=>quick(...el.dataset.q.split(':')));A.querySelectorAll('[data-pin]').forEach(el=>el.onclick=()=>quickPin(el.dataset.pin))}
// حجز/تحرير حساب بسرعة: المدة (أيام/ساعات) اختيارية، ويظهر العد التنازلي للزبائن فقط عند تحديدها
function quick(id,kind){const p=POSTS.find(x=>x.id===id),a=p.accounts.find(x=>x.kind===kind),res=st(a)==='r',has=!!(a.until&&a.until>Date.now());
  dlg(`<div class="dh"><span class="chi">${ic('clock')}</span><div><b>${esc(p.title.slice(0,50))}</b><small>${KIND[kind]||kind}</small></div></div>
  <p class="mut" style="margin-top:12px">${res?(has?'الحساب محجوز، المتبقي '+fmtLeft(a.until-Date.now())+'.':'الحساب محجوز بدون مدة (بدون عد تنازلي).'):'المدة اختيارية: حددها ليظهر العد التنازلي للزبائن، أو احجز الحساب بدون مدة.'}</p>
  <div class="fld"><label>مدة الحجز<em class="opt">اختياري</em></label>${durFields('q')}</div>
  <div class="sw" id="aw-q" hidden><div class="tx"><b>إرجاع الحساب متاحاً تلقائياً</b><small>يعود متاحاً في الموقع عند انتهاء العد التنازلي.</small></div><button class="tog ${a.autoRelease!==false?'on':''}" id="qau" aria-label="رجوع تلقائي"></button></div><div class="err" id="de"></div>
  <div class="row" style="margin-top:14px"><button class="btn red" id="qok">${res?'حفظ':'حجز الحساب'}</button><button class="btn" id="dno">إغلاق</button></div>${has?'<button class="btn full danger" id="qclr" style="margin-top:8px">إزالة المدة (حجز بدون عد)</button>':''}${res?'<button class="btn full danger" id="qfree" style="margin-top:8px">تحرير الحساب (متاح الآن)</button>':''}`);
  let auto=a.autoRelease!==false;$('#qau').onclick=()=>{auto=!auto;$('#qau').classList.toggle('on',auto)};$('#dno').onclick=closeDlg;
  bindDur('q',null,ms=>{$('#aw-q').hidden=!(ms>0||has)});
  const save=async upd=>{ov.show('جاري التحديث...');try{await mutate(d=>{const x=d.posts.find(y=>y.id===id);if(x){const ac=x.accounts.find(y=>y.kind===kind);if(ac)Object.assign(ac,upd)}},`${p.title}: ${KIND[kind]} ${upd.status==='reserved'?'محجوز':'متاح'}`);toast('تم التحديث')}catch(e){ov.hide();alert(e.message);return}ov.hide();render()};
  $('#qok').onclick=()=>{const ms=readDur('q');save(res?{status:'reserved',autoRelease:auto,...(ms?{until:Date.now()+ms}:{})}:{status:'reserved',until:ms?Date.now()+ms:null,autoRelease:auto})};
  const c=$('#qclr');if(c)c.onclick=()=>save({status:'reserved',until:null});
  const f=$('#qfree');if(f)f.onclick=()=>save({status:'available',until:null})}
async function quickPin(id){const p=POSTS.find(x=>x.id===id),v=!p.accounts.some(a=>a.pinned);ov.show('جاري التحديث...');
  try{await mutate(d=>{const x=d.posts.find(y=>y.id===id);if(x)x.accounts.forEach(ac=>ac.pinned=v)},`${p.title}: ${v?'تثبيت في الصنف':'إلغاء التثبيت'}`);toast(v?'تم التثبيت في الصنف':'تم إلغاء التثبيت')}catch(e){alert(e.message)}ov.hide();render()}
// يعيد الحسابات المحجوزة المنتهية وقتها إلى "متاح" (فقط التي حُدد لها رجوع تلقائي)
async function syncExpired(){const exp=POSTS.some(p=>p.accounts.some(a=>a.status==='reserved'&&a.until&&a.until<=Date.now()&&a.autoRelease!==false));if(!exp)return;
  try{let n=0;await mutate(d=>{n=0;d.posts.forEach(p=>p.accounts.forEach(a=>{if(a.status==='reserved'&&a.until&&a.until<=Date.now()&&a.autoRelease!==false){a.status='available';a.until=null;n++}}))},'auto: إعادة الحسابات المنتهية حجزها إلى متاح');if(n)toast(`أُعيد ${n} حساب إلى متاح`)}catch(e){}}
const NOTIF=()=>ls.get('notif',{api:'',key:'',site:'https://weskerstore.com',on:true});
function vSettings(A){const N=NOTIF();A.innerHTML=`<div class="bar">${backBtn}<h1>إشعارات الموقع</h1></div><div class="wrap"><div class="card"><p class="mut">اختياري. الموقع يرسل إشعاراً لكل مشترك تلقائياً عند ظهور حساب جديد (يراقبه الخادم). هنا يمكنك إرسال الإشعار فور النشر من التطبيق.</p>
  <label>رابط خادم الإشعارات (API)</label><input id="na" dir="ltr" placeholder="https://api.example.com" value="${esc(N.api)}"><label>مفتاح الإدارة (ADMIN_NOTIFY_KEY)</label><input id="nk" type="password" dir="ltr" value="${esc(N.key)}">
  <label>رابط الموقع</label><input id="ns" dir="ltr" value="${esc(N.site)}"><div class="sw"><div class="tx"><b>إرسال إشعار عند نشر حساب جديد</b></div><button class="tog ${N.on!==false?'on':''}" id="no" aria-label="إرسال"></button></div><div class="err" id="er"></div>
  <button class="btn red full" id="sv">حفظ</button><button class="btn full" id="ts" style="margin-top:10px">عدد المشتركين</button></div></div>`;
  let on=N.on!==false;$('#no').onclick=()=>{on=!on;$('#no').classList.toggle('on',on)};$('#bk').onclick=()=>{VIEW='list';render()};
  const get=()=>({api:$('#na').value.trim().replace(/\/$/,''),key:$('#nk').value.trim(),site:$('#ns').value.trim().replace(/\/$/,''),on});
  $('#sv').onclick=()=>{ls.set('notif',get());toast('تم الحفظ')};
  $('#ts').onclick=async()=>{const n=get();ls.set('notif',n);$('#er').style.color='#bbb';$('#er').textContent='جاري الفحص...';try{const r=await fetch(n.api+'/push/stats',{headers:{'x-admin-key':n.key}});const j=await r.json();if(!r.ok)throw 0;$('#er').textContent=`المشتركون: ${j.subscribers}`}catch{$('#er').style.color='#ff6b6b';$('#er').textContent='تعذر الاتصال أو المفتاح غير صحيح'}}}
async function notifyPush(post){const N=NOTIF();if(!N.api||!N.key||N.on===false)return;
  const prices=post.accounts.flatMap(a=>[a.rent,a.sale]).filter(Boolean);
  try{const r=await fetch(N.api+'/push/notify',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':N.key},body:JSON.stringify({title:'حساب جديد: '+post.title,body:`${post.platform.join('/')}${prices.length?' · من '+money(Math.min(...prices)):''}`,url:`${N.site}/games/${post.id}.html`,image:post.images[0]?`${N.site}/${post.images[0]}`:undefined,postId:post.id,delay:75})});toast(r.ok?'تمت جدولة الإشعار للمشتركين':'تعذر إرسال الإشعار')}catch{toast('تعذر الوصول لخادم الإشعارات')}}
async function vTeam(A){A.innerHTML=`<div class="bar">${backBtn}<h1>فريق الإدارة</h1></div><div class="wrap"><div class="card"><p class="mut">كل شخص يدخل بحسابه في GitHub. لإضافة مدير جديد: المستودع › Settings › Collaborators › Add people، ثم ينشئ توكنه الخاص ويدخل به.</p><div id="tl" style="margin-top:12px"><span class="spin"></span></div></div></div>`;
  $('#bk').onclick=()=>{VIEW='list';render()};
  try{const l=await gh(`/repos/${CFG.repo}/collaborators`);$('#tl').innerHTML=l.map(u=>`<div class="who" style="margin:8px 0"><img src="${esc(u.avatar_url)}" alt=""><b>${esc(u.login)}</b><span class="mut">${u.permissions&&u.permissions.admin?'مالك':'مدير'}</span></div>`).join('')}catch{$('#tl').innerHTML='<p class="mut">قائمة المتعاونين تظهر لمالك المستودع فقط.</p>'}}
/* ---------- editor ---------- */
const accBlank=on=>({on,rent:'',sale:'',status:'available',rdays:'',rhours:'',auto:true,until:null});
const blank=()=>({isNew:true,notify:true,pin:{on:false,genres:[]},slider:false,title:'',platform:['PS5'],genres:[],arabic:true,story:'',completionTime:'',endings:'',note:'',color:'#c4121a',rentTime:'',imgs:[],removed:[],trailer:null,trMode:'file',acc:{primary:accBlank(true),primary_ps4:accBlank(false),secondary:accBlank(false)}});
function newPost(){E=blank();VIEW='edit';render()}
async function editPost(id){const p=POSTS.find(x=>x.id===id);let inSl=false;try{inSl=await sliderHas(id)}catch(e){}E={isNew:false,orig:p,id,created:p.created,pin:{on:p.accounts.some(a=>a.pinned),genres:[...(p.pinGenres||[])]},slider:inSl,slider0:inSl,title:p.title,completionTime:p.completionTime||'',endings:p.endings==null?'':String(p.endings),platform:[...p.platform],genres:[...(p.genres||[])],arabic:!!p.arabic,story:p.story||'',note:p.note||'',color:p.color||'#c4121a',rentTime:p.rentTime||'',imgs:(p.images||[]).map(path=>({path})),removed:[],trMode:'file',trailer:p.trailer&&p.trailer.url?{url:p.trailer.url,sec:Math.max(2,Math.min(5,+p.trailer.sec||5)),preview:rawUrl(p.trailer.url),src:/^https?:/.test(p.trailer.url)?'url':'repo'}:null,acc:{primary:accBlank(false),primary_ps4:accBlank(false),secondary:accBlank(false)}};
  p.accounts.forEach(a=>{if(E.acc[a.kind])E.acc[a.kind]={on:true,rent:a.rent||'',sale:a.sale||'',status:a.status==='reserved'&&(st(a)==='r')?'reserved':'available',rdays:'',rhours:'',until:a.until||null,auto:a.autoRelease!==false}});VIEW='edit';render()}
/* ---------- فيديو الانترو / التريلر ---------- */
const TR_MAX=25*1024*1024,TR_WARN=8*1024*1024;
const trSize=b=>b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const trProbe=src=>new Promise((res,rej)=>{const v=document.createElement('video');v.preload='metadata';v.muted=true;v.playsInline=true;const t=setTimeout(()=>rej(new Error('timeout')),15000);
  v.onloadedmetadata=()=>{clearTimeout(t);const r={w:v.videoWidth,h:v.videoHeight,dur:v.duration};v.removeAttribute('src');v.load();res(r)};v.onerror=()=>{clearTimeout(t);rej(new Error('bad'))};v.src=src});
const fileB64=f=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(f)});
const trOrient=T=>!T.w?null:T.h>T.w*1.15?['ok','طولي: مناسب تماماً للسلايدر']:T.w>T.h*1.05?['warn','عرضي: سيُقص من الجانبين داخل البطاقة الطولية']:['mid','شبه مربع: سيُقص قليلاً'];
function trInfoH(T){const o=trOrient(T),rows=[];
  rows.push(['المصدر',T.src==='file'?'مرفوع من الجهاز':T.src==='repo'?'مرفوع في المستودع':'رابط مباشر']);
  if(T.w)rows.push(['الأبعاد',`${T.w}×${T.h}`]);if(T.dur)rows.push(['المدة',T.dur.toFixed(1)+' ثانية']);if(T.size)rows.push(['الحجم',trSize(T.size)]);
  const warns=[];if(T.unverified)warns.push('تعذرت قراءة أبعاد الفيديو للمعاينة هنا، لكن الرابط أُضيف كما هو وسيحاول الموقع تشغيله. إن لم يعمل يبقى الغلاف ظاهراً بدل الانترو.');if(o&&o[0]!=='ok')warns.push(o[1]);if(T.dur&&T.dur>15)warns.push('الفيديو طويل؛ يعمل منه أول '+T.sec+' ثوان فقط، والأفضل قص الفيديو قبل رفعه');if(T.size&&T.size>TR_WARN)warns.push('حجم كبير قد يبطئ ظهور الانترو، يفضل أقل من 8MB');
  return `<div class="tri">${rows.map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}${o&&o[0]==='ok'?`<p class="trok">${ic('check')}${o[1]}</p>`:''}${warns.map(w=>`<p class="trw">${esc(w)}</p>`).join('')}</div>`}
const trailerH=()=>{const T=E.trailer;
  const head=`<div class="trb"><div class="trh"><span class="chi sm">${ic('film')}</span><div><b>فيديو الانترو (التريلر)<em class="opt">اختياري</em></b><small>يعمل في السلايدر بعد توقف الحساب 1.5 ثانية لمدة 2 إلى 5 ثوان ثم يتحرك الحساب. يظهر فقط للحسابات المضافة للسلايدر.</small></div></div>`;
  if(!T)return head+`<div class="seg trm"><button type="button" data-trm="file" class="${E.trMode==='file'?'on':''}">${ic('upload')}رفع من الجهاز</button><button type="button" data-trm="url" class="${E.trMode==='url'?'on':''}">${ic('link')}رابط مباشر</button></div>
    ${E.trMode==='url'?`<div class="fld"><div class="trurl"><input id="tru" dir="ltr" inputmode="url" placeholder="https://example.com/intro.mp4"><button type="button" class="btn red sm" id="trua">${ic('plus')}إضافة</button></div><p class="hint">رابط مباشر لملف الفيديو (mp4 أو webm) وليس رابط صفحة مثل YouTube.</p></div>`:`<label class="add trup"><input id="trf" type="file" accept="video/mp4,video/webm,video/quicktime,video/*" hidden>${ic('upload')}<span>اختر فيديو</span><small>حتى 25MB، يفضل طولي وقصير</small></label>`}<div class="err" id="tre"></div></div>`;
  return head+`<div class="trp"><div class="trfr"><video src="${esc(T.preview)}" muted playsinline loop autoplay preload="metadata"></video><span class="trgd">${ic('film')}بنفس قياس بطاقة السلايدر</span></div>
    <div class="trside"><div id="tri">${trInfoH(T)}</div><label>مدة التشغيل في السلايدر</label><div class="seg trs">${[2,3,4,5].map(n=>`<button type="button" data-trs="${n}" class="${T.sec===n?'on':''}">${n} ث</button>`).join('')}</div>
    <button type="button" class="btn danger sm full" id="trx" style="margin-top:12px">${ic('trash')}إزالة الفيديو</button></div></div><div class="err" id="tre"></div></div>`};
function bindTrailer(A,re){
  A.querySelectorAll('[data-trm]').forEach(b=>b.onclick=()=>{E.trMode=b.dataset.trm;re()});
  A.querySelectorAll('[data-trs]').forEach(b=>b.onclick=()=>{E.trailer.sec=+b.dataset.trs;re()});
  const er=m=>{const e=$('#tre');if(e)e.textContent=m||''};
  const rm=$('#trx');if(rm)rm.onclick=()=>{const T=E.trailer;if(T.src==='repo'&&!/^https?:/.test(T.url))E.removed.push(T.url);if(T.objUrl)URL.revokeObjectURL(T.objUrl);E.trailer=null;re()};
  const f=$('#trf');if(f)f.onchange=async()=>{const file=f.files[0];if(!file)return;er('');
    if(!/^video\//.test(file.type)&&!/\.(mp4|webm|mov|m4v)$/i.test(file.name))return er('اختر ملف فيديو (mp4 أو webm).');
    if(file.size>TR_MAX)return er('حجم الفيديو أكبر من 25MB. قصّه أو اضغطه ثم أعد المحاولة.');
    const objUrl=URL.createObjectURL(file);
    try{const m=await trProbe(objUrl);E.trailer={file,objUrl,preview:objUrl,src:'file',size:file.size,sec:Math.max(2,Math.min(5,Math.round(m.dur)||5)),...m};re()}
    catch(e){URL.revokeObjectURL(objUrl);er('تعذر قراءة الفيديو. جرّب ملف mp4 بترميز H.264.')}};
  const ua=$('#trua');if(ua)ua.onclick=async()=>{const u=$('#tru').value.trim();er('');
    if(!/^https:\/\/[^\s"'<>]+$/i.test(u))return er('أدخل رابطاً مباشراً يبدأ بـ https://');
    ua.disabled=true;let m={},unverified=false;try{m=await trProbe(u)}catch(e){unverified=true}   // فشل قراءة البيانات لا يمنع الإضافة: بعض الاستضافات تمنع المعاينة داخل التطبيق لكن الموقع يشغّلها
      E.trailer={url:u,preview:u,src:'url',sec:5,unverified,...m};re()};
  // فيديو محفوظ سابقاً: اقرأ أبعاده لعرض المعلومات
  const T=E.trailer;if(T&&T.w===undefined&&!T.probing){T.probing=true;trProbe(T.preview).then(m=>{Object.assign(T,m,{unverified:false});const i=$('#tri');if(i&&E.trailer===T)i.innerHTML=trInfoH(T)}).catch(()=>{})}}
const imgH=()=>E.imgs.map((m,i)=>`<div class="im"><img src="${esc(m.data||rawUrl(m.path))}" alt="">${i===0?`<span class="bd">${ic('star')}رئيسية</span>`:''}<div class="ac">${i?`<button data-main="${i}" aria-label="جعلها رئيسية" title="جعلها رئيسية">${ic('star')}</button>`:''}<button data-rm="${i}" aria-label="حذف الصورة" title="حذف الصورة">${ic('trash')}</button></div></div>`).join('')+(E.imgs.length<10?`<label class="add"><input id="fi" type="file" accept="image/*" multiple hidden>${ic('plus')}<span>إضافة صورة</span><small>${E.imgs.length}/10</small></label>`:'');
const rsvBox=(k,a,has)=>`<div class="rsvbox"><div class="rbh"><span class="chi sm">${ic('clock')}</span><div><b>مدة الحجز<em class="opt">اختياري</em></b><small>حدد أياماً أو ساعات ليظهر العد التنازلي للزبائن في الموقع، أو اتركها فارغة ليظهر الحساب محجوزاً بدون عد.</small></div></div>${durFields(k)}
  ${has?`<div class="cur"><span>المتبقي الآن <b>${fmtLeft(a.until-Date.now())}</b> — اتركه للإبقاء أو اكتب مدة جديدة تبدأ من الآن.</span><button class="btn sm danger" data-clr="${k}">إزالة المدة</button></div>`:''}
  <div class="sw" id="aw-${k}"><div class="tx"><b>إرجاع الحساب متاحاً تلقائياً</b><small>${a.auto?'يعود متاحاً في الموقع تلقائياً عند انتهاء العد.':'عند انتهاء العد يبقى محجوزاً حتى تحرّره بنفسك.'}</small></div><button class="tog ${a.auto?'on':''}" data-au="${k}" aria-label="رجوع تلقائي"></button></div></div>`;
const accH=k=>{const a=E.acc[k],res=a.status==='reserved',has=!!(a.until&&a.until>Date.now());
  return `<div class="card acc ${a.on?'on':''}"><div class="ah"><div class="ak"><b>حساب ${KIND[k]}</b><small>${a.on?'معروض في الموقع':'غير معروض في الموقع'}</small></div><button class="tog ${a.on?'on':''}" data-on="${k}" aria-label="${KIND[k]}"></button></div>
  ${a.on?`<div class="ab"><div class="g2"><div class="fld"><label>سعر الإيجار</label><div class="ig"><input type="number" inputmode="numeric" data-f="${k}.rent" value="${esc(a.rent)}" placeholder="بدون"><span class="suf">د.ع</span></div></div><div class="fld"><label>سعر البيع</label><div class="ig"><input type="number" inputmode="numeric" data-f="${k}.sale" value="${esc(a.sale)}" placeholder="بدون"><span class="suf">د.ع</span></div></div></div>
  <div class="fld"><label>حالة الحساب</label><div class="seg"><button data-s="${k}:available" class="av ${res?'':'on'}"><i class="dt ok"></i>متاح</button><button data-s="${k}:reserved" class="rs ${res?'on':''}"><i class="dt no"></i>محجوز</button></div></div>${res?rsvBox(k,a,has):''}</div>`:''}</div>`};
function pinCards(){const gs=E.genres;
  const pb=E.pin.on?(gs.length?`<p class="hint" style="margin:0 0 4px">اختر الصنف الذي يتقدم فيه الحساب (بدون اختيار = كل أصنافه). لا يظهر مثبتاً في بقية الأقسام.</p><div class="chips" style="margin:0 0 8px">${gs.map(g=>`<button type="button" data-pg="${esc(g)}" class="${E.pin.genres.includes(g)?'on':''}">${esc(g)}</button>`).join('')}</div>`:'<p class="hint" style="margin:0 0 8px">أضف نوعاً للعبة أولاً (مثل: مغامرات) ثم اختر الصنف.</p>'):'';
  return `<section class="card sec"><div class="ch"><span class="chi">${ic('pin')}</span><div><h3>التثبيت والإبراز</h3><small>كل ميزة مستقلة عن الأخرى</small></div></div>
  <div class="orow"><div class="sw"><div class="tx"><b>تثبيت في الصنف</b><small>يتقدم الحساب في بداية قسم صنفه فقط.</small></div><button class="tog ${E.pin.on?'on':''}" data-pint aria-label="تثبيت في الصنف"></button></div>${pb}</div>
  <div class="orow"><div class="sw"><div class="tx"><b>عرض في السلايدر العلوي</b><small>يظهر في السلايدر أعلى الموقع. الترتيب والتثبيت داخل السلايدر من تبويب «السلايدر».</small></div><button class="tog ${E.slider?'on':''}" data-slt aria-label="السلايدر"></button></div></div></section>`}
function vEdit(A){const known=[...new Set(POSTS.flatMap(p=>p.genres||[]))];
  const basic=`${fld('عنوان المنشور (اسم اللعبة)',`<input id="ti" value="${esc(E.title)}" placeholder="مثال: Black Myth: Wukong">`)}
  ${fld('المنصة',`<div class="seg">${['PS4','PS5'].map(x=>`<button data-pl="${x}" class="${E.platform.includes(x)?'on':''}">${x}</button>`).join('')}</div>`)}
  ${fld('نوع اللعبة',`<input id="ge" value="${esc(E.genres.join('، '))}" placeholder="أكشن، مغامرات، سولز">${known.length?`<div class="chips">${known.map(g=>`<button type="button" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>`:''}`,{hint:'افصل بين الأنواع بفاصلة، ويظهر لكل نوع قسم في الرئيسية.'})}
  ${fld('اللغة',`<div class="seg"><button data-ar="1" class="${E.arabic?'on':''}">تدعم العربية</button><button data-ar="0" class="${E.arabic?'':'on'}">لا تدعم</button></div>`)}
  ${fld('لون المنشور',`<input id="co" type="color" value="${esc(E.color)}">`)}`;
  const details=`<div class="g2">${fld('وقت تختيم اللعبة',`<input id="ct" value="${esc(E.completionTime)}" placeholder="مثال: 25 ساعة">`,{opt:true})}${fld('عدد النهايات',`<input id="en" value="${esc(E.endings)}" placeholder="مثال: 3">`,{opt:true})}</div>${bigText('sy','القصة',E.story,'اكتب قصة اللعبة...')}${bigText('nt','ملاحظة',E.note,'أي ملاحظة تظهر في صفحة هذا الحساب فقط')}`;
  A.innerHTML=`<div class="bar">${backBtn}<h1>${E.isNew?'منشور جديد':'تعديل المنشور'}</h1></div><div class="wrap pb">
  ${sec('pad','معلومات اللعبة',basic)}
  ${sec('clock','مدة الإيجار',fld('المدة المعروضة للزبائن',`<input id="rt" value="${esc(E.rentTime)}" placeholder="مثال: 10-12 ساعة">`,{opt:true,hint:'تظهر في صفحة الحساب بحجم كبير فوق نوع اللعبة.'}))}
  ${sec('info','تفاصيل اللعبة',details)}
  ${sec('image','الصور والانترو',`<p class="hint" style="margin-top:12px">الصورة الأولى هي الرئيسية، والباقي يظهر عند الضغط على الحساب (حتى 10 صور).</p><div class="imgs" id="im">${imgH()}</div>${trailerH()}`)}
  <h2 class="sech">الحسابات المعروضة</h2>${accH('primary')}${accH('primary_ps4')}${accH('secondary')}
  ${pinCards()}
  ${E.isNew&&NOTIF().api&&NOTIF().key?sec('bell','إشعار النشر',`<div class="sw"><div class="tx"><b>إرسال إشعار للمشتركين بعد النشر</b><small>يصل المشتركين إشعار بالحساب الجديد.</small></div><button class="tog ${E.notify?'on':''}" id="nt2" aria-label="إشعار"></button></div>`):''}
  <div class="err" id="er"></div></div>
  <div class="actbar"><div class="actin"><button class="btn red lg" id="pb">${ic(E.isNew?'send':'check')}${E.isNew?'نشر':'حفظ التعديلات'}</button>${E.isNew?'':`<button class="btn danger lg" id="dl">${ic('trash')}حذف</button>`}</div></div>`;
  const keep=()=>{E.title=$('#ti').value;E.genres=$('#ge').value.split(/[,،]/).map(s=>s.trim()).filter(Boolean);E.rentTime=$('#rt').value;E.story=$('#sy').value;E.completionTime=$('#ct').value;E.endings=$('#en').value;E.note=$('#nt').value;E.color=$('#co').value};
  const re=()=>{keep();render()};
  bindBig(A);bindTrailer(A,re);
  $('#bk').onclick=()=>{if(!confirm('الخروج دون حفظ؟'))return;VIEW='list';render()};
  A.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{const x=b.dataset.pl;E.platform=E.platform.includes(x)?E.platform.filter(y=>y!==x):[...E.platform,x];re()});
  A.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{keep();if(!E.genres.includes(b.dataset.g))E.genres.push(b.dataset.g);render()});
  A.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>{E.arabic=b.dataset.ar==='1';re()});
  A.querySelectorAll('[data-on]').forEach(b=>b.onclick=()=>{E.acc[b.dataset.on].on=!E.acc[b.dataset.on].on;re()});
  A.querySelectorAll('[data-pint]').forEach(b=>b.onclick=()=>{E.pin.on=!E.pin.on;re()});A.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{const g=b.dataset.pg,x=E.pin.genres;E.pin.genres=x.includes(g)?x.filter(y=>y!==g):[...x,g];re()});A.querySelectorAll('[data-slt]').forEach(b=>b.onclick=()=>{E.slider=!E.slider;re()});
  ['primary','primary_ps4','secondary'].forEach(k=>{const a=E.acc[k];if(a.on&&a.status==='reserved'){bindDur(k,a,ms=>{const w=$('#aw-'+k);if(w)w.hidden=!(ms>0||(a.until&&a.until>Date.now()))})}});
  A.querySelectorAll('[data-clr]').forEach(b=>b.onclick=()=>{E.acc[b.dataset.clr].until=null;re()});
  A.querySelectorAll('[data-au]').forEach(b=>b.onclick=()=>{const a=E.acc[b.dataset.au];a.auto=!a.auto;re()});const n2=$('#nt2');if(n2)n2.onclick=()=>{E.notify=!E.notify;n2.classList.toggle('on',E.notify)};
  A.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const[k,v]=b.dataset.s.split(':');E.acc[k].status=v;re()});
  A.querySelectorAll('[data-f]').forEach(i=>i.oninput=()=>{const[k,f]=i.dataset.f.split('.');E.acc[k][f]=i.value});
  A.querySelectorAll('[data-main]').forEach(b=>b.onclick=()=>{const i=+b.dataset.main;E.imgs.unshift(E.imgs.splice(i,1)[0]);re()});
  A.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const m=E.imgs.splice(+b.dataset.rm,1)[0];if(m.path)E.removed.push(m.path);re()});
  const fi=$('#fi');if(fi)fi.onchange=async()=>{keep();ov.show('معالجة الصور...');for(const f of [...fi.files]){if(E.imgs.length>=10)break;try{E.imgs.push({data:await shrink(f)})}catch{}}ov.hide();render()};
  $('#pb').onclick=()=>{keep();publish()};const dl=$('#dl');if(dl)dl.onclick=removePost}
function collect(){const keepNum=v=>{const n=parseInt(v);return n>0?n:null};const out=[];
  for(const k of KINDS){const a=E.acc[k];if(!a.on)continue;const rent=keepNum(a.rent),sale=keepNum(a.sale);if(!rent&&!sale)throw new Error(`حدد سعراً واحداً على الأقل للحساب ال${KIND[k]}`);
    // مدة الحجز اختيارية: بدونها يظهر الحساب محجوزاً بدون عد تنازلي
    let until=null;if(a.status==='reserved'){const ms=((+a.rdays||0)*24+(+a.rhours||0))*36e5;until=ms>0?Date.now()+ms:(a.until&&a.until>Date.now()?a.until:null)}
    out.push({kind:k,rent,sale,status:a.status,until:a.status==='reserved'?until:null,autoRelease:a.auto!==false,pinned:!!E.pin.on})}
  return out}
async function publish(){const er=$('#er');er.textContent='';
  try{if(!E.title.trim())throw new Error('اكتب عنوان المنشور');if(!E.platform.length)throw new Error('اختر المنصة');if(!E.imgs.length)throw new Error('أضف صورة رئيسية واحدة على الأقل');
    const accounts=collect();if(!accounts.length)throw new Error('فعّل حساباً واحداً على الأقل (أساسي أو ثانوي)');
    const id=E.id||('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5));ov.show('جاري النشر...');const imgs=[];
    for(const m of E.imgs){if(m.path){imgs.push(m.path);continue}const path=`images/posts/${id}/${Date.now().toString(36)}${imgs.length}.jpg`;ov.log(`رفع صورة ${imgs.length+1}/${E.imgs.length}`);await putF(path,m.data.split(',')[1],`image: ${E.title}`);imgs.push(path)}
    let trailer=null;
    if(E.trailer){const T=E.trailer;
      if(T.file){ov.log('رفع فيديو الانترو');const ext=((T.file.name.split('.').pop()||'mp4').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,4))||'mp4',path=`media/trailers/${id}-${Date.now().toString(36)}.${ext}`;
        await putF(path,await fileB64(T.file),`trailer: ${E.title}`);trailer={url:path,sec:T.sec}}
      else trailer={url:T.url,sec:T.sec}}
    const platform=[...E.platform];if(accounts.some(a=>a.kind==='primary_ps4')&&!platform.includes('PS4'))platform.push('PS4');
    const post={...(E.orig||{}),id,title:E.title.trim(),platform,genres:E.genres,pinGenres:E.pin.on?E.pin.genres.filter(g=>E.genres.includes(g)):[],arabic:E.arabic,story:E.story.trim(),completionTime:E.completionTime.trim(),endings:E.endings.trim(),note:E.note.trim(),color:E.color,rentTime:E.rentTime.trim(),images:imgs,accounts,created:E.created||Date.now(),updated:Date.now(),by:ME.login};if(trailer)post.trailer=trailer;else delete post.trailer;
    ov.log('حفظ البيانات');await mutate(d=>{const i=d.posts.findIndex(x=>x.id===id);if(i>=0)d.posts[i]=post;else d.posts.unshift(post)},`${E.isNew?'نشر':'تعديل'}: ${post.title}`);
    if(E.isNew){ov.log('إنشاء صفحة المنشور');await putF(`games/${id}.html`,enc(SHELL(id,post.title)),`page: ${post.title}`)}
    for(const p of E.removed){try{await delF(p,'remove image')}catch{}}
    if(!!E.slider!==!!E.slider0){ov.log('تحديث السلايدر');try{await sliderSet(id,E.slider)}catch(e){toast('تم النشر لكن تعذر تحديث السلايدر')}}
    ov.hide();if(E.isNew&&E.notify)notifyPush(post);toast('تم النشر. يظهر في الموقع خلال دقيقة تقريباً');VIEW='list';render()}
  catch(e){ov.hide();er.textContent=e.message;er.scrollIntoView({block:'center'})}}
async function removePost(){if(!confirm('حذف هذا المنشور نهائياً من الموقع؟'))return;const p=POSTS.find(x=>x.id===E.id);ov.show('جاري الحذف...');
  try{await mutate(d=>{d.posts=d.posts.filter(x=>x.id!==E.id)},`حذف: ${p.title}`);try{await delF(`games/${E.id}.html`,'remove page')}catch{}for(const i of (p.images||[])){if(!/^https?:/.test(i)){try{await delF(i,'remove image')}catch{}}}if(p.trailer&&p.trailer.url&&!/^https?:/.test(p.trailer.url)){try{await delF(p.trailer.url,'remove trailer')}catch{}}
    ov.hide();toast('تم الحذف');VIEW='list';render()}catch(e){ov.hide();alert(e.message)}}
/* ---------- boot ---------- */
(async()=>{if(CFG&&CFG.token){ov.show('جاري الدخول...');try{ME=await gh('/user');await loadPosts();await syncExpired();VIEW='list'}catch(e){VIEW='login'}ov.hide()}render();window.afterBoot&&window.afterBoot()})();
