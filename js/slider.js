// السلايدر العلوي (coverflow صغير). العناصر والترتيب والتثبيت من data/slider.json (تطبيق الأدمن).
const SL={
  data:{items:[],autoplay:true,interval:4500},idx:0,timer:null,list:[],pausedBy:{},
  async load(){try{const r=await fetch(BASE+'data/slider.json?t='+Date.now());if(r.ok)SL.data=await r.json()}catch(e){}},
  items(){return (SL.data.items||[]).map(it=>{const p=find(it.postId);if(!p)return null;const a=it.kind?(p.accounts||[]).find(x=>x.kind===it.kind):null;return {p,a,pinned:!!it.pinned}}).filter(Boolean).sort((x,y)=>Number(y.pinned)-Number(x.pinned))},
  html(){const L=SL.list=SL.items();if(!L.length)return '';SL.idx=Math.min(SL.idx,L.length-1);
    return `<section class="hs" id="hs" aria-label="${t('featured')}"><div class="hs-stage" id="hsStage">${L.map((it,i)=>{const res=it.a?st(it.a)==='reserved':false;
      return `<a class="hs-card" data-i="${i}" href="${BASE}games/${esc(it.p.id)}.html">${main(it.p)?`<img src="${esc(main(it.p))}" alt="${esc(it.p.title)}" loading="${i<3?'eager':'lazy'}" draggable="false">`:`<span class="ph">${esc(it.p.title)}</span>`}${res?`<span class="hs-rb">${t('reserved')}</span>`:''}${it.pinned?`<span class="hs-pin">${IC.pin}</span>`:''}</a>`}).join('')}</div>
      ${L.length>1?`<button class="hs-a prev" data-sl="-1" aria-label="${t('prev')}">${IC.chev}</button><button class="hs-a next" data-sl="1" aria-label="${t('next')}">${IC.chev}</button>`:''}<div class="hs-info" id="hsInfo"></div></section>`},
  layout(){const L=SL.list,n=L.length;if(!n)return;const half=Math.floor(n/2);
    document.querySelectorAll('#hsStage .hs-card').forEach((c,i)=>{let o=((i-SL.idx+n+half)%n)-half;if(n%2===0&&o===-half)o=half;const a=Math.abs(o);c.style.setProperty('--o',o);c.style.setProperty('--a',Math.min(a,3));c.classList.toggle('on',o===0);c.classList.toggle('far',a>2)});
    const it=L[SL.idx],ac=it.a,pr=ac?Math.min(...offers(ac).map(x=>x[1])):minP(it.p),info=$('#hsInfo');
    if(info)info.innerHTML=`<div class="hs-t"><b>${esc(it.p.title)}</b><span>${ac?esc(KINDL(ac.kind))+' · ':''}${t('from')} ${price(pr)}</span></div><a class="hs-d" href="${BASE}games/${esc(it.p.id)}.html">${t('details')}</a>${n>1?`<button class="hs-pp" data-sl="pp" aria-label="${SL.paused?t('play'):t('pause')}">${SL.paused?IC.play:IC.pause}</button>`:''}`},
  go(d){const n=SL.list.length;if(!n)return;SL.idx=(SL.idx+d+n)%n;SL.layout()},
  to(i){SL.idx=i;SL.layout()},
  start(){SL.stop();const n=SL.list.length;if(n<2||SL.data.autoplay===false||SL.paused||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    SL.timer=setInterval(()=>{if(!$('#hs')){SL.stop();return}if(document.hidden||Object.values(SL.pausedBy).some(Boolean))return;SL.go(1)},Math.max(2500,+SL.data.interval||4500))},
  stop(){clearInterval(SL.timer);SL.timer=null},
  init(){const st=$('#hsStage');if(!st)return;SL.layout();SL.start();let x0=null;
    st.addEventListener('pointerdown',e=>{x0=e.clientX;SL.pausedBy.touch=true;SL.sw=false},{passive:true});
    const up=e=>{if(x0!==null){const dx=e.clientX-x0;if(Math.abs(dx)>35){SL.sw=true;SL.go(dx<0?1:-1)}}x0=null;setTimeout(()=>SL.pausedBy.touch=false,2500)};
    st.addEventListener('pointerup',up);st.addEventListener('pointercancel',()=>{x0=null;SL.pausedBy.touch=false});
    const hs=$('#hs');hs.addEventListener('mouseenter',()=>SL.pausedBy.hover=true);hs.addEventListener('mouseleave',()=>SL.pausedBy.hover=false)}
};
const KINDL=k=>t(k==='primary_ps4'?'primaryPs4':k);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sl]');if(b){const v=b.dataset.sl;if(v==='pp'){SL.paused=!SL.paused;SL.paused?SL.stop():SL.start();SL.layout()}else{SL.go(+v);SL.pausedBy.touch=true;setTimeout(()=>SL.pausedBy.touch=false,3000)}return}
  const c=e.target.closest('.hs-card');if(c){if(SL.sw){e.preventDefault();SL.sw=false;return}const i=+c.dataset.i;if(i!==SL.idx){e.preventDefault();SL.to(i)}}});
