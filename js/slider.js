// السلايدر العلوي (coverflow). العناصر والترتيب والتثبيت من data/slider.json، والتريلر/الانترو من حقل trailer في المنشور (تطبيق الأدمن).
// دورة كل حساب: يتوقف في المنتصف → بعد 1.5 ثانية يعمل التريلر (2-5 ثوان) → ثم يتحرك الحساب التالي.
// عند إيقاف الشريط (زر الإيقاف أو اللمس): يبقى التريلر يعمل ثم يعود الغلاف ثانيتين ثم يعمل التريلر مجدداً، وهكذا.
const SL={
  data:{items:[],autoplay:true,interval:4500},idx:0,list:[],pausedBy:{},paused:false,tm:null,guard:null,phase:'idle',failed:{},
  MOVE_MS:1050,        // مدة حركة الانتقال (بطيئة وسلسة)
  WAIT_MS:1500,        // الانتظار بعد توقف الحساب قبل التريلر
  COVER_MS:2000,       // مدة ظهور الغلاف بين تكرارات التريلر عند الإيقاف
  async load(){try{const r=await fetch(BASE+'data/slider.json?t='+Date.now());if(r.ok)SL.data=await r.json()}catch(e){}},
  items(){return (SL.data.items||[]).map(it=>{const p=find(it.postId);if(!p)return null;const a=it.kind?(p.accounts||[]).find(x=>x.kind===it.kind):null;return {p,a,pinned:!!it.pinned}}).filter(Boolean).sort((x,y)=>Number(y.pinned)-Number(x.pinned))},
  trailer(it){const tr=it&&it.p.trailer;if(!tr||!tr.url||SL.failed[it.p.id])return null;if(navigator.connection&&navigator.connection.saveData)return null;
    return {src:/^https?:/.test(tr.url)?tr.url:BASE+tr.url,ms:Math.max(2,Math.min(5,+tr.sec||5))*1000}},
  html(){const L=SL.list=SL.items();if(!L.length)return '';SL.idx=Math.min(SL.idx,L.length-1);
    return `<section class="hs" id="hs" aria-label="${t('featured')}"><div class="hs-stage" id="hsStage">${L.map((it,i)=>{const res=it.a?st(it.a)==='reserved':false,tr=SL.trailer(it);
      return `<a class="hs-card" data-i="${i}" href="${BASE}games/${esc(it.p.id)}.html">${main(it.p)?`<img src="${esc(main(it.p))}" alt="${esc(it.p.title)}" loading="${i<3?'eager':'lazy'}" draggable="false">`:`<span class="ph">${esc(it.p.title)}</span>`}${tr?`<video class="hs-v" muted playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true" data-src="${esc(tr.src)}"></video>`:''}${res?`<span class="hs-rb">${t('reserved')}</span>`:''}${it.pinned?`<span class="hs-pin">${IC.pin}</span>`:''}</a>`}).join('')}</div>
      ${L.length>1?`<button class="hs-a prev" data-sl="-1" aria-label="${t('prev')}">${IC.chev}</button><button class="hs-a next" data-sl="1" aria-label="${t('next')}">${IC.chev}</button>`:''}<div class="hs-info" id="hsInfo"></div></section>`},
  layout(){const L=SL.list,n=L.length;if(!n)return;const half=Math.floor(n/2);
    document.querySelectorAll('#hsStage .hs-card').forEach((c,i)=>{let o=((i-SL.idx+n+half)%n)-half;if(n%2===0&&o===-half)o=half;const a=Math.abs(o);c.style.setProperty('--o',o);c.style.setProperty('--a',Math.min(a,3));c.classList.toggle('on',o===0);c.classList.toggle('far',a>2)});
    const it=L[SL.idx],ac=it.a,pr=ac?Math.min(...offers(ac).map(x=>x[1])):minP(it.p),info=$('#hsInfo');
    if(info)info.innerHTML=`<div class="hs-t"><b>${esc(it.p.title)}</b><span>${ac?esc(KINDL(ac.kind))+' · ':''}${t('from')} ${price(pr)}</span></div><a class="hs-d" href="${BASE}games/${esc(it.p.id)}.html">${t('details')}</a>${n>1?`<button class="hs-pp" data-sl="pp" aria-label="${SL.paused?t('play'):t('pause')}">${SL.paused?IC.play:IC.pause}</button>`:''}`},
  /* ---------- دورة التريلر والتقدم ---------- */
  stopped(){return SL.paused||Object.values(SL.pausedBy).some(Boolean)},
  reduced:()=>matchMedia('(prefers-reduced-motion:reduce)').matches,
  clear(){clearTimeout(SL.tm);clearTimeout(SL.guard);SL.tm=SL.guard=null},
  vid(){return document.querySelector(`#hsStage .hs-card[data-i="${SL.idx}"] video`)},
  endVideo(){document.querySelectorAll('#hsStage .hs-card.vid').forEach(c=>c.classList.remove('vid'));document.querySelectorAll('#hsStage video').forEach(v=>{v.onplaying=v.onended=v.onerror=null;try{v.pause()}catch(e){}})},
  prep(){document.querySelectorAll('#hsStage video').forEach(v=>{const cur=v===SL.vid();if(cur&&!v.getAttribute('src')){v.muted=true;v.src=v.dataset.src;v.load()}else if(!cur&&v.getAttribute('src')){v.removeAttribute('src');v.load()}})},
  arrive(settle=0){SL.clear();SL.endVideo();SL.phase='wait';if(!$('#hs'))return;SL.prep();SL.cycle(settle+SL.WAIT_MS)},
  cycle(delay){SL.clear();const it=SL.list[SL.idx];if(!it||!$('#hs'))return;const tr=SL.trailer(it);
    SL.tm=setTimeout(()=>{
      if(!$('#hs'))return;if(document.hidden||SL.reduced())return SL.cycle(1000);
      if(tr&&SL.vid())return SL.play(tr);
      SL.advance()},tr?delay:Math.max(2500,+SL.data.interval||4500))},
  // بدون تريلر: تقدّم تلقائي ما لم يكن الشريط متوقفاً (يعيد الفحص كل ثانية حتى يُستأنف)
  advance(){if(SL.list.length<2||SL.data.autoplay===false)return;
    if(SL.stopped()||document.hidden){SL.tm=setTimeout(SL.advance,1000);return}SL.go(1)},
  play(tr){const v=SL.vid(),c=v.closest('.hs-card'),id=SL.list[SL.idx].p.id;SL.phase='trailer';let started=false,done=false;
    const finish=()=>{if(done)return;done=true;SL.clear();SL.endTrailer()},fail=()=>{SL.failed[id]=1;finish()};
    v.muted=true;try{v.currentTime=0}catch(e){}
    v.onplaying=()=>{if(started)return;started=true;clearTimeout(SL.guard);c.classList.add('vid');const full=isFinite(v.duration)&&v.duration>0?v.duration*1000:tr.ms;SL.tm=setTimeout(finish,Math.min(tr.ms,full))};
    v.onended=finish;v.onerror=fail;
    const pr=v.play();if(pr&&pr.catch)pr.catch(fail);
    SL.guard=setTimeout(()=>{if(!started)fail()},6000)},
  endTrailer(){SL.endVideo();SL.phase='wait';
    if(SL.stopped())return SL.cycle(SL.COVER_MS);           // متوقف: يعود الغلاف ثانيتين ثم يعمل التريلر من جديد
    SL.tm=setTimeout(()=>{if(SL.stopped())SL.cycle(SL.COVER_MS);else SL.go(1)},350)},
  go(d){const n=SL.list.length;if(!n)return;SL.idx=(SL.idx+d+n)%n;SL.layout();SL.arrive(SL.MOVE_MS)},
  to(i){SL.idx=i;SL.layout();SL.arrive(SL.MOVE_MS)},
  togglePause(){SL.paused=!SL.paused;SL.layout();if(!SL.paused&&SL.phase==='wait'&&!SL.tm)SL.arrive(0)},
  init(){const st=$('#hsStage');SL.clear();if(!st)return;SL.layout();SL.arrive(0);let x0=null;
    st.addEventListener('pointerdown',e=>{x0=e.clientX;SL.pausedBy.touch=true;SL.sw=false},{passive:true});
    const up=e=>{if(x0!==null){const dx=e.clientX-x0;if(Math.abs(dx)>35){SL.sw=true;SL.go(dx<0?1:-1)}}x0=null;setTimeout(()=>SL.pausedBy.touch=false,2500)};
    st.addEventListener('pointerup',up);st.addEventListener('pointercancel',()=>{x0=null;SL.pausedBy.touch=false});
    const hs=$('#hs');hs.addEventListener('mouseenter',()=>SL.pausedBy.hover=true);hs.addEventListener('mouseleave',()=>SL.pausedBy.hover=false)}
};
const KINDL=k=>t(k==='primary_ps4'?'primaryPs4':k);
document.addEventListener('visibilitychange',()=>{if(!$('#hs'))return;if(document.hidden){SL.clear();SL.endVideo()}else SL.arrive(0)});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sl]');if(b){const v=b.dataset.sl;if(v==='pp')SL.togglePause();else{SL.go(+v);SL.pausedBy.touch=true;setTimeout(()=>SL.pausedBy.touch=false,3000)}return}
  const c=e.target.closest('.hs-card');if(c){if(SL.sw){e.preventDefault();SL.sw=false;return}const i=+c.dataset.i;if(i!==SL.idx){e.preventDefault();SL.to(i)}}});
